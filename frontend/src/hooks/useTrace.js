import { useCallback, useContext, useEffect, useRef, useState } from "react";
import AppContext from "../context/AppContext";
import {
  getConflicts as fetchConflicts,
  getExecutionTraces,
  getTokenStatistics,
} from "../services/traceService";
import { getApiErrorMessage } from "../services/api";

function useTrace() {
  const context = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const pendingRequests = useRef(0);

  if (!context) {
    throw new Error("useTrace must be used within AppProvider.");
  }
  const {
    traces,
    tokenStats,
    conflicts,
    dataLoaded,
    setTraces,
    setTokenStats,
    setConflicts,
    setDataLoaded,
  } = context;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runRequest = useCallback(async (operation) => {
    pendingRequests.current += 1;
    if (mounted.current) {
      setLoading(true);
      setError("");
    }

    try {
      return await operation();
    } catch (requestError) {
      if (mounted.current) setError(getApiErrorMessage(requestError));
      return null;
    } finally {
      pendingRequests.current = Math.max(0, pendingRequests.current - 1);
      if (mounted.current) setLoading(pendingRequests.current > 0);
    }
  }, []);

  const loadTraces = useCallback(
    () =>
      runRequest(async () => {
        const result = await getExecutionTraces();
        if (!Array.isArray(result?.traces)) {
          throw new Error("The trace response did not contain a trace list.");
        }
        if (mounted.current) {
          setTraces(result.traces);
          setDataLoaded((current) => ({ ...current, traces: true }));
        }
        return result.traces;
      }),
    [setDataLoaded, setTraces, runRequest],
  );

  const loadTokens = useCallback(
    () =>
      runRequest(async () => {
        const result = await getTokenStatistics();
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          throw new Error("The token summary response is invalid.");
        }
        if (mounted.current) {
          setTokenStats(result);
          setDataLoaded((current) => ({ ...current, tokenStats: true }));
        }
        return result;
      }),
    [setDataLoaded, setTokenStats, runRequest],
  );

  const loadConflicts = useCallback(
    () =>
      runRequest(async () => {
        const result = await fetchConflicts();
        if (!Array.isArray(result?.conflicts)) {
          throw new Error("The conflict response did not contain a conflict list.");
        }
        if (mounted.current) {
          setConflicts(result.conflicts);
          setDataLoaded((current) => ({ ...current, conflicts: true }));
        }
        return result.conflicts;
      }),
    [setConflicts, setDataLoaded, runRequest],
  );

  return {
    traces,
    tokenStats,
    conflicts,
    dataLoaded,
    loading,
    error,
    loadTraces,
    loadTokens,
    loadConflicts,
  };
}

export default useTrace;
