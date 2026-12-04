import { createContext, useMemo, useState } from "react";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [messages, setMessages] = useState([]);
  const [messagesLoaded, setMessagesLoaded] = useState(false);
  const [reliefData, setReliefData] = useState({});
  const [dataLoaded, setDataLoaded] = useState({
    plan: false,
    resources: {},
    traces: false,
    tokenStats: false,
    conflicts: false,
  });
  const [traces, setTraces] = useState([]);
  const [tokenStats, setTokenStats] = useState(null);
  const [conflicts, setConflicts] = useState([]);

  const value = useMemo(
    () => ({
      messages,
      setMessages,
      messagesLoaded,
      setMessagesLoaded,
      reliefData,
      setReliefData,
      dataLoaded,
      setDataLoaded,
      traces,
      setTraces,
      tokenStats,
      setTokenStats,
      conflicts,
      setConflicts,
    }),
    [messages, messagesLoaded, reliefData, dataLoaded, traces, tokenStats, conflicts],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export default AppContext;
