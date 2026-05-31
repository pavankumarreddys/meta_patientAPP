import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { MapPin, ChevronDown, Plus } from 'lucide-react-native';
import DeliveryAddressManager from './DeliveryAddressManager';
import { AuthFetch, getAuthToken } from '../../Auth/Auth';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

interface DeliveryAddress {
  id?: number;
  patient_id?: number;
  address_type: 'HOME' | 'OFFICE' | 'WORK' | 'OTHER';
  latitude: number;
  longitude: number;
  address: string;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

interface DeliveryAddressSelectorProps {
  selectedAddress: DeliveryAddress | null;
  onAddressChange: (address: DeliveryAddress | null) => void;
  required?: boolean;
  style?: any;
}

const DeliveryAddressSelector: React.FC<DeliveryAddressSelectorProps> = ({
  selectedAddress,
  onAddressChange,
  required = true,
  style,
}) => {
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [hasCheckedAddresses, setHasCheckedAddresses] = useState(false);

  useEffect(() => {
    checkAndFetchAddresses();
  }, []);

  const checkAndFetchAddresses = async () => {
    try {
      setLoading(true);
      const patientId = dashboardCurrentUser?.id;
      
      if (!patientId) {
        console.error('Patient ID not found');
        setLoading(false);
        return;
      }

      // Check if delivery addresses exist
      const response = await AuthFetch(`delivery-addresses?patient_id=${patientId}`);
      
      if (response && response.addresses && response.addresses.length > 0) {
        setAddresses(response.addresses);
        
        // Auto-select the first active address if none selected
        if (!selectedAddress) {
          const activeAddress = response.addresses.find((addr: DeliveryAddress) => addr.is_active) || response.addresses[0];
          onAddressChange(activeAddress);
        }
        setHasCheckedAddresses(true);
      } else {
        // No addresses found, show address manager immediately
        setAddresses([]);
        setShowModal(true);
      }
    } catch (error) {
      console.error('Error fetching delivery addresses:3', error);
      // If API call fails, assume no addresses exist and show manager
      setShowModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAddressSelect = (address: DeliveryAddress) => {
    onAddressChange(address);
    setShowModal(false);
    // Refresh addresses list
    checkAndFetchAddresses();
  };

  const handleOpenManager = () => {
    setShowModal(true);
  };

  if (loading) {
    return (
      <View style={[styles.container, style]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color="#20D9B6" />
          <Text style={styles.loadingText}>Loading addresses...</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={[styles.container, style]}>
        <View style={styles.header}>
          <View style={styles.labelContainer}>
            <MapPin size={18} color="#20D9B6" />
            <Text style={styles.label}>
              Delivery Address {required && <Text style={styles.required}>*</Text>}
            </Text>
          </View>
          
          {addresses.length > 0 && (
            <TouchableOpacity
              onPress={handleOpenManager}
              style={styles.changeButton}
            >
              <Text style={styles.changeButtonText}>Change</Text>
            </TouchableOpacity>
          )}
        </View>

        {selectedAddress ? (
          <TouchableOpacity
            style={styles.selectedAddressContainer}
            onPress={handleOpenManager}
          >
            <View style={styles.addressInfo}>
              <Text style={styles.addressType}>{selectedAddress.address_type}</Text>
              <Text style={styles.addressText} numberOfLines={2}>
                {selectedAddress.address}
              </Text>
            </View>
            <ChevronDown size={20} color="#666" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.selectButton}
            onPress={handleOpenManager}
          >
            <Plus size={20} color="#20D9B6" />
            <Text style={styles.selectButtonText}>
              {addresses.length > 0 ? 'Select Address' : 'Add Delivery Address'}
            </Text>
          </TouchableOpacity>
        )}

        {required && !selectedAddress && (
          <Text style={styles.errorText}>Please select a delivery address</Text>
        )}
      </View>

      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          // Don't allow closing modal if no addresses exist and it's required
          if (addresses.length === 0 && required && !selectedAddress) {
            Alert.alert(
              'Address Required',
              'Please add a delivery address to continue.',
              [{ text: 'OK' }]
            );
            return;
          }
          setShowModal(false);
        }}
      >
        <DeliveryAddressManager
          onAddressSelect={handleAddressSelect}
          onClose={() => {
            // Don't allow closing if no addresses exist and it's required
            if (addresses.length === 0 && required && !selectedAddress) {
              Alert.alert(
                'Address Required',
                'Please add a delivery address to continue.',
                [{ text: 'OK' }]
              );
              return;
            }
            setShowModal(false);
          }}
          selectedAddressId={selectedAddress?.id}
          showAddNewButton={true}
        />
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#20D9B6',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  required: {
    color: '#ef4444',
  },
  changeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#20D9B6',
  },
  changeButtonText: {
    fontSize: 12,
    color: '#20D9B6',
    fontWeight: '600',
  },
  selectedAddressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  addressInfo: {
    flex: 1,
  },
  addressType: {
    fontSize: 12,
    fontWeight: '600',
    color: '#20D9B6',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },
  selectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f9ff',
    borderWidth: 2,
    borderColor: '#20D9B6',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  selectButtonText: {
    fontSize: 16,
    color: '#20D9B6',
    fontWeight: '600',
    marginLeft: 8,
  },
  errorText: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
    marginLeft: 4,
  },
});

export default DeliveryAddressSelector;
