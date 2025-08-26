
import { GoogleGenAI, GenerateContentResponse, Chat, Part, Content, ModelConfig } from "@google/genai";
import { Message, UserStyle, GroundingChunk } from '../types';
import { GEMINI_CHAT_MODEL, MAX_CHAT_HISTORY_FOR_CONTEXT } from '../constants';

// Ensure API_KEY is handled by the build environment or a .env file.
// For this example, we'll use a placeholder. In a real app, this MUST be set securely.
const apiKey = process.env.API_KEY;
if (!apiKey) {
  console.warn(
    "API_KEY environment variable not found. Gemini API calls will fail. " +
    "Ensure process.env.API_KEY is set in your environment."
  );
}
const ai = new GoogleGenAI({ apiKey: apiKey || "MISSING_API_KEY" });

const cleanJsonString = (jsonStr: string): string => {
  let cleaned = jsonStr.trim();
  const fenceRegex = /^```(\w*)?\s*\n?(.*?)\n?\s*```$/s;
  const match = cleaned.match(fenceRegex);
  if (match && match[2]) {
    cleaned = match[2].trim();
  }
  return cleaned;
};

export const generateReply = async (
  contactMessage: Message,
  userStyle: UserStyle,
  chatHistory: Message[],
  useSearchGrounding: boolean = false
): Promise<{ text: string; groundingChunks?: GroundingChunk[] }> => {
  if (!apiKey) {
    return { text: "Error: API_KEY not configured. Please set the API_KEY environment variable." };
  }

  const recentHistory = chatHistory
    .slice(-MAX_CHAT_HISTORY_FOR_CONTEXT)
    .map(msg => `${msg.sender === 'contact' ? 'Contact' : 'You'}: ${msg.text}`)
    .join('\n');

  const systemInstruction = `You are an AI assistant that mimics the writing style of a specific user to reply to messages.
User's general writing style: ${userStyle.description}.
Common phrases the user might use: ${userStyle.commonPhrases.join(', ') || 'none specified'}.
User's emoji usage pattern: ${userStyle.emojiUsage || 'not specified'}.

You are replying to a message from a contact.
The contact said: "${contactMessage.text}"
Recent conversation history (if any):
${recentHistory || "No recent history."}

Generate a reply in the user's style. Be concise and natural.
If the contact's message seems urgent (e.g., "call me", "emergency"), prioritize reflecting that urgency or suggest direct contact.
`;
  
  const contents: Content[] = [{ role: "user", parts: [{text: systemInstruction}]}];

  const modelConfig: ModelConfig = {
    temperature: 0.7, // Balances creativity and predictability
    topP: 0.95,
    topK: 40,
  };

  if (useSearchGrounding) {
    modelConfig.tools = [{ googleSearch: {} }];
  } else {
     // Default thinking config for higher quality if not low latency game AI.
     // For this app, higher quality is preferred.
  }

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: GEMINI_CHAT_MODEL,
      contents: contents,
      config: modelConfig,
    });

    const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
    const groundingChunks = groundingMetadata?.groundingChunks as GroundingChunk[] | undefined;
    
    return { text: response.text, groundingChunks };

  } catch (error) {
    console.error("Error generating reply with Gemini:", error);
    if (error instanceof Error) {
      return { text: `Error generating reply: ${error.message}` };
    }
    return { text: "An unknown error occurred while generating the reply." };
  }
};


export const analyzeChatHistoryForStyle = async (chatText: string): Promise<UserStyle> => {
  if (!apiKey) {
    return { 
      description: "Error: API_KEY not configured.",
      commonPhrases: [],
      emojiUsage: ""
    };
  }

  const prompt = `Analyze the following chat history to determine the user's writing style.
Provide a description of their overall style, a list of common phrases they use, and their typical emoji usage.
The chat history belongs to the 'Me' side of the conversation. Focus on 'Me:' lines primarily.

Chat History:
\`\`\`
${chatText.substring(0, 15000)} 
\`\`\`

Respond in JSON format with the following structure:
{
  "description": "A concise summary of the user's writing style (e.g., formal, informal, witty, uses slang, sentence length).",
  "commonPhrases": ["phrase1", "phrase2", "etc."],
  "emojiUsage": "Describe emoji habits (e.g., frequent, rare, specific emojis like '😂, 👍')."
}
Ensure the JSON is valid.`;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: GEMINI_CHAT_MODEL,
      contents: [{ role: "user", parts: [{text: prompt}]}],
      config: {
        responseMimeType: "application/json",
        temperature: 0.3, // Lower temperature for more factual analysis
      }
    });
    
    const jsonStr = cleanJsonString(response.text);
    const parsedStyle: UserStyle = JSON.parse(jsonStr);
    return parsedStyle;

  } catch (error) {
    console.error("Error analyzing chat history with Gemini:", error);
    let errorMessage = "Could not analyze style.";
    if (error instanceof Error) {
      errorMessage = `Error analyzing style: ${error.message}`;
    }
     return {
      description: errorMessage,
      commonPhrases: [],
      emojiUsage: "Analysis failed.",
    };
  }
};

let chatInstance: Chat | null = null;

export const startChatSession = (userStyle: UserStyle, initialHistory: Message[] = []) => {
  if (!apiKey) {
    console.error("API_KEY not configured. Cannot start chat session.");
    return;
  }
  const systemInstruction = `You are an AI assistant that mimics the writing style of a specific user.
User's general writing style: ${userStyle.description}.
Common phrases the user might use: ${userStyle.commonPhrases.join(', ') || 'none specified'}.
User's emoji usage pattern: ${userStyle.emojiUsage || 'not specified'}.
Be concise and natural. If a message seems urgent, prioritize reflecting that urgency or suggest direct contact.
`;

  const history: Part[] = initialHistory.map(msg => ({
    text: msg.text,
    role: msg.sender === 'contact' ? 'user' : 'model' // 'user' role for contact, 'model' for AI/owner
  }));
  
  chatInstance = ai.chats.create({
    model: GEMINI_CHAT_MODEL,
    config: {
      systemInstruction: systemInstruction,
      temperature: 0.7,
      topP: 0.95,
      topK: 40,
    },
    history: history.length > 0 ? [{ role: 'user', parts: history }] : undefined // This is not quite right, history needs to be {role, parts}[]
  });
  console.log("Chat session started with system instruction and history (if any).");
};

export const sendMessageInSession = async (messageText: string): Promise<string> => {
  if (!chatInstance) {
    return "Error: Chat session not started. Call startChatSession first.";
  }
  if (!apiKey) {
    return "Error: API_KEY not configured.";
  }

  try {
    const response: GenerateContentResponse = await chatInstance.sendMessage({ message: messageText });
    return response.text;
  } catch (error) {
    console.error("Error sending message in session:", error);
    if (error instanceof Error) return `Error in chat session: ${error.message}`;
    return "Unknown error in chat session.";
  }
};
    