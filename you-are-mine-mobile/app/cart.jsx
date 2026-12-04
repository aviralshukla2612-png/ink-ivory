import React, { useEffect } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Edit3,
  Play,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { Header } from '../components/common/Header';
import { getTemplateShowcaseImage } from '../components/templates/TemplateCard';
import { Colors } from '../constants/colors';
import { useCartStore } from '../store/cart.store';

export default function CartScreen() {
  const router = useRouter();
  const { items, isLoaded, loadCart, removeFromCart, clearCart } = useCartStore();

  useEffect(() => {
    if (!isLoaded) {
      loadCart();
    }
  }, [isLoaded, loadCart]);

  const totalRupees = items.reduce((sum, item) => {
    const price = item?.template?.price;
    return sum + (Number.isFinite(Number(price)) ? Number(price) : 299);
  }, 0);

  const primaryCheckoutTarget =
    items[0]?.draftId || items[0]?.template?.id || null;

  const handleCheckoutItem = (item) => {
    const targetId = item?.draftId || item?.template?.id;
    if (!targetId) return;
    router.push(`/checkout/${targetId}`);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Header title="Your Cart" showBack={true} showNotification={false} />

      {items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <ShoppingBag size={30} color={Colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Explore our signature digital invitation designs, save your favorites to cart, and publish with DLT OTP & Razorpay.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.exploreBtn}
              onPress={() => router.push('/(tabs)/explore')}
              activeOpacity={0.85}
            >
              <Text style={styles.exploreBtnText}>Explore Invitations</Text>
              <ArrowRight size={16} color={Colors.champagneGold} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={styles.topSummaryRow}>
              <Text style={styles.countText}>
                {items.length} {items.length === 1 ? 'Invitation' : 'Invitations'} in Cart
              </Text>
              <TouchableOpacity onPress={clearCart} activeOpacity={0.7}>
                <Text style={styles.clearText}>Clear All</Text>
              </TouchableOpacity>
            </View>

            {items.map((item) => {
              const tpl = item.template || {};
              const priceVal = Number.isFinite(Number(tpl.price)) ? Number(tpl.price) : 299;
              const origVal = Number(tpl.originalPriceINR || tpl.originalPrice || 0);
              const showStrike = origVal > priceVal;

              return (
                <View key={item.customizedId || tpl.id} style={styles.itemCard}>
                  <View style={styles.itemTopRow}>
                    <TouchableOpacity
                      onPress={() => router.push(`/template/${tpl.id}`)}
                      activeOpacity={0.85}
                      style={styles.thumbWrap}
                    >
                      <Image
                        source={getTemplateShowcaseImage(tpl)}
                        style={styles.thumbImg}
                        contentFit="cover"
                        contentPosition="top center"
                      />
                    </TouchableOpacity>

                    <View style={styles.itemInfoCol}>
                      <View style={styles.badgeRow}>
                        <View style={styles.occasionBadge}>
                          <Text style={styles.occasionText}>
                            {tpl.occasionBadge || tpl.occasion || 'Wedding'}
                          </Text>
                        </View>
                        <View style={styles.tierBadge}>
                          <Text style={styles.tierText}>
                            {tpl.tierBadge || tpl.tier || 'BESPOKE'}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.itemTitle} numberOfLines={2}>
                        {tpl.title || 'Bespoke Digital Invitation'}
                      </Text>

                      <View style={styles.itemPriceRow}>
                        <Text style={styles.itemPrice}>{tpl.priceDisplay || `₹${priceVal}`}</Text>
                        {showStrike ? (
                          <Text style={styles.itemStrike}>₹{origVal}</Text>
                        ) : null}
                      </View>
                    </View>

                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="Remove from cart"
                      style={styles.removeBtn}
                      onPress={() => removeFromCart(tpl.id)}
                      activeOpacity={0.7}
                    >
                      <Trash2 size={16} color="#B83232" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.itemActionsRow}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.secondaryActionBtn}
                      onPress={() => router.push(`/preview/${tpl.id}?mode=demo`)}
                      activeOpacity={0.8}
                    >
                      <Play size={13} color={Colors.primary} />
                      <Text style={styles.secondaryActionText}>Demo</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.secondaryActionBtn}
                      onPress={() => router.push(`/editor/${tpl.id}`)}
                      activeOpacity={0.8}
                    >
                      <Edit3 size={13} color={Colors.primary} />
                      <Text style={styles.secondaryActionText}>Customize</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      style={styles.buyNowBtn}
                      onPress={() => handleCheckoutItem(item)}
                      activeOpacity={0.85}
                    >
                      <Sparkles size={13} color={Colors.champagneGold} />
                      <Text style={styles.buyNowText}>Buy Now</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}

            <View style={styles.securityNote}>
              <ShieldCheck size={15} color="#2E6B3F" />
              <Text style={styles.securityNoteText}>
                Secured by TRAI DLT SMS verification and official Razorpay checkout.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom Summary Bar */}
          <View style={styles.bottomBar}>
            <View>
              <Text style={styles.totalLabel}>CART TOTAL</Text>
              <Text style={styles.totalAmount}>₹{totalRupees}</Text>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              style={styles.checkoutBtn}
              onPress={() => primaryCheckoutTarget && router.push(`/checkout/${primaryCheckoutTarget}`)}
              activeOpacity={0.85}
            >
              <Text style={styles.checkoutBtnText}>Proceed to Checkout</Text>
              <ArrowRight size={16} color={Colors.champagneGold} />
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: Colors.champagneGold,
  },
  emptyTitle: {
    fontFamily: 'serif',
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  exploreBtn: {
    backgroundColor: Colors.deepBurgundy,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  exploreBtnText: {
    color: Colors.champagneGold,
    fontWeight: '700',
    fontSize: 14,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  topSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  countText: {
    fontFamily: 'serif',
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B83232',
  },
  itemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  thumbWrap: {
    width: 74,
    height: 98,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.cream,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  itemInfoCol: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  occasionBadge: {
    backgroundColor: Colors.cream,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: Colors.border,
  },
  occasionText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: Colors.primary,
  },
  tierBadge: {
    backgroundColor: '#FAF3E4',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: Colors.champagneGold,
  },
  tierText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#8A5D18',
  },
  itemTitle: {
    fontFamily: 'serif',
    fontSize: 14.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  itemPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.primary,
  },
  itemStrike: {
    fontSize: 12,
    color: Colors.textSecondary,
    textDecorationLine: 'line-through',
  },
  removeBtn: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FDF2F2',
  },
  itemActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  secondaryActionBtn: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.cream,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  secondaryActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  buyNowBtn: {
    flex: 1.2,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.deepBurgundy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  buyNowText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.champagneGold,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
  },
  securityNoteText: {
    fontSize: 11,
    color: '#2E6B3F',
    fontWeight: '500',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  totalLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  totalAmount: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.primary,
  },
  checkoutBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.deepBurgundy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  checkoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.champagneGold,
  },
});
