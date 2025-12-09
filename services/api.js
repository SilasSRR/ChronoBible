import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * API CONFIG
 * IMPORTANT: BASE_URL must be your computer's LAN IP
 */
const API_CONFIG = {
  BASE_URL: "https://api-node-chronobible.onrender.com",  // ✔ your backend IP
};

/**
 * Core request wrapper with token injection
 */
export const apiRequest = async (endpoint, options = {}) => {
  try {
    // Get stored token
    const token = await AsyncStorage.getItem("userToken");

    // Prepare headers
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    // Add Bearer token unless skipAuth flag is set
    if (token && !options.skipAuth) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Build full URL
    const url = `${API_CONFIG.BASE_URL}${endpoint}`;

    // ⚠️ DO NOT pass timeout — fetch does not support it
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Parse JSON
    let data = null;
    try {
      data = await response.json();
    } catch (e) {
      data = { message: "Invalid JSON response" };
    }

    // Throw handled API error
    if (!response.ok) {
      throw {
        status: response.status,
        message: data?.message || "Something went wrong",
        data,
      };
    }

    return data;
  } catch (error) {
    // Network or fetch failure
    if (!error.status) {
      throw {
        status: 0,
        message: "Network error. Please check your connection.",
        error,
      };
    }
    throw error;
  }
};

/**
 * API METHODS
 */
export const api = {
  get: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: "GET" }),

  post: (endpoint, body, options = {}) =>
    apiRequest(endpoint, {
      ...options,
      method: "POST",
      body: JSON.stringify(body),
    }),

  put: (endpoint, body, options = {}) =>
    apiRequest(endpoint, {
      ...options,
      method: "PUT",
      body: JSON.stringify(body),
    }),

  delete: (endpoint, options = {}) =>
    apiRequest(endpoint, { ...options, method: "DELETE" }),
};

/**
 * Health check (safe, no timeout)
 */
export const checkBackendHealth = async () => {
  try {
    const response = await fetch(`${API_CONFIG.BASE_URL}/health`);
    const data = await response.json();
    return data.status === "ok";
  } catch (error) {
    console.error("Backend health check failed:", error);
    return false;
  }
};

export default api;
