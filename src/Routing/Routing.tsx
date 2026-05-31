import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './NavigationTypes';
import SplashScreen from '../components/SplashScreen';
import LanguageSelection from '../components/LanguageSelection';
import Login from '../components/Login';
import ProfileSetup from '../components/ProfileSetup';
import Profile from '../components/HealthcareDashboard/Layout/Profile';
import Dashboard from '../components/HealthcareDashboard/Dashboard';

import ChooseSpecialization from '../components/HealthcareDashboard/BookingAppointment/ChooseSpecialization';
import FindDoctors from '../components/HealthcareDashboard/BookingAppointment/FindDoctors';
import DoctorProfile from '../components/HealthcareDashboard/BookingAppointment/DoctorProfile';
import SelectSlot from '../components/HealthcareDashboard/BookingAppointment/SelectSlot';
import AppointmentDetails from '../components/HealthcareDashboard/MyAppointments/AppointmentDetails';
import ConfirmBooking from '../components/HealthcareDashboard/BookingAppointment/ConfirmBooking';
import BookingConfirmed from '../components/HealthcareDashboard/BookingAppointment/BookingConfirmed';

import MyAppointmentsScreen from '../components/HealthcareDashboard/MyAppointments/MyAppointmentsScreen';
import CancelAppointment from '../components/HealthcareDashboard/MyAppointments/CancelAppointment';

import ReportsScreen from '../components/HealthcareDashboard/ReportsScreen';
import MedicalHistoryScreen from '../components/HealthcareDashboard/MedicalHistory/MedicalHistoryScreen';
import PrescriptionsScreen from '../components/HealthcareDashboard/PrescriptionsScreen';
import IPDMedicineTrackScreen from '../components/HealthcareDashboard/IPDMedicineTrackScreen';
import OPDMedicineTrackScreen from '../components/HealthcareDashboard/OPDMedicineTrackScreen';
import Vitals from '../components/HealthcareDashboard/Vitals';
import Tests from '../components/HealthcareDashboard/Tests';
import Medicines from '../components/HealthcareDashboard/Medicines';
import MedicinesBookingScreen from '../components/HealthcareDashboard/MedicinesBooking/MedicinesBookingScreen';
import MedicinesBookingConfirmed from '../components/HealthcareDashboard/MedicinesBooking/MedicinesBookingConfirmed';
import MedicinesHistory from '../components/HealthcareDashboard/MedicinesBooking/MedicinesHistory';
import MedicinesCart from '../components/HealthcareDashboard/MedicinesBooking/MedicinesCart';
import LabTestsBookingScreen from '../components/HealthcareDashboard/LabTestsBooking/LabTestsBookingScreen';
import LabTestsBookingConfirmed from '../components/HealthcareDashboard/LabTestsBooking/LabTestsBookingConfirmed';
import LabTestsHistory from '../components/HealthcareDashboard/LabTestsBooking/LabTestsHistory';
import LabTestsCart from '../components/HealthcareDashboard/LabTestsBooking/LabTestsCart';
import LabTestsCheckout from '../components/HealthcareDashboard/LabTestsBooking/LabTestsCheckout';
import BloodBankBookingScreen from '../components/HealthcareDashboard/BloodBankBooking/BloodBankBookingScreen';
import BloodBankBookingConfirmed from '../components/HealthcareDashboard/BloodBankBooking/BloodBankBookingConfirmed';
import BloodBankHistory from '../components/HealthcareDashboard/BloodBankBooking/BloodBankHistory';
import BloodBankCart from '../components/HealthcareDashboard/BloodBankBooking/BloodBankCart';
import BloodBankCheckout from '../components/HealthcareDashboard/BloodBankBooking/BloodBankCheckout';
import DeliveryAddressManager from '../components/HealthcareDashboard/DeliveryAddress/DeliveryAddressManager';
import HelpAndSupport from '../components/Sidebar/HelpAndSupport';
import FamilyMembers from '../components/Sidebar/FamilyMembers';
import AddFamily from '../components/Sidebar/AddFamily';
import Notifications from '../components/Sidebar/Notifications';
import { AmbulanceScreen, AmbulanceNavigator } from '../components/AmbulanceModule';
import AmbulanceSearchScreen from '../components/AmbulanceModule/AmbulanceSearchScreen';
import SOSSearchScreen from '../components/AmbulanceModule/SOSSearchScreen';

