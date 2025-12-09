// app/(tabs)/progress.js
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useRef, useState } from 'react';
import {
  FlatList,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import VideoCard from '../../components/VideoCard';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { api } from '../../services/api';
import { getCompletedDays } from '../../utils/progressHelper';
import {
  moderateScale,
  verticalScale
} from '../../utils/responsive';

const ProgressScreen = memo(function ProgressScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const uid = user?.id;
  const styles = makeStyles(theme);

  const [selectedTestament, setSelectedTestament] = useState('old'); // 'old' | 'new'
  const [completedDays, setCompletedDays] = useState([]); // ["old_1", "new_3", ...]
  const [otVideos, setOtVideos] = useState([]); // OT videos from backend
  const [ntVideos, setNtVideos] = useState([]); // NT videos from backend
  const [stats, setStats] = useState({
    old: { completed: 0, total: 0, percentage: 0 },
    new: { completed: 0, total: 0, percentage: 0 },
    overall: { completed: 0, total: 0, percentage: 0 },
  });
  const [isLoading, setIsLoading] = useState(true);

  const lastFetchTime = useRef(0);
  const CACHE_DURATION = 30000; // 30s

  const loadData = useCallback(async () => {
    try {
      const now = Date.now();
      if (now - lastFetchTime.current < CACHE_DURATION && !isLoading) {
        return;
      }

      // 🚫 No user: nothing to load
      if (!uid) {
        setCompletedDays([]);
        setOtVideos([]);
        setNtVideos([]);
        setStats({
          old: { completed: 0, total: 0, percentage: 0 },
          new: { completed: 0, total: 0, percentage: 0 },
          overall: { completed: 0, total: 0, percentage: 0 },
        });
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      // 1) Get completed day keys from AsyncStorage for THIS user
      const completed = await getCompletedDays(uid);
      setCompletedDays(completed);

      // 2) Fetch OT + NT videos from backend
      const [otRes, ntRes] = await Promise.all([
        api.get('/api/videos?testament=OT&limit=500', { skipAuth: true }),
        api.get('/api/videos?testament=NT&limit=500', { skipAuth: true }),
      ]);

      const otRaw = Array.isArray(otRes?.videos) ? otRes.videos : [];
      const ntRaw = Array.isArray(ntRes?.videos) ? ntRes.videos : [];

      const otNormalized = otRaw.map((v) => ({ ...v, testament: 'old' }));
      const ntNormalized = ntRaw.map((v) => ({ ...v, testament: 'new' }));

      setOtVideos(otNormalized);
      setNtVideos(ntNormalized);

      // 3) Calculate stats
      const oldCompletedCount = completed.filter((k) => k.startsWith('old_')).length;
      const newCompletedCount = completed.filter((k) => k.startsWith('new_')).length;

      const otTotal = otRes?.total ?? otNormalized.length;
      const ntTotal = ntRes?.total ?? ntNormalized.length;

      const overallCompleted = oldCompletedCount + newCompletedCount;
      const overallTotal = otTotal + ntTotal;

      setStats({
        old: {
          completed: oldCompletedCount,
          total: otTotal,
          percentage: otTotal ? (oldCompletedCount / otTotal) * 100 : 0,
        },
        new: {
          completed: newCompletedCount,
          total: ntTotal,
          percentage: ntTotal ? (newCompletedCount / ntTotal) * 100 : 0,
        },
        overall: {
          completed: overallCompleted,
          total: overallTotal,
          percentage: overallTotal
            ? (overallCompleted / overallTotal) * 100
            : 0,
        },
      });

      lastFetchTime.current = now;
    } catch (error) {
      console.error('Error loading progress data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, uid]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const getVideoList = useCallback(() => {
    return selectedTestament === 'old' ? otVideos : ntVideos;
  }, [selectedTestament, otVideos, ntVideos]);

  const VIDEOS = getVideoList();
  const currentStats = selectedTestament === 'old' ? stats.old : stats.new;
  const currentPercentage = currentStats.total
    ? (currentStats.completed / currentStats.total) * 100
    : 0;

  const isVideoCompleted = useCallback(
    (videoDay) => {
      const completionKey = `${selectedTestament}_${videoDay}`;
      return completedDays.includes(completionKey);
    },
    [selectedTestament, completedDays]
  );

  const TestamentButton = memo(function TestamentButton({
    testament,
    label,
    isActive,
    onPress,
    progress,
  }) {
    const bgImage =
      testament === "old"
        ? require("../../assets/images/OT.png")
        : require("../../assets/images/NT.png");

    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        style={styles.testamentButtonOuter}
      >
        <ImageBackground
          source={bgImage}
          style={[
            styles.testamentButtonBg,
            isActive && styles.testamentButtonBgActive,
          ]}
          imageStyle={styles.testamentButtonImage}
        >
          {/* overlay for readability */}
          <View
            style={[
              styles.testamentOverlay,
              isActive && styles.testamentOverlayActive,
            ]}
          >
            <Text
              style={[
                styles.testamentButtonText,
                isActive && styles.testamentButtonTextActive,
              ]}
            >
              {label}
            </Text>

            <Text
              style={[
                styles.testamentProgressText,
                isActive && styles.testamentProgressTextActive,
              ]}
            >
              {t("completed_fraction")
                .replace("{done}", String(progress.completed))
                .replace("{total}", String(progress.total))}
            </Text>
          </View>
        </ImageBackground>
      </TouchableOpacity>
    );
  });

  const renderVideoItem = useCallback(
    ({ item }) => (
      <VideoCard
        key={item._id || item.day}
        video={item}
        completed={isVideoCompleted(item.day)}
        onPress={() =>
          router.push(`/video/${item.day}?testament=${item.testament}`)
        }
      />
    ),
    [isVideoCompleted]
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t("your_progress")}</Text>
        <Text style={styles.headerSubtitle}>
          {t("overall_progress_line")
            .replace("{done}", String(stats.overall.completed))
            .replace("{total}", String(stats.overall.total))
            .replace("{pct}", String(Math.round(stats.overall.percentage)))}
        </Text>
      </View>

      {/* Testament selector */}
      <View style={styles.testamentSection}>
        <Text style={styles.testamentHeader}>{t("select_testament")}</Text>

        <View style={styles.testamentContainer}>
          <TestamentButton
            testament="old"
            label={t("old_testament")}
            isActive={selectedTestament === 'old'}
            onPress={() => setSelectedTestament('old')}
            progress={stats.old}
          />
          <TestamentButton
            testament="new"
            label={t("new_testament")}
            isActive={selectedTestament === 'new'}
            onPress={() => setSelectedTestament('new')}
            progress={stats.new}
          />
        </View>

        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>
            {t("days_completed_line")
              .replace("{done}", String(currentStats.completed))
              .replace("{total}", String(currentStats.total))}
          </Text>
          <Text style={styles.percentageText}>
            {Math.round(currentPercentage)}%
          </Text>
        </View>
      </View>

      {/* List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{t("loading_videos")}</Text>
        </View>
      ) : (
        <FlatList
          data={VIDEOS}
          renderItem={renderVideoItem}
          keyExtractor={(item) =>
            `${item.testament || selectedTestament}_${item.day}`
          }
          contentContainerStyle={styles.listContent}
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
});

export default ProgressScreen;

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingBottom: verticalScale(20),
      paddingTop: verticalScale(48),
    },
    header: {
      paddingLeft: moderateScale(20),
      paddingBottom: verticalScale(10),
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      paddingTop: verticalScale(4),
      fontSize: moderateScale(24),
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'left',
    },
    headerSubtitle: {
      marginTop: verticalScale(4),
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
    },
    testamentSection: {
      backgroundColor: theme.colors.card,
      padding: moderateScale(10),
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    testamentHeader: {
      paddingLeft: moderateScale(10),
      fontSize: moderateScale(18),
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: verticalScale(12),
    },
    testamentContainer: {
      paddingHorizontal: moderateScale(10),
      flexDirection: 'row',
      gap: moderateScale(12),
    },

    testamentButtonOuter: {
      flex: 1,
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      borderWidth: 2,
      borderColor: theme.colors.border,
    },
    testamentButtonBg: {
      height: verticalScale(120),
      justifyContent: "flex-end",
    },
    testamentButtonBgActive: {
      borderColor: theme.colors.primary,
    },
    testamentButtonImage: {
      resizeMode: "cover",
      opacity: theme.isDark ? 0.55 : 0.8,
    },
    testamentOverlay: {
      padding: moderateScale(14),
      backgroundColor: theme.isDark
        ? "rgba(0,0,0,0.45)"
        : "rgba(0,0,0,0.25)",
    },
    testamentOverlayActive: {
      backgroundColor: theme.isDark
        ? "rgba(0,0,0,0.55)"
        : "rgba(0,0,0,0.30)",
    },
    testamentButtonText: {
      fontSize: moderateScale(16),
      fontWeight: '700',
      color: "#fff",
      textAlign: 'center',
    },
    testamentButtonTextActive: {
      color: "#fff",
    },
    testamentProgressText: {
      fontSize: moderateScale(12),
      color: "rgba(255,255,255,0.9)",
      marginTop: verticalScale(4),
      textAlign: 'center',
    },
    testamentProgressTextActive: {
      color: "#fff",
    },

    progressHeader: {
      paddingHorizontal: moderateScale(10),
      marginTop: verticalScale(4),
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    progressText: {
      fontSize: moderateScale(16),
      color: theme.colors.text,
      fontWeight: '600',
      flex: 1,
      paddingRight: moderateScale(8),
    },
    percentageText: {
      fontSize: moderateScale(18),
      color: theme.colors.text,
      fontWeight: '700',
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
    },
    loadingText: {
      fontSize: moderateScale(16),
      textAlign: 'center',
      color: theme.colors.mutedText,
    },
    listContent: {
      padding: moderateScale(20),
      paddingBottom: verticalScale(40),
    },
  });
