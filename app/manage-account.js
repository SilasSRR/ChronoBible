// app/manage-account.js
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { showSnackbar } from '../components/Snackbar';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../services/api';
import { moderateScale, verticalScale } from '../utils/responsive';

export default function ManageAccountScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  // -----------------------------
  // 1) Remove account from device (local only)
  // -----------------------------
  const removeFromDevice = () => {
    Alert.alert(
      t('remove_account_device'),
      t('remove_account_device_desc'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('remove'),
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
              await AsyncStorage.multiRemove(['auth_user', 'auth_token']);

              showSnackbar(t('account_removed_device'));
              router.replace('/(tabs)/profile');
            } catch (e) {
              console.log('Error removing account from device', e);
              showSnackbar(t('remove_failed'));
            }
          },
        },
      ]
    );
  };

  // -----------------------------
  // 2) Permanently delete account (server + local)
  // -----------------------------
  const openPermanentDelete = () => {
    if (!user) {
      showSnackbar(t('sign_in_first'));
      return;
    }
    setPassword('');
    setShowDeleteModal(true);
  };

  const confirmPermanentDelete = async () => {
    const pw = password.trim();
    if (!pw) {
      showSnackbar(t('enter_password'));
      return;
    }

    Alert.alert(
      t('delete_permanent_q'),
      t('delete_permanent_desc'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('delete_forever'),
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);

              await api.delete('/api/user/account', {
                data: { password: pw },
              });

              await logout();
              await AsyncStorage.clear();

              setShowDeleteModal(false);
              showSnackbar(t('account_deleted'));
              router.replace('/(tabs)/profile');
            } catch (e) {
              console.log('Permanent delete error', e);

              const msg =
                e?.data?.message ||
                e?.message ||
                t('delete_failed');
              showSnackbar(msg);
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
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
        <Text style={styles.headerTitle}>{t('manage_account')}</Text>
      </View>

      <Text style={styles.description}>
        {t('manage_account_desc')}
      </Text>

      {/* OPTION 1 — Local Remove */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('remove_account_device')}</Text>
        <Text style={styles.sectionDescription}>
          {t('remove_account_device_desc_short')}
        </Text>

        <TouchableOpacity style={styles.localButton} onPress={removeFromDevice}>
          <Text style={styles.localText}>{t('remove_device_btn')}</Text>
        </TouchableOpacity>
      </View>

      {/* OPTION 2 — Permanent Delete */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.danger }]}>
          {t('delete_account_permanent')}
        </Text>
        <Text style={styles.sectionDescription}>
          {t('delete_account_permanent_desc')}
        </Text>

        <TouchableOpacity
          style={styles.permanentButton}
          onPress={openPermanentDelete}
        >
          <Text style={styles.permanentText}>{t('delete_permanent_btn')}</Text>
        </TouchableOpacity>
      </View>

      {/* Password Modal for permanent delete */}
      <Modal
        visible={showDeleteModal}
        transparent
        animationType="fade"
        onRequestClose={() => !deleting && setShowDeleteModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('confirm_delete_title')}</Text>
            <Text style={styles.modalSubtitle}>
              {t('confirm_delete_subtitle')}
            </Text>

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t('password')}
              placeholderTextColor={theme.colors.placeholder}
              secureTextEntry
              style={styles.modalInput}
              editable={!deleting}
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancel]}
                onPress={() => setShowDeleteModal(false)}
                disabled={deleting}
              >
                <Text style={styles.modalCancelText}>{t('cancel')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.modalDelete]}
                onPress={confirmPermanentDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.modalDeleteText}>
                    {t('delete_forever')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
      paddingHorizontal: moderateScale(16),
      paddingTop: verticalScale(24),
    },
    headerBar: {
      marginTop: verticalScale(10),
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: verticalScale(12),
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
      flex: 0.8,
      textAlign: 'center',
      fontSize: moderateScale(20),
      fontWeight: '700',
      color: theme.colors.text,
    },
    description: {
      paddingHorizontal: moderateScale(10),
      marginTop: verticalScale(10),
      fontSize: moderateScale(15),
      textAlign: 'justify',
      color: theme.colors.mutedText,
      marginBottom: verticalScale(16),
    },

    localButton: {
      marginTop: verticalScale(8),
      backgroundColor: theme.colors.text,
      paddingVertical: verticalScale(12),
      borderRadius: moderateScale(10),
      alignItems: 'center',
    },
    localText: {
      color: theme.isDark ? '#000' : '#fff',
      fontWeight: '700',
      fontSize: moderateScale(14),
    },

    permanentButton: {
      marginTop: verticalScale(12),
      backgroundColor: theme.colors.danger,
      paddingVertical: verticalScale(12),
      borderRadius: moderateScale(10),
      alignItems: 'center',
    },
    permanentText: {
      color: '#ffffff',
      fontWeight: '800',
      fontSize: moderateScale(14),
    },

    section: {
      marginTop: verticalScale(30),
      marginBottom: verticalScale(10),
    },
    sectionTitle: {
      fontSize: moderateScale(18),
      fontWeight: '900',
      color: theme.colors.text,
      marginBottom: verticalScale(6),
    },
    sectionDescription: {
      fontSize: moderateScale(13),
      color: theme.colors.mutedText,
      marginBottom: verticalScale(12),
      lineHeight: moderateScale(18),
    },

    // Modal
    modalBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: moderateScale(16),
    },
    modalCard: {
      width: '100%',
      backgroundColor: theme.colors.card,
      borderRadius: moderateScale(14),
      padding: moderateScale(16),
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    modalTitle: {
      fontSize: moderateScale(16),
      fontWeight: '800',
      color: theme.colors.text,
      marginBottom: verticalScale(6),
    },
    modalSubtitle: {
      fontSize: moderateScale(13),
      color: theme.colors.mutedText,
      marginBottom: verticalScale(12),
    },
    modalInput: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.inputBg,
      borderRadius: moderateScale(8),
      paddingHorizontal: moderateScale(10),
      paddingVertical: verticalScale(8),
      fontSize: moderateScale(14),
      color: theme.colors.text,
    },
    modalBtnRow: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: moderateScale(8),
      marginTop: verticalScale(14),
    },
    modalBtn: {
      paddingVertical: verticalScale(8),
      paddingHorizontal: moderateScale(14),
      borderRadius: moderateScale(999),
    },
    modalCancel: {
      backgroundColor: theme.colors.borderSoft,
    },
    modalDelete: {
      backgroundColor: theme.colors.danger,
    },
    modalCancelText: {
      color: theme.colors.text,
      fontWeight: '700',
    },
    modalDeleteText: {
      color: '#fff',
      fontWeight: '800',
    },
  });
