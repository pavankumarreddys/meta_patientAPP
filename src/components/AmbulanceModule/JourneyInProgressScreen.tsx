import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
import { ArrowLeft, Ambulance, MapPin, Phone, Navigation, Clock, MapIcon } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSocket } from '../../socket/useSocket';
import { getDirections, RouteCoordinates } from './directionsUtils';
import {
  getDistanceToPickup,
  getDistancePickupToDrop,
  calculateTimeToPickupMinutes,
  calculateTimePickupToDropMinutes,
  calculateTimes,
  formatMinutesToUserFriendly,
  formatETADisplay,
  formatSecondsToCountdown,
  calculateProgressMetrics,
  reverseGeocodePatientLocations,
  isValidLocation,
} from './calculationsUtils';

const { width, height } = Dimensions.get('window');

const JourneyInProgressScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const { socket } = useSocket();

  const mapRef = useRef<MapView>(null);
  const animationIntervalRef = useRef<any>(null);
  const etaIntervalRef = useRef<any>(null);
  const prevLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);
  const lastRouteFetchRef = useRef<{ lat: number; lng: number } | null>(null);

  // Real-time state from AMBULANCE_LIVE_LOCATION socket - NO DEFAULTS
  const [driverLocation, setDriverLocation] = useState<{
    latitude: number;
    longitude: number;
    speed: number;
    heading: number;
    accuracy: number;
  } | null>(null);

  const [driverInfo, setDriverInfo] = useState<{
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
  } | null>(null);

  const [ambulanceInfo, setAmbulanceInfo] = useState<{
    name: string;
    number: string;
    status: string;
  } | null>(null);

  const [patientLocation, setPatientLocation] = useState<{
    pickupLatitude: number;
    pickupLongitude: number;
    dropLatitude: number;
    dropLongitude: number;
  } | null>(null);

  const [pickupLocationName, setPickupLocationName] = useState<string>('');
  const [dropLocationName, setDropLocationName] = useState<string>('');
  const [fetchingLocationNames, setFetchingLocationNames] = useState(false);

  // Route polylines from Google Directions API
  const [ambulanceToPickupRoute, setAmbulanceToPickupRoute] = useState<RouteCoordinates[]>([]);
  const [pickupToDropRoute, setPickupToDropRoute] = useState<RouteCoordinates[]>([]);
  const [fetchingRoutes, setFetchingRoutes] = useState(false);

  // UI state
  const [eta, setEta] = useState<string>('Calculating...');
  const [etaSeconds, setEtaSeconds] = useState<number>(0);
  const [cardExpanded, setCardExpanded] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [arrivalTime, setArrivalTime] = useState<string>('');
  const [countdownDisplay, setCountdownDisplay] = useState<string>('00:00');
  const [bookingID, setBookingID] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Show loading state until socket provides data

  // Distance to pickup in km (from calculationsUtils)
  const distanceToPickupKm = getDistanceToPickup(driverLocation, patientLocation);

  // Distance from pickup to drop in km (from calculationsUtils)
  const distancePickupToDropKm = getDistancePickupToDrop(patientLocation);

  // Estimated time to pickup (minutes)
  const timeToPickupMinutes = calculateTimeToPickupMinutes(
    distanceToPickupKm,
    driverLocation?.speed
  );

  // Estimated time from pickup to drop (minutes)
  const timePickupToDropMinutes = calculateTimePickupToDropMinutes(
    distancePickupToDropKm,
    driverLocation?.speed
  );

  // Wrapper function to update state with calculated times
  const handleCalculateTimes = (seconds: number) => {
    const timeData = calculateTimes(seconds);
    setCurrentTime(timeData.currentTime);
    setArrivalTime(timeData.arrivalTime);
    setCountdownDisplay(timeData.countdownDisplay);
  };

  // Fetch location names when patient location updates
  useEffect(() => {
    if (patientLocation && bookingID) {
      const fetchLocationNames = async () => {
        setFetchingLocationNames(true);
        try {
          const { pickupName, dropName } = await reverseGeocodePatientLocations(
            patientLocation,
            'AIzaSyA6W6_WKmr2tTQw_-9LAz8-zyZNyKVsdOE'
          );
          setPickupLocationName(pickupName);
          setDropLocationName(dropName);
        } finally {
          setFetchingLocationNames(false);
        }
      };
      fetchLocationNames();
    }
  }, [patientLocation?.pickupLatitude, patientLocation?.dropLatitude, bookingID]);

  // Fetch directions for ambulance→pickup and pickup→drop routes using Google Maps API
  const fetchRoutes = async (
    ambulanceLat: number,
    ambulanceLng: number,
    pickupLat: number,
    pickupLng: number,
    dropLat: number,
    dropLng: number
  ) => {
    try {
      setFetchingRoutes(true);
      console.log('🗺️ Fetching routes for ambulance journey...');

      // Fetch ambulance to pickup route
      const toPickupRoute = await getDirections(
        { latitude: ambulanceLat, longitude: ambulanceLng },
        { latitude: pickupLat, longitude: pickupLng }
      );
      setAmbulanceToPickupRoute(toPickupRoute.coordinates);

      // Fetch pickup to drop route
      const toDropRoute = await getDirections(
        { latitude: pickupLat, longitude: pickupLng },
        { latitude: dropLat, longitude: dropLng }
      );
      setPickupToDropRoute(toDropRoute.coordinates);

      console.log('✅ Routes fetched successfully');
    } catch (error) {
      console.error('❌ Error fetching routes:', error);
      // Continue without routes - map will still show markers
    } finally {
      setFetchingRoutes(false);
    }
  };

  // Socket listener for AMBULANCE_LIVE_LOCATION - PRIMARY SOURCE of all real-time data
  useEffect(() => {
    if (!socket) {
      console.warn('🔴 Socket not initialized in JourneyInProgressScreen');
      return;
    }

    console.log('✅ Setting up AMBULANCE_LIVE_LOCATION listener in JourneyInProgressScreen');

    const handleAmbulanceLiveLocation = (data: any) => {
      try {
        console.log('🚑 AMBULANCE_LIVE_LOCATION received in JourneyInProgressScreen:', data);

        if (!data) {
          console.warn('No data received from AMBULANCE_LIVE_LOCATION event');
          return;
        }

        // Extract and validate ambulance live location - ONLY DYNAMIC DATA
        if (!data.ambulanceLiveLocation) {
          console.warn('No ambulanceLiveLocation data');
          return;
        }

        const latitude = parseFloat(data.ambulanceLiveLocation.latitude);
        const longitude = parseFloat(data.ambulanceLiveLocation.longitude);

        if (isNaN(latitude) || isNaN(longitude)) {
          console.warn('Invalid location data');
          return;
        }

        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
          console.warn('Invalid coordinates:', { latitude, longitude });
          return;
        }

        const speed = Math.max(0, parseFloat(data.ambulanceLiveLocation.speed) || 0);
        const heading = (parseFloat(data.ambulanceLiveLocation.heading) || 0) % 360;
        const accuracy = parseFloat(data.ambulanceLiveLocation.accuracy) || 0;

        // Update ambulance location with dynamic data
        prevLocationRef.current = driverLocation;
        setDriverLocation({
          latitude: parseFloat(latitude.toFixed(7)),
          longitude: parseFloat(longitude.toFixed(7)),
          speed: parseFloat(speed.toFixed(2)),
          heading: parseFloat(heading.toFixed(2)),
          accuracy: parseFloat(accuracy.toFixed(2)),
        });

        console.log('📍 Ambulance location updated:', { latitude, longitude, speed, heading });

        // Extract patient location - ONLY DYNAMIC DATA
        if (data.patientLocation) {
          const pickupLat = parseFloat(data.patientLocation.pickupLatitude);
          const pickupLng = parseFloat(data.patientLocation.pickupLongitude);
          const dropLat = parseFloat(data.patientLocation.dropLatitude);
          const dropLng = parseFloat(data.patientLocation.dropLongitude);

          if (!isNaN(pickupLat) && !isNaN(pickupLng) && !isNaN(dropLat) && !isNaN(dropLng)) {
            console.log('📍 Patient location updated:', { pickupLat, pickupLng, dropLat, dropLng });
            setPatientLocation({
              pickupLatitude: pickupLat,
              pickupLongitude: pickupLng,
              dropLatitude: dropLat,
              dropLongitude: dropLng,
            });

            // Fetch routes when we have valid patient location and ambulance location
            if (ambulanceToPickupRoute.length === 0 && !lastRouteFetchRef.current) {
              lastRouteFetchRef.current = { lat: pickupLat, lng: pickupLng };
              fetchRoutes(latitude, longitude, pickupLat, pickupLng, dropLat, dropLng);
            }

            // Mark loading as complete once we have real data
            setIsLoading(false);
          }
        }

        // Update driver info - ONLY DYNAMIC DATA
        if (data.driver) {
          setDriverInfo({
            firstName: data.driver.firstName || 'Driver',
            lastName: data.driver.lastName || 'Standby',
            phone: data.driver.phone || 'N/A',
            email: data.driver.email || 'N/A',
          });
        }

        // Update ambulance info - ONLY DYNAMIC DATA
        if (data.ambulance) {
          setAmbulanceInfo({
            name: data.ambulance.name || 'Ambulance',
            number: data.ambulance.number || 'N/A',
            status: data.ambulance.status || 'unknown',
          });
        }

        // Update booking ID
        if (data.bookingID) {
          setBookingID(data.bookingID);
        }

        // Update ETA if provided
        if (data.etaSeconds) {
          const etaSecs = parseInt(data.etaSeconds) || 0;
          setEtaSeconds(etaSecs);
          handleCalculateTimes(etaSecs);
        }
      } catch (error) {
        console.error('Error handling AMBULANCE_LIVE_LOCATION:', error);
      }
    };

    socket.on('AMBULANCE_LIVE_LOCATION', handleAmbulanceLiveLocation);

    return () => {
      socket.off('AMBULANCE_LIVE_LOCATION', handleAmbulanceLiveLocation);
    };
  }, [socket, ambulanceToPickupRoute.length]);

  // Socket listener for RIDE_COMPLETE - Detects when journey is finished
  useEffect(() => {
    if (!socket) {
      return;
    }

    console.log('✅ Setting up RIDE_COMPLETE listener in JourneyInProgressScreen');

    const handleRideComplete = (data: any) => {
      try {
        console.log('✅ RIDE_COMPLETE event received:', data);

        // Stop all timers on ride completion
        if (etaIntervalRef.current) {
          clearInterval(etaIntervalRef.current);
          etaIntervalRef.current = null;
        }

        // Navigate to Ambulance screen with completion data
        console.log('🎉 Ride completed! Navigating to Ambulance screen...');
        navigation.navigate('Ambulance', { bookingID, completionData: data });
      } catch (error) {
        console.error('Error handling RIDE_COMPLETE:', error);
      }
    };

    socket.on('RIDE_COMPLETE', handleRideComplete);

    return () => {
      socket.off('RIDE_COMPLETE', handleRideComplete);
    };
  }, [socket, navigation]);

  // ETA Countdown Timer - decrements every second
  useEffect(() => {
    handleCalculateTimes(etaSeconds);

    if (etaSeconds <= 0) {
      if (etaIntervalRef.current) {
        clearInterval(etaIntervalRef.current);
        etaIntervalRef.current = null;
      }
      return;
    }

    etaIntervalRef.current = setInterval(() => {
      setEtaSeconds((prevSeconds) => {
        const newSeconds = prevSeconds - 1;
        handleCalculateTimes(newSeconds);

        if (newSeconds <= 0) {
          setEta('Arriving now');
          if (etaIntervalRef.current) {
            clearInterval(etaIntervalRef.current);
            etaIntervalRef.current = null;
          }
          return 0;
        }

        // Update ETA display during countdown using utility function
        setEta(formatETADisplay(newSeconds));

        return newSeconds;
      });
    }, 1000);

    return () => {
      if (etaIntervalRef.current) {
        clearInterval(etaIntervalRef.current);
        etaIntervalRef.current = null;
      }
    };
  }, [etaSeconds]);

  // Auto-zoom map when location updates - 8X ZOOM IN FOR FOCUS
  useEffect(() => {
    if (mapRef.current && driverLocation && patientLocation) {
      setTimeout(() => {
        mapRef.current?.fitToCoordinates(
          [
            {
              latitude: driverLocation.latitude,
              longitude: driverLocation.longitude,
            },
            {
              latitude: patientLocation.pickupLatitude,
              longitude: patientLocation.pickupLongitude,
            },
            {
              latitude: patientLocation.dropLatitude,
              longitude: patientLocation.dropLongitude,
            },
          ],
          {
            edgePadding: { top: 150, right: 80, bottom: 250, left: 80 },
            animated: true,
          }
        );
      }, 500);
    }
  }, [driverLocation, patientLocation]);

  const toggleCardExpansion = () => {
    setCardExpanded(!cardExpanded);
  };

  const handlePhoneCall = (phoneNumber: string) => {
    if (!phoneNumber || phoneNumber === 'N/A') return;
    const telUrl = `tel:${phoneNumber}`;
    Linking.canOpenURL(telUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(telUrl);
        }
      })
      .catch((err) => console.error('Error making call:', err));
  };

  const handleBack = () => {
    // Clean up timers on back navigation
    if (etaIntervalRef.current) {
      clearInterval(etaIntervalRef.current);
      etaIntervalRef.current = null;
    }
    if (animationIntervalRef.current) {
      clearInterval(animationIntervalRef.current);
      animationIntervalRef.current = null;
    }
    navigation.goBack();
  };

  // Calculate progress percentage using utility function
  const { progressPercentage } = calculateProgressMetrics(driverLocation, patientLocation);

  // Show loading state if data hasn't arrived from socket yet
  if (isLoading || !driverLocation || !patientLocation || !driverInfo || !ambulanceInfo) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Journey in Progress</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>📍 Waiting for ambulance location...</Text>
          <Text style={styles.loadingSubText}>Connecting to driver...</Text>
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
        <Text style={styles.headerTitle}>Journey in Progress</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Map with route visualization */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: driverLocation.latitude,
          longitude: driverLocation.longitude,
          latitudeDelta: 0.0008,
          longitudeDelta: 0.0008,
        }}
        showsUserLocation={false}
      >
        {/* Ambulance current location - Updates in real-time from socket */}
        <Marker
          coordinate={{
            latitude: driverLocation.latitude,
            longitude: driverLocation.longitude,
          }}
          title="Ambulance"
          rotation={driverLocation.heading}
        >
          <View style={styles.ambulanceMarker}>
            <Ambulance size={20} color="#fff" />
          </View>
        </Marker>

        {/* Pickup location marker */}
        <Marker
          coordinate={{
            latitude: patientLocation.pickupLatitude,
            longitude: patientLocation.pickupLongitude,
          }}
          title="Pickup Location"
        >
          <View style={styles.pickupMarker}>
            <MapPin size={20} color="#20D9B6" />
          </View>
        </Marker>

        {/* Drop location marker */}
        <Marker
          coordinate={{
            latitude: patientLocation.dropLatitude,
            longitude: patientLocation.dropLongitude,
          }}
          title="Drop Location"
        >
          <View style={styles.dropMarker}>
            <Navigation size={20} color="#fff" />
          </View>
        </Marker>

        {/* Polyline from ambulance to pickup - Realistic road path - DYNAMIC */}
        {ambulanceToPickupRoute.length > 0 && (
          <Polyline
            coordinates={ambulanceToPickupRoute}
            strokeColor="#20D9B6"
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Polyline from pickup to drop - Realistic road path - DYNAMIC */}
        {pickupToDropRoute.length > 0 && (
          <Polyline
            coordinates={pickupToDropRoute}
            strokeColor="#20D9B6"
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}
      </MapView>

      {/* Bottom Info Card - Responsive Design */}
      <View
        style={[
          styles.bottomCard,
          {
            maxHeight: cardExpanded ? height * 0.6 : height * 0.15,
          },
        ]}
      >
        {/* Card Header - Compact and Responsive */}
        <View style={styles.cardHeader}>
          <View style={styles.headerContent}>
            <View style={styles.nameRow}>
              <Text style={styles.driverName}>
                {driverInfo?.firstName} {driverInfo?.lastName}
              </Text>
            </View>
            <View style={styles.timeRow}>
              <Text style={styles.timeLabel}>Current Time:</Text>
              <Text style={styles.timeValue}>{currentTime}</Text>
              <Text style={styles.timeSeparator}>→</Text>
              <Text style={styles.timeLabel}>Arrival:</Text>
              <Text style={styles.timeValue}>{arrivalTime}</Text>
            </View>
            <Text style={styles.etaDisplay}>{eta}</Text>
          </View>
          <TouchableOpacity
            style={styles.expandButton}
            onPress={toggleCardExpansion}
            activeOpacity={0.7}
          >
            <Text style={styles.expandButtonText}>{cardExpanded ? '▼' : '▲'}</Text>
          </TouchableOpacity>
        </View>

        {/* Card Content - Responsive ScrollView */}
        {cardExpanded && (
          <ScrollView 
            style={styles.cardContent} 
            showsVerticalScrollIndicator={false}
            scrollEnabled={true}
          >
            {/* Time & Countdown Section */}
            <View style={styles.countdownSection}>
              <View style={styles.countdownBox}>
                <Clock size={18} color="#20D9B6" />
                <View style={styles.countdownTextContainer}>
                  <Text style={styles.countdownLabel}>Countdown Timer</Text>
                  <Text style={styles.countdownTime}>{countdownDisplay}</Text>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Progress Section */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <MapIcon size={16} color="#20D9B6" />
                <Text style={styles.progressLabel}>Journey Progress</Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progressPercentage}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {Math.round(progressPercentage)}% complete
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Distance & Time Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📍 Journey Distance & Time</Text>
              
              {/* To Drop */}
              <View style={styles.distanceCard}>
                <View style={styles.distanceHeader}>
                  <Text style={styles.distanceLabel}>Pickup Location</Text>
                  <Text style={styles.locationName}>{pickupLocationName || 'Loading location...'}</Text>
                </View>
                
                <View style={styles.dividerSmall} />
                
                <View style={styles.distanceHeader}>
                  <Text style={styles.distanceLabel}>Drop Location</Text>
                  <Text style={styles.locationName}>{dropLocationName || 'Loading location...'}</Text>
                </View>
                
                <View style={styles.dividerSmall} />
                
                <View style={styles.distanceHeader}>
                  <Text style={styles.distanceLabel}>Distance & Time</Text>
                </View>
                <View style={styles.distanceRow}>
                  <View style={styles.distanceItem}>
                    <Text style={styles.distanceValue}>{distancePickupToDropKm.toFixed(1)}</Text>
                    <Text style={styles.distanceUnit}>km</Text>
                  </View>
                  <View style={styles.distanceSeparator} />
                  <View style={styles.distanceItem}>
                    <Text style={styles.distanceValue}>{formatMinutesToUserFriendly(timePickupToDropMinutes)}</Text>
                    <Text style={styles.distanceUnit}></Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Ambulance Details */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>🚑 Ambulance Details</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Name:</Text>
                <Text style={styles.detailValue}>{ambulanceInfo?.name || 'Loading...'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Registration:</Text>
                <Text style={styles.detailValue}>{ambulanceInfo?.number || 'Loading...'}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Driver Contact */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>👤 Driver Contact</Text>
              <TouchableOpacity
                style={styles.phoneButton}
                onPress={() => handlePhoneCall(driverInfo?.phone || '')}
                activeOpacity={0.8}
              >
                <Phone size={18} color="#20D9B6" />
                <Text style={styles.phoneButtonText}>{driverInfo?.phone || 'N/A'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            {/* Real-time Stats */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>⚡ Real-time Info</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Speed</Text>
                  <Text style={styles.statValue}>{driverLocation?.speed?.toFixed(1) || '0'} km/h</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>GPS Accuracy</Text>
                  <Text style={styles.statValue}>±{driverLocation?.accuracy?.toFixed(0) || '0'}m</Text>
                </View>
              </View>
            </View>

            {/* Bottom Padding for safe display */}
            <View style={styles.bottomPadding} />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: width * 0.04,
    paddingVertical: width * 0.03,
    backgroundColor: '#20D9B6',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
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
    padding: width * 0.02,
    marginRight: width * 0.02,
  },
  headerTitle: {
    flex: 1,
    fontSize: width * 0.045,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSpacer: {
    width: width * 0.1,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    fontSize: width * 0.04,
    fontWeight: '600',
    color: '#20D9B6',
    marginBottom: width * 0.02,
  },
  loadingSubText: {
    fontSize: width * 0.032,
    color: '#6B7280',
    fontWeight: '500',
  },
  ambulanceMarker: {
    width: width * 0.1,
    height: width * 0.1,
    backgroundColor: '#20D9B6',
    borderRadius: width * 0.05,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  pickupMarker: {
    width: width * 0.11,
    height: width * 0.11,
    backgroundColor: '#fff',
    borderRadius: width * 0.055,
    borderWidth: 3,
    borderColor: '#20D9B6',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  dropMarker: {
    width: width * 0.1,
    height: width * 0.1,
    backgroundColor: '#FF6B6B',
    borderRadius: width * 0.05,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#FF6B6B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  bottomCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: width * 0.06,
    borderTopRightRadius: width * 0.06,
    overflow: 'hidden',
    minHeight: height * 0.15,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: width * 0.05,
    paddingVertical: width * 0.04,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerContent: {
    flex: 1,
    marginRight: width * 0.02,
  },
  nameRow: {
    marginBottom: width * 0.01,
  },
  driverName: {
    fontSize: width * 0.04,
    fontWeight: '700',
    color: '#1F2937',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: width * 0.02,
  },
  timeLabel: {
    fontSize: width * 0.028,
    color: '#6B7280',
    fontWeight: '600',
    marginRight: width * 0.01,
  },
  timeValue: {
    fontSize: width * 0.03,
    color: '#20D9B6',
    fontWeight: '700',
    marginRight: width * 0.02,
  },
  timeSeparator: {
    fontSize: width * 0.03,
    color: '#D1D5DB',
    marginRight: width * 0.02,
  },
  etaDisplay: {
    fontSize: width * 0.035,
    fontWeight: '600',
    color: '#20D9B6',
  },
  expandButton: {
    padding: width * 0.02,
    marginLeft: width * 0.02,
  },
  expandButtonText: {
    fontSize: width * 0.05,
    color: '#20D9B6',
  },
  cardContent: {
    paddingHorizontal: width * 0.05,
    paddingVertical: width * 0.04,
    paddingBottom: height * 0.05,
  },
  countdownSection: {
    marginBottom: width * 0.03,
  },
  countdownBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF9F7',
    borderRadius: width * 0.025,
    padding: width * 0.04,
    borderLeftWidth: 4,
    borderLeftColor: '#20D9B6',
  },
  countdownTextContainer: {
    marginLeft: width * 0.03,
    flex: 1,
  },
  countdownLabel: {
    fontSize: width * 0.03,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: width * 0.005,
  },
  countdownTime: {
    fontSize: width * 0.08,
    fontWeight: '800',
    color: '#20D9B6',
  },
  progressSection: {
    marginBottom: width * 0.03,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: width * 0.02,
  },
  progressLabel: {
    fontSize: width * 0.032,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: width * 0.02,
  },
  progressBar: {
    height: width * 0.02,
    backgroundColor: '#E5E7EB',
    borderRadius: width * 0.01,
    overflow: 'hidden',
    marginBottom: width * 0.02,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#20D9B6',
    borderRadius: width * 0.01,
  },
  progressText: {
    fontSize: width * 0.03,
    color: '#6B7280',
    fontWeight: '500',
  },
  section: {
    marginVertical: width * 0.02,
  },
  sectionTitle: {
    fontSize: width * 0.032,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: width * 0.025,
    letterSpacing: 0.5,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: width * 0.02,
    paddingHorizontal: width * 0.01,
  },
  detailLabel: {
    fontSize: width * 0.03,
    color: '#6B7280',
    fontWeight: '500',
    flex: 0.4,
  },
  detailValue: {
    fontSize: width * 0.03,
    color: '#1F2937',
    fontWeight: '600',
    flex: 0.6,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: width * 0.03,
  },
  phoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: width * 0.025,
    padding: width * 0.03,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  phoneButtonText: {
    fontSize: width * 0.035,
    fontWeight: '600',
    color: '#20D9B6',
    marginLeft: width * 0.03,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: width * 0.025,
    paddingVertical: width * 0.03,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: height * 0.08,
    backgroundColor: '#E5E7EB',
    marginHorizontal: width * 0.03,
  },
  statLabel: {
    fontSize: width * 0.027,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: width * 0.01,
  },
  statValue: {
    fontSize: width * 0.035,
    color: '#20D9B6',
    fontWeight: '700',
  },
  distanceCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: width * 0.025,
    padding: width * 0.035,
    marginVertical: width * 0.01,
    borderLeftWidth: 3,
    borderLeftColor: '#20D9B6',
  },
  distanceHeader: {
    marginBottom: width * 0.015,
  },
  distanceLabel: {
    fontSize: width * 0.028,
    color: '#6B7280',
    fontWeight: '600',
  },
  locationName: {
    fontSize: width * 0.026,
    color: '#1F2937',
    fontWeight: '500',
    marginTop: width * 0.005,
  },
  dividerSmall: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: width * 0.015,
  },
  distanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  distanceItem: {
    flex: 1,
    alignItems: 'center',
  },
  distanceValue: {
    fontSize: width * 0.045,
    fontWeight: '800',
    color: '#20D9B6',
    marginBottom: width * 0.005,
  },
  distanceUnit: {
    fontSize: width * 0.025,
    color: '#6B7280',
    fontWeight: '600',
  },
  distanceSeparator: {
    width: 1,
    height: height * 0.06,
    backgroundColor: '#E5E7EB',
    marginHorizontal: width * 0.02,
  },
  bottomPadding: {
    height: height * 0.08,
  },
});

export default JourneyInProgressScreen;
