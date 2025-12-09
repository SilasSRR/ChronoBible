// app/old-testament.js
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import VideoCard from '../components/VideoCard';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { getCompletedDays } from '../utils/progressHelper';
import {
  getStatusBarHeight,
  moderateScale,
  verticalScale,
} from '../utils/responsive';

export default function OldTestamentScreen() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [completedDays, setCompletedDays] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [videos, setVideos] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);

      const [completed, res] = await Promise.all([
        getCompletedDays(),
        api.get('/api/videos?testament=OT&limit=500', { skipAuth: true }),
      ]);

      setCompletedDays(completed);

      const rawVideos = Array.isArray(res?.videos) ? res.videos : [];
      const normalized = rawVideos.map((v) => ({
        ...v,
        testament: 'old',
      }));

      setVideos(normalized);
      setTotalCount(res?.total ?? normalized.length);
    } catch (error) {
      console.error('Error loading OT videos:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const isVideoCompleted = useCallback(
    (videoDay) => {
      const completionKey = `old_${videoDay}`;
      return completedDays.some((day) => String(day) === completionKey);
    },
    [completedDays]
  );

  const handleVideoPress = useCallback((video) => {
    router.push(`/video/${video.day}?testament=old`);
  }, []);

  const renderVideoItem = useCallback(
    ({ item }) => (
      <VideoCard
        video={item}
        completed={isVideoCompleted(item.day)}
        onPress={() => handleVideoPress(item)}
      />
    ),
    [isVideoCompleted, handleVideoPress]
  );

  const completedCount = completedDays.filter((d) =>
    String(d).startsWith('old_')
  ).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Feather name="arrow-left" size={moderateScale(24)} color={theme.colors.text} />
        </TouchableOpacity>

        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{t('old_testament')}</Text>
          <Text style={styles.headerSubtitle}>
            {completedCount} {t('of')} {totalCount} {t('days_completed')}
          </Text>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* Video List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>{t('loading_videos')}</Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          renderItem={renderVideoItem}
          keyExtractor={(item) => `old_${item._id || item.day}`}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={5}
          windowSize={5}
        />
      )}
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
      padding: moderateScale(20),
      paddingTop: getStatusBarHeight() + verticalScale(20),
      backgroundColor: theme.colors.card,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    backButton: {
      padding: moderateScale(4),
    },
    headerContent: {
      flex: 1,
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: moderateScale(20),
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'center',
    },
    headerSubtitle: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      marginTop: verticalScale(4),
      textAlign: 'center',
    },
    headerSpacer: {
      width: moderateScale(32),
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      fontSize: moderateScale(16),
      color: theme.colors.mutedText,
    },
    listContent: {
      padding: moderateScale(16),
      paddingBottom: verticalScale(40),
    },
  });
