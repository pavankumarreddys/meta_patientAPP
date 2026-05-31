import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Image, ScrollView, Alert, ActivityIndicator, Modal } from 'react-native';
import { ChevronLeft, Clock, Star, MapPin, Calendar, Award, X, Phone, Mail } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { apiRequest, isAuthenticated, fetchPatientData } from '../../Auth/Auth'; 
import LinearGradient from 'react-native-linear-gradient';
import { Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
type Nav = NativeStackNavigationProp<RootStackParamList, 'DoctorProfile'>;

// Define types for doctor data based on your API response
interface DoctorData {
  id: string;
  name: string;
  specialization: string;
  experience: string;
  rating: number;
  hospital: string;
  location: string;
  fullAddress: string;
  profileImage: string;
  qualifications: string[];
  about: string;
  availableSlots: string[];
  availableDate: string;
  phoneNo: string;
  email: string;
  city: string;
  state: string;
  hospitalID: number;
  doctorID: number;
  departmentID: number;
}

interface ApiDoctorResponse {
  message: string;
  user: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNo: string;
    departmentID: number;
    role: number;
    address: string;
    city: string;
    state: string;
    pinCode: string;
    dob: string;
    gender: number;
    photo: string | null;
  };
}

// Types for appointment slots API response
interface AppointmentSlot {
  id: number;
  scheduleID: number;
  date: string;
  fromTime: string;
  toTime: string;
  availableSlots: number;
  persons: number;
  bookedIds: number[];
  addedOn: string;
  updatedOn: string;
  dayToggles: any;
  shiftFromTime: string;
  shiftToTime: string;
}

interface AppointmentSlotsResponse {
  message: string;
  data: AppointmentSlot[];
}

