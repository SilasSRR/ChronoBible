// app/(tabs)/home.js
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { memo, useCallback, useRef, useState } from 'react';
import {
  Animated,
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import { useAuth } from "../../contexts/AuthContext";
import { useLanguage } from "../../contexts/LanguageContext";
import { useTheme } from "../../contexts/ThemeContext";

import ProgressBar from '../../components/ProgressBar';
import WelcomeCarousel from '../../components/WelcomeCarousel';
import { api } from '../../services/api';
import {
  calculateProgress,
  getContinueDay,
  getTestamentStatistics,
  isDayCompleted,
} from '../../utils/progressHelper';
import {
  getStatusBarHeight,
  moderateScale,
  verticalScale,
} from '../../utils/responsive';

const INTRO_AUTO_SHOWN_KEY = '@introOverlayShown_v2';
const INTRO_VIDEO_ID = 'kvwNW4pU6dk';

const HomeScreen = memo(function HomeScreen() {
  const [progress, setProgress] = useState({
    completed: 0,
    total: 0,
    percentage: 0,
  });

  const logo = require('../../assets/images/logo.png');

  const { theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const uid = user?.id;
  const styles = makeStyles(theme);

  // Main "Continue" button
  const [continueDay, setContinueDay] = useState({
    day: 1,
    testament: 'old',
  });

  // Testament stats (completed count only)
  const [testamentProgress, setTestamentProgress] = useState({
    old: 0,
    new: 0,
  });

  // Small "Continue where you left off" card
  const [resumeDay, setResumeDay] = useState(null); // { day, testament } | null
  const [resumeVideo, setResumeVideo] = useState(null); // backend video object
  const [showResumeCard, setShowResumeCard] = useState(false);

  // First-launch intro overlay
  const [showIntroOverlay, setShowIntroOverlay] = useState(false);
  const introFadeAnim = useRef(new Animated.Value(0)).current;

  const lastFetchTime = useRef(0);
  const CACHE_DURATION = 2000; // 2 seconds
  const lastUidRef = useRef(uid);

  const introThumb = `https://i.ytimg.com/vi/${INTRO_VIDEO_ID}/hqdefault.jpg`;

  const loadData = useCallback(async () => {
    const now = Date.now();

    // If user changed (logout/login), reset cache for new uid
    if (lastUidRef.current !== uid) {
      lastUidRef.current = uid;
      lastFetchTime.current = 0;
    }

    if (now - lastFetchTime.current < CACHE_DURATION) {
      return;
    }

    try {
      const [prog, nextDayInfo, testamentStats] = await Promise.all([
        calculateProgress(uid),
        getContinueDay(uid),
        getTestamentStatistics(uid),
      ]);

      setProgress(prog);
      setContinueDay(nextDayInfo);
      setTestamentProgress(testamentStats);
      lastFetchTime.current = now;

      // Handle "incompleteSession" for the small resume card
      try {
        if (!uid) {
          setResumeDay(null);
          setResumeVideo(null);
          setShowResumeCard(false);
        } else {
          const SESSION_KEY = `user_${uid}/incompleteSession`;
          const sessionRaw = await AsyncStorage.getItem(SESSION_KEY);

          if (sessionRaw) {
            const sess = JSON.parse(sessionRaw);

            if (sess && sess.day && sess.testament) {
              const completionKey = `${sess.testament}_${sess.day}`;
              const completed = await isDayCompleted(uid, completionKey);

              if (!completed) {
                const cleanSession = {
                  day: Number(sess.day),
                  testament: sess.testament,
                };
                setResumeDay(cleanSession);

                try {
                  const backendTestament =
                    cleanSession.testament === 'old' ? 'OT' : 'NT';

                  const data = await api.get(
                    `/api/videos/by-day?testament=${backendTestament}&day=${cleanSession.day}`,
                    { skipAuth: true }
                  );

                  const firstVideo =
                    Array.isArray(data) && data.length > 0 ? data[0] : null;

                  if (firstVideo) {
                    setResumeVideo(firstVideo);
                    setShowResumeCard(true);
                  } else {
                    setResumeVideo(null);
                    setShowResumeCard(false);
                  }
                } catch (e) {
                  console.log('Error fetching resume video from backend', e);
                  setResumeVideo(null);
                  setShowResumeCard(false);
                }
              } else {
                setResumeDay(null);
                setResumeVideo(null);
                setShowResumeCard(false);
                await AsyncStorage.removeItem(SESSION_KEY);
              }
            } else {
              setResumeDay(null);
              setResumeVideo(null);
              setShowResumeCard(false);
            }
          } else {
            setResumeDay(null);
            setResumeVideo(null);
            setShowResumeCard(false);
          }
        }
      } catch (e) {
        console.log('Error handling incompleteSession', e);
        setResumeDay(null);
        setResumeVideo(null);
        setShowResumeCard(false);
      }

      // First-time intro overlay
      try {
        const introShown = await AsyncStorage.getItem(INTRO_AUTO_SHOWN_KEY);
        if (!introShown) {
          await AsyncStorage.setItem(INTRO_AUTO_SHOWN_KEY, 'true');
          setShowIntroOverlay(true);
          introFadeAnim.setValue(0);
          Animated.timing(introFadeAnim, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }).start();
        }
      } catch (e) {
        console.log('Error handling intro overlay', e);
      }
    } catch (error) {
      console.log('home loadData error:', error);
      setContinueDay({ day: 1, testament: 'old' });
      setProgress({ completed: 0, total: 0, percentage: 0 });
      setTestamentProgress({ old: 0, new: 0 });
      setResumeDay(null);
      setResumeVideo(null);
      setShowResumeCard(false);
    }
  }, [introFadeAnim, uid]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const TestamentBox = memo(function TestamentBox({
    title,
    progressText,
    onPress,
  }) {
    return (
      <TouchableOpacity
        style={styles.testamentRow}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={styles.testamentRowLeft}>
          <View style={styles.testamentIcon}>
            <Feather
              name="book-open"
              size={moderateScale(22)}
              color={theme.colors.text}
            />
          </View>
          <View style={{ marginLeft: moderateScale(10) }}>
            <Text style={styles.testamentTitle}>{title}</Text>
            <Text style={styles.testamentProgress}>{progressText}</Text>
          </View>
        </View>

        <Ionicons
          name="chevron-forward"
          size={moderateScale(18)}
          color={theme.colors.text}
        />
      </TouchableOpacity>
    );
  });

  const StatBox = memo(function StatBox({ number, label }) {
    return (
      <View style={styles.statBox}>
        <Text style={styles.statNumber}>{number}</Text>
        <Text
          style={styles.statLabel}
          numberOfLines={1}
          adjustsFontSizeToFit={true}
        >
          {label}
        </Text>
      </View>
    );
  });

  const getStatusMessage = () => {
    if (progress.total > 0 && progress.completed === progress.total) {
      return t("status_all_done");
    }

    const testamentName =
      continueDay.testament === 'old'
        ? t("old_testament")
        : t("new_testament");

    return t("status_continue")
      .replace("{testament}", testamentName)
      .replace("{day}", continueDay.day);
  };

  const continueBtnText =
    progress.completed === 0
      ? t("start_day1")
      : t("continue_day").replace("{day}", continueDay.day);

  return (
    <View style={styles.container}>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Image
            source={logo} // Use the imported image as the source
            style={{
              width: moderateScale(58), // Set the desired width
              height: moderateScale(58), // Set the desired height
            }}
          />
          <Text
            allowFontScaling={false}
            minimumFontScale={0.85}
            style={styles.title}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
          >
            {t("home_title")}
          </Text>
          <Text
            allowFontScaling={false}
            minimumFontScale={0.85}
            style={styles.title1}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
          >
            {t("home_title1")}
          </Text>
          
          <Text
            allowFontScaling={false}
            minimumFontScale={0.85}
            style={styles.subtitle}
            numberOfLines={2}
            adjustsFontSizeToFit={true}
          >
            {t("home_subtitle")}
          </Text>
        </View>

        <WelcomeCarousel />

        {/* Intro video card (manual entry point) */}
        <View style={styles.introSection}>
          <Text style={styles.introSectionTitle}>
            {t("introduction")}
          </Text>

          <TouchableOpacity
            style={styles.introCard}
            activeOpacity={0.85}
            onPress={() => router.push('/intro-video')}
          >
            <ImageBackground
              source={{ uri: introThumb }}
              style={styles.introThumbWrapper}
              imageStyle={styles.introThumbImage}
            >
              <View style={styles.introThumbOverlay}>
                <Feather
                  name="play-circle"
                  size={moderateScale(32)}
                  color="#bbbbbbee"
                />
              </View>
            </ImageBackground>

            <View style={styles.introTextWrapper}>
              <Text style={styles.introTitle}>{t("intro_card_title")}</Text>
              <Text style={styles.introSubtitle} numberOfLines={2}>
                {t("intro_card_desc")}
              </Text>
              <Text style={styles.introLinkLabel}>{t("watch_intro")}</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Compact "Continue where you left off" card */}
        {showResumeCard && resumeDay && resumeVideo && (
          <View style={styles.continueSection}>
            <Text style={styles.continueHeader}>
              {t("continue_left_off")}
            </Text>

            <TouchableOpacity
              style={styles.continueCompactCard}
              activeOpacity={0.9}
              onPress={() =>
                router.push(
                  `/video/${resumeDay.day}?testament=${resumeDay.testament}`
                )
              }
            >
              <View style={styles.continueThumb}>
                <Image
                  source={
                    resumeDay.testament === 'old'
                      ? require('../../assets/images/OT.png')
                      : require('../../assets/images/NT.png')
                  }
                  style={styles.continueThumbImage}
                  resizeMode="cover"
                />
                <View style={styles.thumbOverlay}>
                  <Feather
                    name="play"
                    size={moderateScale(30)}
                    color="#fff"
                  />
                </View>
              </View>

              <Text style={styles.continueSmallTitle} numberOfLines={2}>
                {resumeVideo.title || `Day ${resumeVideo.day}`}
              </Text>

              <View style={styles.continueMetaRowSmall}>
                <View style={styles.continueMetaItem}>
                  <Feather
                    name="video"
                    size={moderateScale(12)}
                    color={theme.colors.mutedText}
                  />
                  <Text style={styles.continueMetaTextSmall}>
                    {t("video_label")}
                  </Text>
                </View>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.continueMetaTextSmall}>
                  {t("day_label").replace("{day}", resumeVideo.day)}
                </Text>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.continueMetaTextSmall}>
                  {resumeDay.testament === 'old' ? 'OT' : 'NT'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Testament section */}
        <View style={styles.testament}>
          <Text style={styles.testamentHeader}>{t("testaments")}</Text>
          <View style={styles.testamentContainer}>
            <TestamentBox
              title={t("old_testament")}
              progressText={t("completed_days").replace("{count}", testamentProgress.old)}
              onPress={() => router.push('/old-testament')}
            />
            <TestamentBox
              title={t("new_testament")}
              progressText={t("completed_days").replace("{count}", testamentProgress.new)}
              onPress={() => router.push('/new-testament')}
            />
          </View>
        </View>

        <View style={styles.divider} />

        <Text style={styles.testamentHeader}>{t("overall_progress")}</Text>

        <View style={styles.statsContainer}>
          <StatBox number={progress.completed} label={t("days_completed")} />
          <StatBox
            number={
              progress.total > progress.completed
                ? progress.total - progress.completed
                : 0
            }
            label={t("days_remaining")}
          />
        </View>

        <ProgressBar progress={progress.percentage} />

        <View style={styles.divider} />

        {/* Main "Continue" button */}
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            router.push(
              `/video/${continueDay.day}?testament=${continueDay.testament}`
            );
          }}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={theme.colors.gradientButton.colors}
            start={theme.colors.gradientButton.start}
            end={theme.colors.gradientButton.end}
            style={styles.gradientButton}
          >
            <View style={styles.primaryButtonContent}>
              <Feather
                name="play-circle"
                size={moderateScale(24)}
                color={theme.colors.text}
              />
              <Text
                style={styles.primaryButtonText}
                numberOfLines={1}
                adjustsFontSizeToFit={true}
              >
                {continueBtnText}
              </Text>
              <View
                style={[
                  styles.continueBadge,
                  continueDay.testament === 'old'
                    ? styles.badgeOld
                    : styles.badgeNew,
                ]}
              >
                <Text
                  allowFontScaling={false}
                  minimumFontScale={0.85}
                  style={
                    continueDay.testament === 'old'
                      ? styles.badgeTextOld
                      : styles.badgeTextNew
                  }
                >
                  {continueDay.testament === 'old' ? 'OT' : 'NT'}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <View style={{ marginTop: verticalScale(12), alignItems: 'center' }}>
          <Text style={styles.statusText}>
            {getStatusMessage()}
          </Text>
        </View>
      </ScrollView>

      {/* First-launch intro video overlay */}
      {showIntroOverlay && (
        <Animated.View
          style={[styles.introOverlay, { opacity: introFadeAnim }]}
        >
          <View style={styles.introOverlayInner}>
            <View style={styles.introOverlayHeader}>
              <TouchableOpacity
                onPress={() => setShowIntroOverlay(false)}
                style={styles.introOverlayCloseHitSlop}
              >
                <Ionicons
                  name="close"
                  size={moderateScale(22)}
                  color="#ffffff"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.introOverlayPlayerCard}>
              <YoutubePlayer
                height={verticalScale(220)}
                width={'100%'}
                videoId={INTRO_VIDEO_ID}
                play={true}
              />
            </View>
          </View>
        </Animated.View>
      )}
    </View>
  );
});

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scrollContent: {
      padding: moderateScale(16),
      paddingBottom: verticalScale(40),
      paddingTop: getStatusBarHeight() + verticalScale(10),
    },
    header: {
      alignItems: 'center',
      marginTop: verticalScale(10),
      marginBottom: verticalScale(20),
      paddingHorizontal: moderateScale(8),
    },
    title: {
      fontSize: moderateScale(32),
      fontWeight: '700',
      color: theme.colors.text,
      marginTop: verticalScale(0),
      textAlign: 'center',
      lineHeight: moderateScale(42),
      minHeight: verticalScale(26),
      width: '60%',
    },
    title1: {
      fontSize: moderateScale(26),
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'center',
      lineHeight: moderateScale(32),
      minHeight: verticalScale(56),
      width: '60%',
    },
    subtitle: {
      fontSize: moderateScale(16),
      color: theme.colors.mutedText,
      marginTop: verticalScale(4),
      textAlign: 'center',
      minHeight: verticalScale(18),
    },

    introSection: {
      marginBottom: verticalScale(24),
    },
    introSectionTitle: {
      fontSize: moderateScale(28),
      fontWeight: '900',
      marginBottom: verticalScale(8),
      color: theme.colors.text,
    },
    introCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(16),
      paddingVertical: verticalScale(10),
      paddingHorizontal: moderateScale(12),
      borderWidth: 1,
      borderColor: theme.colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: theme.isDark ? 0.25 : 0.05,
      shadowRadius: 3,
      elevation: 2,
    },

    introThumbWrapper: {
      width: moderateScale(72),
      height: moderateScale(56),
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      backgroundColor: "#000",
      alignItems: 'center',
      justifyContent: 'center',
    },
    introThumbImage: {
      resizeMode: 'cover',
      opacity: theme.isDark ? 0.55 : 0.85,
    },
    introThumbOverlay: {
      ...StyleSheet.absoluteFillObject,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0,0,0,0.25)',
    },

    introTextWrapper: {
      flex: 1,
      marginLeft: moderateScale(12),
    },
    introTitle: {
      fontSize: moderateScale(15),
      fontWeight: '700',
      color: theme.colors.text,
    },
    introSubtitle: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
      marginTop: verticalScale(4),
    },
    introLinkLabel: {
      marginTop: verticalScale(6),
      fontSize: moderateScale(12),
      fontWeight: '700',
      color: theme.colors.mutedText,
    },

    continueSection: {
      marginTop: verticalScale(8),
      marginBottom: verticalScale(24),
    },
    continueHeader: {
      fontSize: moderateScale(16),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(12),
    },
    continueCompactCard: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(12),
      borderWidth: 1,
      borderColor: theme.colors.border,
      width: '48%',
      padding: moderateScale(10),
      alignItems: 'flex-start',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: theme.isDark ? 0.25 : 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    continueThumb: {
      width: '100%',
      aspectRatio: 16 / 9,
      borderRadius: moderateScale(10),
      overflow: 'hidden',
      marginBottom: verticalScale(8),
      position: 'relative',
    },
    continueThumbImage: {
      width: '100%',
      height: '100%',
    },
    thumbOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    continueSmallTitle: {
      fontSize: moderateScale(13),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(4),
    },
    continueMetaRowSmall: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    continueMetaItem: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    continueMetaTextSmall: {
      fontSize: moderateScale(11),
      color: theme.colors.mutedText,
      marginLeft: moderateScale(4),
    },
    dot: {
      color: theme.colors.mutedText,
      marginHorizontal: moderateScale(6),
      fontSize: moderateScale(10),
    },

    divider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginHorizontal: moderateScale(12),
      marginBottom: verticalScale(4),
    },
    testamentHeader: {
      fontSize: moderateScale(28),
      fontWeight: '900',
      marginBottom: verticalScale(12),
      color: theme.colors.text,
      textAlign: 'left',
    },
    testamentContainer: {
      flexDirection: 'column',
      gap: moderateScale(12),
      marginBottom: verticalScale(32),
    },
    testamentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(16),
      paddingVertical: verticalScale(20),
      paddingHorizontal: moderateScale(14),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    testamentIcon: {
      padding: moderateScale(6),
      borderRadius: moderateScale(8),
      backgroundColor: theme.isDark ? "#252525ff" : "#ffffffff",
      borderColor: theme.colors.text,
      borderWidth: 1,
    },
    testamentRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
    },
    testamentTitle: {
      fontSize: moderateScale(16),
      fontWeight: '600',
      color: theme.colors.text,
    },
    testamentProgress: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
      marginTop: verticalScale(2),
    },

    statsContainer: {
      flexDirection: 'row',
      gap: moderateScale(16),
      marginBottom: verticalScale(32),
    },
    statBox: {
      flex: 1,
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(12),
      padding: moderateScale(16),
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: theme.isDark ? 0.25 : 0.05,
      shadowRadius: 4,
      elevation: 2,
      minHeight: verticalScale(70),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    statNumber: {
      fontSize: moderateScale(28),
      fontWeight: '700',
      color: theme.colors.text,
      lineHeight: moderateScale(32),
    },
    statLabel: {
      fontSize: moderateScale(11),
      color: theme.colors.mutedText,
      marginTop: verticalScale(2),
      textAlign: 'center',
      minHeight: verticalScale(14),
    },

    primaryButton: {
      marginTop: verticalScale(10),
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: theme.isDark ? 0.35 : 0.3,
      shadowRadius: 8,
      elevation: 4,
      marginHorizontal: moderateScale(4),
    },
    gradientButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: verticalScale(16),
      paddingHorizontal: moderateScale(24),
      gap: moderateScale(12),
    },
    primaryButtonContent: {
      flexDirection: 'row',
      alignItems: 'center',
      width: '100%',
      gap: moderateScale(12),
    },
    primaryButtonText: {
      color: theme.colors.text,
      fontSize: moderateScale(18),
      fontWeight: '700',
      textAlign: 'center',
      flex: 1,
    },
    continueBadge: {
      paddingVertical: verticalScale(4),
      paddingHorizontal: moderateScale(10),
      borderRadius: moderateScale(50),
      minWidth: moderateScale(46),
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
    },
    badgeOld: {
      backgroundColor: theme.colors.text,
      borderColor: theme.colors.text,
    },
    badgeNew: {
      backgroundColor: 'transparent',
      borderColor: theme.colors.text,
    },
    badgeTextOld: {
      color: theme.colors.background,
      fontWeight: '700',
      fontSize: moderateScale(12),
    },
    badgeTextNew: {
      color: theme.colors.text,
      fontWeight: '700',
      fontSize: moderateScale(12),
    },

    statusText: {
      color: theme.colors.mutedText,
      fontSize: moderateScale(12),
      textAlign: 'center',
    },

    introOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.65)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    introOverlayInner: {
      width: '92%',
      borderRadius: moderateScale(16),
      backgroundColor: '#000',
      paddingTop: verticalScale(8),
      paddingBottom: verticalScale(12),
      paddingHorizontal: moderateScale(8),
    },
    introOverlayHeader: {
      alignItems: 'flex-end',
      paddingHorizontal: moderateScale(4),
      marginBottom: verticalScale(4),
    },
    introOverlayCloseHitSlop: {
      padding: moderateScale(6),
    },
    introOverlayPlayerCard: {
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      backgroundColor: '#000',
    },
  });

export default HomeScreen;
