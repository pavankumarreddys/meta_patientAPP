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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { useSelector, useDispatch } from "react-redux";
import { Trash2, Plus, Minus } from "lucide-react-native";
import MedicinesFooter from "./MedicinesFooter";
import {
  updateCartInStore,
  AuthDelete,
  AuthPut,
  AuthPost,
} from "../../Auth/Auth";
import {
  checkDeliveryAddressesExist,
  getDeliveryAddresses,
} from "../DeliveryAddress/deliveryAddressApi";
import DeliveryAddressManager from "../DeliveryAddress/DeliveryAddressManager";
import {
  calculateGSTAmounts,
  formatCurrency,
  type GSTAmounts,
} from "../../../utils/gstCalculations";

const THEME = {
  primary: "#19b699",
  primaryDark: "#128b76",
  accent: "#0d6e5a",
  muted: "#6B7280",
  error: "#ef4444",
  border: "#E5E7EB",
};

type CartItemDetail = {
  id: number;
  cart_id: number;
  medicine_inventory_id: number;
  quantity: number;
  unit_price: string;
  created_at: string;
  medicine_name: string;
  medicine_category: string;
  current_price: number;
  available_quantity: number;
  gst: string;
  item_total: string;
};

type Cart = {
  id: number;
  patient_id: number;
  provider_type: string;
  provider_id: number;
  status: string;
  created_at: string;
  updated_at: string;
  item_count: number;
  total_amount: string;
  providerName: string;
  items: CartItemDetail[];
};

type ApiResponse = {
  message: string;
  carts: Cart[];
};

type RootState = {
  patientId: string | null;
  cartData: Cart[];
  cartItemCount: number;
};

