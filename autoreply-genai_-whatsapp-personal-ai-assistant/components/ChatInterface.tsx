
import React, { useState, useRef, useEffect } from 'react';
import { Message, AutoReplySettings, UserStyle, GroundingChunk } from '../types';
import { PaperAirplaneIcon, CheckCircleIcon, XCircleIcon, PencilSquareIcon, SparklesIcon, ArrowPathIcon } from './icons';

interface ChatInterfaceProps {
  messages: Message[];
  currentUserStyle: UserStyle | null;
  settings: AutoReplySettings;
  onSendMessage: (text: string, sender: 'contact' | 'user') => void; // 'user' for manual send, 'contact' for simulating incoming
  onApproveReply: (messageId: string) => void;
  onDiscardReply: (messageId: string) => void;
  onEditAndSendReply: (messageId: string, newText: string) => void;
  onRegenerateReply: (originalMessageId: string) => void;
  isGenerating: boolean;
  groundingSources?: GroundingChunk[];
}

const ChatMessage: React.FC<{ 
  msg: Message; 
  settings: AutoReplySettings;
  onApproveReply: (messageId: string) => void;
  onDiscardReply: (messageId: string) => void;
  onEditAndSendReply: (messageId: string, newText: string) => void;
  onRegenerateReply: (originalMessageId: string) => void;
  isGenerating: boolean;
}> = ({ msg, settings, onApproveReply, onDiscardReply, onEditAndSendReply, onRegenerateReply, isGenerating }) => {
  const [editText, setEditText] = useState(msg.text);
  const [isEditing, setIsEditing] = useState(false);

  const handleEdit = () => setIsEditing(true);
  const handleSaveEdit = () => {
    onEditAndSendReply(msg.id, editText);
    setIsEditing(false);
  };
  const handleCancelEdit = () => {
    setEditText(msg.text);
    setIsEditing(false);
  };

  const isOutgoing = msg.sender === 'user' || (msg.sender === 'ai' && msg.status !== 'generated');
  const bubbleClasses = isOutgoing
    ? 'bg-waGreen text-white self-end rounded-l-lg rounded-br-lg'
    : 'bg-white text-dark self-start rounded-r-lg rounded-bl-lg';
  
  const isPendingAI = msg.sender === 'ai' && msg.status === 'generated' && settings.manualApproval;

  return (
    <div className={`flex flex-col mb-3 ${isOutgoing ? 'items-end' : 'items-start'}`}>
      <div className={`p-3 max-w-xs md:max-w-md shadow ${bubbleClasses}`}>
        {isEditing && isPendingAI ? (
          <textarea 
            value={editText} 
            onChange={(e) => setEditText(e.target.value)}
            className="w-full p-1 border rounded bg-waGreen text-white text-sm focus:outline-none"
            rows={3}
          />
        ) : (
          <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
        )}
        <p className="text-xs opacity-70 mt-1 text-right">
          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {msg.sender === 'ai' && msg.status === 'generated' && ' (AI Generated)'}
          {msg.sender === 'ai' && msg.status === 'approved' && ' (Approved)'}
        </p>
      </div>
      {isPendingAI && (
        <div className="flex space-x-2 mt-1">
          {isEditing ? (
            <>
              <button onClick={handleSaveEdit} className="p-1.5 text-xs bg-green-500 text-white rounded hover:bg-green-600 flex items-center">
                <CheckCircleIcon className="w-3 h-3 mr-1" /> Save & Send
              </button>
              <button onClick={handleCancelEdit} className="p-1.5 text-xs bg-gray-400 text-white rounded hover:bg-gray-500">Cancel</button>
            </>
          ) : (
            <>
              <button onClick={() => onApproveReply(msg.id)} className="p-1.5 text-xs bg-success text-white rounded hover:bg-green-700 flex items-center">
                <CheckCircleIcon className="w-3 h-3 mr-1" /> Approve
              </button>
              <button onClick={handleEdit} className="p-1.5 text-xs bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center">
                <PencilSquareIcon className="w-3 h-3 mr-1" /> Edit
              </button>
               <button 
                onClick={() => onRegenerateReply(msg.id)} 
                disabled={isGenerating}
                className="p-1.5 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 flex items-center disabled:opacity-50"
              >
                <ArrowPathIcon className="w-3 h-3 mr-1" /> Regenerate
              </button>
              <button onClick={() => onDiscardReply(msg.id)} className="p-1.5 text-xs bg-danger text-white rounded hover:bg-red-700 flex items-center">
                <XCircleIcon className="w-3 h-3 mr-1" /> Discard
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages, currentUserStyle, settings, onSendMessage, onApproveReply, onDiscardReply, onEditAndSendReply, onRegenerateReply, isGenerating, groundingSources
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = () => {
    if (inputText.trim() === '') return;
    // For this simulation, user input is always from 'contact'
    onSendMessage(inputText, 'contact'); 
    setInputText('');
  };

  return (
    <div className="flex flex-col h-full bg-gray-100 rounded-lg shadow-inner">
      <div className="p-3 bg-waBlue text-white rounded-t-lg">
        <h2 className="text-xl font-semibold">Chat Simulation</h2>
        {currentUserStyle && <p className="text-xs opacity-90">AI Style: {currentUserStyle.description.substring(0,50)}...</p>}
      </div>

      <div className="flex-grow p-4 space-y-2 overflow-y-auto bg-cover bg-center" style={{backgroundImage: "url('https://picsum.photos/seed/whatsappbg/800/1200')"}}>
        {messages.map((msg) => (
          <ChatMessage 
            key={msg.id} 
            msg={msg} 
            settings={settings} 
            onApproveReply={onApproveReply}
            onDiscardReply={onDiscardReply}
            onEditAndSendReply={onEditAndSendReply}
            onRegenerateReply={onRegenerateReply}
            isGenerating={isGenerating}
          />
        ))}
        {isGenerating && messages[messages.length-1]?.sender === 'contact' && (
           <div className="flex items-start mb-3">
             <div className="p-3 max-w-xs md:max-w-md shadow bg-white text-dark self-start rounded-r-lg rounded-bl-lg animate-pulse">
                <SparklesIcon className="w-4 h-4 inline mr-1 text-primary"/> Generating reply...
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      
      {groundingSources && groundingSources.length > 0 && (
        <div className="p-2 border-t bg-gray-50 text-xs text-gray-600">
          <strong>Sources:</strong>
          <ul className="list-disc list-inside ml-2">
            {groundingSources.map((source, index) => (
              <li key={index}>
                <a href={source.web?.uri || source.retrievedContext?.uri} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">
                  {source.web?.title || source.retrievedContext?.title || 'Unknown source'}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="p-3 bg-gray-200 border-t border-gray-300 rounded-b-lg">
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder={settings.isEnabled ? "Simulate incoming message..." : "Type your message..."}
            className="flex-grow p-3 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-waBlue text-sm"
            disabled={isGenerating && settings.isEnabled}
          />
          <button
            onClick={handleSend}
            disabled={isGenerating && settings.isEnabled}
            className="p-3 bg-waGreen text-white rounded-full hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-60"
          >
            <PaperAirplaneIcon className="w-5 h-5" />
          </button>
        </div>
        {settings.isEnabled && (
          <p className="text-xs text-secondary mt-1 text-center">
            AI Auto-Reply is {settings.isEnabled ? `ON ${settings.manualApproval ? '(Manual Approval)' : '(Fully Automated)'}` : 'OFF'}. Type a message as if you're a contact.
          </p>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
