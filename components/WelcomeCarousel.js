// src/components/WelcomeCarousel.js
import { Feather, FontAwesome } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { moderateScale, verticalScale } from '../utils/responsive';

const { width: screenWidth } = Dimensions.get('window');

/**
 * Slides content (based on your 4 images) – now using translation KEYS.
 */
const slides = [
  // 1) Title card – Day 1 (HERO)
  {
    id: 1,
    hero: true, // 👈 special layout
    contentKey: 'welcome_title',
    verseKey: 'welcome_verse',

    color: '#1a83c9ff',
    borderLight: '#d2e9f8ff',
    borderDark: '#142042',
    lightGradient: ['#EFF6FF', '#DBEAFE', '#BFDBFE'],
    darkGradient: ['#0B1220', '#0F1A33', '#142042'],
    gradientDirection: [0, 0, 1, 1],

    image: require('../assets/images/slide1.png'),
  },

  // 2) How to read and listen
  {
    id: 2,
    titleKey: 'welcome_slide2_title',
    contentKey: 'welcome_slide2_content',
    verseKey: null,
    color: '#10B981',
    borderLight: '#d0f7eaff',
    borderDark: '#0E3B30',
    lightGradient: ['#ECFDF5', '#D1FAE5', '#A7F3D0'],
    darkGradient: ['#071A15', '#0B2A22', '#0E3B30'],
    gradientDirection: [0, 0, 1, 1],
  },

  // 3) What is a Chronological Bible?
  {
    id: 3,
    titleKey: 'welcome_slide3_title',
    contentKey: 'welcome_slide3_content',
    verseKey: null,
    color: '#8B5CF6',
    borderLight: '#e6dbffff',
    borderDark: '#24184A',
    lightGradient: ['#F5F3FF', '#EDE9FE', '#DDD6FE'],
    darkGradient: ['#140D25', '#1C1237', '#24184A'],
    gradientDirection: [0, 0, 1, 1],
  },

  // 4) Creative GIL Studio – YouTube link + IMAGE
  {
    id: 4,
    // titleKey: 'welcome_slide4_title',
    contentKey: 'welcome_slide4_content',
    color: '#F59E0B',
    borderLight: '#faebd1ff',
    borderDark: '#4A2F05',
    lightGradient: ['#FFFBEB', '#FEF3C7', '#FDE68A'],
    darkGradient: ['#2A1B02', '#3B2503', '#4A2F05'],
    gradientDirection: [0, 0, 1, 1],
    ctaType: 'youtube',
    image: require('../assets/images/studio.png'),
  },
];

