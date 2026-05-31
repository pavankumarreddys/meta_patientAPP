import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Image, ActivityIndicator, StatusBar } from 'react-native';
import { ChevronLeft, Calendar, Clock, MapPin, CreditCard } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Toast from 'react-native-toast-message';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ConfirmBooking'>;

interface PatientData {
  id: string;
  pName: string;
  firstName: string;
  lastName: string;
  dob: string;
  gender: number;
  email: string;
  phoneNumber: string;
  address: string;
  age?: number;
}

interface PatientApiResponse {
  message: string;
  patient: PatientData;
}

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    confirmBooking: 'Confirm Booking',
    feeDetails: 'Fee Details',
    patientInformation: 'Patient Information',
    bookingSuccessful: 'Booking Successful',
    bookingFailed: 'Booking Failed',

    // Labels & Details
    date: 'Date',
    time: 'Time',
    opdFee: 'OPD Fee',
    platformFee: 'Platform Fee',
    taxes: 'Taxes',
    totalAmount: 'Total Amount',
    name: 'Name',
    age: 'Age',
    gender: 'Gender',
    mobile: 'Mobile',
    email: 'Email',

    // Gender Options
    male: 'Male',
    female: 'Female',
    other: 'Other',

    // Buttons & Actions
    confirmPay: 'Confirm & Pay',
    loadingPatientDetails: 'Loading patient details...',

    // Status Messages
    patientDataLoaded: 'Patient data loaded successfully',
    authenticationError: 'Authentication Error',
    patientIdNotFound: 'Patient ID not found. Please login again.',
    validationError: 'Validation Error',
    pleaseEnterPatientName: 'Please enter patient name',
    pleaseEnterValidAge: 'Please enter a valid age',
    pleaseEnterValidMobile: 'Please enter a valid 10-digit mobile number',
    pleaseEnterValidEmail: 'Please enter a valid email address',
    appointmentStatus: 'Appointment Status',
    appointmentBooked: 'Appointment booked successfully!',
    failedToBook: 'Failed to book appointment. Please try again.',

    // Warning Messages
    warning: 'Warning',
    couldNotLoadPatientDetails: 'Could not load patient details. Using default information.',
  },
  Telugu: {
    // Header & Titles
    confirmBooking: 'బుకింగ్ నిర్ధారించండి',
    feeDetails: 'ఫీజు వివరాలు',
    patientInformation: 'రోగి సమాచారం',
    bookingSuccessful: 'బుకింగ్ విజయవంతమైంది',
    bookingFailed: 'బుకింగ్ విఫలమైంది',

    // Labels & Details
    date: 'తేదీ',
    time: 'సమయం',
    opdFee: 'OPD ఫీజు',
    platformFee: 'ప్లాట్‌ఫారమ్ ఫీజు',
    taxes: 'పన్నులు',
    totalAmount: 'మొత్తం మొత్తం',
    name: 'పేరు',
    age: 'వయస్సు',
    gender: 'లింగం',
    mobile: 'మొబైల్',
    email: 'ఇమెయిల్',

    // Gender Options
    male: 'పురుషుడు',
    female: 'స్త్రీ',
    other: 'ఇతర',

    // Buttons & Actions
    confirmPay: 'నిర్ధారించండి & చెల్లించండి',
    loadingPatientDetails: 'రోగి వివరాలు లోడ్ అవుతున్నాయి...',

    // Status Messages
    patientDataLoaded: 'రోగి డేటా విజయవంతంగా లోడ్ అయ్యింది',
    authenticationError: 'అధీకరణ లోపం',
    patientIdNotFound: 'రోగి ID కనుగొనబడలేదు. దయచేసి మళ్లీ లాగిన్ అవ్వండి.',
    validationError: 'ధ్రువీకరణ లోపం',
    pleaseEnterPatientName: 'దయచేసి రోగి పేరును నమోదు చేయండి',
    pleaseEnterValidAge: 'దయచేసి చెల్లుబాటు అయ్యే వయస్సును నమోదు చేయండి',
    pleaseEnterValidMobile: 'దయచేసి చెల్లుబాటు అయ్యే 10-అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి',
    pleaseEnterValidEmail: 'దయచేసి చెల్లుబాటు అయ్యే ఇమెయిల్ చిరునామాను నమోదు చేయండి',
    appointmentStatus: 'అపాయింట్‌మెంట్ స్థితి',
    appointmentBooked: 'అపాయింట్‌మెంట్ విజయవంతంగా బుక్ చేయబడింది!',
    failedToBook: 'అపాయింట్‌మెంట్ బుక్ చేయడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',

    // Warning Messages
    warning: 'హెచ్చరిక',
    couldNotLoadPatientDetails: 'రోగి వివరాలను లోడ్ చేయడంలో విఫలమైంది. డిఫాల్ట్ సమాచారాన్ని ఉపయోగిస్తోంది.',
  },
  Hindi: {
    // Header & Titles
    confirmBooking: 'बुकिंग की पुष्टि करें',
    feeDetails: 'शुल्क विवरण',
    patientInformation: 'रोगी की जानकारी',
    bookingSuccessful: 'बुकिंग सफल',
    bookingFailed: 'बुकिंग विफल',

    // Labels & Details
    date: 'तारीख',
    time: 'समय',
    opdFee: 'OPD शुल्क',
    platformFee: 'प्लेटफॉर्म शुल्क',
    taxes: 'कर',
    totalAmount: 'कुल राशि',
    name: 'नाम',
    age: 'उम्र',
    gender: 'लिंग',
    mobile: 'मोबाइल',
    email: 'ईमेल',

    // Gender Options
    male: 'पुरुष',
    female: 'महिला',
    other: 'अन्य',

    // Buttons & Actions
    confirmPay: 'पुष्टि करें और भुगतान करें',
    loadingPatientDetails: 'रोगी विवरण लोड हो रहे हैं...',

    // Status Messages
    patientDataLoaded: 'रोगी डेटा सफलतापूर्वक लोड हो गया',
    authenticationError: 'प्रमाणीकरण त्रुटि',
    patientIdNotFound: 'रोगी आईडी नहीं मिली। कृपया फिर से लॉगिन करें।',
    validationError: 'सत्यापन त्रुटि',
    pleaseEnterPatientName: 'कृपया रोगी का नाम दर्ज करें',
    pleaseEnterValidAge: 'कृपया एक वैध उम्र दर्ज करें',
    pleaseEnterValidMobile: 'कृपया एक वैध 10-अंकीय मोबाइल नंबर दर्ज करें',
    pleaseEnterValidEmail: 'कृपया एक वैध ईमेल पता दर्ज करें',
    appointmentStatus: 'अपॉइंटमेंट स्थिति',
    appointmentBooked: 'अपॉइंटमेंट सफलतापूर्वक बुक हो गया!',
    failedToBook: 'अपॉइंटमेंट बुक करने में विफल। कृपया पुनः प्रयास करें।',

    // Warning Messages
    warning: 'चेतावनी',
    couldNotLoadPatientDetails: 'रोगी विवरण लोड नहीं कर सका। डिफ़ॉल्ट जानकारी का उपयोग कर रहा है।',
  },
  Tamil: {
    // Header & Titles
    confirmBooking: 'பதிவை உறுதிப்படுத்தவும்',
    feeDetails: 'கட்டண விவரங்கள்',
    patientInformation: 'நோயாளி தகவல்',
    bookingSuccessful: 'பதிவு வெற்றிகரமாக உள்ளது',
    bookingFailed: 'பதிவு தோல்வியடைந்தது',

    // Labels & Details
    date: 'தேதி',
    time: 'நேரம்',
    opdFee: 'OPD கட்டணம்',
    platformFee: 'மேடை கட்டணம்',
    taxes: 'வரிகள்',
    totalAmount: 'மொத்த தொகை',
    name: 'பெயர்',
    age: 'வயது',
    gender: 'பாலினம்',
    mobile: 'மொபைல்',
    email: 'மின்னஞ்சல்',

    // Gender Options
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',

    // Buttons & Actions
    confirmPay: 'உறுதிப்படுத்து & செலுத்து',
    loadingPatientDetails: 'நோயாளி விவரங்கள் ஏற்றப்படுகின்றன...',

    // Status Messages
    patientDataLoaded: 'நோயாளி தரவு வெற்றிகரமாக ஏற்றப்பட்டது',
    authenticationError: 'அங்கீகார பிழை',
    patientIdNotFound: 'நோயாளி ID காணப்படவில்லை. தயவுசெய்து மீண்டும் உள்நுழையவும்.',
    validationError: 'சரிபார்ப்பு பிழை',
    pleaseEnterPatientName: 'தயவுசெய்து நோயாளி பெயரை உள்ளிடவும்',
    pleaseEnterValidAge: 'தயவுசெய்து சரியான வயதை உள்ளிடவும்',
    pleaseEnterValidMobile: 'தயவுசெய்து சரியான 10-இலக்க மொபைல் எண்ணை உள்ளிடவும்',
    pleaseEnterValidEmail: 'தயவுசெய்து சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    appointmentStatus: 'பதிவு நிலை',
    appointmentBooked: 'பதிவு வெற்றிகரமாக செய்யப்பட்டது!',
    failedToBook: 'பதிவு செய்ய முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',

    // Warning Messages
    warning: 'எச்சரிக்கை',
    couldNotLoadPatientDetails: 'நோயாளி விவரங்களை ஏற்ற முடியவில்லை. இயல்புநிலை தகவலைப் பயன்படுத்துகிறது.',
  },
  Kannada: {
    // Header & Titles
    confirmBooking: 'ಬುಕಿಂಗ್ ಖಚಿತಪಡಿಸಿ',
    feeDetails: 'ಶುಲ್ಕ ವಿವರಗಳು',
    patientInformation: 'ರೋಗಿಯ ಮಾಹಿತಿ',
    bookingSuccessful: 'ಬುಕಿಂಗ್ ಯಶಸ್ವಿಯಾಗಿದೆ',
    bookingFailed: 'ಬುಕಿಂಗ್ ವಿಫಲವಾಗಿದೆ',

    // Labels & Details
    date: 'ದಿನಾಂಕ',
    time: 'ಸಮಯ',
    opdFee: 'OPD ಶುಲ್ಕ',
    platformFee: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಶುಲ್ಕ',
    taxes: 'ತೆರಿಗೆಗಳು',
    totalAmount: 'ಒಟ್ಟು ಮೊತ್ತ',
    name: 'ಹೆಸರು',
    age: 'ವಯಸ್ಸು',
    gender: 'ಲಿಂಗ',
    mobile: 'ಮೊಬೈಲ್',
    email: 'ಇಮೇಲ್',

    // Gender Options
    male: 'ಪುರುಷ',
    female: 'ಸ್ತ್ರೀ',
    other: 'ಇತರೆ',

    // Buttons & Actions
    confirmPay: 'ಖಚಿತಪಡಿಸಿ & ಪಾವತಿಸಿ',
    loadingPatientDetails: 'ರೋಗಿ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',

    // Status Messages
    patientDataLoaded: 'ರೋಗಿ ಡೇಟಾ ಯಶಸ್ವಿಯಾಗಿ ಲೋಡ್ ಆಗಿದೆ',
    authenticationError: 'ದೃಢೀಕರಣ ದೋಷ',
    patientIdNotFound: 'ರೋಗಿ ID ಕಂಡುಬಂದಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಲಾಗಿನ್ ಆಗಿ.',
    validationError: 'ಮೌಲ್ಯೀಕರಣ ದೋಷ',
    pleaseEnterPatientName: 'ದಯವಿಟ್ಟು ರೋಗಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    pleaseEnterValidAge: 'ದಯವಿಟ್ಟು ಮಾನ್ಯ ವಯಸ್ಸನ್ನು ನಮೂದಿಸಿ',
    pleaseEnterValidMobile: 'ದಯವಿಟ್ಟು ಮಾನ್ಯ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ',
    pleaseEnterValidEmail: 'ದಯವಿಟ್ಟು ಮಾನ್ಯ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ',
    appointmentStatus: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸ್ಥಿತಿ',
    appointmentBooked: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ಬುಕ್ ಆಗಿದೆ!',
    failedToBook: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.',

    // Warning Messages
    warning: 'ಎಚ್ಚರಿಕೆ',
    couldNotLoadPatientDetails: 'ರೋಗಿ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಡೀಫಾಲ್ಟ್ ಮಾಹಿತಿಯನ್ನು ಬಳಸುತ್ತಿದೆ.',
  }
};

