
import React, { useCallback, useRef } from 'react';
import { UserStyle } from '../types';
import { UploadIcon, SparklesIcon } from './icons';

interface HistoryUploadProps {
  onStyleAnalyzed: (style: UserStyle) => void;
  parseHistoryFunc: (file: File) => Promise<void>;
  isParsing: boolean;
  parsingError: string | null;
  currentUserStyle: UserStyle | null;
}

const HistoryUpload: React.FC<HistoryUploadProps> = ({
  onStyleAnalyzed, // This prop might be redundant if useChatHistoryParser hook updates parent state directly
  parseHistoryFunc,
  isParsing,
  parsingError,
  currentUserStyle
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      await parseHistoryFunc(file);
      // The hook should update the style, which is then passed as currentUserStyle
    }
  }, [parseHistoryFunc]);

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };
  
  return (
    <div className="p-4 bg-white shadow-md rounded-lg">
      <h3 className="text-lg font-semibold mb-3 text-dark flex items-center">
        <SparklesIcon className="w-5 h-5 mr-2 text-primary" />
        Define Your Writing Style
      </h3>
      
      <input
        type="file"
        accept=".txt,.json" // Accept .txt for WhatsApp exports, .json for potential future formats
        onChange={handleFileChange}
        className="hidden"
        ref={fileInputRef}
        disabled={isParsing}
      />
      <button
        onClick={triggerFileInput}
        disabled={isParsing}
        className="w-full flex items-center justify-center px-4 py-2 border border-primary text-primary rounded-md hover:bg-primary hover:text-white transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 disabled:opacity-50"
      >
        <UploadIcon className="w-5 h-5 mr-2" />
        {isParsing ? 'Analyzing History...' : 'Upload Chat History (.txt)'}
      </button>

      {parsingError && <p className="text-danger text-sm mt-2">{parsingError}</p>}
      
      {currentUserStyle && !isParsing && (
        <div className="mt-4 p-3 bg-indigo-50 rounded-md border border-indigo-200">
          <h4 className="text-md font-semibold text-indigo-700 mb-1">Current Style Analysis:</h4>
          <p className="text-sm text-indigo-600"><strong>Description:</strong> {currentUserStyle.description}</p>
          {currentUserStyle.commonPhrases.length > 0 && (
             <p className="text-sm text-indigo-600"><strong>Common Phrases:</strong> {currentUserStyle.commonPhrases.join(', ')}</p>
          )}
          <p className="text-sm text-indigo-600"><strong>Emoji Usage:</strong> {currentUserStyle.emojiUsage}</p>
        </div>
      )}
      <p className="text-xs text-secondary mt-2">
        Upload your exported WhatsApp chat history (.txt file) to help the AI learn your writing style.
        The AI will attempt to analyze your tone, common phrases, and emoji usage. Max 15KB for demo.
      </p>
    </div>
  );
};

export default HistoryUpload;
    