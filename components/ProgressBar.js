// ============================================
// FILE: components/ProgressBar.js
// ============================================
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale, verticalScale } from '../utils/responsive';

export default function ProgressBar({ progress }) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const styles = makeStyles(theme);

  const pct = Math.round(progress || 0);

  return (
    <View style={styles.container}>
      <View style={styles.barBackground}>
        <View style={[styles.barFill, { width: `${pct}%` }]}>
          <LinearGradient
            colors={
              theme.isDark
                ? ['#60A5FA', '#3B82F6', '#1D4ED8'] // darker-friendly blue
                : ['#3B82F6', '#60A5FA', '#93C5FD']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradient}
          />
        </View>
      </View>

      <Text style={styles.text}>
        {t("percent_complete")
          .replace("{percent}", String(pct))}
      </Text>
    </View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      marginBottom: verticalScale(20),
    },
    barBackground: {
      height: verticalScale(8),
      backgroundColor: theme.isDark ? "#111827" : "#f7faffff",
      borderRadius: moderateScale(6),
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: theme.isDark ? 0.3 : 0.1,
      shadowRadius: 2,
      elevation: 2,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    barFill: {
      height: '100%',
      borderRadius: moderateScale(6),
      overflow: 'hidden',
    },
    gradient: {
      flex: 1,
      borderRadius: moderateScale(6),
    },
    text: {
      fontSize: moderateScale(14),
      color: theme.colors.mutedText,
      marginTop: verticalScale(8),
      textAlign: 'center',
      fontWeight: '600',
    },
  });
