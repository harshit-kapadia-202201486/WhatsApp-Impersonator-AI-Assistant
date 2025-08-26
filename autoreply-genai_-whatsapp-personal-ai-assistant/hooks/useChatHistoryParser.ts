
import { useState, useCallback } from 'react';
import { UserStyle } from '../types';
import { analyzeChatHistoryForStyle } from '../services/geminiService';
import { DEFAULT_USER_STYLE_DESCRIPTION } from '../constants';

// Basic heuristic, actual WhatsApp exports might vary
const WHATSAPP_MESSAGE_REGEX = /(\d{1,2}\/\d{1,2}\/\d{2,4}, \d{1,2}:\d{2}\s?[apAP][mM]?) - ([^:]+): (.*)/;

interface ParsedLine {
  timestamp?: string;
  sender?: string;
  message?: string;
}

export const useChatHistoryParser = (): {
  userStyle: UserStyle | null;
  isParsing: boolean;
  error: string | null;
  parseHistory: (file: File) => Promise<void>;
  resetStyle: () => void;
} => {
  const [userStyle, setUserStyle] = useState<UserStyle | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const parseHistory = useCallback(async (file: File) => {
    setIsParsing(true);
    setError(null);
    const reader = new FileReader();

    reader.onload = async (e) => {
      const text = e.target?.result as string;
      if (!text) {
        setError("File is empty or could not be read.");
        setIsParsing(false);
        return;
      }

      try {
        // For this demo, we'll send the raw text to Gemini for analysis
        // In a real app, more sophisticated client-side pre-processing might occur
        const analyzedStyle = await analyzeChatHistoryForStyle(text);
        if (analyzedStyle.description.startsWith("Error:")) {
            setError(analyzedStyle.description);
            setUserStyle({
                description: DEFAULT_USER_STYLE_DESCRIPTION,
                commonPhrases: [],
                emojiUsage: "Could not determine from history."
            });
        } else {
            setUserStyle(analyzedStyle);
        }
      } catch (err) {
        console.error("Error during style analysis:", err);
        setError("Failed to analyze chat history for style. Using default.");
        setUserStyle({
            description: DEFAULT_USER_STYLE_DESCRIPTION,
            commonPhrases: [],
            emojiUsage: "Analysis failed."
        });
      } finally {
        setIsParsing(false);
      }
    };

    reader.onerror = () => {
      setError("Failed to read the file.");
      setIsParsing(false);
    };

    reader.readAsText(file);
  }, []);

  const resetStyle = useCallback(() => {
    setUserStyle(null);
    setError(null);
  }, []);

  return { userStyle, isParsing, error, parseHistory, resetStyle };
};