export default function MedicinesCart() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const patientId = useSelector((s: RootState) => s.patientId);
  const carts = useSelector((s: RootState) => s.cartData);
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [operationLoading, setOperationLoading] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressCheckLoading, setAddressCheckLoading] = useState(false);
  const [showBookingTypeModal, setShowBookingTypeModal] = useState(false);
  const [selectedBookingType, setSelectedBookingType] = useState<
    "PICKUP" | "DELIVERY"
  >("DELIVERY");
  console.log("cartsbbom", carts);
  // Fetch cart data on component mount
  useEffect(() => {
    fetchCartData();
  }, [patientId]);

  const fetchCartData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (patientId) {
        await updateCartInStore(patientId, dispatch);
      } else {
        setError("Patient ID not found");
      }
    } catch (err) {
      console.error("Error fetching cart:", err);
      setError("Failed to load cart. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (
    cartId: number,
    itemId: number,
    delta: number,
    currentQty: number,
  ) => {
    const newQuantity = currentQty + delta;
    if (newQuantity < 1) return;

    console.log("cartId", cartId, "itemId", itemId, "newQuantity", newQuantity);

    try {
      setOperationLoading(true);
      // Call API to update quantity
      const response = await AuthPut(
        `medicinesbooking/cart/updateitem/${itemId}`,
        {
          cart_id: cartId,
          quantity: newQuantity,
        },
      );

      console.log(response, "updateQuantityResponse");

      // Check if update was successful
      if (
        response &&
        response.message === "Cart item quantity updated successfully"
      ) {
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
      setOperationLoading(false);
    }
  };

  const removeItem = async (cartId: number, itemId: number) => {
    Alert.alert("Remove Item", "Are you sure you want to remove this item?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          try {
            setOperationLoading(true);
            // Call API to remove item
            const response = await AuthDelete(
              `medicinesbooking/cart/removeitem/${itemId}`,
              { cart_id: cartId },
            );
            console.log(response, "removeItemResponse");

            // Check if removal was successful
            if (response) {
              // Refetch cart data to get updated totals from backend
              await fetchCartData();
            } else {
              Alert.alert(
                "Warning",
                "Item removal may not have been saved correctly.",
                [{ text: "OK" }],
              );
            }
          } catch (err) {
            console.error("Error removing item:", err);
            Alert.alert("Error", "Failed to remove item. Please try again.");
          } finally {
            setOperationLoading(false);
          }
        },
      },
    ]);
  };

  const clearCart = () => {
    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all items from all carts?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              setOperationLoading(true);
              console.log("cartsdata", carts);
              // Clear all carts for the patient
              const clearPromises = carts.map((cart) =>
                AuthDelete(`medicinesbooking/cart/clearcart/${cart.id}`),
              );

              const responses = await Promise.all(clearPromises);
              console.log(responses, "clearAllCartsResponse");

              // Refetch cart data to get updated state from backend
              await fetchCartData();
              // Alert.alert("Success", "All carts cleared successfully");
            } catch (err) {
              console.error("Error clearing cart:", err);
              Alert.alert("Error", "Failed to clear cart. Please try again.");
            } finally {
              setOperationLoading(false);
            }
          },
        },
      ],
    );
  };

  const getTotalAmount = () => {
    return carts.reduce((sum, cart) => {
      const cartTotal = parseFloat(cart.total_amount) || 0;
      return sum + cartTotal;
    }, 0);
  };

  const getCartTotals = () => {
    let baseTotal = 0;
    let gstTotal = 0;
    let grandTotal = 0;

    carts.forEach((cart) => {
      cart.items.forEach((item) => {
        const unitPrice = parseFloat(item.unit_price) || 0;
        const quantity = item.quantity || 0;
        const gstPercentage = parseFloat(item.gst) || 0;

        const itemBaseTotal = unitPrice * quantity;
        const gstAmounts = calculateGSTAmounts(itemBaseTotal, gstPercentage);

        baseTotal += gstAmounts.baseAmount;
        gstTotal += gstAmounts.gstAmount;
        grandTotal += gstAmounts.totalAmount;
      });
    });

    return {
      baseTotal: Math.round(baseTotal * 100) / 100,
      gstTotal: Math.round(gstTotal * 100) / 100,
      grandTotal: Math.round(grandTotal * 100) / 100,
    };
  };

  const getTotalItems = () => {
    return carts.reduce((sum, cart) => {
      const itemCount = cart.item_count || 0;
      return sum + itemCount;
    }, 0);
  };

  const handleCheckout = async () => {
    if (carts.length === 0) {
      console.warn("Cart is empty, cannot proceed with checkout");
      return;
    }

    // Show booking type selection modal first
    setShowBookingTypeModal(true);
  };

  const proceedWithCheckout = async (bookingType: "PICKUP" | "DELIVERY") => {
    setSelectedBookingType(bookingType);
    setShowBookingTypeModal(false);

    if (bookingType === "PICKUP") {
      // For pickup, proceed directly without address validation
      await createMedicinesBooking(bookingType);
      return;
    }

    // For delivery, check addresses
    try {
      setAddressCheckLoading(true);

      // Check if delivery addresses exist
      const getDeliveryAddressesResp = await getDeliveryAddresses(
        patientId || "",
      );

      if (!getDeliveryAddressesResp || getDeliveryAddressesResp.length === 0) {
        navigation.navigate("DeliveryAddressManager");
        return;
      }

      const filterActiveAddress = getDeliveryAddressesResp.filter(
        (eachaddress: any) => eachaddress.is_active,
      );

      if (filterActiveAddress.length === 0) {
        // No active address found, show address management modal
        setShowAddressModal(true);
        return;
      }

      // Addresses exist, proceed with delivery checkout
      await createMedicinesBooking(bookingType, filterActiveAddress[0]);
    } catch (error) {
      console.error("Error checking delivery addresses:", error);
    } finally {
      setAddressCheckLoading(false);
    }
  };

  const createMedicinesBooking = async (
    bookingType: "PICKUP" | "DELIVERY",
    activeAddress?: any,
  ) => {
    try {
      setOperationLoading(true);

      // Create medicines booking payload
      const payload: any = {
        patient_id: patientId,
        booking_type: bookingType,
      };

      // Add address details only for delivery
      if (bookingType === "DELIVERY" && activeAddress) {
        payload.delivery_address = activeAddress.address || "";
        payload.latitude = activeAddress.latitude;
        payload.longitude = activeAddress.longitude;
        payload.door_number = activeAddress.door_number || "";
        payload.landmark = activeAddress.landmark || "";
      }

      console.log(payload, "createMedicinesBookingPayload");

      const response = await AuthPost(
        "medicinesbooking/createMedicinesBooking",
        payload,
      );

      console.log(response, "createMedicinesBooking");

      if (response && response.message) {
        if (patientId) {
          await updateCartInStore(patientId, dispatch);
        }

        // Navigate directly to confirmation screen on success
        const totals = getCartTotals();
        navigation.navigate(
          "MedicinesBookingConfirmed" as never,
          {
            totalAmount: totals.grandTotal,
            itemsCount: getTotalItems(),
            bookingDetails: response,
            bookingType: bookingType,
            gstBreakdown: {
              baseTotal: totals.baseTotal,
              gstTotal: totals.gstTotal,
              grandTotal: totals.grandTotal,
            },
          } as never,
        );
      } else {
        console.error("Invalid response from server:", response);
      }
    } catch (bookingError) {
      console.error("Error creating medicines booking:", bookingError);
    } finally {
      setOperationLoading(false);
    }
  };

  const handleAddressAdded = async () => {
    setShowAddressModal(false);

    // Get the updated addresses and proceed with delivery checkout
    try {
      const getDeliveryAddressesResp = await getDeliveryAddresses(
        patientId || "",
      );
      const filterActiveAddress = getDeliveryAddressesResp.filter(
        (eachaddress: any) => eachaddress.is_active,
      );

      if (filterActiveAddress.length > 0) {
        await createMedicinesBooking("DELIVERY", filterActiveAddress[0]);
      }
    } catch (error) {
      console.error("Error after address added:", error);
    }
  };

  const renderCartItem = (cart: Cart, item: CartItemDetail) => {
    const unitPrice = parseFloat(item.unit_price) || 0;
    const gstPercentage = parseFloat(item.gst) || 0;
    const quantity = item.quantity || 0;

    // Calculate GST for single unit
    const unitGstAmounts = calculateGSTAmounts(unitPrice, gstPercentage);
    // Calculate total for this item (quantity * unit price with GST)
    const itemTotalGstAmounts = calculateGSTAmounts(
      unitPrice * quantity,
      gstPercentage,
    );

    return (
      <View key={item.id} style={styles.cartCard}>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName}>
            {item.medicine_name}{" "}
            <Text style={styles.itemCategory}>({item.medicine_category})</Text>
          </Text>
          <View style={styles.priceBreakdown}>
            <View style={styles.priceDetailRow}>
              <Text style={styles.priceLabel}>Base Price:</Text>
              <Text style={styles.priceValue}>{formatCurrency(unitPrice)}</Text>
            </View>
            <View style={styles.priceDetailRow}>
              <Text style={styles.priceLabel}>GST ({gstPercentage}%):</Text>
              <Text style={styles.priceValue}>{formatCurrency(unitGstAmounts.gstAmount)}</Text>
            </View>
            
          </View>
        </View>

        <View style={styles.itemActions}>
          <TouchableOpacity
            style={[
              styles.deleteButton,
              operationLoading && styles.disabledButton,
            ]}
            onPress={() => removeItem(cart.id, item.id)}
            disabled={operationLoading}
          >
            <Trash2
              size={20}
              color={operationLoading ? THEME.muted : THEME.error}
            />
          </TouchableOpacity>

          <View style={styles.itemTotalContainer}>
            <Text style={styles.itemTotalLabel}>Item Total:</Text>
            <Text style={styles.itemTotal}>
              {formatCurrency(itemTotalGstAmounts.totalAmount)}
            </Text>
          </View>

          <View style={styles.quantityControl}>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() =>
                updateQuantity(cart.id, item.id, -1, item.quantity)
              }
              disabled={item.quantity <= 1 || operationLoading}
            >
              <Minus
                size={16}
                color={
                  item.quantity <= 1 || operationLoading
                    ? THEME.muted
                    : THEME.primary
                }
              />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{item.quantity}</Text>
            <TouchableOpacity
              style={styles.quantityButton}
              onPress={() => updateQuantity(cart.id, item.id, 1, item.quantity)}
              disabled={
                item.quantity >= item.available_quantity || operationLoading
              }
            >
              <Plus
                size={16}
                color={
                  item.quantity >= item.available_quantity || operationLoading
                    ? THEME.muted
                    : THEME.primary
                }
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  const renderCartSection = ({
    item: cart,
    index,
  }: {
    item: Cart;
    index: number;
  }) => (
    <View
      style={[
        styles.cartSection,
        index === carts.length - 1 && styles.lastCartSection,
      ]}
    >
      <Text style={styles.providerName}>
        {cart.providerName} ({cart.provider_type.toLowerCase()})
      </Text>
      {cart.items.map((item) => renderCartItem(cart, item))}
    </View>
  );
  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Loading cart...</Text>
        </View>
      ) : error ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Error</Text>
          <Text style={styles.emptyText}>{error}</Text>
          <TouchableOpacity style={styles.shopButton} onPress={fetchCartData}>
            <Text style={styles.shopButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : carts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>
            Add medicines to your cart to continue
          </Text>
          <TouchableOpacity
            style={styles.shopButton}
            onPress={() => navigation.navigate("MedicinesBooking" as never)}
          >
            <Text style={styles.shopButtonText}>Browse Medicines</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={carts}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderCartSection}
            contentContainerStyle={[
              styles.listContainer,
              { paddingBottom: 240 + insets.bottom },
            ]}
            showsVerticalScrollIndicator={true}
          />

          <View
            style={[styles.checkoutContainer, { bottom: 80 + insets.bottom }]}
          >
            <View style={styles.totalBreakdown}>
              <View style={styles.totalRow}>
                <Text style={styles.subtotalLabel}>
                  Subtotal (without GST):
                </Text>
                <Text style={styles.subtotalAmount}>
                  {formatCurrency(getCartTotals().baseTotal)}
                </Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.gstLabel}>Total GST:</Text>
                <Text style={styles.gstAmount}>
                  {formatCurrency(getCartTotals().gstTotal)}
                </Text>
              </View>
              <View style={[styles.totalRow, styles.grandTotalRow]}>
                <Text style={styles.totalLabel}>Grand Total:</Text>
                <Text style={styles.totalAmount}>
                  {formatCurrency(getCartTotals().grandTotal)}
                </Text>
              </View>
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[
                  styles.clearCartButton,
                  operationLoading && styles.disabledButton,
                ]}
                onPress={() => clearCart()}
                disabled={operationLoading}
              >
                <Text
                  style={[
                    styles.clearCartButtonText,
                    operationLoading && { color: THEME.muted },
                  ]}
                >
                  {operationLoading ? "Processing..." : "Clear Cart"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.checkoutButton,
                  (operationLoading || addressCheckLoading) &&
                    styles.disabledButton,
                ]}
                onPress={handleCheckout}
                disabled={operationLoading || addressCheckLoading}
              >
                {addressCheckLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text
                    style={[
                      styles.checkoutButtonText,
                      (operationLoading || addressCheckLoading) && {
                        color: THEME.muted,
                      },
                    ]}
                  >
                    {operationLoading ? "Processing..." : "Checkout"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {operationLoading && (
        <View style={styles.operationLoadingOverlay}>
          <ActivityIndicator size="small" color={THEME.primary} />
        </View>
      )}

      {/* Booking Type Selection Modal */}
      <Modal
        visible={showBookingTypeModal}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.bookingTypeModal}>
            <Text style={styles.modalTitle}>Select Booking Type</Text>
            <Text style={styles.modalDescription}>
              Choose how you want to receive your medicines
            </Text>

            <TouchableOpacity
              style={styles.bookingTypeOption}
              onPress={() => proceedWithCheckout("DELIVERY")}
            >
              <View style={styles.optionContent}>
                <Text style={styles.optionEmoji}>🚚</Text>
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Home Delivery</Text>
                  <Text style={styles.optionSubtitle}>
                    Get medicines delivered to your address
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.bookingTypeOption}
              onPress={() => proceedWithCheckout("PICKUP")}
            >
              <View style={styles.optionContent}>
                <Text style={styles.optionEmoji}>🏪</Text>
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>Store Pickup</Text>
                  <Text style={styles.optionSubtitle}>
                    Collect medicines from the pharmacy
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowBookingTypeModal(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Address Management Modal */}
      <Modal
        visible={showAddressModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <DeliveryAddressManager
          onClose={() => setShowAddressModal(false)}
          onAddressSelect={handleAddressAdded}
          showAddNewButton={true}
        />
      </Modal>

      <MedicinesFooter activeTab="cart" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  back: {
    color: THEME.primaryDark,
    fontWeight: "600",
    fontSize: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  listContainer: {
    padding: 16,
  },
  cartCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  itemInfo: {
    marginBottom: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
  },
  itemPharmacy: {
    fontSize: 13,
    color: THEME.muted,
    marginTop: 4,
  },
  itemPrice: {
    fontSize: 13,
    color: THEME.primary,
    marginTop: 2,
    fontWeight: "600",
  },
  itemCategory: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 2,
    fontStyle: "italic",
  },
  itemActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  quantityControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 8,
    padding: 4,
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
  itemTotal: {
    fontSize: 14,
    fontWeight: "700",
    color: THEME.primaryDark,
  },
  deleteButton: {
    padding: 8,
  },
  disabledButton: {
    opacity: 0.5,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: "center",
    marginBottom: 24,
  },
  shopButton: {
    backgroundColor: THEME.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  shopButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  checkoutContainer: {
    position: "absolute",
    bottom: 60,
    left: 16,
    right: 16,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: THEME.muted,
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "700",
    color: THEME.primary,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  clearCartButton: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: THEME.error,
  },
  clearCartButtonText: {
    color: THEME.error,
    fontWeight: "700",
    fontSize: 16,
  },
  checkoutButton: {
    flex: 1,
    backgroundColor: THEME.primary,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  checkoutButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
  cartSection: {
    marginBottom: 16,
  },
  lastCartSection: {
    marginBottom: 100,
  },
  providerName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.primaryDark,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  loadingText: {
    marginTop: 16,
    color: THEME.primary,
    fontSize: 16,
  },
  deliverySection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  operationLoadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: THEME.primary,
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  bookingTypeModal: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 24,
    width: "100%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    textAlign: "center",
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: "center",
    marginBottom: 24,
  },
  bookingTypeOption: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  optionEmoji: {
    fontSize: 32,
    marginRight: 16,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  optionSubtitle: {
    fontSize: 13,
    color: THEME.muted,
  },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  cancelButtonText: {
    color: THEME.muted,
    fontWeight: "600",
    fontSize: 16,
  },
  // GST-related styles
  priceBreakdown: {
    marginTop: 4,
  },
  priceDetailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  priceLabel: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: "400",
  },
  priceValue: {
    fontSize: 12,
    color: THEME.primary,
    fontWeight: "500",
  },
  gstPrice: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 2,
  },
  totalUnitPrice: {
    fontSize: 12,
    color: THEME.primary,
    fontWeight: "600",
    marginTop: 2,
  },
  itemTotalContainer: {
    alignItems: "flex-end",
    marginRight: 8,
  },
  itemTotalLabel: {
    fontSize: 10,
    color: THEME.muted,
    marginBottom: 2,
  },
  totalBreakdown: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    marginBottom: 12,
  },
  subtotalLabel: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: "500",
  },
  subtotalAmount: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: "600",
  },
  gstLabel: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: "500",
  },
  gstAmount: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: "600",
  },
  grandTotalRow: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: THEME.primary,
    backgroundColor: "#F0F9FF",
    borderRadius: 6,
    padding: 2,
  },
});
