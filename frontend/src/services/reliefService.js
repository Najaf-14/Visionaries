import api, { getApi, getApiData } from "./api";

export async function getReliefPlan() {
  return getApiData(await getApi("/relief/plan"));
}

export async function generateReliefPlan() {
  return getApiData(await api.post("/relief/generate"));
}

export async function getShelterInformation() {
  return getApiData(await getApi("/relief/shelter"));
}

export async function getFoodInformation() {
  return getApiData(await getApi("/relief/food"));
}

export async function getTransportInformation() {
  return getApiData(await getApi("/relief/transport"));
}

export async function getMedicalInformation() {
  return getApiData(await getApi("/relief/medical"));
}

export async function getBudgetInformation() {
  return getApiData(await getApi("/relief/budget"));
}

export async function getVolunteerShifts() {
  return getApiData(await getApi("/relief/volunteers"));
}
