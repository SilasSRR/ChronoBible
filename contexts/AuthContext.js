// contexts/AuthContext.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import * as authService from "../services/authService";
import {
  downloadAndMergeProgress,
  syncProgressToServer,
} from "../services/progressService";
import { clearLocalUserProgress } from "../utils/progressHelper";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const updateUserProfile = async (updates) => {
    try {
      const res = await api.put("/api/user/profile", updates);
      const updatedUser = res.user || res.data?.user || res.data || updates;

      setUser((prev) => ({ ...(prev || {}), ...updatedUser }));

      try {
        await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      } catch (e) {
        console.log("Error saving updated user", e);
      }

      return updatedUser;
    } catch (error) {
      console.log("updateUserProfile error:", error);
      throw error;
    }
  };

  const checkAuthStatus = async () => {
    try {
      const token = await AsyncStorage.getItem("userToken");
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      const result = await authService.verifyToken();

      if (result.success && result.user) {
        setUser(result.user);
        await downloadAndMergeProgress(result.user.id);
      } else {
        setUser(null);
        await AsyncStorage.multiRemove(["userToken", "userInfo"]);
      }
    } catch (err) {
      console.log("Verify error:", err);
      setUser(null);
      await AsyncStorage.multiRemove(["userToken", "userInfo"]);
    }

    setLoading(false);
  };

  const login = async (email, password) => {
    const result = await authService.login(email, password);

    if (result.success && result.user) {
      setUser(result.user);
      await downloadAndMergeProgress(result.user.id);
      return { success: true };
    }

    return { success: false, message: result.message || "Login failed" };
  };

  const register = async (name, email, password) => {
    try {
      const result = await authService.register(name, email, password);

      if (result.success && result.user) {
        setUser(result.user);
        await syncProgressToServer(result.user.id);
        return { success: true };
      }

      return {
        success: false,
        message: result.message || "Registration failed",
      };
    } catch (error) {
      console.error("Register error:", error);
      return {
        success: false,
        message: error.message || "Registration failed",
      };
    }
  };

  // 🔹 NEW: Google login using backend /api/auth/google
  const loginWithGoogle = async (idToken) => {
    try {
      console.log("loginWithGoogle received idToken:", idToken?.slice(0, 40), "...");

      if (!idToken) {
        return { success: false, message: "No idToken provided to loginWithGoogle" };
      }

      // 👇 IMPORTANT: adjust path depending on your api baseURL
      // If api baseURL = "http://.../api", use "/auth/google"
      // If api baseURL = "http://...", use "/api/auth/google"
      const res = await api.post("/api/auth/google", { idToken });

      // If api is Axios, data is in res.data
      const data = res.data || res;
      console.log("Google login backend response:", data);

      if (data.success && data.user && data.token) {
        setUser(data.user);

        await AsyncStorage.setItem("userToken", data.token);
        await AsyncStorage.setItem("userInfo", JSON.stringify(data.user));

        await downloadAndMergeProgress(data.user.id);

        return { success: true };
      }

      return {
        success: false,
        message: data.message || "Google login failed",
      };
    } catch (error) {
      console.error("Google login error (frontend):", error?.response?.data || error);
      return {
        success: false,
        message:
          error?.response?.data?.message || error.message || "Google login failed",
      };
    }
  };


  const logout = async () => {
    const uid = user?.id;

    // push latest to server
    if (uid) {
      try {
        await syncProgressToServer(uid);
      } catch (e) {
        console.log("Error syncing before logout:", e);
      }
    }

    // remove token etc
    await authService.logout();

    // IMPORTANT: clear ONLY local user namespace so UI resets
    if (uid) {
      await clearLocalUserProgress(uid);
    }

    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateUserProfile,
        loginWithGoogle, // 👈 expose Google login
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
