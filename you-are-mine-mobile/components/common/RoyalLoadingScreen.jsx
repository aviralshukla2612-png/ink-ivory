import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles } from 'lucide-react-native';

/**
 * Curated Rotating Luxury Invitation Slides
 * Dynamically cycles throughout the loading sequence.
 */
const SHOWCASE_SLIDES = [
  {
    image: require('../../assets/showcase/navy-wedding.jpg'),
    badge: 'ROYAL BESPOKE EDITION',
    title: 'The Royal Navy Wedding',
    subtitle: 'Moving 3D Golden Gates & Sitar',
  },
  {
    image: require('../../assets/showcase/udaipur-palace.jpg'),
    badge: 'PALACE HERITAGE SUITE',
    title: 'Tara & Kabir — Udaipur Palace',
    subtitle: 'Lakeside Mandap & Fireworks',
  },
  {
    image: require('../../assets/showcase/arjun-sia.jpg'),
    badge: 'SIGNATURE 8-SECTION STORY',
    title: 'Arjun & Sia — Lake Palace',
    subtitle: 'Blooming Lotus & Marigold Rangoli',
  },
  {
    image: require('../../assets/showcase/thirumanam.jpg'),
    badge: 'SACRED TEMPLE WEDDING',
    title: 'Thirumanam South Indian',
    subtitle: 'Golden Gopuram & Temple Bells',
  },
  {
    image: require('../../assets/showcase/lakeside-palace.jpg'),
    badge: 'WATERCOLOR 12-CHAPTER STORY',
    title: 'Raghav & Ananya — Lakeside Terrace',
    subtitle: 'Silk Bow Gate & Hand-Painted Palace',
  },
  {
    image: require('../../assets/showcase/birthday.jpg'),
    badge: 'CHIC BIRTHDAY CELEBRATION',
    title: 'Golden Birthday Surprise',
    subtitle: 'Festive Confetti & Live Music',
  },
  {
    image: require('../../assets/showcase/valentine.jpg'),
    badge: 'INTERACTIVE LOVE STORY',
    title: 'Will You Be My Valentine?',
    subtitle: 'Wax Seal Letter & Proposal',
  },
];

