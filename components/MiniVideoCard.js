// components/MiniVideoCard.js
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLanguage } from "../contexts/LanguageContext";
import { useTheme } from "../contexts/ThemeContext";
import { moderateScale, verticalScale } from "../utils/responsive";

export default function MiniVideoCard({
  video,
  testament, // 'old' | 'new'
  onPress,
  onMenuPress,
  index = 0, // ✅ pass index from saved.js for stagger
}) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const thumb =
    video?.thumbnailUrl ||
    video?.thumbnail ||
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg";

  // badge stays OT/NT (short label), but we keep t() ready if needed later
  const badge = testament === "old" ? "OT" : "NT";

  // ----------------------------
  // Entry animation (fade + slide up)
  // ----------------------------
  const entryOpacity = useRef(new Animated.Value(0)).current;
  const entryTranslate = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(entryOpacity, {
        toValue: 1,
        duration: 280,
        delay: index * 60, // stagger
        useNativeDriver: true,
      }),
      Animated.timing(entryTranslate, {
        toValue: 0,
        duration: 280,
        delay: index * 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, entryOpacity, entryTranslate]);

  // ----------------------------
  // Press bounce animation
  // ----------------------------
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      speed: 30,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const pressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 20,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.card,
        {
          opacity: entryOpacity,
          transform: [{ translateY: entryTranslate }, { scale }],
        },
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        android_ripple={{ color: theme.isDark ? "#ffffff10" : "#00000010" }}
        style={styles.pressable}
        accessibilityRole="button"
        accessibilityLabel={
          video?.title
            ? `${t("open_video")}: ${video.title}`
            : t("open_video")
        }
      >
        {/* Thumbnail */}
        <Image source={{ uri: thumb }} style={styles.thumb} />

        {/* Play icon overlay */}
        <View style={styles.playOverlay}>
          <Ionicons
            name="play-circle"
            size={moderateScale(34)}
            color="#ffffffee"
          />
        </View>

        {/* OT/NT badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>

        {/* 3-dot menu */}
        <Pressable
          hitSlop={10}
          onPress={onMenuPress}
          style={styles.menuBtn}
          accessibilityRole="button"
          accessibilityLabel={t("open_menu")}
        >
          <Ionicons
            name="ellipsis-vertical"
            size={moderateScale(16)}
            color="#ffffff"
          />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    card: {
      width: "48%",
      marginBottom: verticalScale(12),
      borderRadius: moderateScale(12),
      backgroundColor: theme.colors.card,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: theme.colors.border,
      elevation: 2,
      shadowColor: "#000",
      shadowOpacity: theme.isDark ? 0.35 : 0.08,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
    },
    pressable: {
      position: "relative",
    },
    thumb: {
      width: "100%",
      height: verticalScale(110),
      backgroundColor: theme.colors.border,
    },
    playOverlay: {
      position: "absolute",
      top: "35%",
      alignSelf: "center",
    },
    badge: {
      position: "absolute",
      top: verticalScale(8),
      left: moderateScale(8),
      backgroundColor: theme.isDark
        ? "rgba(0,0,0,0.75)"
        : "rgba(0,0,0,0.8)",
      paddingHorizontal: moderateScale(8),
      paddingVertical: verticalScale(2),
      borderRadius: moderateScale(6),
      borderWidth: theme.isDark ? 1 : 0,
      borderColor: theme.isDark ? "rgba(255,255,255,0.2)" : "transparent",
    },
    badgeText: {
      color: "white",
      fontSize: moderateScale(11),
      fontWeight: "800",
      letterSpacing: 0.8,
    },
    menuBtn: {
      position: "absolute",
      top: verticalScale(6),
      right: moderateScale(6),
      backgroundColor: "rgba(0,0,0,0.6)",
      borderRadius: moderateScale(12),
      padding: moderateScale(4),
      borderWidth: theme.isDark ? 1 : 0,
      borderColor: theme.isDark ? "rgba(255,255,255,0.15)" : "transparent",
    },
  });
