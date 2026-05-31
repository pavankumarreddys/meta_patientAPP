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
import { Plus, X } from "lucide-react-native";
import LabTestsFooter from "./LabTestsFooter";
import { AuthFetch, AuthPost, updateLabTestsCartInStore } from "../../Auth/Auth";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "../../Store";
import { formatCurrency, getGSTBreakdown } from "../../../utils/gstCalculations";

// Theme colors
const THEME = {
  primary: "#9C27B0",
  primaryDark: "#7B1FA2",
  accent: "#673AB7",
  muted: "#6B7280",
  error: "#ef4444",
};

type LabTestItem = {
  id: number;
  originalTestId: number; // Store original test ID for API calls
  labTestPricingId: number; // Store pricing ID for API calls
  name: string;
  category: string;
  price: number;
  quantity: number;
  testCode: string;
  description: string;
  location: string | null;
  labID: number | null;
  hospitalID: number | null;
  providerName: string;
  providerType: "HOSPITAL" | "LAB" | "DIAGNOSTICS";
  providerId: number;
  providerAddress: string;
  providerCity: string;
  providerState: string;
  providerDistrict: string;
  providerPincode: string;
  providerPhone: string;
  providerEmail: string;
  gst: number;
  hsn: string;
};

type ApiTestItem = {
  test_id: number;
  labTestPricingId: number;
  test_name: string;
  test_code: string;
  department: string;
  price: number;
  gst: number;
  hsn: string;
};

type ApiProvider = {
  provider_type: "DIAGNOSTICS" | "HOSPITAL" | "LAB";
  provider_id: number;
  provider_name: string;
  provider_address: string;
  provider_city: string;
  provider_state: string;
  provider_district: string;
  provider_pincode: string;
  provider_phone: string;
  provider_email: string;
  provider_status: string;
  tests: ApiTestItem[];
};

type ApiResponse = {
  error: boolean;
  message: string;
  data: {
    search_term: string;
    filters: Record<string, any>;
    total_providers: number;
    total_tests: number;
    results: ApiProvider[];
  };
};

