// app/profile-details.js
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { uploadAvatar } from '../services/userService';

import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { showSnackbar } from '../components/Snackbar';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale, verticalScale } from '../utils/responsive';

export default function ProfileDetailsScreen() {
  const router = useRouter();
  const { user, updateUserProfile, logout } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarError, setAvatarError] = useState(false);

  const [address, setAddress] = useState('');
  const [activeField, setActiveField] = useState(null); // 'name' | 'address' | null
  const [editValue, setEditValue] = useState('');

  // Per-user keys
  const emailKey = user?.email ? user.email.toLowerCase().trim() : null;
  const avatarStorageKey = emailKey ? `user_avatar_${emailKey}` : null;
  const addressStorageKey = emailKey ? `user_address_${emailKey}` : null;

  // -----------------------------
  // LOAD AVATAR + ADDRESS ON MOUNT / USER CHANGE
  // -----------------------------
  const loadProfileExtras = useCallback(async () => {
    try {
      if (!emailKey) {
        setAvatarUri(null);
        setAddress('');
        setAvatarError(false);
        return;
      }

      const [cachedAvatar, storedAddress] = await Promise.all([
        avatarStorageKey ? AsyncStorage.getItem(avatarStorageKey) : null,
        addressStorageKey ? AsyncStorage.getItem(addressStorageKey) : null,
      ]);

      // Prefer backend avatar, otherwise cached
      const backendAvatar = user?.avatar || null;
      const finalAvatar = backendAvatar || cachedAvatar || null;

      setAvatarUri(finalAvatar);
      setAvatarError(false);

      if (finalAvatar) {
        Image.prefetch(finalAvatar).catch(() => {});
      }

      setAddress(storedAddress || '');
    } catch (e) {
      console.log('Error loading profile details', e);
    }
  }, [emailKey, avatarStorageKey, addressStorageKey, user?.avatar]);

  useEffect(() => {
    loadProfileExtras();
  }, [loadProfileExtras]);

  // -----------------------------
  // NAME / INITIALS
  // -----------------------------
  const fullName = user?.name || t('your_name');

  const getInitials = () => {
    if (fullName && fullName.trim().length > 0 && fullName !== t('your_name')) {
      return fullName.trim()[0].toUpperCase();
    }
    if (user?.email) {
      return user.email.trim()[0].toUpperCase();
    }
    return 'U';
  };

  // -----------------------------
  // AVATAR PICK + UPLOAD (Cloudinary)
  // -----------------------------
  const chooseAvatar = async () => {
    try {
      if (!user) {
        showSnackbar(t('sign_in_to_set_avatar'));
        return;
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showSnackbar(t('media_permission_needed'));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.length) return;

      const localUri = result.assets[0].uri;

      // 1) Upload to backend → Cloudinary
      const res = await uploadAvatar(localUri);

      if (!res || !res.success || !res.avatarUrl) {
        showSnackbar(t('avatar_upload_failed'));
        return;
      }

      const cloudUrl = res.avatarUrl;

      // 2) Update user in AuthContext
      await updateUserProfile({ avatar: cloudUrl });

      // 3) Cache per-email avatar locally
      if (avatarStorageKey) {
        await AsyncStorage.setItem(avatarStorageKey, cloudUrl);
      }

      // 4) Update UI
      setAvatarUri(cloudUrl);
      setAvatarError(false);
      showSnackbar(t('avatar_updated'));
    } catch (e) {
      console.log('Error picking or uploading avatar', e);
      showSnackbar(t('something_wrong'));
    }
  };

  // -----------------------------
  // INLINE EDITOR : NAME + ADDRESS
  // -----------------------------
  const startEdit = (field) => {
    if (field === 'name') {
      setEditValue(fullName === t('your_name') ? '' : fullName);
    } else if (field === 'address') {
      setEditValue(address || '');
    }
    setActiveField(field);
  };

  const saveEdit = async () => {
    try {
      if (!activeField) return;

      if (activeField === 'name') {
        const newName = editValue.trim();
        if (!newName) {
          showSnackbar(t('name_empty'));
          return;
        }
        await updateUserProfile({ name: newName });
      }

      if (activeField === 'address') {
        const newAddress = editValue.trim();
        setAddress(newAddress);

        if (addressStorageKey) {
          await AsyncStorage.setItem(addressStorageKey, newAddress);
        }
      }

      setActiveField(null);
      setEditValue('');
      showSnackbar(t('profile_updated'));
    } catch (e) {
      console.log('Error saving edited field', e);
      showSnackbar(t('profile_update_failed'));
    }
  };

  const cancelEdit = () => {
    setActiveField(null);
    setEditValue('');
  };

  // -----------------------------
  // SIGN OUT
  // -----------------------------
  const handleSignOut = () => {
    Alert.alert(t('sign_out'), t('sign_out_confirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('sign_out'),
        style: 'destructive',
        onPress: async () => {
          try {
            await logout();
            showSnackbar(t('signed_out'));
            router.replace('/(tabs)/profile');
          } catch (e) {
            console.log('Logout error:', e);
            showSnackbar(t('sign_out_error'));
          }
        },
      },
    ]);
  };

  const displayEmail = user?.email || t('no_email');
  const showAvatar = !!avatarUri && !avatarError;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: verticalScale(32) }}
    >
      {/* Header bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons
            name="chevron-back"
            size={moderateScale(24)}
            color={theme.colors.text}
            backgroundColor={theme.colors.borderSoft}
            style={styles.backIcon}
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('profile')}</Text>
      </View>

      {/* <View style={styles.headerDivider} /> */}

      {/* Big avatar + name */}
      <View style={styles.avatarBlock}>
        <TouchableOpacity onPress={chooseAvatar} activeOpacity={0.8}>
          {showAvatar ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.bigAvatar}
              onError={() => setAvatarError(true)}
            />
          ) : (
            <View style={styles.bigAvatarPlaceholder}>
              <Text style={styles.bigAvatarText}>{getInitials()}</Text>
            </View>
          )}
          <View style={styles.editBadge}>
            <Ionicons name="pencil" size={moderateScale(12)} style={styles.editBadgeIcon} />
          </View>
        </TouchableOpacity>

        <Text style={styles.bigName}>{fullName}</Text>
      </View>

      {/* Info card */}
      <View style={styles.infoCard}>
        <InfoRow
          icon="person-outline"
          label={t('name')}
          value={fullName}
          onPress={() => startEdit('name')}
          styles={styles}
          theme={theme}
        />
        <Divider styles={styles} />

        <InfoRow
          icon="mail-outline"
          label={t('email')}
          value={displayEmail}
          styles={styles}
          theme={theme}
        />
        <Divider styles={styles} />

        <InfoRow
          icon="location-outline"
          label={t('address')}
          value={address || t('add_address')}
          onPress={() => startEdit('address')}
          styles={styles}
          theme={theme}
        />
      </View>

      {/* Manage account */}
      <TouchableOpacity
        style={styles.manageRow}
        onPress={() => router.push('/manage-account')}
        activeOpacity={0.8}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons
            name="settings-outline"
            size={moderateScale(24)}
            color={theme.colors.text}
          />
          <Text style={styles.manageText}>{t('manage_account')}</Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={moderateScale(18)}
          color={theme.colors.text}
        />
      </TouchableOpacity>

      {/* Sign out */}
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>{t('sign_out')}</Text>
      </TouchableOpacity>

      {/* Inline editor modal */}
      {activeField && (
        <View style={styles.editorOverlay}>
          <View style={styles.editorModal}>
            <Text style={styles.editorTitle}>
              {activeField === 'name'
                ? t('edit_name')
                : activeField === 'address'
                ? t('edit_address')
                : ''}
            </Text>

            <TextInput
              style={styles.editorInput}
              value={editValue}
              onChangeText={setEditValue}
              placeholder={t('type_here')}
              placeholderTextColor={theme.colors.placeholder}
              autoFocus
              returnKeyType="done"
            />

            <View style={styles.editorButtonsRow}>
              <TouchableOpacity
                style={[styles.editorButton, styles.editorCancel]}
                onPress={cancelEdit}
              >
                <Text style={styles.editorCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.editorButton, styles.editorSave]}
                onPress={saveEdit}
              >
                <Text style={styles.editorSaveText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

// -----------------------------
// InfoRow + Divider
// -----------------------------
function InfoRow({ icon, label, value, onPress, styles, theme }) {
  const Inner = () => (
    <View style={styles.infoRowInner}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name={icon} size={moderateScale(24)} color={theme.colors.text} />
        <View style={{ marginLeft: moderateScale(10) }}>
          <Text style={styles.infoLabel}>{label}</Text>
          <Text style={styles.infoValue}>{value}</Text>
        </View>
      </View>
      {onPress && (
        <Ionicons
          name="chevron-forward"
          size={moderateScale(18)}
          color={theme.colors.text}
        />
      )}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.infoRow} onPress={onPress} activeOpacity={0.7}>
        <Inner />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.infoRow}>
      <Inner />
    </View>
  );
}

