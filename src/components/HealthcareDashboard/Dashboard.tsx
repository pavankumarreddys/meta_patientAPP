import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Pressable,
  StyleSheet,
  StatusBar,
  Platform,
  ScrollView,
  Dimensions,
  Modal,
  ActivityIndicator,
  Alert,
  FlatList
} from 'react-native';

import {
  Search,
  Calendar,
  FileText,
  Receipt,
  Activity,
  Link,
  Pill, 
  Droplets,
  Bell,
  MapPin,
  ChevronDown,
  ChevronUp,
  User,
  Settings,
  LogOut,
  Plus,
  Clock,
} from 'lucide-react-native';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Footer from './Layout/Footer';
import { fetchPatientData, apiRequest } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../Store';

// Types
export type RootStackParamList = {
  Dashboard: undefined;
  ChooseSpecialization: undefined;
  MyAppointments: undefined;
  Reports: undefined;
  MedicalHistory: undefined;
  Prescriptions: undefined;
  IPDMedicineTrack: undefined;
  OPDMedicineTrack: undefined;
  MedicinesBooking: undefined;
  LabTestsBooking: undefined;
  BloodBooking: undefined;
  Family: undefined;
  Profile: undefined;
  Notifications: undefined;
  FamilyMembers: undefined;
  AddFamily: undefined;
};

type NavProp = NativeStackNavigationProp<RootStackParamList>;

type QuickAction = {
  id: string;
  label_en: string;
  label_te: string;
  label_hi: string;
  label_ta: string;
  label_kn: string;
  IconComponent: any;
  bg: string;
  color: string;
  route: keyof RootStackParamList;
};

interface UserProfile {
  id: string;
  name: string;
  location: string;
  relationship?: string;
  patientId?: string;
  createdByPatientId?: string;
  isFamilyMember?: boolean;
  familyData?: any;
}

interface PatientData {
  pName?: string;
  firstName?: string;
  lastName?: string;
  dob?: string;
  gender?: number | string;
  email?: string;
  phoneNumber?: string;
  city?: string;
  state?: string;
  address?: string;
  selected_language?: string;
}

interface FamilyMember {
  id: number;
  pName: string;
  relation: string;
  age: string;
  gender: number;
  email: string | null;
  phoneNumber: string | null;
  address: string;
  addedBy: number;
}

interface ApiAppointment {
  appointmentID: string;
  doctorID: string;
  status: string;
  doctorName: string;
  services: string;
  patientName: string;
  age: number;
  gender: string;
  mobileNumber: string;
  email: string;
  appointmentDate: string;
  timeSlot: string;
  hospitalID: string;
  departmentID: string;
  patientTimelineID: string;
  patientStartStatus: number;
  patientEndStatus: number | null;
}

interface DashboardAppointment {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  fee: string;
  doctorId: string;
  category: 'upcoming' | 'completed' | 'cancelled';
  hospitalId: string;
  patientName: string;
  age: number;
  gender: string;
  mobileNumber: string;
  email: string;
  appointmentDate: string;
  departmentID: string;
  patientTimelineID: string;
  patientStartStatus: number;
  patientEndStatus: number | null;
}

// Constants
const HEADER_HEIGHT = Platform.OS === 'ios' ? 90 : 80;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Lab Test Icon Component
const LabTestIcon = ({ size, color }: { size: number; color: string }) => (
  <Text style={{ fontSize: size, lineHeight: size }}>🔬</Text>
);

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: '1',
    label_en: 'Find Doctors',
    label_te: 'డాక్టర్లను కనుగొనండి',
    label_hi: 'डॉक्टर ढूंढें',
    label_ta: 'மருத்துவர்களைக் கண்டறியவும்',
    label_kn: 'ವೈದ್ಯರನ್ನು ಹುಡುಕಿ',
    IconComponent: Search,
    bg: '#E0F7FA',
    color: '#00ACC1',
    route: 'ChooseSpecialization'
  },
  {
    id: '2',
    label_en: 'My Appointments',
    label_te: 'నా అప్పాయింట్‌మెంట్‌లు',
    label_hi: 'मेरी अपॉइंटमेंट',
    label_ta: 'எனது அப்பாயின்ட்மென்ட்கள்',
    label_kn: 'ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    IconComponent: Calendar,
    bg: '#E8F5E9',
    color: '#66BB6A',
    route: 'MyAppointments'
  },
  {
    id: '3',
    label_en: 'Reports',
    label_te: 'రిపోర్ట్‌లు',
    label_hi: 'रिपोर्ट',
    label_ta: 'அறிக்கைகள்',
    label_kn: 'ರಿಪೋರ್ಟ್‌ಗಳು',
    IconComponent: FileText,
    bg: '#EDE7F6',
    color: '#7E57C2',
    route: 'Reports'
  },
  {
    id: '4',
    label_en: 'Medical History',
    label_te: 'వైద్య చరిత్ర',
    label_hi: 'चिकित्सा इतिहास',
    label_ta: 'மருத்துவ வரலாறு',
    label_kn: 'ವೈದ್ಯಕೀಯ ಇತಿಹಾಸ',
    IconComponent: FileText,
    bg: '#E8F5E9',
    color: '#4CAF50',
    route: 'MedicalHistory'
  },
  {
    id: '5',
    label_en: 'Prescriptions',
    label_te: 'ప్రిస్క్రిప్షన్‌లు',
    label_hi: 'प्रिस्क्रिप्शन',
    label_ta: 'மருந்துப்பதிவுகள்',
    label_kn: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
    IconComponent: Receipt,
    bg: '#FFF3E0',
    color: '#FFA726',
    route: 'Prescriptions'
  },
  {
    id: '6',
    label_en: 'IPD Medicine Track',
    label_te: 'IPD మెడిసిన్ ట్రాక్',
    label_hi: 'आईपीडी मेडिसिन ट्रैक',
    label_ta: 'IPD மருத்துவ கண்காணிப்பு',
    label_kn: 'IPD ಮೆಡಿಸಿನ್ ಟ್ರ್ಯಾಕ್',
    IconComponent: Activity,
    bg: '#FCE4EC',
    color: '#EC407A',
    route: 'IPDMedicineTrack'
  },
  {
    id: '7',
    label_en: 'OPD Medicine Track',
    label_te: 'OPD మెడిసిన్ ట్రాక్',
    label_hi: 'ओपीडी मेडिसिन ट्रैक',
    label_ta: 'OPD மருத்துவ கண்காணிப்பு',
    label_kn: 'OPD ಮೆಡಿಸಿನ್ ಟ್ರ್ಯಾಕ್',
    IconComponent: Link,
    bg: '#E0F2F1',
    color: '#26A69A',
    route: 'OPDMedicineTrack'
  },
  {
  id: '7',
  label_en: 'Medicines Booking',
  label_te: 'మందుల బుకింగ్',
  label_hi: 'दवाइयों की बुकिंग',
  label_ta: 'மருந்துகள் முன்பதிவு',
  label_kn: 'ಔಷಧ ಬುಕ್ಕಿಂಗ್',
  IconComponent: Pill,
  bg: '#E3F2FD',
  color: '#1E88E5',
  route: 'MedicinesBooking'
},
{
  id: '8',
  label_en: 'Lab Tests Booking',
  label_te: 'ల్యాబ్ టెస్ట్‌ల బుకింగ్',
  label_hi: 'लैब टेस्ट बुकिंग',
  label_ta: 'ஆய்வகப் परीक्षण முன்பதிவு',
  label_kn: 'ಲ್ಯಾಬ್ ಟೆಸ್ಟ್ ಬುಕ್ಕಿಂಗ್',
  IconComponent: LabTestIcon,
  bg: '#F3E5F5',
  color: '#9C27B0',
  route: 'LabTestsBooking'
},
{
  id: '10',
  label_en: 'Blood Booking',
  label_te: 'రక్తం బుకింగ్',
  label_hi: 'ब्लड बुकिंग',
  label_ta: 'இரத்த முன்பதிவு',
  label_kn: 'ರಕ್ತ ಬುಕ್ಕಿಂಗ್',
  IconComponent: Droplets,
  bg: '#FFEBEE',
  color: '#E53935',
  route: 'BloodBooking'
}

];