export default function WelcomeCarousel() {
  const languageContext = useLanguage();
  const { theme } = useTheme();
  const styles = makeStyles(theme);

  // Try to read from your LanguageContext in a safe way
  const langCode =
    languageContext?.language ||
    languageContext?.currentLanguage ||
    'en';

  const tFromContext = languageContext?.t;

  /**
   * Safe translator:
   * - If your LanguageContext already provides t(key), use it.
   * - Otherwise, fall back to local carouselTranslations above.
   */
  const t = (key) => {
    if (typeof tFromContext === 'function') {
      return tFromContext(key);
    }
    const table = carouselTranslations[langCode] || carouselTranslations.en;
    return table[key] || key;
  };

  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef(null);

  const progressAnimation = useRef(new Animated.Value(0)).current;
  const autoScrollTimer = useRef(null);

  const extendedData = [...slides, ...slides, ...slides];
  const dataLength = slides.length;

  useEffect(() => {
    startAutoScroll();
    return () => {
      if (autoScrollTimer.current) clearInterval(autoScrollTimer.current);
      progressAnimation.stopAnimation();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex]);

  useEffect(() => {
    progressAnimation.stopAnimation();
    progressAnimation.setValue(0);

    Animated.sequence([
      Animated.timing(progressAnimation, {
        toValue: 1.05,
        duration: 6900,
        easing: Easing.bezier(0.45, 0, 0.55, 1),
        useNativeDriver: false,
      }),
      Animated.spring(progressAnimation, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: false,
      }),
    ]).start();
  }, [currentIndex, progressAnimation]);

  const startAutoScroll = () => {
    if (autoScrollTimer.current) clearInterval(autoScrollTimer.current);

    autoScrollTimer.current = setInterval(() => {
      const nextIndex = (currentIndex + 1) % dataLength;
      const targetIndex = nextIndex + dataLength;

      flatListRef.current?.scrollToIndex({
        index: targetIndex,
        animated: true,
        viewPosition: 0.5,
      });

      setCurrentIndex(nextIndex);
    }, 7000);
  };

  const handleManualScroll = (index) => {
    if (index === currentIndex) return;

    if (autoScrollTimer.current) clearInterval(autoScrollTimer.current);
    progressAnimation.stopAnimation();

    const targetIndex = index + dataLength;

    flatListRef.current?.scrollToIndex({
      index: targetIndex,
      animated: true,
      viewPosition: 0.5,
    });

    setCurrentIndex(index);
    setTimeout(() => startAutoScroll(), 2000);
  };

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    { useNativeDriver: false }
  );

  const onMomentumScrollEnd = (event) => {
    const contentOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(
      contentOffset / (screenWidth - moderateScale(32))
    );
    const adjustedIndex = index % dataLength;

    if (adjustedIndex !== currentIndex) {
      progressAnimation.stopAnimation();
      setCurrentIndex(adjustedIndex);
    }

    if (index >= dataLength * 2 - 1 || index < dataLength) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: adjustedIndex + dataLength,
          animated: false,
        });
      }, 10);
    }
  };

  const openYouTube = () => {
    Linking.openURL('https://www.youtube.com/@creativegilstudio892');
  };

  const renderItem = ({ item }) => {
    const bg = theme.isDark ? item.darkGradient : item.lightGradient;
    const borderColor = theme.isDark ? item.borderDark : item.borderLight;

    // 🔹 Special layout for first slide (hero)
    if (item.hero) {
      return (
        <View
          style={[styles.slide, { width: screenWidth - moderateScale(32) }]}
        >
          <LinearGradient
            colors={bg}
            style={[styles.gradientContainer, { borderColor }]}
            start={{ x: item.gradientDirection[0], y: item.gradientDirection[1] }}
            end={{ x: item.gradientDirection[2], y: item.gradientDirection[3] }}
          >
            <View style={styles.heroContent}>
              {/* Title above image */}
              <Text style={styles.heroTitle}>

              </Text>

              {/* Image in the middle */}
              <View style={styles.heroImageWrapper}>
                <Image
                  source={item.image}
                  style={styles.heroImage}
                />
              </View>
              <Text style={styles.slide1ContentText}>
                {item.contentKey ? t(item.contentKey) : ''}
              </Text>

              {/* Verse below image */}
              <Text style={[styles.heroVerse, { color: item.color }]}>
                {t(item.verseKey)}
              </Text>
            </View>
          </LinearGradient>
        </View>
      );
    }

    // Normal slides (including slide 4 with image)
    return (
      <View
        style={[styles.slide, { width: screenWidth - moderateScale(32) }]}
      >
        <LinearGradient
          colors={bg}
          style={[styles.gradientContainer, { borderColor }]}
          start={{ x: item.gradientDirection[0], y: item.gradientDirection[1] }}
          end={{ x: item.gradientDirection[2], y: item.gradientDirection[3] }}
        >
          <View style={styles.slideContent}>
            {/* Optional icon(s) if you add them later */}
            {item.icon && (
              <Feather
                name={item.icon}
                size={moderateScale(40)}
                color={item.color}
              />
            )}

            {(item.icon2 || item.icon3) && (
              <View style={styles.iconRow}>
                {item.icon2 && (
                  <Feather
                    name={item.icon2}
                    size={moderateScale(40)}
                    color={item.color}
                  />
                )}
                {item.icon3 && (
                  <FontAwesome
                    name={item.icon3}
                    size={moderateScale(40)}
                    color={item.color}
                  />
                )}
              </View>
            )}

            <Text style={styles.slideTitle}>
              {item.titleKey ? t(item.titleKey) : ''}
            </Text>

            {/* Image for normal slide (like slide 4) */}
            {item.image && (
              <View style={styles.normalImageWrapper}>
                <Image source={item.image} style={styles.normalImage} />
              </View>
            )}

            <Text style={styles.slideContentText}>
              {item.contentKey ? t(item.contentKey) : ''}
            </Text>

            {item.verseKey ? (
              <Text style={[styles.slideVerse, { color: item.color }]}>
                {t(item.verseKey)}
              </Text>
            ) : null}

            {/* Special CTA for YouTube slide */}
            {item.ctaType === 'youtube' && (
              <TouchableOpacity
                onPress={openYouTube}
                activeOpacity={0.85}
                style={styles.youtubeButton}
              >
                <FontAwesome
                  name="youtube-play"
                  size={moderateScale(18)}
                  color="#fff"
                />
                <Text style={styles.youtubeButtonText}>
                  {t('welcome_youtube_button')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </LinearGradient>
      </View>
    );
  };

  const renderDots = () => (
    <View style={styles.dotsContainer}>
      {slides.map((slide, index) => {
        const isActive = currentIndex === index;

        return (
          <TouchableOpacity
            key={slide.id}
            onPress={() => handleManualScroll(index)}
            style={styles.dotTouchable}
            activeOpacity={0.7}
          >
            {isActive ? (
              <View
                className="loading-bar-container"
                style={styles.loadingBarContainer}
              >
                <View
                  style={[
                    styles.loadingBarBackground,
                    { backgroundColor: theme.colors.border },
                  ]}
                />
                <ActiveDotProgress
                  styles={styles}
                  progressAnimation={progressAnimation}
                  color={slide.color}
                />
              </View>
            ) : (
              <View
                style={[
                  styles.staticDot,
                  { backgroundColor: theme.colors.border },
                ]}
              />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <View style={styles.wrapper}>
      <Animated.FlatList
        ref={flatListRef}
        data={extendedData}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        getItemLayout={(data, index) => ({
          length: screenWidth - moderateScale(32),
          offset: (screenWidth - moderateScale(32)) * index,
          index,
        })}
        initialScrollIndex={dataLength}
        initialNumToRender={dataLength * 2}
        windowSize={5}
        decelerationRate="fast"
        bounces
        overScrollMode="always"
      />

      {renderDots()}
    </View>
  );
}

function ActiveDotProgress({ styles, progressAnimation, color }) {
  const progressWidth = progressAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        styles.loadingBarFill,
        {
          width: progressWidth,
          backgroundColor: color,
          opacity: progressAnimation.interpolate({
            inputRange: [0, 0.05, 0.95, 1],
            outputRange: [0.6, 1, 1, 0.8],
          }),
          transform: [
            {
              scale: progressAnimation.interpolate({
                inputRange: [0, 0.5, 1],
                outputRange: [0.95, 1, 0.97],
              }),
            },
          ],
        },
      ]}
    />
  );
}

const makeStyles = (theme) =>
  StyleSheet.create({
    wrapper: {
      marginBottom: verticalScale(24),
    },
    slide: {
      paddingHorizontal: moderateScale(4),
    },
    gradientContainer: {
      borderRadius: moderateScale(16),
      padding: moderateScale(20),
      minHeight: verticalScale(280),
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: theme.isDark ? 0.35 : 0.1,
      shadowRadius: 8,
      elevation: 4,
      borderWidth: 1,
    },
    slideContent: {
      alignItems: 'center',
    },
    iconRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: moderateScale(12),
      marginVertical: verticalScale(8),
    },
    slideTitle: {
      fontSize: moderateScale(24),
      fontWeight: '700',
      color: theme.colors.text,
      marginTop: verticalScale(4),
      marginBottom: verticalScale(12),
      textAlign: 'center',
      textShadowColor: theme.isDark
        ? 'rgba(0,0,0,0.8)'
        : 'rgba(255,255,255,0.8)',
      textShadowOffset: { width: 1, height: 1 },
      textShadowRadius: 2,
    },
    slideContentText: {
      fontSize: moderateScale(16),
      color: theme.colors.text,
      lineHeight: moderateScale(24),
      textAlign: 'center',
      marginBottom: verticalScale(12),
      fontWeight: '500',
    },
    slide1ContentText: {
      fontSize: moderateScale(18),
      fontWeight: '800',
      color: theme.colors.text,
      lineHeight: moderateScale(24),
      textAlign: 'center',
      marginBottom: verticalScale(52),
    },
    slideVerse: {
      fontSize: moderateScale(14),
      fontStyle: 'italic',
      lineHeight: moderateScale(20),
      textAlign: 'justify',
      fontWeight: '600',
    },
    youtubeButton: {
      marginTop: verticalScale(10),
      flexDirection: 'row',
      alignItems: 'center',
      gap: moderateScale(8),
      paddingVertical: verticalScale(4),
      paddingHorizontal: moderateScale(12),
      borderRadius: moderateScale(999),
      backgroundColor: '#b34100ff',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 4,
      elevation: 2,
    },
    youtubeButtonText: {
      color: '#fff',
      fontSize: moderateScale(13),
      fontWeight: '700',
    },
    dotsContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: verticalScale(20),
      gap: moderateScale(1),
      paddingHorizontal: moderateScale(8),
    },
    dotTouchable: {
      padding: moderateScale(4),
    },
    loadingBarContainer: {
      width: moderateScale(24),
      height: moderateScale(8),
      borderRadius: moderateScale(10),
      overflow: 'hidden',
      position: 'relative',
    },
    loadingBarBackground: {
      width: '100%',
      height: '100%',
      borderRadius: moderateScale(2),
      position: 'absolute',
    },
    loadingBarFill: {
      position: 'absolute',
      height: '100%',
      borderRadius: moderateScale(2),
      left: 0,
      top: 0,
    },
    staticDot: {
      width: moderateScale(8),
      height: moderateScale(8),
      borderRadius: moderateScale(4),
    },

    // HERO styles
    heroContent: {
      alignItems: 'center',
    },
    heroTitle: {
      fontSize: moderateScale(24),
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: verticalScale(12),
      textAlign: 'center',
    },
    heroImageWrapper: {
      marginTop: verticalScale(-40),
      width: '100%',
      height: verticalScale(180),
      borderRadius: moderateScale(14),
      overflow: 'hidden',
      marginBottom: verticalScale(8),
      backgroundColor: '#000',
    },
    heroImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
    heroVerse: {
      fontSize: moderateScale(14),
      fontStyle: 'italic',
      lineHeight: moderateScale(20),
      textAlign: 'center',
      fontWeight: '600',
    },

    // Normal slide image (e.g. slide 4)
    normalImageWrapper: {
      marginTop: verticalScale(-48),
      width: '90%',
      height: verticalScale(160),
      borderRadius: moderateScale(12),
      overflow: 'hidden',
      marginBottom: verticalScale(14),
      backgroundColor: '#000',
    },
    normalImage: {
      width: '100%',
      height: '100%',
      resizeMode: 'cover',
    },
  });
