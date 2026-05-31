import React, {
  useState,
  useMemo,
  useRef,
  useEffect,
  useCallback,
} from "react";
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Animated,
  Easing,
  ActivityIndicator,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { Plus, Minus, X } from "lucide-react-native";
import MedicinesFooter from "./MedicinesFooter";
import { AuthFetch, AuthPost, updateCartInStore } from "../../Auth/Auth";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../Store";
import { 
  calculateGSTAmounts, 
  formatCurrency,
  getGSTBreakdown,
  type GSTAmounts 
} from "../../../utils/gstCalculations";

// Theme colors
const THEME = {
  primary: "#19b699",
  primaryDark: "#128b76",
  accent: "#0d6e5a",
  muted: "#6B7280",
  error: "#ef4444",
};

type MedicineItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  expiryDate: string;
  gst: string;
  location: string | null;
  pharmacyID: number | null;
  hospitalID: number | null;
  providerName: string;
  providerType: "HOSPITAL" | "PHARMACY";
};

type ApiResponse = {
  message: string;
  medicines: MedicineItem[];
  count: number;
};

export default function MedicinesBookingScreen() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartQuantities, setCartQuantities] = useState<{ [key: number]: number }>({});
  const [loadingItems, setLoadingItems] = useState<{ [key: number]: boolean }>({});
  const patientId = useSelector((s: RootState) => s.patientId);
  const debounceTimer = useRef<number | null>(null);
  const addToCartTimers = useRef<{ [key: number]: number }>({});

  // Debounce the search input
  const handleSearchChange = useCallback((text: string) => {
    setQuery(text);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(text.trim().toLowerCase());
    }, 400); // 400ms delay — good balance between responsiveness & API calls
  }, []);

  // Clear search input
  const clearSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setMedicines([]);
    setError(null);
    setLoading(false);
    
    // Clear any pending debounce timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, []);

  // Clear all states when screen comes into focus and fetch medicines based on query
  useFocusEffect(
    useCallback(() => {
      // Clear all states when screen is focused (e.g., coming back from cart)
      const clearAllStates = () => {
        setQuery("");
        setDebouncedQuery("");
        setMedicines([]);
        setLoading(false);
        setError(null);
        setCartQuantities({});
        setLoadingItems({});
        
        // Clear any pending debounce timer
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
          debounceTimer.current = null;
        }
      };

      // Clear states immediately on focus
      clearAllStates();

      return () => {
        // Clean up on unfocus
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
          debounceTimer.current = null;
        }
        
        // Clean up addToCart timers
        Object.values(addToCartTimers.current).forEach(timer => {
          clearTimeout(timer);
        });
        addToCartTimers.current = {};
      };
    }, [])
  );

  // Separate effect to handle search when debouncedQuery changes
  useEffect(() => {
    if (!debouncedQuery) {
      setMedicines([]);
      setError(null);
      setLoading(false);
      return;
    }

    const fetchMedicines = async () => {
      setLoading(true);
      setError(null);

      try {
        const endpoint = `/medicinesbooking/search?searchTerm=${encodeURIComponent(
          debouncedQuery,
        )}`;
        const response = await AuthFetch(endpoint);
        console.log("medicinesbooking API response:", response);
        if (response?.medicines?.length === 0) {
          setError("No Medicines found");
        }
        const data: ApiResponse = response;
        if (data) {
          setMedicines(data.medicines || []);
        } else {
          setError("Unexpected response from server");
        }
      } catch (err) {
        console.log("API error:", err);
        setError("Failed to fetch medicines. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchMedicines();
  }, [debouncedQuery]);

  // Group medicines by provider for better display
  const groupedResults = useMemo(() => {
    const map = new Map<
      string,
      { providerName: string; providerType: string; items: MedicineItem[] }
    >();

    medicines.forEach((med) => {
      const key = med.providerName;
      if (!map.has(key)) {
        map.set(key, {
          providerName: med.providerName,
          providerType: med.providerType,
          items: [],
        });
      }
      map.get(key)!.items.push(med);
    });

    return Array.from(map.values());
  }, [medicines]);

  const addToCart = async (item: MedicineItem, action: "Plus" | "Minus") => {
    // Check stock availability for Plus action
    if (action === "Plus") {
      const currentCartQty = cartQuantities[item.id] || 0;
      if (currentCartQty >= item.quantity) {
        Alert.alert(
          "Stock Limit Reached",
          `${item.name} lot qty stock reached. Check another lot.`,
          [{ text: "OK" }]
        );
        return;
      }
    }

    // Clear any existing timer for this item
    if (addToCartTimers.current[item.id]) {
      clearTimeout(addToCartTimers.current[item.id]);
    }

    // Set loading state for this item
    setLoadingItems((prev) => ({
      ...prev,
      [item.id]: true,
    }));

    // Debounce the API call
    addToCartTimers.current[item.id] = setTimeout(async () => {
      try {
        console.log(item, "addmed");
        const payload = {
          patient_id: patientId,
          provider_type: item.providerType,
          medicine_inventory_id: item.id,
          quantity: 1,
          gst_percentage: item.gst,
          unit_price: item.price, // Send GST-inclusive amount
          provider_id: item.providerType === "PHARMACY" ? item.pharmacyID : item.hospitalID,
          action
        };
        console.log(payload, "addToCartPayload");

        const response = await AuthPost('medicinesbooking/cart/addmedicine', payload);
        console.log(response, "addToCartResponse");

        // Update Redux store with latest cart data
        if (patientId) {
          await updateCartInStore(patientId, dispatch);
        }

            // Update local state immediately for better UX
    if (action === "Plus") {
      setCartQuantities((prev) => ({
        ...prev,
        [item.id]: (prev[item.id] || 0) + 1,
      }));
    } else if (action === "Minus") {
      setCartQuantities((prev) => {
        const currentQty = prev[item.id] || 0;
        if (currentQty <= 1) {
          const { [item.id]: _, ...rest } = prev;
          return rest;
        }
        return {
          ...prev,
          [item.id]: currentQty - 1,
        };
      });
    }

        // Clear the timer after successful API call
        delete addToCartTimers.current[item.id];

        // Optional: Show success feedback
        // Alert.alert('Success', 'Medicine added to cart');
      } catch (err) {
        console.log("Error adding to cart:=========", err);
        
        // Revert the local state if API call fails
        setCartQuantities((prev) => {
          const currentQty = prev[item.id] || 0;
          if (currentQty <= 1) {
            const { [item.id]: _, ...rest } = prev;
            return rest;
          }
          return {
            ...prev,
            [item.id]: currentQty - 1,
          };
        });
        
        Alert.alert(
          "Error",
          `${err}`,
          [{ text: "OK" }]
        );
        
        // Clear the timer after error
        delete addToCartTimers.current[item.id];
      } finally {
        // Clear loading state for this item
        setLoadingItems((prev) => {
          const { [item.id]: _, ...rest } = prev;
          return rest;
        });
      }
    }, 500); // 500ms debounce delay
  };

  const removeFromCart = (item: MedicineItem) => {
    setCartQuantities((prev) => {
      const currentQty = prev[item.id] || 0;
      if (currentQty <= 1) {
        const { [item.id]: _, ...rest } = prev;
        return rest;
      }
      return {
        ...prev,
        [item.id]: currentQty - 1,
      };
    });
  };

  const getCartQuantity = (itemId: number) => {
    return cartQuantities[itemId] || 0;
  };

  const getTotalCartItems = () => {
    return Object.values(cartQuantities).reduce((sum, qty) => sum + qty, 0);
  };

  const getTotalAmount = () => {
    let baseTotal = 0;
    let gstTotal = 0;
    
    medicines.forEach((med) => {
      const qty = cartQuantities[med.id] || 0;
      if (qty > 0) {
        const gstPercentage = parseFloat(med.gst) || 0;
        const itemBasePrice = med.price * qty;
        const gstAmounts = calculateGSTAmounts(itemBasePrice, gstPercentage);
        
        baseTotal += gstAmounts.baseAmount;
        gstTotal += gstAmounts.gstAmount;
      }
    });
    
    return {
      baseTotal: Math.round(baseTotal * 100) / 100,
      gstTotal: Math.round(gstTotal * 100) / 100,
      grandTotal: Math.round((baseTotal + gstTotal) * 100) / 100
    };
  };

  const handleGoToCart = () => {
    navigation.navigate('MedicinesCart' as never);
  };

  const renderProviderGroup = ({
    item,
  }: {
    item: { providerName: string; providerType: string; items: MedicineItem[] };
  }) => (
    <View style={styles.providerSection}>
      <Text style={styles.providerName}>
        {item.providerName} ({item.providerType.toLowerCase()})
      </Text>

      {item.items.map((med) => {
        const cartQty = getCartQuantity(med.id);
        const isLoading = loadingItems[med.id] || false;

        return (
          <View key={med.id} style={styles.medicineCard}>
            <View style={styles.medInfo}>
              <Text style={styles.medName}>{med.name}</Text>
              <Text style={styles.medMeta}>
                {med.category} • Avl Stock: {med.quantity}
              </Text>
              <View style={styles.priceInfo}>
                <Text style={styles.totalPrice}>Price: {med.price}</Text>
              </View>
              <Text style={styles.medExpiry}>
                Expiry: {new Date(med.expiryDate).toLocaleDateString('en-GB', { 
                  day: 'numeric', 
                  month: 'short', 
                  year: 'numeric' 
                })}
              </Text>
            </View>
            
            {cartQty === 0 ? (
              <TouchableOpacity
                style={[styles.addButton, isLoading && styles.addButtonLoading]}
                onPress={() => addToCart(med,"Plus")}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.addButtonText}>Add</Text>
                )}
              </TouchableOpacity>
            ) : (
              <View style={styles.quantityControls}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => addToCart(med,"Minus")}
                >
                   {isLoading ? (
                    <ActivityIndicator size={14} color="#fff" />
                  ) : (
                    <Minus size={16} color="#fff" />
                  )}


                </TouchableOpacity>
                <Text style={styles.quantityText}>{cartQty}</Text>
                <TouchableOpacity
                  style={[styles.quantityButton, isLoading && styles.quantityButtonLoading]}
                  onPress={() => addToCart(med,"Plus")}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <ActivityIndicator size={14} color="#fff" />
                  ) : (
                    <Plus size={16} color="#fff" />
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <TextInput
            placeholder="Search medicine name first 2 letters "
            placeholderTextColor="#9CA3AF"
            value={query}
            onChangeText={handleSearchChange}
            style={styles.input}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity 
              style={styles.clearButton}
              onPress={clearSearch}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={THEME.primary} />
          <Text style={styles.loadingText}>Searching nearby providers...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <AnimatedEmoji />
          <Text style={styles.errorTitle}>Something went wrong</Text>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : debouncedQuery.length === 0 ? (
        <View style={styles.initialContainer}>
          <AnimatedEmoji />
          <Text style={styles.initialTitle}>Find medicines nearby</Text>
          <Text style={styles.initialText}>
            Type a medicine name to see available hospitals & pharmacies.
          </Text>
          <View style={styles.suggestionsRow}>
            {[
              "Paracetamol", 
              "Ibuprofen", 
              "Amoxicillin", 
              "Cetirizine",
              "Aspirin",
              "Azithromycin",
              "Omeprazole",
              "Metformin",
              "Amlodipine",
              "Atorvastatin",
              "Ciprofloxacin",
              "Dolo 650"
            ].map(
              (s) => (
                <TouchableOpacity
                  key={s}
                  style={styles.suggestionChip}
                  onPress={() => handleSearchChange(s)}
                >
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ),
            )}
          </View>
        </View>
      ) : groupedResults.length === 0 ? (
        <View style={styles.centerContainer}>
          <AnimatedEmoji />
          <Text style={styles.emptyTitle}>No results found</Text>
          <Text style={styles.emptyText}>
            No providers currently have "{query}" in stock. Try another name.
          </Text>
        </View>
      ) : (
        <FlatList
          data={groupedResults}
          keyExtractor={(item) => item.providerName}
          renderItem={renderProviderGroup}
          contentContainerStyle={styles.resultsContainer}
        />
      )}

    

      <MedicinesFooter activeTab="home" />
    </SafeAreaView>
  );
}

// Keep your AnimatedEmoji component
function AnimatedEmoji() {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.12,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);

  return (
    <Animated.View style={{ transform: [{ scale }], marginBottom: 12 }}>
      <Text style={{ fontSize: 48 }}>💊</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: { paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 },
  title: { fontSize: 20, fontWeight: "600", color: THEME.primaryDark },
  subtitle: { color: THEME.muted, marginTop: 6 },
  searchRow: { flexDirection: "row", padding: 16, gap: 8 },
  searchContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    backgroundColor: "#FAFAFA",
    paddingRight: 8,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#111827",
    backgroundColor: "transparent",
  },
  clearButton: {
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  loadingText: { marginTop: 16, color: THEME.primary, fontSize: 16 },
  errorTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: THEME.error,
    marginTop: 12,
  },
  errorText: { color: THEME.muted, marginTop: 8, textAlign: "center" },
  // Styles for empty / no-results state
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginTop: 12,
  },
  emptyText: { color: THEME.muted, marginTop: 8, textAlign: "center" },
  initialContainer: {
    alignItems: "center",
    marginTop: 28,
    paddingHorizontal: 16,
  },
  initialTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    marginTop: 8,
  },
  initialText: { color: THEME.muted, marginTop: 6, textAlign: "center" },
  suggestionsRow: {
    flexDirection: "row",
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
  suggestionChip: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    marginVertical: 4,
    marginHorizontal: 4,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  suggestionText: { color: "#111827", fontWeight: "500" },
  resultsContainer: { paddingHorizontal: 16, paddingBottom: 160 }, // extra bottom space for cart button and footer
  providerSection: { marginTop: 16, marginBottom: 8 },
  providerName: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.primaryDark,
    marginBottom: 8,
  },
  medicineCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#EEF2F7",
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
  },
  medInfo: { flex: 1, paddingRight: 12 },
  medName: { fontSize: 15, fontWeight: "600", color: "#111827" },
  medMeta: { color: THEME.muted, marginTop: 3, fontSize: 13 },
  medExpiry: { color: "#f59e0b", marginTop: 4, fontSize: 12 },
  addButton: {
    backgroundColor: THEME.primary,
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: { 
    color: "#fff", 
    fontWeight: "700", 
    fontSize: 14,
    letterSpacing: 0.5,
  },
  addButtonLoading: {
    opacity: 0.8,
  },
  quantityControls: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: THEME.primary,
    minWidth: 110,
  },
  quantityButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: THEME.primary,
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  quantityButtonLoading: {
    opacity: 0.8,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: "700",
    color: THEME.primaryDark,
    marginHorizontal: 12,
    minWidth: 20,
    textAlign: "center",
  },
  cartButton: {
    position: "absolute",
    bottom: 90,
    left: 16,
    right: 16,
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  cartButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cartBadge: {
    backgroundColor: "#fff",
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  cartBadgeText: {
    color: THEME.primary,
    fontSize: 12,
    fontWeight: "700",
  },
  cartButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    flex: 1,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  cartAmount: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  priceInfo: {
    marginTop: 4,
    marginBottom: 4,
  },
  basePrice: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 2,
  },
  gstInfo: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 2,
  },
  totalPrice: {
    fontSize: 14,
    color: THEME.primary,
    fontWeight: "700",
  },
});