// Language Translations
const TRANSLATIONS = {
  English: {
    welcome: 'Hello',
    subtitle: 'How can we help you today?',
    locationNotSpecified: 'Location not specified',
    loading: 'Loading your dashboard...',
    loadingAppointments: 'Loading appointments...',
    loadingFamily: 'Loading family members...',
    retry: 'Retry',
    failedToLoad: 'Failed to load',
    failedToLoadFromServer: 'Failed to load data from server',
    quickActions: 'Quick Actions',
    upcomingAppointments: 'Upcoming Appointments',
    viewAll: 'View All',
    noAppointments: 'No upcoming appointments',
    bookAppointment: 'Book your first appointment today',
    appointmentWith: 'Appointment with',
    today: 'Today',
    upcoming: 'Upcoming',
    confirmed: 'Confirmed',
    completed: 'Completed',
    cancelled: 'Cancelled',
    opdFee: 'OPD Fee',
    switchProfile: 'Switch Profile',
    manageFamily: 'Manage Family',
    addFamilyMember: 'Add Family Member',
    settings: 'Settings',
    logout: 'Logout',
    areYouSureLogout: 'Are you sure you want to logout?',
    cancel: 'Cancel',
    searchPlaceholder: 'Book appointments with doctors',
    male: 'Male',
    female: 'Female',
    other: 'Other',
    statusConfirmed: 'Confirmed',
    statusCompleted: 'Completed',
    statusCancelled: 'Cancelled'
  },
  Hindi: {
    welcome: 'नमस्ते',
    subtitle: 'आज हम आपकी कैसे मदद कर सकते हैं?',
    locationNotSpecified: 'स्थान निर्दिष्ट नहीं',
    loading: 'आपका डैशबोर्ड लोड हो रहा है...',
    loadingAppointments: 'अपॉइंटमेंट लोड हो रहे हैं...',
    loadingFamily: 'परिवार के सदस्य लोड हो रहे हैं...',
    retry: 'पुनः प्रयास करें',
    failedToLoad: 'लोड करने में विफल',
    failedToLoadFromServer: 'सर्वर से डेटा लोड करने में विफल',
    quickActions: 'त्वरित कार्य',
    upcomingAppointments: 'आगामी अपॉइंटमेंट',
    viewAll: 'सभी देखें',
    noAppointments: 'कोई आगामी अपॉइंटमेंट नहीं',
    bookAppointment: 'आज ही अपना पहला अपॉइंटमेंट बुक करें',
    appointmentWith: 'के साथ अपॉइंटमेंट',
    today: 'आज',
    upcoming: 'आगामी',
    confirmed: 'पुष्टि हुई',
    completed: 'पूर्ण हुई',
    cancelled: 'रद्द हुई',
    opdFee: 'ओपीडी फीस',
    switchProfile: 'प्रोफाइल बदलें',
    manageFamily: 'परिवार प्रबंधित करें',
    addFamilyMember: 'परिवार सदस्य जोड़ें',
    settings: 'सेटिंग',
    logout: 'लॉगआउट',
    areYouSureLogout: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
    cancel: 'रद्द करें',
    searchPlaceholder: 'डॉक्टरों को नाम या विशेषज्ञता से खोजें',
    male: 'पुरुष',
    female: 'महिला',
    other: 'अन्य',
    statusConfirmed: 'पुष्टि हुई',
    statusCompleted: 'पूर्ण हुई',
    statusCancelled: 'रद्द हुई'
  },
  Telugu: {
    welcome: 'హలో',
    subtitle: 'ఈరోజు మేము మీకు ఎలా సహాయం చేయగలము?',
    locationNotSpecified: 'స్థానం పేర్కొనలేదు',
    loading: 'మీ డాష్‌బోర్డ్ లోడ్ అవుతుంది...',
    loadingAppointments: 'అప్పాయింట్‌మెంట్‌లు లోడ్ అవుతున్నాయి...',
    loadingFamily: 'కుటుంబ సభ్యులు లోడ్ అవుతున్నారు...',
    retry: 'మళ్లీ ప్రయత్నించండి',
    failedToLoad: 'లోడ్ చేయడంలో విఫలమైంది',
    failedToLoadFromServer: 'సర్వర్ నుండి డేటా లోడ్ చేయడంలో విఫలమైంది',
    quickActions: 'త్వరిత చర్యలు',
    upcomingAppointments: 'రాబోయే అప్పాయింట్‌మెంట్‌లు',
    viewAll: 'అన్నీ చూడండి',
    noAppointments: 'రాబోయే అప్పాయింట్‌మెంట్‌లు లేవు',
    bookAppointment: 'ఈరోజే మీ మొదటి అప్పాయింట్‌మెంట్‌ని బుక్ చేయండి',
    appointmentWith: 'తో అప్పాయింట్‌మెంట్',
    today: 'ఈరోజు',
    upcoming: 'రాబోతున్న',
    confirmed: 'నిర్ధారించబడింది',
    completed: 'పూర్తయింది',
    cancelled: 'రద్దు చేయబడింది',
    opdFee: 'OPD ఫీజు',
    switchProfile: 'ప్రొఫైల్ మార్చండి',
    manageFamily: 'కుటుంబాన్ని నిర్వహించండి',
    addFamilyMember: 'కుటుంబ సభ్యుని జోడించండి',
    settings: 'సెట్టింగ్‌లు',
    logout: 'లాగ్అవుట్',
    areYouSureLogout: 'మీరు ఖచ్చితంగా లాగ్అవుట్ అవ్వాలనుకుంటున్నారా?',
    cancel: 'రద్దు చేయండి',
    searchPlaceholder: 'డాక్టర్లను పేరు లేదా స్పెషలైజేషన్ ద్వారా వెతకండి',
    male: 'పురుషుడు',
    female: 'స్త్రీ',
    other: 'ఇతర',
    statusConfirmed: 'నిర్ధారించబడింది',
    statusCompleted: 'పూర్తయింది',
    statusCancelled: 'రద్దు చేయబడింది'
  },
  Tamil: {
    welcome: 'வணக்கம்',
    subtitle: 'இன்று நாங்கள் உங்களுக்கு எவ்வாறு உதவ முடியும்?',
    locationNotSpecified: 'இடம் குறிப்பிடப்படவில்லை',
    loading: 'உங்கள் டாஷ்போர்டு ஏற்றப்படுகிறது...',
    loadingAppointments: 'அப்பாயின்ட்மென்ட்கள் ஏற்றப்படுகின்றன...',
    loadingFamily: 'குடும்ப உறுப்பினர்கள் ஏற்றப்படுகிறார்கள்...',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    failedToLoad: 'ஏற்ற முடியவில்லை',
    failedToLoadFromServer: 'சேவையகத்திலிருந்து தரவை ஏற்ற முடியவில்லை',
    quickActions: 'விரைவு செயல்கள்',
    upcomingAppointments: 'வரவிருக்கும் நேரங்கள்',
    viewAll: 'அனைத்தையும் காட்டு',
    noAppointments: 'வரவிருக்கும் நேரங்கள் இல்லை',
    bookAppointment: 'இன்று உங்கள் முதல் நேரத்தை பதிவு செய்யவும்',
    appointmentWith: 'உடனான அப்பாயின்ட்மென்ட்',
    today: 'இன்று',
    upcoming: 'வரவிருக்கும்',
    confirmed: 'உறுதிப்படுத்தப்பட்டது',
    completed: 'முடிந்தது',
    cancelled: 'ரத்து செய்யப்பட்டது',
    opdFee: 'OPD கட்டணம்',
    switchProfile: 'சுயவிவரத்தை மாற்றவும்',
    manageFamily: 'குடும்பத்தை நிர்வகிக்கவும்',
    addFamilyMember: 'குடும்ப உறுப்பினரைச் சேர்க்கவும்',
    settings: 'அமைப்புகள்',
    logout: 'வெளியேறு',
    areYouSureLogout: 'நிச்சயமாக வெளியேற விரும்புகிறீர்களா?',
    cancel: 'ரத்து செய்',
    searchPlaceholder: 'மருத்துவர்களை பெயர் அல்லது நிபுணத்துவம் மூலம் தேடவும்',
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',
    statusConfirmed: 'உறுதிப்படுத்தப்பட்டது',
    statusCompleted: 'முடிந்தது',
    statusCancelled: 'ரத்து செய்யப்பட்டது'
  },
  Kannada: {
    welcome: 'ನಮಸ್ಕಾರ',
    subtitle: 'ಇಂದು ನಾವು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?',
    locationNotSpecified: 'ಸ್ಥಳ ನಿರ್ದಿಷ್ಟಪಡಿಸಲಾಗಿಲ್ಲ',
    loading: 'ನಿಮ್ಮ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    loadingAppointments: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...',
    loadingFamily: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಲೋಡ್ ಆಗುತ್ತಿದ್ದಾರೆ...',
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    failedToLoad: 'ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    failedToLoadFromServer: 'ಸರ್ವರ್‌ನಿಂದ ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    quickActions: 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು',
    upcomingAppointments: 'ಮುಂಬರುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    viewAll: 'ಎಲ್ಲಾ ವೀಕ್ಷಿಸಿ',
    noAppointments: 'ಮುಂಬರುವ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಇಲ್ಲ',
    bookAppointment: 'ಇಂದೇ ನಿಮ್ಮ ಮೊದಲ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ',
    appointmentWith: 'ಜೊತೆ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್',
    today: 'ಇಂದು',
    upcoming: 'ಮುಂಬರುವ',
    confirmed: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    cancelled: 'ರದ್ದುಗೊಂಡಿದೆ',
    opdFee: 'OPD ಫೀಸ್',
    switchProfile: 'ಪ್ರೊಫೈಲ್ ಬದಲಾಯಿಸಿ',
    manageFamily: 'ಕುಟುಂಬ ನಿರ್ವಹಿಸಿ',
    addFamilyMember: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ',
    settings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    logout: 'ಲಾಗ್‌ಔಟ್',
    areYouSureLogout: 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್‌ಔಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?',
    cancel: 'ರದ್ದು ಮಾಡಿ',
    searchPlaceholder: 'ವೈದ್ಯರನ್ನು ಹೆಸರು ಅಥವಾ ವಿಶೇಷತೆಯಿಂದ ಹುಡುಕಿ',
    male: 'ಪುರುಷ',
    female: 'ಸ್ತ್ರೀ',
    other: 'ಇತರೆ',
    statusConfirmed: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    statusCompleted: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    statusCancelled: 'ರದ್ದುಗೊಂಡಿದೆ'
  }
};