import { TouchableOpacity, Text } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import SymptomsScreen from '../components/HealthcareDashboard/Symptoms';
import ErrorBoundary from '../components/ErrorBoundary';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function Routing() {
  return (
    <ErrorBoundary>
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="LanguageSelection" component={LanguageSelection} />
        <Stack.Screen
          name="Login"
          component={Login}
          options={{
            headerShown: true,
            title: '',
            headerTitleAlign: 'center',
          }}
        />
        <Stack.Screen
          name="ProfileSetup"
          component={ProfileSetup as any}
          options={({ navigation }) => ({
            headerShown: true,
            title: 'Profile',
            headerTitleAlign: 'center',
          })}
        />
        <Stack.Screen name="Dashboard" component={Dashboard} options={{ headerShown: false }} />
        <Stack.Screen name="ChooseSpecialization" component={ChooseSpecialization} options={{ headerShown: true, title: 'Choose Specialization', headerTitleAlign: 'center' }} />
        <Stack.Screen name="FindDoctors" component={FindDoctors} />
        <Stack.Screen name="DoctorProfile" component={DoctorProfile} options={{ headerShown: true, title: 'Doctor Profile', headerTitleAlign: 'center' }} />
        <Stack.Screen name="SelectSlot" component={SelectSlot} options={{ headerShown: true, title: 'Select Time Slot', headerTitleAlign: 'center' }} />
        <Stack.Screen name="AppointmentDetails" component={AppointmentDetails} options={{ headerShown: true, title: 'Appointment Details', headerTitleAlign: 'center' }} />
        <Stack.Screen name="ConfirmBooking" component={ConfirmBooking} options={{ headerShown: true, title: 'Confirm Booking', headerTitleAlign: 'center' }} />
        <Stack.Screen
          name="BookingConfirmed"
          component={BookingConfirmed}
          options={({ navigation }) => ({
            headerShown: true,
            title: 'Booking Confirmed',
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })}
        />
        
        <Stack.Screen 
          name="MyAppointments" 
          component={MyAppointmentsScreen} 
          options={({ navigation }) => ({
            headerShown: true, 
            title: 'My Appointments', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
          
        />
        
        <Stack.Screen 
          name="CancelAppointment" 
          component={CancelAppointment} 
          options={({ navigation }) => ({
            headerShown: true, 
            title: 'Cancel Appointment', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
        />
        
        <Stack.Screen 
          name="Reports" 
          component={ReportsScreen} 
          options={({ navigation }) => ({
            headerShown: true, 
            title: 'Reports', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
        />
        
        <Stack.Screen 
          name="MedicalHistory" 
          component={MedicalHistoryScreen} 
           options={({ navigation }) => ({
            headerShown: true, 
            title: 'Medical History', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
        />
        
        <Stack.Screen 
          name="Prescriptions" 
          component={PrescriptionsScreen} 
          options={({ navigation }) => ({
            headerShown: true, 
            title: 'Prescriptions', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
        />
        
        <Stack.Screen name="IPDMedicineTrack" component={IPDMedicineTrackScreen} options={{ headerShown: true, title: 'IPD Medicine Track', headerTitleAlign: 'center' }} />
        <Stack.Screen name="OPDMedicineTrack" component={OPDMedicineTrackScreen} options={{ headerShown: true, title: 'OPD Medicine Track', headerTitleAlign: 'center' }} />
        {/* MedicinesBooking */}
        <Stack.Screen name="MedicinesBooking" component={MedicinesBookingScreen} options={{ headerShown: true, title: 'Medicines Booking', headerTitleAlign: 'center' }} />
  <Stack.Screen name="MedicinesBookingConfirmed" component={MedicinesBookingConfirmed} options={{ headerShown: true, title: 'Booking Sent', headerTitleAlign: 'center' }} />
        <Stack.Screen name="MedicinesHistory" component={MedicinesHistory} options={{ headerShown: true, title: 'Medicine Requests', headerTitleAlign: 'center' }} />
        <Stack.Screen name="MedicinesCart" component={MedicinesCart} options={{ headerShown: true, title: 'My Cart', headerTitleAlign: 'center' }} />
        
        {/* Lab Tests Booking */}
        <Stack.Screen name="LabTestsBooking" component={LabTestsBookingScreen} options={{ headerShown: true, title: 'Lab Tests Booking', headerTitleAlign: 'center' }} />
        <Stack.Screen name="LabTestsBookingConfirmed" component={LabTestsBookingConfirmed} options={{ headerShown: true, title: 'Booking Confirmed', headerTitleAlign: 'center' }} />
        <Stack.Screen name="LabTestsHistory" component={LabTestsHistory} options={{ headerShown: true, title: 'Lab Tests History', headerTitleAlign: 'center' }} />
        <Stack.Screen name="LabTestsCart" component={LabTestsCart} options={{ headerShown: true, title: 'Tests Cart', headerTitleAlign: 'center' }} />
  <Stack.Screen name="LabTestsCheckout" component={LabTestsCheckout} options={{ headerShown: true, title: 'Checkout', headerTitleAlign: 'center' }} />
        
        {/* Blood Bank Booking */}
        <Stack.Screen name="BloodBooking" component={BloodBankBookingScreen} options={{ headerShown: true, title: 'Blood Bank Booking', headerTitleAlign: 'center' }} />
        <Stack.Screen name="BloodBankBookingConfirmed" component={BloodBankBookingConfirmed} options={{ headerShown: true, title: 'Booking Confirmed', headerTitleAlign: 'center' }} />
        <Stack.Screen name="BloodBankHistory" component={BloodBankHistory} options={{ headerShown: true, title: 'Blood Bank History', headerTitleAlign: 'center' }} />
        <Stack.Screen name="BloodBankCart" component={BloodBankCart} options={{ headerShown: true, title: 'Blood Cart', headerTitleAlign: 'center' }} />
        <Stack.Screen name="BloodBankCheckout" component={BloodBankCheckout} options={{ headerShown: true, title: 'Checkout', headerTitleAlign: 'center' }} />
        
        <Stack.Screen name="DeliveryAddressManager" component={DeliveryAddressManager} options={{ headerShown: true, title: 'Delivery Addresses', headerTitleAlign: 'center' }} />
        <Stack.Screen name="Profile" component={Profile} options={{ headerShown: true, title: 'Profile', headerTitleAlign: 'center' }} />
        <Stack.Screen name="HelpAndSupport" component={HelpAndSupport} options={{ headerShown: true, title: 'Help & Support', headerTitleAlign: 'center' }} />
        
        {/* Ambulance Module with Bottom Tabs */}
        <Stack.Screen 
          name="AmbulanceModule" 
          component={AmbulanceNavigator} 
          options={{ 
            headerShown: false,
          }} 
        />
        
        {/* Legacy Ambulance Screens - Keep for backward compatibility */}
        <Stack.Screen 
          name="Ambulance" 
          component={AmbulanceScreen} 
          options={({ navigation }) => ({
            headerShown: true, 
            title: 'Ambulance Service', 
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })} 
        />
        <Stack.Screen
          name="AmbulanceSearch"
          component={AmbulanceSearchScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="SOSSearch"
          component={SOSSearchScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="FamilyMembers"
          component={FamilyMembers}
          options={({ navigation }) => ({
            headerShown: true,
            title: 'Family Members',
            headerTitleAlign: 'center',
            headerLeft: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Dashboard')}
                style={{ padding: 8 }}
              >
                <ChevronLeft size={24} color="#374151" />
              </TouchableOpacity>
            ),
          })}
        />        
        <Stack.Screen name="Symptoms" component={SymptomsScreen} options={{ headerShown: true, title: 'Symptoms', headerTitleAlign: 'center' }} />
        <Stack.Screen name="Vitals" component={Vitals} options={{ headerShown: true, title: 'Vitals', headerTitleAlign: 'center' }} />
        <Stack.Screen name="Tests" component={Tests} options={{ headerShown: true, title: 'Tests', headerTitleAlign: 'center' }} />
        <Stack.Screen name="Medicines" component={Medicines} options={{ headerShown: true, title: 'Medicines', headerTitleAlign: 'center' }} />
        <Stack.Screen name="AddFamily" component={AddFamily} options={{ headerShown: true, title: 'Add Family', headerTitleAlign: 'center' }} />
        <Stack.Screen name="Notifications" component={Notifications} />
      </Stack.Navigator>
    </NavigationContainer>
    </ErrorBoundary>
  );
}