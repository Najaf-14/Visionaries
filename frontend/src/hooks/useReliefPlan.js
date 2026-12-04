import { useCallback, useContext, useEffect, useRef, useState } from "react";
import AppContext from "../context/AppContext";
import * as reliefService from "../services/reliefService";
import { getApiErrorMessage } from "../services/api";

const resourceRequests = {
  shelter: reliefService.getShelterInformation,
  food: reliefService.getFoodInformation,
  transport: reliefService.getTransportInformation,
  medical: reliefService.getMedicalInformation,
  budget: reliefService.getBudgetInformation,
  volunteers: reliefService.getVolunteerShifts,
};

function withoutResourceSummaries(data) {
  const remaining = { ...data };
  for (const resource of Object.keys(resourceRequests)) {
    delete remaining[resource];
  }
  return remaining;
}

function useReliefPlan() {
  const context = useContext(AppContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const pendingRequests = useRef(0);

  if (!context) {
    throw new Error("useReliefPlan must be used within AppProvider.");
  }
  const { reliefData, dataLoaded, setReliefData, setDataLoaded } = context;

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

  const loadResource = useCallback(
    (resource) => {
      const request = resourceRequests[resource];
      if (!request) throw new Error(`Unknown relief resource: ${resource}`);

      return runRequest(async () => {
        const result = await request();
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          throw new Error(`The backend returned invalid ${resource} information.`);
        }
        if (mounted.current) {
          setReliefData((current) => ({ ...current, [resource]: result }));
          setDataLoaded((current) => ({
            ...current,
            resources: { ...current.resources, [resource]: true },
          }));
        }
        return result;
      });
    },
    [setDataLoaded, setReliefData, runRequest],
  );

  const loadPlan = useCallback(
    () =>
      runRequest(async () => {
        const result = await reliefService.getReliefPlan();
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          throw new Error("The backend returned invalid relief plan data.");
        }
        if (mounted.current) {
          setReliefData((current) => ({
            ...withoutResourceSummaries(current),
            plan: result,
          }));
          setDataLoaded((current) => ({ ...current, plan: true }));
        }
        return result;
      }),
    [setDataLoaded, setReliefData, runRequest],
  );

  const generatePlan = useCallback(
    () =>
      runRequest(
        async () => {
          const result = await reliefService.generateReliefPlan();
          if (!result || !Array.isArray(result.days)) {
            throw new Error("The backend did not return generated plan days.");
          }
          if (mounted.current) {
            setReliefData((current) => ({ ...current, plan: result }));
            setDataLoaded((current) => ({
              ...current,
              plan: true,
              resources: {},
            }));
          }
          return result;
        },
        true,
      ),
    [setDataLoaded, setReliefData, runRequest],
  );

  return {
    reliefData,
    dataLoaded,
    loading,
    error,
    loadPlan,
    loadResource,
    generatePlan,
  };
}

export default useReliefPlan;
