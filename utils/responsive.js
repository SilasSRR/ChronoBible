import { Dimensions, Platform, StatusBar } from 'react-native';

const { width, height } = Dimensions.get('window');

// Guideline sizes are based on standard ~5" screen mobile device
const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

const scale = (size) => (width / guidelineBaseWidth) * size;
const verticalScale = (size) => (height / guidelineBaseHeight) * size;
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

// Check device type
const isSmallDevice = width < 375;      // iPhone SE, small Android
const isMediumDevice = width >= 375 && width < 414; // Most phones
const isLargeDevice = width >= 414;     // iPhone Plus, larger Android
const isTablet = width >= 768;          // iPad, tablets

// Safe area helpers
const getStatusBarHeight = () => Platform.OS === 'ios' ? 44 : StatusBar.currentHeight;
const getBottomSpace = () => Platform.OS === 'ios' ? 34 : 0;

export {
    getBottomSpace, getStatusBarHeight, isLargeDevice, isMediumDevice, isSmallDevice, isTablet, moderateScale, scale,
    verticalScale, height as windowHeight, width as windowWidth
};
