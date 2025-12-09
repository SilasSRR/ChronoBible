// app/saved.js
import { Ionicons, Octicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { syncProgressToServer } from "../services/progressService";

import MiniVideoCard from "../components/MiniVideoCard";
import { showSnackbar } from "../components/Snackbar";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { api } from "../services/api";
import { moderateScale, verticalScale } from "../utils/responsive";

const ns = (uid) => `user_${uid}`;
const ukey = (uid, key) => `${ns(uid)}/${key}`;

const SavedScreen = memo(function SavedScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const uid = user?.id;

  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [savedEntries, setSavedEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [menuItem, setMenuItem] = useState(null);

  const lastFetchTime = useRef(0);
  const CACHE_DURATION = 5000;

  // -----------------------------
  // Bottom sheet animation hooks
  // -----------------------------
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslate = useRef(new Animated.Value(260)).current;
  const panY = useRef(new Animated.Value(0)).current;

  const resetPan = () => panY.setValue(0);

  const openSheet = () => {
    resetPan();
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(sheetTranslate, {
        toValue: 0,
        speed: 18,
        bounciness: 6,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeSheet = () => {
    Animated.parallel([
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslate, {
        toValue: 260,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      resetPan();
      setMenuItem(null);
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => g.dy > 6,
        onPanResponderMove: (_, g) => {
          if (g.dy > 0) panY.setValue(g.dy);
        },
        onPanResponderRelease: (_, g) => {
          const shouldClose = g.dy > 90 || g.vy > 1.1;
          if (shouldClose) closeSheet();
          else {
            Animated.spring(panY, {
              toValue: 0,
              bounciness: 6,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    []
  );

  const sheetAnimatedStyle = {
    transform: [{ translateY: Animated.add(sheetTranslate, panY) }],
  };

  useEffect(() => {
    if (menuItem) openSheet();
    else closeSheet();
  }, [menuItem]);

  const parseSavedKeys = (savedList) => {
    if (!Array.isArray(savedList)) return [];

    return savedList
      .map((key) => {
        if (typeof key !== "string" || !key.includes("_")) return null;

        const [testament, dayStr] = key.split("_");
        const day = parseInt(dayStr, 10);

        if (!day || !["old", "new"].includes(testament)) return null;

        return {
          key,
          testament,
          testamentCode: testament === "old" ? "OT" : "NT",
          day,
        };
      })
      .filter(Boolean);
  };

  const fetchSavedVideos = useCallback(
    async (force = false) => {
      if (!uid) {
        setSavedEntries([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      try {
        const now = Date.now();
        if (
          !force &&
          now - lastFetchTime.current < CACHE_DURATION &&
          savedEntries.length > 0
        ) return;

        if (!force) setIsLoading(true);

        let savedList = [];
        try {
          const raw = await AsyncStorage.getItem(ukey(uid, "saved_days"));
          if (raw) savedList = JSON.parse(raw);
        } catch (e) {
          console.log("Error reading saved_days", e);
        }

        const parsed = parseSavedKeys(savedList);

        if (parsed.length === 0) {
          setSavedEntries([]);
          lastFetchTime.current = now;
          return;
        }

        const results = await Promise.all(
          parsed.map(async (entry) => {
            try {
              const data = await api.get(
                `/api/videos/by-day?testament=${entry.testamentCode}&day=${entry.day}`,
                { skipAuth: true }
              );
              const video =
                Array.isArray(data) && data.length > 0 ? data[0] : null;
              return { ...entry, video };
            } catch {
              return { ...entry, video: null };
            }
          })
        );

        setSavedEntries(results);
        lastFetchTime.current = now;
      } catch (error) {
        console.log("fetchSavedVideos error:", error);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [savedEntries.length, uid]
  );

  useFocusEffect(
    useCallback(() => {
      fetchSavedVideos(true);
    }, [fetchSavedVideos])
  );

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchSavedVideos(true);
  };

  const handleBack = () => router.back();

  const handleOpenVideo = (entry) => {
    router.push(`/video/${entry.day}?testament=${entry.testament}`);
  };

  const handleUnsave = async (entry) => {
    if (!uid) return;

    try {
      const raw = await AsyncStorage.getItem(ukey(uid, "saved_days"));
      const list = raw ? JSON.parse(raw) : [];
      const updated = list.filter((k) => k !== entry.key);

      await AsyncStorage.setItem(
        ukey(uid, "saved_days"),
        JSON.stringify(updated)
      );

      setSavedEntries((prev) => prev.filter((e) => e.key !== entry.key));
      showSnackbar(t("removed_from_saved"));

      // 🔁 push change to backend
      try {
        await syncProgressToServer(uid);
      } catch (e) {
        console.log("syncProgressToServer error (unsave):", e);
      }

    } catch (error) {
      console.log("handleUnsave error:", error);
    }
  };

  // ---- UI gates ----
  if (!uid) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Ionicons
              name="chevron-back"
              size={moderateScale(24)}
              color={theme.colors.text}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          <View style={styles.headerTitleWrapper}>
            <Text style={styles.headerTitle}>{t("saved_videos")}</Text>
            <Text style={styles.headerSubtitle}>{t("login_required")}</Text>
          </View>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.gateContainer}>
          <Text style={styles.gateTitle}>{t("login_required")}</Text>
          <Text style={styles.gateText}>{t("saved_login_gate_text")}</Text>
          <TouchableOpacity
            style={styles.gateButton}
            onPress={() => router.push("/login")}
          >
            <Text style={styles.gateButtonText}>{t("login_signup")}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading && savedEntries.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>{t("loading_saved_videos")}</Text>
      </View>
    );
  }

  const hasSaved = savedEntries.length > 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons
            name="chevron-back"
            size={moderateScale(24)}
            color={theme.colors.text}
            style={styles.backIcon}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleWrapper}>
          <Text style={styles.headerTitle}>{t("saved_videos")}</Text>
          <Text style={styles.headerSubtitle}>
            {hasSaved
              ? t("saved_count").replace("{count}", String(savedEntries.length))
              : t("no_saved_videos_yet")}
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {hasSaved ? (
        <FlatList
          data={savedEntries}
          keyExtractor={(item) => item.key}
          renderItem={({ item, index }) => (
            <MiniVideoCard
              video={item.video}
              testament={item.testament}
              index={index}
              onPress={() => handleOpenVideo(item)}
              onMenuPress={() => setMenuItem(item)}
            />
          )}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          contentContainerStyle={styles.listContent}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>{t("no_saved_videos_yet")}</Text>
          <Text style={styles.emptyText}>{t("tap_bookmark_to_save")}</Text>
        </View>
      )}

      {menuItem && (
        <Animated.View style={[styles.menuOverlay, { opacity: overlayOpacity }]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet} />

          <Animated.View
            {...panResponder.panHandlers}
            style={[styles.menuSheet, sheetAnimatedStyle]}
          >
            <View style={styles.sheetHandle} />

            <TouchableOpacity
              style={styles.menuOption}
              activeOpacity={0.8}
              onPress={() => {
                handleUnsave(menuItem);
                closeSheet();
              }}
            >
              <View style={styles.menuIconCircle}>
                <Octicons
                  name="bookmark-slash"
                  size={36}
                  color={theme.colors.text}
                />
              </View>
              <Text style={styles.menuOptionText}>{t("unsave")}</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
});

export default SavedScreen;

// ---- styles unchanged ----
const makeStyles = (theme) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingTop: verticalScale(44),
      paddingBottom: verticalScale(12),
      paddingHorizontal: moderateScale(16),
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    backButton: { padding: moderateScale(4) },
    backIcon: {
      backgroundColor: theme.isDark ? "#2b2a2aff" : "#e5e7eb",
      padding: moderateScale(8),
      borderRadius: moderateScale(20),
    },
    headerTitleWrapper: { flex: 1, alignItems: "center" },
    headerTitle: {
      fontSize: moderateScale(20),
      fontWeight: "700",
      color: theme.colors.text,
    },
    headerSubtitle: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
      marginTop: verticalScale(2),
    },
    headerSpacer: { width: moderateScale(28) },
    listContent: {
      padding: moderateScale(16),
      paddingBottom: verticalScale(32),
    },
    loadingContainer: {
      flex: 1, justifyContent: "center", alignItems: "center",
      paddingHorizontal: moderateScale(20),
      backgroundColor: theme.colors.background,
    },
    loadingText: {
      marginTop: verticalScale(10),
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
    },
    emptyState: {
      flex: 1, justifyContent: "center", alignItems: "center",
      paddingHorizontal: moderateScale(24),
    },
    emptyTitle: {
      fontSize: moderateScale(18),
      fontWeight: "700",
      color: theme.colors.text,
      marginBottom: verticalScale(8),
    },
    emptyText: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      textAlign: "center",
    },
    gateContainer: {
      flex: 1, alignItems: "center", justifyContent: "center",
      paddingHorizontal: moderateScale(24),
    },
    gateTitle: {
      fontSize: moderateScale(18), fontWeight: "700",
      color: theme.colors.text, marginBottom: verticalScale(8),
    },
    gateText: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      textAlign: "center",
      marginBottom: verticalScale(20),
    },
    gateButton: {
      paddingHorizontal: moderateScale(20),
      paddingVertical: verticalScale(10),
      borderRadius: moderateScale(999),
      backgroundColor: theme.colors.text,
    },
    gateButtonText: {
      color: theme.colors.background, fontWeight: "600", fontSize: moderateScale(14),
    },
    menuOverlay: {
      position: "absolute", left: 0, top: 0, right: 0, bottom: 0,
      backgroundColor: theme.isDark
        ? "rgba(0,0,0,0.6)"
        : "rgba(0,0,0,0.35)",
      justifyContent: "flex-end",
    },
    menuSheet: {
      backgroundColor: theme.colors.card,
      borderTopLeftRadius: moderateScale(18),
      borderTopRightRadius: moderateScale(18),
      paddingTop: verticalScale(8),
      paddingBottom: verticalScale(20),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    sheetHandle: {
      alignSelf: "center",
      width: moderateScale(40),
      height: verticalScale(4),
      borderRadius: moderateScale(999),
      backgroundColor: theme.colors.border,
      marginBottom: verticalScale(8),
    },
    menuOption: {
      alignItems: "center", justifyContent: "center",
      paddingVertical: verticalScale(18), gap: verticalScale(8),
    },
    menuIconCircle: {
      width: moderateScale(70), height: moderateScale(70),
      borderRadius: moderateScale(35),
      borderWidth: 2, borderColor: theme.colors.border,
      alignItems: "center", justifyContent: "center",
      backgroundColor: theme.colors.card,
    },
    menuOptionText: {
      fontSize: moderateScale(18),
      fontWeight: "800",
      color: theme.colors.text,
    },
  });