// Hospital data interface
interface HospitalData {
  department_name: string;
  hospital_name: string;
  hospitalID: number;
}

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    doctorProfile: 'Doctor Profile',
    specialization: 'Specialization',
    qualifications: 'Qualifications',
    about: 'About',
    availableSlots: 'Available Slots',
    
    // Contact Information
    phone: 'Phone',
    email: 'Email',
    location: 'Location',
    fullAddress: 'Full Address',
    
    // Status Messages
    loadingDoctorProfile: 'Loading Doctor Profile...',
    failedToLoad: 'Failed to load doctor data',
    loadingSlots: 'Loading slots...',
    noSlotsAvailable: 'No available slots for selected date',
    pleaseSelectFutureDate: 'Please select a future date',
    loginToViewSlots: 'Please login to view available slots',
    loginToBook: 'Login to Book',
    
    // Buttons & Actions
    bookAppointment: 'Book Appointment',
    retry: 'Retry',
    close: 'Close',
    
    // Calendar
    selectDate: 'Select Date',
    selectedDate: 'Selected Date',
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    
    // Alerts & Messages
    authenticationRequired: 'Authentication Required',
    pleaseLoginToView: 'Please login to view doctor details and book appointments.',
    pleaseLoginToBook: 'Please login to book an appointment.',
    selectTimeSlot: 'Select Time Slot',
    pleaseSelectTimeSlot: 'Please select a time slot to continue.',
    slotUnavailable: 'Slot Unavailable',
    slotNoLongerAvailable: 'This time slot is no longer available. Please select another slot.',
    invalidDate: 'Invalid Date',
    pleaseSelectFutureDateAlert: 'Please select a future date.',
    
    // Experience & Rating
    yearsExperience: 'years experience',
    
    // Hospital Selection
    selectHospital: 'Select Hospital',
    chooseHospital: 'Choose Hospital',
    pleaseSelectHospital: 'Please select a hospital to view available slots',
  },
  Telugu: {
    // Header & Titles
    doctorProfile: 'డాక్టర్ ప్రొఫైల్',
    specialization: 'స్పెషాలిటీ',
    qualifications: 'అర్హతలు',
    about: 'గురించి',
    availableSlots: 'అందుబాటులో ఉన్న స్లాట్లు',
    
    // Contact Information
    phone: 'ఫోన్',
    email: 'ఇమెయిల్',
    location: 'స్థానం',
    fullAddress: 'పూర్తి చిరునామా',
    
    // Status Messages
    loadingDoctorProfile: 'డాక్టర్ ప్రొఫైల్ లోడ్ అవుతోంది...',
    failedToLoad: 'డాక్టర్ డేటా లోడ్ చేయడంలో విఫలమైంది',
    loadingSlots: 'స్లాట్లు లోడ్ అవుతున్నాయి...',
    noSlotsAvailable: 'ఎంచుకున్న తేదీకి అందుబాటులో స్లాట్లు లేవు',
    pleaseSelectFutureDate: 'దయచేసి భవిష్యత్ తేదీని ఎంచుకోండి',
    loginToViewSlots: 'అందుబాటులో ఉన్న స్లాట్లను వీక్షించడానికి దయచేసి లాగిన్ అవ్వండి',
    loginToBook: 'బుక్ చేయడానికి లాగిన్ అవ్వండి',
    
    // Buttons & Actions
    bookAppointment: 'అపాయింట్‌మెంట్ బుక్ చేయండి',
    retry: 'మళ్లీ ప్రయత్నించండి',
    close: 'మూసివేయండి',
    
    // Calendar
    selectDate: 'తేదీని ఎంచుకోండి',
    selectedDate: 'ఎంచుకున్న తేదీ',
    monthNames: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
    weekDays: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
    
    // Alerts & Messages
    authenticationRequired: 'అధీకరణ అవసరం',
    pleaseLoginToView: 'డాక్టర్ వివరాలు మరియు అపాయింట్‌మెంట్లను బుక్ చేయడానికి దయచేసి లాగిన్ అవ్వండి.',
    pleaseLoginToBook: 'అపాయింట్‌మెంట్ బుక్ చేయడానికి దయచేసి లాగిన్ అవ్వండి.',
    selectTimeSlot: 'సమయ స్లాట్ ఎంచుకోండి',
    pleaseSelectTimeSlot: 'కొనసాగించడానికి దయచేసి సమయ స్లాట్ ఎంచుకోండి.',
    slotUnavailable: 'స్లాట్ అందుబాటులో లేదు',
    slotNoLongerAvailable: 'ఈ సమయ స్లాట్ ఇకపై అందుబాటులో లేదు. దయచేసి మరొక స్లాట్ ఎంచుకోండి.',
    invalidDate: 'చెల్లని తేదీ',
    pleaseSelectFutureDateAlert: 'దయచేసి భవిష్యత్ తేదీని ఎంచుకోండి.',
    
    // Experience & Rating
    yearsExperience: 'సంవత్సరాల అనుభవం',
    
    // Hospital Selection
    selectHospital: 'ఆసుపత్రిని ఎంచుకోండి',
    chooseHospital: 'ఆసుపత్రిని ఎంచుకోండి',
    pleaseSelectHospital: 'అందుబాటులో ఉన్న స్లాట్లను వీక్షించడానికి దయచేసి ఆసుపత్రిని ఎంచుకోండి',
  },
  Hindi: {
    // Header & Titles
    doctorProfile: 'डॉक्टर प्रोफाइल',
    specialization: 'विशेषज्ञता',
    qualifications: 'योग्यताएं',
    about: 'के बारे में',
    availableSlots: 'उपलब्ध स्लॉट',
    
    // Contact Information
    phone: 'फोन',
    email: 'ईमेल',
    location: 'स्थान',
    fullAddress: 'पूरा पता',
    
    // Status Messages
    loadingDoctorProfile: 'डॉक्टर प्रोफाइल लोड हो रही है...',
    failedToLoad: 'डॉक्टर डेटा लोड करने में विफल',
    loadingSlots: 'स्लॉट लोड हो रहे हैं...',
    noSlotsAvailable: 'चयनित तारीख के लिए कोई उपलब्ध स्लॉट नहीं',
    pleaseSelectFutureDate: 'कृपया भविष्य की तारीख चुनें',
    loginToViewSlots: 'उपलब्ध स्लॉट देखने के लिए कृपया लॉगिन करें',
    loginToBook: 'बुक करने के लिए लॉगिन करें',
    
    // Buttons & Actions
    bookAppointment: 'अपॉइंटमेंट बुक करें',
    retry: 'पुनः प्रयास करें',
    close: 'बंद करें',
    
    // Calendar
    selectDate: 'तारीख चुनें',
    selectedDate: 'चयनित तारीख',
    monthNames: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    weekDays: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    
    // Alerts & Messages
    authenticationRequired: 'प्रमाणीकरण आवश्यक',
    pleaseLoginToView: 'डॉक्टर विवरण देखने और अपॉइंटमेंट बुक करने के लिए कृपया लॉगिन करें।',
    pleaseLoginToBook: 'अपॉइंटमेंट बुक करने के लिए कृपया लॉगिन करें।',
    selectTimeSlot: 'समय स्लॉट चुनें',
    pleaseSelectTimeSlot: 'जारी रखने के लिए कृपया एक समय स्लॉट चुनें।',
    slotUnavailable: 'स्लॉट उपलब्ध नहीं',
    slotNoLongerAvailable: 'यह समय स्लॉट अब उपलब्ध नहीं है। कृपया कोई अन्य स्लॉट चुनें।',
    invalidDate: 'अमान्य तारीख',
    pleaseSelectFutureDateAlert: 'कृपया भविष्य की तारीख चुनें।',
    
    // Experience & Rating
    yearsExperience: 'साल का अनुभव',
    
    // Hospital Selection
    selectHospital: 'अस्पताल चुनें',
    chooseHospital: 'अस्पताल चुनें',
    pleaseSelectHospital: 'उपलब्ध स्लॉट देखने के लिए कृपया अस्पताल चुनें',
  },
  Tamil: {
    // Header & Titles
    doctorProfile: 'மருத்துவர் சுயவிவரம்',
    specialization: 'நிபுணத்துவம்',
    qualifications: 'தகுதிகள்',
    about: 'பற்றி',
    availableSlots: 'கிடைக்கும் நேர இடங்கள்',
    
    // Contact Information
    phone: 'தொலைபேசி',
    email: 'மின்னஞ்சல்',
    location: 'இடம்',
    fullAddress: 'முழு முகவரி',
    
    // Status Messages
    loadingDoctorProfile: 'மருத்துவர் சுயவிவரம் ஏற்றப்படுகிறது...',
    failedToLoad: 'மருத்துவர் தரவை ஏற்ற முடியவில்லை',
    loadingSlots: 'நேர இடங்கள் ஏற்றப்படுகின்றன...',
    noSlotsAvailable: 'தேர்ந்தெடுக்கப்பட்ட தேதிக்கு கிடைக்கும் நேர இடங்கள் இல்லை',
    pleaseSelectFutureDate: 'எதிர்கால தேதியைத் தேர்ந்தெடுக்கவும்',
    loginToViewSlots: 'கிடைக்கும் நேர இடங்களைப் பார்க்க தயவுசெய்து உள்நுழையவும்',
    loginToBook: 'பதிவு செய்ய உள்நுழையவும்',
    
    // Buttons & Actions
    bookAppointment: 'பதிவு செய்யுங்கள்',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    close: 'மூடு',
    
    // Calendar
    selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
    selectedDate: 'தேர்ந்தெடுக்கப்பட்ட தேதி',
    monthNames: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
    weekDays: ['ஞாயி', 'திங்', 'செவ்', 'புதன்', 'வியா', 'வெள்', 'சனி'],
    
    // Alerts & Messages
    authenticationRequired: 'அங்கீகாரம் தேவை',
    pleaseLoginToView: 'மருத்துவர் விவரங்களைப் பார்க்கவும் பதிவுகளைச் செய்யவும் தயவுசெய்து உள்நுழையவும்.',
    pleaseLoginToBook: 'பதிவு செய்ய தயவுசெய்து உள்நுழையவும்.',
    selectTimeSlot: 'நேர இடத்தைத் தேர்ந்தெடுக்கவும்',
    pleaseSelectTimeSlot: 'தொடர தயவுசெய்து ஒரு நேர இடத்தைத் தேர்ந்தெடுக்கவும்.',
    slotUnavailable: 'இடம் கிடைக்கவில்லை',
    slotNoLongerAvailable: 'இந்த நேர இடம் இனி கிடைக்கவில்லை. தயவுசெய்து வேறு இடத்தைத் தேர்ந்தெடுக்கவும்.',
    invalidDate: 'செல்லாத தேதி',
    pleaseSelectFutureDateAlert: 'தயவுசெய்து எதிர்கால தேதியைத் தேர்ந்தெடுக்கவும்.',
    
    // Experience & Rating
    yearsExperience: 'ஆண்டுகள் அனுபவம்',
    
    // Hospital Selection
    selectHospital: 'மருத்துவமனையைத் தேர்ந்தெடுக்கவும்',
    chooseHospital: 'மருத்துவமனையைத் தேர்ந்தெடுக்கவும்',
    pleaseSelectHospital: 'கிடைக்கும் நேர இடங்களைப் பார்க்க தயவுசெய்து மருத்துவமனையைத் தேர்ந்தெடுக்கவும்',
  },
  Kannada: {
    // Header & Titles
    doctorProfile: 'ಡಾಕ್ಟರ್ ಪ್ರೊಫೈಲ್',
    specialization: 'ವಿಶೇಷತೆ',
    qualifications: 'ಅರ್ಹತೆಗಳು',
    about: 'ಬಗ್ಗೆ',
    availableSlots: 'ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು',
    
    // Contact Information
    phone: 'ಫೋನ್',
    email: 'ಇಮೇಲ್',
    location: 'ಸ್ಥಳ',
    fullAddress: 'ಪೂರ್ಣ ವಿಳಾಸ',
    
    // Status Messages
    loadingDoctorProfile: 'ಡಾಕ್ಟರ್ ಪ್ರೊಫೈಲ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    failedToLoad: 'ಡಾಕ್ಟರ್ ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    loadingSlots: 'ಸ್ಲಾಟ್‌ಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...',
    noSlotsAvailable: 'ಆಯ್ಕೆ ಮಾಡಿದ ದಿನಾಂಕಕ್ಕೆ ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳು ಇಲ್ಲ',
    pleaseSelectFutureDate: 'ದಯವಿಟ್ಟು ಭವಿಷ್ಯದ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    loginToViewSlots: 'ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ',
    loginToBook: 'ಬುಕ್ ಮಾಡಲು ಲಾಗಿನ್ ಆಗಿ',
    
    // Buttons & Actions
    bookAppointment: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ',
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    close: 'ಮುಚ್ಚಿ',
    
    // Calendar
    selectDate: 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectedDate: 'ಆಯ್ಕೆ ಮಾಡಿದ ದಿನಾಂಕ',
    monthNames: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
    weekDays: ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'],
    
    // Alerts & Messages
    authenticationRequired: 'ದೃಢೀಕರಣ ಅಗತ್ಯವಿದೆ',
    pleaseLoginToView: 'ಡಾಕ್ಟರ್ ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಲು ಮತ್ತು ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಬುಕ್ ಮಾಡಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.',
    pleaseLoginToBook: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಆಗಿ.',
    selectTimeSlot: 'ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ',
    pleaseSelectTimeSlot: 'ಮುಂದುವರೆಯಲು ದಯವಿಟ್ಟು ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ.',
    slotUnavailable: 'ಸ್ಲಾಟ್ ಲಭ್ಯವಿಲ್ಲ',
    slotNoLongerAvailable: 'ಈ ಸಮಯ ಸ್ಲಾಟ್ ಇನ್ನು ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ.',
    invalidDate: 'ಅಮಾನ್ಯ ದಿನಾಂಕ',
    pleaseSelectFutureDateAlert: 'ದಯವಿಟ್ಟು ಭವಿಷ್ಯದ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    
    // Experience & Rating
    yearsExperience: 'ವರ್ಷಗಳ ಅನುಭವ',
    
    // Hospital Selection
    selectHospital: 'ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    chooseHospital: 'ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    pleaseSelectHospital: 'ಲಭ್ಯವಿರುವ ಸ್ಲಾಟ್‌ಗಳನ್ನು ವೀಕ್ಷಿಸಲು ದಯವಿಟ್ಟು ಆಸ್ಪತ್ರೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
  }
};