// Helper Functions
const getInitials = (name: string): string => {
  if (!name) return '?';
  const names = name.trim().split(' ');
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
};

const getAvatarColor = (name: string): string => {
  const colors = ['#3b82f6', '#2563eb', '#1d4ed8', '#6366f1', '#8b5cf6', '#a855f7'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const getApiDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDisplayDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const getFormattedTime = (timeString: string): string => {
  const time = timeString.split(':');
  const hours = parseInt(time[0]);
  const minutes = time[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  return `${formattedHours}:${minutes} ${ampm}`;
};

const getAppointmentCategory = (status: string, patientEndStatus: number | null): 'upcoming' | 'completed' | 'cancelled' => {
  const statusLower = status?.toLowerCase() || '';

  if (statusLower === 'cancelled' || statusLower === 'canceled') {
    return 'cancelled';
  }

  if (statusLower === 'completed') {
    return 'completed';
  }

  return 'upcoming';
};

const getAppointmentStatus = (status: string, patientEndStatus: number | null): 'Confirmed' | 'Completed' | 'Cancelled' => {
  const statusLower = status?.toLowerCase() || '';

  if (statusLower === 'cancelled' || statusLower === 'canceled') return 'Cancelled';
  if (statusLower === 'completed') return 'Completed';
  return 'Confirmed';
};

// Components
const AvatarWithInitials: React.FC<{ name: string; size?: number }> = ({ name, size = 40 }) => (
  <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: getAvatarColor(name) }]}>
    <Text style={[styles.avatarText, { fontSize: size * 0.35 }]}>
      {getInitials(name)}
    </Text>
  </View>
);

