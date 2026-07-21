import React, { createContext, useContext, useState, useCallback } from "react";

const AutomationContext = createContext({
  running: false,
  generatingIdeas: false,
  setRunning: () => {},
  setGeneratingIdeas: () => {},
});

export function AutomationProvider({ children }) {
  const [running, setRunning] = useState(false);
  const [generatingIdeas, setGeneratingIdeas] = useState(false);

  return (
    <AutomationContext.Provider value={{ running, generatingIdeas, setRunning, setGeneratingIdeas }}>
      {children}
    </AutomationContext.Provider>
  );
}

export function useAutomationContext() {
  return useContext(AutomationContext);
}
