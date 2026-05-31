import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  ScrollView,
  TextInput,
} from "react-native";
import { useNavigation } from '@react-navigation/native';
import MapView, {
  Marker,
  PROVIDER_GOOGLE,
  MapPressEvent,
} from "react-native-maps";
import {
  MapPin,
  Navigation,
  X,
  Home,
  Building,
  Briefcase,
  Star,
  Plus,
  Check,
} from "lucide-react-native";
import {
  ensureLocationPermission,
  getCurrentLocation,
  Location,
} from "../../AmbulanceModule/locationUtils";
import { GOOGLE_MAPS_API_KEY } from "@env";
import { AuthPost, AuthFetch, getAuthToken } from "../../Auth/Auth";
import { useSelector } from "react-redux";
import { RootState } from "../../Store";
import {
  getDeliveryAddresses,
  setActiveDeliveryAddress,
} from "./deliveryAddressApi";

const { width, height } = Dimensions.get("window");

// Default location (Hyderabad) as fallback
const DEFAULT_LOCATION = {
  latitude: 17.4475,
  longitude: 78.3762,
};

interface DeliveryAddress {
  id?: number;
  patient_id?: number;
  address_type: "HOME" | "OFFICE" | "WORK" | "OTHER";
  latitude: number;
  longitude: number;
  address: string;
  door_number?: string;
  landmark?: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface DeliveryAddressManagerProps {
  onAddressSelect?: (address: DeliveryAddress) => void;
  onClose?: () => void;
  selectedAddressId?: number | null;
  showAddNewButton?: boolean;
}

const DeliveryAddressManager: React.FC<DeliveryAddressManagerProps> = ({
  onAddressSelect,
  onClose,
  selectedAddressId,
  showAddNewButton = true,
}) => {
  const navigation = useNavigation();
  const dashboardCurrentUser = useSelector(
    (s: RootState) => s.dashboardCurrentUser,
  );
  const mapRef = useRef<MapView>(null);

  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(
    null,
  );

  const [addressText, setAddressText] = useState("");
  const [doorNumber, setDoorNumber] = useState("");
  const [landmark, setLandmark] = useState("");
  const [selectedType, setSelectedType] =
    useState<DeliveryAddress["address_type"]>("HOME");
  const [saving, setSaving] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [settingActive, setSettingActive] = useState(false);
  const patientId = useSelector((s: RootState) => s.patientId);

  useEffect(() => {
    fetchDeliveryAddresses();
    initializeLocation();

    // Keyboard listeners
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setKeyboardVisible(true),
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardVisible(false),
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  // Auto-focus on current location and mark it when ready
  useEffect(() => {
    if (currentLocation && mapRef.current && mapReady && showAddForm) {
      // Auto-mark current location if no location is selected
      if (!selectedLocation) {
        setSelectedLocation(currentLocation);
      }

      // Auto-focus map with smooth animation
      setTimeout(() => {
        mapRef.current?.animateToRegion(
          {
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.005, // Closer zoom for better visibility
            longitudeDelta: 0.005,
          },
          1000,
        ); // Smooth 1-second animation
      }, 300); // Reduced delay for faster response
    }
  }, [currentLocation, mapReady, showAddForm]);

  const initializeLocation = async () => {
    try {
      const hasPermission = await ensureLocationPermission();

      if (hasPermission) {
        const location = await getCurrentLocation();
        setCurrentLocation(location);
        setSelectedLocation(location);

        // Automatically get address from current location and set it
        const address = await getAddressFromCoordinates(
          location.latitude,
          location.longitude,
        );
        setAddressText(address);

        console.log("✅ Auto-captured current location and address:", {
          location,
          address,
        });
      } else {
        setCurrentLocation(DEFAULT_LOCATION);
        setSelectedLocation(DEFAULT_LOCATION);

        // Get address for default location
        const address = await getAddressFromCoordinates(
          DEFAULT_LOCATION.latitude,
          DEFAULT_LOCATION.longitude,
        );
        setAddressText(address);
      }
    } catch (error) {
      console.error("Error getting location:", error);
      setCurrentLocation(DEFAULT_LOCATION);
      setSelectedLocation(DEFAULT_LOCATION);

      // Get address for default location
      const address = await getAddressFromCoordinates(
        DEFAULT_LOCATION.latitude,
        DEFAULT_LOCATION.longitude,
      );
      setAddressText(address);
    }
  };

  const fetchDeliveryAddresses = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();

      if (!patientId) {
        throw new Error("Patient ID not found");
      }

      // API call to fetch delivery addresses
      const response = await getDeliveryAddresses(patientId);

      if (response && response) {
        setAddresses(response);
      }

      // If no addresses exist, show add form immediately
      if (!response || response?.length === 0) {
        setShowAddForm(true);
      }
    } catch (error) {
      console.error("Error fetching delivery addresses:2", error);
      // If API fails or no addresses exist, show add form
      setShowAddForm(true);
    } finally {
      setLoading(false);
    }
  };

  // Reverse geocoding: Convert coordinates to address
  const getAddressFromCoordinates = async (
    latitude: number,
    longitude: number,
  ): Promise<string> => {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === "OK" && data.results && data.results.length > 0) {
        return data.results[0].formatted_address;
      } else {
        return `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
      }
    } catch (error) {
      console.error("Error getting address from coordinates:", error);
      return `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
    }
  };