export default function LabTestsBookingScreen() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [labTests, setLabTests] = useState<LabTestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartQuantities, setCartQuantities] = useState<{ [key: number]: number }>({});
  const [addedItems, setAddedItems] = useState<{ [key: number]: boolean }>({});
  const [loadingItems, setLoadingItems] = useState<{ [key: number]: boolean }>({});
  const patientId = useSelector((s: RootState) => s.patientId);
  const cartData = useSelector((s: RootState) => s.cartData);
  const debounceTimer = useRef<number | null>(null);
  const addToCartTimers = useRef<{ [key: number]: number }>({});

  // Utility function to truncate HSN to 8 characters
  const truncateHSN = (hsn: string): string => {
    if (!hsn) return '';
    return hsn.length > 8 ? `${hsn.substring(0, 8)}...` : hsn;
  };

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
    setLabTests([]);
    setError(null);
    setLoading(false);
    setCartQuantities({});
    setAddedItems({});
    
    // Clear any pending debounce timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
  }, []);

  // Clear all states when screen comes into focus and fetch lab tests based on query
  useFocusEffect(
    useCallback(() => {
      // Don't automatically clear search when returning to screen
      // This preserves the user's search results and cart state
      clearSearch();
    }, [])
  );

  // Fetch lab tests based on search query
  const fetchLabTests = useCallback(async (searchQuery: string) => {
      setLoading(true);

    //if searchQuery length is 1 return
    if (searchQuery.length === 1) {
      console.log("Search query is too short");
      setLoading(false);
      return;
    }
    console.log("Fetching lab tests for query:", searchQuery);
    if (!searchQuery) {
      setLabTests([]);
      setError(null);
      return;
    }

    if (!patientId) {
      setError("Patient ID not found");
      return;
    }

    try {
      setError(null);
      
      const response: ApiResponse = await AuthFetch(
        `/labtestbooking/searchbookingtests?search_term=${encodeURIComponent(searchQuery)}`
      );
      
      console.log(response, "searchbookingtestsresponse");

      if (!response.error && response.message && response.data?.results) {
        // Transform the API response to match our component's expected format
        const transformedTests: LabTestItem[] = [];
        
        response.data.results.forEach((provider: ApiProvider) => {
          provider.tests.forEach((test: ApiTestItem) => {
            transformedTests.push({
              id: parseInt(`${provider.provider_id}${test.test_id}`), // Create unique ID by combining provider and test ID
              originalTestId: test.test_id, // Store original test ID for API calls
              labTestPricingId: test.labTestPricingId, // Store pricing ID for API calls
              name: test.test_name,
              category: test.department,
              price: test.price,
              quantity: 0, // Default quantity
              testCode: test.test_code,
              description: `${test.test_name} - ${test.department}`, // Construct description
              location: `${provider.provider_address}, ${provider.provider_city}`,
              labID: provider.provider_type === "LAB" ? provider.provider_id : null,
              hospitalID: provider.provider_type === "HOSPITAL" ? provider.provider_id : null,
              providerName: provider.provider_name,
              providerType: provider.provider_type,
              providerId: provider.provider_id,
              providerAddress: provider.provider_address,
              providerCity: provider.provider_city,
              providerState: provider.provider_state,
              providerDistrict: provider.provider_district,
              providerPincode: provider.provider_pincode,
              providerPhone: provider.provider_phone,
              providerEmail: provider.provider_email,
              gst: test.gst,
              hsn: test.hsn,
            });
          });
        });

        setLabTests(transformedTests);
      } else {
        setLabTests([]);
        if (response.message) {
          setError(response.message);
        } else {
          setError("No lab tests found for your search.");
        }
      }
    } catch (err) {
      console.error("Error fetching lab tests:", err);
      setError("Failed to search lab tests. Please try again.");
      setLabTests([]);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  // Effect to trigger API call when debounced query changes
  useEffect(() => {
    if (debouncedQuery) {
      fetchLabTests(debouncedQuery);
    } else {
      setLabTests([]);
      setError(null);
    }
  }, [debouncedQuery, fetchLabTests]);

  // Add item to cart
  const addToCart = useCallback(async (item: LabTestItem) => {
    if (!patientId) {
      Alert.alert("Error", "Patient ID not found");
      return;
    }

    const itemId = item.id;
    
    // Prevent multiple simultaneous requests for the same item
    if (loadingItems[itemId]) return;

    setLoadingItems(prev => ({ ...prev, [itemId]: true }));

    // Clear any existing timer for this item
    if (addToCartTimers.current[itemId]) {
      clearTimeout(addToCartTimers.current[itemId]);
    }

    try {
      const payload = {
        patient_id: parseInt(patientId),
        provider_type: item.providerType,
        provider_id: item.providerId,
        items: [
          {
            labTestPricing_id: item.labTestPricingId,
            test_price: item.price,
            gst_percentage: item.gst
          }
        ]
      };

      const response = await AuthPost("labtestbooking/labtestsaddcart", payload);
console.log("responselabtesadd",response)
      if (!response.error) {
        
        setCartQuantities(prev => {
          const newQuantities = {
            ...prev,
            [itemId]: (prev[itemId] || 0) + 1
          };
          console.log("Updated cart quantities:", newQuantities);
          return newQuantities;
        });

        // Mark item as added
        setAddedItems(prev => ({
          ...prev,
          [itemId]: true
        }));

        // Update cart in store after successful addition
        if (patientId) {
          updateLabTestsCartInStore(patientId, dispatch);
        }

        // Success feedback
        const animatedValue = new Animated.Value(0);
        Animated.sequence([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 200,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 300,
            easing: Easing.in(Easing.ease),
            useNativeDriver: true,
          }),
        ]).start();

      } else {
        throw new Error(response?.message || "Failed to add lab test to cart");
      }
    } catch (err) {
      console.log("Error adding to cart:", err);
      Alert.alert("Error", `${err}` || "Failed to add lab test to cart");
    } finally {
      // Add a small delay before re-enabling the button
      addToCartTimers.current[itemId] = setTimeout(() => {
        setLoadingItems(prev => ({ ...prev, [itemId]: false }));
      }, 500);
    }
  }, [patientId, loadingItems, dispatch]);

  // Memoized filtered results
  const filteredResults = useMemo(() => {
    return labTests;
  }, [labTests]);

  // Get appropriate emoji based on test category
  const getTestCategoryEmoji = (category: string) => {
    const lowerCategory = category.toLowerCase();
    if (lowerCategory.includes('pathology')) {
      return '🧬';
    } else if (lowerCategory.includes('radiology')) {
      return '🩻';
    } else {
      return '🔬'; // Default for other categories
    }
  };

  const renderLabTestItem = useCallback(({ item }: { item: LabTestItem }) => {
    const itemQuantity = cartQuantities[item.id] || 0;
    const isAdded = addedItems[item.id] || false;
    const isLoading = loadingItems[item.id] || false;

    console.log(`Rendering item ${item.id} with quantity: ${itemQuantity}, added: ${isAdded}`);

    return (
      <View style={styles.labTestCard}>
        <View style={styles.labTestIcon}>
          <Text style={styles.labTestIconText}>{getTestCategoryEmoji(item.category)}</Text>
        </View>
        
        <View style={styles.labTestInfo}>
          <Text style={styles.labTestName}>{item.name}</Text>
          <Text style={styles.labTestCategory}>{item.category}</Text>
          <Text style={styles.labTestCode}>Test Code: {item.testCode}</Text>
          
          <View style={styles.providerInfo}>
            <Text style={styles.providerName}>{item.providerName}</Text>
            <Text style={styles.providerType}>{item.providerType}</Text>
          </View>
          
          {item.location && (
            <Text style={styles.locationText}>{item.location}</Text>
          )}
          
          <View style={styles.additionalInfo}>
            <Text style={styles.additionalInfoText}>GST: {item.gst}%</Text>
            <Text style={styles.additionalInfoText}>HSN: {truncateHSN(item.hsn)}</Text>
          </View>
        </View>

        <View style={styles.priceAndActions}>
          <Text style={styles.price}>{formatCurrency(getGSTBreakdown(item.price, item.gst).amounts.totalAmount)}</Text>
          
          {isAdded ? (
            <View style={styles.addedContainer}>
              <Text style={styles.addedText}>✓ Added</Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.addButton, isLoading && styles.disabledButton]}
              onPress={() => addToCart(item)}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Plus size={16} color="#FFFFFF" />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }, [cartQuantities, addedItems, loadingItems, addToCart]);

  return (
    <SafeAreaView style={styles.container}>
     

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search for lab tests..."
          placeholderTextColor={THEME.muted}
          value={query}
          onChangeText={handleSearchChange}
        />
        {query.length > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={clearSearch}>
            <X size={20} color={THEME.muted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.content}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={THEME.primary} />
            <Text style={styles.loadingText}>Searching lab tests...</Text>
          </View>
        )}

        {error && !loading && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {!loading && !error && filteredResults.length === 0 && debouncedQuery && (
          <View style={styles.noResultsContainer}>
            <View style={styles.emojiContainer}>
              <Text style={styles.noResultsEmoji}>🧬</Text>
              <Text style={styles.noResultsEmoji}>🩻</Text>
              <Text style={styles.noResultsEmoji}>🔬</Text>
            </View>
            <Text style={styles.noResultsText}>No lab tests found</Text>
            <Text style={styles.noResultsSubText}>Try searching with different keywords</Text>
          </View>
        )}

        {!loading && !error && debouncedQuery === "" && (
          <View style={styles.placeholderContainer}>
            <View style={styles.emojiContainer}>
              <Text style={styles.placeholderEmoji}>🧬</Text>
              <Text style={styles.placeholderEmoji}>🩻</Text>
              <Text style={styles.placeholderEmoji}>🔬</Text>
            </View>
            <Text style={styles.placeholderText}>Search for lab tests</Text>
            <Text style={styles.placeholderSubText}>Enter test name or category to get started</Text>
            <View style={styles.suggestionsRow}>
              {[
                "CBC",
                "Blood Sugar",
                "Lipid Profile", 
                "Liver Function",
                "Kidney Function",
                "Thyroid",
                "HbA1c",
                "Vitamin D",
                "Vitamin B12",
                "ESR",
                "CRP",
                "Urine Analysis"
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
        )}

        {!loading && !error && filteredResults.length > 0 && (
          <FlatList
            data={filteredResults}
            renderItem={renderLabTestItem}
            keyExtractor={(item) => `${item.providerId}-${item.labTestPricingId}`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
          />
        )}
      </View>

      <LabTestsFooter activeTab="home" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#F9FAFB",
  },
  searchInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    fontSize: 16,
    color: "#1F2937",
  },
  clearButton: {
    marginLeft: 8,
    padding: 8,
  },
  content: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: THEME.muted,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 16,
    color: THEME.error,
    textAlign: "center",
  },
  noResultsContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  noResultsText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
    marginTop: 16,
  },
  noResultsSubText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: "center",
    marginTop: 8,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  placeholderText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1F2937",
    marginTop: 16,
  },
  placeholderSubText: {
    fontSize: 14,
    color: THEME.muted,
    textAlign: "center",
    marginTop: 8,
  },
  listContent: {
    padding: 16,
  },
  labTestCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  labTestIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F3E5F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  labTestInfo: {
    flex: 1,
  },
  labTestName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  labTestCategory: {
    fontSize: 14,
    color: THEME.muted,
    marginBottom: 2,
  },
  labTestCode: {
    fontSize: 12,
    color: THEME.primary,
    marginBottom: 4,
  },
  labTestDescription: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 8,
  },
  providerInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  providerName: {
    fontSize: 12,
    fontWeight: "500",
    color: "#1F2937",
    marginRight: 8,
  },
  providerType: {
    fontSize: 10,
    color: THEME.primary,
    backgroundColor: "#F3E5F5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priceAndActions: {
    alignItems: "flex-end",
    justifyContent: "space-between",
  },
  price: {
    fontSize: 16,
    fontWeight: "600",
    color: THEME.primary,
    marginBottom: 8,
  },
  addButton: {
    backgroundColor: THEME.primary,
    borderRadius: 6,
    padding: 8,
    minWidth: 36,
    alignItems: "center",
  },
  addedContainer: {
    backgroundColor: "#F3E5F5",
    borderRadius: 6,
    padding: 8,
    minWidth: 36,
    alignItems: "center",
    marginLeft: 5,
  },
  addedText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.6,
  },
  locationText: {
    fontSize: 12,
    color: THEME.muted,
    marginBottom: 6,
    lineHeight: 16,
  },
  additionalInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  additionalInfoText: {
    fontSize: 11,
    color: THEME.muted,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
  },
  labTestIconText: {
    fontSize: 24,
  },
  noResultsEmoji: {
    fontSize: 32,
  },
  placeholderEmoji: {
    fontSize: 40,
  },
  emojiContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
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
  suggestionText: { 
    color: "#111827", 
    fontWeight: "500" 
  },
});
