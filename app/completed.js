// app/completed.js
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import VideoCard from '../components/VideoCard';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { getCompletedDays } from '../utils/progressHelper';
import { moderateScale, verticalScale } from '../utils/responsive';

const CompletedScreen = memo(function CompletedScreen() {
  const [completedVideos, setCompletedVideos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTestament, setSelectedTestament] = useState('all'); // 'all' | 'old' | 'new'

  // total video counts for display
  const [otCount, setOtCount] = useState(0);
  const [ntCount, setNtCount] = useState(0);

  const router = useRouter();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();
  const uid = user?.id;
  const styles = makeStyles(theme);

  // simple cache to avoid refetching too often
  const lastFetchTime = useRef(0);
  const lastSelectedTestament = useRef(selectedTestament);
  const CACHE_DURATION = 30000; // 30 seconds

  const loadCompletedVideos = useCallback(async () => {
    try {
      const now = Date.now();

      // If cache is fresh and testament filter hasn't changed, skip reload
      if (
        now - lastFetchTime.current < CACHE_DURATION &&
        completedVideos.length > 0 &&
        lastSelectedTestament.current === selectedTestament
      ) {
        return;
      }

      // No user: nothing to load
      if (!uid) {
        setCompletedVideos([]);
        setOtCount(0);
        setNtCount(0);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      // 1) Get completed day keys from AsyncStorage for THIS user, e.g. ["old_1", "new_3"]
      const completedDays = await getCompletedDays(uid);

      // 2) Fetch OT + NT videos from backend (public APIs)
      const [otRes, ntRes] = await Promise.all([
        api.get('/api/videos?testament=OT&limit=500', { skipAuth: true }),
        api.get('/api/videos?testament=NT&limit=500', { skipAuth: true }),
      ]);

      const otVideosRaw = Array.isArray(otRes?.videos) ? otRes.videos : [];
      const ntVideosRaw = Array.isArray(ntRes?.videos) ? ntRes.videos : [];

      setOtCount(otRes?.total ?? otVideosRaw.length);
      setNtCount(ntRes?.total ?? ntVideosRaw.length);

      // 3) Normalize so they use 'old' / 'new'
      const otVideos = otVideosRaw.map((v) => ({ ...v, testament: 'old' }));
      const ntVideos = ntVideosRaw.map((v) => ({ ...v, testament: 'new' }));

      const allVideos = [...otVideos, ...ntVideos];

      // 4) Filter by completed status
      const completed = allVideos.filter((video) =>
        completedDays.includes(`${video.testament}_${video.day}`)
      );

      // 5) Apply testament filter
      const filteredCompleted =
        selectedTestament === 'all'
          ? completed
          : completed.filter((v) => v.testament === selectedTestament);

      // 6) Sort by day ascending
      filteredCompleted.sort((a, b) => a.day - b.day);

      setCompletedVideos(filteredCompleted);
      lastFetchTime.current = now;
      lastSelectedTestament.current = selectedTestament;
    } catch (error) {
      console.error('Error loading completed videos:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedTestament, completedVideos.length, uid]);

  // Reload when testament filter changes
  useEffect(() => {
    loadCompletedVideos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTestament]);

  // Reload whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      loadCompletedVideos();
    }, [loadCompletedVideos])
  );

  const goBack = () => router.back();

  const handleVideoPress = useCallback(
    (video) => {
      router.push(`/video/${video.day}?testament=${video.testament}`);
    },
    [router]
  );

  const getTotalVideosCount = useCallback(() => {
    switch (selectedTestament) {
      case 'old':
        return otCount;
      case 'new':
        return ntCount;
      default:
        return otCount + ntCount;
    }
  }, [selectedTestament, otCount, ntCount]);

  const FilterButton = memo(function FilterButton({
    testament,
    label,
    isActive,
    onPress,
  }) {
    return (
      <TouchableOpacity
        style={[styles.filterButton, isActive && styles.filterButtonActive]}
        onPress={onPress}
        activeOpacity={0.85}
      >
        <Text
          style={[
            styles.filterButtonText,
            isActive && styles.filterButtonTextActive,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  });

  const renderVideoItem = useCallback(
    ({ item }) => (
      <VideoCard
        video={item}
        completed={true}
        onPress={() => handleVideoPress(item)}
      />
    ),
    [handleVideoPress]
  );

  const emptyStateText = useMemo(() => {
    if (selectedTestament === 'all') return t('no_completed_videos_yet');
    return selectedTestament === 'old'
      ? t('no_old_completed_videos_yet')
      : t('no_new_completed_videos_yet');
  }, [selectedTestament, t]);

  // 🔐 Login gate: Completed requires login
  if (!uid) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={goBack} style={styles.backButton}>
            <Ionicons
              name="chevron-back"
              size={moderateScale(24)}
              color={theme.colors.text}
              style={styles.backIcon}
            />
          </TouchableOpacity>

          <View style={styles.subtitleContainer}>
            <Text style={styles.title}>{t('completed_videos')}</Text>
            <Text style={styles.subtitle}>{t('login_required')}</Text>
          </View>
        </View>

        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>{t('login_required')}</Text>
          <Text style={styles.emptySubtext}>
            {t('completed_login_gate_text')}
          </Text>
          <TouchableOpacity
            style={[styles.filterButton, styles.filterButtonActive]}
            onPress={() => router.push('/login')}
          >
            <Text
              style={[
                styles.filterButtonText,
                styles.filterButtonTextActive,
              ]}
            >
              {t('login_signup')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>{t('loading_completed_videos')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <Ionicons
            name="chevron-back"
            size={moderateScale(24)}
            color={theme.colors.text}
            style={styles.backIcon}
          />
        </TouchableOpacity>

        <View className={styles.subtitleContainer}>
          <Text style={styles.title}>{t('completed_videos')}</Text>
          <Text
            style={styles.subtitle}
            numberOfLines={1}
            adjustsFontSizeToFit={true}
            minimumFontScale={0.8}
          >
            {t('completed_count_line')
              .replace('{done}', String(completedVideos.length))
              .replace('{total}', String(getTotalVideosCount()))}
          </Text>
        </View>
      </View>

      {/* Filter buttons */}
      <View style={styles.testamentFilter}>
        <FilterButton
          testament="all"
          label={t('all')}
          isActive={selectedTestament === 'all'}
          onPress={() => setSelectedTestament('all')}
        />
        <FilterButton
          testament="old"
          label={t('old_testament')}
          isActive={selectedTestament === 'old'}
          onPress={() => setSelectedTestament('old')}
        />
        <FilterButton
          testament="new"
          label={t('new_testament')}
          isActive={selectedTestament === 'new'}
          onPress={() => setSelectedTestament('new')}
        />
      </View>

      {/* List / Empty state */}
      {completedVideos.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>{emptyStateText}</Text>
          <Text style={styles.emptySubtext}>
            {t('mark_complete_to_see_here')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={completedVideos}
          keyExtractor={(item) => `${item.testament}_${item.day}`}
          renderItem={renderVideoItem}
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

export default CompletedScreen;

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      padding: moderateScale(16),
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginLeft: -moderateScale(12),
      gap: moderateScale(12),
      paddingTop: verticalScale(20),
      paddingHorizontal: moderateScale(16),
      paddingBottom: verticalScale(8),
    },
    backButton: {
      marginRight: moderateScale(12),
      paddingVertical: moderateScale(4),
    },
    backIcon: {
      backgroundColor: theme.isDark ? '#3a3939ff' : '#e5e7eb',
      padding: moderateScale(8),
      borderRadius: moderateScale(20),
    },
    title: {
      fontSize: moderateScale(24),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(4),
    },
    subtitleContainer: {
      marginTop: verticalScale(14),
      flex: 1,
      justifyContent: 'center',
      paddingLeft: moderateScale(8),
      textAlign: 'center',
      paddingVertical: verticalScale(8),
      paddingHorizontal: moderateScale(16),
      marginBottom: verticalScale(12),
    },
    subtitle: {
      fontSize: moderateScale(16),
      color: theme.colors.mutedText,
    },
    testamentFilter: {
      flexDirection: 'row',
      marginBottom: verticalScale(20),
      gap: moderateScale(8),
    },
    filterButton: {
      marginTop: verticalScale(4),
      backgroundColor: theme.isDark ? '#000000ff' : '#f8fafc',
      paddingHorizontal: moderateScale(20),
      paddingVertical: verticalScale(10),
      borderRadius: moderateScale(999),
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    filterButtonActive: {
      backgroundColor: theme.isDark ? '#aab2b9ff' : '#111111ff',
      borderColor: theme.isDark ? '#aab2b9ff' : '#111111ff',
    },
    filterButtonText: {
      fontSize: moderateScale(12),
      fontWeight: '600',
      color: theme.colors.text,
      textAlign: 'center',
    },
    filterButtonTextActive: {
      color: theme.isDark ? '#000000ff' : '#ffffffff',
      fontWeight: '700',
    },
    loadingText: {
      marginTop: verticalScale(40),
      fontSize: moderateScale(16),
      textAlign: 'center',
      color: theme.colors.mutedText,
    },
    listContent: {
      paddingBottom: verticalScale(20),
    },
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    emptyText: {
      fontSize: moderateScale(18),
      fontWeight: '600',
      color: theme.colors.primary,
      marginBottom: verticalScale(8),
      textAlign: 'center',
    },
    emptySubtext: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      textAlign: 'center',
    },
  });