const GlossyOverlay: React.FC = () => (
  <View style={styles.glossyOverlay}>
    <View style={styles.glossyHighlight} />
  </View>
);

const AppointmentCard: React.FC<{
  appointment: DashboardAppointment;
  onPress: () => void;
  language: string;
}> = ({ appointment, onPress, language }) => {
  const isToday = new Date(appointment?.appointmentDate).toDateString() === new Date().toDateString();
  const selectedLanguage = TRANSLATIONS[language as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  return (
    <TouchableOpacity style={styles.appointmentCard} onPress={onPress}>
      <LinearGradient
        colors={[getAvatarColor(appointment?.doctor), '#3b82f6']}
        style={styles.avatarGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.avatarText}>
          {getInitials(appointment?.doctor)}
        </Text>
      </LinearGradient>

      <View style={styles.appointmentInfo}>
        <Text style={styles.doctorName}>{appointment?.doctor}</Text>
        <Text style={styles.specialty}>{appointment?.specialty}</Text>
        <View style={styles.appointmentDetails}>
          <View style={styles.detailRow}>
            <Calendar size={14} color="#666666" />
            <Text style={styles.detailText}>
              {appointment?.date} {isToday && `(${selectedLanguage?.today})`}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Clock size={14} color="#666666" />
            <Text style={styles.detailText}>{appointment?.time}</Text>
          </View>
        </View>
      </View>

      <View style={[
        styles.statusBadge,
        appointment.status === selectedLanguage.statusConfirmed && styles.statusConfirmed,
        appointment.status === selectedLanguage.statusCompleted && styles.statusCompleted,
        appointment.status === selectedLanguage.statusCancelled && styles.statusCancelled,
      ]}>
        <Text style={[
          styles.statusText,
          appointment.status === selectedLanguage.statusConfirmed && styles.statusTextConfirmed,
          appointment.status === selectedLanguage.statusCompleted && styles.statusTextCompleted,
          appointment.status === selectedLanguage.statusCancelled && styles.statusTextCancelled,
        ]}>
          {appointment.status}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const Dashboard: React.FC = () => {
  const navigation = useNavigation<NavProp>();
 const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);


  // State
  const [showProfileDropdown, setShowProfileDropdown] = useState<boolean>(false);
  const [userProfiles, setUserProfiles] = useState<UserProfile[]>([]);
  // const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'blocked' | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [profileLoading, setProfileLoading] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(2);
  const [upcomingAppointments, setUpcomingAppointments] = useState<DashboardAppointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState<boolean>(false);
  const [currentLanguage, setCurrentLanguage] = useState<string>('English');
const dispatch = useDispatch();
const storedPatientId = useSelector((s: RootState) => s.patientId);
const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser);
  // Get translations
const currentUser = dashboardCurrentUser;
  const language = TRANSLATIONS[effectiveLanguage] 

  // Get quick action label
  const getQuickActionLabel = (action: QuickAction): string => {
    // Map language names to language codes used in the QuickAction type
    const languageMap: { [key: string]: string } = {
      'English': 'en',
      'Hindi': 'hi',
      'Telugu': 'te',
      'Tamil': 'ta',
      'Kannada': 'kn'
    };

    const languageCode = languageMap[effectiveLanguage] || 'en';
    const languageKey = `label_${languageCode}` as keyof QuickAction;

    return (action[languageKey] as string) || action.label_en;
  };


  // Fetch upcoming appointments
  const fetchUpcomingAppointments = async (patientId: string) => {
    try {
      setLoadingAppointments(true);

      const today = new Date();
      const startDate = getApiDate(today);

      const endpoint = `/patient/getPatientAppointments/scheduled/${patientId}?startDate=${startDate}`;
      const response = await apiRequest(endpoint, 'GET');

      if (response?.status === 200 && response?.data) {
        const transformedAppointments: DashboardAppointment[] = response?.data?.map((apiAppointment: ApiAppointment) => {
          const category = getAppointmentCategory(apiAppointment?.status, apiAppointment?.patientEndStatus);
          const statusDisplay = getAppointmentStatus(apiAppointment?.status, apiAppointment?.patientEndStatus);

          const [year, month, day] = apiAppointment?.appointmentDate.split('-').map(Number);
          const appointmentDate = new Date(year, month - 1, day);

          return {
            id: apiAppointment?.appointmentID.toString(),
            doctor: apiAppointment?.doctorName,
            specialty: apiAppointment?.services,
            date: getDisplayDate(appointmentDate),
            time: getFormattedTime(apiAppointment?.timeSlot),
            location: `Hospital ID: ${apiAppointment?.hospitalID}`,
            status: statusDisplay,
            fee: '₹200',
            doctorId: apiAppointment?.doctorID.toString(),
            category: category,
            hospitalId: apiAppointment?.hospitalID?.toString(),
            patientName: apiAppointment?.patientName,
            age: apiAppointment?.age,
            gender: apiAppointment?.gender,
            mobileNumber: apiAppointment?.mobileNumber,
            email: apiAppointment?.email,
            appointmentDate: apiAppointment?.appointmentDate,
            departmentID: apiAppointment?.departmentID,
            patientTimelineID: apiAppointment?.patientTimelineID,
            patientStartStatus: apiAppointment?.patientStartStatus,
            patientEndStatus: apiAppointment?.patientEndStatus,
          };
        }).filter(appointment => appointment?.category === 'upcoming')
          .slice(0, 3);

        setUpcomingAppointments(transformedAppointments);
      } else {
        setUpcomingAppointments([]);
      }
    } catch (error) {
      console.error('Error fetching upcoming appointments');
      setUpcomingAppointments([]);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const fetchPatientDetails = async (patientId: string) => {
    try {
      setProfileLoading(true);

      const response = await fetchPatientData(patientId);

      if (response?.message === "success" && response?.patient) {
        const patient = response?.patient;
        setPatientData(patient);

        if (patient?.selected_language && TRANSLATIONS[patient?.selected_language as keyof typeof TRANSLATIONS]) {
          setCurrentLanguage(patient?.selected_language);
        }

        const userProfile: UserProfile = {
          id: patientId,
          name: patient?.pName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim(),
          location: patient?.city || patient?.state || language.locationNotSpecified,
          relationship: 'Self',
          patientId: patientId,
          isFamilyMember: false,
        };

        //setCurrentUser(userProfile);

        setUserProfiles(prev => {
          const familyProfiles = prev.filter(profile => profile.isFamilyMember);
          const existingMainProfile = prev.find(profile => !profile.isFamilyMember && profile.id === patientId);

          if (existingMainProfile) {
            return prev.map(profile =>
              profile.id === patientId && !profile?.isFamilyMember ? userProfile : profile
            );
          } else {
            return [userProfile, ...familyProfiles];
          }
        });

        // await fetchUpcomingAppointments(patientId);
        return patient;
      } else {
        return null;
      }
    } catch (err) {
      console.error('Error fetching patient details');
      return null;
    } finally {
      setProfileLoading(false);
      setLoading(false);
    }
  };

  const fetchFamilyMembers = async (patientId: string) => {
    try {

      const response = await apiRequest(`/patient/getAllFamilyMembers/${patientId}`, 'GET');

      if (response?.message === 'success' && response?.familyMembers) {
        setFamilyMembers(response?.familyMembers);

        const familyProfiles: UserProfile[] = response?.familyMembers?.map((member: FamilyMember) => ({
          id: `family_${member.id}`,
          name: member?.pName,
          location: member?.address || language.locationNotSpecified,
          relationship: member?.relation,
          patientId: member?.id.toString(),
          createdByPatientId: mainPatientId,
          isFamilyMember: true,
          familyData: member,
        }));

setUserProfiles(prev => {
  const existingMain = prev.find(p => p.isFamilyMember === false);

  if (existingMain) {
    return [existingMain, ...familyProfiles];
  }

  // fallback safety (should never happen)
  if (mainPatientId) {
    return [
      {
        id: mainPatientId,
        name: patientData?.pName || 'Self',
        location: patientData?.city || language?.locationNotSpecified,
        relationship: 'Self',
        patientId: mainPatientId,
        isFamilyMember: false,
      },
      ...familyProfiles
    ];
  }

  return familyProfiles;
});

      } else {
        setFamilyMembers([]);
      }
    } catch (error) {
      console.error('Error fetching family members');
      setFamilyMembers([]);
      Alert.alert(language.failedToLoad, language.failedToLoadFromServer);
    } finally {
      setLoading(false);
    }
  };

  // Load language when current user changes
  useEffect(() => {
    const loadLanguageForCurrentUser = async () => {
      if (currentUser?.patientId) {
        try {
          const response = await fetchPatientData(currentUser?.patientId);
          if (response?.message === "success" && response?.patient) {
            const patient = response?.patient;
            if (patient?.selected_language && TRANSLATIONS[patient.selected_language as keyof typeof TRANSLATIONS]) {
              setCurrentLanguage(patient?.selected_language);
            }
          }
        } catch (error) {
          console.log('Error loading language for current user');
        }
      }
    };

    loadLanguageForCurrentUser();
  }, [currentUser?.patientId]); // Only depend on patientId to avoid unnecessary re-renders

  useEffect(() => {
    let isMounted = true;

    const initializeDashboard = async () => {
      try {
        setLoading(true);
      
      // Reset local state when component mounts
      setUserProfiles([]);
      setPatientData(null);
      setUpcomingAppointments([]);
      setFamilyMembers([]);
      
      // Force fresh fetch from AsyncStorage
      const storedToken = await AsyncStorage.getItem('authToken');
      const storedPatientId = await AsyncStorage.getItem('patientId');
      
      if (!storedToken) {
        // If no token, navigate to login
        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
        return;
      }
      
      // Use storedPatientId from AsyncStorage, not Redux
      const finalMainPatientId = storedPatientId || mainPatientId;
      
        if (finalMainPatientId) {
        // Fetch fresh data
        const patient = await fetchPatientDetails(finalMainPatientId);
          await fetchFamilyMembers(finalMainPatientId);
        
        // Only set dashboardCurrentUser if it doesn't exist or if we're switching users
        const shouldSetDashboardUser = !dashboardCurrentUser || 
          (dashboardCurrentUser?.patientId !== finalMainPatientId && 
           !dashboardCurrentUser?.isFamilyMember);
        
        if (shouldSetDashboardUser && patient) {
          const mainProfile: UserProfile = {
            id: finalMainPatientId,
            name: patient?.pName || `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim() || 'Patient',
            location: patient?.city || patient?.state || language.locationNotSpecified,
            relationship: 'Self',
            patientId: finalMainPatientId,
            isFamilyMember: false,
          };
          dispatch({ type: 'dashboardCurrentUser', payload: mainProfile });
        }
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Error initializing dashboard');
        setLoading(false);
      }
    };

    initializeDashboard();
    return () => {
    isMounted = false;
  };
  }, []);



  const loadCurrentUserData = async (user: UserProfile) => {
    if (user.patientId) {
      if (user.isFamilyMember && user.familyData) {
        const familyPatientData: PatientData = {
          pName: user?.familyData?.pName,
          firstName: user?.familyData?.pName.split(' ')[0],
          lastName: user?.familyData?.pName.split(' ').slice(1).join(' '),
          gender: user?.familyData?.gender,
          email: user?.familyData?.email || '',
          phoneNumber: user?.familyData?.phoneNumber || '',
          address: user?.familyData?.address,
          city: '',
          state: '',
          dob: user?.familyData.dob || '',
        };
        setPatientData(familyPatientData);
        setCurrentLanguage('English');
        // await fetchUpcomingAppointments(user.familyData.id.toString());
      } else {
        await fetchPatientDetails(user.patientId);
      }
    }
  };



useFocusEffect(
  React.useCallback(() => {
    const refreshFamily = async () => {
      const id = mainPatientId || storedPatientId;
      if (!id) return;

      await fetchFamilyMembers(id);

      // ALSO refresh current user if it's family
      if (dashboardCurrentUser?.isFamilyMember) {
        const updated = await apiRequest(`/patient/getAllFamilyMembers/${id}`, 'GET');
        const updatedMember = updated?.familyMembers?.find(
          (m: any) => m.id.toString() === dashboardCurrentUser?.patientId
        );

        if (updatedMember) {
          dispatch({
            type: 'dashboardCurrentUser',
            payload: {
              ...dashboardCurrentUser,
              name: updatedMember.pName,
              familyData: updatedMember,
            },
          });
        }
      }
    };

    refreshFamily();
  }, [mainPatientId])
);


  // Handlers
  const handleQuickAction = (item: QuickAction) => {
    navigation.navigate(item.route);
  };

    const handleProfileSelect = async (user: UserProfile) => {
      setShowProfileDropdown(false);

      dispatch({ type: 'dashboardCurrentUser', payload: user });

      if (user.isFamilyMember) {
        dispatch({ type: 'currentUserType', payload: 'family' });
        dispatch({ type: 'patientId', payload: user.patientId });
        dispatch({ type: 'currentFamilyMember', payload: user.familyData });
      } else {
        // 🔒 ALWAYS restore main patient cleanly
        dispatch({ type: 'currentUserType', payload: 'main' });
        dispatch({ type: 'mainPatientId', payload: user.patientId });
        dispatch({ type: 'patientId', payload: user.patientId });
        dispatch({ type: 'currentFamilyMember', payload: null });
      }

  await loadCurrentUserData(user);
};


  const handleAddProfile = () => {
    setShowProfileDropdown(false);
    navigation.navigate('FamilyMembers');
  };

  const handleManageFamily = () => {
    setShowProfileDropdown(false);
    navigation.navigate('FamilyMembers');
  };

  const handleProfileMenu = () => {
    setShowProfileDropdown(!showProfileDropdown);
  };

  const handleAppointmentPress = (appointment: DashboardAppointment) => {
    navigation.navigate('MyAppointments');
  };

  const handleViewAllAppointments = () => {
    navigation.navigate('MyAppointments');
  };
useFocusEffect(
  React.useCallback(() => {
    let isActive = true;

    const refreshAppointments = async () => {
      const id = currentUser?.patientId || storedPatientId;
      if (!id) return;

      setLoadingAppointments(true);
      await fetchUpcomingAppointments(id);
      setLoadingAppointments(false);
    };

    refreshAppointments();

    return () => {
      isActive = false;
    };
  }, [currentUser?.patientId, storedPatientId])
);


  // Data Getters
  const getDisplayName = (): string => {
    if (currentUser?.isFamilyMember && currentUser?.familyData?.pName) {
      return currentUser.familyData.pName;
    }
    if (patientData?.pName) return patientData?.pName;
    if (patientData?.firstName) return `${patientData?.firstName} ${patientData?.lastName || ''}`.trim();
    return currentUser?.name || 'Patient';
  };

  const getFirstName = (): string => {
    const displayName = getDisplayName();
    return displayName.split(' ')[0] || displayName;
  };
  const extractCityFromAddress = (address?: string): string | null => {
  if (!address) return null;

  try {
    const parts = address.split(',').map(p => p.trim());

    for (const part of parts) {
      // Match "city:Hyderabad"
      if (part.toLowerCase().startsWith('city:')) {
        return part.split(':').slice(1).join(':').trim();
      }
    }

    return null;
  } catch {
    return null;
  }
};

  const getLocation = (): string => {
    // MAIN USER → city/state directly
    if (!currentUser?.isFamilyMember) {
      return (
      patientData?.city ||
      patientData?.state ||
      language.locationNotSpecified
    );
  }

    // FAMILY MEMBER → parse from address
    if (currentUser?.isFamilyMember && currentUser?.familyData?.address) {
    const city = extractCityFromAddress(currentUser.familyData.address);
    return city || language.locationNotSpecified;
    }

    return language.locationNotSpecified;
  };


  // Filter profiles
  const mainUserProfile = userProfiles.find(profile => !profile.isFamilyMember);
  const familyUserProfiles = userProfiles.filter(profile => profile.isFamilyMember);

  // Loading State
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="light-content" backgroundColor="#128b76" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#128b76" />
          <Text style={styles.loadingText}>{language.loading}</Text>
        </View>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.safe}>
     <StatusBar barStyle="light-content" backgroundColor="#128b76" />
      <View style={styles.wrapper}>
        {/* Header */}
        <View style={styles.header}>
          {/* <AvatarWithInitials name={getDisplayName()} size={40} /> */}

          <View style={styles.headerSpacer} />

          {/* Notification and Profile Icons */}
          <View style={styles.headerIcons}>
            {/* <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('Notifications')}
            >
              <Bell size={24} color="#000000" />
              {unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadBadgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity> */}

          </View>
        </View>

        {/* Profile Dropdown Modal */}
        <Modal
          visible={showProfileDropdown}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowProfileDropdown(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowProfileDropdown(false)}>
            <View style={styles.dropdownContainer}>
              <ScrollView
                style={styles.dropdownScrollView}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
                contentContainerStyle={styles.dropdownScrollContent}
              >
                {/* Current User Info - Made more compact */}
                <View style={styles.currentUserSection}>
                  <AvatarWithInitials name={getDisplayName()} size={42} />
                  <View style={styles.currentUserInfo}>
                    <Text style={styles.currentUserName}>{getDisplayName()}</Text>
                    <Text style={styles.currentUserEmail}>{patientData?.email || ''}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Switch Profile Section */}
                <View style={styles.dropdownSectionHeader}>
                  <Text style={styles.dropdownSectionTitle}>{language.switchProfile}</Text>
                  <TouchableOpacity onPress={handleManageFamily}>
                    <Text style={styles.manageFamilyText}>{language.manageFamily}</Text>
                  </TouchableOpacity>
                </View>

                {/* Main User Profile */}
                {mainUserProfile && (
                  <TouchableOpacity
                    style={[styles.profileOption, currentUser?.id === mainUserProfile.id && styles.profileOptionActive]}
                    onPress={() => handleProfileSelect(mainUserProfile)}
                    disabled={profileLoading}
                  >
                    <AvatarWithInitials name={mainUserProfile.name} size={36} />
                    <View style={styles.profileOptionInfo}>
                      <Text style={styles.profileOptionName}>{mainUserProfile.name}</Text>
                      <Text style={styles.profileOptionRelationship}>Self</Text>
                    </View>
                    {currentUser?.id === mainUserProfile.id && (
                      <View style={styles.activeIndicator}>
                        <View style={styles.activeDot} />
                      </View>
                    )}
                  </TouchableOpacity>
                )}
                {/* Family Members with FlatList */}
                <FlatList
                  data={familyUserProfiles}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  initialNumToRender={8}
                  maxToRenderPerBatch={10}
                  windowSize={5}
                  removeClippedSubviews={true}
                  updateCellsBatchingPeriod={50}
                  renderItem={({ item: user }) => (
                    <TouchableOpacity
                      style={[
                        styles.profileOption,
                        currentUser?.id === user.id && styles.profileOptionActive
                      ]}
                      onPress={() => handleProfileSelect(user)}
                      disabled={profileLoading}
                    >
                      <LinearGradient
                        colors={[getAvatarColor(user.name), '#3b82f6']}
                        style={styles.familyAvatarGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.familyAvatarText}>
                          {getInitials(user.name)}
                        </Text>
                      </LinearGradient>
                      <View style={styles.profileOptionInfo}>
                        <Text style={styles.profileOptionName}>{user.name}</Text>
                        <Text style={styles.profileOptionRelationship}>{user.relationship}</Text>
                      </View>
                      {currentUser?.id === user.id && (
                        <View style={styles.activeIndicator}>
                          <View style={styles.activeDot} />
                        </View>
                      )}
                    </TouchableOpacity>
                  )}

                />

                <TouchableOpacity style={styles.addProfileButton} onPress={handleAddProfile}>
                  <View style={styles.addProfileIcon}>
                    <Plus size={18} color="#128b76" />
                  </View>
                  <Text style={styles.addProfileText}>{language.addFamilyMember}</Text>
                </TouchableOpacity>

                <View style={styles.divider} />

              </ScrollView>
            </View>
          </Pressable>
        </Modal>
        {/* Main Content */}
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {/* Welcome Banner with Gradient and Glossy Effect */}
          <LinearGradient
            colors={['#19b699', '#19b699', '#0d6e5a']}
            style={styles.banner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <GlossyOverlay />
            <View style={styles.bannerContent}>
              <View style={styles.bannerTitleRow}>
                <Text style={styles.bannerTitle}>{language.welcome} {getFirstName()} 👋</Text>
                <TouchableOpacity
                  style={styles.profileIconButtonBanner}
                  onPress={handleProfileMenu}
                >
                  <User size={24} color="#FFFFFF" />
                  {showProfileDropdown ? <ChevronUp size={16} color="#FFFFFF" /> : <ChevronDown size={16} color="#FFFFFF" />}
                </TouchableOpacity>
              </View>
              <Text style={styles.bannerSubtitle}>{language.subtitle}</Text>
            </View>
            {/* <View style={styles.location}>
              <MapPin size={16} color="#FFFFFF" />
              <Text style={styles.locationText}>{getLocation()}</Text>
            </View> */}

            <TouchableOpacity
              style={styles.searchWrap}
              onPress={() => navigation.navigate('ChooseSpecialization')}
              activeOpacity={0.8}
            >
              <View style={styles.searchIcon}>
                <Search size={20} color="#9E9E9E" />
              </View>
              <Text style={styles.searchInput}>
                {language.searchPlaceholder}
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          {/* Quick Actions */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{language.quickActions}</Text>
            <View style={styles.quickGrid}>
              {QUICK_ACTIONS.map((item) => {
                const IconComp = item.IconComponent;
                return (
                  <Pressable
                    key={item.id}
                    style={styles.quickItem}
                    onPress={() => handleQuickAction(item)}
                    disabled={profileLoading}
                  >
                    <View style={[styles.quickIconWrap, { backgroundColor: item.bg }]}>
                      <IconComp size={24} color={item.color} />
                    </View>
                    <Text style={styles.quickLabel} numberOfLines={2}>{getQuickActionLabel(item)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Upcoming Appointments */}
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>{language.upcomingAppointments}</Text>
              <TouchableOpacity onPress={handleViewAllAppointments}>
                <Text style={styles.viewAll}>{language.viewAll}</Text>
              </TouchableOpacity>
            </View>

            {loadingAppointments ? (
              <View style={styles.loadingAppointments}>
                <ActivityIndicator size="small" color="#128b76" />
                <Text style={styles.loadingAppointmentsText}>{language.loadingAppointments}</Text>
              </View>
            ) : upcomingAppointments.length > 0 ? (
              <View style={styles.appointmentsList}>
                {upcomingAppointments?.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    onPress={() => handleAppointmentPress(appointment)}
                    language={currentLanguage}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.noAppointments}>
                <Calendar size={40} color="#CCCCCC" />
                <Text style={styles.noAppointmentsText}>{language.noAppointments}</Text>
                <Text style={styles.noAppointmentsSubText}>{language.bookAppointment}</Text>
              </View>
            )}
          </View>

          <View style={{ height: 20 }} />
        </ScrollView>

        <Footer />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#128b76' },
  wrapper: { flex: 1, backgroundColor: '#F5F5F5' },

  // Header
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: HEADER_HEIGHT,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 8 : 12,
    zIndex: 30,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },

  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  // Add to your styles
  emptyFamilyContainer: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFamilyText: {
    color: '#6B7280',
    fontSize: 14,
    textAlign: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  headerSpacer: { flex: 1 },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconButton: {
    position: 'relative',
    padding: 4,
  },
  profileIconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },

  // Unread Badge
  unreadBadge: {
    position: 'absolute',
    right: -4,
    top: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FF5252',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F5F5'
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
    fontWeight: '500',
  },
  // Modal - COMPACT STYLES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: HEADER_HEIGHT + 10,
    paddingHorizontal: 20,
  },
  dropdownContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16, // Reduced padding
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    maxHeight: Dimensions.get('window').height * 0.65, // Reduced max height
  },
  dropdownScrollView: {
    maxHeight: '100%',
  },
  dropdownScrollContent: {
    paddingBottom: 8,
  },

  // Current User Section - More compact
  currentUserSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12, // Reduced margin
  },
  currentUserInfo: {
    marginLeft: 10, // Reduced margin
    flex: 1,
  },
  currentUserName: {
    fontSize: 16, // Reduced from 18
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  currentUserEmail: {
    fontSize: 12, // Reduced from 14
    color: '#666666',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 12, // Reduced margin
  },

  // Dropdown Section Header
  dropdownSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10, // Reduced margin
  },
  dropdownSectionTitle: {
    fontSize: 14, // Reduced from 16
    fontWeight: '600',
    color: '#1A1A1A',
  },
  manageFamilyText: {
    fontSize: 12, // Reduced from 14
    color: '#128b76',
    fontWeight: '500',
  },

  // Profile Options - More compact
  profileOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10, // Reduced padding
    paddingHorizontal: 6, // Reduced padding
    borderRadius: 10,
    marginBottom: 6, // Reduced margin
  },
  profileOptionActive: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  profileOptionInfo: {
    flex: 1,
    marginLeft: 10 // Reduced margin
  },
  profileOptionName: {
    fontSize: 14, // Reduced from 16
    fontWeight: '500',
    color: '#1A1A1A',
    marginBottom: 2,
  },
  profileOptionRelationship: {
    fontSize: 12, // Reduced from 14
    color: '#666666',
  },
  activeIndicator: {
    width: 20, // Reduced size
    height: 20, // Reduced size
    borderRadius: 10,
    backgroundColor: '#128b76',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    width: 6, // Reduced size
    height: 6, // Reduced size
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },

  // Family Avatar
  familyAvatarGradient: {
    width: 36, // Reduced from 38
    height: 36, // Reduced from 38
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  familyAvatarText: {
    color: '#fff',
    fontSize: 12, // Reduced from 14
    fontWeight: '600',
  },



  // Add Profile Button
  addProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12, // Reduced padding
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    marginTop: 6,
  },
  addProfileIcon: {
    width: 36, // Reduced from 38
    height: 36, // Reduced from 38
    borderRadius: 18,
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10, // Reduced margin
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  addProfileText: {
    fontSize: 14, // Reduced from 16
    fontWeight: '500',
    color: '#128b76',
  },

  // Menu Items
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10, // Reduced padding
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  menuItemText: {
    fontSize: 14, // Reduced from 16
    fontWeight: '500',
    color: '#1A1A1A',
    marginLeft: 10, // Reduced margin
  },
  logoutText: {
    color: '#FF6B6B',
  },

  // ... rest of your existing styles remain exactly the same
  scrollContent: {
    paddingTop: HEADER_HEIGHT,
    paddingHorizontal: 0,
    paddingBottom: 20,
    backgroundColor: '#F5F5F5'
  },

  // Banner with Gradient and Glossy Effect
  banner: {
    minHeight: 200,
    padding: 20,
    paddingTop: 24,
    marginBottom: 20,
    paddingBottom: 30,
    borderRadius: 0,
    position: 'relative',
    overflow: 'hidden',
  },
  glossyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    opacity: 0.3,
  },
  glossyHighlight: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#FFFFFF',
    opacity: 0.1,
    transform: [{ rotate: '45deg' }],
  },
  bannerContent: { marginBottom: 16, zIndex: 1 },
  bannerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    flex: 1,
  },
  profileIconButtonBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
  },
  bannerSubtitle: {
    color: '#FFFFFF',
    fontSize: 16,
    opacity: 0.95,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  location: {
    position: 'absolute',
    top: 24,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  locationText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 4,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    paddingLeft: 16,
    height: 52,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1,
  },
  searchIcon: { marginRight: 10 },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#424242',
    paddingRight: 16,
  },

  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 46,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#212121',
    marginBottom: 16,
  },

  // Quick Actions
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  quickItem: { width: (SCREEN_WIDTH - 72) / 3, alignItems: 'center', marginBottom: 16 },
  quickIconWrap: {
    width: 56, height: 56, borderRadius: 28, alignItems: 'center',
    justifyContent: 'center', marginBottom: 8
  },
  quickLabel: {
    fontSize: 12,
    textAlign: 'center',
    color: '#424242',
    fontWeight: '500',
    lineHeight: 15,
  },

  // Upcoming Appointments
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  viewAll: {
    color: '#128b76',
    fontWeight: '600',
    fontSize: 14,
  },
  loadingAppointments: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingAppointmentsText: {
    fontSize: 14,
    color: '#666666',
  },
  appointmentsList: {
    gap: 12,
  },
  noAppointments: {
    alignItems: 'center',
    paddingVertical: 30,
    gap: 8,
  },
  noAppointmentsText: {
    fontSize: 16,
    color: '#666666',
    fontWeight: '600',
  },
  noAppointmentsSubText: {
    fontSize: 14,
    color: '#999999',
  },

  // Appointment Card Styles
  appointmentCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appointmentInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  specialty: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  appointmentDetails: {
    gap: 4,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  statusConfirmed: {
    backgroundColor: '#E8F5E9',
  },
  statusCompleted: {
    backgroundColor: '#E3F2FD',
  },
  statusCancelled: {
    backgroundColor: '#FFEBEE',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusTextConfirmed: {
    color: '#4CAF50',
  },
  statusTextCompleted: {
    color: '#2196F3',
  },
  statusTextCancelled: {
    color: '#F44336',
  },
});

export default Dashboard;