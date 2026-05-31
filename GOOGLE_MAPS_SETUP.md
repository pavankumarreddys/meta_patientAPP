# Google Maps API Setup Guide

## 🗺️ Real-Time Ambulance Tracking Setup

Your ActiveRideScreen now features advanced real-time tracking with:
- **Road-following polylines** (not straight lines)
- **Smooth animated ambulance movement**
- **Dynamic route recalculation**
- **ETA and distance tracking**
- **Traffic layer visualization**

---

## 📝 Required: Google Maps API Key

### Step 1: Get Your API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable these APIs:
   - **Maps SDK for Android**
   - **Maps SDK for iOS**
   - **Directions API** (required for road-following routes)
4. Go to **Credentials** → **Create Credentials** → **API Key**
5. Copy your API key

### Step 2: Secure Your API Key (Important!)

1. Click **Restrict Key** in Google Cloud Console
2. Under **Application restrictions**:
   - For Android: Add your app's package name + SHA-1 certificate fingerprint
   - For iOS: Add your app's bundle identifier
3. Under **API restrictions**:
   - Select "Restrict key"
   - Enable only: Maps SDK for Android, Maps SDK for iOS, Directions API

### Step 3: Add API Key to Your App

**Option A: Hardcode in ActiveRideScreen.tsx (Quick Test Only)**
```typescript
const GOOGLE_MAPS_API_KEY = 'AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
```

**Option B: Environment Variable (Recommended)**
1. Install `react-native-dotenv`:
   ```bash
   npm install react-native-dotenv
   ```

2. Create `.env` file in project root:
   ```
   GOOGLE_MAPS_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
   ```

3. Update ActiveRideScreen.tsx:
   ```typescript
   import { GOOGLE_MAPS_API_KEY } from '@env';
   ```

4. Add `.env` to `.gitignore`:
   ```
   .env
   ```

---

## 🔧 Platform-Specific Configuration

### Android

Edit `android/app/src/main/AndroidManifest.xml`:
```xml
<application>
  <meta-data
    android:name="com.google.android.geo.API_KEY"
    android:value="YOUR_GOOGLE_MAPS_API_KEY"/>
</application>
```

### iOS

Edit `ios/MyApp/AppDelegate.swift`:
```swift
import GoogleMaps

func application(_ application: UIApplication, 
                 didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
  GMSServices.provideAPIKey("YOUR_GOOGLE_MAPS_API_KEY")
  return true
}
```

Then run:
```bash
cd ios && pod install && cd ..
```

---

## 🚀 Features Implemented

### 1. Road-Following Routes
- Uses Google Directions API for realistic road paths
- Automatically recalculates when ambulance location updates
- Shows actual driving route (not straight line)

### 2. Smooth Ambulance Animation
- Animated marker transitions (2-second smooth movement)
- Rotates based on heading direction
- Follows roads naturally

### 3. Dynamic Route Updates
- Real-time route recalculation every GPS update
- Auto-fits map bounds to show entire route
- Updates ETA dynamically

### 4. Live Tracking Metrics
- **Speed**: Current ambulance speed (km/h)
- **Heading**: Direction of travel (degrees)
- **Distance**: Remaining distance to destination (km)
- **ETA**: Estimated time of arrival (minutes)

### 5. Traffic Layer
- Shows real-time traffic conditions
- Helps predict accurate arrival times

---

## 📊 Data Flow

```
Socket: AMBULANCE_LIVE_LOCATION
  ↓
{latitude, longitude, speed, heading}
  ↓
Animated.timing() → Smooth marker movement
  ↓
Google Directions API → Road-following route
  ↓
Display: ETA + Distance
```

---

## 🐛 Troubleshooting

### Route Not Showing?
1. ✅ Check API key is valid
2. ✅ Enable Directions API in Google Cloud Console
3. ✅ Check console logs for error messages
4. ✅ Verify coordinates are valid (not 0,0)

### Marker Not Animating?
- Animation triggers when `liveRideData.ambulanceLiveLocation` updates
- Check socket is emitting location every 2-5 seconds
- Verify `useNativeDriver: false` is set (required for coordinate animation)

### No ETA/Distance?
- Requires valid Google Maps API key
- Check `onReady` callback in console logs
- Verify Directions API is enabled and has no restrictions

### App Crashes on Map Load?
- **Android**: Ensure API key is in `AndroidManifest.xml`
- **iOS**: Ensure `GMSServices.provideAPIKey()` is called in AppDelegate

---

## 💰 Google Maps Pricing

### Free Tier (Monthly):
- Directions API: 40,000 requests
- Maps SDK: Unlimited (no charge for mobile SDKs)

### Typical Usage:
- 1 active ride = ~60 direction requests/hour (1 per minute)
- 100 rides/day = 144,000 requests/month ≈ **$2-3/month**

### Optimization Tips:
- Set `resetOnChange={false}` to prevent unnecessary recalculations
- Use debouncing for location updates (current: 2-second animation = natural rate limiting)
- Cache routes for short periods

---

## ✅ Testing Checklist

1. [ ] Add Google Maps API key to code
2. [ ] Enable Directions API in Google Cloud Console
3. [ ] Configure Android `AndroidManifest.xml`
4. [ ] Configure iOS `AppDelegate.swift`
5. [ ] Run `pod install` for iOS
6. [ ] Rebuild app (`npx react-native run-android` / `run-ios`)
7. [ ] Test with real GPS coordinates from socket
8. [ ] Verify route shows on map
9. [ ] Check ETA and distance display
10. [ ] Test smooth ambulance animation

---

## 📱 Expected Behavior

When ambulance location updates (every few seconds):
1. 🚑 Ambulance marker smoothly animates to new position (2s transition)
2. 🗺️ Route recalculates if location changed significantly
3. 📊 ETA and distance update in Live Tracking card
4. 🎯 Map auto-adjusts to keep route visible

---

## 🔗 Resources

- [Google Maps Platform](https://console.cloud.google.com/)
- [Directions API Docs](https://developers.google.com/maps/documentation/directions)
- [react-native-maps-directions](https://github.com/bramus/react-native-maps-directions)
- [React Native Maps](https://github.com/react-native-maps/react-native-maps)

---

**Need Help?** Check the console logs for detailed error messages from the Directions API.
