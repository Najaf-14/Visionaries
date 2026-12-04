import { getApi, getApiData } from "./api";

export async function getExecutionTraces() {
  return getApiData(await getApi("/traces"));
}

export async function getTokenStatistics() {
  return getApiData(await getApi("/traces/tokens"));
}

export async function getConflicts() {
  return getApiData(await getApi("/conflicts"));
}

export async function getProcessingStatus() {
  return getApiData(await getApi("/trace/status"));
}