export default function ConfirmBooking() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();

  const params = route.params as RootStackParamList['ConfirmBooking'];
  const {
    doctorId,
    hospitalId,
    doctorName,
    specializationName,
    selectedDate,
    selectedTime,
    appointmentDate,
    appointmentFee,
    slotData,
    fromTime,
    toTime,
    hospitalName,
    doctorImage,
    departmentID,
    previousAppointmentData, 
    fromReschedule 
  } = params;


  const [loading, setLoading] = useState(false);
  const [fetchingPatientData, setFetchingPatientData] = useState(true);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [currentUserType, setCurrentUserType] = useState<'main' | 'family'>('main');
const dispatch = useDispatch();
const storedUserData = useSelector((s:RootState) => s.currentUser)
const patientId = useSelector((s: RootState) => s.patientId);
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
let mainPatientId = useSelector((state: RootState) => state.mainPatientId);
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);
  const [patientPhoneNumber, setPatientPhoneNumber] = useState<string>('');
  
  const [formData, setFormData] = useState({
    patientName: '',
    age: '',
    gender: '1',
    email: '',
    service: 'General Consultation'
  });

  // Helper to safely parse stored user data
  const parsedUserData = React.useMemo(() => {
    try {
      if (!storedUserData) return null;
      if (typeof storedUserData === 'string') {
        return JSON.parse(storedUserData);
      }
      return storedUserData;
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }, [storedUserData]);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  // Helper function to show toast messages at top
  const showToast = (type: 'success' | 'error' | 'info', text1: string, text2?: string) => {
    Toast.show({
      type: type,
      text1: text1,
      text2: text2,
      position: 'top',
      visibilityTime: 4000,
      autoHide: true,
      topOffset: 0,
    });
  };
  
  const processAgeForAPI = (age: string): string => {
  if (!age || age.trim() === '') return '';
  
  const trimmedAge = age.trim();
  
  // Check if age already has a unit (D, M, or Y)
  const hasUnit = /[dDmMyY]$/.test(trimmedAge);
  
  if (hasUnit) {
    // Convert to uppercase if it has a unit
    return trimmedAge.toUpperCase();
  } else {
    // If it's just a number, append 'Y' for years
    return trimmedAge + 'Y';
  }
};

  // Helper function to get proper initials from doctor name
  const getDoctorInitials = (name: string): string => {
    if (!name) return 'DR';

    // Remove "Dr." prefix and any extra spaces
    const cleanName = name.replace(/^Dr\.\s*/i, '').trim();

    // Split into words
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length === 0) {
      return 'DR';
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

  // Helper function to ensure mainPatientId is always set
  const ensureMainPatientId = async (): Promise<string | null> => {
    try {

      if (!mainPatientId && patientId) {
        // If mainPatientId is not set, use the current patientId as mainPatientId
          dispatch({ type: 'mainPatientId', payload: patientId });
          mainPatientId = patientId;
      }

      return mainPatientId;
    } catch (error) {
      return null;
    }
  };

  // Calculate age from date of birth - improved version
  const calculateAge = (dob: string): string => {
    try {

      // Handle different date formats
      let birthDate: Date;

      if (dob.includes('/')) {
        // Handle DD/MM/YYYY format
        const [day, month, year] = dob.split('/').map(Number);
        birthDate = new Date(year, month - 1, day);
      } else if (dob.includes('-')) {
        // Handle YYYY-MM-DD format
        birthDate = new Date(dob);
      } else {
        // Try parsing as is
        birthDate = new Date(dob);
      }

      // Check if date is valid
      if (isNaN(birthDate.getTime())) {
        return '';
      }

      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();

      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      return age.toString();
    } catch (error) {
      return '';
    }
  };

  // Map gender from number to string
  const mapGender = (gender: number): string => {
    switch (gender) {
      case 1: return '1';
      case 2: return '2';
      case 3: return '3';
      default: return '1';
    }
  };

  // Update your loadPatientData function to add detailed logging
  useEffect(() => {
    const loadPatientData = async () => {
      try {
        setFetchingPatientData(true);
        await ensureMainPatientId();
        if (!patientId || !mainPatientId) {
          showToast('error', language.authenticationError, language.patientIdNotFound);
          setFetchingPatientData(false);
          return;
        }

       



          const patientResponse = await fetchPatientData(patientId) as PatientApiResponse;
        
        // Fetch phone number from main patient (mainPatientId)
        let mainPatientPhoneNumber = '';
        if (mainPatientId !== patientId) {
          const mainPatientResponse = await fetchPatientData(mainPatientId) as PatientApiResponse;
          if (mainPatientResponse?.patient?.phoneNumber) {
            mainPatientPhoneNumber = mainPatientResponse.patient.phoneNumber;
          }
        } else {
          mainPatientPhoneNumber = patientResponse?.patient?.phoneNumber || '';
        }

          if (patientResponse && patientResponse.message === "success" && patientResponse.patient) {
            const patient = patientResponse.patient;
            

            setPatientData(patient);
            setPatientPhoneNumber(mainPatientPhoneNumber);

            // Try multiple possible age sources
            let age = '';
            if (patient.age) {
              // If age is directly available in the response
              age = patient.age.toString();
            } else if (patient.dob) {
              // Calculate age from date of birth
              age = calculateAge(patient.dob);
            }

            const gender = mapGender(patient.gender);
            const patientName = patient.pName || `${patient.firstName || ''} ${patient.lastName || ''}`.trim();

            setFormData({
              patientName: patientName,
              age: age,
              gender: gender,
              email: patient.email || '',
              service: 'General Consultation'
            });

          } else {
            throw new Error(patientResponse?.message || 'Invalid patient data response');
          }

        showToast('success', language.patientDataLoaded);
      } catch (error: any) {
        showToast('error', language.warning, language.couldNotLoadPatientDetails);


          if (parsedUserData) {
            const patientName = parsedUserData.pName || parsedUserData.firstName || '';
            const age = parsedUserData.age || (parsedUserData.dob ? calculateAge(parsedUserData.dob) : '');
            const gender = parsedUserData.gender ? mapGender(parsedUserData.gender) : '1';
            if (parsedUserData.phoneNumber) {
              setPatientPhoneNumber(parsedUserData.phoneNumber);
            }

            setFormData(prev => ({
              ...prev,
              patientName: patientName,
              age: age,
              gender: gender,
              email: parsedUserData.email || ''
          }));
        }
      } finally {
        setFetchingPatientData(false);
      }
    };

    loadPatientData();
  }, [patientId, mainPatientId]);

  const validateForm = (): boolean => {
    if (!formData.patientName.trim()) {
      showToast('error', language.validationError, language.pleaseEnterPatientName);
      return false;
    }
    if (!patientPhoneNumber.trim() || patientPhoneNumber.length !== 10) {
      showToast('error', language.validationError, language.pleaseEnterValidMobile);
      return false;
    }
    if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) {
      showToast('error', language.validationError, language.pleaseEnterValidEmail);
      return false;
    }
    return true;
  };

  const handleConfirmBooking = async () => {
    if (!validateForm()) return;

    setLoading(true);

    try {

      

      if (!patientId || !mainPatientId) {
        showToast('error', language.authenticationError, language.patientIdNotFound);
        setLoading(false);
        return;
      }

      const getDepartmentID = () => {
        // Try multiple sources for departmentID
        return departmentID ||
          previousAppointmentData?.departmentID ||
          '1'; // Default fallback department ID
      };

const formatDate = (dateStr: string): string => {
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr; // Return original if invalid
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch (error) {
    return dateStr;
  }
};

      const appointmentData = {
        departmentID: typeof getDepartmentID() === 'number' ? getDepartmentID() : parseInt(getDepartmentID().toString()),
        doctorID: doctorId.toString(),
        service: formData.service,
        timeSlot: fromTime && fromTime.includes(':00:00') ? fromTime :
                fromTime && fromTime.includes(':00') ? fromTime + ':00' :
                fromTime + ':00:00',
        patientName: formData.patientName,
        age: processAgeForAPI(formData.age), 
        gender: parseInt(formData.gender),
        mobileNumber: patientPhoneNumber, // Use patientPhoneNumber from state (main patient's phone)
        email: formData.email,
        appointmentDate: formatDate(selectedDate),
        patientID: parseInt(patientId), // The patient who is getting the appointment
        createdBy: parseInt(mainPatientId), // Always the main account holder who created the booking
        bookedBy: doctorId,
        doctorName: doctorName,
      };
      const response = await apiRequest(
        `/appointment/${hospitalId}/createAppointment`,
        'POST',
        appointmentData
      );


      // Show the response message as toast
      if (response?.data?.message) {
        showToast('info', language.appointmentStatus, response.data.message);
      }

      if (response && response.message === 'success') {

        const responseHospitalId = response.data?.hospitalID || hospitalId;
        dispatch({ type: 'hospitalId', payload: responseHospitalId.toString() });
        const patientTimelineID = response.data?.patientTimelineID;
        dispatch({ type: 'patientTimelineID', payload: patientTimelineID.toString() });

        showToast('success', language.bookingSuccessful, language.appointmentBooked);

        navigation.navigate('BookingConfirmed', {
          bookingId: response.data?.appointmentId ? `APT${response.data.appointmentId}` : '',
          doctorName: doctorName,
          specializationName: specializationName,
          appointmentDate: appointmentDate,
          selectedTime: selectedTime,
          hospitalName: hospitalName,
          appointmentFee: appointmentFee,
          patientName: formData.patientName,
          mobileNumber: patientPhoneNumber
        });
      } else {
        throw new Error(response?.message || 'Failed to create appointment');
      }
    } catch (error: any) {
      showToast('error', language.bookingFailed, error.message || language.failedToBook);
      setLoading(false); // Only hide loader on error
    }
    // Remove the finally block - we don'language want to setLoading(false) on success
    // because we want the loader to stay until navigation completes
  };

  const formatAgeDisplay = (ageStr: string): string => {
    if (!ageStr || !ageStr.trim()) return language.loadingPatientDetails;

    const trimmed = ageStr.trim().toLowerCase();

    if (trimmed.endsWith('d')) {
      const num = parseInt(trimmed.replace('d', ''), 10);
      if (isNaN(num)) return language.loadingPatientDetails;
      return `${num} ${num === 1 ? 'day' : 'days'}`;
    }

    if (trimmed.endsWith('m')) {
      const num = parseInt(trimmed.replace('m', ''), 10);
      if (isNaN(num)) return language.loadingPatientDetails;
      return `${num} ${num === 1 ? 'month' : 'months'}`;
    }

    const numYears = parseInt(trimmed, 10);
    if (!isNaN(numYears)) {
      return `${numYears} ${numYears === 1 ? 'year' : 'years'}`;
    }

    return language.loadingPatientDetails;
  };


  const platformFee = 0;
  const taxes = 0;
  const totalAmount = appointmentFee;

  // Get gender display text
  const getGenderDisplayText = (gender: string): string => {
    switch (gender) {
      case '1': return language.male;
      case '2': return language.female;
      case '3': return language.other;
      default: return language.male;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#19b699" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Doctor Card */}
        <View style={styles.doctorCard}>
          <View style={styles.doctorInfo}>
            {doctorImage ? (
              <Image
                source={{ uri: doctorImage }}
                style={styles.doctorImage}
              />
            ) : (
              <LinearGradient
                colors={['#19b699', '#128b76', '#0d6e5a']}
                style={styles.doctorImage}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.doctorInitial}>
                  {getDoctorInitials(doctorName)}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.doctorDetails}>
              <Text style={styles.doctorName}>{doctorName}</Text>
              <Text style={styles.doctorSpecialization}>{specializationName}</Text>
              {hospitalName && (
                <View style={styles.locationRow}>
                  <MapPin size={14} color="#6b7280" />
                  <Text style={styles.locationText}>{hospitalName}</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Appointment Time Details */}
        <View style={styles.timeCard}>
          <View style={styles.timeRow}>
            <View style={styles.timeItem}>
              <Calendar size={20} color="#19b699" />
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeLabel}>{language.date}</Text>
                <Text style={styles.timeValue}>{appointmentDate}</Text>
              </View>
              
            </View>
            <View style={styles.timeItem}>
              <Clock size={20} color="#19b699" />
              <View style={styles.timeTextContainer}>
                <Text style={styles.timeLabel}>{language.time}</Text>
                <Text style={styles.timeValue}>{selectedTime}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Fee Details */}
        <View style={styles.feeCard}>
          <View style={styles.feeHeader}>
            <CreditCard size={20} color="#19b699" />
            <Text style={styles.feeTitle}>{language.feeDetails}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>{language.opdFee}</Text>
            <Text style={styles.feeValue}>₹{appointmentFee !== null ? appointmentFee : 0}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>{language.platformFee}</Text>
            <Text style={styles.feeValue}>₹{platformFee}</Text>
          </View>

          <View style={styles.feeRow}>
            <Text style={styles.feeLabel}>{language.taxes}</Text>
            <Text style={styles.feeValue}>₹{taxes}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{language.totalAmount}</Text>
            <Text style={styles.totalValue}>₹{totalAmount || 0 }</Text>
          </View>
        </View>

        {/* Patient Information Summary */}
        <View style={styles.patientCard}>
          <View style={styles.patientHeader}>
            <Text style={styles.patientTitle}>{language.patientInformation}</Text>
          </View>
          <View style={styles.patientDetails}>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>{language.name}:</Text>
              <Text style={styles.patientValue}>{formData.patientName || language.loadingPatientDetails}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>{language.age}:</Text>
              <Text style={styles.patientValue}>{formatAgeDisplay(formData.age)}</Text>
            </View>

            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>{language.gender}:</Text>
              <Text style={styles.patientValue}>
                {getGenderDisplayText(formData.gender)}
              </Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>{language.mobile}:</Text>
              <Text style={styles.patientValue}>{patientPhoneNumber || language.loadingPatientDetails}</Text>
            </View>
            <View style={styles.patientRow}>
              <Text style={styles.patientLabel}>{language.email}:</Text>
              <Text style={styles.patientValue}>{formData.email || language.loadingPatientDetails}</Text>
            </View>
          </View>
        </View>

        {fetchingPatientData && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#19b699" />
            <Text style={styles.loadingText}>{language.loadingPatientDetails}</Text>
          </View>
        )}

        {/* Proceed to Pay Button with Gradient */}
        <LinearGradient
          colors={['#19b699', '#128b76', '#0d6e5a']}
          style={[
            styles.payButton,
            (loading || fetchingPatientData) && styles.payButtonDisabled
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <TouchableOpacity
            style={styles.payButtonTouchable}
            onPress={handleConfirmBooking}
            disabled={loading || fetchingPatientData}
          >
            {loading ? (
              <View style={styles.loadingContent}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.payButtonText}>Processing...</Text>
              </View>
            ) : fetchingPatientData ? (
              <View style={styles.loadingContent}>
                <ActivityIndicator size="small" color="#fff" />
                <Text style={styles.payButtonText}>Loading...</Text>
              </View>
            ) : (
              <Text style={styles.payButtonText}>
                {language.confirmPay} ₹{totalAmount}
              </Text>
            )}
          </TouchableOpacity>
        </LinearGradient>
        {/* Additional spacing for better layout */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Toast Component - Now shows at top of screen */}
      <Toast />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    paddingTop: 16,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF'
  },
  placeholder: {
    width: 40
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  doctorCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  doctorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  doctorImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  doctorInitial: {
    fontSize: 28,
    fontWeight: '600',
    color: '#fff',
  },
  doctorDetails: {
    marginLeft: 16,
    flex: 1,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 15,
    color: '#6b7280',
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    fontSize: 13,
    color: '#6b7280',
    marginLeft: 6,
  },
  timeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  timeRow: {
    flexDirection: 'column',
    gap: 16,
  },
  timeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeTextContainer: {
    marginLeft: 12,
  },
  timeLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  feeCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  feeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  feeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  feeLabel: {
    fontSize: 15,
    color: '#6b7280',
  },
  feeValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#111827',
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  patientCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  patientHeader: {
    marginBottom: 16,
  },
  patientTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  patientDetails: {
    gap: 12,
  },
  patientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patientLabel: {
    fontSize: 15,
    color: '#6b7280',
    fontWeight: '500',
  },
  patientValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  payButton: {
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  payButtonTouchable: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  loadingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12, // Increased gap for better spacing
  },
  payButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6b7280',
  },
  bottomSpacer: {
    height: 20,
  },
});