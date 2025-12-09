// components/VideoCard.js
import { Feather } from '@expo/vector-icons';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale, verticalScale } from '../utils/responsive';

export default function VideoCard({ video, completed, onPress }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  // ✅ same thumbnail logic as MiniVideoCard
  const thumb =
    video?.thumbnailUrl ||
    video?.thumbnail ||
    "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg";

  return (
    <TouchableOpacity
      style={[styles.card, completed && styles.cardCompleted]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={
        video?.title
          ? `${t("open_video")}: ${video.title}`
          : t("open_video")
      }
    >
      <View style={styles.cardLeft}>
        {/* ✅ Thumbnail replaces badge */}
        <View style={[styles.thumbWrap, completed && styles.thumbWrapCompleted]}>
          <Image source={{ uri: thumb }} style={styles.thumb} />

          {/* play overlay */}
          <View style={styles.thumbOverlay}>
            <Feather name="play" size={moderateScale(16)} color="#fff" />
          </View>

          {/* optional: completed overlay tint */}
          {completed && <View style={styles.completedTint} />}
        </View>

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>
            {video?.title || ""}
          </Text>
          <Text style={styles.description} numberOfLines={2}>
            {Array.isArray(video?.description)
              ? video.description[0]
              : video?.description || ""}
          </Text>
        </View>
      </View>

      {completed && (
        <Feather
          name="check-circle"
          size={moderateScale(22)}
          color={theme.colors.success || "#22c55e"} // safe fallback
        />
      )}
    </TouchableOpacity>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(12),
      padding: moderateScale(14),
      marginBottom: verticalScale(12),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: theme.isDark ? 0.35 : 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    cardCompleted: {
      borderColor: theme.isDark
        ? "rgba(34,197,94,0.6)"
        : "#bbf7d0",
    },

    cardLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: moderateScale(12),
    },

    // ✅ thumbnail box (replaces badge)
    thumbWrap: {
      width: moderateScale(72),
      height: verticalScale(52),
      borderRadius: moderateScale(8),
      overflow: "hidden",
      backgroundColor: theme.colors.border,
      borderWidth: 1.5,
      borderColor: theme.colors.border,
      position: "relative",
    },
    thumbWrapCompleted: {
      borderColor: theme.isDark ? "#22c55e" : "#16a34a",
    },

    thumb: {
      width: "100%",
      height: "100%",
      resizeMode: "cover",
    },

    thumbOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.25)",
      alignItems: "center",
      justifyContent: "center",
    },

    completedTint: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.15)",
    },

    info: {
      flex: 1,
    },
    title: {
      fontSize: moderateScale(16),
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: verticalScale(4),
    },
    description: {
      fontSize: moderateScale(13),
      color: theme.colors.mutedText,
      lineHeight: moderateScale(18),
    },
  });
