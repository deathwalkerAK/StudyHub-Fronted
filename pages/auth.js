import { API_BASE_URL } from "../api-config.js";

let refreshAccessTokenRequest;

function refreshAccessToken() {
  if (!refreshAccessTokenRequest) {
    refreshAccessTokenRequest = fetch(
      `${API_BASE_URL}/api/v1/auth/refresh-access-token`,
      {
        method: "POST",
        credentials: "include",
      },
    )
      .then((response) => response.ok)
      .finally(() => {
        refreshAccessTokenRequest = null;
      });
  }

  return refreshAccessTokenRequest;
}

async function apiRequest(url, options = {}) {
  try {
    const sendRequest = () =>
      fetch(url, {
        ...options,
        credentials: "include",
      });
    let response = await sendRequest();

    if (response.status === 401) {
      const refreshed = await refreshAccessToken();
      if (!refreshed) {
        window.location.href = "../../login/login.html";
        return;
      }

      response = await sendRequest();
    }

    if (response.status === 401) {
      window.location.href = "../../login/login.html";
      return;
    }

    const contentType = response.headers.get("content-type") || "";
    let result = {};
    if (contentType.includes("json")) {
      result = await response.json();
    } else if (response.ok) {
      throw new Error(`Expected a JSON response from ${url}.`);
    }

    if (!response.ok) {
      const error = new Error(
        (result && result.message) ||
          `Request failed with status ${response.status}.`,
      );
      error.status = response.status;
      error.url = url;
      throw error;
    }

    return result;
  } catch (error) {
    throw error;
  }
}

export {apiRequest};