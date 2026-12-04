import { useCallback, useContext, useEffect, useRef, useState } from "react";
import AppContext from "../context/AppContext";
import {
  getMessages as fetchMessages,
  processMessages as processIncomingMessages,
  submitMessage as createMessage,
  uploadMessageFile,
} from "../services/messageService";
import { getApiErrorMessage } from "../services/api";
import {
  getExecutionTraces,
  getTokenStatistics,
} from "../services/traceService";

function getRecords(result, key, label) {
  const records = result?.[key];
  if (!Array.isArray(records)) {
    throw new Error(`The backend ${label} response did not contain a list.`);
  }
  return records;
}

function useMessages() {
  const context = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const pendingRequests = useRef(0);

  if (!context) {
    throw new Error("useMessages must be used within AppProvider.");
  }
  const {
    messages,
    messagesLoaded,
    setMessages,
    setMessagesLoaded,
    setReliefData,
    setConflicts,
    setDataLoaded,
    setTraces,
    setTokenStats,
  } = context;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runRequest = useCallback(async (operation, rethrow = false) => {
    pendingRequests.current += 1;
    if (mounted.current) {
      setLoading(true);
      setError("");
    }

    try {
      return await operation();
    } catch (requestError) {
      if (mounted.current) setError(getApiErrorMessage(requestError));
      if (rethrow) throw requestError;
      return null;
    } finally {
      pendingRequests.current = Math.max(0, pendingRequests.current - 1);
      if (mounted.current) setLoading(pendingRequests.current > 0);
    }
  }, []);

  const loadMessages = useCallback(
    (force = false) => {
      if (!force && messagesLoaded) return Promise.resolve(messages);
      return runRequest(async () => {
        const result = await fetchMessages();
        const records = getRecords(result, "messages", "messages");
        if (mounted.current) {
          setMessages(records);
          setMessagesLoaded(true);
        }
        return records;
      });
    },
    [
      messages,
      messagesLoaded,
      setMessages,
      setMessagesLoaded,
      runRequest,
    ],
  );

  const submitMessage = useCallback(
    (message) =>
      runRequest(async () => {
        const result = await createMessage(message);
        await loadMessages(true);
        return result;
      }, true),
    [loadMessages, runRequest],
  );

  const uploadFile = useCallback(
    (file) =>
      runRequest(async () => {
        const result = await uploadMessageFile(file);
        await loadMessages(true);
        return result;
      }, true),
    [loadMessages, runRequest],
  );

  const processMessages = useCallback(
    () =>
      runRequest(async () => {
        const result = await processIncomingMessages();
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          throw new Error("The backend returned an invalid processing result.");
        }

        if (mounted.current) {
          if (result.plan && typeof result.plan === "object") {
            setReliefData({ plan: result.plan });
          }
          if (Array.isArray(result.conflicts)) {
            setConflicts(result.conflicts);
          }
          setDataLoaded((current) => ({
            ...current,
            plan: Boolean(result.plan && typeof result.plan === "object"),
            resources: {},
            conflicts: Array.isArray(result.conflicts) || current.conflicts,
            traces: false,
            tokenStats: false,
          }));
        }

        const refreshes = await Promise.allSettled([
          fetchMessages(),
          getExecutionTraces(),
          getTokenStatistics(),
        ]);
        const refreshErrors = [];

        if (refreshes[0].status === "fulfilled") {
          try {
            const records = getRecords(refreshes[0].value, "messages", "messages");
            if (mounted.current) {
              setMessages(records);
              setMessagesLoaded(true);
            }
          } catch (refreshError) {
            refreshErrors.push(getApiErrorMessage(refreshError));
          }
        } else {
          refreshErrors.push(getApiErrorMessage(refreshes[0].reason));
        }

        if (refreshes[1].status === "fulfilled") {
          try {
            const records = getRecords(refreshes[1].value, "traces", "trace");
            if (mounted.current) {
              setTraces(records);
              setDataLoaded((current) => ({ ...current, traces: true }));
            }
          } catch (refreshError) {
            refreshErrors.push(getApiErrorMessage(refreshError));
          }
        } else {
          refreshErrors.push(getApiErrorMessage(refreshes[1].reason));
        }

        if (refreshes[2].status === "fulfilled") {
          if (mounted.current) {
            setTokenStats(refreshes[2].value);
            setDataLoaded((current) => ({ ...current, tokenStats: true }));
          }
        } else {
          refreshErrors.push(getApiErrorMessage(refreshes[2].reason));
        }

        if (refreshErrors.length && mounted.current) {
          setError(
            `Processing completed, but some views could not refresh: ${refreshErrors.join(" ")}`,
          );
        }
        return result;
      }, true),
    [
      setConflicts,
      setDataLoaded,
      setMessages,
      setMessagesLoaded,
      setReliefData,
      setTokenStats,
      setTraces,
      runRequest,
    ],
  );

  return {
    messages,
    messagesLoaded,
    loading,
    error,
    clearError: () => setError(""),
    loadMessages,
    submitMessage,
    uploadFile,
    processMessages,
  };
}

export default useMessages;
