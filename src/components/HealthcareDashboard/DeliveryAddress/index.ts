export { default as DeliveryAddressManager } from './DeliveryAddressManager';
export { default as DeliveryAddressSelector } from './DeliveryAddressSelector';
export { useDeliveryAddress } from './useDeliveryAddress';

// API Functions
export {
  checkDeliveryAddressesExist,
  getDeliveryAddresses,
  createDeliveryAddress,
  updateDeliveryAddress,
  deleteDeliveryAddress,
} from './deliveryAddressApi';

// Types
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
