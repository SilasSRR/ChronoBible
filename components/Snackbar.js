// components/Snackbar.js
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale, verticalScale } from '../utils/responsive';

let showRef = null;

export function showSnackbar(message, duration = 2000) {
  if (showRef) showRef(message, duration);
}

export default function Snackbar() {
  const { theme } = useTheme();
  const styles = makeStyles(theme);

  const [message, setMessage] = useState('');
  const [visible, setVisible] = useState(false);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    showRef = (msg, duration) => {
      setMessage(msg);
      setVisible(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        setTimeout(() => {
          Animated.timing(anim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }).start(() => setVisible(false));
        }, duration);
      });
    };

    return () => {
      showRef = null;
    };
  }, [anim]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [60, 0],
              }),
            },
          ],
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.snack}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </Animated.View>
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    container: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: verticalScale(20),
      alignItems: 'center',
      zIndex: 1000,
    },
    snack: {
      backgroundColor: theme.isDark ? "#000000ff" : "#acacacff",
      borderWidth: 1,
      borderColor: theme.isDark ? theme.colors.border : "transparent",
      paddingVertical: verticalScale(10),
      paddingHorizontal: moderateScale(16),
      borderRadius: moderateScale(8),
      maxWidth: '90%',
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: theme.isDark ? 0.4 : 0.2,
      shadowRadius: 6,
      elevation: 6,
    },
    text: {
      color: theme.isDark ? "#ffffffff" : "#000000ff",
      fontSize: moderateScale(14),
    },
  });
