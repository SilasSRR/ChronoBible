import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLanguage } from "../../contexts/LanguageContext";
import { useTheme } from "../../contexts/ThemeContext";
import { getBottomSpace, moderateScale, verticalScale } from "../../utils/responsive";

export default function TabLayout() {
  const { theme } = useTheme();
  const { colors, isDark } = theme;
  const { t } = useLanguage();

  const bottomPadding =
    Platform.OS === "android"
      ? getBottomSpace() + 16
      : getBottomSpace() + 8;

  const TAB_BAR_HEIGHT = verticalScale(60) + bottomPadding;

  // helper so missing keys don’t show up as raw key text
  const tabTitle = (key, fallback) => {
    const v = t(key);
    return v === key ? fallback : v;
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={["bottom"]}>
      <Tabs
        screenOptions={{
          headerShown: false,

          // ✅ active tab black in light mode, readable in dark mode
          tabBarActiveTintColor: isDark ? colors.text : "#000000",
          tabBarInactiveTintColor: colors.mutedText,

          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: bottomPadding,
            paddingTop: verticalScale(8),
            height: TAB_BAR_HEIGHT,
            elevation: 8,
          },

          // ✅ gives ALL tab screens breathing room above the bar
          sceneContainerStyle: {
            backgroundColor: colors.background,
            paddingBottom: TAB_BAR_HEIGHT,
          },

          tabBarLabelStyle: {
            fontSize: moderateScale(12),
            fontWeight: "700",
            includeFontPadding: false,
          },

          tabBarHideOnKeyboard: true,
          freezeOnBlur: false,
          detachInactiveScreens: false,
          tabBarPressOpacity: 0.7,
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            title: tabTitle("home", "Home"),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={moderateScale(size)} color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="progress"
          options={{
            title: tabTitle("progress", "Progress"),
            tabBarIcon: ({ color, size }) => (
              <Ionicons
                name="bar-chart"
                size={moderateScale(size)}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="profile"
          options={{
            title: tabTitle("profile", "Profile"),
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="person" size={moderateScale(size)} color={color} />
            ),
          }}
        />
      </Tabs>
    </SafeAreaView>
  );
}
