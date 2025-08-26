
export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai' | 'contact'; // 'user' is the app owner, 'ai' is the bot, 'contact' is the other person
  timestamp: number;
  status?: 'pending' | 'sent' | 'approved' | 'generated';
}

export interface UserStyle {
  description: string;
  commonPhrases: string[];
  emojiUsage: string; // e.g., "frequent", "rare", "specific emojis: 😂, 👍"
}

export interface AutoReplySettings {
  isEnabled: boolean;
  manualApproval: boolean;
  fallbackResponse: string;
  rules: {
    doNotReplyTo: string[]; // List of contact names/numbers
    urgencyKeywords: string[]; // Keywords to detect urgency
  };
}

export enum ChatMode {
  SIMULATION = 'SIMULATION', // User types as contact, AI replies as user
  HELPER = 'HELPER',       // User types as self, AI suggests replies
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  retrievedContext?: {
    uri: string;
    title: string;
  };
}
