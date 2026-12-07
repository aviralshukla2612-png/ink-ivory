import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Heart,
  ChevronLeft,
  LayoutGrid,
  Type,
  Music2,
  Share2,
  ArrowRight,
  Play,
  Maximize2,
  ChevronRight,
  ShoppingBag,
  Check,
} from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { Config } from '../../constants/config';
import { Button } from '../../components/common/Button';
import { TemplatesService } from '../../services/templates.service';
import { useFavoritesStore } from '../../store/favorites.store';
import { useCartStore } from '../../store/cart.store';
import { RoyalLoadingScreen } from '../../components/common/RoyalLoadingScreen';
import { getTemplateShowcaseImage } from '../../components/templates/TemplateCard';
import { getStageBackdropSource } from '../../constants/stageBackdrop';

const FEATURES = [
  { id: 'sections', label: 'Multiple\nSections', icon: LayoutGrid },
  { id: 'photos', label: 'Add Photos\n& Text', icon: Type },
  { id: 'music', label: 'Background\nMusic', icon: Music2 },
  { id: 'share', label: 'Easy\nShare', icon: Share2 },
];

export default function TemplateDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const insets = useSafeAreaInsets();
  const bottomInset = insets?.bottom || 0;

  const { isFavorite, toggleFavorite } = useFavoritesStore();
  const favorited = isFavorite(String(id));
  const cartItems = useCartStore((state) => state.items);
  const addToCart = useCartStore((state) => state.addToCart);

  const {
    data: template,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['template', id],
    queryFn: () => TemplatesService.getTemplateById(String(id)),
  });

  const inCart = cartItems.some((item) => item.template?.id === (template?.id || String(id)));

  const handleCustomize = () => {
    const targetId = template?.id || id;
    router.push(`/editor/${targetId}`);
  };

  const handleOpenDemo = () => {
    router.push(`/preview/${template?.id || id}?mode=demo`);
  };

  const handleAddToCart = () => {
    if (!template) return;
    if (inCart) {
      router.push('/cart');
      return;
    }
    addToCart(template);
  };

  if (isLoading) {
    return (
      <RoyalLoadingScreen
        title="ROYAL INVITATION"
        subtitle="CURATED STATIONERY"
        message="Loading celebration details, palette & soundtracks..."
      />
    );
  }

  if (isError || !template) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorTitle}>Template not found</Text>
          <Text style={styles.errorSubtext}>{error?.message || 'Unable to retrieve template'}</Text>
          <Button title="Go Back" onPress={() => router.back()} variant="outline" size="small" style={{ marginTop: 12 }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      {/* Top Header Navigation */}
      <View style={[styles.topNav, isTablet && styles.topNavTablet]}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ChevronLeft size={22} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.tabletHeaderCenter}>
          <Image
            source={require('../../assets/logo.png')}
            style={[styles.tabletHeaderLogo, !isTablet && styles.phoneHeaderLogo]}
            contentFit="contain"
          />
        </View>

        <View style={styles.topRightGroup}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open Cart"
            style={styles.navButton}
            onPress={() => router.push('/cart')}
            activeOpacity={0.7}
          >
            <ShoppingBag size={18} color={Colors.textPrimary} />
            {cartItems.length > 0 ? (
              <View style={styles.topCartBadge}>
                <Text style={styles.topCartBadgeText}>{cartItems.length > 9 ? '9+' : cartItems.length}</Text>
              </View>
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navButton}
            onPress={() => toggleFavorite(template.id)}
            activeOpacity={0.7}
          >
            <Heart
              size={20}
              color={favorited ? Colors.primary : Colors.textPrimary}
              fill={favorited ? Colors.primary : 'none'}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.scrollContentTablet]}
      >
        {isTablet ? (
          /* ========================================================
             TABLET 2-COLUMN RESPONSIVE LAYOUT (1080 - 7680 px Range)
             ======================================================== */
          <View style={styles.tabletRow}>
            {/* Left Column: Stage Backdrop + Arched Stationery Artwork Card */}
            <View style={styles.tabletLeftCol}>
              <View style={styles.tabletCardWrapper}>
                <View style={styles.tabletStageFrame}>
                  <Image
                    source={getStageBackdropSource(template)}
                    style={StyleSheet.absoluteFillObject}
                    contentFit="cover"
                  />
                  <View style={styles.stageScrim} />
                  <View style={styles.tabletArchOuter}>
                    <Image
                      source={getTemplateShowcaseImage(template)}
                      style={styles.artworkImage}
                      contentFit={template.contentFit || "cover"}
                      contentPosition={template.focalPoint || "top center"}
                      transition={300}
                    />
                    <View style={styles.artworkOverlay} />

                    {/* Corner Fullscreen Icon */}
                    <TouchableOpacity
                      style={styles.fullscreenIconBadge}
                      onPress={handleOpenDemo}
                      activeOpacity={0.8}
                    >
                      <Maximize2 size={14} color="#0F172A" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Left/Right Carousel Nav Arrows */}
                <TouchableOpacity
                  style={[styles.carouselArrowBtn, styles.carouselArrowLeft]}
                  activeOpacity={0.7}
                >
                  <ChevronLeft size={18} color="#2C1810" />
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.carouselArrowBtn, styles.carouselArrowRight]}
                  activeOpacity={0.7}
                >
                  <ChevronRight size={18} color="#2C1810" />
                </TouchableOpacity>
              </View>

              {/* Dot Indicators */}
              <View style={styles.carouselDots}>
                <View style={[styles.dot, styles.activeDot]} />
                <View style={styles.dot} />
                <View style={styles.dot} />
                <View style={styles.dot} />
              </View>
            </View>

            {/* Right Column: Title, Pricing, Tags, Description, Feature Tiles */}
            <View style={styles.tabletRightCol}>
              {/* Royal Bespoke Edition Badge */}
              <View style={styles.royalEditionBadge}>
                <Text style={styles.royalEditionText}>👑 ROYAL BESPOKE EDITION</Text>
              </View>

              {/* Title */}
              <Text style={styles.tabletTitle}>{template.title}</Text>

              {/* Price Row */}
              <View style={styles.priceRow}>
                <Text style={styles.tabletPrice}>{template.priceDisplay || `₹${template.price ?? 299}`}</Text>
                {(template.originalPriceINR || template.originalPrice || 0) > (template.price ?? 0) ? (
                  <Text style={styles.originalPrice}>₹{template.originalPriceINR || template.originalPrice}</Text>
                ) : null}
              </View>

              {/* Badges Row */}
              <View style={styles.badgesRow}>
                <View style={styles.occasionBadge}>
                  <Text style={styles.occasionBadgeText}>{template.occasionBadge || 'Wedding'}</Text>
                </View>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>{template.tierBadge || 'Premium'}</Text>
                </View>
              </View>

              {/* Description */}
              <Text style={styles.tabletDescription}>
                {template.description ||
                  'A breathtaking imperial navy invitation page designed with hand-drawn gold foil botanicals and bespoke typography.'}
              </Text>

              {/* Ornament Divider ─── ✧ ─── */}
              <View style={styles.ornamentDivider}>
                <View style={styles.ornamentLine} />
                <Text style={styles.ornamentSymbol}>✧</Text>
                <View style={styles.ornamentLine} />
              </View>

              {/* 4 Feature Icon Tiles in a Row */}
              <View style={styles.tabletFeaturesRow}>
                {FEATURES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <View key={item.id} style={styles.tabletFeatureBox}>
                      <View style={styles.tabletFeatureIconCircle}>
                        <Icon size={20} color={Colors.primary} strokeWidth={1.8} />
                      </View>
                      <Text style={styles.tabletFeatureLabel}>{item.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        ) : (
          /* ========================================================
             PHONE SINGLE-COLUMN LAYOUT
             ======================================================== */
          <View>
            {/* Stage Backdrop + Arched Large Artwork */}
            <View style={styles.artworkContainer}>
              <View style={styles.phoneStageFrame}>
                <Image
                  source={getStageBackdropSource(template)}
                  style={StyleSheet.absoluteFillObject}
                  contentFit="cover"
                />
                <View style={styles.stageScrim} />
                <View style={styles.archOuter}>
                  <Image
                    source={getTemplateShowcaseImage(template)}
                    style={styles.artworkImage}
                    contentFit={template.contentFit || "cover"}
                    contentPosition={template.focalPoint || "top center"}
                    transition={300}
                  />
                  <View style={styles.artworkOverlay} />

                  {/* Centered Floating [▶ Watch Live Demo] Pill Button */}
                  <TouchableOpacity
                    style={styles.floatingDemoPill}
                    onPress={handleOpenDemo}
                    activeOpacity={0.8}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <View style={styles.floatingDemoCircle}>
                      <Play size={10} color="#0F172A" fill="#0F172A" style={{ marginLeft: 1 }} />
                    </View>
                    <Text style={styles.floatingDemoText}>Watch Live Demo</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Details Block */}
            <View style={styles.infoBlock}>
              <Text style={styles.title}>{template.title}</Text>

              <View style={styles.priceRow}>
                <Text style={styles.price}>{template.priceDisplay || `₹${template.price ?? 299}`}</Text>
                {(template.originalPriceINR || template.originalPrice || 0) > (template.price ?? 0) ? (
                  <Text style={styles.originalPrice}>₹{template.originalPriceINR || template.originalPrice}</Text>
                ) : null}
              </View>

              <View style={styles.badgesRow}>
                <View style={styles.occasionBadge}>
                  <Text style={styles.occasionBadgeText}>{template.occasionBadge || 'Wedding'}</Text>
                </View>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>{template.tierBadge || 'Premium'}</Text>
                </View>
              </View>

              <Text style={styles.description}>
                {template.description ||
                  'A traditional celebration invitation with elegant animations, regal typography and soundtrack music.'}
              </Text>

              <View style={styles.featuresGrid}>
                {FEATURES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <View key={item.id} style={styles.featureBox}>
                      <View style={styles.featureIconCircle}>
                        <Icon size={18} color={Colors.primary} strokeWidth={1.8} />
                      </View>
                      <Text style={styles.featureLabel}>{item.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky CTA Bar: Clean Bag Shortcut + Demo + Primary Customize */}
      <View
        style={[
          styles.bottomBar,
          isTablet && styles.bottomBarTablet,
          { paddingBottom: isTablet ? Math.max(18, bottomInset + 12) : Math.max(14, bottomInset + 12) },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={inCart ? 'View in Cart' : 'Save to Cart'}
          style={[
            styles.cartIconBtn,
            isTablet && styles.demoButtonTablet,
            inCart && styles.cartDetailBtnActive,
          ]}
          onPress={handleAddToCart}
          activeOpacity={0.8}
        >
          {inCart ? (
            <Check size={18} color={Colors.champagneGold} />
          ) : (
            <ShoppingBag size={18} color={Colors.primary} />
          )}
          {isTablet ? (
            <Text
              style={[
                styles.demoButtonText,
                styles.demoButtonTextTablet,
                inCart && styles.cartDetailTextActive,
                { marginLeft: 8 },
              ]}
            >
              {inCart ? 'In Cart' : 'Add to Cart'}
            </Text>
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.demoButton, isTablet && styles.demoButtonTablet]}
          onPress={handleOpenDemo}
          activeOpacity={0.8}
        >
          <Play size={16} color={Colors.primary} fill={Colors.primary} style={{ marginRight: 6 }} />
          <Text style={[styles.demoButtonText, isTablet && styles.demoButtonTextTablet]}>Demo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.customizePillBtn, isTablet && styles.customizePillBtnTablet]}
          onPress={handleCustomize}
          activeOpacity={0.85}
        >
          <Text style={styles.customizePillText}>
            Customize{template?.price ? ` · ₹${template.price}` : ''}
          </Text>
          <ArrowRight size={17} color="#FFFFFF" style={{ marginLeft: 6 }} />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#F8F4EC',
  },
  topNavTablet: {
    paddingHorizontal: 28,
    paddingVertical: 14,
  },
  tabletHeaderCenter: {
    flex: 1,
    alignItems: 'center',
  },
  tabletHeaderLogo: {
    width: 170,
    height: 48,
  },
  phoneHeaderLogo: {
    width: 124,
    height: 38,
  },
  navButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topCartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Colors.deepBurgundy,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  topCartBadgeText: {
    color: Colors.champagneGold,
    fontSize: 9.5,
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 136,
  },
  scrollContentTablet: {
    paddingBottom: 140,
    paddingTop: 12,
  },

  /* Tablet 2-Column Layout */
  tabletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 1540,
    alignSelf: 'center',
    paddingHorizontal: 36,
    gap: 48,
    marginTop: 10,
  },
  tabletLeftCol: {
    width: '45%',
    maxWidth: 620,
    alignItems: 'center',
    position: 'relative',
  },
  tabletCardWrapper: {
    position: 'relative',
    width: '100%',
    alignItems: 'center',
  },
  tabletStageFrame: {
    width: '100%',
    borderRadius: 30,
    overflow: 'hidden',
    padding: 18,
    backgroundColor: '#161210',
    borderWidth: 1,
    borderColor: '#E8DCBA',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneStageFrame: {
    width: '100%',
    maxWidth: 388,
    borderRadius: 28,
    overflow: 'hidden',
    padding: 12,
    backgroundColor: '#161210',
    borderWidth: 1,
    borderColor: '#E8DCBA',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(18, 12, 10, 0.24)',
  },
  tabletArchOuter: {
    width: '100%',
    aspectRatio: 0.96,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#FAF5ED',
    borderWidth: 1.5,
    borderColor: '#E8DCBA',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
  },
  fullscreenIconBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselArrowBtn: {
    position: 'absolute',
    top: '46%',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    zIndex: 10,
  },
  carouselArrowLeft: {
    left: -14,
  },
  carouselArrowRight: {
    right: -14,
  },
  carouselDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D8CBB8',
  },
  activeDot: {
    backgroundColor: '#5C1D24',
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },

  /* Tablet Right Column */
  tabletRightCol: {
    flex: 1,
    paddingVertical: 8,
  },
  royalEditionBadge: {
    backgroundColor: '#4A151B',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  royalEditionText: {
    color: '#E8D5B5',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  tabletTitle: {
    fontFamily: 'serif',
    fontSize: 34,
    fontWeight: '700',
    color: '#2C1810',
    lineHeight: 42,
    letterSpacing: 0.3,
  },
  tabletPrice: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2C1810',
  },
  tabletDescription: {
    fontSize: 16,
    lineHeight: 25,
    color: '#5C4A3E',
    marginTop: 14,
  },
  ornamentDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 22,
  },
  ornamentLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E7DEC8',
  },
  ornamentSymbol: {
    color: '#C5A059',
    fontSize: 16,
  },
  tabletFeaturesRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 4,
  },
  tabletFeatureBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFE7DA',
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  tabletFeatureIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FAF5ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tabletFeatureLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#49341F',
    textAlign: 'center',
    lineHeight: 16,
  },

  /* Phone Single Column */
  artworkContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 6,
    width: '100%',
  },
  archOuter: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 0.78,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
    backgroundColor: Colors.cream,
    borderWidth: 1.5,
    borderColor: Colors.champagneGold,
    elevation: 4,
    shadowColor: Colors.deepBurgundy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  artworkOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  floatingDemoPill: {
    position: 'absolute',
    bottom: 16,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  floatingDemoCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.champagneGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  floatingDemoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  infoBlock: {
    paddingHorizontal: 22,
    paddingTop: 18,
  },
  title: {
    fontFamily: 'serif',
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 27,
    letterSpacing: 0.4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 8,
  },
  price: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  originalPrice: {
    fontSize: 14,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  occasionBadge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  occasionBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  tierBadge: {
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Colors.champagneGoldLight,
    borderWidth: 1,
    borderColor: Colors.champagneGold,
  },
  tierBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.deepBurgundy,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginTop: 12,
  },
  featuresGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
  },
  featureBox: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  featureIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 15,
  },

  /* Bottom Actions */
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  bottomBarTablet: {
    position: 'relative',
    maxWidth: 1540,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 36,
    paddingVertical: 18,
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    gap: 20,
  },
  demoButton: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.cream,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoButtonTablet: {
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#5C1D24',
    backgroundColor: '#FAF5ED',
  },
  demoButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  demoButtonTextTablet: {
    fontSize: 16,
    fontWeight: '700',
    color: '#5C1D24',
  },
  cartIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.champagneGold,
    backgroundColor: '#FAF5ED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartDetailBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: Colors.champagneGold,
    backgroundColor: '#FAF5ED',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartDetailBtnActive: {
    backgroundColor: Colors.deepBurgundy,
    borderColor: Colors.deepBurgundy,
  },
  cartDetailTextActive: {
    color: Colors.champagneGold,
  },
  customizePillBtn: {
    flex: 1.65,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customizePillBtnTablet: {
    height: 56,
    borderRadius: 28,
    backgroundColor: '#5C1D24',
  },
  customizePillText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  errorSubtext: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
  },
});