function Divider({ styles }) {
  return <View style={styles.infoDivider} />;
}

// -----------------------------
// STYLES (themed)
// -----------------------------
const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingTop: 24,
    },

    headerBar: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingTop: verticalScale(20),
      paddingHorizontal: moderateScale(16),
      paddingBottom: verticalScale(8),
    },
    backButton: {
      paddingRight: moderateScale(8),
      paddingVertical: moderateScale(4),
    },
    backIcon: {
      padding: moderateScale(8),
      borderRadius: moderateScale(20),
    },
    headerTitle: {
      fontSize: moderateScale(18),
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'center',
      flex: 0.9,
    },
    headerDivider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginHorizontal: moderateScale(16),
    },

    avatarBlock: {
      alignItems: 'center',
      paddingTop: verticalScale(32),
      paddingBottom: verticalScale(20),
    },
    bigAvatar: {
      width: moderateScale(100),
      height: moderateScale(100),
      borderRadius: moderateScale(48),
    },
    bigAvatarPlaceholder: {
      width: moderateScale(100),
      height: moderateScale(100),
      borderRadius: moderateScale(48),
      backgroundColor: theme.colors.card,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    bigAvatarText: {
      fontSize: moderateScale(36),
      fontWeight: '700',
      color: theme.colors.text,
    },
    editBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: moderateScale(24),
      height: moderateScale(24),
      borderRadius: moderateScale(12),
      backgroundColor: theme.isDark ? '#ffffff' : '#000000',
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: theme.colors.border,
    },
    editBadgeIcon: {
      color: theme.isDark ? '#000000ff' : '#ffffffff',
    },
    bigName: {
      marginTop: verticalScale(10),
      fontSize: moderateScale(24),
      fontWeight: '700',
      color: theme.colors.text,
    },

    infoCard: {
      backgroundColor: theme.colors.card,
      marginHorizontal: moderateScale(16),
      borderRadius: moderateScale(16),
      paddingVertical: verticalScale(4),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    infoRow: {
      paddingHorizontal: moderateScale(14),
      paddingVertical: verticalScale(10),
    },
    infoRowInner: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    infoLabel: {
      fontSize: moderateScale(18),
      color: theme.colors.text,
      fontWeight: '600',
    },
    infoValue: {
      fontSize: moderateScale(12),
      color: theme.colors.mutedText,
      marginTop: verticalScale(2),
    },
    infoDivider: {
      height: 1,
      backgroundColor: theme.colors.border,
      marginHorizontal: moderateScale(14),
    },

    manageRow: {
      marginTop: verticalScale(32),
      marginHorizontal: moderateScale(16),
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(16),
      paddingHorizontal: moderateScale(14),
      paddingVertical: verticalScale(12),
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    manageText: {
      marginLeft: moderateScale(10),
      fontSize: moderateScale(18),
      color: theme.colors.text,
      fontWeight: '600',
    },

    signOutButton: {
      marginTop: verticalScale(32),
      marginHorizontal: moderateScale(16),
      backgroundColor: theme.colors.text,
      borderRadius: moderateScale(16),
      paddingVertical: verticalScale(12),
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.text,
    },
    signOutText: {
      fontSize: moderateScale(18),
      fontWeight: '800',
      color: theme.isDark ? '#000' : '#fff',
    },

    // Modal editor
    editorOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: moderateScale(20),
      zIndex: 999,
    },
    editorModal: {
      width: '100%',
      maxWidth: moderateScale(340),
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(18),
      paddingVertical: moderateScale(20),
      paddingHorizontal: moderateScale(16),
      borderWidth: 1,
      borderColor: theme.colors.border,
      elevation: 5,
    },
    editorTitle: {
      fontSize: moderateScale(18),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(12),
      textAlign: 'center',
    },
    editorInput: {
      backgroundColor: theme.colors.inputBg,
      borderRadius: moderateScale(10),
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: moderateScale(12),
      paddingVertical: verticalScale(10),
      fontSize: moderateScale(15),
      color: theme.colors.text,
    },
    editorButtonsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: verticalScale(16),
    },
    editorButton: {
      flex: 1,
      paddingVertical: verticalScale(10),
      borderRadius: moderateScale(999),
      marginHorizontal: moderateScale(4),
      alignItems: 'center',
    },
    editorCancel: {
      backgroundColor: theme.colors.borderSoft,
    },
    editorSave: {
      backgroundColor: theme.colors.primary,
    },
    editorCancelText: {
      color: theme.colors.text,
      fontWeight: '600',
      fontSize: moderateScale(14),
    },
    editorSaveText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: moderateScale(14),
    },
  });
