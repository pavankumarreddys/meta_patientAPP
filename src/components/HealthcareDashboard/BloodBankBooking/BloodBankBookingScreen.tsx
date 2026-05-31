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
  Dimensions,
  Platform,
  Modal,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { Plus, X, Droplet, MapPin, Clock, Phone, Building2, Heart, Search, ChevronRight } from "lucide-react-native";
import BloodBankFooter from "./BloodBankFooter";
import { AuthFetch, AuthPost, updateBloodBankCartInStore } from "../../Auth/Auth";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../Store";

const { width, height } = Dimensions.get('window');
const isSmallDevice = width < 375;

// Premium Modern Theme - Sophisticated blood bank aesthetic
const THEME = {
  // Primary Colors - Deep crimson gradient
  primaryStart: "#DC2626",
  primaryEnd: "#991B1B",
  primary: "#DC2626",
  
  // Accent Colors
  accentGold: "#F59E0B",
  accentRose: "#FB7185",
  accentEmerald: "#10B981",
  
  // Neutrals - Rich, warm grays
  neutral50: "#FAFAF9",
  neutral100: "#F5F5F4",
  neutral200: "#E7E5E4",
  neutral300: "#D6D3D1",
  neutral700: "#44403C",
  neutral800: "#292524",
  neutral900: "#1C1917",
  
  // Functional
  background: "#FAFAF9",
  cardBg: "#FFFFFF",
  success: "#10B981",
  warning: "#F59E0B",
  
  // Shadows & Effects
  shadowLight: "rgba(220, 38, 38, 0.1)",
  shadowMedium: "rgba(220, 38, 38, 0.15)",
  shadowHeavy: "rgba(28, 25, 23, 0.25)",
};

type BloodBankItem = {
  id: number;
  inventoryId: number;
  bloodBankId: number;
  bloodBankName: string;
  bloodBankType: string;
  bloodType: string;
  componentType: string;
  units: number;
  ml: number;
  unitPrice: number;
  quantity: number;
  expiryDate: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  phoneNo: string | null;
  is24x7: boolean;
  location: string | null;
  description: string;
};

type InventoryItem = {
  inventoryId: number;
  bloodType: string;
  componentType: string;
  units: number;
  ml: number;
  expiryDate: string;
  unitPrice: number;
};

type PriceRange = {
  min: number;
  max: number;
  average: number;
};

type Summary = {
  totalUnits: number;
  totalMl: number;
  inventoryCount: number;
  earliestExpiry: string;
  latestExpiry: string;
  priceRange: PriceRange;
};

type BloodBank = {
  bloodBankId: number;
  bloodBankName: string;
  bloodBankType: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  phoneNo: string | null;
  is24x7: boolean;
  summary: Summary;
  availableInventory: InventoryItem[];
};