export function RoyalLoadingScreen({
  title = 'YOU ARE MINE',
  subtitle = 'ROYAL ATELIER',
  message = "Let's celebrate today and craft your bespoke royal invitation",
  fullScreen = true,
  onFinished,
}) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isCompact = !fullScreen || windowHeight < 680;

  const [count, setCount] = useState(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Animated values
  const countProgress = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const cardGlow = useRef(new Animated.Value(0.45)).current;
  const fadeOutAnim = useRef(new Animated.Value(1)).current;
  const finishedCalledRef = useRef(false);

  // Smooth slide switcher without decode blank flashes
  useEffect(() => {
    const slideInterval = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 950);

    return () => clearInterval(slideInterval);
  }, []);

  // Counter progression: completes cleanly at 100% when onFinished is set, or holds gently at 96% during async loads
  useEffect(() => {
    const hasCallback = typeof onFinished === 'function';
    const targetPercent = hasCallback ? 100 : 96;
    const duration = hasCallback ? 2400 : 2200;
    const startTime = Date.now();
    let finishTimeout = null;

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);

      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const current = Math.min(targetPercent, Math.floor(eased * targetPercent));
      setCount(current);

      if (progress >= 1) {
        clearInterval(timer);
        setCount(targetPercent);
        if (hasCallback && !finishedCalledRef.current) {
          finishTimeout = setTimeout(() => {
            if (finishedCalledRef.current) return;
            finishedCalledRef.current = true;
            Animated.timing(fadeOutAnim, {
              toValue: 0.92,
              duration: 180,
              useNativeDriver: Platform.OS !== 'web',
            }).start(() => {
              onFinished();
            });
          }, 150);
        }
      }
    }, 24);

    Animated.timing(countProgress, {
      toValue: targetPercent,
      duration,
      easing: Easing.bezier(0.25, 0.1, 0.25, 1),
      useNativeDriver: false,
    }).start();

    const ambientLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1.02,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(cardGlow, {
            toValue: 0.85,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(cardGlow, {
            toValue: 0.45,
            duration: 1400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ])
    );
    ambientLoop.start();

    return () => {
      clearInterval(timer);
      if (finishTimeout) clearTimeout(finishTimeout);
      ambientLoop.stop();
    };
  }, []);

  const progressWidth = countProgress.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const activeSlide = SHOWCASE_SLIDES[activeSlideIndex] || SHOWCASE_SLIDES[0];

  // Responsive dimensions adapting safely to compact inline and small Android viewports
  const logoWidth = isCompact ? 112 : Math.min(136, Math.round(windowWidth * 0.36));
  const logoHeight = Math.round(logoWidth / 3);
  const counterFontSize = isCompact ? 38 : Math.min(54, Math.round(windowWidth * 0.135));
  const cardWidth = isCompact
    ? Math.min(Math.max(180, windowWidth - 96), 232)
    : Math.min(Math.max(220, windowWidth - 64), 286);
  const cardHeight = isCompact
    ? 172
    : Math.min(Math.max(220, Math.round(windowHeight * 0.36)), 300);
  const backlightSize = Math.round(Math.min(windowWidth * 0.72, 320));

  const content = (
    <Animated.View
      style={[
        styles.canvas,
        isCompact && styles.canvasCompact,
        { opacity: fadeOutAnim },
      ]}
    >
      {/* Ambient Deep Radial Backlight (centered flex alignment) */}
      <View pointerEvents="none" style={styles.backlightCenter}>
        <View
          style={[
            styles.ambientBacklight,
            {
              width: backlightSize,
              height: backlightSize,
              borderRadius: backlightSize / 2,
            },
          ]}
        />
      </View>

      {/* TOP HEADER ROW: Official Cream Brand Plaque on Left, Crisp Numeric Counter on Right */}
      <View style={styles.topHeaderRow}>
        <View style={[styles.brandContainer, isCompact && styles.brandContainerCompact]}>
          <Image
            source={require('../../assets/logo.png')}
            style={{ width: logoWidth, height: logoHeight }}
            resizeMode="contain"
            fadeDuration={0}
          />
        </View>

        <View style={styles.counterContainer}>
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            style={[
              styles.counterNumber,
              {
                fontSize: counterFontSize,
                lineHeight: counterFontSize + 8,
              },
            ]}
          >
            {String(count).padStart(2, '0')}
          </Text>
          <Text
            allowFontScaling={false}
            style={[
              styles.counterPercent,
              isCompact && { fontSize: 16, marginTop: 4 },
            ]}
          >
            %
          </Text>
        </View>
      </View>

      {/* CENTER: Illuminated Showcase Card (All slides mounted cleanly for flicker-free Android switching) */}
      <View style={[styles.centerContainer, isCompact && styles.centerContainerCompact]}>
        <Animated.View
          style={[
            styles.glowAura,
            {
              width: Math.round(cardWidth * 1.12),
              height: Math.round(cardHeight * 1.08),
              opacity: cardGlow,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.showcaseCard,
            {
              width: cardWidth,
              height: cardHeight,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          {SHOWCASE_SLIDES.map((slide, idx) => (
            <View
              key={slide.title}
              style={[
                styles.slideLayer,
                {
                  opacity: idx === activeSlideIndex ? 1 : 0,
                  zIndex: idx === activeSlideIndex ? 1 : 0,
                },
              ]}
            >
              <Image
                source={slide.image}
                style={styles.cardArtwork}
                resizeMode="cover"
                fadeDuration={0}
              />
            </View>
          ))}

          {/* Dark Glassmorphic Vignette Overlay */}
          <View style={styles.cardGlassOverlay} />

          {/* Badge & Metadata */}
          <View style={[styles.cardInnerContent, isCompact && { padding: 12 }]}>
            <View style={styles.cardPill}>
              <Sparkles size={11} color="#D7B875" />
              <Text allowFontScaling={false} numberOfLines={1} style={styles.cardPillText}>
                {activeSlide.badge}
              </Text>
            </View>

            <View style={[styles.cardBottomMeta, isCompact && { padding: 9 }]}>
              <Text
                numberOfLines={1}
                style={[styles.cardTitle, isCompact && { fontSize: 13 }]}
              >
                {activeSlide.title}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.cardSubtitle, isCompact && { fontSize: 10.5 }]}
              >
                {activeSlide.subtitle}
              </Text>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* BOTTOM SECTION: Editorial Tagline, Progress Bar & Status Footer */}
      <View style={styles.bottomSection}>
        <View style={[styles.quoteRow, isCompact && { marginBottom: 10 }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={styles.subtitleEyebrow}>
            {subtitle}
          </Text>
          <Text
            numberOfLines={2}
            style={[
              styles.quoteHeadline,
              isCompact && { fontSize: 14, lineHeight: 20 },
            ]}
          >
            {message}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressWidth,
              },
            ]}
          />
        </View>

        <View style={styles.footerRow}>
          <Text allowFontScaling={false} numberOfLines={1} style={styles.footerBrand}>
            {title}
          </Text>
          <Text allowFontScaling={false} style={styles.footerStatus}>
            CURATING · {String(count).padStart(2, '0')}%
          </Text>
        </View>
      </View>
    </Animated.View>
  );

  if (fullScreen) {
    const topPad = Math.max(insets?.top || 0, Platform.OS === 'android' ? 28 : 16);
    const bottomPad = Math.max(insets?.bottom || 0, 16);

    return (
      <View
        style={[
          styles.safeArea,
          {
            paddingTop: topPad,
            paddingBottom: bottomPad,
            paddingLeft: insets?.left || 0,
            paddingRight: insets?.right || 0,
          },
        ]}
      >
        <StatusBar style="light" backgroundColor="#2A0C16" />
        {content}
      </View>
    );
  }

  return <View style={styles.inlineContainer}>{content}</View>;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#2A0C16',
  },
  inlineContainer: {
    marginHorizontal: 16,
    marginVertical: 12,
    minHeight: 350,
    backgroundColor: '#2A0C16',
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(215, 184, 117, 0.35)',
  },
  canvas: {
    flex: 1,
    backgroundColor: '#2A0C16',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 18,
    justifyContent: 'space-between',
    position: 'relative',
  },
  canvasCompact: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  backlightCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ambientBacklight: {
    backgroundColor: 'rgba(215, 184, 117, 0.11)',
  },

  /* Top Header Row */
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    zIndex: 10,
  },
  brandContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F4EC',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(215, 184, 117, 0.65)',
  },
  brandContainerCompact: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },

  /* Numeric Counter */
  counterContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flexShrink: 0,
  },
  counterNumber: {
    fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif',
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(215, 184, 117, 0.35)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  counterPercent: {
    fontSize: 20,
    fontWeight: '700',
    color: '#D7B875',
    marginLeft: 3,
    marginTop: 6,
  },

  /* Center Showcase Card */
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
    position: 'relative',
  },
  centerContainerCompact: {
    marginVertical: 12,
  },
  glowAura: {
    position: 'absolute',
    borderRadius: 28,
    backgroundColor: 'rgba(215, 184, 117, 0.16)',
  },
  showcaseCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(215, 184, 117, 0.55)',
    backgroundColor: '#35131D',
    elevation: 12,
    shadowColor: '#D7B875',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    position: 'relative',
  },
  slideLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  cardArtwork: {
    width: '100%',
    height: '100%',
  },
  cardGlassOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(42, 12, 22, 0.08)',
    zIndex: 2,
  },
  cardInnerContent: {
    ...StyleSheet.absoluteFillObject,
    padding: 15,
    justifyContent: 'space-between',
    zIndex: 3,
  },
  cardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(53, 19, 29, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: 'rgba(215, 184, 117, 0.5)',
    maxWidth: '94%',
  },
  cardPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#EDE2CF',
    letterSpacing: 1.1,
  },
  cardBottomMeta: {
    backgroundColor: 'rgba(42, 12, 22, 0.90)',
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(215, 184, 117, 0.35)',
  },
  cardTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Cinzel' : 'serif',
    fontSize: 14.5,
    fontWeight: '700',
    color: '#EDE2CF',
  },
  cardSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: '#D7B875',
    marginTop: 2,
  },

  /* Bottom Section */
  bottomSection: {
    paddingBottom: 2,
    zIndex: 10,
  },
  quoteRow: {
    marginBottom: 12,
  },
  subtitleEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D7B875',
    letterSpacing: 1.8,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  quoteHeadline: {
    fontFamily: Platform.OS === 'ios' ? 'Helvetica Neue' : 'sans-serif',
    fontSize: 16.5,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  progressTrack: {
    width: '100%',
    height: 3.5,
    backgroundColor: 'rgba(215, 184, 117, 0.2)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#D7B875',
    borderRadius: 2,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  footerBrand: {
    fontSize: 9.5,
    fontWeight: '700',
    color: 'rgba(237, 226, 207, 0.55)',
    letterSpacing: 1.4,
    flexShrink: 1,
  },
  footerStatus: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D7B875',
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
});

export default RoyalLoadingScreen;
