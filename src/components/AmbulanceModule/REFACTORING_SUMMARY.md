# Ambulance Module Refactoring Summary

## Overview
All distance and timing calculations from the AmbulanceModule have been consolidated into a single utility file: `calculationsUtils.ts`

## Files Created
- **calculationsUtils.ts** - Centralized calculations utility file

## Files Modified

### 1. JourneyInProgressScreen.tsx
**Removed inline calculations:**
- `calculateDistance()` - Haversine formula
- `calculateTimes()` - Time formatting function
- `formatMinutesToUserFriendly()` - Time format conversion
- `reverseGeocode()` - Geocoding function
- Progress percentage calculation

**Added imports from calculationsUtils:**
- `getDistanceToPickup`
- `getDistancePickupToDrop`
- `calculateTimeToPickupMinutes`
- `calculateTimePickupToDropMinutes`
- `calculateTimes`
- `formatMinutesToUserFriendly`
- `formatETADisplay`
- `calculateProgressMetrics`
- `reverseGeocodePatientLocations`

**Key Changes:**
- Replaced inline distance calculations with utility functions
- Updated `handleCalculateTimes()` to use the utility's `calculateTimes()` function
- Simplified ETA display using `formatETADisplay()` utility
- Replaced manual progress calculation with `calculateProgressMetrics()` utility
- Updated location geocoding to use `reverseGeocodePatientLocations()` utility

### 2. AmbulanceScreen.tsx
**Changes:**
- Removed import of `calculateDistance` from locationUtils
- Added import of `calculateDistanceFromLocations` from calculationsUtils
- Updated 2 instances of `calculateDistance()` calls to use `calculateDistanceFromLocations()`

### 3. locationUtils.ts
**Changes:**
- Added import of `calculateDistanceFromLocations` from calculationsUtils
- Replaced the entire `calculateDistance()` implementation with a re-export of `calculateDistanceFromLocations` from calculationsUtils
- Removed the helper `toRad()` function (now in calculationsUtils)
- Maintains backward compatibility - existing imports still work

### 4. index.ts
**Changes:**
- Added re-exports of all calculationsUtils functions and types
- Makes the utilities easily accessible via barrel export

## New File: calculationsUtils.ts

### Distance Calculations
- `calculateDistanceHaversine()` - Haversine formula (lat1, lng1, lat2, lng2)
- `calculateDistanceFromLocations()` - Distance between Location objects
- `getDistanceToPickup()` - Distance from driver to pickup
- `getDistancePickupToDrop()` - Distance from pickup to drop

### Time Calculations
- `calculateTimeToPickupMinutes()` - ETA to pickup
- `calculateTimePickupToDropMinutes()` - ETA from pickup to drop
- `getDistanceAndTimeMetrics()` - Get all metrics at once
- `DEFAULT_AMBULANCE_SPEED = 40 km/h` - Default speed constant

### Time Formatting
- `formatMinutesToUserFriendly()` - "45m", "2h", "2h 15m"
- `formatSecondsToTime()` - "HH:MM:SS"
- `formatSecondsToCountdown()` - "MM:SS" for countdown display
- `calculateTimes()` - Returns current time, arrival time, and countdown
- `formatETADisplay()` - User-friendly ETA text ("2h 15m away")

### Progress Metrics
- `calculateProgressMetrics()` - Journey progress percentage

### Geocoding
- `reverseGeocodeCoordinates()` - Get address from coordinates
- `reverseGeocodePatientLocations()` - Geocode pickup and drop locations

### Validation
- `isValidLocation()` - Validate coordinate bounds
- `isValidPatientLocation()` - Validate patient location data

### Utilities
- `degreesToRadians()` / `radiansToDegrees()` - Angle conversions
- `parseNumericSafely()` - Safe numeric parsing
- `roundToDecimalPlaces()` - Precise rounding

### Interfaces
- `Location` - Basic location (latitude, longitude)
- `DriverLocation` - Extended with speed, heading, accuracy
- `PatientLocation` - Pickup and drop coordinates
- `TimeBreakdown` - Current time, arrival time, countdown
- `DistanceMetrics` - Distance and time metrics
- `ProgressMetrics` - Progress percentage metrics

## Benefits

✅ **Single Source of Truth** - All calculations in one place
✅ **DRY Principle** - No duplicate calculation code
✅ **Easier Maintenance** - Updates only needed in one file
✅ **Better Testing** - Isolated utility functions are easier to test
✅ **Reusability** - Easy to use in new components
✅ **Type Safety** - Dedicated interfaces for all calculations
✅ **Documentation** - Centralized JSDoc comments
✅ **Backward Compatibility** - Existing imports still work through re-exports

## Migration Path for Other Components

To use these utilities in other components:

```typescript
import {
  getDistanceToPickup,
  calculateTimeToPickupMinutes,
  formatMinutesToUserFriendly,
  calculateProgressMetrics,
  // ... other utilities
} from './components/AmbulanceModule/calculationsUtils';
```

## Code Reduction Statistics
- **JourneyInProgressScreen.tsx**: ~80 lines of calculation code removed
- **AmbulanceScreen.tsx**: Duplicate calculateDistance removed
- **locationUtils.ts**: Duplicate calculateDistance implementation removed
- **Total**: ~150+ lines of duplicate/scattered code consolidated

## Testing Notes
- All existing functionality preserved
- No breaking changes to public APIs
- Backward compatible with existing imports via re-exports
- Consider unit tests for edge cases in calculationsUtils
