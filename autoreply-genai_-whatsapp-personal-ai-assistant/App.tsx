
import React, { useState, useCallback, useEffect } from 'react';
import { Message, UserStyle, AutoReplySettings, GroundingChunk } from './types';
import { useChatHistoryParser } from './hooks/useChatHistoryParser';
import HistoryUpload from './components/HistoryUpload';
import SettingsPanel from './components/SettingsPanel';
import ChatInterface from './components/ChatInterface';
import { generateReply, startChatSession, sendMessageInSession } from './services/geminiService';
import { DEFAULT_USER_STYLE_DESCRIPTION, DEFAULT_FALLBACK_RESPONSE } from './constants';
import { SparklesIcon } from './components/icons';


const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const { 
    userStyle: analyzedStyle, 
    isParsing: isParsingHistory, 
    error: parsingError, 
    parseHistory, 
    resetStyle 
  } = useChatHistoryParser();

  const [currentUserStyle, setCurrentUserStyle] = useState<UserStyle>({
    description: DEFAULT_USER_STYLE_DESCRIPTION,
    commonPhrases: [],
    emojiUsage: "Moderate",
  });

  const [settings, setSettings] = useState<AutoReplySettings>({
    isEnabled: true,
    manualApproval: true,
    fallbackResponse: DEFAULT_FALLBACK_RESPONSE,
    rules: {
      doNotReplyTo: ["Mom", "Dad", "Boss"], // Example default rules
      urgencyKeywords: ["urgent", "emergency", "help", "asap", "call me"],
    },
  });

  const [isGeneratingReply, setIsGeneratingReply] = useState<boolean>(false);
  const [useSearch, setUseSearch] = useState<boolean>(false);
  const [groundingChunks, setGroundingChunks] = useState<GroundingChunk[] | undefined>(undefined);

  useEffect(() => {
    if (analyzedStyle) {
      setCurrentUserStyle(analyzedStyle);
      // Optional: If you want to use conversational chat, initialize it here
      // startChatSession(analyzedStyle, messages); 
    }
  }, [analyzedStyle, messages]); // messages dependency for startChatSession if it needs latest history


  const handleSettingsChange = useCallback((newSettings: AutoReplySettings) => {
    setSettings(newSettings);
  }, []);

  const handleStyleAnalyzed = useCallback((style: UserStyle) => { // This might be redundant with hook
    setCurrentUserStyle(style);
  }, []);
  
  const addMessage = (text: string, sender: 'user' | 'ai' | 'contact', status?: Message['status']): Message => {
    const newMessage: Message = {
      id: Date.now().toString() + Math.random().toString(36).substring(2,7), // more unique id
      text,
      sender,
      timestamp: Date.now(),
      status: status || (sender === 'ai' ? 'generated' : undefined),
    };
    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  };

  const generateAndProcessReply = useCallback(async (contactMessage: Message) => {
    setIsGeneratingReply(true);
    setGroundingChunks(undefined);

    // Basic rule check (client-side for demo)
    const contactName = contactMessage.text.split(':')[0].trim(); // Simplistic assumption
    if (settings.rules.doNotReplyTo.some(rule => contactName.toLowerCase().includes(rule.toLowerCase()))) {
      addMessage(`Rule matched: Not replying to "${contactName}".`, 'ai', 'sent');
      setIsGeneratingReply(false);
      return;
    }
    
    // Basic urgency check (client-side for demo, could be enhanced by AI)
    const isUrgent = settings.rules.urgencyKeywords.some(keyword => contactMessage.text.toLowerCase().includes(keyword));
    if (isUrgent && settings.manualApproval) {
       addMessage(`❗ Urgent message detected. AI will generate a draft. Please review carefully.`, 'ai', 'sent');
    }
    
    // Using generateReply (non-conversational) for simplicity here
    // For conversational context, you would use sendMessageInSession after startChatSession
    const aiResponse = await generateReply(contactMessage, currentUserStyle, messages, useSearch);

    if(aiResponse.groundingChunks) {
      setGroundingChunks(aiResponse.groundingChunks);
    }

    if (settings.manualApproval) {
      addMessage(aiResponse.text, 'ai', 'generated');
    } else {
      addMessage(aiResponse.text, 'ai', 'sent'); // Auto-sent
    }
    setIsGeneratingReply(false);
  }, [currentUserStyle, messages, settings, useSearch]);


  const handleSendMessage = useCallback(async (text: string, sender: 'contact' | 'user') => {
    const newMessage = addMessage(text, sender, sender === 'user' ? 'sent': undefined); // if user sends manually, it's 'sent'
    if (sender === 'contact' && settings.isEnabled) {
        await generateAndProcessReply(newMessage);
    }
  }, [settings, generateAndProcessReply]);


  const handleApproveReply = useCallback((messageId: string) => {
    setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, status: 'approved', sender: 'user' } : msg));
     // Here you would typically send the message via actual WhatsApp API
    addMessage("Approved message would be sent via WhatsApp.", 'ai', 'sent');
  }, []);

  const handleDiscardReply = useCallback((messageId: string) => {
    setMessages(prev => prev.filter(msg => msg.id !== messageId));
  }, []);
  
  const handleEditAndSendReply = useCallback((messageId: string, newText: string) => {
     setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, text: newText, status: 'approved', sender: 'user' } : msg));
     addMessage(`Edited & approved message ("${newText.substring(0,30)}...") would be sent.`, 'ai', 'sent');
  }, []);

  const handleRegenerateReply = useCallback(async (originalAiMessageId: string) => {
    const contactMessageIndex = messages.findIndex(msg => msg.id === originalAiMessageId) -1;
    if (contactMessageIndex < 0 || messages[contactMessageIndex].sender !== 'contact') {
      addMessage("Could not find the original contact message to regenerate reply for.", 'ai', 'sent');
      return;
    }
    const contactMessage = messages[contactMessageIndex];
    setMessages(prev => prev.filter(msg => msg.id !== originalAiMessageId)); // Remove old AI reply
    await generateAndProcessReply(contactMessage);
  }, [messages, generateAndProcessReply]);


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-sky-100 py-6 px-4 sm:px-6 lg:px-8">
      <header className="mb-8 text-center">
        <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary to-waGreen inline-flex items-center">
          <SparklesIcon className="w-10 h-10 mr-3 text-primary" />
          AutoReply-GenAI
        </h1>
        <p className="mt-2 text-lg text-secondary">Your Personal WhatsApp AI Assistant Simulator</p>
      </header>

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <HistoryUpload 
            onStyleAnalyzed={handleStyleAnalyzed} 
            parseHistoryFunc={parseHistory}
            isParsing={isParsingHistory}
            parsingError={parsingError}
            currentUserStyle={analyzedStyle}
          />
          <SettingsPanel initialSettings={settings} onSettingsChange={handleSettingsChange} />
          <div className="p-4 bg-white shadow-md rounded-lg">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                name="useSearch"
                checked={useSearch}
                onChange={(e) => setUseSearch(e.target.checked)}
                className="form-checkbox h-5 w-5 text-primary rounded focus:ring-primary"
              />
              <span className="text-sm text-dark">Enable Google Search Grounding (for replies needing recent info)</span>
            </label>
            <p className="text-xs text-secondary mt-1">If enabled, AI can use Google Search for up-to-date information. Sources will be listed.</p>
          </div>
        </div>

        <div className="lg:col-span-2 h-[calc(100vh-200px)] min-h-[500px]">
          <ChatInterface
            messages={messages}
            currentUserStyle={currentUserStyle}
            settings={settings}
            onSendMessage={handleSendMessage}
            onApproveReply={handleApproveReply}
            onDiscardReply={handleDiscardReply}
            onEditAndSendReply={handleEditAndSendReply}
            onRegenerateReply={handleRegenerateReply}
            isGenerating={isGeneratingReply}
            groundingSources={groundingChunks}
          />
        </div>
      </div>
       <footer className="text-center mt-12 py-4 border-t border-gray-300">
        <p className="text-sm text-secondary">
          AutoReply-GenAI is a simulator. No actual WhatsApp connection is made. API Key for Gemini must be configured in environment variables.
        </p>
        <p className="text-xs text-gray-400 mt-1">
          For educational and demonstration purposes only.
        </p>
      </footer>
    </div>
  );
};

export default App;

    