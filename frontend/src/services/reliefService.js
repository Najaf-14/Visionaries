import api, { getApi, getApiData } from "./api";

export async function getReliefPlan() {
  return getApiData(await getApi("/relief-plan"));
}

export async function generateReliefPlan() {
  return getApiData(await api.post("/relief-plan/generate"));
}

export async function getShelterInformation() {
  return getApiData(await getApi("/shelter"));
}

export async function getFoodInformation() {
  return getApiData(await getApi("/food"));
}

export async function getTransportInformation() {
  return getApiData(await getApi("/transport"));
}

export async function getMedicalInformation() {
  return getApiData(await getApi("/medical"));
}

export async function getBudgetInformation() {
  return getApiData(await getApi("/budget"));
}

export async function getVolunteerShifts() {
  return getApiData(await getApi("/volunteers"));
}
