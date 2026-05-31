/**
 * Ambulance Module Calculations Utility
 * Consolidates all distance, time, and location calculations
 * Used across AmbulanceScreen, JourneyInProgressScreen, and related components
 */

export interface Location {
  latitude: number;
  longitude: number;
}

export interface DriverLocation extends Location {
  speed: number;
  heading: number;
  accuracy: number;
}

export interface PatientLocation {
  pickupLatitude: number;
  pickupLongitude: number;
  dropLatitude: number;
  dropLongitude: number;
}

export interface TimeBreakdown {
  currentTime: string;
  arrivalTime: string;
  countdownDisplay: string;
}

export interface DistanceMetrics {
  distanceToPickupKm: number;
  distancePickupToDropKm: number;
  timeToPickupMinutes: number;
  timePickupToDropMinutes: number;
}

export interface ProgressMetrics {
  distanceToPickup: number;
  totalDistance: number;
  progressPercentage: number;
}

/**
 * HAVERSINE FORMULA - Distance Calculation
 * Calculates the great-circle distance between two points on Earth
 * Returns distance in kilometers
 */
export const calculateDistanceHaversine = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

/**
 * Alternative Distance Calculation using helper function
 * Used in locationUtils.ts
 */
const toRadians = (value: number): number => {
  return (value * Math.PI) / 180;
};

export const calculateDistanceFromLocations = (
  from: Location,
  to: Location
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) *
      Math.sin(dLon / 2) *
      Math.cos(lat1) *
      Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
};

/**
 * Calculate distance between driver location and pickup location
 */
export const getDistanceToPickup = (
  driverLocation: DriverLocation | null,
  patientLocation: PatientLocation | null
): number => {
  if (!driverLocation || !patientLocation) return 0;

  return calculateDistanceHaversine(
    driverLocation.latitude,
    driverLocation.longitude,
    patientLocation.pickupLatitude,
    patientLocation.pickupLongitude
  );
};

/**
 * Calculate distance between pickup and drop locations
 */
export const getDistancePickupToDrop = (
  patientLocation: PatientLocation | null
): number => {
  if (!patientLocation) return 0;

  return calculateDistanceHaversine(
    patientLocation.pickupLatitude,
    patientLocation.pickupLongitude,
    patientLocation.dropLatitude,
    patientLocation.dropLongitude
  );
};

/**
 * TIME CALCULATIONS
 * Estimate time based on distance and current speed
 * Default speed: 40 km/h (used when speed is 0 or not available)
 */
export const DEFAULT_AMBULANCE_SPEED = 40; // km/h

/**
 * Calculate estimated time to pickup in minutes
 */
export const calculateTimeToPickupMinutes = (
  distanceToPickupKm: number,
  driverSpeed: number = DEFAULT_AMBULANCE_SPEED
): number => {
  if (distanceToPickupKm <= 0) return 0;
  const speed = driverSpeed || DEFAULT_AMBULANCE_SPEED;
  return Math.ceil((distanceToPickupKm / speed) * 60);
};

/**
 * Calculate estimated time from pickup to drop in minutes
 */
export const calculateTimePickupToDropMinutes = (
  distancePickupToDropKm: number,
  driverSpeed: number = DEFAULT_AMBULANCE_SPEED
): number => {
  if (distancePickupToDropKm <= 0) return 0;
  const speed = driverSpeed || DEFAULT_AMBULANCE_SPEED;
  return Math.ceil((distancePickupToDropKm / speed) * 60);
};

/**
 * Get all distance and time metrics
 */
export const getDistanceAndTimeMetrics = (
  driverLocation: DriverLocation | null,
  patientLocation: PatientLocation | null
): DistanceMetrics => {
  const distanceToPickupKm = getDistanceToPickup(driverLocation, patientLocation);
  const distancePickupToDropKm = getDistancePickupToDrop(patientLocation);
  const driverSpeed = driverLocation?.speed || DEFAULT_AMBULANCE_SPEED;

  return {
    distanceToPickupKm,
    distancePickupToDropKm,
    timeToPickupMinutes: calculateTimeToPickupMinutes(distanceToPickupKm, driverSpeed),
    timePickupToDropMinutes: calculateTimePickupToDropMinutes(distancePickupToDropKm, driverSpeed),
  };
};

/**
 * FORMAT TIME FUNCTIONS
 */

/**
 * Format minutes to user-friendly format
 * Examples: "45m", "2h", "2h 15m"
 */
