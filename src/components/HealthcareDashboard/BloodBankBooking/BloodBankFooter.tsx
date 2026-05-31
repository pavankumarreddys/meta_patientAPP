import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector, useDispatch } from 'react-redux';
import { Home, Clock, ShoppingCart } from 'lucide-react-native';
import { updateBloodBankCartInStore } from '../../Auth/Auth';

const COLORS = {
  primary: '#DC2626',
  surface: '#FFFFFF',
  textTertiary: '#64748B',
  border: '#E2E8F0',
};

type RootState = {
  patientId: string | null;
  bloodBankCartItemCount: number;
};

type BloodBankFooterProps = {
  activeTab?: 'home' | 'cart' | 'history' | 'checkout';
};

export default function BloodBankFooter({ activeTab = 'home' }: BloodBankFooterProps) {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);
  const cartItemCount = useSelector((s: RootState) => s.bloodBankCartItemCount || 0);

  // Update cart data in Redux store when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (patientId) {
        updateBloodBankCartInStore(patientId, dispatch).catch((error: any) => {
          console.error('Failed to update blood bank cart:', error);
        });
      }
    }, [patientId, dispatch])
  );

  const handleNavigation = (tab: 'home' | 'cart' | 'history') => {
    if (tab === 'home') {
      navigation.navigate('Dashboard' as never);
    } else if (tab === 'cart') {
      navigation.navigate('BloodBankCart' as never);
    } else if (tab === 'history') {
      navigation.navigate('BloodBankHistory' as never);
    }
  };

  const getTabStyle = (tab: string) => [
    styles.tabItem,
    (activeTab === tab || (activeTab === 'checkout' && tab === 'cart')) && styles.activeTabItem,
  ];

  const getTabTextStyle = (tab: string) => [
    styles.tabText,
    (activeTab === tab || (activeTab === 'checkout' && tab === 'cart')) && styles.activeTabText,
  ];

  const getIconColor = (tab: string) => 
    (activeTab === tab || (activeTab === 'checkout' && tab === 'cart')) ? COLORS.primary : COLORS.textTertiary;

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 16) }]}>
      <View style={styles.tabContainer}>
        {/* Home Tab */}
        <TouchableOpacity
          style={getTabStyle('home')}
          onPress={() => handleNavigation('home')}
          activeOpacity={0.7}
        >
          <Home size={20} color={getIconColor('home')} />
          <Text style={getTabTextStyle('home')}>Home</Text>
        </TouchableOpacity>

        {/* Cart Tab */}
        <TouchableOpacity
          style={getTabStyle('cart')}
          onPress={() => handleNavigation('cart')}
          activeOpacity={0.7}
        >
          <View style={styles.cartIconContainer}>
            <ShoppingCart size={20} color={getIconColor('cart')} />
            {cartItemCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </Text>
              </View>
            )}
          </View>
          <Text style={getTabTextStyle('cart')}>Cart</Text>
        </TouchableOpacity>

        {/* History Tab */}
        <TouchableOpacity
          style={getTabStyle('history')}
          onPress={() => handleNavigation('history')}
          activeOpacity={0.7}
        >
          <Clock size={20} color={getIconColor('history')} />
          <Text style={getTabTextStyle('history')}>History</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    minWidth: 60,
  },
  activeTabItem: {
    backgroundColor: '#FEE2E2',
  },
  tabText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    marginTop: 4,
    fontWeight: '500',
  },
  activeTabText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  cartIconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
});