  const handleMapPress = async (event: MapPressEvent) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });

    // Get address from coordinates
    const address = await getAddressFromCoordinates(latitude, longitude);
    setAddressText(address);
  };

  const handleMarkerDragEnd = async (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setSelectedLocation({ latitude, longitude });

    // Get address from coordinates
    const address = await getAddressFromCoordinates(latitude, longitude);
    setAddressText(address);
  };

  const handleUseCurrentLocation = async () => {
    try {
      const location = await getCurrentLocation();
      setSelectedLocation(location);

      const address = await getAddressFromCoordinates(
        location.latitude,
        location.longitude,
      );
      setAddressText(address);

      // Center map on current location
      if (mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          },
          1000,
        );
      }
    } catch (error) {
      console.error("Error getting current location:", error);
      Alert.alert(
        "Error",
        "Failed to get your current location. Please try again.",
      );
    }
  };

  const handleSaveAddress = async () => {
    if (!selectedLocation || !addressText.trim()) {
      Alert.alert(
        "Missing Information",
        "Please select a location and enter address details.",
      );
      return;
    }

    try {
      setSaving(true);
      const token = await getAuthToken();

      if (!patientId) {
        throw new Error("Patient ID not found");
      }

      const newAddress = {
        address_type: selectedType,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        address: addressText.trim(),
        ...(doorNumber.trim() && { door_number: doorNumber.trim() }), // Only include if not empty
        ...(landmark.trim() && { landmark: landmark.trim() }), // Only include if not empty
      };

      console.log("📤 Sending payload to backend:", newAddress);

      const response = await AuthPost(
        `deliveryaddress/patient/${patientId}`,
        newAddress,
        token || undefined,
      );
      console.log("responsedeliveryadd", response);
      if (response && response.success) {
        setLandmark("");
        setDoorNumber("");
        setAddressText("")
        // Refresh addresses list
        await fetchDeliveryAddresses();
        setShowAddForm(false);

        console.log(response,"addressaddresponse")
        
        // If this is the first address and we have a callback, select it automatically
        if (onAddressSelect && response.data) {
          onAddressSelect(response.data);
        }

        // Automatically navigate back after successful save
        setTimeout(() => {
          const navState = navigation.getState();
          console.log("🔄 Navigation State:", navState);
          
          if (navState && navState.routes && navState.routes.length > 0) {
            const currentRoute = navState.routes[navState.index];
            const previousRoute = navState.index > 0 ? navState.routes[navState.index - 1] : null;
            
            console.log("📱 Current Route:", currentRoute?.name);
            console.log("⬅️ Previous Route:", previousRoute?.name || "No previous route");
            console.log("📍 Total Routes in Stack:", navState.routes.length);
            console.log("🎯 Routes Stack:", navState.routes.map(route => route.name));
          }
          
          console.log("⬅️ Going back to previous screen...");
          navigation.goBack();
        }, 500); // Small delay to allow UI updates
      } else {
        throw new Error("Failed to save address");
      }
    } catch (error) {
      console.error("Error saving address:", error);
      Alert.alert("Error", `${error}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddressSelect = async (address: DeliveryAddress) => {
    // If this is just selecting for callback (like in modal), use the address directly
    if (onAddressSelect && onClose) {
      onAddressSelect(address);
      onClose();
      return;
    }

    // Ask user if they want to set this address as active
    Alert.alert(
      "Set Active Address",
      `Do you want to set this ${address.address_type.toLowerCase()} address as your active delivery address?`,
      [
        {
          text: "Yes, Set Active",
          onPress: async () => {
            try {
              setSettingActive(true);

              if (!address.id || !patientId) {
                throw new Error("Address ID or Patient ID not found");
              }

              const success = await setActiveDeliveryAddress(
                address.id,
                patientId,
              );

              if (success) {
                // Refresh addresses to show updated active status
                await fetchDeliveryAddresses();
              } else {
                throw new Error("Failed to set active address");
              }
            } catch (error) {
              console.error("Error setting active address:", error);
              Alert.alert(
                "Error",
                "Failed to set address as active. Please try again.",
              );
            } finally {
              setSettingActive(false);
            }
          },
        },
        {
          text: "Cancel",
          style: "cancel",
        },
      ],
    );
  };

  const handleMapReady = () => {
    setMapReady(true);
    if (selectedLocation && mapRef.current) {
      // Auto-focus on current location with animation
      mapRef.current.animateToRegion(
        {
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          latitudeDelta: 0.005, // Closer zoom for better visibility
          longitudeDelta: 0.005,
        },
        1000,
      );
    }
  };

  const getAddressTypeIcon = (type: DeliveryAddress["address_type"]) => {
    switch (type) {
      case "HOME":
        return <Home size={20} color="#20D9B6" />;
      case "OFFICE":
        return <Building size={20} color="#20D9B6" />;
      case "WORK":
        return <Briefcase size={20} color="#20D9B6" />;
      default:
        return <MapPin size={20} color="#20D9B6" />;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D9B6" />
          <Text style={styles.loadingText}>Loading delivery addresses...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {!showAddForm ? (
          // Address List View
          <View style={styles.content}>
            <ScrollView
              style={styles.addressList}
              showsVerticalScrollIndicator={false}
            >
              {/* Sort addresses to show active one at the top */}
              {addresses
                .sort((a, b) => {
                  // Active addresses first, then non-active
                  if (a.is_active && !b.is_active) return -1;
                  if (!a.is_active && b.is_active) return 1;
                  return 0;
                })
                .map((address) => (
                  <TouchableOpacity
                    key={address.id}
                    style={[
                      styles.addressCard,
                      selectedAddressId === address.id &&
                        styles.selectedAddressCard,
                      address.is_active && styles.activeAddressCard,
                    ]}
                    onPress={() => handleAddressSelect(address)}
                    disabled={settingActive}
                  >
                    <View style={styles.addressCardHeader}>
                      <View style={styles.addressTypeContainer}>
                        {getAddressTypeIcon(address.address_type)}

                        <Text
                          style={[
                            styles.addressTypeText,
                            !!address.is_active && styles.activeAddressTypeText,
                          ]}
                        >
                          {address.address_type}
                        </Text>

                        {!!address.is_active && (
                          <Star size={16} color="#FFD700" fill="#FFD700" />
                        )}
                      </View>

                      {selectedAddressId === address.id ? (
                        <Check size={20} color="#20D9B6" />
                      ) : null}

                      {!!address.is_active && !selectedAddressId && (
                        <View style={styles.activeLabel}>
                          <Text style={styles.activeLabelText}>ACTIVE</Text>
                        </View>
                      )}
                    </View>

                    <Text
                      style={[
                        styles.addressText,
                        address.is_active && styles.activeAddressText,
                      ]}
                      numberOfLines={2}
                    >
                      {address.door_number ? `${address.door_number}, ` : ""}
                      {address.address}
                      {address.landmark ? ` (Near ${address.landmark})` : ""}
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            {showAddNewButton && (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => setShowAddForm(true)}
              >
                <Plus size={20} color="#fff" />
                <Text style={styles.addButtonText}>Add New Address</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          // Add Address Form View
          <View style={styles.content}>
            {/* Map View */}
            {!keyboardVisible && (
              <View style={styles.mapContainer}>
                <MapView
                  ref={mapRef}
                  provider={PROVIDER_GOOGLE}
                  style={styles.map}
                  initialRegion={{
                    latitude:
                      currentLocation?.latitude || DEFAULT_LOCATION.latitude,
                    longitude:
                      currentLocation?.longitude || DEFAULT_LOCATION.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  onMapReady={handleMapReady}
                  onPress={handleMapPress}
                  showsUserLocation={true}
                  showsMyLocationButton={false}
                >
                  {selectedLocation && (
                    <Marker
                      coordinate={selectedLocation}
                      title="Delivery Location"
                      description={addressText}
                      draggable
                      onDragEnd={handleMarkerDragEnd}
                    />
                  )}
                </MapView>

                {/* Map Controls */}
                <TouchableOpacity
                  style={styles.currentLocationButton}
                  onPress={handleUseCurrentLocation}
                >
                  <Navigation size={20} color="#20D9B6" />
                  <Text style={styles.currentLocationText}>
                    Use Current Location
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Form Container with Fixed Buttons */}
            <View
              style={[
                styles.formWrapper,
                keyboardVisible && styles.formWrapperExpanded,
              ]}
            >
              <ScrollView
                style={styles.formScrollView}
                contentContainerStyle={styles.formContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
              >
                <Text style={styles.formTitle}>Add Delivery Address</Text>

                {/* Address Type Selection */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Address Type</Text>
                  <View style={styles.typeSelector}>
                    {(["HOME", "OFFICE", "WORK", "OTHER"] as const).map(
                      (type) => (
                        <TouchableOpacity
                          key={type}
                          style={[
                            styles.typeButton,
                            selectedType === type && styles.selectedTypeButton,
                          ]}
                          onPress={() => setSelectedType(type)}
                        >
                          {getAddressTypeIcon(type)}
                          <Text
                            style={[
                              styles.typeButtonText,
                              selectedType === type &&
                                styles.selectedTypeButtonText,
                            ]}
                          >
                            {type}
                          </Text>
                        </TouchableOpacity>
                      ),
                    )}
                  </View>
                </View>

                {/* Address Text */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Address Details</Text>
                  <TextInput
                    style={styles.addressInput}
                    value={addressText}
                    onChangeText={setAddressText}
                    placeholder="Enter complete address..."
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                {/* Door Number */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>
                    Door Number / House Number
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    value={doorNumber}
                    onChangeText={setDoorNumber}
                    placeholder="e.g., 123, A-4, Building 5"
                  />
                </View>

                {/* Landmark */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Landmark (Optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={landmark}
                    onChangeText={setLandmark}
                    placeholder="e.g., Near Metro Station, Opposite Mall"
                  />
                </View>
              </ScrollView>

              {/* Fixed Action Buttons at Bottom */}
              <View style={styles.fixedButtonContainer}>
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    setShowAddForm(false);
                    setAddressText("");
                    setDoorNumber("");
                    setLandmark("");
                    setSelectedLocation(currentLocation);
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.saveButton,
                    saving && styles.saveButtonDisabled,
                  ]}
                  onPress={handleSaveAddress}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save Address</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {settingActive && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#20D9B6" />
            <Text style={styles.loadingOverlayText}>
              Setting active address...
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#20D9B6",
    fontWeight: "500",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  addressList: {
    flex: 1,
    padding: 16,
  },
  addressCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  selectedAddressCard: {
    borderColor: "#20D9B6",
    borderWidth: 2,
  },
  activeAddressCard: {
    backgroundColor: "#F0FDF4",
    borderColor: "#22C55E",
    borderWidth: 2,
    shadowColor: "#22C55E",
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  addressCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  addressTypeContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  addressTypeText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#20D9B6",
    marginLeft: 8,
  },
  activeAddressTypeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#22C55E",
    marginLeft: 8,
  },
  addressText: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  activeAddressText: {
    fontSize: 14,
    color: "#333",
    lineHeight: 20,
    fontWeight: "500",
  },
  activeLabel: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeLabelText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "bold",
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#20D9B6",
    margin: 16,
    paddingVertical: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: "#20D9B6",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  addButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 8,
  },
  mapContainer: {
    height: Math.min(height * 0.4, 350), // Responsive height with max limit
    position: "relative",
    borderRadius: 12,
    overflow: "hidden",
    margin: 16,
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  map: {
    flex: 1,
  },
  currentLocationButton: {
    position: "absolute",
    bottom: 16,
    right: 16,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    flexDirection: "row",
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  currentLocationText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#20D9B6",
    marginLeft: 6,
  },
  formWrapper: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flex: 1,
    maxHeight: height * 0.6, // Fixed height
    flexDirection: "column",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 8,
  },
  formWrapperExpanded: {
    maxHeight: height * 0.8, // Expanded for keyboard
  },
  formScrollView: {
    flex: 1, // Take available space above buttons
  },
  formContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  fixedButtonContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    gap: 12,
    paddingBottom: Platform.select({ ios: 30, android: 12 }), // Safe area padding for iOS
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  typeSelector: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  typeButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  selectedTypeButton: {
    backgroundColor: "#20D9B6",
    borderColor: "#20D9B6",
  },
  typeButtonText: {
    fontSize: 12,
    color: "#666",
    marginLeft: 6,
    fontWeight: "500",
  },
  selectedTypeButtonText: {
    color: "#fff",
  },
  addressInput: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#333",
    backgroundColor: "#fff",
    minHeight: 80,
    maxHeight: 100,
    textAlignVertical: "top",
  },
  textInput: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#333",
    backgroundColor: "#fff",
    height: 45,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    alignItems: "center",
  },
  cancelButtonText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
  },
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#20D9B6",
    alignItems: "center",
  },
  saveButtonDisabled: {
    backgroundColor: "#ccc",
  },
  saveButtonText: {
    fontSize: 16,
    color: "#fff",
    fontWeight: "bold",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  loadingOverlayText: {
    marginTop: 16,
    fontSize: 16,
    color: "#fff",
    fontWeight: "500",
  },
});

export default DeliveryAddressManager;
