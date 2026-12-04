import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { Accept: "application/json" },
});

const pendingGetRequests = new Map();

export class ApiError extends Error {
  constructor(message, { status = null, code = null, cause = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.cause = cause;
  }
}

function normalizeApiError(error) {
  if (error instanceof ApiError) return error;

  if (!axios.isAxiosError(error)) {
    return new ApiError(
      error instanceof Error ? error.message : "An unexpected error occurred.",
      { cause: error },
    );
  }

  const status = error.response?.status ?? null;
  const responseBody = error.response?.data;
  const message =
    typeof responseBody?.message === "string" && responseBody.message.trim()
      ? responseBody.message
      : status === 429
        ? "The backend rate limit was reached. Wait before trying again."
        : error.code === "ECONNABORTED" || error.code === "ETIMEDOUT"
          ? "The backend request timed out. Try again."
          : error.request
            ? "The backend could not be reached. Start the API server and try again."
            : "The request could not be completed.";
  const code = Array.isArray(responseBody?.errors)
    ? responseBody.errors.find((item) => typeof item?.code === "string")?.code
    : null;

  return new ApiError(message, { status, code: code || error.code || null, cause: error });
}

api.interceptors.response.use(undefined, (error) =>
  Promise.reject(normalizeApiError(error)),
);

export function getApiData(response) {
  const body = response?.data;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError("The backend returned an invalid response.", {
      code: "INVALID_API_RESPONSE",
    });
  }
  if (body.success !== true || !Object.prototype.hasOwnProperty.call(body, "data")) {
    throw new ApiError(
      typeof body.message === "string"
        ? body.message
        : "The backend response did not contain a success envelope.",
      { code: "INVALID_API_RESPONSE" },
    );
  }
  return body.data;
}

export function getApi(path) {
  const existing = pendingGetRequests.get(path);
  if (existing) return existing;

  const request = api
    .get(path)
    .finally(() => {
      if (pendingGetRequests.get(path) === request) {
        pendingGetRequests.delete(path);
      }
    });
  pendingGetRequests.set(path, request);
  return request;
}

export async function getApiHealth() {
  return getApiData(await getApi("/health"));
}

export function getApiErrorMessage(error) {
  return normalizeApiError(error).message;
}

export default api;