type Pagination = {
  currentPage: number;
  totalPages: number;
  totalCount: number;
  limit: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type Filters = {
  searchTerm: string;
  bloodType: string;
  componentType: string | null;
};

type ApiResponse = {
  success: boolean;
  message: string;
  data: {
    bloodBanks: BloodBank[];
    pagination: Pagination;
    filters: Filters;
  };
};

export default function BloodBankBookingScreen() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [bloodProducts, setBloodProducts] = useState<BloodBankItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartQuantities, setCartQuantities] = useState<{ [key: number]: number }>({});
  const [addedItems, setAddedItems] = useState<{ [key: number]: boolean }>({});
  const [loadingItems, setLoadingItems] = useState<{ [key: number]: boolean }>({});
  const [showQuantityModal, setShowQuantityModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<BloodBankItem | null>(null);
  const [quantityInput, setQuantityInput] = useState("1");
  const patientId = useSelector((s: RootState) => s.patientId);
  const cartData = useSelector((s: RootState) => s.cartData);
  const debounceTimer = useRef<number | null>(null);
  const addToCartTimers = useRef<{ [key: number]: number }>({});
  
  // Animation values
  const headerAnimation = useRef(new Animated.Value(0)).current;
  const searchFocusAnimation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance animation
    Animated.spring(headerAnimation, {
      toValue: 1,
      tension: 40,
      friction: 8,
      useNativeDriver: true,
    }).start();
  }, []);

  // Debounce the search input
  const handleSearchChange = useCallback((text: string) => {
    setQuery(text);

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(() => {
      setDebouncedQuery(text.trim().toLowerCase());
    }, 400);
  }, []);

  // Clear search input
  const clearSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setBloodProducts([]);
    setError(null);
    setLoading(false);
    setCartQuantities({});
    setAddedItems({});
    
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, []);

  // Clear all states when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      clearSearch();
    }, [])
  );

  // Fetch blood products based on search query
  const fetchBloodProducts = useCallback(async (searchQuery: string) => {
    if (!searchQuery) {
      setBloodProducts([]);
      setError(null);
      return;
    }

    if (!patientId) {
      setError("Patient ID not found");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response: ApiResponse = await AuthFetch(
        `/bloodbankbooking/searchbloodproducts?searchTerm=${encodeURIComponent(searchQuery)}`
      );
      
      console.log(response, "searchbloodproductsresponse");

      if (response.success && response.data?.bloodBanks && response.data.bloodBanks.length > 0) {
        const transformedProducts: BloodBankItem[] = [];
        
        response.data.bloodBanks.forEach((bloodBank: BloodBank) => {
          bloodBank.availableInventory.forEach((inventory: InventoryItem) => {
            transformedProducts.push({
              id: inventory.inventoryId,
              inventoryId: inventory.inventoryId,
              bloodBankId: bloodBank.bloodBankId,
              bloodBankName: bloodBank.bloodBankName,
              bloodBankType: bloodBank.bloodBankType,
              bloodType: inventory.bloodType,
              componentType: inventory.componentType,
              units: inventory.units,
              ml: inventory.ml,
              unitPrice: inventory.unitPrice,
              quantity: 0,
              expiryDate: inventory.expiryDate,
              address: bloodBank.address,
              city: bloodBank.city,
              state: bloodBank.state,
              pinCode: bloodBank.pinCode,
              phoneNo: bloodBank.phoneNo,
              is24x7: bloodBank.is24x7,
              location: bloodBank.address ? `${bloodBank.address}, ${bloodBank.city || ''}`.trim().replace(/,$/, '') : null,
              description: `${inventory.componentType} - ${inventory.bloodType}`,
            });
          });
        });

        setBloodProducts(transformedProducts);
      } else {
        setBloodProducts([]);
        if (response.message) {
          setError(response.message);
        } else {
          setError("No blood products found for your search.");
        }
      }
    } catch (err) {
      console.error("Error fetching blood products:", err);
      setError("Failed to search blood products. Please try again.");
      setBloodProducts([]);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  // Effect to trigger API call when debounced query changes
  useEffect(() => {
    if (debouncedQuery) {
      fetchBloodProducts(debouncedQuery);
    } else {
      setBloodProducts([]);
      setError(null);
    }
  }, [debouncedQuery, fetchBloodProducts]);

  // Add item to cart with quantity selection
  const addToCart = useCallback(async (item: BloodBankItem) => {
    if (!patientId) {
      Alert.alert("Error", "Patient ID not found");
      return;
    }

    const itemId = item.id;
    
    if (loadingItems[itemId]) return;

    // Show quantity selection modal
    setSelectedItem(item);
    setQuantityInput("1");
    setShowQuantityModal(true);
  }, [patientId, loadingItems]);

  // Handle adding item to cart after quantity selection
  const handleAddToCartWithQuantity = useCallback(async () => {
    if (!selectedItem || !patientId) return;

    const quantity = parseInt(quantityInput);
    const itemId = selectedItem.id;

    // Validate quantity
    if (isNaN(quantity) || quantity <= 0) {
      Alert.alert("Invalid Quantity", "Please enter a valid number greater than 0");
      return;
    }
    
    if (quantity > selectedItem.units) {
      Alert.alert("Insufficient Stock", `Only ${selectedItem.units} units available. Please enter a lower quantity.`);
      return;
    }

    // Close modal first
    setShowQuantityModal(false);
    setSelectedItem(null);

    // Proceed with adding to cart
    setLoadingItems(prev => ({ ...prev, [itemId]: true }));

    if (addToCartTimers.current[itemId]) {
      clearTimeout(addToCartTimers.current[itemId]);
    }

    try {
      const payload = {
        patientId: parseInt(patientId),
        providerType: selectedItem.bloodBankType,
        providerId: selectedItem.bloodBankId,
        bloodBankInventoryId: selectedItem.inventoryId,
        units: quantity,
        unitPrice: selectedItem.unitPrice
      };
      // console.log("responsebloodbankaddpayload", payload);

      const response = await AuthPost("bloodbankbooking/cart/addItemToBloodBankCart", payload);
      console.log("responsebloodbankadd", response);

      if (!response.error) {
        setCartQuantities(prev => {
          const newQuantities = {
            ...prev,
            [itemId]: (prev[itemId] || 0) + quantity
          };
          console.log("Updated cart quantities:", newQuantities);
          return newQuantities;
        });

        setAddedItems(prev => ({
          ...prev,
          [itemId]: true
        }));

        if (patientId) {
          updateBloodBankCartInStore(patientId, dispatch);
        }

      } else {
        throw new Error(response?.message || "Failed to add blood product to cart");
      }
    } catch (err) {
      console.log("Error adding to cart:", err);
      Alert.alert("Error", `${err}` || "Failed to add blood product to cart");
    } finally {
      addToCartTimers.current[itemId] = setTimeout(() => {
        setLoadingItems(prev => ({ ...prev, [itemId]: false }));
      }, 500);
    }
  }, [selectedItem, quantityInput, patientId, dispatch]);

  const filteredResults = useMemo(() => {
    return bloodProducts;
  }, [bloodProducts]);

  const handleSearchFocus = () => {
    Animated.spring(searchFocusAnimation, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  };

  const handleSearchBlur = () => {
    Animated.spring(searchFocusAnimation, {
      toValue: 0,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  };

  const renderBloodProductItem = useCallback(({ item, index }: { item: BloodBankItem; index: number }) => {
    const itemQuantity = cartQuantities[item.id] || 0;
    const isAdded = addedItems[item.id] || false;
    const isLoading = loadingItems[item.id] || false;

    return (
      <ProductCard
        item={item}
        index={index}
        isAdded={isAdded}
        isLoading={isLoading}
        onAddToCart={addToCart}
      />
    );
  }, [cartQuantities, addedItems, loadingItems, addToCart]);

  const searchScale = searchFocusAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.02],
  });

  const searchShadow = searchFocusAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 12],
  });

  return (
    <SafeAreaView style={styles.container}>
     

      {/* Search Container with Premium Animation */}
      <Animated.View
        style={[
          styles.searchContainer,
          {
            transform: [{ scale: searchScale }],
          },
        ]}
      >
        <View style={styles.searchWrapper}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color={THEME.neutral700} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search blood type, bank, component..."
              placeholderTextColor={THEME.neutral300}
              value={query}
              onChangeText={handleSearchChange}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
            />
            {query.length > 0 && (
              <TouchableOpacity 
                style={styles.clearButton} 
                onPress={clearSearch}
                activeOpacity={0.7}
              >
                <View style={styles.clearButtonInner}>
                  <X size={16} color={THEME.neutral700} />
                </View>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Animated.View>

      {/* Content Area */}
      <View style={styles.content}>
        {loading && (
          <View style={styles.loadingContainer}>
            <View style={styles.loadingInner}>
              <ActivityIndicator size="large" color={THEME.primary} />
              <Text style={styles.loadingText}>Searching inventory...</Text>
            </View>
          </View>
        )}

        {error && !loading && (
          <View style={styles.errorContainer}>
            <View style={styles.errorIcon}>
              <Heart size={48} color={THEME.primary} />
            </View>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => fetchBloodProducts(debouncedQuery)}>
              <Text style={styles.retryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && !error && debouncedQuery === "" && (
          <View style={styles.placeholderContainer}>
            <View style={styles.placeholderContent}>
              <View style={styles.placeholderIconWrapper}>
                <View style={styles.placeholderIconBg}>
                  <Droplet size={56} color={THEME.primary} fill={THEME.primary} />
                </View>
              </View>
              <Text style={styles.placeholderTitle}>Discover Blood Banks</Text>
              <Text style={styles.placeholderSubtitle}>
                Search by blood type, component type, or blood bank name to find available inventory
              </Text>
              
              {/* Quick Search Pills */}
              <View style={styles.quickSearchContainer}>
                <Text style={styles.quickSearchLabel}>Quick search:</Text>
                <View style={styles.quickSearchPills}>
                  {['A+', 'B+', 'O+', 'AB+'].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={styles.quickSearchPill}
                      onPress={() => handleSearchChange(type)}
                      activeOpacity={0.7}
                    >
                      <Droplet size={14} color={THEME.primary} />
                      <Text style={styles.quickSearchPillText}>{type}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>
        )}

        {!loading && !error && filteredResults.length === 0 && debouncedQuery && (
          <View style={styles.noResultsContainer}>
            <View style={styles.noResultsIcon}>
              <Search size={48} color={THEME.neutral300} />
            </View>
            <Text style={styles.noResultsTitle}>No Results Found</Text>
            <Text style={styles.noResultsSubtitle}>
              We couldn't find blood banks matching "{debouncedQuery}". Try different keywords.
            </Text>
          </View>
        )}

        {!loading && !error && filteredResults.length > 0 && (
          <>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsCount}>{filteredResults.length} result{filteredResults.length !== 1 ? 's' : ''} found</Text>
            </View>
            <FlatList
              data={filteredResults}
              renderItem={renderBloodProductItem}
              keyExtractor={(item) => `${item.bloodBankId}-${item.inventoryId}`}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.listContent}
            />
          </>
        )}
      </View>

      {/* Quantity Selection Modal */}
      <Modal
        visible={showQuantityModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          setShowQuantityModal(false);
          setSelectedItem(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Droplet size={24} color={THEME.primary} fill={THEME.primary} />
                <Text style={styles.modalTitle}>Select Quantity</Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseButton}
                onPress={() => {
                  setShowQuantityModal(false);
                  setSelectedItem(null);
                }}
              >
                <X size={20} color={THEME.neutral700} />
              </TouchableOpacity>
            </View>

            {selectedItem && (
              <>
                <View style={styles.modalContent}>
                  <View style={styles.productInfoContainer}>
                    <Text style={styles.productInfoTitle}>
                      {selectedItem.bloodType} {selectedItem.componentType}
                    </Text>
                    <Text style={styles.productInfoSubtitle}>
                      from {selectedItem.bloodBankName}
                    </Text>
                    <Text style={styles.availableUnits}>
                      Available: {selectedItem.units} units
                    </Text>
                  </View>

                  <View style={styles.quantityInputContainer}>
                    <Text style={styles.quantityLabel}>Enter Quantity</Text>
                    <View style={styles.quantityInputWrapper}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => {
                          const current = parseInt(quantityInput) || 1;
                          if (current > 1) {
                            setQuantityInput(String(current - 1));
                          }
                        }}
                      >
                        <Text style={styles.quantityButtonText}>-</Text>
                      </TouchableOpacity>
                      
                      <TextInput
                        style={styles.quantityInput}
                        value={quantityInput}
                        onChangeText={setQuantityInput}
                        keyboardType="numeric"
                        maxLength={3}
                        textAlign="center"
                      />
                      
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() => {
                          const current = parseInt(quantityInput) || 1;
                          if (current < selectedItem.units) {
                            setQuantityInput(String(current + 1));
                          }
                        }}
                      >
                        <Text style={styles.quantityButtonText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.priceInfoContainer}>
                    <Text style={styles.priceInfoLabel}>Price per unit: ₹{selectedItem.unitPrice}</Text>
                    <Text style={styles.totalPriceText}>
                      Total: ₹{(parseInt(quantityInput) || 1) * selectedItem.unitPrice}
                    </Text>
                  </View>
                </View>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowQuantityModal(false);
                      setSelectedItem(null);
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.addToCartButton}
                    onPress={handleAddToCartWithQuantity}
                  >
                    <Plus size={16} color={THEME.cardBg} strokeWidth={2.5} />
                    <Text style={styles.addToCartButtonText}>Add to Cart</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      <BloodBankFooter activeTab="home" />
    </SafeAreaView>
  );
}

// Separate ProductCard Component for better performance and animation
const ProductCard = React.memo(({ 
  item, 
  index, 
  isAdded, 
  isLoading, 
  onAddToCart 
}: { 
  item: BloodBankItem; 
  index: number; 
  isAdded: boolean; 
  isLoading: boolean; 
  onAddToCart: (item: BloodBankItem) => void;
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      delay: index * 100,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.98,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      tension: 300,
      friction: 10,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.productCard,
        {
          opacity: scaleAnim,
          transform: [
            { scale: Animated.multiply(scaleAnim, pressAnim) },
            {
              translateY: scaleAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
          ],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={1}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
      >
        {/* Card Header with Gradient Accent */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderTop}>
            <View style={styles.bankNameRow}>
              <View style={styles.buildingIconWrapper}>
                <Building2 size={16} color={THEME.primary} />
              </View>
              <View style={styles.bankInfoContainer}>
                <Text style={styles.bankName} numberOfLines={1}>{item.bloodBankName}</Text>
                <Text style={styles.bankType} numberOfLines={1}>{item.bloodBankType}</Text>
              </View>
            </View>
            {item.is24x7 && (
              <View style={styles.badge24x7}>
                <Clock size={12} color={THEME.accentEmerald} />
                <Text style={styles.badge24x7Text}>24/7</Text>
              </View>
            )}
          </View>
        </View>

        {/* Card Body */}
        <View style={styles.cardBody}>
          {/* Blood Type Hero Section */}
          <View style={styles.bloodHeroSection}>
            <View style={styles.bloodTypeContainer}>
              <View style={styles.dropletIconWrapper}>
                <Droplet size={32} color={THEME.primary} fill={THEME.primary} />
              </View>
              <View style={styles.bloodTypeTextContainer}>
                <Text style={styles.bloodTypeText}>{item.bloodType}</Text>
                <Text style={styles.componentTypeText}>{item.componentType}</Text>
              </View>
            </View>

            {/* Stats Grid */}
            <View style={styles.statsGrid}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{item.units}</Text>
                <Text style={styles.statLabel}>units</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {new Date(item.expiryDate).toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </Text>
                <Text style={styles.statLabel}>expires</Text>
              </View>
            </View>
          </View>

          {/* Location Info */}
          {item.location && (
            <View style={styles.infoRow}>
              <MapPin size={16} color={THEME.neutral700} />
              <Text style={styles.infoText} numberOfLines={2}>{item.location}</Text>
            </View>
          )}

          {/* Phone Info */}
          {item.phoneNo && (
            <View style={styles.infoRow}>
              <Phone size={16} color={THEME.neutral700} />
              <Text style={styles.infoText}>{item.phoneNo}</Text>
            </View>
          )}
        </View>

        {/* Card Footer - Price and Action */}
        <View style={styles.cardFooter}>
          <View style={styles.priceSection}>
            <Text style={styles.priceLabel}>Price per unit</Text>
            <View style={styles.priceRow}>
              <Text style={styles.currencySymbol}>₹</Text>
              <Text style={styles.priceAmount}>{item.unitPrice}</Text>
            </View>
          </View>

          {isAdded ? (
            <Animated.View style={styles.addedButton}>
              <Heart size={18} color={THEME.cardBg} fill={THEME.cardBg} />
              <Text style={styles.addedButtonText}>Added</Text>
            </Animated.View>
          ) : (
            <TouchableOpacity
              style={[
                styles.addButton,
                isLoading && styles.loadingButton,
                item.units === 0 && styles.outOfStockButton
              ]}
              onPress={() => onAddToCart(item)}
              disabled={isLoading || item.units === 0}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={THEME.cardBg} />
              ) : item.units === 0 ? (
                <Text style={styles.outOfStockText}>Out of Stock</Text>
              ) : (
                <>
                  <Plus size={18} color={THEME.cardBg} strokeWidth={2.5} />
                </>
              )}
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.background,
  },
  
  // Header Styles
  header: {
    backgroundColor: THEME.cardBg,
    borderBottomWidth: 1,
    borderBottomColor: THEME.neutral100,
  },
  headerGradient: {
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 12 : 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: THEME.neutral900,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 15,
    color: THEME.neutral700,
    marginTop: 4,
    fontWeight: '500',
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: THEME.neutral50,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Search Styles
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: THEME.cardBg,
  },
  searchWrapper: {
    position: 'relative',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.neutral50,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: THEME.neutral100,
    paddingHorizontal: 18,
    height: 56,
    shadowColor: THEME.shadowLight,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: THEME.neutral900,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearButton: {
    padding: 4,
  },
  clearButtonInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: THEME.neutral200,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Content Styles
  content: {
    flex: 1,
  },
  
  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingInner: {
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: THEME.neutral700,
    fontWeight: '600',
  },

  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  errorText: {
    fontSize: 16,
    color: THEME.neutral700,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  retryButtonText: {
    color: THEME.cardBg,
    fontSize: 15,
    fontWeight: '700',
  },

  // Placeholder State
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  placeholderContent: {
    alignItems: 'center',
  },
  placeholderIconWrapper: {
    marginBottom: 32,
  },
  placeholderIconBg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: THEME.neutral50,
    borderWidth: 2,
    borderColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: THEME.neutral900,
    marginBottom: 12,
    letterSpacing: -0.5,
  },
  placeholderSubtitle: {
    fontSize: 16,
    color: THEME.neutral700,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  quickSearchContainer: {
    width: '100%',
    alignItems: 'center',
  },
  quickSearchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.neutral700,
    marginBottom: 12,
  },
  quickSearchPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  quickSearchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.cardBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: THEME.neutral100,
    gap: 6,
  },
  quickSearchPillText: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.neutral900,
  },

  // No Results State
  noResultsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  noResultsIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  noResultsTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: THEME.neutral900,
    marginBottom: 8,
  },
  noResultsSubtitle: {
    fontSize: 16,
    color: THEME.neutral700,
    textAlign: 'center',
    lineHeight: 24,
  },

  // Results Header
  resultsHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  resultsCount: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.neutral700,
  },

  // List Styles
  listContent: {
    padding: 20,
    paddingTop: 8,
  },

  // Product Card Styles
  productCard: {
    backgroundColor: THEME.cardBg,
    borderRadius: 20,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.neutral100,
    shadowColor: THEME.shadowHeavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  
  // Card Header
  cardHeader: {
    backgroundColor: THEME.neutral50,
    borderBottomWidth: 1,
    borderBottomColor: THEME.neutral100,
  },
  cardHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  bankNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  bankInfoContainer: {
    flex: 1,
    marginLeft: 10,
  },
  buildingIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankName: {
    fontSize: 17,
    fontWeight: '700',
    color: THEME.neutral900,
  },
  bankType: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.neutral700,
    marginTop: 2,
  },
  badge24x7: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.cardBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.accentEmerald,
    gap: 4,
  },
  badge24x7Text: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.accentEmerald,
  },

  // Card Body
  cardBody: {
    padding: 20,
  },
  bloodHeroSection: {
    marginBottom: 16,
  },
  bloodTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  dropletIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.neutral50,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  bloodTypeTextContainer: {
    flex: 1,
  },
  bloodTypeText: {
    fontSize: 28,
    fontWeight: '800',
    color: THEME.neutral900,
    letterSpacing: -0.5,
  },
  componentTypeText: {
    fontSize: 15,
    fontWeight: '600',
    color: THEME.neutral700,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  
  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    backgroundColor: THEME.neutral50,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: THEME.neutral200,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.neutral900,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.neutral700,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Info Rows
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.neutral50,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: THEME.neutral900,
    marginLeft: 10,
    flex: 1,
    fontWeight: '500',
  },

  // Card Footer
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: THEME.neutral50,
    borderTopWidth: 1,
    borderTopColor: THEME.neutral100,
  },
  priceSection: {
    flex: 1,
    marginRight: 16,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.neutral700,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.primary,
    marginRight: 2,
  },
  priceAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: THEME.primary,
    letterSpacing: -0.5,
  },

  // Action Buttons
  addButton: {
    backgroundColor: THEME.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 1,
    minWidth: 30,
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addButtonText: {
    color: THEME.cardBg,
    fontSize: 15,
    fontWeight: '700',
  },
  loadingButton: {
    opacity: 0.7,
  },
  outOfStockButton: {
    backgroundColor: THEME.neutral200,
    shadowOpacity: 0,
  },
  outOfStockText: {
    color: THEME.neutral700,
    fontSize: 14,
    fontWeight: '700',
  },
  addedButton: {
    backgroundColor: THEME.accentEmerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    minWidth: 140,
  },
  addedButtonText: {
    color: THEME.cardBg,
    fontSize: 15,
    fontWeight: '700',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContainer: {
    backgroundColor: THEME.cardBg,
    borderRadius: 20,
    width: '100%',
    maxWidth: 400,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.neutral100,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.neutral900,
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  productInfoContainer: {
    marginBottom: 24,
    alignItems: 'center',
  },
  productInfoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.neutral900,
    marginBottom: 4,
  },
  productInfoSubtitle: {
    fontSize: 14,
    color: THEME.neutral700,
    marginBottom: 8,
  },
  availableUnits: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.primary,
  },
  quantityInputContainer: {
    marginBottom: 20,
  },
  quantityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: THEME.neutral900,
    marginBottom: 12,
    textAlign: 'center',
  },
  quantityInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  quantityButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quantityButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: THEME.neutral700,
  },
  quantityInput: {
    width: 80,
    height: 48,
    borderWidth: 2,
    borderColor: THEME.neutral200,
    borderRadius: 12,
    fontSize: 18,
    fontWeight: '700',
    color: THEME.neutral900,
    backgroundColor: THEME.neutral50,
  },
  priceInfoContainer: {
    alignItems: 'center',
    paddingVertical: 16,
    backgroundColor: THEME.neutral50,
    borderRadius: 12,
  },
  priceInfoLabel: {
    fontSize: 14,
    color: THEME.neutral700,
    marginBottom: 4,
  },
  totalPriceText: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.primary,
  },
  modalActions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: THEME.neutral100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: THEME.neutral700,
  },
  addToCartButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: THEME.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addToCartButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.cardBg,
  },
});