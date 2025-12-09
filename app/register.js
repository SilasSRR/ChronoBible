// app/register.js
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

export default function RegisterScreen() {
  const { register } = useAuth();
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const handleBack = () => router.back();

  const handleRegister = async () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !password.trim() ||
      !confirmPassword.trim()
    ) {
      Alert.alert(t('error'), t('register_fill_fields'));
      return;
    }

    if (!email.includes('@')) {
      Alert.alert(t('error'), t('register_invalid_email'));
      return;
    }

    if (password.length < 6) {
      Alert.alert(t('error'), t('register_password_length'));
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(t('error'), t('register_password_mismatch'));
      return;
    }

    try {
      setLoading(true);

      const result = await register(
        name.trim(),
        email.toLowerCase().trim(),
        password
      );

      if (result.success) {
        Alert.alert(t('success'), t('register_success'));
        router.replace('/(tabs)/home');
      } else {
        Alert.alert(
          t('register_failed'),
          result.message || t('register_failed_generic')
        );
      }
    } catch (error) {
      Alert.alert(t('error'), t('something_wrong'));
    } finally {
      setLoading(false);
    }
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
            {t('create_account_title')}
          </Text>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Text
              style={styles.linkText}
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {t('already_have_account')}{' '}
              <Text
                style={styles.linkTextBold}
                allowFontScaling={false}
              >
                {t('sign_in')}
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
              <Text allowFontScaling={false}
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
            {t('sign_up_with_email')}
          </Text>

          <TextInput
            allowFontScaling={false}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={styles.input}
            placeholder={t('full_name')}
            placeholderTextColor={theme.colors.placeholder}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            editable={!loading}
          />

          <TextInput
            allowFontScaling={false}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
            style={styles.input}
            placeholder={t('email')}
            placeholderTextColor={theme.colors.placeholder}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            editable={!loading}
          />

          {/* Password with eye */}
          <View style={styles.passwordWrapper}>
            <TextInput
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[styles.input, styles.inputWithEye]}
              placeholder={t('password_min')}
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

          {/* Confirm password with eye */}
          <View style={styles.passwordWrapper}>
            <TextInput
              allowFontScaling={false}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[styles.input, styles.inputWithEye]}
              placeholder={t('confirm_password')}
              placeholderTextColor={theme.colors.placeholder}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!confirmVisible}
              editable={!loading}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setConfirmVisible(v => !v)}
              disabled={loading}
            >
              <Ionicons
                name={confirmVisible ? 'eye-off' : 'eye'}
                size={moderateScale(20)}
                color={theme.colors.mutedText}
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text
                style={styles.buttonText}
                allowFontScaling={false}
              >
                {t('create_account_btn')}
              </Text>
            )}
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
      marginBottom: 18,
      alignItems: 'center',
    },
    linkText: {
      fontSize: 16,
      color: theme.colors.text,
      textAlign: 'center',
    },
    linkTextBold: {
      color: theme.colors.boldtextsignin,
      fontWeight: '600',
    },
    subtitle: {
      fontSize: 16,
      fontWeight: '900',
      color: theme.colors.text,
      marginBottom: 16,
      textAlign: 'center',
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
      marginBottom: 0,
    },
    eyeButton: {
      position: 'absolute',
      right: moderateScale(12),
      top: '50%',
      marginTop: -moderateScale(10),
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
  });