export const formatMinutesToUserFriendly = (totalMinutes: number): string => {
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  if (mins === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${mins}m`;
};

/**
 * Format seconds to HH:MM format
 */
export const formatSecondsToTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const hStr = String(hours).padStart(2, '0');
  const mStr = String(minutes).padStart(2, '0');
  const sStr = String(secs).padStart(2, '0');

  if (hours > 0) {
    return `${hStr}:${mStr}:${sStr}`;
  }

  return `${mStr}:${sStr}`;
};

/**
 * Format seconds to MM:SS format (for countdown display)
 */
export const formatSecondsToCountdown = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const minStr = String(mins).padStart(2, '0');
  const secStr = String(secs).padStart(2, '0');
  return `${minStr}:${secStr}`;
};

/**
 * Calculate and return all time-related strings
 */
export const calculateTimes = (etaSeconds: number): TimeBreakdown => {
  const now = new Date();
  const arrival = new Date(now.getTime() + etaSeconds * 1000);

  const currentHour = String(now.getHours()).padStart(2, '0');
  const currentMin = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${currentHour}:${currentMin}`;

  const arrivalHour = String(arrival.getHours()).padStart(2, '0');
  const arrivalMin = String(arrival.getMinutes()).padStart(2, '0');
  const arrivalTime = `${arrivalHour}:${arrivalMin}`;

  const countdownDisplay = formatSecondsToCountdown(etaSeconds);

  return {
    currentTime,
    arrivalTime,
    countdownDisplay,
  };
};

/**
 * Format ETA seconds to user-friendly display text
 * Examples: "1 min away", "15 min away", "2h away", "2h 15m away"
 */
export const formatETADisplay = (newSeconds: number): string => {
  const minutes = Math.ceil(newSeconds / 60);

  if (minutes === 1) {
    return '1 min away';
  }

  if (minutes <= 60) {
    return `${minutes} min away`;
  }

  const hours = Math.floor(newSeconds / 3600);
  const mins = Math.ceil((newSeconds % 3600) / 60);

  if (mins === 0) {
    return `${hours}h away`;
  }

  return `${hours}h ${mins}m away`;
};

/**
 * PROGRESS CALCULATION
 * Calculate progress percentage from ambulance to patient location
 */
export const calculateProgressMetrics = (
  driverLocation: DriverLocation | null,
  patientLocation: PatientLocation | null
): ProgressMetrics => {
  if (!driverLocation || !patientLocation) {
    return {
      distanceToPickup: 0,
      totalDistance: 0,
      progressPercentage: 0,
    };
  }

  // Euclidean distance to pickup (straight line)
  const distanceToPickup = Math.sqrt(
    Math.pow(patientLocation.pickupLatitude - driverLocation.latitude, 2) +
      Math.pow(patientLocation.pickupLongitude - driverLocation.longitude, 2)
  );

  // Total distance from ambulance to drop location
  const totalDistance = Math.sqrt(
    Math.pow(patientLocation.dropLatitude - driverLocation.latitude, 2) +
      Math.pow(patientLocation.dropLongitude - driverLocation.longitude, 2)
  );

  // Calculate progress percentage
  const progressPercentage =
    totalDistance > 0
      ? Math.max(0, Math.min(100, ((totalDistance - distanceToPickup) / totalDistance) * 100))
      : 0;

  return {
    distanceToPickup,
    totalDistance,
    progressPercentage,
  };
};

/**
 * GEOCODING
 * Reverse geocode coordinates to get location names
 */
export const reverseGeocodeCoordinates = async (
  latitude: number,
  longitude: number,
  apiKey: string
): Promise<string> => {
  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${apiKey}`
    );
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      return data.results[0].formatted_address;
    }

    return 'Location';
  } catch (error) {
    console.error('Error reverse geocoding:', error);
    return 'Location';
  }
};

/**
 * Reverse geocode both pickup and drop locations
 */
export const reverseGeocodePatientLocations = async (
  patientLocation: PatientLocation,
  apiKey: string
): Promise<{ pickupName: string; dropName: string }> => {
  try {
    const [pickupName, dropName] = await Promise.all([
      reverseGeocodeCoordinates(
        patientLocation.pickupLatitude,
        patientLocation.pickupLongitude,
        apiKey
      ),
      reverseGeocodeCoordinates(
        patientLocation.dropLatitude,
        patientLocation.dropLongitude,
        apiKey
      ),
    ]);

    return { pickupName, dropName };
  } catch (error) {
    console.error('Error reverse geocoding patient locations:', error);
    return { pickupName: 'Location', dropName: 'Location' };
  }
};

/**
 * VALIDATION FUNCTIONS
 */

/**
 * Validate location coordinates
 */
export const isValidLocation = (location: Location | null): boolean => {
  if (!location) return false;

  const { latitude, longitude } = location;

  if (isNaN(latitude) || isNaN(longitude)) return false;
  if (latitude < -90 || latitude > 90) return false;
  if (longitude < -180 || longitude > 180) return false;

  return true;
};

/**
 * Validate patient location (has both pickup and drop)
 */
export const isValidPatientLocation = (
  patientLocation: PatientLocation | null
): boolean => {
  if (!patientLocation) return false;

  const { pickupLatitude, pickupLongitude, dropLatitude, dropLongitude } = patientLocation;

  return (
    isValidLocation({ latitude: pickupLatitude, longitude: pickupLongitude }) &&
    isValidLocation({ latitude: dropLatitude, longitude: dropLongitude })
  );
};

/**
 * UTILITY FUNCTIONS
 */

/**
 * Convert degrees to radians
 */
export const degreesToRadians = (degrees: number): number => {
  return (degrees * Math.PI) / 180;
};

/**
 * Convert radians to degrees
 */
export const radiansToDegrees = (radians: number): number => {
  return (radians * 180) / Math.PI;
};

/**
 * Parse numeric strings safely
 */
export const parseNumericSafely = (value: any, defaultValue: number = 0): number => {
  const parsed = parseFloat(value);
  return isNaN(parsed) ? defaultValue : parsed;
};

/**
 * Round to specified decimal places
 */
export const roundToDecimalPlaces = (value: number, places: number = 2): number => {
  const factor = Math.pow(10, places);
  return Math.round(value * factor) / factor;
};
