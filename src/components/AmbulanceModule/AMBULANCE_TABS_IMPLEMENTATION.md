# Ambulance Module - Bottom Tab Navigation Implementation

## 📱 Overview
Created a dedicated ambulance module with bottom tab navigation, accessible from the main dashboard footer. When users click the ambulance icon 🚑 in the main footer, they now navigate to a full-featured ambulance service with 4 tabs.

## 🏗️ Architecture

### Navigation Structure
```
Dashboard Footer (🏠 📅 🚑 👤)
    ↓ Click 🚑
AmbulanceModule (Bottom Tabs)
    ├── Location Tab (📍)
    ├── ActiveRide Tab (🧭)
    ├── History Tab (🕐)
    └── Settings Tab (⚙️)
```

## 📂 New Files Created

### 1. **AmbulanceNavigator.tsx** (Main Container)
- Bottom tab navigator with 4 tabs
- Custom styling with theme colors (#20D9B6)
- Icon integration using lucide-react-native
- Tab configuration:
  - Location → MapPin icon
  - ActiveRide → Navigation icon
  - History → Clock icon
  - Settings → Settings icon

### 2. **AmbulanceLocationScreen.tsx** (Location Tab)
**Features:**
- Real-time current location detection
- Auto-fetch location with Google Geocoding
- "Refresh Location" button
- "Book Ambulance Now" CTA button
- Info cards (Quick Response, Live Tracking, Trained Staff)
- Emergency notice with 108 number
- Coordinates display
- Location permission handling
- Navigation to booking screen

**Key Sections:**
- Current location card with address
- Coordinates display (latitude, longitude)
- Three info cards highlighting features
- Emergency call-out box
- Book ambulance button (navigates to legacy Ambulance screen)

### 3. **ActiveRideScreen.tsx** (Active Ride Tab)
**Features:**
- Real-time socket integration (AMBULANCE_LIVE_LOCATION)
- Live ride tracking
- Driver details display
- Ambulance info display
- Journey route visualization
- ETA countdown
- Phone call functionality
- Empty state when no active ride
- Status badge (Driver Accepted / Journey in Progress)

**Socket Events:**
- `AMBULANCE_LIVE_LOCATION` - Updates ride data
- `RIDE_COMPLETE` - Clears active ride
- `RIDE_CANCEL` - Handles cancellation

**Data Displayed:**
- Booking status with pulsing indicator
- ETA in minutes
- Driver name, avatar, phone
- Ambulance name and registration number
- Pickup and drop locations
- "View Live on Map" button → navigates to AmbulanceSearch

### 4. **AmbulanceHistoryScreen.tsx** (History Tab)
**Features:**
- Dummy ride history data (5 sample rides)
- Card-based layout
- Detailed ride information
- Date/time stamps
- Route visualization (pickup → drop)
- Fare display
- Driver and ambulance details
- Empty state when no history

**Ride Card Data:**
- Date and time
- Pickup and drop locations
- Distance and duration
- Fare amount
- Driver name
- Ambulance registration number
- Completion status badge

**Sample Data:** 5 rides from Dec 25, 2025 to Jan 2, 2026

### 5. **AmbulanceSettingsScreen.tsx** (Settings Tab)
**Features:**
- Toggle switches for preferences
- Menu navigation items
- Alert dialogs for information
- Version info footer

**Settings Sections:**

**Preferences:**
- Push Notifications (toggle)
- Location Services (toggle)
- Auto-Call on Arrival (toggle)

**Emergency:**
- Emergency Contacts (navigate)

**Support:**
- Help & Support (alert with contact info)
- About (alert with version info)

**Legal:**
- Privacy Policy (alert)
- Terms of Service (alert)

**Footer:**
- App version: v1.0.0
- Copyright: © 2026 Meta Health

## 🔧 Updated Files

### 1. **index.ts** (AmbulanceModule)
Added exports:
```typescript
export { default as AmbulanceNavigator } from './AmbulanceNavigator';
export { default as AmbulanceLocationScreen } from './AmbulanceLocationScreen';
export { default as ActiveRideScreen } from './ActiveRideScreen';
export { default as AmbulanceHistoryScreen } from './AmbulanceHistoryScreen';
export { default as AmbulanceSettingsScreen } from './AmbulanceSettingsScreen';
```

### 2. **NavigationTypes.tsx**
Added new route:
```typescript
AmbulanceModule: {
  screen?: 'Location' | 'ActiveRide' | 'History' | 'Settings';
} | undefined;
```

### 3. **Routing.tsx**
- Imported `AmbulanceNavigator`
- Added `AmbulanceModule` screen with bottom tabs
- Kept legacy `Ambulance` and `AmbulanceSearch` screens for backward compatibility

### 4. **Footer.tsx** (Main Dashboard Footer)
Updated navigation logic:
- Changed ambulance tab navigation from `'Ambulance'` → `'AmbulanceModule'`
- Added ambulance routes to active tab detection: `['AmbulanceModule', 'Ambulance', 'AmbulanceSearch']`
- Updated both `updateActiveTab()` and navigation state listener

## 🎨 Design Features

### Color Scheme
- Primary: `#20D9B6` (Teal/Turquoise)
- Background: `#f5f5f5`
- Cards: White with shadows
- Text: Gray scale (#1F2937, #374151, #6B7280)
- Success: `#D1FAE5` / `#059669`
- Error: `#FEE2E2` / `#EF4444`

### UI Components
- Rounded corners (12-16px)
- Subtle shadows for depth
- Icon containers with colored backgrounds
- Status badges
- Animated pulsing indicators
- Responsive layouts
- Safe area insets
- Platform-specific styles

### Icons
Using `lucide-react-native`:
- MapPin, Navigation, Ambulance, Clock, Settings
- Phone, User, Calendar, ChevronRight
- Bell, Shield, FileText, HelpCircle

## 📊 Socket Integration

### Active Ride Screen
Listens to:
```javascript
socket.on('AMBULANCE_LIVE_LOCATION', handleAmbulanceLiveLocation);
socket.on('RIDE_COMPLETE', handleRideComplete);
socket.on('RIDE_CANCEL', handleRideCancel);
```

Data structure:
```typescript
{
  bookingStatus: 'accepted' | 'in_progress' | 'completed',
  driver: { firstName, lastName, phone },
  ambulance: { name, number },
  patientLocation: { pickupLatitude, pickupLongitude, dropLatitude, dropLongitude },
  etaSeconds: number
}
```

## 🚀 Navigation Flow

### From Dashboard
```
Dashboard Footer → Click 🚑 → AmbulanceModule (Location Tab)
```

### Within Module
```
Location Tab → Book Ambulance → Ambulance Booking Screen
ActiveRide Tab → View on Map → AmbulanceSearch (Journey Screen)
History Tab → (View past rides)
Settings Tab → (Manage preferences)
```

### Legacy Integration
- Keeps existing `Ambulance` and `AmbulanceSearch` screens
- Booking flow unchanged
- Socket events unchanged
- JourneyInProgressScreen unchanged

## 📱 Tab Navigation Details

### Tab Bar Configuration
```javascript
{
  headerShown: false,
  tabBarActiveTintColor: '#20D9B6',
  tabBarInactiveTintColor: '#6B7280',
  tabBarStyle: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    height: 60,
    paddingBottom: 8,
    paddingTop: 8,
  },
  tabBarLabelStyle: {
    fontSize: 12,
    fontWeight: '600',
  },
}
```

## 🔐 Permissions

### Location Screen
- Requests location permissions
- Handles permission denial gracefully
- Fallback messages for errors
- Platform-specific permission handling (iOS/Android)

## 📦 Dependencies

### Newly Installed
```json
"@react-navigation/bottom-tabs": "^7.x.x"
```

### Existing Used
- `@react-navigation/native`
- `@react-navigation/native-stack`
- `lucide-react-native`
- `react-native-maps`
- `socket.io-client`
- `@react-native-community/geolocation`

## 🎯 Key Features Summary

✅ **4 Tab Navigation** - Location, ActiveRide, History, Settings
✅ **Real-time Tracking** - Socket integration for live updates
✅ **Current Location** - Auto-detection with geocoding
✅ **Active Ride Display** - Show current ride details
✅ **Ride History** - Dummy data with 5 sample rides
✅ **Settings Panel** - Toggle switches and menu items
✅ **Emergency Info** - 108 emergency number prominent
✅ **Phone Integration** - Direct call to driver
✅ **Empty States** - Graceful handling when no data
✅ **Backward Compatible** - Legacy screens still work

## 🐛 Error Handling

- Location permission errors
- Socket connection failures
- Empty states for no active ride
- Empty states for no history
- Safe navigation with try-catch
- Graceful fallbacks throughout

## 🎨 Responsive Design

- Uses Dimensions API for responsive sizing
- Safe area insets for notch/home indicator
- Platform-specific styles (iOS/Android)
- Keyboard-aware layouts
- ScrollView for content overflow
- Proper padding and spacing

## 📝 Future Enhancements (Not Implemented)

- Replace dummy history with real API data
- Implement emergency contacts management
- Add ride cancellation from ActiveRide
- Add ride rating/feedback
- Implement favorite locations
- Add ride sharing options
- Multiple ambulance types selection
- Payment integration
- Insurance details

## ✅ Testing Checklist

- [ ] Tab navigation works
- [ ] Location permission request
- [ ] Current location display
- [ ] Book ambulance button navigation
- [ ] Active ride socket updates
- [ ] Phone call functionality
- [ ] View on map navigation
- [ ] History list scrolling
- [ ] Settings toggles work
- [ ] Alert dialogs display
- [ ] Footer tab highlighting
- [ ] Back navigation
- [ ] Empty states display
- [ ] Loading states work

## 🚀 Deployment Notes

1. Run `npm install @react-navigation/bottom-tabs`
2. Rebuild app: `npx react-native run-android` or `npx react-native run-ios`
3. Test all tab navigations
4. Verify socket connections in ActiveRide
5. Test location permissions on device
6. Verify footer navigation highlighting

---

**Created:** January 3, 2026
**Status:** ✅ Complete and ready for testing
**Architecture:** Modular, scalable, and maintainable
