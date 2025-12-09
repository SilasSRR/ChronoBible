// app/(tabs)/profile.js
import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { showSnackbar } from '../../components/Snackbar';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';

import {
  clearAllProgress,
  clearLastViewed,
} from '../../utils/progressHelper';
import { moderateScale, verticalScale } from '../../utils/responsive';

const SUPPORT_EMAIL = 'app.support@kycjoytech.com'; // 👈 change to your real support email

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const getUid = () => user?._id || user?.id || user?.uid;

  const { theme, mode, setThemeMode } = useTheme();
  const { lang, setLanguage, t } = useLanguage();
  const styles = makeStyles(theme);

  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarError, setAvatarError] = useState(false);

  const tabBarHeight = useBottomTabBarHeight(); // ✅ real tab height on device

  // -----------------------------------
  // LOAD AVATAR (BACKEND + CACHED)
  // -----------------------------------
  const loadAvatar = useCallback(async () => {
    if (!user || !user.email) {
      setAvatarUri(null);
      setAvatarError(false);
      return;
    }

    const emailKey = user.email.toLowerCase().trim();
    const cacheKey = `user_avatar_${emailKey}`;

    const backendAvatar = user.avatar || null;
    const cached = await AsyncStorage.getItem(cacheKey);

    const finalUri = backendAvatar || cached || null;

    setAvatarUri(finalUri);
    setAvatarError(false);

    if (finalUri) {
      Image.prefetch(finalUri).catch(() => { });
    }
  }, [user]);

  useEffect(() => {
    loadAvatar();
  }, [loadAvatar]);

  // -----------------------------------
  // NAME + INITIALS
  // -----------------------------------
  const fullName = user?.name || t('guest');

  const getInitials = () => {
    if (fullName && fullName.length > 0) {
      return fullName[0].toUpperCase();
    }
    return 'U';
  };

  // -----------------------------------
  // SUPPORT EMAIL HELPERS
  // -----------------------------------
  const buildSupportEmail = (type) => {
    const appVersion =
      Constants.expoConfig?.version ||
      Constants.manifest?.version ||
      'Unknown';

    const brand = Device.brand || 'Unknown brand';
    const model = Device.modelName || 'Unknown model';
    const osName = Device.osName || Platform.OS;
    const osVersion =
      Device.osVersion?.toString() ||
      (typeof Platform.Version === 'string'
        ? Platform.Version
        : String(Platform.Version || ''));

    const deviceInfo = `Device Information: ${brand} - ${model} - ${osName} ${osVersion}`;
    const versionLine = `App Version: ${appVersion}`;

    if (type === 'bug') {
      return {
        subject: 'App Bug',
        body: [
          'Please write about your bug or issue here',
          '',
          versionLine,
          '',
          deviceInfo,
        ].join('\n'),
      };
    }

    // default: feedback
    return {
      subject: 'App Feedback',
      body: [
        'Please write about your feedback here',
        '',
        versionLine,
        '',
        deviceInfo,
      ].join('\n'),
    };
  };

  const handleOpenSupportEmail = async (type) => {
  const { subject, body } = buildSupportEmail(type);

  const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  try {
    // Directly try to open the mail client
    await Linking.openURL(mailtoUrl);
  } catch (err) {
    console.log('Open email error:', err);
    showSnackbar(
      'No email app found. Please configure an email app on your device.'
    );
  }
};



  // -----------------------------------
  // HANDLERS
  // -----------------------------------
  const handleHeaderPress = () => {
    if (!user) router.push('/auth');
    else router.push('/profile-details');
  };

  const handleResetProgress = async () => {
    if (!user) {
      showSnackbar(t('please_signin_reset_progress'));
      return;
    }

    const uid = getUid();
    if (!uid) {
      console.warn('No UID found on user object');
      showSnackbar(t('progress_reset_fail'));
      return;
    }

    try {
      await clearAllProgress(uid);   // ✅ PASS uid
      showSnackbar(t('progress_reset_done'));

      setTimeout(() => {
        router.replace('/(tabs)/home');
      }, 300);
    } catch (error) {
      console.error('Reset progress error:', error);
      showSnackbar(error?.message || t('progress_reset_fail'));
    }
  };

  const handleResetLastViewed = async () => {
    if (!user) {
      showSnackbar(t('please_signin_reset_last'));
      return;
    }

    const uid = getUid();
    if (!uid) {
      console.warn('No UID found on user object');
      showSnackbar(t('last_viewed_reset_fail'));
      return;
    }

    try {
      await clearLastViewed(uid);   // ✅ PASS uid
      showSnackbar(t('last_viewed_reset_done'));

      setTimeout(() => {
        router.replace('/(tabs)/home');
      }, 300);
    } catch (error) {
      console.error('Reset last viewed error:', error);
      showSnackbar(error?.message || t('last_viewed_reset_fail'));
    }
  };

  const handleLogout = () => {
    logout();
    router.replace('/(tabs)/profile');
  };

  const shouldShowAvatar = !!avatarUri && !avatarError;

  // ✅ Updated QuickRow: safe across devices
  const QuickRow = memo(function QuickRow({ icon, label, onPress }) {
    return (
      <TouchableOpacity
        style={styles.quickRow}
        activeOpacity={0.7}
        onPress={onPress}
      >
        <View style={styles.quickRowLeft}>
          <Feather
            name={icon}
            size={moderateScale(24)}
            color={theme.colors.text}
          />
          <Text
            style={styles.quickRowText}
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {label}
          </Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={moderateScale(18)}
          color={theme.colors.text}
        />
      </TouchableOpacity>
    );
  });

  const Separator = () => <View style={styles.quickDivider} />;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingBottom: tabBarHeight + verticalScale(24),
      }}
    >
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />

      {/* HEADER */}
      <TouchableOpacity style={styles.headerRow} onPress={handleHeaderPress}>
        {shouldShowAvatar ? (
          <Image
            source={{ uri: avatarUri }}
            style={styles.headerAvatar}
            onError={() => setAvatarError(true)}
          />
        ) : (
          <View style={styles.headerAvatarPlaceholder}>
            <Text style={styles.headerAvatarText}>{getInitials()}</Text>
          </View>
        )}

        <View style={{ marginLeft: moderateScale(12) }}>
          <Text
            style={styles.headerName}
            allowFontScaling={false}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {fullName}
          </Text>
          <Text
            style={styles.headerSubtitle}
            allowFontScaling={false}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
            {user ? t('edit_profile') : t('signin_or_create')}
          </Text>
        </View>
      </TouchableOpacity>

      {/* 🔐 Show this only when not logged in */}
      {!user && (
        <View style={styles.signInCard}>
          <View style={styles.signInCardTop}>
            <View style={styles.signInImageWrapper}>
              <Image
                source={require('../../assets/images/signin-card.png')}
                style={styles.signInImage}
                resizeMode="cover"
              />
            </View>

            <View style={styles.signInDot} />
          </View>

          <View style={styles.signInCardContent}>
            <Text style={styles.signInTitle}>
              {t('signin_best_experience')}
            </Text>
            <Text style={styles.signInSubtitle}>{t('signin_sync_desc')}</Text>

            <TouchableOpacity
              style={styles.signInButton}
              onPress={() => router.push('/login')}
              activeOpacity={0.8}
            >
              <Text style={styles.signInButtonText}>
                {t('signin_or_create')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* QUICK LINKS */}
      <Text
        allowFontScaling={false}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={styles.sectionTitle}
      >
        {t('collections')}
      </Text>
      <View style={styles.quickCard}>
        <QuickRow
          icon="bookmark"
          label={t('saved')}
          onPress={() => router.push('/saved')}
        />
        <Separator />
        <QuickRow
          icon="check-circle"
          label={t('completed')}
          onPress={() => router.push('/completed')}
        />
      </View>

      {/* SETTINGS */}
      <Text
        allowFontScaling={false}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={styles.sectionTitle}
      >
        {t('settings')}
      </Text>

      {/* Language + Theme Settings + Reset */}
      <View style={styles.settingsCard}>
        {/* Language */}
        <View style={styles.settingsBlock}>
          <Text style={styles.settingsBlockTitle}>{t('language')}</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              onPress={() => setLanguage('en')}
              style={[
                styles.toggleBtn,
                lang === 'en' && styles.toggleBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.toggleText,
                  lang === 'en' && styles.toggleTextActive,
                ]}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                English
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setLanguage('ne')}
              style={[
                styles.toggleBtn,
                lang === 'ne' && styles.toggleBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.toggleText,
                  lang === 'ne' && styles.toggleTextActive,
                ]}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                नेपाली
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.settingsDivider} />

        {/* Theme Mode */}
        <View style={styles.settingsBlock}>
          <Text style={styles.settingsBlockTitle}>{t('theme')}</Text>
          <View style={styles.toggleRow}>
            {['system', 'light', 'dark'].map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => setThemeMode(m)}
                style={[
                  styles.toggleBtn,
                  mode === m && styles.toggleBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    mode === m && styles.toggleTextActive,
                  ]}
                  allowFontScaling={false}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {m.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.settingsDivider} />

        {/* Reset progress */}
        <TouchableOpacity
          style={styles.settingsRow}
          onPress={handleResetProgress}
        >
          <View style={styles.settingsRowLeft}>
            <Ionicons
              name="refresh-outline"
              size={moderateScale(24)}
              color={theme.colors.danger}
            />
            <Text
              style={[styles.settingsRowText, { color: theme.colors.danger }]}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('reset_all_progress')}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.settingsDivider} />

        {/* Reset last viewed */}
        <TouchableOpacity
          style={styles.settingsRow}
          onPress={handleResetLastViewed}
        >
          <View style={styles.settingsRowLeft}>
            <Ionicons
              name="time-outline"
              size={moderateScale(24)}
              color={theme.colors.danger}
            />
            <Text
              style={[styles.settingsRowText, { color: theme.colors.danger }]}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('reset_last_viewed')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* SUPPORT CARD (Send Feedback / Report a Bug) */}
      <Text
        allowFontScaling={false}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={styles.sectionTitle}

      >
        {t('support') || 'Support'}
      </Text>

      <View style={styles.settingsCard}>
        <TouchableOpacity
          style={styles.settingsRow}
          onPress={() => handleOpenSupportEmail('feedback')}
        >
          <View style={styles.settingsRowLeft}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={moderateScale(24)}
              color={theme.colors.text}
            />
            <Text
              style={styles.settingsRowText}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('send_feedback') || 'Send Feedback'}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={moderateScale(18)}
            color={theme.colors.text}
          />
        </TouchableOpacity>

        <View style={styles.settingsDivider} />

        <TouchableOpacity
          style={styles.settingsRow}
          onPress={() => handleOpenSupportEmail('bug')}
        >
          <View style={styles.settingsRowLeft}>
            <Ionicons
              name="bug-outline"
              size={moderateScale(24)}
              color={theme.colors.text}
            />
            <Text
              style={styles.settingsRowText}
              allowFontScaling={false}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('report_bug') || 'Report a Bug'}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={moderateScale(18)}
            color={theme.colors.text}
          />
        </TouchableOpacity>
      </View>

      {/* SIGN OUT CARD (separate block, below support) */}
      {user && (
        <View style={styles.signOutCard}>
          <TouchableOpacity style={styles.settingsRow} onPress={handleLogout}>
            <View style={styles.settingsRowLeft}>
              <Ionicons
                name="log-out-outline"
                size={moderateScale(24)}
                color={theme.colors.danger}
              />
              <Text
                style={[
                  styles.settingsRowText,
                  { color: theme.colors.danger },
                ]}
                allowFontScaling={false}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {t('sign_out')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingHorizontal: moderateScale(16),
      paddingTop: verticalScale(48),
      paddingBottom: verticalScale(20),
    },

    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: verticalScale(28),
      marginBottom: verticalScale(48),
    },
    headerAvatar: {
      width: moderateScale(64),
      height: moderateScale(64),
      borderRadius: moderateScale(32),
    },
    headerAvatarPlaceholder: {
      width: moderateScale(64),
      height: moderateScale(64),
      borderRadius: moderateScale(32),
      backgroundColor: theme.isDark ? '#141818ff' : '#d4ebfaff',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    headerAvatarText: {
      fontSize: moderateScale(18),
      fontWeight: '700',
      color: theme.colors.text,
    },
    headerName: {
      fontSize: moderateScale(28),
      fontWeight: '900',
      color: theme.colors.text,
    },
    headerSubtitle: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      fontWeight: '600',
      marginTop: verticalScale(1),
    },

    signInCard: {
      marginHorizontal: moderateScale(16),
      marginTop: verticalScale(12),
      marginBottom: verticalScale(16),
      borderRadius: moderateScale(16),
      backgroundColor: theme.colors.card,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.colors.border,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: theme.isDark ? 0.25 : 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
    signInCardTop: {
      backgroundColor: theme.isDark ? '#111827' : '#4b5563',
      position: 'relative',
    },
    signInImageWrapper: {
      width: '100%',
      aspectRatio: 4 / 3,
    },
    signInImage: {
      width: '100%',
      height: '100%',
    },
    signInDot: {
      position: 'absolute',
      top: verticalScale(10),
      right: moderateScale(10),
      width: moderateScale(12),
      height: moderateScale(12),
      borderRadius: moderateScale(6),
      backgroundColor: theme.colors.danger,
    },
    signInCardContent: {
      paddingHorizontal: moderateScale(16),
      paddingVertical: verticalScale(14),
    },
    signInTitle: {
      fontSize: moderateScale(16),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(6),
    },
    signInSubtitle: {
      fontSize: moderateScale(13),
      color: theme.colors.mutedText,
      marginBottom: verticalScale(12),
    },
    signInButton: {
      backgroundColor: theme.colors.text,
      borderRadius: moderateScale(999),
      paddingVertical: verticalScale(10),
      alignItems: 'center',
      justifyContent: 'center',
    },
    signInButtonText: {
      color: theme.colors.background,
      fontSize: moderateScale(14),
      fontWeight: '600',
    },

    quickCard: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(16),
      paddingVertical: verticalScale(10),
      paddingHorizontal: moderateScale(14),
      marginBottom: verticalScale(38),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    quickRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: verticalScale(10),
    },
    quickRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
      flexGrow: 1,
    },
    quickRowText: {
      marginLeft: moderateScale(8),
      fontSize: moderateScale(16),
      fontWeight: '500',
      color: theme.colors.text,
      flexShrink: 1,
    },
    quickDivider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginVertical: verticalScale(4),
    },

    sectionTitle: {
      fontSize: moderateScale(24),
      fontWeight: '900',
      marginBottom: verticalScale(24),
      color: theme.colors.text,
    },

    settingsCard: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(14),
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      marginBottom: verticalScale(34),
    },

    signOutCard: {
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(14),
      borderWidth: 1,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      marginTop: verticalScale(8),
      marginBottom: verticalScale(24),
    },

    settingsBlock: {
      paddingVertical: verticalScale(12),
      paddingHorizontal: moderateScale(14),
    },
    settingsBlockTitle: {
      fontSize: moderateScale(14),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(8),
    },

    toggleRow: {
      flexDirection: 'row',
      gap: moderateScale(8),
      flexWrap: 'wrap',
    },
    toggleBtn: {
      paddingVertical: verticalScale(7),
      paddingHorizontal: moderateScale(12),
      borderRadius: moderateScale(10),
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.background,
    },
    toggleBtnActive: {
      backgroundColor: theme.colors.tabActive,
      borderColor: theme.colors.border,
    },
    toggleText: {
      color: theme.colors.text,
      fontWeight: '700',
      fontSize: moderateScale(12),
    },
    toggleTextActive: {
      color: theme.colors.background,
    },

    settingsRow: {
      flexDirection: 'row',
      paddingVertical: verticalScale(12),
      paddingHorizontal: moderateScale(14),
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    settingsRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
    },
    settingsRowText: {
      marginLeft: moderateScale(10),
      fontSize: moderateScale(16),
      fontWeight: '500',
      color: theme.colors.text,
      flexShrink: 1,
    },
    settingsDivider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginHorizontal: moderateScale(14),
    },
  });
