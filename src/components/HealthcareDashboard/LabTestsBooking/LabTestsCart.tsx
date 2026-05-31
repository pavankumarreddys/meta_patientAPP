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
import { Trash2, TestTube, X, Zap, Activity } from "lucide-react-native";
import LabTestsFooter from "./LabTestsFooter";
import {
  updateLabTestsCartInStore,
  AuthDelete,
  AuthFetch,
} from "../../Auth/Auth";
import { checkDeliveryAddressesExist } from "../DeliveryAddress/deliveryAddressApi";
import DeliveryAddressManager from "../DeliveryAddress/DeliveryAddressManager";
import { formatCurrency, getGSTBreakdown } from "../../../utils/gstCalculations";

const THEME = {
  primary: "#9C27B0",
  primaryDark: "#7B1FA2",
  accent: "#673AB7",
  muted: "#6B7280",
  error: "#ef4444",
  border: "#E5E7EB",
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");
const isSmallDevice = SCREEN_WIDTH < 375;
const isTablet = SCREEN_WIDTH > 768;

type CartItemDetail = {
  item_id: number;
  labTestPricing_id: number;
  test_price: number;
  gst_percentage: number;
  gst_amount: number;
  total_price_with_gst: number;
  item_created_at: string;
  test_details: {
    test_name: string;
    department: string;
    base_price: number;
  };
  quantity?: number; // Optional for quantity control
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

export default function LabTestsCart() {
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
      console.log(patientId, "gettestbookingcartresponse");

      const response = await AuthFetch(`/labtestbooking/getcart/${patientId}`);
      console.log(response, "gettestbookingcartresponse");

      if (
        response?.error === false &&
        response?.message === "Cart retrieved successfully"
      ) {
        const { cart, items } = response.data;
        setCartData(cart);
        setCartItems(items.map((item: any) => ({ ...item, quantity: 1 }))); // Add default quantity

        // Update Redux store with latest count
        updateLabTestsCartInStore(patientId, dispatch);
      } else {
        setCartData(null);
        setCartItems([]);
      }
    } catch (error) {
      // console.error("Error fetching lab tests cart:", error);
      setCartData(null);
      setCartItems([]);
    } finally {
      setLoading(false);
    }
  };

  const removeItem = async (itemId: number) => {
    Alert.alert(
      "Remove Item",
      "Are you sure you want to remove this test from your cart?",
      [
        {
          text: "No",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              const response = await AuthDelete(
                `labtestbooking/deleteLabTestcart/${itemId}`,
              );
              // console.log(response, "removetestbookingcartresponse");
              if (!response.error) {
                await fetchCartData();
              } else {
                throw new Error(response?.message || "Failed to remove item");
              }
            } catch (error) {
              console.error("Error updating quantity:", error);
              Alert.alert("Error", "Failed to remove item from cart");
            }
          },
        },
      ],
    );
  };

  const clearCart = async () => {
    if (!patientId || !cartData?.cart_id) return;

    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all tests from your cart?",
      [
        {
          text: "No",
          style: "cancel",
        },
        {
          text: "Yes",
          onPress: async () => {
            try {
              const response = await AuthDelete(
                `labtestbooking/clear/LabTestCart/${cartData.cart_id}`,
              );
              console.log(response, "clearLabTestCart");
              if (!response.error) {
                await fetchCartData();
              } else {
                throw new Error(response?.message || "Failed to remove item");
              }
            } catch (error) {
              console.error("Error updating quantity:", error);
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
      navigation.navigate("LabTestsCheckout", {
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



  const renderCartItem = ({ item }: { item: CartItemDetail }) => {
    const isUpdating = updatingItems[item.item_id];
    const quantity = item.quantity || 1;

    // Determine icon based on department
    const getIconForDepartment = (department: string) => {
      const lowerCategory = department.toLowerCase();
      if (lowerCategory.includes("pathology")) {
        return "🧬";
      } else if (lowerCategory.includes("radiology")) {
        return "🩻";
      } else {
        return "🔬";
      }
    };

    return (
      <View style={styles.cartItem}>
        <View style={styles.itemIcon}>
          <Text style={styles.iconEmoji}>
            {getIconForDepartment(item.test_details.department)}
          </Text>
        </View>

        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>{item.test_details.test_name}</Text>
          <Text style={styles.itemCategory}>
            {item.test_details.department}
          </Text>
          {cartData && (
            <Text style={styles.providerInfo}>
              {cartData.provider_name} • {cartData.provider_type}
            </Text>
          )}
        </View>

        <View style={styles.itemActions}>
          <Text style={styles.itemPrice}>{formatCurrency(item.test_price)}</Text>
          <Text style={styles.gstInfo}>
            GST ({item.gst_percentage}%): {formatCurrency(item.gst_amount)}
          </Text>
          <Text style={styles.itemTotal}>
            Total: {formatCurrency(item.total_price_with_gst)}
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
      <TestTube size={64} color={THEME.muted} />
      <Text style={styles.emptyTitle}>Your cart is empty</Text>
      <Text style={styles.emptySubtitle}>
        Add some lab tests to get started
      </Text>
      <TouchableOpacity
        style={styles.continueShoppingButton}
        onPress={() => navigation.navigate("LabTestsBooking")}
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
        <LabTestsFooter activeTab="cart" />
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
                {formatCurrency(cartData.totals.total_amount)}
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

      <LabTestsFooter activeTab="cart" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  backButtonText: {
    fontSize: 20,
    color: THEME.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
    flex: 1,
  },
  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  clearButtonText: {
    fontSize: 14,
    color: THEME.error,
    fontWeight: "500",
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
    backgroundColor: "#F3E5F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: isSmallDevice ? 0 : 12,
    marginBottom: isSmallDevice ? 12 : 0,
    flexShrink: 0,
    alignSelf: isSmallDevice ? "center" : "flex-start",
  },
  iconEmoji: {
    fontSize: isTablet ? 24 : 20,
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
  itemCategory: {
    fontSize: isTablet ? 16 : 14,
    color: THEME.muted,
    marginBottom: 2,
    textAlign: isSmallDevice ? "center" : "left",
  },
  itemCode: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.primary,
    marginBottom: 4,
    textAlign: isSmallDevice ? "center" : "left",
  },
  providerInfo: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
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
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3E5F5",
    borderRadius: 6,
    padding: 2,
    marginBottom: 8,
    alignSelf: isSmallDevice ? "center" : "flex-end",
  },
  quantityButton: {
    padding: isTablet ? 8 : 6,
    borderRadius: 4,
    minWidth: isTablet ? 32 : 28,
    alignItems: "center",
  },
  disabledButton: {
    opacity: 0.6,
  },
  quantityText: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.primary,
    minWidth: 24,
    textAlign: "center",
    marginHorizontal: 4,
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
  itemsCount: {
    fontSize: isTablet ? 14 : 12,
    color: THEME.muted,
    marginTop: 2,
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
});
