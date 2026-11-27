import { ReactNode, createContext, useContext, useState } from 'react';

interface AppState {
  mode: 'merge' | 'split';
  setMode: (mode: 'merge' | 'split') => void;
}

const AppContext = createContext<AppState | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<'merge' | 'split'>('merge');
  return (
    <AppContext.Provider value={{ mode, setMode }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
