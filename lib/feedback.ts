import React, { createContext, useState, useContext, useCallback } from 'react';

export type FeedbackType = 'success' | 'error' | 'info';

interface FeedbackMessage {
  text: string;
  type: FeedbackType;
}

interface FeedbackContextType {
  feedback: FeedbackMessage | null;
  showFeedback: (text: string, type: FeedbackType, duration?: number) => void;
}

const FeedbackContext = createContext<FeedbackContextType | undefined>(undefined);

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);

  const showFeedback = useCallback((text: string, type: FeedbackType, duration = 4000) => {
    setFeedback({ text, type });
    setTimeout(() => {
      setFeedback(null);
    }, duration);
  }, []);

  return React.createElement(FeedbackContext.Provider, { value: { feedback, showFeedback } }, children);
};

export const useFeedback = () => {
  const context = useContext(FeedbackContext);
  if (context === undefined) {
    throw new Error('useFeedback must be used within a FeedbackProvider');
  }
  return context;
};