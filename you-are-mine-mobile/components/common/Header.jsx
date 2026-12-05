import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Bell, ShoppingBag } from 'lucide-react-native';
import { Colors } from '../../constants/colors';
import { BrandEmblem } from './BrandEmblem';
import { useCartStore } from '../../store/cart.store';

export function Header({
  title,
  showBack = false,
  showNotification = true,
  showCart = true,
  showLogoWithTitle = false,
  rightAction = null,
  onBackPress = null,
}) {
  const router = useRouter();
  const cartCount = useCartStore((state) => state.items.length);

  return (
    <View style={styles.container}>
      {/* Left Slot: Back Button or Empty */}
      <View style={styles.sideSlot}>
        {showBack ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={onBackPress || (() => router.back())}
            activeOpacity={0.7}
          >
            <ChevronLeft size={22} color={Colors.textPrimary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Center Slot: Brand Logo & Title */}
      <View style={styles.centerSlot}>
        {title ? (
          <View style={styles.titleRow}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.headerInlineLogo}
              resizeMode="contain"
            />
            <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
          </View>
        ) : (
          <View style={styles.brandRow}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.brandLogoImage}
              resizeMode="contain"
            />
          </View>
        )}
      </View>

      {/* Right Slot: Cart Badge, Notification Bell or Custom Action */}
      <View style={[styles.sideSlot, styles.rightSlot]}>
        {rightAction ? (
          rightAction
        ) : (
          <View style={styles.rightActionsRow}>
            {showCart ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Open Cart"
                style={styles.notificationButton}
                activeOpacity={0.7}
                onPress={() => router.push('/cart')}
              >
                <ShoppingBag size={18} color={Colors.textPrimary} />
                {cartCount > 0 ? (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            ) : null}
            {showNotification ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Open Profile"
                style={styles.notificationButton}
                activeOpacity={0.7}
                onPress={() => router.push('/(tabs)/profile')}
              >
                <Bell size={19} color={Colors.textPrimary} />
                <View style={styles.notificationDot} />
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  sideSlot: {
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  rightSlot: {
    alignItems: 'flex-end',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cartBadge: {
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
  cartBadgeText: {
    color: Colors.champagneGold,
    fontSize: 9.5,
    fontWeight: '800',
  },
  centerSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoImage: {
    width: 156,
    height: 48,
  },
  headerInlineLogo: {
    width: 72,
    height: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  headerEmblemWrap: {
    marginRight: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontFamily: 'serif',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notificationButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notificationDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
});

export default Header;
