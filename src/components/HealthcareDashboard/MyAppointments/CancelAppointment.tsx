import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert
} from 'react-native';
import { ChevronLeft, User, Calendar, Clock, MapPin, AlertTriangle } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { AuthPut, apiRequest, fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'CancelAppointment'>;

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    cancelAppointment: 'Cancel Appointment',
    appointmentToCancel: 'Appointment to Cancel',
    importantInformation: 'Important Information',
    reasonForCancellation: 'Reason for Cancellation',
    refundDetails: 'Refund Details',
    considerRescheduling: 'Consider Rescheduling Instead',

    // Appointment Info
    fee: 'Fee',
    doctorId: 'Doctor ID',
    hospitalId: 'Hospital ID',
    notAvailable: 'Not available',

    // Cancellation Reasons
    cancellationReasons: [
      'Not available at the scheduled time',
      'Found another doctor',
      'Emergency came up',
      'Doctor not responding',
      'Changed my mind',
      'Other',
    ],

    // Warning Information
    warningItems: [
      'Cancellation is allowed up to 2 hours before appointment',
      'Full refund will be processed within 3-5 business days',
      'Frequent cancellations may affect future bookings',
    ],

    // Refund Details
    consultationFee: 'Consultation Fee',
    platformFee: 'Platform Fee',
    cancellationCharges: 'Cancellation Charges',
    refundAmount: 'Refund Amount',

    // Rescheduling
    rescheduleDescription: 'You can reschedule this appointment to a more convenient time without any charges.',
    rescheduleInstead: 'Reschedule Instead',
    rescheduleNotAvailable: 'Reschedule Not Available',
    rescheduleNote: 'Doctor or hospital information not available for rescheduling',

    // Buttons & Actions
    cancelling: 'Cancelling...',
    cancelAppointmentBtn: 'Cancel Appointment',

    // Messages & Alerts
    selectReason: 'Select Reason',
    pleaseSelectReason: 'Please select a reason for cancellation.',
    appointmentCancelled: 'Appointment Cancelled',
    cancellationFailed: 'Cancellation Failed',
    appointmentNotFound: 'Appointment not found. It may have been already cancelled.',
    invalidRequest: 'Invalid request. Please check your input.',
    serverError: 'Server error. Please try again later.',
    failedToCancel: 'Failed to cancel appointment. Please try again.',
  },
  Telugu: {
    // Header & Titles
    cancelAppointment: 'అపాయింట్‌మెంట్ రద్దు చేయండి',
    appointmentToCancel: 'రద్దు చేయాల్సిన అపాయింట్‌మెంట్',
    importantInformation: 'ముఖ్యమైన సమాచారం',
    reasonForCancellation: 'రద్దు చేయడానికి కారణం',
    refundDetails: 'రిఫండ్ వివరాలు',
    considerRescheduling: 'బదులుగా మళ్లీ షెడ్యూల్ చేయండి',

    // Appointment Info
    fee: 'ఫీజు',
    doctorId: 'డాక్టర్ ID',
    hospitalId: 'హాస్పిటల్ ID',
    notAvailable: 'అందుబాటులో లేదు',

    // Cancellation Reasons
    cancellationReasons: [
      'షెడ్యూల్ చేసిన సమయంలో అందుబాటులో లేదు',
      'మరో డాక్టర్‌ను కనుగొన్నాను',
      'అత్యవసర పని వచ్చింది',
      'డాక్టర్ స్పందించడం లేదు',
      'నా మనసు మార్చుకున్నాను',
      'ఇతర',
    ],

    // Warning Information
    warningItems: [
      'అపాయింట్‌మెంట్ కు 2 గంటల ముందు వరకు రద్దు చేయడం అనుమతించబడుతుంది',
      'పూర్తి రిఫండ్ 3-5 వ్యాపార రోజుల్లో ప్రాసెస్ చేయబడుతుంది',
      'తరచుగా రద్దు చేయడం భవిష్యత్ బుకింగ్‌లను ప్రభావితం చేస్తుంది',
    ],

    // Refund Details
    consultationFee: 'కన్సల్టేషన్ ఫీజు',
    platformFee: 'ప్లాట్‌ఫారమ్ ఫీజు',
    cancellationCharges: 'రద్దు ఛార్జీలు',
    refundAmount: 'రిఫండ్ మొత్తం',

    // Rescheduling
    rescheduleDescription: 'మీరు ఈ అపాయింట్‌మెంట్‌ను ఎటువంటి ఛార్జీలు లేకుండా మరింత సౌకర్యవంతమైన సమయానికి మళ్లీ షెడ్యూల్ చేయవచ్చు.',
    rescheduleInstead: 'బదులుగా మళ్లీ షెడ్యూల్ చేయండి',
    rescheduleNotAvailable: 'మళ్లీ షెడ్యూల్ చేయడం అందుబాటులో లేదు',
    rescheduleNote: 'మళ్లీ షెడ్యూల్ చేయడానికి డాక్టర్ లేదా హాస్పిటల్ సమాచారం అందుబాటులో లేదు',

    // Buttons & Actions
    cancelling: 'రద్దు చేయడం...',
    cancelAppointmentBtn: 'అపాయింట్‌మెంట్ రద్దు చేయండి',

    // Messages & Alerts
    selectReason: 'కారణాన్ని ఎంచుకోండి',
    pleaseSelectReason: 'దయచేసి రద్దు చేయడానికి ఒక కారణాన్ని ఎంచుకోండి.',
    appointmentCancelled: 'అపాయింట్‌మెంట్ రద్దు చేయబడింది',
    cancellationFailed: 'రద్దు చేయడం విఫలమైంది',
    appointmentNotFound: 'అపాయింట్‌మెంట్ కనుగొనబడలేదు. ఇది ఇప్పటికే రద్దు చేయబడి ఉండవచ్చు.',
    invalidRequest: 'చెల్లని అభ్యర్థన. దయచేసి మీ ఇన్పుట్‌ను తనిఖీ చేయండి.',
    serverError: 'సర్వర్ లోపం. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.',
    failedToCancel: 'అపాయింట్‌మెంట్‌ను రద్దు చేయడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  Hindi: {
    // Header & Titles
    cancelAppointment: 'अपॉइंटमेंट रद्द करें',
    appointmentToCancel: 'रद्द करने के लिए अपॉइंटमेंट',
    importantInformation: 'महत्वपूर्ण जानकारी',
    reasonForCancellation: 'रद्द करने का कारण',
    refundDetails: 'धनवापसी विवरण',
    considerRescheduling: 'बजाय पुनर्निर्धारण पर विचार करें',

    // Appointment Info
    fee: 'शुल्क',
    doctorId: 'डॉक्टर आईडी',
    hospitalId: 'हॉस्पिटल आईडी',
    notAvailable: 'उपलब्ध नहीं',

    // Cancellation Reasons
    cancellationReasons: [
      'निर्धारित समय पर उपलब्ध नहीं',
      'कोई अन्य डॉक्टर मिल गया',
      'आपात स्थिति आ गई',
      'डॉक्टर जवाब नहीं दे रहे',
      'मेरा मन बदल गया',
      'अन्य',
    ],

    // Warning Information
    warningItems: [
      'अपॉइंटमेंट से 2 घंटे पहले तक रद्दीकरण की अनुमति है',
      'पूर्ण धनवापसी 3-5 कार्यदिवसों में प्रसंस्कृत की जाएगी',
      'बार-बार रद्दीकरण भविष्य की बुकिंग को प्रभावित कर सकता है',
    ],

    // Refund Details
    consultationFee: 'परामर्श शुल्क',
    platformFee: 'प्लेटफॉर्म शुल्क',
    cancellationCharges: 'रद्दीकरण शुल्क',
    refundAmount: 'धनवापसी राशि',

    // Rescheduling
    rescheduleDescription: 'आप बिना किसी शुल्क के अधिक सुविधाजनक समय के लिए इस अपॉइंटमेंट को पुनर्निर्धारित कर सकते हैं।',
    rescheduleInstead: 'बजाय पुनर्निर्धारित करें',
    rescheduleNotAvailable: 'पुनर्निर्धारण उपलब्ध नहीं',
    rescheduleNote: 'पुनर्निर्धारण के लिए डॉक्टर या अस्पताल की जानकारी उपलब्ध नहीं है',

    // Buttons & Actions
    cancelling: 'रद्द किया जा रहा है...',
    cancelAppointmentBtn: 'अपॉइंटमेंट रद्द करें',

    // Messages & Alerts
    selectReason: 'कारण चुनें',
    pleaseSelectReason: 'कृपया रद्द करने का कारण चुनें।',
    appointmentCancelled: 'अपॉइंटमेंट रद्द हो गई',
    cancellationFailed: 'रद्दीकरण विफल',
    appointmentNotFound: 'अपॉइंटमेंट नहीं मिली। यह पहले ही रद्द की जा चुकी हो सकती है।',
    invalidRequest: 'अमान्य अनुरोध। कृपया अपना इनपुट जांचें।',
    serverError: 'सर्वर त्रुटि। कृपया बाद में पुनः प्रयास करें।',
    failedToCancel: 'अपॉइंटमेंट रद्द करने में विफल। कृपया पुनः प्रयास करें।',
  },
  Tamil: {
    // Header & Titles
    cancelAppointment: 'பதிவை ரத்து செய்யவும்',
    appointmentToCancel: 'ரத்து செய்ய வேண்டிய பதிவு',
    importantInformation: 'முக்கியமான தகவல்',
    reasonForCancellation: 'ரத்து செய்வதற்கான காரணம்',
    refundDetails: 'பணத்திரும்ப விவரங்கள்',
    considerRescheduling: 'பதிலாக மீண்டும் திட்டமிடுவதைக் கவனியுங்கள்',

    // Appointment Info
    fee: 'கட்டணம்',
    doctorId: 'டாக்டர் ஐடி',
    hospitalId: 'மருத்துவமனை ஐடி',
    notAvailable: 'கிடைக்கவில்லை',

    // Cancellation Reasons
    cancellationReasons: [
      'திட்டமிடப்பட்ட நேரத்தில் கிடைக்கவில்லை',
      'வேறொரு டாக்டர் கிடைத்துவிட்டார்',
      'அவசர நிலை ஏற்பட்டது',
      'டாக்டர் பதிலளிக்கவில்லை',
      'என் மனம் மாறிவிட்டது',
      'மற்றவை',
    ],

    // Warning Information
    warningItems: [
      'பதிவுக்கு 2 மணி நேரம் முன்பு வரை ரத்து செய்ய அனுமதிக்கப்படுகிறது',
      'முழுப் பணத்திரும்பமும் 3-5 வணிக நாட்களில் செயல்படுத்தப்படும்',
      'அடிக்கடி ரத்து செய்வது எதிர்கால பதிவுகளை பாதிக்கலாம்',
    ],

    // Refund Details
    consultationFee: 'கலந்தாய்வுக் கட்டணம்',
    platformFee: 'மேடைக் கட்டணம்',
    cancellationCharges: 'ரத்து கட்டணங்கள்',
    refundAmount: 'பணத்திரும்பத் தொகை',

    // Rescheduling
    rescheduleDescription: 'நீங்கள் எந்தக் கட்டணமும் இல்லாமல் இந்தப் பதிவை மிகவும் வசதியான நேரத்திற்கு மீண்டும் திட்டமிடலாம்.',
    rescheduleInstead: 'பதிலாக மீண்டும் திட்டமிடுங்கள்',
    rescheduleNotAvailable: 'மீண்டும் திட்டமிடுதல் கிடைக்கவில்லை',
    rescheduleNote: 'மீண்டும் திட்டமிடுவதற்கு டாக்டர் அல்லது மருத்துவமனை தகவல் கிடைக்கவில்லை',

    // Buttons & Actions
    cancelling: 'ரத்து செய்யப்படுகிறது...',
    cancelAppointmentBtn: 'பதிவை ரத்து செய்யவும்',

    // Messages & Alerts
    selectReason: 'காரணத்தைத் தேர்ந்தெடுக்கவும்',
    pleaseSelectReason: 'ரத்து செய்வதற்கு ஒரு காரணத்தைத் தேர்ந்தெடுக்கவும்.',
    appointmentCancelled: 'பதிவு ரத்து செய்யப்பட்டது',
    cancellationFailed: 'ரத்து செய்தல் தோல்வியடைந்தது',
    appointmentNotFound: 'பதிவு கிடைக்கவில்லை. இது ஏற்கனவே ரத்து செய்யப்பட்டிருக்கலாம்.',
    invalidRequest: 'செல்லுபடியாகாத கோரிக்கை. உங்கள் உள்ளீட்டைச் சரிபார்க்கவும்.',
    serverError: 'சேவையக பிழை. பின்னர் மீண்டும் முயற்சிக்கவும்.',
    failedToCancel: 'பதிவை ரத்து செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
  },
  Kannada: {
    // Header & Titles
    cancelAppointment: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಿ',
    appointmentToCancel: 'ರದ್ದು ಮಾಡಬೇಕಾದ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್',
    importantInformation: 'ಮುಖ್ಯಮಾದ ಮಾಹಿತಿ',
    reasonForCancellation: 'ರದ್ದು ಮಾಡಲು ಕಾರಣ',
    refundDetails: 'ರಿಫಂಡ್ ವಿವರಗಳು',
    considerRescheduling: 'ಬದಲಿಗೆ ಮರುನಿಗದಿ ಪಡಿಸುವುದನ್ನು ಪರಿಗಣಿಸಿ',

    // Appointment Info
    fee: 'ಫೀಜು',
    doctorId: 'ಡಾಕ್ಟರ್ ID',
    hospitalId: 'ಆಸ್ಪತ್ರೆ ID',
    notAvailable: 'ಲಭ್ಯವಿಲ್ಲ',

    // Cancellation Reasons
    cancellationReasons: [
      'ನಿಗದಿತ ಸಮಯದಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ',
      'ಮತ್ತೊಬ್ಬ ಡಾಕ್ಟರ್ ಸಿಕ್ಕಿದ್ದಾರೆ',
      'ಅತ್ಯಾವಶ್ಯಕ ಕೆಲಸ ಬಂದಿದೆ',
      'ಡಾಕ್ಟರ್ ಪ್ರತಿಕ್ರಿಯಿಸುತ್ತಿಲ್ಲ',
      'ನನ್ನ ಮನಸ್ಸು ಬದಲಾಗಿದೆ',
      'ಇತರೆ',
    ],

    // Warning Information
    warningItems: [
      'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗೆ 2 ಗಂಟೆಗಳ ಮುಂಚೆ ವರೆಗೆ ರದ್ದತಿ ಅನುಮತಿಸಲಾಗಿದೆ',
      'ಪೂರ್ಣ ರಿಫಂಡ್ 3-5 ವ್ಯವಹಾರ ದಿನಗಳಲ್ಲಿ ಪ್ರಕ್ರಿಯೆಗೊಳ್ಳುತ್ತದೆ',
      'ತೀವ್ರವಾಗಿ ರದ್ದತಿ ಮಾಡುವುದು ಭವಿಷ್ಯದ ಬುಕಿಂಗ್‌ಗಳನ್ನು ಪರಿಣಾಮ ಬೀರಬಹುದು',
    ],

    // Refund Details
    consultationFee: 'ಕನ್ಸಲ್ಟೇಷನ್ ಫೀಜು',
    platformFee: 'ಪ್ಲಾಟ್‌ಫಾರಮ್ ಫೀಜು',
    cancellationCharges: 'ರದ್ದತಿ ಶುಲ್ಕಗಳು',
    refundAmount: 'ರಿಫಂಡ್ ಮೊತ್ತ',

    // Rescheduling
    rescheduleDescription: 'ನೀವು ಯಾವುದೇ ಶುಲ್ಕವಿಲ್ಲದೆ ಹೆಚ್ಚು ಅನುಕೂಲಕರ ಸಮಯಕ್ಕೆ ಈ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಮರುನಿಗದಿ ಪಡಿಸಬಹುದು.',
    rescheduleInstead: 'ಬದಲಿಗೆ ಮರುನಿಗದಿ ಪಡಿಸಿ',
    rescheduleNotAvailable: 'ಮರುನಿಗದಿ ಪಡಿಸಲು ಲಭ್ಯವಿಲ್ಲ',
    rescheduleNote: 'ಮರುನಿಗದಿ ಪಡಿಸಲು ಡಾಕ್ಟರ್ ಅಥವಾ ಆಸ್ಪತ್ರೆ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ',

    // Buttons & Actions
    cancelling: 'ರದ್ದು ಮಾಡಲಾಗುತ್ತಿದೆ...',
    cancelAppointmentBtn: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಿ',

    // Messages & Alerts
    selectReason: 'ಕಾರಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    pleaseSelectReason: 'ದಯವಿಟ್ಟು ರದ್ದು ಮಾಡಲು ಒಂದು ಕಾರಣವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    appointmentCancelled: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಲಾಗಿದೆ',
    cancellationFailed: 'ರದ್ದತಿ ವಿಫಲವಾಗಿದೆ',
    appointmentNotFound: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಂಡುಬಂದಿಲ್ಲ. ಇದು ಈಗಾಗಲೇ ರದ್ದು ಮಾಡಲಾಗಿರಬಹುದು.',
    invalidRequest: 'ಅಮಾನ್ಯ ವಿನಂತಿ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಇನ್ಪುಟ್‌ನನ್ನು ಪರಿಶೀಲಿಸಿ.',
    serverError: 'ಸರ್ವರ್ ದೋಷ. ದಯವಿಟ್ಟು ನಂತರ ಮರುಪ್ರಯತ್ನಿಸಿ.',
    failedToCancel: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.',
  }
};

