import React, { useEffect, useState } from 'react';
import { useFeedback } from '../../lib/feedback.ts';

const SuccessIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>;
const ErrorIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>;
const InfoIcon = () => <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>;

const iconMap = {
  success: <SuccessIcon />,
  error: <ErrorIcon />,
  info: <InfoIcon />,
};

const colorMap = {
  success: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200 border-green-200 dark:border-green-700',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200 border-red-200 dark:border-red-700',
  info: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200 border-sky-200 dark:border-sky-700',
};

const GlobalFeedback: React.FC = () => {
  const { feedback } = useFeedback();
  const [isVisible, setIsVisible] = useState(false);
  const [currentFeedback, setCurrentFeedback] = useState(feedback);

  useEffect(() => {
    if (feedback) {
      setCurrentFeedback(feedback);
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  }, [feedback]);

  if (!currentFeedback) return null;

  return (
    <div
      className={`fixed top-5 right-5 z-[100] p-4 rounded-md shadow-lg flex items-center border transition-all duration-300 ${
        colorMap[currentFeedback.type]
      } ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10'}`}
      role="alert"
    >
      <div className="mr-3 shrink-0">{iconMap[currentFeedback.type]}</div>
      <span className="text-sm font-medium">{currentFeedback.text}</span>
    </div>
  );
};

export default GlobalFeedback;
