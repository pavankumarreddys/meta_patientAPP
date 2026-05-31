import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MapPin } from 'lucide-react-native';
import { useDeliveryAddress } from './useDeliveryAddress';

/**
 * Example component showing how to use the delivery address functionality
 * This demonstrates the integration pattern for any screen that needs delivery addresses
 */
const ExampleDeliveryIntegration: React.FC = () => {
  const {
    addresses,
    loading,
    hasAddresses,
    selectedAddress,
    setSelectedAddress,
    checkAddressesExist,
  } = useDeliveryAddress();

  const handleCheckAddresses = async () => {
    const exists = await checkAddressesExist();
    Alert.alert(
      'Addresses Check',
      exists ? 'You have delivery addresses!' : 'No delivery addresses found. Please add one.',
      [{ text: 'OK' }]
    );
  };

  const handleProceedToCheckout = () => {
    if (!selectedAddress) {
      Alert.alert(
        'Address Required',
        'Please select a delivery address before proceeding.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Proceed with checkout logic
    Alert.alert(
      'Proceeding to Checkout',
      `Delivery to: ${selectedAddress.address}`,
      [{ text: 'OK' }]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Delivery Address Integration Example</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Status</Text>
        <Text>Has Addresses: {hasAddresses ? 'Yes' : 'No'}</Text>
        <Text>Loading: {loading ? 'Yes' : 'No'}</Text>
        <Text>Total Addresses: {addresses.length}</Text>
      </View>

      {selectedAddress && (
        <View style={styles.selectedSection}>
          <View style={styles.selectedHeader}>
            <MapPin size={18} color="#20D9B6" />
            <Text style={styles.selectedTitle}>Selected Address</Text>
          </View>
          <Text style={styles.addressType}>{selectedAddress.address_type}</Text>
          <Text style={styles.addressText}>{selectedAddress.address}</Text>
        </View>
      )}

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={handleCheckAddresses}>
          <Text style={styles.buttonText}>Check Addresses</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]} 
          onPress={handleProceedToCheckout}
        >
          <Text style={[styles.buttonText, styles.primaryButtonText]}>
            Proceed to Checkout
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.addressList}>
        <Text style={styles.sectionTitle}>All Addresses</Text>
        {addresses.map((address) => (
          <TouchableOpacity
            key={address.id}
            style={[
              styles.addressItem,
              selectedAddress?.id === address.id && styles.selectedAddressItem,
            ]}
            onPress={() => setSelectedAddress(address)}
          >
            <Text style={styles.addressItemType}>{address.address_type}</Text>
            <Text style={styles.addressItemText} numberOfLines={1}>
              {address.address}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  section: {
    backgroundColor: '#f8f9fa',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  selectedSection: {
    backgroundColor: '#e8f5e8',
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#20D9B6',
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  selectedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#20D9B6',
    marginLeft: 6,
  },
  addressType: {
    fontSize: 12,
    color: '#20D9B6',
    fontWeight: '600',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#333',
  },
  buttonContainer: {
    gap: 12,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#20D9B6',
  },
  buttonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  addressList: {
    flex: 1,
  },
  addressItem: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  selectedAddressItem: {
    borderColor: '#20D9B6',
    backgroundColor: '#e8f5e8',
  },
  addressItemType: {
    fontSize: 12,
    color: '#20D9B6',
    fontWeight: '600',
    marginBottom: 2,
  },
  addressItemText: {
    fontSize: 13,
    color: '#666',
  },
});

export default ExampleDeliveryIntegration;
