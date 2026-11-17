import React, { createContext, useContext, useState, useCallback } from 'react';
import { ReaperAiCoachModal } from '../components/ReaperAiCoachModal';

const AiCoachContext = createContext(null);

export const AiCoachProvider = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);

  const openAiCoach = useCallback(() => setIsOpen(true), []);
  const closeAiCoach = useCallback(() => setIsOpen(false), []);
  const toggleAiCoach = useCallback(() => setIsOpen((prev) => !prev), []);

  return (
    <AiCoachContext.Provider value={{ isOpen, openAiCoach, closeAiCoach, toggleAiCoach }}>
      {children}
      <ReaperAiCoachModal isOpen={isOpen} onClose={closeAiCoach} />
    </AiCoachContext.Provider>
  );
};

export const useAiCoach = () => {
  const context = useContext(AiCoachContext);
  if (!context) {
    // Fallback if rendered outside provider so it never throws
    return {
      isOpen: false,
      openAiCoach: () => {},
      closeAiCoach: () => {},
      toggleAiCoach: () => {},
    };
  }
  return context;
};

export default AiCoachContext;
