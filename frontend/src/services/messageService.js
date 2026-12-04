import api, { getApi, getApiData } from "./api";

export async function getMessages() {
  return getApiData(await getApi("/messages"));
}

export async function submitMessage(message) {
  return getApiData(
    await api.post("/messages", message, {
      headers: { "Content-Type": "application/json" },
    }),
  );
}

export async function uploadMessageFile(file) {
  const formData = new FormData();
  formData.append("file", file);
  return getApiData(
    await api.post("/messages/upload", formData, { timeout: 60000 }),
  );
}

export async function processMessages() {
  return getApiData(
    await api.post("/messages/process", undefined, { timeout: 120000 }),
  );
}