export default function CancelAppointment() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();

  const params = route.params as RootStackParamList['CancelAppointment'];
  const {
    appointmentId,
    doctorName,
    appointmentDate,
    appointmentTime,
    doctorId,
    hospitalId,
    specializationName,
    patientId
  } = params || {};

  const [selectedReason, setSelectedReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consultationFee, setConsultationFee] = useState<number | null>(null);

  const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  // Fetch consultation fee
  useEffect(() => {
    const fetchConsultationFee = async () => {
      try {
        if (!doctorId || !hospitalId) return;

        // If your backend expects (doctorId, hospitalId)
        const res = await apiRequest(
          `/user/consultationFee/active/${doctorId}/${hospitalId}`,
          'GET'
        );

        // If API expects (hospitalId, doctorId), swap above accordingly

        if (res?.message === 'success' && res?.data?.fee != null) {
          setConsultationFee(res.data.fee);
        }
      } catch (e) {
        // Silently fail and use fallback
      }
    };

    fetchConsultationFee();
  }, [doctorId, hospitalId]);

  const effectiveFee = consultationFee ?? 0;

  // Appointment data
  const appointmentData = {
    doctor: doctorName || '',
    specialty: specializationName || '',
    date: appointmentDate || '',
    time: appointmentTime || '',
    fee: effectiveFee,
    profileImage: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=150&h=150&fit=crop&crop=face',
    doctorId: doctorId,
    hospitalId: hospitalId,
    patientId: patientId
  };

  const handleCancelAppointment = async () => {
    if (!selectedReason) {
      Alert.alert(language.selectReason, language.pleaseSelectReason);
      return;
    }

    if (!appointmentId) {
      Alert.alert('Error', 'Appointment ID not found.');
      return;
    }

    // Add the 2-hour restriction check
    if (isWithinTwoHours(appointmentData.date, appointmentData.time)) {
      Alert.alert(
        'Cannot Cancel Appointment',
        'Appointments cannot be cancelled within 2 hours of the scheduled time. Please contact the hospital directly if you have an emergency.',
        [{ text: 'OK' }]
      );
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare request data
      const requestData = {
        cancellationReason: selectedReason,
        cancelledAt: new Date().toISOString()
      };

      // Use AuthPut for PUT request
      const response = await AuthPut(`patient/cancelAppointment/${appointmentId}`, requestData);

      if (response.status === 200 || response.message === 'Appointment canceled successfully') {
        Alert.alert(
          language.appointmentCancelled,
          `Your appointment with ${appointmentData.doctor} has been successfully cancelled.`,
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('MyAppointments')
            }
          ]
        );
      } else {
        throw new Error(response.message || language.failedToCancel);
      }
    } catch (error: any) {
      let errorMessage = language.failedToCancel;

      if (error?.message?.includes('404')) {
        errorMessage = language.appointmentNotFound;
      } else if (error?.message?.includes('400')) {
        errorMessage = language.invalidRequest;
      } else if (error?.message?.includes('500')) {
        errorMessage = language.serverError;
      } else if (error?.message?.includes('Appointment canceled successfully')) {
        Alert.alert(
          language.appointmentCancelled,
          `Your appointment with ${appointmentData.doctor} has been successfully cancelled.`,
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('MyAppointments')
            }
          ]
        );
        return;
      }

      Alert.alert(language.cancellationFailed, errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function to check if appointment is within 2 hours
  const isWithinTwoHours = (appointmentDateStr: string, appointmentTimeStr: string): boolean => {
    try {
      if (!appointmentDateStr || !appointmentTimeStr) return false;

      // Parse the appointment date (assuming format like "14 Sep 2025")
      const dateParts = appointmentDateStr.split(' ');
      if (dateParts.length < 3) return false;

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthIndex = monthNames.findIndex(month => month === dateParts[1]);
      if (monthIndex < 0) return false;

      const year = parseInt(dateParts[2], 10);
      const day = parseInt(dateParts[0], 10);

      // Parse the appointment time (assuming format like "4:00 PM")
      const timeParts = appointmentTimeStr.split(' ');
      if (timeParts.length < 2) return false;

      const [hoursStr, minutesStr] = timeParts[0].split(':');
      let hours = parseInt(hoursStr, 10);
      const minutes = parseInt(minutesStr, 10);
      const isPM = timeParts[1] === 'PM';

      // Convert to 24-hour format
      if (isPM && hours !== 12) {
        hours += 12;
      } else if (!isPM && hours === 12) {
        hours = 0;
      }

      const appointmentDateTime = new Date(year, monthIndex, day, hours, minutes);
      const currentDateTime = new Date();

      // Calculate difference in milliseconds
      const timeDifference = appointmentDateTime.getTime() - currentDateTime.getTime();
      const twoHoursInMs = 2 * 60 * 60 * 1000;

      return timeDifference <= twoHoursInMs && timeDifference > 0;
    } catch {
      return false;
    }
  };

  const handleRescheduleInstead = () => {
    if (!appointmentData.doctorId || !appointmentData.hospitalId) {
      Alert.alert('Error', 'Doctor or Hospital information not available for rescheduling.');
      return;
    }

    navigation.navigate('SelectSlot', {
      doctorId: appointmentData.doctorId,
      hospitalId: appointmentData.hospitalId,
      doctorName: appointmentData.doctor,
      specializationName: appointmentData.specialty,
      fromReschedule: true,
      previousAppointmentData: {
        appointmentId: appointmentId,
        doctorId: appointmentData.doctorId,
        doctorName: appointmentData.doctor,
        specialization: appointmentData.specialty,
        hospitalId: appointmentData.hospitalId,
        patientId: appointmentData.patientId
      }
    });
  };

      const getInitials = (name: string): string => {
        if (!name) return '?';
        const names = name.trim().split(' ');
        if (names.length === 1) return names[0].charAt(0).toUpperCase();
        return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
      };

      const getAvatarColor = (name: string): string => {
        const colors = ['#19b699', '#6366F1', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];
        let hash = 0;
        for (let i = 0; i < name.length; i++) {
          hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        return colors[Math.abs(hash) % colors.length];
      };

  const handleReasonSelect = (reason: string) => {
    setSelectedReason(reason);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Appointment to Cancel Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{language.appointmentToCancel}</Text>

          <View style={styles.appointmentCard}>
            <View style={styles.doctorInfo}>
              <View
                style={[
                  styles.profileImage,
                  {
                    backgroundColor: getAvatarColor(appointmentData.doctor),
                    alignItems: 'center',
                    justifyContent: 'center',
                  }
                ]}
              >
                <Text style={styles.avatarText}>
                  {getInitials(appointmentData.doctor)}
                </Text>
              </View>
              <View style={styles.doctorDetails}>
                <Text style={styles.doctorName}>{appointmentData.doctor}</Text>
                <Text style={styles.specialty}>{appointmentData.specialty}</Text>
                <View style={styles.appointmentInfo}>
                  <Text style={styles.appointmentDate}>{appointmentData.date}</Text>
                  <Text style={styles.appointmentTime}>{appointmentData.time}</Text>
                </View>
                <Text style={styles.feeText}>
                  {language.fee}: ₹{appointmentData.fee}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Important Information */}
        <View style={styles.warningSection}>
          <View style={styles.warningHeader}>
            <AlertTriangle size={20} color="#dc2626" />
            <Text style={styles.warningTitle}>{language.importantInformation}</Text>
          </View>
          <View style={styles.warningList}>
            {language.warningItems.map((item: string, index: number) => (
              <Text key={index} style={styles.warningItem}>{item}</Text>
            ))}
          </View>
        </View>

        {/* Reason for Cancellation */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{language.reasonForCancellation}</Text>

          <View style={styles.reasonsList}>
            {language.cancellationReasons.map((reason: string, index: number) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.reasonButton,
                  selectedReason === reason && styles.selectedReasonButton
                ]}
                onPress={() => handleReasonSelect(reason)}
              >
                <View
                  style={[
                    styles.radioCircle,
                    selectedReason === reason && styles.radioCircleSelected
                  ]}
                >
                  {selectedReason === reason && <View style={styles.radioInner} />}
                </View>
                <Text
                  style={[
                    styles.reasonText,
                    selectedReason === reason && styles.selectedReasonText
                  ]}
                >
                  {reason}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Refund Details */}
        <View style={styles.refundSection}>
          <Text style={styles.refundTitle}>{language.refundDetails}</Text>

          <View style={styles.refundDetails}>
            <View style={styles.refundRow}>
              <Text style={styles.refundLabel}>{language.consultationFee}:</Text>
              <Text style={styles.refundValue}>₹{effectiveFee}</Text>
            </View>
            <View style={styles.refundRow}>
              <Text style={styles.refundLabel}>{language.platformFee}:</Text>
              <Text style={styles.refundValue}>₹0</Text>
            </View>
            <View style={styles.refundRow}>
              <Text style={styles.refundLabel}>{language.cancellationCharges}:</Text>
              <Text style={styles.refundValue}>₹0</Text>
            </View>
            <View style={[styles.refundRow, styles.refundTotalRow]}>
              <Text style={styles.refundTotalLabel}>{language.refundAmount}:</Text>
              <Text style={styles.refundTotalValue}>₹{effectiveFee}</Text>
            </View>
          </View>
        </View>

        {/* Consider Rescheduling */}
        <View style={styles.rescheduleSection}>
          <Text style={styles.rescheduleTitle}>{language.considerRescheduling}</Text>
          <Text style={styles.rescheduleDescription}>
            {language.rescheduleDescription}
          </Text>

          <TouchableOpacity
            style={styles.rescheduleButton}
            onPress={handleRescheduleInstead}
            disabled={!appointmentData.doctorId || !appointmentData.hospitalId}
          >
            <Text style={styles.rescheduleButtonText}>
              {!appointmentData.doctorId || !appointmentData.hospitalId
                ? language.rescheduleNotAvailable
                : language.rescheduleInstead}
            </Text>
          </TouchableOpacity>
          {(!appointmentData.doctorId || !appointmentData.hospitalId) && (
            <Text style={styles.rescheduleNote}>
              {language.rescheduleNote}
            </Text>
          )}
        </View>

        {/* Cancel Appointment Button */}
        <TouchableOpacity
          style={[
            styles.cancelButton,
            isSubmitting && styles.cancelButtonDisabled,
            !selectedReason && styles.cancelButtonDisabled
          ]}
          onPress={handleCancelAppointment}
          disabled={isSubmitting || !selectedReason}
        >
          <Text style={styles.cancelButtonText}>
            {isSubmitting ? language.cancelling : language.cancelAppointmentBtn}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 8
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827'
  },
  placeholder: {
    width: 32
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  section: {
    paddingVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  appointmentCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  doctorInfo: {
    flexDirection: 'row',
    gap: 16,
  },
  profileImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  doctorDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  doctorName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  specialty: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  appointmentInfo: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 4,
  },
  appointmentDate: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  appointmentTime: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  feeText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },
  debugInfo: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  warningSection: {
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
    borderRadius: 8,
    padding: 16,
    marginVertical: 20,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  warningList: {
    gap: 4,
  },
  warningItem: {
    fontSize: 14,
    color: '#991b1b',
    lineHeight: 18,
  },
  reasonsList: {
    gap: 12,
  },
  reasonButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    gap: 12,
  },
  selectedReasonButton: {
    borderColor: '#3b82f6',
    backgroundColor: '#eff6ff',
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: '#3b82f6',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3b82f6',
  },
  reasonText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  selectedReasonText: {
    color: '#1e40af',
    fontWeight: '500',
  },
  refundSection: {
    backgroundColor: '#f0f9f0',
    borderWidth: 1,
    borderColor: '#d1f2d1',
    borderRadius: 12,
    padding: 16,
    marginVertical: 20,
  },
  refundTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#059669',
    marginBottom: 12,
  },
  refundDetails: {
    gap: 8,
  },
  refundRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refundTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#a7f3d0',
    paddingTop: 8,
    marginTop: 4,
  },
  refundLabel: {
    fontSize: 14,
    color: '#047857',
  },
  refundValue: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '500',
  },
  refundTotalLabel: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '600',
  },
  refundTotalValue: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '700',
  },
  rescheduleSection: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  rescheduleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  rescheduleDescription: {
    fontSize: 14,
    color: '#1e40af',
    lineHeight: 20,
    marginBottom: 16,
  },
  rescheduleButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#3b82f6',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  rescheduleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
  },
  rescheduleNote: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  cancelButton: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 30,
  },
  cancelButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
