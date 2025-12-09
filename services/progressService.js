// services/progressService.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getCompletedDays,
} from "../utils/progressHelper";
import api from "./api";

const ns = (uid) => `user_${uid}`;
const ukey = (uid, key) => `${ns(uid)}/${key}`;

const SAVED_DAYS_KEY = "saved_days";
const LAST_TESTAMENT_KEY = "last_testament";
const LAST_DAY_KEY = "last_day";
const INCOMPLETE_SESSION_KEY = "incompleteSession";

export const getLocalProgress = async (uid) => {
  if (!uid) {
    return {
      completedDays: [],
      savedDays: [],
      lastViewed: null,
      incompleteSession: null,
    };
  }

  const completedDays = await getCompletedDays(uid);

  let savedDays = [];
  try {
    const raw = await AsyncStorage.getItem(ukey(uid, SAVED_DAYS_KEY));
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) savedDays = parsed;
  } catch {
    savedDays = [];
  }

  const lastTestament = await AsyncStorage.getItem(ukey(uid, LAST_TESTAMENT_KEY));
  const lastDayStr = await AsyncStorage.getItem(ukey(uid, LAST_DAY_KEY));
  let lastViewed = null;
  if (lastTestament && lastDayStr) {
    const day = parseInt(lastDayStr, 10);
    if (!Number.isNaN(day)) lastViewed = { testament: lastTestament, day };
  }

  let incompleteSession = null;
  try {
    const raw = await AsyncStorage.getItem(ukey(uid, INCOMPLETE_SESSION_KEY));
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.day && parsed?.testament) incompleteSession = parsed;
  } catch {
    incompleteSession = null;
  }

  return { completedDays, savedDays, lastViewed, incompleteSession };
};

export const applyLocalProgress = async (uid, {
  completedDays = [],
  savedDays = [],
  lastViewed = null,
  incompleteSession = null,
}) => {
  if (!uid) return;

  try {
    // clear only this user's completed keys
    const keys = await AsyncStorage.getAllKeys();
    const prefix = `${ns(uid)}/completed_`;
    const completedKeys = keys.filter((k) => k.startsWith(prefix));
    if (completedKeys.length) await AsyncStorage.multiRemove(completedKeys);

    // write completed keys
    const pairs = completedDays.map((k) => [ukey(uid, `completed_${k}`), "true"]);
    if (pairs.length) await AsyncStorage.multiSet(pairs);

    // savedDays
    await AsyncStorage.setItem(
      ukey(uid, SAVED_DAYS_KEY),
      JSON.stringify(savedDays || [])
    );

    // lastViewed
    if (lastViewed?.testament && lastViewed?.day) {
      await AsyncStorage.setItem(ukey(uid, LAST_TESTAMENT_KEY), lastViewed.testament);
      await AsyncStorage.setItem(ukey(uid, LAST_DAY_KEY), String(lastViewed.day));
    } else {
      await AsyncStorage.multiRemove([
        ukey(uid, LAST_TESTAMENT_KEY),
        ukey(uid, LAST_DAY_KEY),
      ]);
    }

    // incompleteSession
    if (incompleteSession) {
      await AsyncStorage.setItem(
        ukey(uid, INCOMPLETE_SESSION_KEY),
        JSON.stringify(incompleteSession)
      );
    } else {
      await AsyncStorage.removeItem(ukey(uid, INCOMPLETE_SESSION_KEY));
    }
  } catch (e) {
    console.log("applyLocalProgress error:", e);
  }
};

export const downloadAndMergeProgress = async (uid) => {
  if (!uid) return;

  try {
    const local = await getLocalProgress(uid);

    const remoteResponse = await api.get("/api/progress");
    if (!remoteResponse?.success) return;

    const remote = remoteResponse.progress || {};
    const remoteCompleted = remote.completedDays || [];
    const remoteSaved = remote.savedDays || [];
    const remoteLastViewed = remote.lastViewed || null;
    const remoteIncomplete = remote.incompleteSession || null;

    const mergedCompleted = Array.from(
      new Set([...(local.completedDays || []), ...remoteCompleted])
    );
    const mergedSaved = Array.from(
      new Set([...(local.savedDays || []), ...remoteSaved])
    );

    const mergedLastViewed =
      remoteLastViewed?.testament && remoteLastViewed?.day
        ? remoteLastViewed
        : local.lastViewed;

    const mergedIncomplete =
      remoteIncomplete?.day && remoteIncomplete?.testament
        ? remoteIncomplete
        : local.incompleteSession;

    const merged = {
      completedDays: mergedCompleted,
      savedDays: mergedSaved,
      lastViewed: mergedLastViewed || null,
      incompleteSession: mergedIncomplete || null,
    };

    await applyLocalProgress(uid, merged);
    await api.post("/api/progress/sync", merged);
  } catch (e) {
    console.log("downloadAndMergeProgress error:", e);
  }
};

export const syncProgressToServer = async (uid) => {
  if (!uid) return;
  try {
    const local = await getLocalProgress(uid);
    await api.post("/api/progress/sync", local);
  } catch (e) {
    console.log("syncProgressToServer error:", e);
  }
};
