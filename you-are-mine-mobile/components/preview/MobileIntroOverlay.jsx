import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const LANTERNS = [
  { id: 'ml-1', left: '12%', size: 32, duration: 3600, delay: 0 },
  { id: 'ml-2', left: '28%', size: 38, duration: 3900, delay: 250 },
  { id: 'ml-3', left: '46%', size: 42, duration: 3400, delay: 120 },
  { id: 'ml-4', left: '66%', size: 34, duration: 3800, delay: 380 },
  { id: 'ml-5', left: '82%', size: 36, duration: 3500, delay: 180 },
  { id: 'ml-6', left: '20%', size: 28, duration: 4000, delay: 600 },
  { id: 'ml-7', left: '58%', size: 30, duration: 3700, delay: 500 },
  { id: 'ml-8', left: '74%', size: 40, duration: 3900, delay: 750 },
];

const THEME_PALETTES = {
  'template-01': { bg: '#060C18', glow: '#FFB732', accent: '#F3E2BD' },
  'template-02': { bg: '#0c1f17', glow: '#e6c26a', accent: '#f6e9c8' },
  'template-03': { bg: '#0b1812', glow: '#f4c554', accent: '#f7de8a' },
  'template-04': { bg: '#160e0b', glow: '#e8b959', accent: '#fff2d8' },
  'template-05': { bg: '#1b0b12', glow: '#efb46b', accent: '#fce7f0' },
  'template-06': { bg: '#28151f', glow: '#f5b8c8', accent: '#fbf6ec' },
  'template-07': { bg: '#2b1f1a', glow: '#e8c49a', accent: '#f8efe4' },
  'template-08': { bg: '#1b0a0e', glow: '#ffd36b', accent: '#fff6e4' },
  'template-09': { bg: '#181615', glow: '#d8b872', accent: '#f9f6f2' },
  valentine: { bg: '#220b14', glow: '#f497ad', accent: '#ffe6ee' },
  birthday: { bg: '#1b1024', glow: '#f4c762', accent: '#fff4d8' },
  'date-planner': { bg: '#1f0e16', glow: '#f2b880', accent: '#fff0e2' },
};

function FloatingLantern({ left, size, duration, delay, glowColor }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay, duration]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [260, -480],
  });

  const translateX = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 14, -10],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.15, 0.85, 1],
    outputRange: [0, 0.95, 0.9, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.lanternWrap,
        {
          left,
          width: size,
          height: size * 1.35,
          opacity,
          transform: [{ translateY }, { translateX }],
        },
      ]}
    >
      <View style={[styles.lanternAura, { backgroundColor: glowColor }]} />
      <View style={[styles.lanternBody, { borderColor: glowColor }]}>
        <View style={[styles.lanternCore, { backgroundColor: glowColor }]} />
      </View>
    </Animated.View>
  );
}

export function MobileIntroOverlay({ themeKey = 'template-01', onComplete }) {
  const palette = THEME_PALETTES[themeKey] || THEME_PALETTES['template-01'];
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const [done, setDone] = useState(false);

  const dismiss = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 360,
      useNativeDriver: true,
    }).start(() => {
      setDone(true);
      if (typeof onComplete === 'function') {
        onComplete();
      }
    });
  };

  useEffect(() => {
    const timer = setTimeout(dismiss, 3400);
    return () => clearTimeout(timer);
  }, []);

  if (done) return null;

  return (
    <Animated.View style={[styles.overlay, { backgroundColor: palette.bg, opacity: fadeAnim }]}>
      <TouchableOpacity
        style={styles.skipBtn}
        onPress={dismiss}
        activeOpacity={0.8}
      >
        <Text style={[styles.skipText, { color: palette.accent }]}>Skip opening</Text>
      </TouchableOpacity>

      {LANTERNS.map((item) => (
        <FloatingLantern
          key={item.id}
          left={item.left}
          size={item.size}
          duration={item.duration}
          delay={item.delay}
          glowColor={palette.glow}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 40,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 50,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: 'rgba(10, 18, 34, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(214, 180, 119, 0.4)',
  },
  skipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  lanternWrap: {
    position: 'absolute',
    bottom: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lanternAura: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    opacity: 0.25,
    transform: [{ scale: 1.7 }],
  },
  lanternBody: {
    width: '72%',
    height: '82%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: 'rgba(255, 210, 125, 0.88)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  lanternCore: {
    width: '45%',
    height: 6,
    borderRadius: 999,
    opacity: 0.95,
  },
});
