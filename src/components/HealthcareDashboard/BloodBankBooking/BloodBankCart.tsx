import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Dimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Trash2, Droplet, X, Plus, Minus } from "lucide-react-native";
import BloodBankFooter from "./BloodBankFooter";
import {
  updateBloodBankCartInStore,
  AuthDelete,
  AuthFetch,
  AuthPut,
} from "../../Auth/Auth";
import { checkDeliveryAddressesExist } from "../DeliveryAddress/deliveryAddressApi";
import DeliveryAddressManager from "../DeliveryAddress/DeliveryAddressManager";

const THEME = {
  primary: "#DC2626",
  primaryDark: "#B91C1C",
  accent: "#EF4444",
  muted: "#6B7280",
  error: "#ef4444",
  border: "#E5E7EB",
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const isSmallDevice = SCREEN_WIDTH < 375;
const isTablet = SCREEN_WIDTH > 768;

type CartItemDetail = {
  item_id: number;
  bloodProductPricing_id: number;
  product_price: number;
  gst_percentage: number;
  gst_amount: number;
  total_price_with_gst: number;
  item_created_at: string;
  product_details: {
    product_name: string;
    blood_group: string;
    blood_type: string;
    base_price: number;
  };
  quantity: number;
};

type CartTotals = {
  subtotal: number;
  total_gst: number;
  total_amount: number;
  items_count: number;
};

type CartData = {
  cart_id: number;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  provider_name: string;
  status: string;
  created_at: string;
  updated_at: string;
  totals: CartTotals;
};

type CartResponse = {
  error: boolean;
  message: string;
  data: {
    cart: CartData;
    items: CartItemDetail[];
  };
};

type RootState = {
  patientId: string | null;
};

export default function BloodBankCart() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);

  const [cartData, setCartData] = useState<CartData | null>(null);
  const [cartItems, setCartItems] = useState<CartItemDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingItems, setUpdatingItems] = useState<{
    [key: number]: boolean;
  }>({});
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [proceedingToCheckout, setProceedingToCheckout] = useState(false);

  useEffect(() => {
    if (patientId) {
      fetchCartData();
    }
  }, [patientId]);

  const fetchCartData = async () => {
    if (!patientId) return;

    try {
      setLoading(true);
      console.log(patientId, "getbloodbankartresponse");

      const response = await AuthFetch(`/bloodbankbooking/cart/${patientId}`);
      console.log(response, "getbloodbankartresponse");

      if (
        response?.success === true &&
        response?.message === "Cart retrieved successfully"
      ) {
        const { cart, items, totalAmount, totalItems } = response.data;
        
        // Transform the API response to match the expected structure
        const transformedCart = {
          cart_id: cart.id,
          patient_id: cart.patientId,
          provider_type: cart.providerType,
          provider_id: cart.providerId,
          provider_name: cart.providerName,
          status: cart.status,
          created_at: cart.createdAt,
          updated_at: cart.updatedAt,
          totals: {
            subtotal: totalAmount,
            total_gst: 0, // GST info not available in current response
            total_amount: totalAmount,
            items_count: totalItems,
          }
        };

        // Transform items to match expected structure
        const transformedItems = items.map((item: any) => ({
          item_id: item.id,
          bloodProductPricing_id: item.bloodBankInventory_id,
          product_price: parseFloat(item.unit_price),
          gst_percentage: 0, // GST info not available in current response
          gst_amount: 0, // GST info not available in current response
          total_price_with_gst: parseFloat(item.unit_price) * item.units,
          item_created_at: item.created_at,
          product_details: {
            product_name: `${item.componentType} (${item.ml}ml)`,
            blood_group: item.blood_type,
            blood_type: item.componentType,
            base_price: parseFloat(item.unit_price),
          },
          quantity: item.units,
        }));

        setCartData(transformedCart);
        setCartItems(transformedItems);

        // Update Redux store with latest count
        updateBloodBankCartInStore(patientId, dispatch);
      } else {
        setCartData(null);
        setCartItems([]);
      }
    } catch (error) {
      console.error("Error fetching cart data:", error);
      setCartData(null);
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId: number) => {
    Alert.alert(
      "Remove Item",
      "Are you sure you want to remove this blood product from your cart?",
      [
        {
          text: "No",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              // Soft-delete cart items by ids. Body: { ids: [1,2,3] }
// router.post('/cart/deleteItems', verifyAccess, deleteCartItems);
              const response = await AuthDelete(
                `bloodbankbooking/cart/deleteItems`,{ ids: [itemId] },
              );
              console.log(response, "removebloodbankartresponse");
              if (!response.error) {
                await fetchCartData();
              } else {
                throw new Error(response?.message || "Failed to remove item");
              }
            } catch (error) {
              console.error("Error removing item:", error);
              Alert.alert("Error", "Failed to remove item from cart");
            }
          },
        },
      ],
    );
  };

  const updateQuantity = async (
    itemId: number,
    delta: number,
    currentQty: number,
  ) => {
    const newQuantity = currentQty + delta;
    if (newQuantity < 1) return;

    console.log("itemId", itemId, "newQuantity", newQuantity);

    try {
      setUpdatingItems(prev => ({ ...prev, [itemId]: true }));
      
      // Call API to update quantity - using similar pattern as medicines cart
      const response = await AuthPut(
        `bloodbankbooking/cart/updateitem/${itemId}`,
        {
          units: newQuantity, // Using 'units' as seen in the API response structure
        },
      );

      console.log(response, "updateBloodBankQuantityResponse");

      // Check if update was successful
      if (response && response.success) {
        // Refetch cart data to get updated totals from backend
        await fetchCartData();
      } else {
        Alert.alert(
          "Warning",
          "Quantity update may not have been saved correctly.",
          [{ text: "OK" }],
        );
      }
    } catch (err) {
      console.error("Error updating quantity:", err);
      Alert.alert("Error", "Failed to update quantity. Please try again.", [
        { text: "OK" },
      ]);
    } finally {
      setUpdatingItems(prev => ({ ...prev, [itemId]: false }));
    }
  };

  const clearCart = async () => {
    if (!patientId || !cartData?.cart_id || cartItems.length === 0) return;

    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all blood products from your cart?",
      [
        {
          text: "No",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              // Get all item IDs from the cart
              const itemIds = cartItems.map(item => item.item_id);
              
              // Use the same API endpoint as removeItem
              const response = await AuthDelete(
                `bloodbankbooking/cart/deleteItems`,
                { ids: itemIds }
              );
              console.log(response, "clearBloodBankCart");
              if (!response.error) {
                await fetchCartData();
              } else {
                throw new Error(response?.message || "Failed to clear cart");
              }
            } catch (error) {
              console.error("Error clearing cart:", error);
              Alert.alert("Error", "Failed to clear cart");
            }
          },
        },
      ],
    );
  };

  const proceedToCheckout = async () => {
    if (!patientId) return;

    try {
      setProceedingToCheckout(true);

      // Check if delivery addresses exist
      const hasAddresses = await checkDeliveryAddressesExist(patientId);

        if (!hasAddresses) {
        navigation.navigate("DeliveryAddressManager");
        return;
      }

      // Proceed with existing addresses
      navigation.navigate("BloodBankCheckout", {
        cartData: {
          cart: cartData,
          items: cartItems,
        },
      });
    } catch (error) {
      console.error("Error checking addresses:", error);
      Alert.alert("Error", "Failed to proceed to checkout");
    } finally {
      setProceedingToCheckout(false);
    }
  };

  const handleAddressModalClose = () => {
    setShowAddressModal(false);
    setProceedingToCheckout(false);
  };

  const handleAddressAdded = () => {
    setShowAddressModal(false);
    setProceedingToCheckout(false);

    // Navigate to checkout after address is added
    if (cartData && cartItems.length > 0) {
      navigation.navigate("BloodBankCheckout", {
        cartData: {
          cart: cartData,
          items: cartItems,
        },
      });
    }
  };

  const renderCartItem = ({ item }: { item: CartItemDetail }) => {
    const isUpdating = updatingItems[item.item_id];
    const quantity = item.quantity || 1;

    return (
      <View style={styles.cartItem}>
        <View style={styles.itemIcon}>
          <Droplet size={24} color={THEME.primary} fill={THEME.primary} />
        </View>

        <View style={styles.itemInfo}>
          <Text style={styles.bloodGroup}>
            Blood Group: {item.product_details.blood_group}
          </Text>
          <Text style={styles.bloodType}>
            Type: {item.product_details.blood_type}
          </Text>
          {cartData && (
            <Text style={styles.providerInfo}>
              {cartData.provider_name} • {cartData.provider_type}
            </Text>
          )}
          <View style={styles.quantityControlsContainer}>
            <View style={styles.quantityControl}>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => updateQuantity(item.item_id, -1, quantity)}
                disabled={quantity <= 1 || isUpdating}
              >
                <Minus
                  size={16}
                  color={
                    quantity <= 1 || isUpdating
                      ? THEME.muted
                      : THEME.primary
                  }
                />
              </TouchableOpacity>
              <Text style={styles.quantityText}>{quantity}</Text>
              <TouchableOpacity
                style={styles.quantityButton}
                onPress={() => updateQuantity(item.item_id, 1, quantity)}
                disabled={isUpdating}
              >
                <Plus
                  size={16}
                  color={isUpdating ? THEME.muted : THEME.primary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.itemActions}>
          <Text style={styles.itemPrice}>₹{item.product_price.toFixed(0)}</Text>
          <Text style={styles.gstInfo}>
            GST ({item.gst_percentage}%): ₹{item.gst_amount.toFixed(0)}
          </Text>
          <Text style={styles.itemTotal}>
            Total: ₹{item.total_price_with_gst.toFixed(0)}
          </Text>

          <TouchableOpacity
            style={[styles.removeButton, isUpdating && styles.disabledButton]}
            onPress={() => removeItem(item.item_id)}
            disabled={isUpdating}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color={THEME.error} />
            ) : (
              <Trash2 size={16} color={THEME.error} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderEmptyCart = () => (
    <View style={styles.emptyContainer}>
      <Droplet size={64} color={THEME.muted} />
      <Text style={styles.emptyTitle}>Your cart is empty</Text>
      <Text style={styles.emptySubtitle}>
        Add some blood products to get started
      </Text>
      <TouchableOpacity
        style={styles.continueShoppingButton}
        onPress={() => navigation.navigate("BloodBooking")}
      >
        <Text style={styles.continueShoppingText}>Continue Booking</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading your cart...</Text>
        </View>
        <BloodBankFooter activeTab="cart" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {!cartData || cartItems.length === 0 ? (
        renderEmptyCart()
      ) : (
        <>
          <FlatList
            data={cartItems}
            renderItem={renderCartItem}
            keyExtractor={(item) => item.item_id.toString()}
            style={styles.list}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
          />

          <View style={styles.checkoutContainer}>
            <View style={styles.totalContainer}>
              <View style={styles.totalInfo}>
                <Text style={styles.totalLabel}>Total Amount</Text>
              </View>
              <Text style={styles.totalAmount}>
                ₹{cartData.totals.total_amount.toFixed(0)}
              </Text>
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[
                  styles.clearCartButton,
                  loading && styles.disabledButton,
                ]}
                onPress={clearCart}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={THEME.error} />
                ) : (
                  <View style={styles.buttonContent}>
                    <Trash2 size={16} color={THEME.error} />
                    <Text style={styles.clearCartButtonText}>Clear Cart</Text>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.checkoutButton,
                  proceedingToCheckout && styles.disabledButton,
                ]}
                onPress={proceedToCheckout}
                disabled={proceedingToCheckout}
              >
                {proceedingToCheckout ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.checkoutButtonText}>Proceed to Book</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {/* Address Modal */}
      <Modal
        visible={showAddressModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleAddressModalClose}
      >
        <DeliveryAddressManager onClose={handleAddressModalClose} />
      </Modal>

      <BloodBankFooter activeTab="cart" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: THEME.muted,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: isTablet ? 48 : 32,
  },
  emptyTitle: {
    fontSize: isTablet ? 24 : 20,
    fontWeight: "600",
    color: "#1F2937",
    marginTop: 16,
    marginBottom: 8,
    textAlign: "center",
  },
  emptySubtitle: {
    fontSize: isTablet ? 16 : 14,
    color: THEME.muted,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: isTablet ? 24 : 20,
  },
  continueShoppingButton: {
    backgroundColor: THEME.primary,
    paddingHorizontal: isTablet ? 32 : 24,
    paddingVertical: isTablet ? 16 : 12,
    borderRadius: 8,
  },
  continueShoppingText: {
    color: "#FFFFFF",
    fontSize: isTablet ? 18 : 16,
    fontWeight: "600",
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: isTablet ? 24 : 16,
  },
  cartItem: {
    flexDirection: isSmallDevice ? "column" : "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: isTablet ? 20 : 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    minHeight: isSmallDevice ? 160 : 120,
  },
  itemIcon: {
    width: isTablet ? 48 : 40,
    height: isTablet ? 48 : 40,
    borderRadius: isTablet ? 24 : 20,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: isSmallDevice ? 0 : 12,
    marginBottom: isSmallDevice ? 12 : 0,
    flexShrink: 0,
    alignSelf: isSmallDevice ? "center" : "flex-start",
  },
  itemInfo: {
    flex: 1,
    paddingRight: isSmallDevice ? 0 : 8,
    marginBottom: isSmallDevice ? 12 : 0,
  },
  itemName: {
    fontSize: isTablet ? 18 : isSmallDevice ? 14 : 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
    lineHeight: isTablet ? 24 : 20,
    textAlign: isSmallDevice ? "center" : "left",
  },
  bloodGroup: {
    fontSize: isTablet ? 16 : 14,
    fontWeight: "500",
    color: THEME.primary,
    marginBottom: 2,
    textAlign: isSmallDevice ? "center" : "left",
  },
  bloodType: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "left",
  },
  providerInfo: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "left",
  },
  quantityInfo: {
    fontSize: isTablet ? 14 : 12,
    fontWeight: "500",
    color: "#1F2937",
    textAlign: isSmallDevice ? "center" : "left",
  },
  gstInfo: {
    fontSize: isTablet ? 12 : 10,
    color: THEME.muted,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "right",
  },
  itemActions: {
    alignItems: isSmallDevice ? "center" : "flex-end",
    minWidth: isSmallDevice ? "100%" : 100,
    flexShrink: 0,
  },
  itemPrice: {
    fontSize: isTablet ? 16 : 14,
    fontWeight: "600",
    color: THEME.primary,
    marginBottom: 2,
    textAlign: isSmallDevice ? "center" : "right",
  },
  itemTotal: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "right",
  },
  disabledButton: {
    opacity: 0.6,
  },
  removeButton: {
    padding: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  checkoutContainer: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: isTablet ? 24 : 16,
    paddingVertical: isTablet ? 24 : 20,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  totalContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: isTablet ? 20 : 16,
  },
  totalInfo: {
    flex: 1,
  },
  totalLabel: {
    fontSize: isTablet ? 18 : 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  totalAmount: {
    fontSize: isTablet ? 24 : 20,
    fontWeight: "700",
    color: THEME.primary,
  },
  buttonRow: {
    flexDirection: "row",
    gap: isTablet ? 16 : 12,
    alignItems: "center",
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  clearCartButton: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: THEME.error,
    paddingVertical: isTablet ? 18 : 16,
    paddingHorizontal: isTablet ? 20 : 16,
    borderRadius: 8,
    alignItems: "center",
    flex: 1,
  },
  clearCartButtonText: {
    color: THEME.error,
    fontSize: isTablet ? 18 : 16,
    fontWeight: "600",
  },
  checkoutButton: {
    backgroundColor: THEME.primary,
    paddingVertical: isTablet ? 18 : 16,
    paddingHorizontal: isTablet ? 20 : 16,
    borderRadius: 8,
    alignItems: "center",
    flex: 2,
  },
  checkoutButtonText: {
    color: "#FFFFFF",
    fontSize: isTablet ? 18 : 16,
    fontWeight: "600",
  },
  quantityControlsContainer: {
    marginTop: 8,
  },
  quantityLabel: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "left",
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
    padding: 4,
    alignSelf: isSmallDevice ? "center" : "flex-start",
  },
  quantityButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: "#fff",
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginHorizontal: 16,
    minWidth: 24,
    textAlign: "center",
  },
});
