import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Dimensions,
  ScrollView,
  Platform,
  KeyboardAvoidingView,
  Keyboard,
  Linking,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, MapPressEvent } from 'react-native-maps';
import { Ambulance, MapPin, Navigation, X, Phone, Edit2, AlertCircle } from 'lucide-react-native';
import LocationSearch, { LocationData } from './LocationSearch';
import {
  ensureLocationPermission,
  getCurrentLocation,
  Location,
} from './locationUtils';
import {
  getDirections,
  DirectionsResult,
  RouteCoordinates,
  getMapPadding,
} from './directionsUtils';
import { calculateDistanceFromLocations } from './calculationsUtils';
import { GOOGLE_MAPS_API_KEY } from '@env';
import { AuthPost, getAuthToken } from '../Auth/Auth';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../Routing/NavigationTypes';

const { width, height } = Dimensions.get('window');

// Default location (San Francisco) as fallback
const DEFAULT_LOCATION = {
 latitude: 17.4475,
  longitude: 78.3762,
};

type MarkerMode = 'pickup' | 'destination' | null;

type AmbulanceScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Ambulance'>;
const AmbulanceScreen = () => {
  const navigation = useNavigation<AmbulanceScreenNavigationProp>();
  const mapRef = useRef<MapView>(null);
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [pickupLocation, setPickupLocation] = useState<LocationData | null>(null);
  const [destinationLocation, setDestinationLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [markerMode, setMarkerMode] = useState<MarkerMode>(null);
  const [showSearchPanel, setShowSearchPanel] = useState(false); // Initially hidden - show only map
  const [activeSearchField, setActiveSearchField] = useState<'pickup' | 'destination' | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  // console.log('🚑 AmbulanceScreen rendered. Current User:', dashboardCurrentUser);
  // Route visualization state
  const [routeCoordinates, setRouteCoordinates] = useState<RouteCoordinates[]>([]);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [fetchingRoute, setFetchingRoute] = useState(false);

  useEffect(() => {
    initializeLocation();

    // Keyboard listeners
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false)
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const initializeLocation = async () => {
    try {
      console.log('Requesting location permission...');
      const hasPermission = await ensureLocationPermission();
      
      if (!hasPermission) {
        console.log('Location permission denied');
        Alert.alert(
          'Permission Required',
          'Location access is required to use ambulance services.',
          [
            { text: 'Cancel', style: 'cancel', onPress: () => setLoading(false) },
            { 
              text: 'Retry', 
              onPress: () => {
                setLoading(true);
                setTimeout(initializeLocation, 500);
              }
            }
          ]
        );
        return;
      }

      console.log('Getting current location...');
      const location = await getCurrentLocation();
      console.log('Location obtained:', location);
      setCurrentLocation(location);
      
      // Set pickup location to current location with actual address
      const address = await getAddressFromCoordinates(location.latitude, location.longitude);
      setPickupLocation({
        address: address,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      
      setLoading(false);
    } catch (error: any) {
      console.error('Error getting location:', error);
      
      // Provide more specific error messages
      let errorMessage = 'Failed to get your current location. Please try again.';
      if (error.code === 1) {
        errorMessage = 'Location permission denied. Please enable location access in settings.';
      } else if (error.code === 2) {
        errorMessage = 'Location unavailable. Please check if location services are enabled.';
      } else if (error.code === 3) {
        errorMessage = 'Location request timed out. Please try again.';
      }
      
      Alert.alert(
        'Location Error',
        errorMessage,
        [
          { 
            text: 'Use Default Location', 
            onPress: () => {
              console.log('Using default location');
              setCurrentLocation(DEFAULT_LOCATION);
              setLoading(false);
            }
          },
          { 
            text: 'Retry', 
            onPress: () => {
              setLoading(true);
              setTimeout(initializeLocation, 500);
            }
          }
        ]
      );
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      setLoading(true);
      if (!currentLocation) {
        const location = await getCurrentLocation();
        setCurrentLocation(location);
        const address = await getAddressFromCoordinates(location.latitude, location.longitude);
        setPickupLocation({
          address: address,
          latitude: location.latitude,
          longitude: location.longitude,
        });
      } else {
        const address = await getAddressFromCoordinates(currentLocation.latitude, currentLocation.longitude);
        setPickupLocation({
          address: address,
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        });
      }
      setLoading(false);
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert('Error', 'Failed to get your current location. Please enter address manually.');
      setLoading(false);
    }
  };

  const handleSOS = () => {
    Alert.alert(
      'Emergency SOS',
      'This will initiate an emergency ambulance search. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue SOS',
          onPress: () => {
            // Navigate to SOS Search screen with current location
            navigation.navigate('SOSSearch', {
              pickupLocation: pickupLocation ? {
                latitude: pickupLocation.latitude,
                longitude: pickupLocation.longitude,
                address: pickupLocation.address,
              } : currentLocation ? {
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
                address: 'Current Location',
              } : undefined,
            });
          },
          style: 'destructive',
        },
      ]
    );
  };

  // Reverse geocoding: Convert coordinates to address
  const getAddressFromCoordinates = async (latitude: number, longitude: number): Promise<string> => {
    try {
      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status === 'OK' && data.results && data.results.length > 0) {
        // Get the formatted address
        return data.results[0].formatted_address;
      } else {
        // Fallback to coordinates if geocoding fails
        return `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
      }
    } catch (error) {
      console.error('Error getting address from coordinates:', error);
      return `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
    }
  };

  const handleMapPress = async (event: MapPressEvent) => {
    if (!markerMode) return;

    const { latitude, longitude } = event.nativeEvent.coordinate;
    
    // Show loading state
    setLoading(true);
    
    // Get address from coordinates
    const address = await getAddressFromCoordinates(latitude, longitude);

    if (markerMode === 'pickup') {
      setPickupLocation({ address, latitude, longitude });
      setMarkerMode(null);
    } else if (markerMode === 'destination') {
      setDestinationLocation({ address, latitude, longitude });
      setMarkerMode(null);
    }
    
    setLoading(false);
  };

  const handleMarkerDragEnd = async (
    type: 'pickup' | 'destination',
    event: any
  ) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    
    // Show loading state
    setLoading(true);
    
    // Get address from coordinates
    const address = await getAddressFromCoordinates(latitude, longitude);

    if (type === 'pickup') {
      setPickupLocation({ address, latitude, longitude });
    } else {
      setDestinationLocation({ address, latitude, longitude });
    }
    
    setLoading(false);
  };

  const handleLocationSelect = (location: LocationData, field: 'pickup' | 'destination') => {
    if (field === 'pickup') {
      setPickupLocation(location);
      // Center map on pickup location
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }, 1000);
      }
    } else {
      setDestinationLocation(location);
      // Center map on destination
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }, 1000);
      }
    }
    setActiveSearchField(null);
    Keyboard.dismiss();
  };

  const handleClearLocation = (field: 'pickup' | 'destination') => {
    if (field === 'pickup') {
      setPickupLocation(null);
      // Clear route when pickup is cleared
      setRouteCoordinates([]);
      setRouteInfo(null);
    } else {
      setDestinationLocation(null);
      // Clear route when destination is cleared
      setRouteCoordinates([]);
      setRouteInfo(null);
    }
    
    // Set active search field and open search panel
    setActiveSearchField(field);
    setShowSearchPanel(true);
  };

  // Fetch route when both pickup and destination are selected
  const fetchRoute = async () => {
    if (!pickupLocation || !destinationLocation) {
      setRouteCoordinates([]);
      setRouteInfo(null);
      return;
    }

    try {
      setFetchingRoute(true);
      console.log('🗺️ Fetching route from Directions API...');

      const result: DirectionsResult = await getDirections(
        { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
        { latitude: destinationLocation.latitude, longitude: destinationLocation.longitude }
      );

      setRouteCoordinates(result.coordinates);
      setRouteInfo({
        distance: result.distance,
        duration: result.duration,
      });

      // Auto-zoom map to fit the entire route
      if (mapRef.current && result.coordinates.length > 0) {
        const padding = getMapPadding();
        mapRef.current.fitToCoordinates(result.coordinates, {
          edgePadding: padding,
          animated: true,
        });
      }

      console.log('✅ Route rendered successfully');
    } catch (error) {
      console.error('❌ Error fetching route:', error);
      Alert.alert(
        'Route Error',
        'Could not fetch route between locations. Please check your internet connection.',
        [{ text: 'OK' }]
      );
    } finally {
      setFetchingRoute(false);
    }
  };

  const handleMapReady = () => {
    setMapReady(true);
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  const handleBookAmbulance = async () => {
    if (!pickupLocation) {
      Alert.alert('Missing Information', 'Please select a pickup location.');
      return;
    }

    if (!destinationLocation) {
      Alert.alert('Missing Information', 'Please select a destination location.');
      return;
    }

    const distance = calculateDistanceFromLocations(
      { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
      { latitude: destinationLocation.latitude, longitude: destinationLocation.longitude }
    );

//     {
//   "fromLatitude": 17.385100,
//   "fromLongitude": 78.486700,
//   "toLatitude": 17.450000,
//   "toLongitude": 78.500000
// }

const payload = {
  fromLatitude: pickupLocation.latitude,
  fromLongitude: pickupLocation.longitude,
  fromAddress: pickupLocation.address,
  toLatitude: destinationLocation.latitude,
  toLongitude: destinationLocation.longitude,
  toAddress: destinationLocation.address,
};

try{

  console.log('🚑 Booking ambulance with payload:', payload);
  // /ambulance/bookAmbulance?patientID=4186
  const patientID = dashboardCurrentUser?.id;
  const token = await getAuthToken();
  const response = await AuthPost(`ambulance/bookAmbulance?patientID=${patientID}`, payload, token || undefined);
  console.log('Ambulance booking response:', response);

  // Navigate to search screen if booking was successful
  if (response && (response.status === 'success' || response.bookingID)) {
    //here we need to pass driverIds to server via socket io
    const { driverIds } = response;
   
    navigation.navigate('AmbulanceSearch', {
      bookingID: response.bookingID,
      driversNotified: response.driversNotified || 0,
      pickupLocation: {
        latitude: pickupLocation.latitude,
        longitude: pickupLocation.longitude,
        address: pickupLocation.address,
      },
      destinationLocation: {
        latitude: destinationLocation.latitude,
        longitude: destinationLocation.longitude,
        address: destinationLocation.address,
      },
    });
  } else {
    Alert.alert(
      'Booking Error',
      'Could not complete ambulance booking. Please try again.',
      [{ text: 'OK' }]
    );
  }

}catch(error){
  console.log('Error booking ambulance:', error);
  Alert.alert(
    'Booking Error',
    'Could not book ambulance. Please try again later.',
    [{ text: 'OK' }]
  );
}

    // Alert.alert(
    //   'Confirm Booking',
    //   `Distance: ${distance.toFixed(2)} km\n\nFrom: ${pickupLocation.address}\nTo: ${destinationLocation.address}`,
    //   [
    //     { text: 'Cancel', style: 'cancel' },
    //     {
    //       text: 'Confirm',
    //       onPress: () => {
    //         // TODO: Implement actual booking logic
    //         Alert.alert('Success', 'Ambulance booked successfully!');
    //       },
    //     },
    //   ]
    // );
  };

  const centerMapOnLocations = () => {
    if (mapRef.current && pickupLocation && destinationLocation) {
      mapRef.current.fitToCoordinates(
        [
          { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
          { latitude: destinationLocation.latitude, longitude: destinationLocation.longitude },
        ],
        {
          edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
          animated: true,
        }
      );
    }
  };

  // Fetch route when both locations are set
  useEffect(() => {
    if (pickupLocation && destinationLocation && mapReady) {
      fetchRoute();
    }
  }, [pickupLocation, destinationLocation, mapReady]);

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
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Hide map when actively searching to show full search interface */}
        {!activeSearchField && (
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              provider={PROVIDER_GOOGLE}
              style={styles.map}
              initialRegion={{
                latitude: currentLocation?.latitude || DEFAULT_LOCATION.latitude,
                longitude: currentLocation?.longitude || DEFAULT_LOCATION.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              onMapReady={handleMapReady}
              onPress={handleMapPress}
              showsUserLocation={true}
              showsMyLocationButton={false}
            >
            {pickupLocation && (
              <Marker
                coordinate={{
                  latitude: pickupLocation.latitude,
                  longitude: pickupLocation.longitude,
                }}
                title="Pickup Location"
                description={pickupLocation.address}
                pinColor="#20D9B6"
                draggable
                onDragEnd={(e) => handleMarkerDragEnd('pickup', e)}
              />
            )}
            {destinationLocation && (
              <Marker
                coordinate={{
                  latitude: destinationLocation.latitude,
                  longitude: destinationLocation.longitude,
                }}
                title="Destination"
                description={destinationLocation.address}
                pinColor="#e74c3c"
                draggable
                onDragEnd={(e) => handleMarkerDragEnd('destination', e)}
              />
            )}
            
            {/* Theme colored route line between pickup and destination */}
            {routeCoordinates.length > 0 && (
              <Polyline
                coordinates={routeCoordinates}
                strokeColor="#20D9B6" // Theme color
                strokeWidth={5}
                lineCap="round"
                lineJoin="round"
              />
            )}
          </MapView>

          {/* Floating buttons on map */}
          {!keyboardVisible && (
            <View style={styles.mapControls}>
              <TouchableOpacity
                style={[
                  styles.mapControlButton,
                  markerMode === 'pickup' && styles.mapControlButtonActive,
                ]}
                onPress={() => setMarkerMode(markerMode === 'pickup' ? null : 'pickup')}>
                <MapPin size={20} color={markerMode === 'pickup' ? '#fff' : '#20D9B6'} />
                <Text style={[
                  styles.mapControlButtonText,
                  markerMode === 'pickup' && styles.mapControlButtonTextActive
                ]}>
                  {markerMode === 'pickup' ? 'Tap map' : 'Set Pickup'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.mapControlButton,
                  markerMode === 'destination' && styles.mapControlButtonActive,
                ]}
                onPress={() => setMarkerMode(markerMode === 'destination' ? null : 'destination')}>
                <MapPin size={20} color={markerMode === 'destination' ? '#fff' : '#e74c3c'} />
                <Text style={[
                  styles.mapControlButtonText,
                  markerMode === 'destination' && styles.mapControlButtonTextActive
                ]}>
                  {markerMode === 'destination' ? 'Tap map' : 'Set Dest'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Main Action Buttons - Only visible when search panel is closed */}
          {!showSearchPanel && !keyboardVisible && (
            <View style={styles.mainButtonsContainer}>
              <TouchableOpacity
                style={styles.sosButton}
                onPress={handleSOS}>
                <AlertCircle size={24} color="#fff" />
                <Text style={styles.sosButtonText}>SOS</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mainBookButton}
                onPress={() => {
                  setShowSearchPanel(true);
                  setActiveSearchField('pickup');
                }}>
                <Ambulance size={24} color="#fff" />
                <Text style={styles.mainBookButtonText}>Book Ambulance</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        )}

        {/* Search Container - Full screen when editing */}
        {(showSearchPanel || activeSearchField) && (
            <View style={[
              styles.searchContainer,
              keyboardVisible && styles.searchContainerExpanded,
              activeSearchField && styles.searchContainerFullScreen
            ]}>
              <View style={styles.searchHeader}>
                <Text style={styles.searchHeaderTitle}>Book Ambulance</Text>
                <TouchableOpacity onPress={() => {
                  setShowSearchPanel(false);
                  setActiveSearchField(null);
                  Keyboard.dismiss();
                }}>
                  <X size={24} color="#fff" />
                </TouchableOpacity>
              </View>
              
              <ScrollView
                style={styles.searchScrollView}
                contentContainerStyle={styles.searchContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
              >
                {/* Timeline-style Location Display */}
                <View style={styles.timelineContainer}>
                  {/* Pickup Location */}
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineIconContainer}>
                      <View style={[styles.timelineDot, styles.pickupDot]} />
                      {(pickupLocation && destinationLocation) && (
                        <View style={styles.timelineLine} />
                      )}
                    </View>
                    
                    <View style={styles.timelineContent}>
                      <View style={styles.timelineHeader}>
                        <View style={styles.timelineLabelRow}>
                          <MapPin size={16} color="#20D9B6" />
                          <Text style={styles.timelineLabel}>Pickup Location</Text>
                        </View>
                        {pickupLocation && (
                          <TouchableOpacity 
                            onPress={() => handleClearLocation('pickup')}
                            style={styles.timelineEditButton}
                          >
                            <Edit2 size={14} color="#20D9B6" />
                          </TouchableOpacity>
                        )}
                      </View>
                      
                      {pickupLocation ? (
                        <View style={styles.timelineLocationBox}>
                          <Text style={styles.timelineLocationText} numberOfLines={2}>
                            {pickupLocation.address}
                          </Text>
                        </View>
                      ) : (
                        <LocationSearch
                          label=""
                          placeholder="Search pickup address"
                          value={pickupLocation?.address || ''}
                          onLocationSelect={(location) => handleLocationSelect(location, 'pickup')}
                          onUseCurrentLocation={handleUseCurrentLocation}
                          showCurrentLocationButton={true}
                          onClear={() => handleClearLocation('pickup')}
                          iconColor="#20D9B6"
                          onFocus={() => {
                            setShowSearchPanel(true);
                            setActiveSearchField('pickup');
                          }}
                        />
                      )}

                      {/* Route Info - Only show when both locations are set */}
                      {pickupLocation && destinationLocation && (
                        <View style={styles.routeInfoInline}>
                          {fetchingRoute ? (
                            <View style={styles.routeLoadingContainer}>
                              <ActivityIndicator size="small" color="#20D9B6" />
                              <Text style={styles.routeLoadingText}>Calculating...</Text>
                            </View>
                          ) : routeInfo ? (
                            <View style={styles.routeInfoDetails}>
                              <View style={styles.routeInfoBadge}>
                                <Navigation size={14} color="#20D9B6" />
                                <Text style={styles.routeInfoText}>{routeInfo.distance}</Text>
                              </View>
                              <View style={styles.routeInfoDivider} />
                              <View style={styles.routeInfoBadge}>
                                <Text style={styles.routeInfoText}>{routeInfo.duration}</Text>
                              </View>
                            </View>
                          ) : (
                            <View style={styles.routeInfoDetails}>
                              <View style={styles.routeInfoBadge}>
                                <Navigation size={14} color="#20D9B6" />
                                <Text style={styles.routeInfoText}>
                                  {calculateDistanceFromLocations(
                                    { latitude: pickupLocation.latitude, longitude: pickupLocation.longitude },
                                    { latitude: destinationLocation.latitude, longitude: destinationLocation.longitude }
                                  ).toFixed(1)} km
                                </Text>
                              </View>
                            </View>
                          )}
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Destination Location */}
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineIconContainer}>
                      <View style={[styles.timelineDot, styles.destinationDot]} />
                    </View>
                    
                    <View style={styles.timelineContent}>
                      <View style={styles.timelineHeader}>
                        <View style={styles.timelineLabelRow}>
                          <MapPin size={16} color="#e74c3c" />
                          <Text style={styles.timelineLabel}>Destination</Text>
                        </View>
                        {destinationLocation && (
                          <TouchableOpacity 
                            onPress={() => handleClearLocation('destination')}
                            style={styles.timelineEditButton}
                          >
                            <Edit2 size={14} color="#e74c3c" />
                          </TouchableOpacity>
                        )}
                      </View>
                      
                      {destinationLocation ? (
                        <View style={styles.timelineLocationBox}>
                          <Text style={styles.timelineLocationText} numberOfLines={2}>
                            {destinationLocation.address}
                          </Text>
                        </View>
                      ) : (
                        <LocationSearch
                          label=""
                          placeholder="Search destination address"
                          value={destinationLocation?.address || ''}
                          onLocationSelect={(location) => handleLocationSelect(location, 'destination')}
                          onClear={() => handleClearLocation('destination')}
                          iconColor="#e74c3c"
                          onFocus={() => {
                            setShowSearchPanel(true);
                            setActiveSearchField('destination');
                          }}
                        />
                      )}
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.bookButton,
                    (!pickupLocation || !destinationLocation) && styles.bookButtonDisabled,
                  ]}
                  onPress={handleBookAmbulance}
                  disabled={!pickupLocation || !destinationLocation}
                >
                  <Ambulance size={20} color="#fff" />
                  <Text style={styles.bookButtonText}>Book Now</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#20D9B6',
    fontWeight: '500',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapControls: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 20,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  mapControlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  mapControlButtonActive: {
    backgroundColor: '#20D9B6',
  },
  mapControlButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  mapControlButtonTextActive: {
    color: '#fff',
  },
  togglePanelButton: {
    position: 'absolute',
    top: height * 0.4 - 40,
    left: width / 2 - 40,
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  togglePanelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  searchContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  searchContainerExpanded: {
    maxHeight: height * 0.9,
  },
  searchContainerFullScreen: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '100%',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    backgroundColor: '#fff',
  },
  mainButtonsContainer: {
    position: 'absolute',
    bottom: 40,
    left: 20,
    right: 20,
    flexDirection: 'row',
    gap: 12,
  },
  sosButton: {
    flex: 1,
    backgroundColor: '#EF4444',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  sosButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  mainBookButton: {
    flex: 2,
    backgroundColor: '#20D9B6',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  mainBookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  searchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#20D9B6',
    borderBottomWidth: 1,
    borderBottomColor: '#20D9B6',
  },
  searchHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  searchScrollView: {
    flex: 1,
  },
  searchContent: {
    padding: 16,
    paddingBottom: 30,
  },
  // Timeline Styles
  timelineContainer: {
    marginBottom: 16,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  timelineIconContainer: {
    width: 40,
    alignItems: 'center',
    paddingTop: 8,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    backgroundColor: '#fff',
    zIndex: 2,
  },
  pickupDot: {
    borderColor: '#20D9B6',
  },
  destinationDot: {
    borderColor: '#e74c3c',
  },
  timelineLine: {
    width: 3,
    backgroundColor: '#20D9B6',
    marginTop: 4,
    flex: 1,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timelineLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timelineLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  timelineEditButton: {
    padding: 6,
    borderRadius: 6,
  },
  timelineLocationBox: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  timelineLocationText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
  },
  routeInfoInline: {
    backgroundColor: '#f0fdf4',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#20D9B6',
    borderStyle: 'dashed',
    marginTop: 12,
    marginBottom: 8,
  },
  routeInfoContainer: {
    flexDirection: 'row',
    marginVertical: 8,
    marginBottom: 12,
  },
  routeInfoLeftSpace: {
    width: 40,
  },
  routeInfoContent: {
    flex: 1,
    backgroundColor: '#f0fdf4',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#20D9B6',
    borderStyle: 'dashed',
  },
  routeInfoDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeInfoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  routeInfoDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#20D9B6',
    marginHorizontal: 12,
    opacity: 0.3,
  },
  routeInfoText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#20D9B6',
  },
  locationCard: {
    backgroundColor: 'transparent',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#20D9B6',
  },
  locationCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  locationLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  editButton: {
    padding: 5,
    backgroundColor: '#fff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedLocationContainer: {
    backgroundColor: '#fff',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  selectedLocationText: {
    fontSize: 13,
    color: '#333',
    lineHeight: 18,
  },
  distanceCard: {
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2196F3',
  },
  routeInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  routeLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  routeLoadingText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#2196F3',
    fontWeight: '500',
  },
  distanceLabel: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  distanceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  durationValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#20D9B6',
  },
  bookButton: {
    backgroundColor: '#20D9B6',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    width: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  bookButtonDisabled: {
    backgroundColor: '#ccc',
    ...Platform.select({
      ios: {
        shadowColor: '#999',
      },
    }),
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default AmbulanceScreen;
