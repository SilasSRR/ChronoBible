// app/video/[day].js
// ============================================
// FILE: app/video/[day].js (Backend-powered, no JSON imports)
// ============================================
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated, // ✅ add this
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';

import CommentsSection from '../../components/CommentsSection';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';

import { api } from '../../services/api';
import { syncProgressToServer } from '../../services/progressService';
import {
  isDayCompleted,
  markDayComplete,
  markDayIncomplete,
} from '../../utils/progressHelper';

import {
  getStatusBarHeight,
  moderateScale,
  verticalScale,
} from '../../utils/responsive';

// how long user must stay on the page to count as "left off here"
const WATCH_THRESHOLD_SECONDS = 60;

export default function VideoScreen() {
  const { user } = useAuth();
  const uid = user?.id;
  const ns = (uid) => `user_${uid}`;
  const ukey = (uid, key) => `${ns(uid)}/${key}`;
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const { day, testament } = useLocalSearchParams();

  const scrollRef = useRef(null);   // 👈 add this
  // const [isCommentInputFocused, setIsCommentInputFocused] = useState(false);
  const [isCommentFocused, setIsCommentFocused] = useState(false);
  // base padding when not typing
  const basePadding = verticalScale(40);
  // big padding when keyboard is open & typing
  const typingPadding = verticalScale(280);
  const bottomPadding = useRef(new Animated.Value(basePadding)).current;

  useEffect(() => {
    const showSubIOS = Keyboard.addListener("keyboardWillShow", (e) => {
      // iOS: smooth, starts BEFORE keyboard animates
      Animated.timing(bottomPadding, {
        toValue: typingPadding,
        duration: e.duration || 250,
        useNativeDriver: false,
      }).start(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollToEnd({ animated: true });
        }
      });
    });

    const showSubAndroid = Keyboard.addListener("keyboardDidShow", () => {
      // Android: start immediately, no delay
      Animated.timing(bottomPadding, {
        toValue: typingPadding,
        duration: 150,       // faster, feels instant
        useNativeDriver: false,
      }).start(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollToEnd({ animated: true });
        }
      });
    });

    const hideSub = Keyboard.addListener("keyboardDidHide", (e) => {
      Animated.timing(bottomPadding, {
        toValue: basePadding,
        duration: e?.duration || 150,
        useNativeDriver: false,
      }).start();
    });

    return () => {
      showSubIOS.remove();
      showSubAndroid.remove();
      hideSub.remove();
    };
  }, []);



  const dayNumber = parseInt(day);
  const testamentType = testament || 'old'; // 'old' | 'new'

  // Backend testament code
  const testamentCode = testamentType === 'old' ? 'OT' : 'NT';

  // Video from backend
  const [video, setVideo] = useState(null);
  const [videoLoading, setVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState('');

  // Completion + saved state
  const [isCompleted, setIsCompleted] = useState(false);
  const [isLoading, setIsLoading] = useState(true); // status loading
  const [isSaved, setIsSaved] = useState(false);
  const [savedDays, setSavedDays] = useState([]); // array of completionKey strings

  const isIOS = Platform.OS === 'ios';

  // Track session start
  const sessionStartRef = useRef(Date.now());

  // Single key used for completion & saved
  const completionKey = `${testamentType}_${dayNumber}`;

  // Extract YouTube video id from various URL formats
  const getYouTubeId = (url) => {
    if (!url || typeof url !== 'string') return null;
    const regExp =
      /(?:youtube\.com\/(?:.*v=|embed\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const match = url.match(regExp);
    if (match && match[1]) return match[1];

    try {
      const u = new URL(url);
      return u.searchParams.get('v');
    } catch (e) {
      return null;
    }
  };

  // Fetch video from backend
  const fetchVideoFromBackend = useCallback(async () => {
    try {
      setVideoLoading(true);
      setVideoError('');

      const data = await api.get(
        `/api/videos/by-day?testament=${testamentCode}&day=${dayNumber}`,
        { skipAuth: true } // no auth needed for public videos
      );

      if (!Array.isArray(data) || data.length === 0) {
        setVideo(null);
      } else {
        setVideo(data[0]); // First video for this day
      }
    } catch (err) {
      console.error('Error fetching video from backend:', err);
      setVideoError(t("video_load_error"));
      setVideo(null);
    } finally {
      setVideoLoading(false);
    }
  }, [dayNumber, testamentCode, t]);

  useEffect(() => {
    fetchVideoFromBackend();
  }, [fetchVideoFromBackend]);

  // Toast helper
  const showToast = (message) => {
    try {
      if (
        Platform.OS === 'android' &&
        ToastAndroid &&
        typeof ToastAndroid.show === 'function'
      ) {
        ToastAndroid.show(message, ToastAndroid.SHORT);
      } else if (
        Platform.OS === 'web' &&
        typeof window !== 'undefined' &&
        typeof window.alert === 'function'
      ) {
        window.alert(message);
      } else if (Alert && typeof Alert.alert === 'function') {
        Alert.alert('', message);
      } else {
        console.log('Toast:', message);
      }
    } catch (e) {
      console.log('Toast error', e);
    }
  };

  // 🔐 Require login for certain actions
  const requireAuth = () => {
    if (!user) {
      showToast(t("please_login_feature"));
      router.push('/login');
      return false;
    }
    return true;
  };

  // Load completion & saved status
  useEffect(() => {
    const loadStatus = async () => {
      try {
        // Completed (only if logged in)
        const completed = uid
          ? await isDayCompleted(uid, completionKey)
          : false;
        setIsCompleted(completed);

        // If not logged in, keep saved empty & don’t store last viewed
        if (!uid) {
          setSavedDays([]);
          setIsSaved(false);
          return;
        }

        // Saved list (scoped)
        const SAVED_KEY = ukey(uid, "saved_days");
        const LAST_TESTAMENT_KEY = ukey(uid, "last_testament");
        const LAST_DAY_KEY = ukey(uid, "last_day");

        let savedList = [];
        try {
          const savedRaw = await AsyncStorage.getItem(SAVED_KEY);
          if (savedRaw) savedList = JSON.parse(savedRaw);
        } catch (e) {
          console.log("Error reading savedDays", e);
        }

        if (!Array.isArray(savedList)) savedList = [];
        setSavedDays(savedList);
        setIsSaved(savedList.includes(completionKey));

        // Store last viewed (scoped)
        await AsyncStorage.setItem(LAST_TESTAMENT_KEY, testamentType);
        await AsyncStorage.setItem(LAST_DAY_KEY, String(dayNumber));
      } catch (error) {
        console.error("Error loading status:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStatus();
  }, [uid, completionKey, dayNumber, testamentType]);

  // Handle incompleteSession when leaving screen
  useEffect(() => {
    sessionStartRef.current = Date.now();

    return () => {
      const endTime = Date.now();
      const durationSec = (endTime - sessionStartRef.current) / 1000;

      (async () => {
        try {
          if (!uid) return; // guests don't store session

          const INCOMPLETE_KEY = ukey(uid, "incompleteSession");

          if (!isCompleted && durationSec >= WATCH_THRESHOLD_SECONDS) {
            await AsyncStorage.setItem(
              INCOMPLETE_KEY,
              JSON.stringify({
                day: dayNumber,
                testament: testamentType,
                lastWatchedAt: Date.now(),
              })
            );
          } else {
            const raw = await AsyncStorage.getItem(INCOMPLETE_KEY);
            if (raw) {
              const sess = JSON.parse(raw);
              if (
                sess &&
                sess.day === dayNumber &&
                sess.testament === testamentType
              ) {
                await AsyncStorage.removeItem(INCOMPLETE_KEY);
              }
            }
          }
        } catch (e) {
          console.log("Error handling incompleteSession on unmount", e);
        }
      })();
    };
  }, [uid, dayNumber, testamentType, isCompleted]);

  // Handle manual complete/incomplete
  const handleManualComplete = async () => {
    if (!requireAuth()) return;

    if (isCompleted) {
      await markDayIncomplete(uid, completionKey);
      setIsCompleted(false);
      showToast(t("marked_incomplete"));
    } else {
      await markDayComplete(uid, completionKey);
      setIsCompleted(true);
      showToast(t("marked_complete"));

      // Clear this user's incompleteSession if it matches this day
      try {
        if (uid) {
          const INCOMPLETE_KEY = ukey(uid, "incompleteSession");
          const raw = await AsyncStorage.getItem(INCOMPLETE_KEY);
          if (raw) {
            const sess = JSON.parse(raw);
            if (
              sess &&
              sess.day === dayNumber &&
              sess.testament === testamentType
            ) {
              await AsyncStorage.removeItem(INCOMPLETE_KEY);
            }
          }
        }
      } catch (e) {
        console.log('Error clearing incompleteSession after complete', e);
      }
    }

    if (user && uid) {
      syncProgressToServer(uid).catch((e) =>
        console.log("syncProgressToServer error (complete):", e)
      );
    }
  };

  const handleToggleSave = async () => {
    if (!requireAuth()) return;

    let updated = [...savedDays];

    if (isSaved) {
      updated = updated.filter((k) => k !== completionKey);
      setIsSaved(false);
      showToast(t("removed_saved"));
    } else {
      if (!updated.includes(completionKey)) {
        updated.push(completionKey);
      }
      setIsSaved(true);
      showToast(t("saved_later"));
    }

    setSavedDays(updated);
    try {
      if (!uid) return;
      const SAVED_KEY = ukey(uid, "saved_days");
      await AsyncStorage.setItem(SAVED_KEY, JSON.stringify(updated));
    } catch (e) {
      console.log("Error saving saved_days", e);
    }

    if (user && uid) {
      syncProgressToServer(uid).catch((e) =>
        console.log("syncProgressToServer error (save):", e)
      );
    }
  };

  // 🔁 Simple numeric navigation (no JSON)
  const goToNextDay = () => {
    const nextDay = dayNumber + 1;
    router.replace(`/video/${nextDay}?testament=${testamentType}`);
  };

  const goToPreviousDay = () => {
    if (dayNumber <= 1) return;
    const prevDay = dayNumber - 1;
    router.replace(`/video/${prevDay}?testament=${testamentType}`);
  };

  const prevDisabled = dayNumber <= 1;
  const nextDisabled = false;

  // Backend loading states
  if (videoLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <StatusBar style={theme.isDark ? "light" : "dark"} />
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>{t("loading_video")}</Text>
      </View>
    );
  }

  if (videoError) {
    return (
      <View style={[styles.container, styles.center, { paddingHorizontal: 16 }]}>
        <StatusBar style={theme.isDark ? "light" : "dark"} />
        <Text style={styles.errorText}>{videoError}</Text>
        <TouchableOpacity onPress={fetchVideoFromBackend} style={styles.retryBtn}>
          <Text style={styles.retryText}>{t("retry")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!video) {
    return (
      <View style={[styles.container, { padding: moderateScale(20) }]}>
        <StatusBar style={theme.isDark ? "light" : "dark"} />
        <Text style={styles.notFoundText}>
          {t("video_not_found")
            .replace("{day}", dayNumber)
            .replace("{testament}", testamentType === "old" ? t("old_testament") : t("new_testament"))}
        </Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.goBackBtn}>
          <Text style={styles.goBackText}>{t("go_back")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleShare = async () => {
    try {
      const shareUrl = video.youtubeUrl || video.videoUrl || '';
      const message = t("share_message")
        .replace("{day}", dayNumber)
        .replace("{testament}", testamentType === "old" ? t("old_testament") : t("new_testament"))
        .replace("{title}", video.title || "");

      await Share.share({
        message: `${message} ${shareUrl}`,
        url: shareUrl,
        title: video.title,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const badgeText =
    testamentType === "old" ? t("old_testament") : t("new_testament");

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined} // 👈 iOS only
      keyboardVerticalOffset={getStatusBarHeight() + verticalScale(20)} // header offset
    >
      <StatusBar style={theme.isDark ? "light" : "dark"} />

      {/* Header stays outside scroll so it doesn't move weirdly */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Feather
            name="arrow-left"
            size={moderateScale(24)}
            color={theme.colors.text}
          />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>
            {t("day_label").replace("{day}", video.day)}
          </Text>
          <Text style={styles.testamentBadge}>
            {testamentType === "old" ? t("old_testament") : t("new_testament")}
          </Text>
        </View>

        <View style={{ width: moderateScale(24) }} />
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: bottomPadding }, // ✅ animated padding
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* YouTube player */}
        <View style={styles.videoContainer}>
          {(() => {
            const id =
              video.youtubeId ||
              getYouTubeId(video.youtubeUrl || video.videoUrl);

            if (!id) {
              return (
                <View style={[styles.video, styles.center]}>
                  <Text style={{ color: '#fff' }}>{t("invalid_video_url")}</Text>
                </View>
              );
            }

            return (
              <YoutubePlayer
                height={verticalScale(220)}
                width={'100%'}
                videoId={id}
                play={false}
                webViewStyle={{ opacity: 1 }}
              />
            );
          })()}
        </View>

        {/* Title & Navigation */}
        <Text style={styles.detailTitle}>{video.title}</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.navScrollContent}
        >
          {/* Prev / Next */}
          <View style={styles.navPrevNextButtons}>
            <TouchableOpacity
              style={[styles.previousButton, prevDisabled && styles.disabledButton]}
              onPress={goToPreviousDay}
              disabled={prevDisabled}
            >
              <Ionicons
                name="play-back"
                size={24}
                color={prevDisabled ? theme.colors.mutedText : theme.colors.text}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.nextButton, nextDisabled && styles.disabledButton]}
              onPress={goToNextDay}
              disabled={nextDisabled}
            >
              <Ionicons
                name="play-forward"
                size={24}
                color={nextDisabled ? theme.colors.mutedText : theme.colors.text}
              />
            </TouchableOpacity>
          </View>

          {/* Mark Completed */}
          <TouchableOpacity
            style={[styles.completeButton, isCompleted && styles.completedButton]}
            onPress={handleManualComplete}
          >
            <Ionicons
              name={isCompleted ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={moderateScale(20)}
              color={theme.colors.text}
            />
            <Text
              style={[
                styles.completeButtonText,
                isCompleted && styles.completedButtonText,
              ]}
            >
              {isCompleted ? t("completed") : t("mark_complete")}
            </Text>
          </TouchableOpacity>

          {/* Save */}
          <TouchableOpacity
            style={[styles.saveButton, isSaved && styles.savedButton]}
            onPress={handleToggleSave}
          >
            <Ionicons
              name={isSaved ? 'bookmark' : 'bookmark-outline'}
              size={moderateScale(18)}
              color={theme.colors.text}
            />
            <Text
              style={[
                styles.saveButtonText,
                isSaved && styles.savedButtonText,
              ]}
            >
              {isSaved ? t("saved") : t("save")}
            </Text>
          </TouchableOpacity>

          {/* Share */}
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Ionicons name="share-social" size={18} color={theme.colors.text} />
            <Text style={styles.shareButtonText}>{t("share")}</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Description */}
        <View style={styles.details}>
          <Text style={styles.detailDescription}>
            {Array.isArray(video.description)
              ? video.description[0]
              : video.description}
          </Text>
        </View>

        {/* Reflection */}
        <View style={styles.reflectionCard}>
          <Feather
            name="heart"
            size={moderateScale(24)}
            color={theme.colors.primary}
          />
          <Text style={styles.reflectionTitle}>{t("todays_reflection")}</Text>
          <Text style={styles.reflectionText}>{t("reflection_text")}</Text>
        </View>

        {/* Comments (input + list) */}
        <CommentsSection
          day={dayNumber}
          testament={testamentType}
          onInputFocusChange={(focused) => setIsCommentFocused(focused)}
        />

      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );


}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    center: {
      alignItems: 'center',
      justifyContent: 'center',
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: moderateScale(20),
      paddingTop: getStatusBarHeight() + verticalScale(20),
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitleContainer: {
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: moderateScale(18),
      fontWeight: '600',
      color: theme.colors.text,
    },
    testamentBadge: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
      marginTop: verticalScale(4),
    },

    scrollContent: {
      padding: moderateScale(20),
    },

    videoContainer: {
      width: '100%',
      height: verticalScale(220),
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      backgroundColor: '#000',
      marginBottom: verticalScale(20),
    },
    video: {
      width: '100%',
      height: '100%',
    },

    detailTitle: {
      fontSize: moderateScale(22),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(4),
    },

    navScrollContent: {
      paddingVertical: verticalScale(8),
      alignItems: 'center',
      columnGap: moderateScale(8),
      paddingRight: moderateScale(8),
    },

    navPrevNextButtons: {
      flexDirection: 'row',
      gap: 10,
      alignItems: 'center',
    },
    previousButton: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.card,
      padding: 2,
      borderRadius: 8,
      width: 32,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    nextButton: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.card,
      padding: 2,
      borderRadius: 8,
      width: 32,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    disabledButton: {
      opacity: 0.6,
    },

    completeButton: {
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: verticalScale(2),
      borderRadius: moderateScale(8),
      width: moderateScale(150),
      gap: moderateScale(2),
      flexShrink: 1,
    },
    completeButtonText: {
      color: theme.colors.text,
      fontSize: moderateScale(16),
      fontWeight: '600',
    },
    completedButton: {
      backgroundColor: theme.isDark ? "#000000ff" : "#dadadaff",
      borderColor: theme.isDark ? "#dadadaff" : "#555555ff",
    },
    completedButtonText: {
      color: theme.colors.text,
    },

    saveButton: {
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: verticalScale(2),
      borderRadius: 8,
      width: moderateScale(80),
      gap: moderateScale(2),
      flexShrink: 1,
    },
    saveButtonText: {
      color: theme.colors.text,
      fontSize: moderateScale(14),
      fontWeight: '600',
    },
    savedButton: {
      backgroundColor: theme.isDark ? "#000000ff" : "#dadadaff",
      borderColor: theme.isDark ? "#dadadaff" : "#555555ff",
    },
    savedButtonText: {
      color: theme.colors.text,
    },

    shareButton: {
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: verticalScale(2),
      borderRadius: 8,
      width: moderateScale(80),
      gap: moderateScale(2),
      flexShrink: 1,
    },
    shareButtonText: {
      color: theme.colors.text,
      fontSize: moderateScale(16),
      fontWeight: '600',
    },

    details: {
      marginTop: verticalScale(6),
    },
    detailDescription: {
      textAlign: 'justify',
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      lineHeight: moderateScale(24),
      marginBottom: verticalScale(40),
    },

    reflectionCard: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(12),
      padding: moderateScale(20),
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: theme.isDark ? 0.25 : 0.05,
      shadowRadius: 4,
      elevation: 2,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    reflectionTitle: {
      fontSize: moderateScale(18),
      fontWeight: '600',
      color: theme.colors.text,
      marginTop: verticalScale(12),
      marginBottom: verticalScale(8),
    },
    reflectionText: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      textAlign: 'center',
      lineHeight: moderateScale(22),
    },

    loadingText: {
      marginTop: 8,
      color: theme.colors.mutedText,
    },
    errorText: {
      textAlign: 'center',
      marginBottom: 12,
      color: theme.colors.text,
    },
    retryBtn: {
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.card,
    },
    retryText: {
      color: theme.colors.text,
      fontWeight: "700",
    },

    notFoundText: {
      marginBottom: verticalScale(8),
      fontSize: moderateScale(16),
      color: theme.colors.text,
    },
    goBackBtn: {
      marginTop: verticalScale(8),
      paddingHorizontal: moderateScale(12),
      paddingVertical: verticalScale(8),
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.card,
      alignSelf: "flex-start",
    },
    goBackText: {
      color: theme.colors.text,
      fontWeight: "600",
    },
  });
