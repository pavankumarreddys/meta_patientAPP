// Example: How to integrate the AmbulanceScreen into your app

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AmbulanceScreen } from './components/AmbulanceModule';

const Stack = createNativeStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {/* Your other screens */}
        <Stack.Screen 
          name="Home" 
          component={HomeScreen}
          options={{ title: 'Home' }}
        />
        
        {/* Ambulance Booking Screen with Route Visualization */}
        <Stack.Screen 
          name="Ambulance" 
          component={AmbulanceScreen}
          options={{ 
            headerShown: false, // Full screen map experience
            presentation: 'card' // Smooth transitions
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;

/* 
 * NAVIGATION EXAMPLE:
 * 
 * To navigate to the ambulance screen from anywhere in your app:
 * 
 * import { useNavigation } from '@react-navigation/native';
 * 
 * const navigation = useNavigation();
 * 
 * <TouchableOpacity onPress={() => navigation.navigate('Ambulance')}>
 *   <Text>Book Ambulance</Text>
 * </TouchableOpacity>
 */
