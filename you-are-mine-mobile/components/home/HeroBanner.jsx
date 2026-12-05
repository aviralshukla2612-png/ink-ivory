import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { Colors } from '../../constants/colors';

export function HeroBanner({ onCtaPress }) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      {/* Background card with rich silk texture simulation */}
      <View style={styles.card}>
        {/* Left Column: Content */}
        <View style={styles.contentCol}>
          {/* Subtle decorative emblem badge */}
          <View style={styles.sparkleBadge}>
            <Sparkles size={12} color={Colors.champagneGold} />
            <Text style={styles.badgeText}>ROYAL BESPOKE EDITIONS</Text>
          </View>

          {/* Headline & Description */}
          <Text style={styles.heading}>Make Every Moment{'\n'}Unforgettable</Text>
          <Text style={styles.subheading}>
            Bespoke digital invitations for life's most cherished weddings & celebrations.
          </Text>

          {/* CTA Button */}
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={onCtaPress || (() => router.push('/(tabs)/explore'))}
            activeOpacity={0.85}
          >
            <Text style={styles.ctaText}>Create Invitation</Text>
            <ArrowRight size={14} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Right Column: Official Website Cream Logo Badge */}
        <View style={styles.emblemWrapper}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.emblemImage}
            resizeMode="contain"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 6,
  },
  card: {
    backgroundColor: Colors.deepBurgundy,
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(216, 183, 123, 0.4)',
    elevation: 4,
    shadowColor: Colors.deepBurgundy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  contentCol: {
    flex: 1,
    paddingRight: 10,
    zIndex: 2,
  },
  emblemWrapper: {
    width: 114,
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F8F4EC',
    borderWidth: 1,
    borderColor: 'rgba(216, 183, 123, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    opacity: 0.98,
  },
  emblemImage: {
    width: 96,
    height: 36,
  },
  sparkleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(216, 183, 123, 0.15)',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 10,
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: Colors.champagneGold,
    letterSpacing: 1,
  },
  heading: {
    fontFamily: 'serif',
    fontSize: 19,
    fontWeight: '700',
    color: Colors.textLight,
    lineHeight: 25,
    letterSpacing: 0.3,
  },
  subheading: {
    fontSize: 11.5,
    color: '#E8D4C4',
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 14,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.champagneGold,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.3,
  },
});

export default HeroBanner;
