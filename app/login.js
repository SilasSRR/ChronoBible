// app/login.js
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import GoogleLoginButton from '../components/GoogleLoginButton';

import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale } from '../utils/responsive';

export default function LoginScreen() {
  const { login } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);

  const handleBack = () => router.back();

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert(t('error'), t('login_fill_fields'));
      return;
    }

    if (!email.includes('@')) {
      Alert.alert(t('error'), t('login_invalid_email'));
      return;
    }

    try {
      setLoading(true);
      const result = await login(email.toLowerCase().trim(), password);

      if (result.success) {
        Alert.alert(t('success'), t('login_success'));
        router.replace('/(tabs)/home');
      } else {
        Alert.alert(
          t('login_failed'),
          result.message || t('login_invalid_credentials')
        );
      }
    } catch (error) {
      Alert.alert(t('error'), t('something_wrong'));
    } finally {
      setLoading(false);
    }
  };

  const handleSkipLogin = () => {
    Alert.alert(
      t('offline_mode'),
      t('offline_mode_desc'),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('continue_offline'),
          onPress: () => router.replace('/(tabs)/home'),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons
            name="chevron-back"
            size={moderateScale(24)}
            color={theme.colors.text}
            backgroundColor={theme.colors.borderSoft}
            style={styles.backIcon}
          />
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid
        extraScrollHeight={40}
      >
        <View style={styles.content}>
          <Text
            style={styles.title}
            allowFontScaling={false}
          >
            {t('sign_in')}
          </Text>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => router.push('/register')}
            disabled={loading}
          >
            <Text
              style={styles.linkText}
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('new_here')}{' '}
              <Text
                style={styles.linkTextBold}
                allowFontScaling={false}
              >
                {t('create_account')}
              </Text>
            </Text>
          </TouchableOpacity>

          <View style={{ marginBottom: 24 }}>
            <GoogleLoginButton />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: 16,
              }}
            >
              <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
              <Text
                allowFontScaling={false}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={{ marginHorizontal: 8, color: theme.colors.mutedText, fontSize: 14 }}>
                or
              </Text>
              <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
            </View>
          </View>


          <Text
            style={styles.subtitle}
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.9}
          >
            {t('sign_in_with_email')}
          </Text>

          <TextInput
            style={styles.input}
            placeholder={t('email')}
            placeholderTextColor={theme.colors.placeholder}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!loading}
          />

          {/* Password with eye toggle */}
          <View style={styles.passwordWrapper}>
            <TextInput
              style={[styles.input, styles.inputWithEye]}
              placeholder={t('password')}
              placeholderTextColor={theme.colors.placeholder}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!passwordVisible}
              editable={!loading}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setPasswordVisible(v => !v)}
              disabled={loading}
            >
              <Ionicons
                name={passwordVisible ? 'eye-off' : 'eye'}
                size={moderateScale(20)}
                color={theme.colors.mutedText}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text
                style={styles.buttonText}
                allowFontScaling={false}
              >
                {t('sign_in')}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.skipButton}
            onPress={handleSkipLogin}
            disabled={loading}
          >
            <Text
              style={styles.skipText}
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('continue_without_account')}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>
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
      paddingHorizontal: 24,
      paddingVertical: 42,
    },
    backButton: {
      padding: moderateScale(4),
    },
    backIcon: {
      padding: moderateScale(8),
      borderRadius: moderateScale(20),
    },
    scrollContent: {
      flexGrow: 1,
    },
    content: {
      justifyContent: 'center',
      paddingHorizontal: 24,
      paddingVertical: 40,
    },
    title: {
      fontSize: 32,
      fontWeight: '900',
      marginBottom: 8,
      textAlign: 'center',
      color: theme.colors.text,
    },
    linkButton: {
      marginBottom: 14,
      alignItems: 'center',
    },
    linkText: {
      textAlign: 'center',
      fontSize: 16,
      color: theme.colors.text,
    },
    linkTextBold: {
      color: theme.colors.boldtextsignin,
      fontWeight: '600',
    },
    subtitle: {
      fontSize: 16,
      fontWeight: '900',
      textAlign: 'center',
      color: theme.colors.text,
      marginBottom: 16,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      padding: 16,
      fontSize: 16,
      marginBottom: 16,
      backgroundColor: theme.colors.inputBg,
      color: theme.colors.text,
    },
    passwordWrapper: {
      position: 'relative',
      marginBottom: 16,
    },
    inputWithEye: {
      paddingRight: moderateScale(44),
      marginBottom: 0, // margin handled by wrapper
    },
    eyeButton: {
      position: 'absolute',
      right: moderateScale(12),
      top: '50%',
      marginTop: -moderateScale(10), // half of icon size
      padding: moderateScale(4),
      justifyContent: 'center',
      alignItems: 'center',
    },
    button: {
      backgroundColor: theme.colors.text,
      padding: 16,
      borderRadius: 8,
      alignItems: 'center',
      marginTop: 8,
    },
    buttonDisabled: {
      opacity: 0.6,
    },
    buttonText: {
      color: theme.isDark ? '#000' : '#FFF',
      fontSize: 16,
      fontWeight: '600',
    },
    skipButton: {
      marginTop: 16,
      alignItems: 'center',
    },
    skipText: {
      fontSize: 14,
      color: theme.colors.mutedText,
      textAlign: 'center',
    },
  });
