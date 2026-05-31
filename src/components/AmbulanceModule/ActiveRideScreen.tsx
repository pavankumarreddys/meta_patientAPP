import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Linking,
  Dimensions,
  ActivityIndicator,
  Animated,
  Modal,
  Alert,
} from "react-native";
import Toast from "react-native-toast-message";

import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from "react-native-maps";
import MapViewDirections from "react-native-maps-directions";
import { GOOGLE_MAPS_API_KEY } from "@env";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSelector } from "react-redux";
import { useSocket } from "../../socket/useSocket";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  Ambulance,
  MapPin,
  Navigation,
  Phone,
  Clock,
  User,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react-native";
import { RootStackParamList } from "../../Routing/NavigationTypes";
import { RootState } from "../Store";
import { apiRequest, AuthPost } from "../Auth/Auth";

const { width, height } = Dimensions.get("window");

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type ActiveRideRouteParams = {
  ActiveRide: {
    selectedDestination?: {
      latitude: number;
      longitude: number;
      address: string;
      name: string;
    };
  };
};

type ActiveRideRouteProp = RouteProp<ActiveRideRouteParams, "ActiveRide">;

const ActiveRideScreen = () => {
  const { socket } = useSocket();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<ActiveRideRouteProp>();
  const dashboardCurrentUser = useSelector(
    (s: RootState) => s.dashboardCurrentUser
  );

  const [hasActiveRide, setHasActiveRide] = useState(false);
  const [activeBookingData, setActiveBookingData] = useState<any>(null); // From API
  const [liveRideData, setLiveRideData] = useState<any>(null); // From socket
  const [loading, setLoading] = useState(true);
  const [isCardExpanded, setIsCardExpanded] = useState(false);
  const [otpFromSocket, setOtpFromSocket] = useState<string | null>(null);

  // Destination selection state
  const [selectedDestination, setSelectedDestination] = useState<any | null>(
    null
  );
  const [showDestinationModal, setShowDestinationModal] = useState(false);
  const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [confirmingDestination, setConfirmingDestination] = useState(false);
  const [destinationSetByDriver, setDestinationSetByDriver] = useState(false);
  const [showFallbackRoute, setShowFallbackRoute] = useState(false);

  // Animation refs for smooth ambulance movement
  const ambulanceLatAnim = useRef(new Animated.Value(0)).current;
  const ambulanceLngAnim = useRef(new Animated.Value(0)).current;
  const mapRef = useRef<MapView>(null);
  const isFetchingRef = useRef(false); // Prevent duplicate API calls
  const isMountedRef = useRef(true); // Track component mount status

  // Parse and validate coordinates with fallback to 0
  const parseCoordinate = (value: any): number => {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Fetch active booking on component mount
  useEffect(() => {
    console.log("🔄 ActiveRideScreen mounted");
    isMountedRef.current = true;
    fetchActiveBooking();

    return () => {
      console.log("🔄 ActiveRideScreen unmounted");
      isMountedRef.current = false;
    };
  }, []); // Empty dependency array - run only once on mount

  const fetchActiveBooking = async () => {
    // Prevent duplicate calls
    if (isFetchingRef.current) {
      console.log("⏸️ Already fetching, skipping duplicate call");
      return;
    }

    // Check if component is still mounted
    if (!isMountedRef.current) {
      console.log("⏸️ Component unmounted, skipping fetch");
      return;
    }

    try {
      isFetchingRef.current = true;
      setLoading(true);
      const token = await AsyncStorage.getItem("authToken");
      const patientID = dashboardCurrentUser.id;

      console.log("Fetching active booking for patientID:", patientID);

      if (!patientID) {
        console.log("No patient ID available");
        if (isMountedRef.current) {
          setLoading(false);
        }
        isFetchingRef.current = false;
        return;
      }

      const response: any = await apiRequest(
        `/ambulance/patient/activeBookingDetails?patientID=${patientID}`
      );

      console.log("activeBooking API response:", response);

      // Only update state if component is still mounted
      if (!isMountedRef.current) {
        console.log("⏸️ Component unmounted during fetch, ignoring response");
        return;
      }

      // Check if we have an active ride based on API response structure
      if (response && response.bookingID && response.status) {
        setHasActiveRide(true);
        setActiveBookingData(response);
        console.log(
          "✅ Active ride confirmed from API, waiting for socket data..."
        );
        // Keep loading=true, will be set to false when socket data arrives
      } else {
        setHasActiveRide(false);
        setActiveBookingData(null);
        setLoading(false);
        console.log("❌ No active ride found");
      }
    } catch (error) {
      console.error("Error fetching active booking:", error);
      if (isMountedRef.current) {
        setHasActiveRide(false);
        setActiveBookingData(null);
        setLoading(false);
      }
    } finally {
      isFetchingRef.current = false;
    }
  };

  // Animate ambulance marker position smoothly
  useEffect(() => {
    if (liveRideData?.ambulanceLiveLocation) {
      const newLat = parseCoordinate(
        liveRideData.ambulanceLiveLocation.latitude
      );
      const newLng = parseCoordinate(
        liveRideData.ambulanceLiveLocation.longitude
      );

      if (newLat !== 0 && newLng !== 0) {
        // Smooth animation over 2 seconds
        Animated.parallel([
          Animated.timing(ambulanceLatAnim, {
            toValue: newLat,
            duration: 2000,
            useNativeDriver: false,
          }),
          Animated.timing(ambulanceLngAnim, {
            toValue: newLng,
            duration: 2000,
            useNativeDriver: false,
          }),
        ]).start();
      }
    }
  }, [liveRideData?.ambulanceLiveLocation]);

  // Listen to AMBULANCE_LIVE_LOCATION socket for real-time data
  useEffect(() => {
    if (!socket) return;

    const handleAmbulanceLiveLocation = (data: any) => {
      console.log(
        "🚑 AMBULANCE_LIVE_LOCATION received in ActiveRideScreen:",
        data
      );

      if (data && data.bookingStatus) {
        setLiveRideData(data);
        // Only set loading to false when we have complete data AND we're currently loading
        setLoading((prevLoading) => {
          if (prevLoading) {
            console.log("✅ Live ride data received, setting loading to false");
            return false;
          }
          return prevLoading; // Don't change if already false
        });

        // Fallback: Set OTP from AMBULANCE_LIVE_LOCATION only if not already set from booking_otp
        if (!otpFromSocket && data.otp) {
          console.log(
            "📱 OTP from AMBULANCE_LIVE_LOCATION (fallback):",
            data.otp
          );
          setOtpFromSocket(data.otp);
        }
      }
    };

    const handleBookingOTP = (data: any) => {
      console.log("🔐 booking_otp received in ActiveRideScreen:", data);

      if (data && data.otp) {
        console.log("✅ OTP from booking_otp (primary):", data.otp);
        setOtpFromSocket(data.otp);
      }
    };

    const handleRideComplete = () => {
      console.log("✅ RIDE_COMPLETE received");
      setHasActiveRide(false);
      setActiveBookingData(null);
      setLiveRideData(null);
      setLoading(false);
      setOtpFromSocket(null);
    };

    const handleRideCancel = () => {
      console.log("❌ RIDE_CANCEL received");
      setHasActiveRide(false);
      setActiveBookingData(null);
      setLiveRideData(null);
      setLoading(false);
      setOtpFromSocket(null);
    };

    const handleBookingStatus = (data: any) => {
      console.log("📊 Booking_Status received in ActiveRideScreen:", data);

      if (!data || !data.status) return;

      const status = data.status.toLowerCase();

      switch (status) {
        case "completed":
        case "complete":
          console.log("✅ Ride completed via Booking_Status");
          setHasActiveRide(false);
          setActiveBookingData(null);
          setLiveRideData(null);
          setLoading(false);
          setOtpFromSocket(null);
          Toast.show({
            type: 'success',
            text1: 'Ride Completed',
            text2: 'Your ambulance ride has been completed successfully.',
            position: 'top'
          });
          break;
        case "cancel":
        case "cancelled":
          console.log("❌ Ride cancelled via Booking_Status");
          setHasActiveRide(false);
          setActiveBookingData(null);
          setLiveRideData(null);
          setLoading(false);
          setOtpFromSocket(null);
          Toast.show({
            type: 'error',
            text1: 'Ride Cancelled',
            text2: 'Your ambulance ride has been cancelled.',
            position: 'top'
          });
          break;
        case "in_progress":
        case "inprogress":
          console.log("🚑 Ride in progress via Booking_Status");
          if (liveRideData) {
            setLiveRideData({
              ...liveRideData,
              bookingStatus: "in_progress"
            });
          }
          break;
        case "accepted":
          console.log("✅ Ride accepted via Booking_Status");
          if (liveRideData) {
            setLiveRideData({
              ...liveRideData,
              bookingStatus: "accepted"
            });
          }
          break;
      }
    };

    const handleSOSDestinationUpdate = (socketData: any) => {
      console.log("🏥 SOS_DESTINATION_UPDATE received in ActiveRideScreen:", JSON.stringify(socketData, null, 2));

      if (!socketData || !socketData.data) {
        console.log("❌ socketData or socketData.data is null or undefined");
        return;
      }
      
      const data = socketData.data;
      
      console.log("🏥 Extracted data:", JSON.stringify(data, null, 2));
      console.log("🏥 Type of data:", typeof data);
      console.log("🏥 Keys in data:", Object.keys(data));
      console.log("🏥 latitude:", data.latitude);
      console.log("🏥 longitude:", data.longitude);
      console.log("🏥 address:", data.address);
      console.log("🏥 bookingID:", data.bookingID);

      // Driver has selected a destination
      if (data.latitude && data.longitude && data.address) {
        console.log("✅ Enter SOS_DESTINATION_UPDATE - creating destination object")
        
        const driverSelectedDestination = {
          latitude: parseFloat(data.latitude),
          longitude: parseFloat(data.longitude),
          address: data.address,
          name: data.name || data.address.split(',')[0].trim() || 'Hospital Destination',
        };

        console.log("✅ Driver selected destination:", JSON.stringify(driverSelectedDestination, null, 2));
        
        setSelectedDestination(driverSelectedDestination);
        setDestinationSetByDriver(true);
        
        // Update live ride data with the new destination
        if (liveRideData) {
          setLiveRideData({
            ...liveRideData,
            patientLocation: {
              ...liveRideData.patientLocation,
              dropLatitude: driverSelectedDestination.latitude,
              dropLongitude: driverSelectedDestination.longitude,
              toAddress: driverSelectedDestination.address,
            }
          });
          console.log("✅ Updated liveRideData with new destination");
        } else {
          console.log("⚠️ liveRideData is null, cannot update");
        }

        Toast.show({
          type: 'info',
          text1: 'Destination Updated',
          text2: `Driver has set destination: ${driverSelectedDestination.name}`,
          position: 'top',
          visibilityTime: 4000,
        });

        // Close modal if it's open
        setShowDestinationModal(false);
      } else {
        console.log("❌ Missing required fields:");
        console.log("   - latitude exists:", !!data.latitude, "value:", data.latitude);
        console.log("   - longitude exists:", !!data.longitude, "value:", data.longitude);
        console.log("   - address exists:", !!data.address, "value:", data.address);
      }
    };

    socket.on("booking_otp", handleBookingOTP);
    socket.on("AMBULANCE_LIVE_LOCATION", handleAmbulanceLiveLocation);
    socket.on("RIDE_COMPLETE", handleRideComplete);
    socket.on("RIDE_CANCEL", handleRideCancel);
    socket.on("Booking_Status", handleBookingStatus);
    socket.on("SOS_DESTINATION_UPDATE", handleSOSDestinationUpdate);

    return () => {
      socket.off("booking_otp", handleBookingOTP);
      socket.off("AMBULANCE_LIVE_LOCATION", handleAmbulanceLiveLocation);
      socket.off("RIDE_COMPLETE", handleRideComplete);
      socket.off("RIDE_CANCEL", handleRideCancel);
      socket.off("Booking_Status", handleBookingStatus);
      socket.off("SOS_DESTINATION_UPDATE", handleSOSDestinationUpdate);
    };
  }, [socket, otpFromSocket]);

  const handleCallDriver = () => {
    const phone = liveRideData?.driver?.phone;
    if (phone) {
      const telUrl = `tel:${phone}`;
      Linking.canOpenURL(telUrl)
        .then((supported) => {
          if (supported) {
            Linking.openURL(telUrl);
          }
        })
        .catch((err) => console.error("Error making call:", err));
    }
  };

  const handleSelectDestination = (hospital: any) => {
    console.log("📍 Destination selected:", hospital);
    setSelectedDestination(hospital);
    setShowDestinationModal(false);

    // Animate map to show the selected destination
    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: hospital.latitude,
          longitude: hospital.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        800
      );
    }
  };

  // Fetch nearby hospitals when modal opens
  const fetchNearbyHospitals = async () => {
    if (loadingHospitals || nearbyHospitals.length > 0) {
      // Don't fetch if already loading or already have hospitals
      return;
    }

    if (!activeBookingData?.bookingID) {
      console.warn("⚠️ No booking ID available to fetch hospitals");
      return;
    }

    try {
      setLoadingHospitals(true);
      console.log(
        "🏥 Fetching nearby hospitals for booking:",
        activeBookingData.bookingID
      );

      const response: any = await apiRequest(
        `/ambulance/sosNearbyHospitals/${activeBookingData.bookingID}`
      );

      console.log("🏥 Nearby hospitals response:", response);

      if (response && response.hospitals && Array.isArray(response.hospitals)) {
        setNearbyHospitals(response.hospitals);
        console.log(`✅ Loaded ${response.hospitals.length} nearby hospitals`);
      } else {
        console.warn("⚠️ No hospitals found in response");
        setNearbyHospitals([]);
      }
    } catch (error) {
      console.error("❌ Error fetching nearby hospitals:", error);
      setNearbyHospitals([]);
    } finally {
      setLoadingHospitals(false);
    }
  };

  // Fetch hospitals when modal opens
  const handleOpenDestinationModal = () => {
    setShowDestinationModal(true);
    fetchNearbyHospitals();
  };

  // Confirm and send destination to backend
  const handleConfirmDestination = () => {
    if (!selectedDestination) {
      console.warn("⚠️ No destination selected");
      return;
    }

    Alert.alert(
      "Confirm Destination",
      `Do you want to set "${selectedDestination.name}" as your destination?`,
      [
        {
          text: "No",
          style: "cancel",
        },
        {
          text: "Yes, Confirm",
          onPress: async () => {
            await sendDestinationToBackend();
          },
        },
      ],
      { cancelable: true }
    );
  };

  // Send selected destination to backend
  const sendDestinationToBackend = async () => {
    if (!selectedDestination || !activeBookingData?.bookingID) {
      console.warn("⚠️ Missing destination or booking ID");
      return;
    }

    try {
      setConfirmingDestination(true);
      console.log("📍 Sending destination to backend...");

      const payload = {
        latitude: selectedDestination.latitude,
        longitude: selectedDestination.longitude,
        address: selectedDestination.address,
      };

      console.log("📍 Payload:", payload);

      const response: any = await AuthPost(
        `ambulance/sosBooking/${activeBookingData.bookingID}/selectDestination`,
        payload
      );

      console.log("✅ Destination confirmed response:", response);

      Toast.show({
        type: "success",
        text1: "Success",
        text2: "Hospital destination has been sent to the driver!",
        position: "top",
      });
    } catch (error) {
      console.error("❌ Error confirming destination:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to send destination. Please try again.",
        position: "top",
      });
    } finally {
      setConfirmingDestination(false);
    }
  };

  // Show loading while checking for active rides or waiting for complete data
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Navigation size={32} color="#20D9B6" />
          <Text style={styles.headerTitle}>Active Ride</Text>
        </View>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ambulance size={64} color="#20D9B6" />
          </View>
          {hasActiveRide && (
            <Text style={styles.emptyTitle}>Active Trip Found!</Text>
          )}
          <ActivityIndicator
            size="large"
            color="#20D9B6"
            style={{ marginVertical: 16 }}
          />
          <Text style={styles.emptyDescription}>
            {hasActiveRide
              ? "Connecting to live tracking...\nWaiting for ambulance location data"
              : "Checking for active rides..."}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Show no active ride if API returned no data (only after loading is complete)
  if (!hasActiveRide || !activeBookingData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Navigation size={32} color="#20D9B6" />
          <Text style={styles.headerTitle}>Active Ride</Text>
        </View>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ambulance size={64} color="#D1D5DB" />
          </View>
          <Text style={styles.emptyTitle}>No Active Ride</Text>
          <Text style={styles.emptyDescription}>
            You don't have any active ambulance rides at the moment.
          </Text>
          <TouchableOpacity
            style={styles.bookButton}
            onPress={() =>
              navigation.navigate("AmbulanceModule", { screen: "Location" })
            }
          >
            <Ambulance size={20} color="#fff" />
            <Text style={styles.bookButtonText}>Book Ambulance</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Safety check: If we don't have liveRideData yet, this shouldn't happen
  // because loading should be true, but just in case
  if (!liveRideData) {
    console.warn("⚠️ Unexpected state: No liveRideData but loading is false");
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Navigation size={32} color="#20D9B6" />
          <Text style={styles.headerTitle}>Active Ride</Text>
        </View>
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#20D9B6" />
          <Text style={[styles.emptyDescription, { marginTop: 16 }]}>
            Loading ride details...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Extract data from socket ONLY (100% socket data)
  const driver = liveRideData?.driver || {
    firstName: "Driver",
    lastName: "",
    phone: "N/A",
  };

  const ambulance = liveRideData?.ambulance || {
    name: "Ambulance",
    number: "N/A",
  };

  const patientLocation = {
    pickupLatitude: parseCoordinate(
      liveRideData?.patientLocation?.pickupLatitude
    ),
    pickupLongitude: parseCoordinate(
      liveRideData?.patientLocation?.pickupLongitude
    ),
    fromAddress: liveRideData?.patientLocation?.fromAddress || "N/A",
    toAddress: liveRideData?.patientLocation?.toAddress || "N/A",
    dropLatitude: parseCoordinate(liveRideData?.patientLocation?.dropLatitude),
    dropLongitude: parseCoordinate(
      liveRideData?.patientLocation?.dropLongitude
    ),
  };

  const ambulanceLiveLocation = {
    latitude: parseCoordinate(liveRideData?.ambulanceLiveLocation?.latitude),
    longitude: parseCoordinate(liveRideData?.ambulanceLiveLocation?.longitude),
    speed: parseCoordinate(liveRideData?.ambulanceLiveLocation?.speed),
    heading: parseCoordinate(liveRideData?.ambulanceLiveLocation?.heading),
  };

  const bookingStatus = liveRideData?.bookingStatus || "accepted";
  const otp = otpFromSocket;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Navigation size={32} color="#20D9B6" />
        <Text style={styles.headerTitle}>Active Ride</Text>
      </View>

      {/* Map View */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude:
            ambulanceLiveLocation?.latitude ||
            patientLocation?.pickupLatitude ||
            0,
          longitude:
            ambulanceLiveLocation?.longitude ||
            patientLocation?.pickupLongitude ||
            0,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
        showsUserLocation={true}
        showsTraffic={true}
      >
        {/* Pickup Marker */}
        <Marker
          coordinate={{
            latitude: patientLocation.pickupLatitude,
            longitude: patientLocation.pickupLongitude,
          }}
          title="Pickup Location"
          pinColor="#20D9B6"
        />

        {/* Drop Marker */}
        <Marker
          coordinate={{
            latitude: patientLocation.dropLatitude,
            longitude: patientLocation.dropLongitude,
          }}
          title="Drop Location"
          pinColor="#FF0000"
        />

        {/* Selected Destination Hospital Marker - Only if manually selected */}
        {selectedDestination && (
          <Marker
            coordinate={{
              latitude: selectedDestination.latitude,
              longitude: selectedDestination.longitude,
            }}
            title={selectedDestination.name}
            description={selectedDestination.address}
            pinColor="#10B981"
          />
        )}

        {/* Animated Ambulance Live Location Marker */}
        {ambulanceLiveLocation.latitude !== 0 &&
          ambulanceLiveLocation.longitude !== 0 && (
            <Marker.Animated
              coordinate={{
                latitude: ambulanceLatAnim,
                longitude: ambulanceLngAnim,
              }}
              title="Ambulance Location"
              rotation={ambulanceLiveLocation.heading}
              anchor={{ x: 0.5, y: 0.5 }}
              flat={true}
            >
              <View style={styles.ambulanceMarker}>
                <Text style={styles.ambulanceEmoji}>🚑</Text>
              </View>
            </Marker.Animated>
          )}

        {/* Road-Following Route - Dynamic based on status */}
        {ambulanceLiveLocation.latitude !== 0 &&
          ambulanceLiveLocation.longitude !== 0 &&
          ((bookingStatus === "accepted" &&
            patientLocation.pickupLatitude !== 0 &&
            patientLocation.pickupLongitude !== 0) ||
            (bookingStatus !== "accepted" &&
              patientLocation.dropLatitude !== 0 &&
              patientLocation.dropLongitude !== 0)) && (
            <MapViewDirections
              origin={{
                latitude: ambulanceLiveLocation.latitude,
                longitude: ambulanceLiveLocation.longitude,
              }}
              destination={{
                latitude:
                  bookingStatus === "accepted"
                    ? patientLocation.pickupLatitude
                    : patientLocation.dropLatitude,
                longitude:
                  bookingStatus === "accepted"
                    ? patientLocation.pickupLongitude
                    : patientLocation.dropLongitude,
              }}
              apikey={GOOGLE_MAPS_API_KEY}
              strokeWidth={5}
              strokeColor={bookingStatus === "accepted" ? "#EF4444" : "#20D9B6"}
              optimizeWaypoints={true}
              mode="DRIVING"
              onReady={(result) => {
                console.log("✅ Route rendered successfully");
                setShowFallbackRoute(false);
                // Fit map to show entire route
                if (mapRef.current && result.coordinates && result.coordinates.length > 0) {
                  mapRef.current.fitToCoordinates(result.coordinates, {
                    edgePadding: {
                      top: 100,
                      right: 50,
                      bottom: 300,
                      left: 50,
                    },
                    animated: true,
                  });
                }
              }}
              onError={(errorMessage) => {
                console.warn("⚠️ Directions API Error (showing straight line, using backend ETA):", errorMessage);
                setShowFallbackRoute(true);
              }}
              resetOnChange={false}
            />
          )}

        {/* Fallback: Straight line if Directions API fails */}
        {showFallbackRoute &&
          ambulanceLiveLocation.latitude !== 0 &&
          ambulanceLiveLocation.longitude !== 0 &&
          ((bookingStatus === "accepted" &&
            patientLocation.pickupLatitude !== 0 &&
            patientLocation.pickupLongitude !== 0) ||
            (bookingStatus !== "accepted" &&
              patientLocation.dropLatitude !== 0 &&
              patientLocation.dropLongitude !== 0)) && (
            <Polyline
              coordinates={[
                {
                  latitude: ambulanceLiveLocation.latitude,
                  longitude: ambulanceLiveLocation.longitude,
                },
                {
                  latitude:
                    bookingStatus === "accepted"
                      ? patientLocation.pickupLatitude
                      : patientLocation.dropLatitude,
                  longitude:
                    bookingStatus === "accepted"
                      ? patientLocation.pickupLongitude
                      : patientLocation.dropLongitude,
                },
              ]}
              strokeColor={bookingStatus === "accepted" ? "#EF4444" : "#20D9B6"}
              strokeWidth={4}
              lineDashPattern={[10, 5]}
            />
          )}
      </MapView>

      {/* Bottom Card */}
      <View style={styles.bottomCard}>
        {isCardExpanded ? (
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Status Card */}
            <View style={styles.statusCard}>
              <View style={styles.statusBadge}>
                <View style={styles.pulsingDot} />
                <Text style={styles.statusText}>
                  {bookingStatus === "accepted"
                    ? "Driver is coming to pickup"
                    : "Journey to destination in progress"}
                </Text>
              </View>
            </View>

            {/* OTP Display */}
            {otp && bookingStatus !== "in_progress" && (
              <View style={styles.otpCard}>
                <Text style={styles.otpLabel}>Ride OTP</Text>
                <Text style={styles.otpValue}>{otp}</Text>
              </View>
            )}

            {/* Driver & Ambulance Combined Card */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <User size={20} color="#20D9B6" />
                <Text style={styles.cardTitle}>Driver & Ambulance Details</Text>
              </View>

              {/* Driver Info */}
              <View style={styles.driverInfo}>
                <View style={styles.driverAvatar}>
                  <User size={32} color="#20D9B6" />
                </View>
                <View style={styles.driverDetails}>
                  <Text style={styles.driverName}>
                    {driver?.firstName} {driver?.lastName}
                  </Text>
                  <TouchableOpacity
                    style={styles.phoneButton}
                    onPress={handleCallDriver}
                  >
                    <Phone size={16} color="#20D9B6" />
                    <Text style={styles.phoneText}>{driver.phone}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Divider */}
              <View style={styles.infoCardDivider} />

              {/* Ambulance Info */}
              <View style={styles.ambulanceInfo}>
                <View style={styles.ambulanceIconContainer}>
                  <Ambulance size={24} color="#20D9B6" />
                </View>
                <View style={styles.ambulanceDetails}>
                  <Text style={styles.ambulanceName}>
                    {ambulance?.name || "Ambulance"}
                  </Text>
                  <Text style={styles.ambulanceNumber}>
                    Vehicle: {ambulance?.number || "N/A"}
                  </Text>
                </View>
              </View>
            </View>

            {/* Location Card */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <MapPin size={20} color="#20D9B6" />
                <Text style={styles.cardTitle}>Journey Details</Text>
              </View>

              <View style={styles.journeyContent}>
                <View style={styles.locationRow}>
                  <View
                    style={[styles.locationDot, { backgroundColor: "#20D9B6" }]}
                  />
                  <View style={styles.locationTextContainer}>
                    <Text style={styles.locationLabel}>Pickup Location</Text>
                    <Text style={styles.locationText}>
                      {patientLocation?.fromAddress || "N/A"}
                    </Text>
                  </View>
                </View>

                {/* Only show Drop-off Location if it exists (not SOS) AND no driver-selected destination */}
                {patientLocation?.toAddress &&
                  patientLocation?.toAddress !== "N/A" && 
                  !destinationSetByDriver && (
                    <>
                      <View style={styles.locationConnector} />

                      <View style={styles.locationRow}>
                        <View
                          style={[
                            styles.locationDot,
                            { backgroundColor: "#EF4444" },
                          ]}
                        />
                        <View style={styles.locationTextContainer}>
                          <Text style={styles.locationLabel}>
                            Drop-off Location
                          </Text>
                          <Text style={styles.locationText}>
                            {patientLocation?.toAddress}
                          </Text>
                        </View>
                      </View>
                    </>
                  )}

                {/* Display driver-selected destination */}
                {destinationSetByDriver && selectedDestination && (
                  <View style={styles.destinationSelectorContainer}>
                    <View style={styles.locationConnector} />
                    <View style={styles.driverSelectedDestinationCard}>
                      <View style={styles.selectedDestinationHeader}>
                        <View
                          style={[
                            styles.locationDot,
                            { backgroundColor: "#10B981" },
                          ]}
                        />
                        <View style={styles.selectedDestinationInfo}>
                          <Text style={styles.locationLabel}>
                            Drop-off Location (Set by Driver)
                          </Text>
                          <Text style={styles.selectedDestinationName}>
                            {selectedDestination.name}
                          </Text>
                          <Text
                            style={styles.selectedDestinationAddress}
                            numberOfLines={2}
                          >
                            {selectedDestination.address}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                )}

                {/* Destination Hospital Selector - Only show if no destination from socket AND not set by driver */}
                {(!patientLocation?.toAddress ||
                  patientLocation?.toAddress === "N/A") &&
                !destinationSetByDriver && (
                  <View style={styles.destinationSelectorContainer}>
                    <View style={styles.locationConnector} />

                    {selectedDestination ? (
                      <View style={styles.selectedDestinationCard}>
                        <View style={styles.selectedDestinationHeader}>
                          <View
                            style={[
                              styles.locationDot,
                              { backgroundColor: "#10B981" },
                            ]}
                          />
                          <View style={styles.selectedDestinationInfo}>
                            <Text style={styles.locationLabel}>
                              Hospital Destination
                            </Text>
                            <Text style={styles.selectedDestinationName}>
                              {selectedDestination.name}
                            </Text>
                            <Text
                              style={styles.selectedDestinationAddress}
                              numberOfLines={2}
                            >
                              {selectedDestination.address}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.destinationButtonsRow}>
                          <TouchableOpacity
                            style={styles.changeDestinationButton}
                            onPress={handleOpenDestinationModal}
                            disabled={confirmingDestination}
                          >
                            <Text style={styles.changeDestinationText}>
                              Change
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.confirmDestinationButton,
                              confirmingDestination &&
                                styles.confirmDestinationButtonDisabled,
                            ]}
                            onPress={handleConfirmDestination}
                            disabled={confirmingDestination}
                          >
                            <Text style={styles.confirmDestinationText}>
                              {confirmingDestination
                                ? "Confirming..."
                                : "Confirm"}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.selectDestinationCard}
                        onPress={handleOpenDestinationModal}
                        activeOpacity={0.7}
                      >
                        <View style={styles.selectDestinationContent}>
                          <Ambulance size={20} color="#20D9B6" />
                          <Text style={styles.selectDestinationText}>
                            Select Hospital Destination
                          </Text>
                        </View>
                        <Text style={styles.selectDestinationArrow}>›</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>

            {/* Live Location Info */}
            {ambulanceLiveLocation?.latitude !== 0 && (
              <View style={styles.card}>
                <View style={styles.cardTitleRow}>
                  <Navigation size={20} color="#20D9B6" />
                  <Text style={styles.cardTitle}>Live Tracking</Text>
                </View>
                <View style={styles.trackingInfo}>
                  <View style={styles.trackingItem}>
                    <Text style={styles.trackingLabel}>Speed</Text>
                    <Text style={styles.trackingValue}>
                      {(ambulanceLiveLocation?.speed || 0).toFixed(1)} km/h
                    </Text>
                  </View>
                  <View style={styles.trackingItem}>
                    <Text style={styles.trackingLabel}>Heading</Text>
                    <Text style={styles.trackingValue}>
                      {(ambulanceLiveLocation?.heading || 0).toFixed(0)}°
                    </Text>
                  </View>
                </View>
                {/* ETA and Distance from Backend */}
                {liveRideData?.eta && (
                  <View
                    style={[
                      styles.trackingInfo,
                      {
                        marginTop: 12,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: "#E5E7EB",
                      },
                    ]}
                  >
                    {bookingStatus === "accepted" && liveRideData.eta.driverToPickup && (
                      <>
                        {liveRideData.eta.driverToPickup.distanceText && (
                          <View style={styles.trackingItem}>
                            <Text style={styles.trackingLabel}>
                              Distance to Pickup
                            </Text>
                            <Text style={styles.trackingValue}>
                              {liveRideData.eta.driverToPickup.distanceText}
                            </Text>
                          </View>
                        )}
                        {liveRideData.eta.driverToPickup.durationText && (
                          <View style={styles.trackingItem}>
                            <Text style={styles.trackingLabel}>
                              ETA to Pickup
                            </Text>
                            <Text style={styles.trackingValue}>
                              {liveRideData.eta.driverToPickup.durationText}
                            </Text>
                          </View>
                        )}
                      </>
                    )}
                    {bookingStatus !== "accepted" && liveRideData.eta.driverToDestination && (
                      <>
                        {liveRideData.eta.driverToDestination.distanceText && (
                          <View style={styles.trackingItem}>
                            <Text style={styles.trackingLabel}>
                              Distance to Destination
                            </Text>
                            <Text style={styles.trackingValue}>
                              {liveRideData.eta.driverToDestination.distanceText}
                            </Text>
                          </View>
                        )}
                        {liveRideData.eta.driverToDestination.durationText && (
                          <View style={styles.trackingItem}>
                            <Text style={styles.trackingLabel}>
                              ETA to Destination
                            </Text>
                            <Text style={styles.trackingValue}>
                              {liveRideData.eta.driverToDestination.durationText}
                            </Text>
                          </View>
                        )}
                      </>
                    )}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        ) : (
          <View style={styles.collapsedContent}>
            <View style={styles.collapsedRow}>
              <View style={styles.pulsingDot} />
              <Text style={styles.collapsedText}>
                {bookingStatus === "accepted"
                  ? "Driver is coming to pickup"
                  : "Journey to destination in progress"}
              </Text>
            </View>
            {otp && bookingStatus !== "in_progress" && (
              <View style={styles.collapsedOtp}>
                <Text style={styles.collapsedOtpLabel}>OTP:</Text>
                <Text style={styles.collapsedOtpValue}>{otp}</Text>
              </View>
            )}
          </View>
        )}

        {/* Expand/Collapse Button - Bottom Right */}
        <TouchableOpacity
          style={styles.expandMainButton}
          onPress={() => setIsCardExpanded(!isCardExpanded)}
          activeOpacity={0.7}
        >
          {isCardExpanded ? (
            <ChevronDown size={20} color="#fff" />
          ) : (
            <ChevronUp size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Hospital Destination Selection Modal */}
      <Modal
        visible={showDestinationModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDestinationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Hospital Destination</Text>
              <TouchableOpacity
                onPress={() => setShowDestinationModal(false)}
                style={styles.modalCloseButton}
              >
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.hospitalListScroll}
              showsVerticalScrollIndicator={false}
            >
              {loadingHospitals ? (
                <View style={styles.hospitalLoadingContainer}>
                  <ActivityIndicator size="large" color="#20D9B6" />
                  <Text style={styles.hospitalLoadingText}>
                    Loading nearby hospitals...
                  </Text>
                </View>
              ) : nearbyHospitals.length === 0 ? (
                <View style={styles.hospitalLoadingContainer}>
                  <Text style={styles.noHospitalsText}>
                    No hospitals found nearby
                  </Text>
                </View>
              ) : (
                nearbyHospitals.map((hospital: any, idx: number) => (
                  <TouchableOpacity
                    key={hospital.placeID}
                    style={[
                      styles.hospitalRow,
                      idx === nearbyHospitals.length - 1 &&
                        styles.hospitalRowLast,
                    ]}
                    onPress={() => handleSelectDestination(hospital)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.hospitalIconContainer}>
                      <Ambulance size={24} color="#20D9B6" />
                    </View>
                    <View style={styles.hospitalInfo}>
                      <Text style={styles.hospitalName} numberOfLines={2}>
                        {hospital.name}
                      </Text>
                      <View style={styles.hospitalAddressRow}>
                        <MapPin size={12} color="#9CA3AF" />
                        <Text style={styles.hospitalAddress} numberOfLines={2}>
                          {hospital.address}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    marginLeft: 12,
  },
  map: {
    flex: 1,
    width: width,
    height: height * 0.5,
  },
  ambulanceMarker: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  ambulanceEmoji: {
    fontSize: 28,
  },
  bottomCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: height * 0.5,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  collapsedContent: {
    paddingBottom: 10,
  },
  collapsedRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  collapsedText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginLeft: 8,
  },
  collapsedOtp: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#3B82F6",
  },
  collapsedOtpLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    marginRight: 12,
  },
  collapsedOtpValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#3B82F6",
    letterSpacing: 3,
  },
  expandMainButton: {
    position: "absolute",
    bottom: 16,
    right: 16,
    width: 44,
    height: 44,
    backgroundColor: "#20D9B6",
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    backgroundColor: "#F3F4F6",
    borderRadius: 60,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1F2937",
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 32,
  },
  bookButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#20D9B6",
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
  },
  bookButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 8,
  },
  statusCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 12,
    padding: 16,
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
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
  },
  otpCard: {
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#3B82F6",
    alignItems: "center",
  },
  otpLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 8,
  },
  otpValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#3B82F6",
    letterSpacing: 4,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginLeft: 8,
  },
  journeyContent: {
    marginTop: 4,
  },
  driverInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  driverAvatar: {
    width: 60,
    height: 60,
    backgroundColor: "#F0FDF4",
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  driverDetails: {
    flex: 1,
  },
  infoCardDivider: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: 16,
  },
  driverName: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 8,
  },
  phoneButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  phoneText: {
    fontSize: 13,
    color: "#20D9B6",
    fontWeight: "600",
    marginLeft: 8,
  },
  ambulanceInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  ambulanceIconContainer: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  ambulanceDetails: {
    flex: 1,
  },
  ambulanceName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  ambulanceNumber: {
    fontSize: 13,
    color: "#6B7280",
    fontWeight: "500",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  locationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: 12,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "700",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  locationText: {
    fontSize: 13,
    color: "#1F2937",
    fontWeight: "500",
  },
  locationConnector: {
    width: 2,
    height: 20,
    backgroundColor: "#E5E7EB",
    marginLeft: 5,
    marginVertical: 4,
  },
  trackingInfo: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  trackingItem: {
    alignItems: "center",
  },
  trackingLabel: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 4,
  },
  trackingValue: {
    fontSize: 14,
    color: "#20D9B6",
    fontWeight: "700",
  },
  // Destination selector styles
  destinationSelectorContainer: {
    marginTop: 12,
  },
  selectedDestinationCard: {
    backgroundColor: "#F0FDF4",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#20D9B6",
  },
  driverSelectedDestinationCard: {
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#3B82F6",
  },
  selectedDestinationHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  selectedDestinationInfo: {
    flex: 1,
    marginLeft: 12,
  },
  selectedDestinationName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  selectedDestinationAddress: {
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 16,
  },
  destinationButtonsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  changeDestinationButton: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  changeDestinationText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 13,
  },
  confirmDestinationButton: {
    flex: 1,
    backgroundColor: "#20D9B6",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  confirmDestinationButtonDisabled: {
    backgroundColor: "#9CA3AF",
    opacity: 0.6,
  },
  confirmDestinationText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },
  selectDestinationCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 16,
    borderWidth: 2,
    borderColor: "#20D9B6",
    borderStyle: "dashed",
  },
  selectDestinationContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  selectDestinationText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#20D9B6",
    marginLeft: 12,
  },
  selectDestinationArrow: {
    fontSize: 28,
    color: "#20D9B6",
    fontWeight: "300",
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalContent: {
    width: "90%",
    maxHeight: "80%",
    backgroundColor: "#fff",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1F2937",
  },
  modalCloseButton: {
    padding: 4,
  },
  hospitalListScroll: {
    maxHeight: "100%",
  },
  hospitalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    backgroundColor: "#fff",
  },
  hospitalRowLast: {
    borderBottomWidth: 0,
  },
  hospitalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F0FDF4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  hospitalInfo: {
    flex: 1,
  },
  hospitalName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 6,
  },
  hospitalAddressRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  hospitalAddress: {
    fontSize: 12,
    color: "#6B7280",
    marginLeft: 6,
    flex: 1,
    lineHeight: 16,
  },
  hospitalLoadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  hospitalLoadingText: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 12,
  },
  noHospitalsText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
  },
});

export default ActiveRideScreen;
