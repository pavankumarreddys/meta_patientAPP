import { AuthFetch, AuthPost, AuthPut } from '../../Auth/Auth';

export interface DeliveryAddress {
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

/**
 * Check if delivery addresses exist for a patient
 */
export const checkDeliveryAddressesExist = async (patientId: number | string): Promise<boolean> => {
  try {
    const response = await AuthFetch(`/deliveryaddress/patient/${patientId}`);
    console.log('📥 Fetched delivery addresses:', response);
    return response && response?.data && response?.data?.length > 0;
  } catch (error) {
    console.error('Error checking delivery addresses:', error);
    return false;
  }
};

/**
 * Get all delivery addresses for a patient
 */
export const getDeliveryAddresses = async (patientId: number | string): Promise<DeliveryAddress[]> => {
  try {
    const response = await AuthFetch(`/deliveryaddress/patient/${patientId}`);
    return response?.data || [];
  } catch (error) {
    console.error('Error fetching delivery addresses:1', error);
    return [];
  }
};

/**
 * Create a new delivery address
 */
export const createDeliveryAddress = async (address: Omit<DeliveryAddress, 'id' | 'created_at' | 'updated_at'>): Promise<DeliveryAddress | null> => {
  try {
    const response = await AuthPost('deliveryaddress', address);
    return response?.address || null;
  } catch (error) {
    console.error('Error creating delivery address:', error);
    return null;
  }
};

/**
 * Update an existing delivery address
 */
export const updateDeliveryAddress = async (id: number, address: Partial<DeliveryAddress>): Promise<boolean> => {
  try {
    const response = await AuthPost(`deliveryaddress/${id}`, address);
    return response?.success === true;
  } catch (error) {
    console.error('Error updating delivery address:', error);
    return false;
  }
};

/**
 * Delete a delivery address
 */
export const deleteDeliveryAddress = async (id: number): Promise<boolean> => {
  try {
    const response = await AuthPost(`deliveryaddress/${id}/delete`, {});
    return response?.success === true;
  } catch (error) {
    console.error('Error deleting delivery address:', error);
    return false;
  }
};

/**
 * Set an address as active (and make others inactive)
 */
export const setActiveDeliveryAddress = async (addressId: number, patientId: number | string): Promise<boolean> => {
  try {
    const response = await AuthPut(`deliveryaddress/patient/${patientId}/address/${addressId}/setactive`, {});
    return response?.success === true;
  } catch (error) {
    console.error('Error setting active delivery address:', error);
    return false;
  }
};
