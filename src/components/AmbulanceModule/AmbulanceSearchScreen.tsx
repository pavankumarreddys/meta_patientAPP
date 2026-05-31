import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  Platform,
  Easing,
  ScrollView,
  Linking,
  ToastAndroid,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Polyline } from 'react-native-maps';
import { ArrowLeft, Ambulance, MapPin, Phone, CheckCircle, ChevronUp, ChevronDown } from 'lucide-react-native';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSocket } from '../../socket/useSocket';
import JourneyInProgressScreen from './JourneyInProgressScreen';

const { width, height } = Dimensions.get('window');

type RouteParams = {
  AmbulanceSearch: {
    bookingID: number;
    driversNotified: number;
    pickupLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
    destinationLocation: {
      latitude: number;
      longitude: number;
      address: string;
    };
  };
};

type AmbulanceSearchRouteProp = RouteProp<RouteParams, 'AmbulanceSearch'>;

// Mock ambulance locations (in real app, you'd get these from API)
const generateNearbyAmbulances = (centerLat: number, centerLng: number, count: number) => {
  const ambulances = [];
  const radius = 0.015; // ~1.5km radius for better spread
  
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const distance = radius * (0.4 + Math.random() * 0.6); // More varied distribution
    
    ambulances.push({
      id: i + 1,
      latitude: centerLat + distance * Math.cos(angle),
      longitude: centerLng + distance * Math.sin(angle),
      name: `Ambulance ${i + 1}`,
    });
  }
  
  return ambulances;
};

const AmbulanceSearchScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<AmbulanceSearchRouteProp>();
  const { socket } = useSocket();
  
  const { bookingID, driversNotified, pickupLocation, destinationLocation } = route.params;
  
  const mapRef = useRef<MapView>(null);
  const [ambulances, setAmbulances] = useState<any[]>([]);
  const [markerPosition, setMarkerPosition] = useState<{ x: number; y: number } | null>(null);
  const [bookingStatus, setBookingStatus] = useState<string>('searching'); // searching, accepted, cancel, nodriversfound
  const [isCardExpanded, setIsCardExpanded] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  
  // Animation values for pulsing waves - 4 waves for smoother effect
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;
  const wave4 = useRef(new Animated.Value(0)).current;
  const toastOpacity = useRef(new Animated.Value(0)).current;

  // Show toast function
  const showToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      // For iOS, show custom toast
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
      ]).start(() => setToastMessage(null));
    }
  };

  useEffect(() => {
    // Generate ambulances based on driversNotified count
    const nearbyAmbulances = generateNearbyAmbulances(
      pickupLocation.latitude,
      pickupLocation.longitude,
      driversNotified // Show exact number of notified drivers
    );
    setAmbulances(nearbyAmbulances);

    // Start wave animations with staggered delays for smooth effect
    startWaveAnimation(wave1, 0);
    startWaveAnimation(wave2, 750);
    startWaveAnimation(wave3, 1500);
    startWaveAnimation(wave4, 2250);

    // Zoom to pickup location (current location) initially
    setTimeout(() => {
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: pickupLocation.latitude,
          longitude: pickupLocation.longitude,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }, 1000);
        
        // Get marker screen position after map settles
        setTimeout(() => {
          updateMarkerPosition();
        }, 1200);
      }
    }, 300);
  }, []);

  // Socket listener for booking status
  useEffect(() => {
    if (!socket) return;

    const handleBookingStatus = (data: any) => {
      try {
        console.log('📊 Booking_Status received:', data);
        
        if (!data || !data.status) {
          console.warn('No status in Booking_Status event');
          return;
        }

        const status = data.status.toLowerCase();
        console.log('📊 Booking Status:', status);

        switch (status) {
          case 'searching':
            console.log('🔍 Status: Searching for drivers...');
            setBookingStatus('searching');
            break;

          case 'accepted':
            console.log('✅ Status: Driver ACCEPTED - Navigating to ActiveRideScreen');
            setBookingStatus('accepted');
            // Navigate to ActiveRideScreen without params
            navigation.replace('AmbulanceModule', { screen: 'ActiveRide' });
            break;

          case 'in_progress':
            console.log('🚗 Status: Journey IN PROGRESS - Navigating to ActiveRideScreen');
            setBookingStatus('in_progress');
            // Navigate to ActiveRideScreen without params
            navigation.replace('AmbulanceModule', { screen: 'ActiveRide' });
            break;

          case 'cancel':
          case 'cancelled':
            console.log('❌ Status: Ride CANCELLED');
            setBookingStatus('searching');
            navigation.goBack();
            break;

          case 'nodriversfound':
          case 'no_drivers_found':
            console.log('⚠️ Status: NO DRIVERS FOUND');
            setBookingStatus('searching');
            showToast('No Drivers Available');
            setTimeout(() => navigation.goBack(), 2000);
            break;

          default:
            console.log('ℹ️ Unknown status:', status);
            break;
        }
      } catch (error) {
        console.error('Error handling Booking_Status:', error);
      }
    };

    console.log('✅ Setting up Booking_Status listener');
    socket.on('Booking_Status', handleBookingStatus);

    return () => {
      console.log('🗑️ Cleaning up Booking_Status listener');
      socket.off('Booking_Status', handleBookingStatus);
    };
  }, [socket, navigation]);

  // Socket listener for RIDE_CANCEL - handle ride cancellation
  useEffect(() => {
    if (!socket) return;

    console.log('✅ Setting up RIDE_CANCEL listener in AmbulanceSearchScreen');

    const handleRideCancel = (data: any) => {
      try {
        console.log('❌ RIDE_CANCEL event received:', data);
        navigation.goBack();
      } catch (error) {
        console.error('Error handling RIDE_CANCEL:', error);
      }
    };

    socket.on('RIDE_CANCEL', handleRideCancel);

    return () => {
      socket.off('RIDE_CANCEL', handleRideCancel);
    };
  }, [socket, navigation]);

  const startWaveAnimation = (animValue: Animated.Value, delay: number) => {
    try {
      if (!animValue) {
        console.warn('Invalid animation value');
        return;
      }

      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(animValue, {
            toValue: 1,
            duration: 4000, // 4 seconds for wave to reach all ambulances
            easing: Easing.out(Easing.ease), // Smooth easing
            useNativeDriver: true,
          }),
          Animated.timing(animValue, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } catch (error) {
      console.error('Error starting wave animation:', error);
    }
  };

  const updateMarkerPosition = async () => {
    if (mapRef.current) {
      try {
        const coordinate = {
          latitude: pickupLocation.latitude,
          longitude: pickupLocation.longitude,
        };
        
        // Validate coordinates
        if (!Number.isFinite(coordinate.latitude) || !Number.isFinite(coordinate.longitude)) {
          console.warn('Invalid coordinates for marker position');
          return;
        }

        const point = await mapRef.current.pointForCoordinate(coordinate);
        
        // Validate point response
        if (point && typeof point.x === 'number' && typeof point.y === 'number') {
          setMarkerPosition(point);
        }
      } catch (error) {
        console.error('Error getting marker position:', error);
        // Don't crash, just skip marker positioning
      }
    }
  };

  // Handle phone call
  const handlePhoneCall = (phoneNumber: string) => {
    if (!phoneNumber) {
      console.warn('No phone number available');
      return;
    }
    
    const telUrl = `tel:${phoneNumber}`;
    Linking.canOpenURL(telUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(telUrl);
          console.log('Calling:', phoneNumber);
        } else {
          console.log('Cannot make calls on this device');
        }
      })
      .catch((err) => console.error('Error making call:', err));
  };

  const handleBack = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Searching for Ambulance</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Map */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: pickupLocation.latitude,
          longitude: pickupLocation.longitude,
          latitudeDelta: 0.025,
          longitudeDelta: 0.025,
        }}
        showsUserLocation={false}
        onMapReady={() => {
          setTimeout(updateMarkerPosition, 500);
        }}
        onRegionChangeComplete={() => {
          updateMarkerPosition();
        }}
      >
        {/* Pickup Location Marker */}
        <Marker
          coordinate={{
            latitude: pickupLocation.latitude,
            longitude: pickupLocation.longitude,
          }}
          title="Your Location"
          description={pickupLocation.address}
        >
          <View style={styles.pickupMarker}>
            <MapPin size={24} color="#20D9B6" />
          </View>
        </Marker>

        {/* Nearby Ambulance Markers - Show while searching */}
        {ambulances.map((ambulance) => (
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

      {/* Animated Waves Overlay - Centered on Pickup Marker */}
      {markerPosition && (
        <View 
          style={[
            styles.wavesContainer,
            {
              top: markerPosition.y,
              left: markerPosition.x,
            }
          ]} 
          pointerEvents="none"
        >
        {/* Wave 1 - Smallest, most opaque */}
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
        {/* Wave 2 - Medium */}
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
        {/* Wave 3 - Larger */}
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
        {/* Wave 4 - Largest, most transparent */}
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

      {/* Bottom Info Card */}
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
              {bookingStatus === 'searching' ? 'Searching for drivers...' : 'Processing...'}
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
              Booking #{bookingID} • {driversNotified} drivers notified
            </Text>
          </View>
        )}

        {/* Expanded Content */}
        {isCardExpanded && (
          <>
            <Text style={styles.infoTitle}>Finding Nearby Ambulances</Text>
            <Text style={styles.infoSubtitle}>
              We're notifying {driversNotified} drivers near your location
            </Text>

            <View style={styles.divider} />

            <View style={styles.bookingInfo}>
              <View style={styles.bookingRow}>
                <Text style={styles.bookingLabel}>Booking ID:</Text>
                <Text style={styles.bookingValue}>#{bookingID}</Text>
              </View>
              <View style={styles.bookingRow}>
                <MapPin size={16} color="#20D9B6" style={styles.bookingIcon} />
                <View style={styles.bookingTextContainer}>
                  <Text style={styles.bookingLabel}>Pickup</Text>
                  <Text style={styles.bookingAddressValue} numberOfLines={2}>
                    {pickupLocation.address}
                  </Text>
                </View>
              </View>
              <View style={styles.bookingRow}>
                <MapPin size={16} color="#EF4444" style={styles.bookingIcon} />
                <View style={styles.bookingTextContainer}>
                  <Text style={styles.bookingLabel}>Destination</Text>
                  <Text style={styles.bookingAddressValue} numberOfLines={2}>
                    {destinationLocation.address}
                  </Text>
                </View>
              </View>
            </View>
          </>
        )}
      </View>

      {/* Custom Toast for iOS */}
      {Platform.OS === 'ios' && toastMessage && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              opacity: toastOpacity,
            },
          ]}
        >
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}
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
    paddingHorizontal: 16,
    paddingVertical: 12,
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
    padding: 8,
    marginRight: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSpacer: {
    width: 40,
  },
  map: {
    flex: 1,
  },
  pickupMarker: {
    width: 50,
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 25,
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
  ambulanceMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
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
  driverAmbulanceMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  wavesContainer: {
    position: 'absolute',
    width: 0,
    height: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    position: 'absolute',
    marginLeft: -40, // Half of wave width (80/2)
    marginTop: -40,  // Half of wave height (80/2)
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(32, 217, 182, 0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(32, 217, 182, 0.4)',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  bottomCard: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
    maxHeight: height * 0.45,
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
  headerContent: {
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
  driverQuickInfo: {
    flexDirection: 'column',
  },
  driverName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  etaQuick: {
    fontSize: 14,
    fontWeight: '600',
    color: '#20D9B6',
  },
  expandButton: {
    padding: 8,
    marginLeft: 12,
    justifyContent: 'center',
  },
  cardContent: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    maxHeight: 450,
  },
  realtimeDataSection: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 12,
    marginVertical: 12,
  },
  etaTimerSection: {
    backgroundColor: '#EFF9F7',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#20D9B6',
    padding: 14,
    marginTop: 12,
    alignItems: 'center',
  },
  etaTimerLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  etaTimerValue: {
    fontSize: 24,
    color: '#20D9B6',
    fontWeight: '800',
    marginBottom: 4,
  },
  etaTimerSubtext: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  dataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dataItem: {
    flex: 1,
    alignItems: 'center',
  },
  dataItemDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  dataLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  dataValue: {
    fontSize: 13,
    color: '#20D9B6',
    fontWeight: '700',
  },
  contactSection: {
    marginVertical: 8,
  },
  pulsingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#20D9B6',
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#20D9B6',
  },
  infoTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 6,
  },
  infoSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  bookingInfo: {
    marginBottom: 16,
  },
  bookingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bookingIcon: {
    marginTop: 2,
    marginRight: 12,
  },
  bookingTextContainer: {
    flex: 1,
  },
  bookingLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  bookingValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
  },
  bookingAddressValue: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '500',
    lineHeight: 18,
  },
  estimateBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#20D9B6',
    borderStyle: 'dashed',
  },
  estimateText: {
    fontSize: 13,
    color: '#20D9B6',
    fontWeight: '600',
    textAlign: 'center',
  },
  driverDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  driverDetailText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
    marginLeft: 12,
  },
  ambulanceInfoCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#20D9B6',
  },
  ambulanceNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ambulanceDetails: {
    marginLeft: 12,
    flex: 1,
  },
  ambulanceName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  ambulanceNumber: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  otpOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  otpInlineCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    padding: 14,
    marginBottom: 16,
  },
  otpInlineContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpInlineLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  otpInlineIcon: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    marginRight: 12,
  },
  otpInlineTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  otpInlineSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  otpInlineCodeBox: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  otpInlineCode: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  otpBanner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#10B981',
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
    zIndex: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  otpBannerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  otpBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  otpBannerIcon: {
    fontSize: 24,
    fontWeight: 'bold',
    marginRight: 12,
  },
  otpBannerTextContainer: {
    flex: 1,
  },
  otpBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 2,
  },
  otpBannerSubtitle: {
    fontSize: 12,
    color: '#D1F2EB',
  },
  otpBannerCode: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  otpBannerCodeText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
  },
  otpContainer: {
    backgroundColor: '#fff',
    borderRadius: 24,
    paddingHorizontal: 28,
    paddingVertical: 32,
    alignItems: 'center',
    marginHorizontal: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  otpIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#F0FDF4',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  otpIcon: {
    fontSize: 40,
  },
  otpTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  otpSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
    textAlign: 'center',
  },
  otpCodeContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#20D9B6',
    paddingVertical: 20,
    paddingHorizontal: 32,
    marginBottom: 20,
    minWidth: '80%',
  },
  otpCode: {
    fontSize: 36,
    fontWeight: '900',
    color: '#20D9B6',
    textAlign: 'center',
    letterSpacing: 4,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  otpWarning: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  toastContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  toastText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default AmbulanceSearchScreen;
