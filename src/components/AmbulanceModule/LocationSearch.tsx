import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { MapPin, X, Navigation } from 'lucide-react-native';

export interface LocationData {
  address: string;
  latitude: number;
  longitude: number;
}

interface LocationSearchProps {
  label: string;
  placeholder: string;
  value: string;
  onLocationSelect: (location: LocationData) => void;
  onUseCurrentLocation?: () => void;
  showCurrentLocationButton?: boolean;
  onClear?: () => void;
  iconColor?: string;
  onFocus?: () => void;
}

const LocationSearch: React.FC<LocationSearchProps> = ({
  label,
  placeholder,
  value,
  onLocationSelect,
  onUseCurrentLocation,
  showCurrentLocationButton = false,
  onClear,
  iconColor = '#e74c3c',
  onFocus,
}) => {
  const autocompleteRef = useRef<any>(null);

  return (
    <View style={styles.container}>
      <View style={styles.labelContainer}>
        <MapPin size={18} color={iconColor} />
        <Text style={styles.label}>{label}</Text>
      </View>
      
      <GooglePlacesAutocomplete
        ref={autocompleteRef}
        placeholder={placeholder}
        fetchDetails={true}
        onPress={(data, details = null) => {
          if (details) {
            onLocationSelect({
              address: data.description,
              latitude: details.geometry.location.lat,
              longitude: details.geometry.location.lng,
            });
          }
        }}
        query={{
          key: 'AIzaSyCrmF3351j82RVuTZbVBJ-X3ufndylJsvo', // Your Google Maps API Key
          language: 'en',
          components: 'country:in', // Restrict to India, change as needed
        }}
        styles={{
          container: {
            flex: 0,
          },
          textInputContainer: styles.textInputContainer,
          textInput: styles.textInput,
          listView: styles.listView,
          row: styles.row,
          separator: styles.separator,
          description: styles.description,
          poweredContainer: styles.poweredContainer,
        }}
        textInputProps={{
          placeholderTextColor: '#999',
          returnKeyType: 'search',
          onFocus: onFocus,
        }}
        enablePoweredByContainer={false}
        nearbyPlacesAPI="GooglePlacesSearch"
        debounce={300}
        minLength={2}
        renderRightButton={() =>
          value ? (
            <TouchableOpacity
              onPress={() => {
                if (autocompleteRef.current) {
                  autocompleteRef.current.setAddressText('');
                }
                if (onClear) {
                  onClear();
                }
              }}
              style={styles.clearButton}>
              <X size={20} color="#666" />
            </TouchableOpacity>
          ) : null
        }
      />
      
      {showCurrentLocationButton && (
        <TouchableOpacity
          style={styles.currentLocationButton}
          onPress={onUseCurrentLocation}>
          <Navigation size={16} color={iconColor} />
          <Text style={[styles.currentLocationText, { color: iconColor }]}>
            Use current location
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  textInputContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    paddingHorizontal: 12,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  textInput: {
    height: 50,
    fontSize: 16,
    color: '#333',
    flex: 1,
    backgroundColor: 'transparent',
  },
  listView: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  row: {
    padding: 14,
    height: 'auto',
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
  },
  separator: {
    height: 0.5,
    backgroundColor: '#e0e0e0',
    marginLeft: 14,
  },
  description: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  poweredContainer: {
    display: 'none',
  },
  clearButton: {
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currentLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  currentLocationText: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '600',
  },
});

export default LocationSearch;
