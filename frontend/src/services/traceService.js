import { getApi, getApiData } from "./api";

export async function getExecutionTraces() {
  return getApiData(await getApi("/trace"));
}

export async function getTokenStatistics() {
  return getApiData(await getApi("/trace/summary"));
}

export async function getConflicts() {
  return getApiData(await getApi("/trace/conflicts"));
}

export async function getProcessingStatus() {
  return getApiData(await getApi("/trace/status"));
}
