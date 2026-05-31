import React, { use, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Animated,
  Dimensions,
  Platform,
  Easing,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  ScrollView,
  Modal,
  ToastAndroid,
} from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { ArrowLeft, Ambulance, Phone, X, MapPin, ChevronDown, ChevronUp } from "lucide-react-native";
import { useSocket } from "../../socket/useSocket";
import { RootStackParamList } from "../../Routing/NavigationTypes";
import { getCurrentLocation, ensureLocationPermission } from "./locationUtils";
import { AuthPost } from "../Auth/Auth";
import { useSelector } from "react-redux";
import { RootState } from "../Store";

const { width, height } = Dimensions.get("window");

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type SOSSearchRouteParams = {
  SOSSearch: {
    bookingID?: number;
    pickupLocation?: {
      latitude: number;
      longitude: number;
      address: string;
    };
  };
};

type SOSSearchRouteProp = RouteProp<SOSSearchRouteParams, "SOSSearch">;

const SOSSearchScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<SOSSearchRouteProp>();
  const { socket } = useSocket();
  const mapRef = useRef<MapView>(null);
  const dashboardCurrentUser = useSelector(
    (s: RootState) => s.dashboardCurrentUser
  );

  // Generate nearby ambulances based on driver count
  const generateNearbyAmbulances = (centerLat: number, centerLng: number, count: number) => {
    const ambulances = [];
    const radius = 0.015; // ~1.5km radius
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const distance = radius * (0.4 + Math.random() * 0.6);
      
      ambulances.push({
        id: i + 1,
        latitude: centerLat + distance * Math.cos(angle),
        longitude: centerLng + distance * Math.sin(angle),
        name: `Ambulance ${i + 1}`,
      });
    }
    
    return ambulances;
  };

  const [searchStatus, setSearchStatus] = useState<
    "searching" | "accepted" | "cancelled" | "no_drivers"
  >("searching");
  const [driversNotified, setDriversNotified] = useState(0);
  const [nearbyAmbulances, setNearbyAmbulances] = useState<any[]>([]);
  const [searchTime, setSearchTime] = useState(0);
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [markerPosition, setMarkerPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isCardExpanded, setIsCardExpanded] = useState(true);

  // Toast state for iOS
  const [toastMessage, setToastMessage] = useState<string>('');
  const toastOpacity = useRef(new Animated.Value(0)).current;

  // Show toast notification
  const showToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      setToastMessage(message);
      Animated.sequence([
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.delay(2000),
        Animated.timing(toastOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start(() => setToastMessage(''));
    }
  };

  // Get route params with defaults
  const bookingID = route.params?.bookingID;
  const pickupLocation = route.params?.pickupLocation;

  // Animation values for pulsing waves - 4 waves for smooth effect
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;
  const wave4 = useRef(new Animated.Value(0)).current;

  const notifyDrivers = async () => {
    try {
        const patientID = dashboardCurrentUser?.id;
      if (!currentLocation || !patientID) return;

      const payload = {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        fromAddress: pickupLocation?.address || "",
      };

      const response = await AuthPost(
        `ambulance/patient/sosBooking?patientID=${patientID}`,
          payload,
      );
      console.log("Response from notifying drivers:", response);
      if (!response?.hospitals) {
        throw new Error("Failed to notify drivers");
      }

      const data = response.hospitals;
      const driversFound = response?.driversfound || 0;
      setDriversNotified(driversFound);
      
      // Generate ambulance markers based on drivers found
      if (driversFound > 0 && currentLocation) {
        const ambulances = generateNearbyAmbulances(
          currentLocation.latitude,
          currentLocation.longitude,
          driversFound
        );
        setNearbyAmbulances(ambulances);
      }
      
      // Set booking id if provided
      if (response.bookingID) {
        // update local bookingID variable not possible (route param), but we can keep it in state if needed
        // optional: show toast or update UI
        console.log('SOS bookingID:', response.bookingID);
      }
      console.log("Drivers notified successfully:", data);
    } catch (error) {
      console.log("Error notifying drivers:", error);
    }
  };

  useEffect(() => {
    if (!currentLocation) return;
    notifyDrivers();
  }, [currentLocation]);

  // Initialize location
  useEffect(() => {
    initLocation();
  }, []);

  const initLocation = async () => {
    try {
      setLoading(true);

      if (pickupLocation) {
        setCurrentLocation({
          latitude: pickupLocation.latitude,
          longitude: pickupLocation.longitude,
        });
      } else {
        const hasPermission = await ensureLocationPermission();
        if (hasPermission) {
          const location = await getCurrentLocation();
          setCurrentLocation({
            latitude: location.latitude,
            longitude: location.longitude,
          });
        }
      }

      setLoading(false);
    } catch (error) {
      console.error("Error getting location:", error);
      setLoading(false);
    }
  };

  // Search timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSearchTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Start wave animations
  useEffect(() => {
    startWaveAnimation(wave1, 0);
    startWaveAnimation(wave2, 600);
    startWaveAnimation(wave3, 1200);
    startWaveAnimation(wave4, 1800);
  }, []);

  // Socket listeners for booking status
  useEffect(() => {
    if (!socket) return;

    const handleBookingStatus = (data: any) => {
      console.log("📊 SOS Booking_Status received:", data);

      if (!data || !data.status) return;

      const status = data.status.toLowerCase();

      switch (status) {
        case "searching":
          setSearchStatus("searching");
          break;
        case "accepted":
          setSearchStatus("accepted");
          // Navigate to ActiveRide screen - destination selection will be handled there
          setTimeout(() => {
            navigation.replace("AmbulanceModule", { 
              screen: "ActiveRide"
            });
          }, 1000);
          break;
        case "cancel":
        case "cancelled":
          setSearchStatus("cancelled");
          navigation.goBack();
          break;
        case "nodriversfound":
        case "no_drivers_found":
          setSearchStatus("no_drivers");
          showToast("No Drivers Available");
          setTimeout(() => navigation.goBack(), 2000);
          break;
      }
    };

    socket.on("Booking_Status", handleBookingStatus);

    return () => {
      socket.off("Booking_Status", handleBookingStatus);
    };
  }, [socket, navigation]);

  const startWaveAnimation = (animValue: Animated.Value, delay: number) => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(animValue, {
          toValue: 1,
          duration: 2400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(animValue, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const updateMarkerPosition = async () => {
    if (mapRef.current && currentLocation) {
      try {
        const point = await mapRef.current.pointForCoordinate({
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        });
        if (
          point &&
          typeof point.x === "number" &&
          typeof point.y === "number"
        ) {
          setMarkerPosition(point);
        }
      } catch (error) {
        console.error("Error getting marker position:", error);
      }
    }
  };

  const formatSearchTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleCall108 = () => {
    Linking.openURL("tel:108");
  };

  const handleBack = () => {
    navigation.goBack();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#20D9B6" />
          <Text style={styles.loadingText}>Getting your location...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Emergency SOS</Text>
        <TouchableOpacity onPress={handleCall108} style={styles.callButton}>
          <Phone size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Map View */}
      {currentLocation && (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={{
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
          showsUserLocation={false}
          showsTraffic={true}
          onMapReady={() => {
            setTimeout(updateMarkerPosition, 500);
          }}
          onRegionChangeComplete={updateMarkerPosition}
        >
          {/* Current Location Marker */}
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude,
            }}
            title="Your Location"
            description={pickupLocation?.address || "Current Location"}
          >
            <View style={styles.markerContainer}>
              <View style={styles.markerDot}>
                <MapPin size={20} color="#fff" />
              </View>
            </View>
          </Marker>

          {/* Nearby Ambulance Markers - Show based on drivers found from backend */}
          {nearbyAmbulances.map((ambulance) => (
            <Marker
              key={ambulance.id}
              coordinate={{
                latitude: ambulance.latitude,
                longitude: ambulance.longitude,
              }}
              title={ambulance.name}
            >
              <View style={styles.ambulanceMarker}>
                <Text style={styles.ambulanceEmoji}>🚑</Text>
              </View>
            </Marker>
          ))}
        </MapView>
      )}

      {/* Animated Waves Overlay - Centered on Marker */}
      {markerPosition && (
        <View
          style={[
            styles.wavesContainer,
            {
              top: markerPosition.y,
              left: markerPosition.x,
            },
          ]}
          pointerEvents="none"
        >
          {/* Wave 1 */}
          <Animated.View
            style={[
              styles.wave,
              {
                transform: [
                  {
                    scale: wave1.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 4.5],
                    }),
                  },
                ],
                opacity: wave1.interpolate({
                  inputRange: [0, 0.3, 0.7, 1],
                  outputRange: [0, 0.6, 0.3, 0],
                }),
              },
            ]}
          />
          {/* Wave 2 */}
          <Animated.View
            style={[
              styles.wave,
              {
                transform: [
                  {
                    scale: wave2.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 4.5],
                    }),
                  },
                ],
                opacity: wave2.interpolate({
                  inputRange: [0, 0.3, 0.7, 1],
                  outputRange: [0, 0.55, 0.25, 0],
                }),
              },
            ]}
          />
          {/* Wave 3 */}
          <Animated.View
            style={[
              styles.wave,
              {
                transform: [
                  {
                    scale: wave3.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 4.5],
                    }),
                  },
                ],
                opacity: wave3.interpolate({
                  inputRange: [0, 0.3, 0.7, 1],
                  outputRange: [0, 0.5, 0.2, 0],
                }),
              },
            ]}
          />
          {/* Wave 4 */}
          <Animated.View
            style={[
              styles.wave,
              {
                transform: [
                  {
                    scale: wave4.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.5, 4.5],
                    }),
                  },
                ],
                opacity: wave4.interpolate({
                  inputRange: [0, 0.3, 0.7, 1],
                  outputRange: [0, 0.45, 0.15, 0],
                }),
              },
            ]}
          />
        </View>
      )}

      {/* Bottom Card */}
      <View style={styles.bottomCard}>
        {/* Collapsible Header */}
        <TouchableOpacity 
          style={styles.cardHeader}
          onPress={() => setIsCardExpanded(!isCardExpanded)}
          activeOpacity={0.7}
        >
          <View style={styles.cardHeaderLeft}>
            <View style={styles.pulsingDot} />
            <Text style={styles.cardHeaderTitle}>
              {searchStatus === "searching"
                ? "Searching for Ambulance..."
                : searchStatus === "accepted"
                ? "Driver Found!"
                : "Processing..."}
            </Text>
          </View>
          {isCardExpanded ? (
            <ChevronUp size={24} color="#6B7280" />
          ) : (
            <ChevronDown size={24} color="#6B7280" />
          )}
        </TouchableOpacity>

        {/* Collapsed summary */}
        {!isCardExpanded && (
          <View style={styles.collapsedSummary}>
            <Text style={styles.collapsedText}>
              {formatSearchTime(searchTime)} • {driversNotified} drivers notified
            </Text>
          </View>
        )}

        {/* Expanded Content */}
        {isCardExpanded && (
          <>
        {/* Search Info */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{formatSearchTime(searchTime)}</Text>
            <Text style={styles.infoLabel}>Search Time</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Text style={styles.infoValue}>{driversNotified}</Text>
            <Text style={styles.infoLabel}>Drivers Notified</Text>
          </View>
        </View>

        {/* Booking ID */}
        {bookingID && (
          <View style={styles.bookingIdRow}>
            <Text style={styles.bookingIdLabel}>Booking ID:</Text>
            <Text style={styles.bookingIdValue}>#{bookingID}</Text>
          </View>
        )}

        {/* Location (pickup) */}
        {pickupLocation?.address && (
          <View style={styles.locationRow}>
            <MapPin size={16} color="#20D9B6" />
            <Text style={styles.locationText} numberOfLines={2}>
              {pickupLocation.address}
            </Text>
          </View>
        )}

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.call108Button}
                onPress={handleCall108}
              >
                <Phone size={18} color="#fff" />
                <Text style={styles.call108Text}>Call 108</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
                <X size={18} color="#EF4444" />
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {/* iOS Toast */}
      {Platform.OS === 'ios' && toastMessage !== '' && (
        <Animated.View style={[styles.toastContainer, { opacity: toastOpacity }]}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}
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
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6B7280",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#20D9B6",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#fff",
  },
  callButton: {
    padding: 8,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  markerDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#20D9B6",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#fff",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  ambulanceMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  ambulanceEmoji: {
    fontSize: 24,
  },
  wavesContainer: {
    position: "absolute",
    width: 0,
    height: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  wave: {
    position: "absolute",
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(32, 217, 182, 0.4)",
  },
  bottomCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  collapsedSummary: {
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  collapsedText: {
    fontSize: 13,
    color: '#6B7280',
  },
  statusCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#20D9B6",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  pulsingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#20D9B6",
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1F2937",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    paddingVertical: 16,
    marginBottom: 16,
  },
  infoItem: {
    alignItems: "center",
    flex: 1,
  },
  infoValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#20D9B6",
  },
  infoLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  infoDivider: {
    width: 1,
    height: 40,
    backgroundColor: "#E5E7EB",
  },
  bookingIdRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  bookingIdLabel: {
    fontSize: 14,
    color: "#6B7280",
    marginRight: 8,
  },
  bookingIdValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  locationText: {
    flex: 1,
    fontSize: 13,
    color: "#4B5563",
    marginLeft: 8,
    lineHeight: 18,
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  call108Button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#20D9B6",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  call108Text: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#fff",
  },
  cancelButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 8,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#EF4444",
  },
  /* Hospital list modal styles */
  hospitalListOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hospitalListCard: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  hospitalListTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  closeIconButton: {
    padding: 4,
  },
  hospitalListScroll: {
    maxHeight: '100%',
  },
  hospitalListContent: {
    marginBottom: 12,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  noHospitalsText: {
    color: '#6B7280',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  noHospitalsSubtext: {
    color: '#9CA3AF',
    textAlign: 'center',
    fontSize: 14,
    marginTop: 8,
  },
  hospitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#fff',
  },
  hospitalRowLast: {
    borderBottomWidth: 0,
  },
  hospitalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  hospitalInfo: {
    flex: 1,
  },
  hospitalName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  hospitalAddress: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
    lineHeight: 16,
  },
  closeListButton: {
    alignSelf: 'flex-end',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  closeListText: {
    fontSize: 14,
    color: '#20D9B6',
    fontWeight: '700',
  },
  /* Destination selector styles */
  destinationCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  destinationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  destinationHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  destinationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginLeft: 8,
  },

  selectedHospitalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#20D9B6',
  },
  selectedHospitalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  selectedHospitalInfo: {
    flex: 1,
  },
  selectedHospitalName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  selectedHospitalAddress: {
    fontSize: 12,
    color: '#6B7280',
  },
  changeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F0FDF4',
    borderRadius: 6,
    marginLeft: 8,
  },
  changeButtonText: {
    color: '#20D9B6',
    fontWeight: '700',
    fontSize: 13,
  },
  selectDestinationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    borderWidth: 2,
    borderColor: '#20D9B6',
    borderStyle: 'dashed',
  },
  selectDestinationContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectDestinationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#20D9B6',
    marginLeft: 12,
  },
  selectDestinationArrow: {
    fontSize: 28,
    color: '#20D9B6',
    fontWeight: '300',
  },
  // Toast styles for iOS
  toastContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default SOSSearchScreen;