export default function DoctorProfile() {
  
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  
  const params = route.params as RootStackParamList['DoctorProfile'];
  
  // Get hospitalId and doctorId from route params
  const hospitalId = params?.hospitalId;
  const doctorId = params?.doctorId;
  const specializationName = params?.specializationName;

  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showCalendar, setShowCalendar] = useState(false);
  const [doctorData, setDoctorData] = useState<DoctorData | null>(null);
  const [appointmentSlots, setAppointmentSlots] = useState<AppointmentSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false);
  const [hospitalsList, setHospitalsList] = useState<HospitalData[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<HospitalData | null>(null);
  const [showHospitalSelection, setShowHospitalSelection] = useState(false);
  const [isHospitalSelecting, setIsHospitalSelecting] = useState(false);

   const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  // Log the received parameters
  useEffect(() => {
  }, [params]);

  // Check authentication on component mount
  useEffect(() => {
    const checkAuthentication = async () => {
      const authenticated = await isAuthenticated();
      setIsUserAuthenticated(authenticated);
      
      if (!authenticated) {
        Alert.alert(
          language.authenticationRequired,
          language.pleaseLoginToView,
          [
            {
              text: 'Login',
              onPress: () => navigation.navigate('Login')
            },
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => navigation.goBack()
            }
          ]
        );
        return false;
      }
      return true;
    };

    checkAuthentication().then(authValid => {
      if (authValid && doctorId && hospitalId) {
        fetchDoctorData();
        getDoctorHospitalsList().then(() => {
          // Fetch slots only after hospitals are loaded and one is selected
          // This will be handled by the selectedHospital useEffect below
        });
      } else {
        setLoading(false);
        if (!doctorId || !hospitalId) {
          setError(language.failedToLoad);
        }
      }
    });
  }, []);

  // Fetch appointment slots when hospital OR date changes
  useEffect(() => {
    // Only fetch if we have all required data and user is authenticated
    if (selectedHospital && doctorData && isUserAuthenticated && !slotsLoading) {
      console.log('Fetching slots for:', {
        hospitalId: selectedHospital.hospitalID,
        date: formatApiDate(selectedDate),
        doctorId: doctorId
      });
      fetchAppointmentSlots(selectedDate);
    } else if (isUserAuthenticated && doctorData && hospitalsList.length === 0) {
      // If no hospitals loaded yet, don't fetch slots
      console.log('No hospital selected or hospitals not loaded yet');
    } else {
      console.log('Skipping slot fetch. Conditions not met:', {
        hasSelectedHospital: !!selectedHospital,
        hasDoctorData: !!doctorData,
        isAuthenticated: isUserAuthenticated,
        isLoading: slotsLoading
      });
    }
  }, [
    selectedHospital?.hospitalID, 
    selectedDate.getTime(), // Use timestamp to ensure proper comparison when date changes
    doctorData?.id, 
    isUserAuthenticated
  ]); // Track both hospital and date changes

  // Helper function to get initials from name
  const getInitials = (name: string): string => {
    // Remove "Dr." prefix and any extra spaces
    const cleanName = name.replace(/^Dr\.\s*/i, '').trim();
    
    // Split into words
    const words = cleanName.split(' ').filter(word => word.length > 0);
    
    if (words.length === 0) {
      return 'DR'; // Fallback
    } else if (words.length === 1) {
      // Only one name - take first 2 letters
      return words[0].substring(0, 2).toUpperCase();
    } else {
      // Multiple names - take first letter of first and last name
      const firstInitial = words[0].charAt(0);
      const lastInitial = words[words.length - 1].charAt(0);
      return (firstInitial + lastInitial).toUpperCase();
    }
  };

  // Transform API data to match our component structure
  const transformApiData = (apiData: any): DoctorData => {
    if (!apiData || !apiData.user) {
      throw new Error('Invalid doctor data');
    }

    const user = apiData.user;
    const fullName = user.lastName 
      ? `${user.firstName} ${user.lastName}`
      : user.firstName;

    // Generate experience based on doctor ID
    const experienceYears = (user.id % 20) + 1;
    
    // Generate rating based on doctor ID (3.5-4.9 range)
    const rating = 3.5 + (user.id % 15) / 10;

    const departmentID = user.departmentID;
    
    // Format address with proper fallbacks
    const fullAddress = user.address && user.city && user.state && user.pinCode
      ? `${user.address}, ${user.city}, ${user.state} - ${user.pinCode}`
      : user.city && user.state && user.pinCode
      ? `${user.city}, ${user.state} - ${user.pinCode}`
      : user.city && user.state
      ? `${user.city}, ${user.state}`
      : language.location;

    const location = user.city && user.state 
      ? `${user.city}, ${user.state}`
      : language.location;

    return {
      id: user.id.toString(),
      name: `Dr. ${fullName}`,
      specialization: specializationName || 'General Physician',
      experience: `${experienceYears} ${language.yearsExperience}`,
      rating: parseFloat(rating.toFixed(1)),
      hospital: `Hospital ID: ${hospitalId}`,
      location: location,
      fullAddress: fullAddress,
      profileImage: user.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(fullName)}&background=3b82f6&color=fff&size=150`,
      qualifications: [
        `MBBS `,
        `MD - ${specializationName}`,
      ],
      about: `Dr. ${fullName} is a dedicated ${specializationName?.toLowerCase() || 'medical'} specialist.${user.city && user.state ? ` Based in ${user.city}, ${user.state},` : ''} they are committed to providing excellent patient care and medical expertise in their field.`,
      availableSlots: [], // Will be populated from appointment slots API
      availableDate: formatDisplayDate(selectedDate),
      phoneNo: user.phoneNo || language.phone,
      email: user.email || language.email,
      city: user.city || language.location,
      state: user.state || language.location,
      hospitalID: hospitalId!,
      doctorID: doctorId!,
      departmentID: departmentID,
    };
  };

  // Format time from "HH:MM:SS" to "HH:MM AM/PM"
  const formatTime = (timeString: string): string => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
  };

  // Format date for display
  const formatDisplayDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Format date for API (YYYY-MM-DD)
  const formatApiDate = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Parse API date string to local date
  const parseApiDate = (dateString: string): Date => {
    const datePart = dateString.split('T')[0];
    const [year, month, day] = datePart.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  // Check if a date is in the past
  const isPastDate = (date: Date): boolean => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

 // Check if a time slot has passed for today - FIXED VERSION
const isPastTimeSlot = (slot: AppointmentSlot): boolean => {
  const today = new Date();
  const isToday = selectedDate.toDateString() === today.toDateString();
  
  if (!isToday) {
    return false;
  }
  
  // Parse the slot END time (not start time)
  const [endHours, endMinutes] = slot.toTime.split(':');
  const slotEndTime = new Date();
  slotEndTime.setHours(parseInt(endHours), parseInt(endMinutes), 0, 0);
  
  // Check if slot END time has passed (current time > slot end time)
  // This means the slot is only disabled after the entire time period has passed
  return today > slotEndTime;
};
//if doctor have multiple hospitals we need to display multiple
const getDoctorHospitalsList = async (): Promise<HospitalData[]> => {
  if (!doctorId) return [];

  try {
    const response = await apiRequest(`/doctor/getDoctorHospitalsList/${doctorId}/hospitals`, 'GET');
    console.log("getDoctorHospitalsList", response)
    
    if (response && response.message === 'success' && response.data) {
      const hospitals = response.data || [];
      setHospitalsList(hospitals);
      
      // If there's only one hospital, auto-select it
      if (hospitals.length === 1) {
        setSelectedHospital(hospitals[0]);
      } else if (hospitals.length > 1) {
        // If there are multiple hospitals, check if current hospitalId matches any
        const currentHospital = hospitals.find((h: HospitalData) => h.hospitalID === hospitalId);
        if (currentHospital) {
          setSelectedHospital(currentHospital);
        } else {
          // Show hospital selection if no match found
          setShowHospitalSelection(true);
        }
      }
      
      return hospitals;
    }
  } catch (error) {
    console.error('Error fetching doctor hospitals:', error);
  }
  return [];
}

  // Fetch appointment slots for a specific date
  const fetchAppointmentSlots = async (date: Date) => {
    // ALWAYS use selected hospital ID if available, otherwise fall back to original hospitalId
    const currentHospitalId = selectedHospital ? selectedHospital.hospitalID : hospitalId;
    
    console.log('fetchAppointmentSlots called with:', {
      selectedHospitalId: selectedHospital?.hospitalID,
      fallbackHospitalId: hospitalId,
      finalHospitalId: currentHospitalId,
      doctorId: doctorId,
      date: formatApiDate(date),
      selectedHospitalName: selectedHospital?.hospital_name
    });
    
    if (!currentHospitalId || !doctorId) {
      console.error('Missing required parameters:', { currentHospitalId, doctorId });
      return;
    }

    // Prevent multiple simultaneous calls
    if (slotsLoading) {
      console.log('Slots already loading, skipping request');
      return;
    }

    try {
      setSlotsLoading(true);
      setAppointmentSlots([]); // Clear existing slots to prevent flicker
      
      const apiDate = formatApiDate(date);
      
      console.log('Making API call to:', `/doctor/${currentHospitalId}/${doctorId}/${apiDate}/getDoctorAppointmentsSlotsByDate`);

      const response = await apiRequest(
        `/doctor/${currentHospitalId}/${doctorId}/${apiDate}/getDoctorAppointmentsSlotsByDate`, 
        'GET'
      );
      

      if (response && response.message === 'success' && response.data) {
        setAppointmentSlots(response.data);
        
        // Transform appointment slots to time strings for display
        const availableTimeSlots = response.data
          .filter((slot: AppointmentSlot) => {
            const remainingSlots = slot.availableSlots - slot.persons;
            return remainingSlots > 0 && slot.availableSlots >= 1;
          })
          .map((slot: AppointmentSlot) => {
            const fromTime = formatTime(slot.fromTime);
            const toTime = formatTime(slot.toTime);
            const remainingSlots = slot.availableSlots - slot.persons;
            return {
              display: `${fromTime} - ${toTime}`,
              remainingSlots: remainingSlots,
              slotData: slot
            };
          });

        // Update doctor data with actual available slots for the selected date
        if (doctorData) {
          setDoctorData({
            ...doctorData,
            availableSlots: availableTimeSlots.map((slot: any) => slot.display),
            availableDate: formatDisplayDate(date)
          });
        }
      } else {
        throw new Error(response?.message || 'Failed to fetch appointment slots');
      }
    } catch (err: any) {
      console.error('Error fetching appointment slots:', err);
      Alert.alert('Error', 'Unable to load appointment slots. Please try again.');
    } finally {
      setSlotsLoading(false);
    }
  };

  const fetchDoctorData = async () => {
    if (!doctorId) {
      setError(language.failedToLoad);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await apiRequest(`/user/${doctorId}`, 'GET'); 

      if (response && response.message === 'success' && response.user) {
        const transformedData = transformApiData(response);
        setDoctorData(transformedData);
        
        // Note: Appointment slots will be fetched when hospital is selected
        // via the selectedHospital useEffect
      } else {
        throw new Error(response?.message || 'Failed to fetch doctor data');
      }
    } catch (err: any) {
      console.error('Error fetching doctor data:', err);
      setError(err.message || language.failedToLoad);
    } finally {
      setLoading(false);
    }
  };

  // Handle hospital selection
  const handleHospitalSelect = async (hospital: HospitalData) => {
    try {
      // Prevent multiple rapid selections
      if (slotsLoading || isHospitalSelecting) return;
      
      console.log('Hospital selected:', hospital.hospital_name, 'ID:', hospital.hospitalID);
      
      setIsHospitalSelecting(true);
      setSelectedHospital(hospital); // This will trigger the useEffect to fetch slots
      setShowHospitalSelection(false);
      
      // Add small delay to prevent UI shaking
      await new Promise<void>(resolve => setTimeout(resolve, 150));
      
      // Note: fetchAppointmentSlots will be called automatically by useEffect
      // when selectedHospital state changes
    } catch (error) {
      console.error('Error in hospital selection:', error);
    } finally {
      setIsHospitalSelecting(false);
    }
  };

  // Handle date selection from calendar
  const handleDateSelect = async (date: Date) => {
    if (isPastDate(date)) {
      Alert.alert(language.invalidDate, language.pleaseSelectFutureDateAlert);
      return;
    }

    console.log('Date selected:', formatApiDate(date));
    
    setSelectedDate(date); // This will trigger the useEffect to fetch slots
    setShowCalendar(false);
    
    // Note: fetchAppointmentSlots will be called automatically by useEffect
    // when selectedDate state changes
  };

  // Hospital selection modal
  const renderHospitalSelection = () => {
    return (
      <Modal
        visible={showHospitalSelection}
        animationType="fade" // Use fade instead of slide to reduce animation jarring
        transparent={true}
        onRequestClose={() => setShowHospitalSelection(false)}
        statusBarTranslucent={true} // Prevent status bar layout shifts
      >
        <View style={styles.calendarOverlay}>
          <View style={styles.calendarContainer}>
            {/* Header */}
            <View style={styles.calendarHeader}>
              <View style={styles.modalTitleContainer}>
                <Text style={styles.calendarTitle}>{language.selectHospital}</Text>
                <Text style={styles.modalSubtitle}>Choose a hospital to view available slots</Text>
              </View>
              <TouchableOpacity 
                onPress={() => setShowHospitalSelection(false)}
                style={styles.closeButton}
              >
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Hospital List */}
            <ScrollView style={styles.hospitalList} showsVerticalScrollIndicator={false}>
              {hospitalsList.length > 0 ? (
                hospitalsList.map((hospital, index) => (
                  <TouchableOpacity
                    key={`hospital-${hospital.hospitalID}`}
                    style={[
                      styles.hospitalItem,
                      selectedHospital?.hospitalID === hospital.hospitalID && styles.selectedHospitalItem,
                      index === hospitalsList.length - 1 && styles.lastHospitalItem // Remove border for last item
                    ]}
                    onPress={() => handleHospitalSelect(hospital)}
                    disabled={slotsLoading || isHospitalSelecting}
                    activeOpacity={0.7}
                  >
                    <View style={styles.hospitalInfo}>
                      <Text style={[
                        styles.modalHospitalName,
                        selectedHospital?.hospitalID === hospital.hospitalID && styles.selectedHospitalName
                      ]}>
                        {hospital.hospital_name}
                      </Text>
                      <Text style={styles.hospitalId}>ID: {hospital.hospitalID}</Text>
                    </View>
                    {selectedHospital?.hospitalID === hospital.hospitalID && (
                      <View style={styles.selectedIndicator}>
                        <Text style={styles.checkmark}>✓</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.noHospitalsContainer}>
                  <Text style={styles.noHospitalsText}>No hospitals available</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  // Simple calendar component
  const renderCalendar = () => {
    const today = new Date();
    const currentMonth = selectedDate.getMonth();
    const currentYear = selectedDate.getFullYear();
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    
    // Create array of days
    const days = [];
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(currentYear, currentMonth, i));
    }

    // Get month names from translations
    const monthNames = language.monthNames;
    const weekDays = language.weekDays;

    // Navigation functions
    const goToPreviousMonth = () => {
      setSelectedDate(new Date(currentYear, currentMonth - 1, 1));
    };

    const goToNextMonth = () => {
      setSelectedDate(new Date(currentYear, currentMonth + 1, 1));
    };

    return (
      <Modal
        visible={showCalendar}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCalendar(false)}
      >
        <View style={styles.calendarOverlay}>
          <View style={styles.calendarContainer}>
            {/* Calendar Header */}
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarTitle}>{language.selectDate}</Text>
              <TouchableOpacity 
                onPress={() => setShowCalendar(false)}
                style={styles.closeButton}
              >
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {/* Month Navigation */}
            <View style={styles.monthNavigation}>
              <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
                <Text style={styles.navButtonText}>‹</Text>
              </TouchableOpacity>
              
              <Text style={styles.monthYearText}>
                {monthNames[currentMonth]} {currentYear}
              </Text>
              
              <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
                <Text style={styles.navButtonText}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Days Grid */}
            <View style={styles.daysGrid}>
              {weekDays.map(day => (
                <Text key={day} style={styles.weekDayText}>
                  {day}
                </Text>
              ))}
              
              {days.map((day, index) => {
                const isSelected = day.toDateString() === selectedDate.toDateString();
                const isToday = day.toDateString() === today.toDateString();
                const isPast = isPastDate(day);

                return (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dayButton,
                      isSelected && styles.selectedDayButton,
                      isToday && styles.todayButton,
                      isPast && styles.pastDayButton,
                    ]}
                    onPress={() => !isPast && handleDateSelect(day)}
                    disabled={isPast}
                  >
                    <Text style={[
                      styles.dayText,
                      isSelected && styles.selectedDayText,
                      isToday && !isSelected && styles.todayText,
                      isPast && styles.pastDayText,
                    ]}>
                      {day.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Selected Date Display */}
            <View style={styles.selectedDateContainer}>
              <Text style={styles.selectedDateLabel}>{language.selectedDate}:</Text>
              <Text style={styles.selectedDateText}>
                {formatDisplayDate(selectedDate)}
              </Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  
const handleBookAppointment = () => {
  if (!doctorData) {
    Alert.alert('Error', language.failedToLoad);
    return;
  }

  if (!isUserAuthenticated) {
    Alert.alert(
      language.authenticationRequired,
      language.pleaseLoginToBook,
      [
        {
          text: 'Login',
          onPress: () => navigation.navigate('Login')
        }
      ]
    );
    return;
  }

  // Ensure a hospital is selected if multiple hospitals exist
  if (hospitalsList.length > 1 && !selectedHospital) {
    Alert.alert('Hospital Selection Required', 'Please select a hospital first.');
    return;
  }

  // Use selected hospital ID, or fall back to original hospital ID
  const finalHospitalId = selectedHospital ? selectedHospital.hospitalID : doctorData.hospitalID;
  
  console.log('Navigating to SelectSlot with:', {
    doctorId: doctorData.doctorID.toString(),
    hospitalId: finalHospitalId.toString(),
    selectedDate: formatApiDate(selectedDate),
    selectedHospitalName: selectedHospital?.hospital_name || 'Default'
  });

  // Navigate to SelectSlot with date and doctor info
  navigation.navigate('SelectSlot', {
    doctorId: doctorData.doctorID.toString(),
    hospitalId: finalHospitalId.toString(),
    doctorName: doctorData.name,
    specializationName: doctorData.specialization,
    selectedDate: formatApiDate(selectedDate),
    departmentID: doctorData.departmentID,
  });
};

  const handleTimeSlotSelect = (slot: string) => {
    // Find the slot data to check if it's a past slot
    const selectedSlot = appointmentSlots.find(aptSlot => {
      const slotTimeString = `${formatTime(aptSlot.fromTime)} - ${formatTime(aptSlot.toTime)}`;
      return slotTimeString === slot;
    });

    // Don'language allow selection of past slots
    if (selectedSlot && isPastTimeSlot(selectedSlot)) {
      return;
    }

    setSelectedTimeSlot(slot);
  };

// Get available slots for display with proper filtering and remaining slots calculation
const getDisplaySlots = () => {
  if (!isUserAuthenticated) {
    return [];
  }

  if (isPastDate(selectedDate)) {
    return [];
  }

  // Use actual slots from API with proper filtering
  if (appointmentSlots.length > 0) {
    const availableSlots = appointmentSlots
      .filter(slot => {
        const remainingSlots = slot.availableSlots - slot.persons;
        return remainingSlots > 0 && slot.availableSlots >= 1;
      })
      .map(slot => {
        const fromTime = formatTime(slot.fromTime);
        const toTime = formatTime(slot.toTime);
        const remainingSlots = slot.availableSlots - slot.persons;
        const isPast = isPastTimeSlot(slot);
        
        return {
          display: `${fromTime} - ${toTime}`,
          remainingSlots: remainingSlots,
          slotData: slot,
          isPastSlot: isPast
        };
      });

    return availableSlots;
  }
  
  return [];
};

  // Render loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{language.doctorProfile}</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>{language.loadingDoctorProfile}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render error state
  if (error || !doctorData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <ChevronLeft size={24} color="#374151" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{language.doctorProfile}</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || language.failedToLoad}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchDoctorData}
          >
            <Text style={styles.retryButtonText}>{language.retry}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const displaySlots = getDisplaySlots();

  // Check if contact information is available
  const hasContactInfo = doctorData.phoneNo !== language.phone || doctorData.email !== language.email;
  
  // Check if location information is available
  const hasLocationInfo = doctorData.location !== language.location || doctorData.fullAddress !== language.location;

  // Main render with actual data
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        removeClippedSubviews={true}
        scrollEventThrottle={16}
      >

        {/* Doctor Profile Section */}
        <View style={styles.profileSection}>
          {/* Glossy Gradient Avatar */}
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#19b699', '#128b76', '#0d6e5a']} // Teal gradient matching your app theme
              style={styles.avatarGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.avatarText}>
                {getInitials(doctorData.name)}
              </Text>
            </LinearGradient>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.doctorName}>{doctorData.name}</Text>
            <Text style={styles.specialization}>{doctorData.specialization}</Text>
            <View style={styles.statsRow}>
            </View>
          </View>
        </View>

        {/* Contact Information - Only show if there's contact info */}
        {hasContactInfo && (
          <View style={styles.contactSection}>
            {doctorData.phoneNo !== language.phone && (
              <View style={styles.contactItem}>
                <View style={styles.contactLabelContainer}>
                  <Phone size={16} color="#6b7280" />
                  <Text style={styles.contactLabel}>{language.phone}:</Text>
                </View>
                <Text style={styles.contactValue}>{doctorData.phoneNo}</Text>
              </View>
            )}
            {doctorData.email !== language.email && (
              <View style={styles.contactItem}>
                <View style={styles.contactLabelContainer}>
                  <Mail size={16} color="#6b7280" />
                  <Text style={styles.contactLabel}>{language.email}:</Text>
                </View>
                <Text style={styles.contactValue}>{doctorData.email}</Text>
              </View>
            )}
          </View>
        )}

        {/* Hospital Location - Only show if there's location info */}
        {hasLocationInfo && (
          <View style={styles.locationSection}>
            {/* <View style={styles.locationHeader}> */}
              {/* <MapPin size={18} color="#6b7280" /> */}
              {/* <Text style={styles.hospitalName}>
                {doctorData.hospital}
              </Text> */}
            {/* </View> */}
            {doctorData.location !== language.location && (
              <View style={styles.addressSection}>
                <Text style={styles.addressLabel}>{language.location}:</Text>
                <Text style={styles.addressText}>{doctorData.location}</Text>
              </View>
            )}
            {doctorData.fullAddress !== language.location && (
              <View style={styles.addressSection}>
                <Text style={styles.addressLabel}>{language.fullAddress}:</Text>
                <Text style={styles.addressText}>{doctorData.fullAddress}</Text>
              </View>
            )}
          </View>
        )}

        {/* Qualifications Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Award size={20} color="#3b82f6" />
            <Text style={styles.sectionTitle}>{language.qualifications}</Text>
          </View>
          <View style={styles.qualificationsList}>
            {doctorData.qualifications.map((qualification, index) => (
              <Text key={index} style={styles.qualificationItem}>
                • {qualification}
              </Text>
            ))}
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{language.about}</Text>
          <Text style={styles.aboutText}>{doctorData.about}</Text>
        </View>

        {/* Available Slots Section */}
<View style={styles.section}>
  <View style={styles.availabilityHeader}>
    <Text style={styles.availabilityTitle}>{language.availableSlots}</Text>
    <View style={styles.availabilityRight}>
      <TouchableOpacity 
        style={styles.dateSelector}
        onPress={() => setShowCalendar(true)}
      >
        <Calendar size={16} color="#3b82f6" />
        <Text style={styles.dateSelectorText}>
          {formatDisplayDate(selectedDate)}
        </Text>
      </TouchableOpacity>
      {slotsLoading && (
        <ActivityIndicator size="small" color="#3b82f6" style={styles.slotsLoading} />
      )}
    </View>
  </View>

 
  
  {/* Hospital Selection Section */}
  {hospitalsList.length > 1 && (
    <View style={styles.hospitalSelectionSection}>
      <Text style={styles.hospitalSelectionLabel}>{language.selectHospital}:</Text>
      <TouchableOpacity 
        style={[styles.hospitalSelector, (slotsLoading || isHospitalSelecting) && styles.hospitalSelectorDisabled]}
        onPress={() => !(slotsLoading || isHospitalSelecting) && setShowHospitalSelection(true)}
        disabled={slotsLoading || isHospitalSelecting}
      >
        <Text style={[styles.hospitalSelectorText, (slotsLoading || isHospitalSelecting) && styles.hospitalSelectorTextDisabled]}>
          {selectedHospital ? selectedHospital.hospital_name : language.chooseHospital}
        </Text>
        {(slotsLoading || isHospitalSelecting) ? (
          <ActivityIndicator size="small" color="#6b7280" />
        ) : (
          <ChevronLeft size={16} color="#3b82f6" style={{ transform: [{ rotate: '270deg' }] }} />
        )}
      </TouchableOpacity>
    </View>
  )}
  
  {!isUserAuthenticated ? (
    <View style={styles.noSlotsContainer}>
      <Text style={styles.noSlotsText}>{language.loginToViewSlots}</Text>
    </View>
  ) : hospitalsList.length > 1 && !selectedHospital ? (
    <View style={styles.noSlotsContainer}>
      <Text style={styles.noSlotsText}>{language.pleaseSelectHospital}</Text>
    </View>
  ) : isPastDate(selectedDate) ? (
    <View style={styles.noSlotsContainer}>
      <Text style={styles.noSlotsText}>{language.pleaseSelectFutureDate}</Text>
    </View>
  ) : displaySlots.length > 0 ? (
    <View style={styles.timeSlotsContainer}>
      {displaySlots.map((slot, index) => {
        const isDisabled = slot.isPastSlot;
        
        return (
          <View
            key={index}
            style={[
              styles.timeSlot,
              isDisabled && styles.pastTimeSlot,
            ]}
          >
            <Text style={[
              styles.timeSlotText,
              isDisabled && styles.pastTimeSlotText
            ]}>
              {slot.display}
            </Text>
            {isDisabled && (
              <Text style={styles.slotUnavailableText}>
                Unavailable
              </Text>
            )}
          </View>
        );
      })}
    </View>
  ) : (
    <View style={styles.noSlotsContainer}>
      <Text style={styles.noSlotsText}>{language.noSlotsAvailable}</Text>
    </View>
  )}
</View>
        {/* Book Appointment Button with Gradient */}
<LinearGradient
  colors={['#19b699', '#128b76', '#0d6e5a']}
  style={styles.bookButton}
  start={{ x: 0, y: 0 }}
  end={{ x: 1, y: 1 }}
>
  <TouchableOpacity
    style={styles.bookButtonTouchable}
    onPress={handleBookAppointment}
    disabled={slotsLoading || !isUserAuthenticated}
  >
    <Calendar size={20} color="#fff" />
    <Text style={styles.bookButtonText}>
      {!isUserAuthenticated ? language.loginToBook : slotsLoading ? language.loadingSlots : 'Click here to select slots'}
    </Text>
  </TouchableOpacity>
</LinearGradient>
      </ScrollView>

      {/* Calendar Modal */}
      {renderCalendar()}

      {/* Hospital Selection Modal */}
      {renderHospitalSelection()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  backButton: {
    padding: 8,
  },
  slotUnavailableText: {
  fontSize: 10,
  color: '#ef4444',
  marginTop: -10,
  marginBottom: 4,
  textAlign: 'center',
  fontWeight: '500',
},
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  headerPlaceholder: {
    width: 40,
  },
  profileSection: {
    flexDirection: 'row',
    paddingVertical: 20,
    gap: 16,
  },
  profileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  doctorName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  specialization: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  contactSection: {
    backgroundColor: '#f8fafc',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
  },
  contactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  contactLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  contactLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  contactValue: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  locationSection: {
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  hospitalName: {
    fontSize: 16,
    color: '#6b7280',
    flex: 1,
  },
  addressSection: {
    marginLeft: 26,
    marginBottom: 8,
  },
  addressLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
    fontWeight: '500',
  },
  addressText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  section: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  qualificationsList: {
    gap: 8,
  },
  qualificationItem: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  aboutText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 22,
  },
  availabilityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  availabilityRight: {
    alignItems: 'flex-end',
  },
  availabilityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  dateSelectorText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  slotsLoading: {
    marginTop: 4,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  timeSlotsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  timeSlot: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    width: (SCREEN_WIDTH - 56) / 2,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 50,
  },
  selectedTimeSlot: {
    borderColor: '#3b82f6',
  },
  pastTimeSlot: {
    borderColor: '#d1d5db',
    backgroundColor: '#f9fafb',
    opacity: 0.6,
  },
  selectedTimeSlotGradient: {
    width: '100%',
    paddingHorizontal: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  timeSlotText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    flexWrap: 'nowrap',
    flexShrink: 1,
  },
  pastTimeSlotText: {
    color: '#9ca3af',
  },
  selectedTimeSlotText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    flexWrap: 'nowrap',
    flexShrink: 1,
  },
  noSlotsContainer: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
  },
  noSlotsText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  bookButton: {
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  bookButtonTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  bookButtonDisabled: {
    opacity: 0.6,
  },
  bookButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Calendar Styles
  calendarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalTitleContainer: {
    flex: 1,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  closeButton: {
    padding: 4,
  },
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  navButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  weekDayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    paddingVertical: 8,
  },
  dayButton: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  selectedDayButton: {
    backgroundColor: '#3b82f6',
  },
  todayButton: {
    backgroundColor: '#dbeafe',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  pastDayButton: {
    opacity: 0.4,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  selectedDayText: {
    color: '#fff',
    fontWeight: '600',
  },
  todayText: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  pastDayText: {
    color: '#9ca3af',
  },
  selectedDateContainer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    alignItems: 'center',
  },
  selectedDateLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  selectedDateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  // Hospital Selection Styles
  hospitalList: {
    maxHeight: 400,
  },
  hospitalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  lastHospitalItem: {
    borderBottomWidth: 0,
  },
  selectedHospitalItem: {
    backgroundColor: '#f0f9ff',
    borderColor: '#3b82f6',
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 4,
  },
  hospitalInfo: {
    flex: 1,
  },
  modalHospitalName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  selectedHospitalName: {
    color: '#3b82f6',
    fontWeight: '600',
  },
  hospitalId: {
    fontSize: 12,
    color: '#6b7280',
  },
  departmentName: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  noHospitalsContainer: {
    padding: 40,
    alignItems: 'center',
  },
  noHospitalsText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
  },
  // Hospital Selection in Available Slots Section
  hospitalSelectionSection: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginBottom: 16,
  },
  hospitalSelectionLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 8,
  },
  hospitalSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  hospitalSelectorText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
  },
  hospitalSelectorDisabled: {
    opacity: 0.6,
    backgroundColor: '#f9fafb',
  },
  hospitalSelectorTextDisabled: {
    color: '#9ca3af',
  },
  // Debug styles (for development only)
  debugSection: {
    backgroundColor: '#fef3c7',
    padding: 8,
    marginVertical: 8,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  debugText: {
    fontSize: 11,
    color: '#92400e',
    fontFamily: 'monospace',
  },
});