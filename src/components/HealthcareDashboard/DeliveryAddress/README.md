# Delivery Address Management System

This system provides comprehensive delivery address management functionality for the pharmacy booking flow, similar to the location handling in the AmbulanceModule.

## Table Structure

The backend uses the following table structure:

```sql
Table: delivery_addresses

Columns:
- id: int AI PK
- patient_id: int
- address_type: enum('HOME','OFFICE','WORK','OTHER')
- latitude: decimal(10,8)
- longitude: decimal(11,8)
- address: text
- is_active: tinyint(1)
- created_at: timestamp
- updated_at: timestamp
```

## Components Overview

### 1. `DeliveryAddressManager`
A full-screen component for managing delivery addresses with map integration.

**Features:**
- Map-based address selection (similar to AmbulanceScreen)
- Address type selection (HOME, OFFICE, WORK, OTHER)
- Current location detection
- Address validation and saving
- List view of existing addresses

**Usage:**
```tsx
import { DeliveryAddressManager } from '../DeliveryAddress';

<DeliveryAddressManager
  onAddressSelect={(address) => handleAddressSelect(address)}
  onClose={() => setShowModal(false)}
  selectedAddressId={selectedAddress?.id}
  showAddNewButton={true}
/>
```

### 2. `DeliveryAddressSelector`
A compact selector component for choosing delivery addresses in forms.

**Features:**
- Auto-check if addresses exist
- Show address manager when no addresses found
- Easy address selection interface
- Integration with existing forms

**Usage:**
```tsx
import { DeliveryAddressSelector } from '../DeliveryAddress';

const [selectedAddress, setSelectedAddress] = useState(null);

<DeliveryAddressSelector
  selectedAddress={selectedAddress}
  onAddressChange={setSelectedAddress}
  required={true}
/>
```

### 3. `useDeliveryAddress` Hook
A custom hook for managing delivery address state throughout the app.

**Features:**
- Automatic address loading
- Address validation
- State management
- API integration

**Usage:**
```tsx
import { useDeliveryAddress } from '../DeliveryAddress';

const {
  addresses,
  loading,
  hasAddresses,
  selectedAddress,
  setSelectedAddress,
  refreshAddresses,
  addAddress,
  checkAddressesExist,
} = useDeliveryAddress();
```

## API Integration

### Required Backend Endpoints

1. **GET** `/delivery-addresses?patient_id={id}` - Fetch addresses
2. **POST** `/delivery-addresses` - Create new address
3. **PUT** `/delivery-addresses/{id}` - Update address
4. **DELETE** `/delivery-addresses/{id}` - Delete address

### API Functions

```tsx
import { 
  checkDeliveryAddressesExist,
  getDeliveryAddresses,
  createDeliveryAddress,
  updateDeliveryAddress,
  deleteDeliveryAddress 
} from '../DeliveryAddress';

// Check if addresses exist
const hasAddresses = await checkDeliveryAddressesExist(patientId);

// Get all addresses
const addresses = await getDeliveryAddresses(patientId);

// Create new address
const newAddress = await createDeliveryAddress({
  patient_id: patientId,
  address_type: 'HOME',
  latitude: 17.4475,
  longitude: 78.3762,
  address: 'Complete address string',
  is_active: true,
});
```

## Integration with Existing Flow

### 1. MedicinesCart Integration

The `MedicinesCart` component has been updated to include delivery address selection:

```tsx
// Added delivery address state
const [selectedDeliveryAddress, setSelectedDeliveryAddress] = useState(null);

// Updated checkout validation
const handleCheckout = () => {
  if (!selectedDeliveryAddress) {
    Alert.alert('Delivery Address Required', 'Please select a delivery address.');
    return;
  }
  // ... rest of checkout logic
};

// Added delivery address selector in UI
<DeliveryAddressSelector
  selectedAddress={selectedDeliveryAddress}
  onAddressChange={setSelectedDeliveryAddress}
  required={true}
/>
```

### 2. MedicinesBookingConfirmed Integration

The confirmation screen now displays delivery address information:

```tsx
// Shows delivery address in confirmation
{deliveryAddress && (
  <View style={styles.addressSection}>
    <Text>{deliveryAddress.address_type}</Text>
    <Text>{deliveryAddress.address}</Text>
  </View>
)}
```

## Location Features (Similar to AmbulanceModule)

### Map Integration
- Uses Google Maps with marker placement
- Drag-and-drop marker adjustment
- Current location detection
- Reverse geocoding for address lookup

### Location Utilities
- Reuses `locationUtils.ts` from AmbulanceModule
- Permission handling
- Current location detection
- Error handling with fallback locations

```tsx
import {
  ensureLocationPermission,
  getCurrentLocation,
} from '../../AmbulanceModule/locationUtils';

// Get current location
const location = await getCurrentLocation();

// Use location for address selection
const address = await getAddressFromCoordinates(
  location.latitude, 
  location.longitude
);
```

## Usage Patterns

### Pattern 1: Check and Create Flow
```tsx
const checkAndCreateAddress = async () => {
  const hasAddresses = await checkDeliveryAddressesExist(patientId);
  
  if (!hasAddresses) {
    // Show address creation flow
    setShowAddressManager(true);
  } else {
    // Show address selection
    setShowAddressSelector(true);
  }
};
```

### Pattern 2: Required Address Validation
```tsx
const validateCheckout = () => {
  if (!selectedDeliveryAddress) {
    Alert.alert(
      'Address Required',
      'Please select a delivery address to continue.',
      [{ text: 'OK' }]
    );
    return false;
  }
  return true;
};
```

### Pattern 3: Auto-Selection
```tsx
useEffect(() => {
  if (addresses.length > 0 && !selectedAddress) {
    // Auto-select first active address
    const activeAddress = addresses.find(addr => addr.is_active) || addresses[0];
    setSelectedAddress(activeAddress);
  }
}, [addresses, selectedAddress]);
```

## Configuration

### Environment Variables
Ensure you have the Google Maps API key configured:

```env
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### Permissions
Add location permissions to your app configuration:

**iOS (Info.plist):**
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>This app needs location access for delivery address selection.</string>
```

**Android (android/app/src/main/AndroidManifest.xml):**
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
```

## Styling

All components use consistent theming with the app's color scheme:
- Primary color: `#20D9B6`
- Error color: `#ef4444`
- Border color: `#e0e0e0`

Components are designed to match the existing UI patterns in the app.

## Testing

Test the integration by:

1. **No Addresses Scenario:**
   - Clear any existing addresses
   - Open pharmacy cart
   - Verify address manager opens automatically

2. **Address Selection:**
   - Add multiple addresses
   - Verify selection works correctly
   - Test checkout validation

3. **Location Functionality:**
   - Test current location detection
   - Test map marker placement
   - Test address geocoding

4. **Error Handling:**
   - Test with location permissions denied
   - Test with network errors
   - Test with invalid data

## Migration Notes

If you have existing pharmacy bookings without addresses:
1. Existing users will be prompted to add addresses on first use
2. The system gracefully handles missing address data
3. Checkout will require address selection going forward

## Support

This system integrates with the existing authentication, navigation, and state management systems in the app. It reuses location utilities from the AmbulanceModule for consistency and reliability.
