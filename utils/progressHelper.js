// utils/progressHelper.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../services/api";

// ====================
// Namespace helpers
// ====================
const ns = (uid) => `user_${uid}`;
const ukey = (uid, key) => `${ns(uid)}/${key}`;

// frontend: 'old' | 'new'  backend: 'OT' | 'NT'
const mapFrontendToBackendTestament = (testament) => {
  if (testament === "old") return "OT";
  if (testament === "new") return "NT";
  return testament;
};

// ====================
// Overall progress
// ====================
export const calculateProgress = async (uid) => {
  if (!uid) return { completed: 0, total: 0, percentage: 0 };

  try {
    const completedDays = await getCompletedDays(uid);

    const [otRes, ntRes] = await Promise.all([
      api.get("/api/videos?testament=OT&limit=500", { skipAuth: true }),
      api.get("/api/videos?testament=NT&limit=500", { skipAuth: true }),
    ]);

    const otTotal = otRes?.total ?? (otRes?.videos?.length || 0);
    const ntTotal = ntRes?.total ?? (ntRes?.videos?.length || 0);

    const totalDays = otTotal + ntTotal;
    const completed = completedDays.length;
    const percentage = totalDays > 0 ? (completed / totalDays) * 100 : 0;

    return { completed, total: totalDays, percentage };
  } catch (e) {
    console.log("calculateProgress error:", e);
    return { completed: 0, total: 0, percentage: 0 };
  }
};

// e.g. returns ["old_1","new_3"]
export const getCompletedDays = async (uid) => {
  if (!uid) return [];

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const prefix = `${ns(uid)}/completed_`;
    const completedKeys = allKeys.filter((k) => k.startsWith(prefix));

    if (completedKeys.length === 0) return [];

    const completedValues = await AsyncStorage.multiGet(completedKeys);
    return completedValues
      .filter(([_, v]) => v === "true")
      .map(([k]) => k.replace(prefix, "")); // -> "old_1"
  } catch {
    return [];
  }
};

// ====================
// Completion helpers
// ====================
// completionKeyOrDay: "old_1" OR 1 (with testament passed separately)
export const isDayCompleted = async (uid, completionKeyOrDay, testament) => {
  if (!uid) return false;

  try {
    let subKey;

    if (
      typeof completionKeyOrDay === "string" &&
      completionKeyOrDay.includes("_")
    ) {
      // "old_1"
      subKey = `completed_${completionKeyOrDay}`;
    } else {
      const day = parseInt(completionKeyOrDay);
      subKey = `completed_${testament}_${day}`;
    }

    const value = await AsyncStorage.getItem(ukey(uid, subKey));
    return value === "true";
  } catch {
    return false;
  }
};

export const markDayAsCompleted = async (
  uid,
  completionKeyOrDay,
  testament
) => {
  if (!uid) return false;

  try {
    let subKey;
    let dayNum;

    if (
      typeof completionKeyOrDay === "string" &&
      completionKeyOrDay.includes("_")
    ) {
      const parts = completionKeyOrDay.split("_");
      if (parts.length !== 2) return false;

      const [t, d] = parts;
      testament = t;
      dayNum = parseInt(d);
      subKey = `completed_${completionKeyOrDay}`;
    } else {
      dayNum = parseInt(completionKeyOrDay);
      subKey = `completed_${testament}_${dayNum}`;
    }

    if (isNaN(dayNum) || dayNum < 1) return false;

    await AsyncStorage.setItem(ukey(uid, subKey), "true");
    await setLastViewed(uid, dayNum, testament);
    return true;
  } catch {
    return false;
  }
};

export const markDayComplete = markDayAsCompleted;

export const markDayIncomplete = async (
  uid,
  completionKeyOrDay,
  testament
) => {
  if (!uid) return false;

  try {
    let subKey;

    if (
      typeof completionKeyOrDay === "string" &&
      completionKeyOrDay.includes("_")
    ) {
      // "old_1"
      subKey = `completed_${completionKeyOrDay}`;
    } else {
      const day = parseInt(completionKeyOrDay);
      subKey = `completed_${testament}_${day}`;
    }

    // cleaner: actually remove the key instead of writing "false"
    await AsyncStorage.removeItem(ukey(uid, subKey));
    return true;
  } catch {
    return false;
  }
};

