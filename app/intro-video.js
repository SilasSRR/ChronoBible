// app/intro-video.js
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { getStatusBarHeight, moderateScale, verticalScale } from '../utils/responsive';

// TODO: replace this with your actual intro video ID or full URL
const INTRO_VIDEO_ID = 'kvwNW4pU6dk';
const introThumb = `https://i.ytimg.com/vi/${INTRO_VIDEO_ID}/hqdefault.jpg`;

export default function IntroVideoScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 6000,
        useNativeDriver: true,
      }).start();
    }, 60000);

    return () => clearTimeout(timer);
  }, [fadeAnim]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackHitSlop}>
          <Feather
            name="arrow-left"
            size={moderateScale(22)}
            color={theme.colors.text}
          />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{t("introduction")}</Text>

        {/* Spacer */}
        <View style={{ width: moderateScale(22) }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Video card */}
        <View style={styles.playerCard}>
          <YoutubePlayer
            height={verticalScale(220)}
            width={'100%'}
            videoId={INTRO_VIDEO_ID}
            play={false}
          />
        </View>

        <Text style={styles.title}>{t("intro_how_plan_works_title")}</Text>
        <Text style={styles.body}>
          {t("intro_how_plan_works_body_1")}
        </Text>

        <Text style={styles.body}>
          {t("intro_how_plan_works_body_2")}
        </Text>
      </ScrollView>

      {/* Floating "Start from Day 1" button */}
      <Animated.View style={{ opacity: fadeAnim }}>
        <TouchableOpacity
          style={styles.startButton}
          activeOpacity={0.9}
          onPress={() => router.push('/video/1?testament=old')}
        >
          <Text style={styles.startButtonText}>{t("start_from_day_1")}</Text>
          <Feather
            name="arrow-right"
            size={moderateScale(16)}
            color={theme.colors.text}
          />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: moderateScale(16),
      paddingTop: getStatusBarHeight() + verticalScale(10),
      paddingBottom: verticalScale(12),
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerBackHitSlop: {
      padding: moderateScale(4),
    },
    headerTitle: {
      fontSize: moderateScale(18),
      fontWeight: '700',
      color: theme.colors.text,
    },
    scrollContent: {
      paddingHorizontal: moderateScale(16),
      paddingTop: verticalScale(16),
      paddingBottom: verticalScale(32),
    },
    playerCard: {
      borderRadius: moderateScale(16),
      overflow: 'hidden',
      backgroundColor: '#000000',
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: verticalScale(20),
    },
    title: {
      fontSize: moderateScale(18),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(8),
    },
    body: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      lineHeight: moderateScale(20),
      marginBottom: verticalScale(10),
    },
    startButton: {
      position: 'absolute',
      right: moderateScale(16),
      bottom: verticalScale(54),
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: moderateScale(14),
      paddingVertical: verticalScale(8),
      borderRadius: moderateScale(20),
      backgroundColor: theme.isDark ? "#0f1b33" : "#effee8ff",
      borderWidth: 1,
      borderColor: theme.colors.primary,
      shadowColor: '#000000ff',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: theme.isDark ? 0.25 : 0.15,
      shadowRadius: 4,
      elevation: 3,
      gap: moderateScale(6),
    },
    startButtonText: {
      fontSize: moderateScale(12),
      fontWeight: '700',
      color: theme.colors.text,
    },
  });
