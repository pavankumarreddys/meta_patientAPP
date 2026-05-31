import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { 
  DeliveryAddress, 
  checkDeliveryAddressesExist, 
  getDeliveryAddresses, 
  createDeliveryAddress 
} from './index';

export interface UseDeliveryAddressReturn {
  addresses: DeliveryAddress[];
  loading: boolean;
  error: string | null;
  hasAddresses: boolean;
  selectedAddress: DeliveryAddress | null;
  setSelectedAddress: (address: DeliveryAddress | null) => void;
  refreshAddresses: () => Promise<void>;
  addAddress: (address: Omit<DeliveryAddress, 'id' | 'created_at' | 'updated_at'>) => Promise<DeliveryAddress | null>;
  checkAddressesExist: () => Promise<boolean>;
}

/**
 * Hook for managing delivery addresses throughout the app
 */
export const useDeliveryAddress = (): UseDeliveryAddressReturn => {
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<DeliveryAddress | null>(null);

  const patientId = dashboardCurrentUser?.id;

  const refreshAddresses = useCallback(async () => {
    if (!patientId) {
      setError('Patient ID not found');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const fetchedAddresses = await getDeliveryAddresses(patientId);
      setAddresses(fetchedAddresses);
      
      // Auto-select first active address if none selected
      if (!selectedAddress && fetchedAddresses.length > 0) {
        const activeAddress = fetchedAddresses.find(addr => addr.is_active) || fetchedAddresses[0];
        setSelectedAddress(activeAddress);
      }
    } catch (err) {
      console.error('Error refreshing addresses:', err);
      setError('Failed to load delivery addresses');
    } finally {
      setLoading(false);
    }
  }, [patientId, selectedAddress]);

  const addAddress = useCallback(async (addressData: Omit<DeliveryAddress, 'id' | 'created_at' | 'updated_at'>): Promise<DeliveryAddress | null> => {
    if (!patientId) {
      setError('Patient ID not found');
      return null;
    }

    try {
      setLoading(true);
      const newAddress = await createDeliveryAddress({
        ...addressData,
        patient_id: patientId,
      });
      
      if (newAddress) {
        // Refresh addresses to get updated list
        await refreshAddresses();
        return newAddress;
      }
      return null;
    } catch (err) {
      console.error('Error adding address:', err);
      setError('Failed to add delivery address');
      return null;
    } finally {
      setLoading(false);
    }
  }, [patientId, refreshAddresses]);

  const checkAddressesExist = useCallback(async (): Promise<boolean> => {
    if (!patientId) {
      return false;
    }

    try {
      return await checkDeliveryAddressesExist(patientId);
    } catch (err) {
      console.error('Error checking addresses exist:', err);
      return false;
    }
  }, [patientId]);

  // Load addresses on mount or when patientId changes
  useEffect(() => {
    if (patientId) {
      refreshAddresses();
    }
  }, [patientId, refreshAddresses]);

  return {
    addresses,
    loading,
    error,
    hasAddresses: addresses.length > 0,
    selectedAddress,
    setSelectedAddress,
    refreshAddresses,
    addAddress,
    checkAddressesExist,
  };
};