// ====================
// Continue logic
// ====================
export const getContinueDay = async (uid) => {
  if (!uid) return { day: 1, testament: "old" };

  try {
    const completedDays = await getCompletedDays(uid);
    const lastTestament = await AsyncStorage.getItem(
      ukey(uid, "last_testament")
    );
    const lastDayRaw = await AsyncStorage.getItem(ukey(uid, "last_day"));
    const lastDay = lastDayRaw ? parseInt(lastDayRaw, 10) : null;

    const [otRes, ntRes] = await Promise.all([
      api.get("/api/videos?testament=OT&limit=500", { skipAuth: true }),
      api.get("/api/videos?testament=NT&limit=500", { skipAuth: true }),
    ]);

    const otVideos = (otRes?.videos || []).map((v) => ({
      day: v.day,
      testament: "old",
    }));

    const ntVideos = (ntRes?.videos || []).map((v) => ({
      day: v.day,
      testament: "new",
    }));

    const allVideos = [...otVideos, ...ntVideos].sort(
      (a, b) => a.day - b.day
    );

    // 1) If last viewed exists and is not completed yet, continue there
    if (lastTestament && lastDay) {
      const done = completedDays.includes(`${lastTestament}_${lastDay}`);
      if (!done) return { day: lastDay, testament: lastTestament };

      // 2) otherwise, try next incomplete in same testament
      const sameTestamentVideos = (lastTestament === "old"
        ? otVideos
        : ntVideos
      ).sort((a, b) => a.day - b.day);

      const nextInSame = sameTestamentVideos.find(
        (v) =>
          v.day > lastDay &&
          !completedDays.includes(`${lastTestament}_${v.day}`)
      );

      if (nextInSame) {
        return { day: nextInSame.day, testament: lastTestament };
      }
    }

    // 3) otherwise, first incomplete across all videos
    const nextVideo = allVideos.find(
      (v) => !completedDays.includes(`${v.testament}_${v.day}`)
    );

    return nextVideo || { day: 1, testament: "old" };
  } catch (e) {
    console.log("getContinueDay error:", e);
    return { day: 1, testament: "old" };
  }
};

export const setLastViewed = async (uid, day, testament) => {
  if (!uid) return;
  try {
    await AsyncStorage.setItem(ukey(uid, "last_testament"), testament);
    await AsyncStorage.setItem(ukey(uid, "last_day"), String(day));
  } catch {}
};

export const getNextIncompleteDayForTestament = async (uid, testament) => {
  if (!uid) return null;

  try {
    const completedDays = await getCompletedDays(uid);
    const backendTestament = mapFrontendToBackendTestament(testament);

    const res = await api.get(
      `/api/videos?testament=${backendTestament}&limit=500`,
      { skipAuth: true }
    );

    const videos = (res?.videos || []).map((v) => ({
      day: v.day,
      testament,
    }));

    const nextVideo = videos
      .sort((a, b) => a.day - b.day)
      .find((v) => !completedDays.includes(`${testament}_${v.day}`));

    return nextVideo || null;
  } catch (e) {
    console.log("getNextIncompleteDayForTestament error:", e);
    return null;
  }
};

// ====================
// Testament stats
// ====================
export const getTestamentStatistics = async (uid) => {
  if (!uid) return { old: 0, new: 0 };

  try {
    const completedDays = await getCompletedDays(uid);
    const oldCompleted = completedDays.filter((d) =>
      d.startsWith("old_")
    ).length;
    const newCompleted = completedDays.filter((d) =>
      d.startsWith("new_")
    ).length;
    return { old: oldCompleted, new: newCompleted };
  } catch {
    return { old: 0, new: 0 };
  }
};

export const getTestamentProgress = async (uid, testament) => {
  if (!uid)
    return { completedCount: 0, totalCount: 0, percentage: 0 };

  try {
    const completedDays = await getCompletedDays(uid);
    const backendTestament = mapFrontendToBackendTestament(testament);

    const res = await api.get(
      `/api/videos?testament=${backendTestament}&limit=500`,
      { skipAuth: true }
    );

    const videos = res?.videos || [];
    const totalCount = res?.total ?? videos.length;

    const completedCount = completedDays.filter((d) =>
      d.startsWith(`${testament}_`)
    ).length;

    const percentage =
      totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

    return { completedCount, totalCount, percentage };
  } catch (e) {
    console.log("getTestamentProgress error:", e);
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
};

// ====================
// LOCAL clear (logout use)
// ====================
export const clearLocalUserProgress = async (uid) => {
  if (!uid) return;

  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const prefix = `${ns(uid)}/`;
    const userKeys = allKeys.filter((k) => k.startsWith(prefix));
    if (userKeys.length > 0) {
      await AsyncStorage.multiRemove(userKeys);
    }
  } catch (e) {
    console.log("clearLocalUserProgress error:", e);
  }
};

// ====================
// FULL clear (Profile reset use)
// ====================
export const clearAllProgress = async (uid) => {
  if (!uid) return;

  // local only
  await clearLocalUserProgress(uid);

  // server clear if logged in
  try {
    await api.delete("/api/progress/clear");
  } catch (error) {
    if (error?.status === 401) {
      console.log("clearAllProgress: not logged in, local only.");
      return;
    }
    if (error?.status === 404) {
      console.log("clearAllProgress: no server progress yet.");
      return;
    }
    throw error;
  }
};

export const clearLastViewed = async (uid) => {
  if (!uid) return;

  try {
    await AsyncStorage.multiRemove([
      ukey(uid, "last_testament"),
      ukey(uid, "last_day"),
      ukey(uid, "incompleteSession"),
    ]);
  } catch (e) {
    console.log("clearLastViewed local error:", e);
  }

  try {
    await api.post("/api/progress/last-viewed", {
      testament: "old",
      day: 1,
    });
  } catch (error) {
    if (error?.status === 401) return;
    if (error?.status === 404) return;
    throw error;
  }
};
