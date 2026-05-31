import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { ChevronLeft, Calendar, Clock, X } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { apiRequest, AuthPost, fetchPatientData } from '../../Auth/Auth';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SelectSlot'>;

interface TimeSlot {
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

interface ApiResponse {
  message: string;
  data: TimeSlot[];
}

interface AvailableDate {
  date: string;
  label: string;
  day: string;
  fullDate: string;
  hasAvailableSlots: boolean;
  totalSlots: number;
  availableSlotsCount: number;
}

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    selectTimeSlot: 'Select Time Slot',
    rescheduleAppointment: 'Reschedule Appointment',
    availableDates: 'Available Dates',
    selectTime: 'Select Time',
    selectedAppointment: 'Selected Appointment',
    rescheduledAppointment: 'Rescheduled Appointment',

    // Doctor Information
    doctor: 'Doctor',
    specialization: 'Specialization',
    hospitalId: 'Hospital ID',
    doctorId: 'Doctor ID',
    reschedulingAppointment: 'Rescheduling Appointment',

    // Date & Time
    selectedDate: 'Selected Date',
    date: 'Date',
    time: 'Time',
    today: 'Today',
    tomorrow: 'Tomorrow',

    // Status & Availability
    available: 'available',
    full: 'Full',
    loading: 'Loading...',
    loadingDates: 'Loading dates...',
    loadingSlots: 'Loading time slots...',
    noAvailableDates: 'No available dates',
    noTimeSlots: 'No time slots available',
    pleaseSelectDate: 'Please select a date first',
    checkBackLater: 'Please check back later or try another date.',

    // Buttons & Actions
    continueToDetails: 'Continue to Details',
    retry: 'Retry',
    confirmReschedule: 'Confirm ',
    cancel: 'Cancel',

    // Fees & Payment
    opdFee: 'OPD Fee',

    // Alerts & Messages
    selectTime: 'Select Time',
    pleaseSelectTimeSlot: 'Please select a time slot to continue.',
    slotUnavailable: 'Slot Unavailable',
    slotNoLongerAvailable: 'This time slot is no longer available. Please select another slot.',
    rescheduleNote: 'This will reschedule your existing appointment to the new date and time.',
    appointmentRescheduled: 'Appointment Rescheduled',
    rescheduleSuccess: 'Your appointment has been successfully rescheduled to {date} at {time}.',
    rescheduleFailed: 'Reschedule Failed',

    // Reason Modal
    reasonForReschedule: 'Reason for Reschedule',
    provideReason: 'Please provide a reason for rescheduling your appointment (optional):',
    enterReason: 'Enter reason for reschedule...',

    // Calendar
    selectDate: 'Select Date',
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],

  },
  Telugu: {
    // Header & Titles
    selectTimeSlot: 'సమయ స్లాట్ ఎంచుకోండి',
    rescheduleAppointment: 'అపాయింట్‌మెంట్ మళ్లీ షెడ్యూల్ చేయండి',
    availableDates: 'అందుబాటులో ఉన్న తేదీలు',
    selectTime: 'సమయం ఎంచుకోండి',
    selectedAppointment: 'ఎంచుకున్న అపాయింట్‌మెంట్',
    rescheduledAppointment: 'మళ్లీ షెడ్యూల్ చేసిన అపాయింట్‌మెంట్',

    // Doctor Information
    doctor: 'డాక్టర్',
    specialization: 'స్పెషాలిటీ',
    hospitalId: 'హాస్పిటల్ ID',
    doctorId: 'డాక్టర్ ID',
    reschedulingAppointment: 'అపాయింట్‌మెంట్ మళ్లీ షెడ్యూల్ చేస్తోంది',

    // Date & Time
    selectedDate: 'ఎంచుకున్న తేదీ',
    date: 'తేదీ',
    time: 'సమయం',
    today: 'ఈరోజు',
    tomorrow: 'రేపు',

    // Status & Availability
    available: 'అందుబాటులో',
    full: 'పూర్తిగా నిండిపోయింది',
    loading: 'లోడ్ అవుతోంది...',
    loadingDates: 'తేదీలు లోడ్ అవుతున్నాయి...',
    loadingSlots: 'సమయ స్లాట్లు లోడ్ అవుతున్నాయి...',
    noAvailableDates: 'అందుబాటులో తేదీలు లేవు',
    noTimeSlots: 'సమయ స్లాట్లు అందుబాటులో లేవు',
    pleaseSelectDate: 'దయచేసి ముందుగా తేదీని ఎంచుకోండి',
    checkBackLater: 'దయచేసి తర్వాత తనిఖీ చేయండి లేదా మరొక తేదీని ప్రయత్నించండి.',

    // Buttons & Actions
    continueToDetails: 'వివరాలకు కొనసాగించండి',
    retry: 'మళ్లీ ప్రయత్నించండి',
    confirmReschedule: 'మళ్లీ షెడ్యూల్ నిర్ధారించండి',
    cancel: 'రద్దు చేయండి',

    // Fees & Payment
    opdFee: 'OPD ఫీజు',

    // Alerts & Messages
    selectTime: 'సమయం ఎంచుకోండి',
    pleaseSelectTimeSlot: 'కొనసాగించడానికి దయచేసి సమయ స్లాట్ ఎంచుకోండి.',
    slotUnavailable: 'స్లాట్ అందుబాటులో లేదు',
    slotNoLongerAvailable: 'ఈ సమయ స్లాట్ ఇకపై అందుబాటులో లేదు. దయచేసి మరొక స్లాట్ ఎంచుకోండి.',
    rescheduleNote: 'ఇది మీ ఇప్పటికే ఉన్న అపాయింట్‌మెంట్‌ను కొత్త తేదీ మరియు సమయానికి మళ్లీ షెడ్యూల్ చేస్తుంది.',
    appointmentRescheduled: 'అపాయింట్‌మెంట్ మళ్లీ షెడ్యూల్ చేయబడింది',
    rescheduleSuccess: 'మీ అపాయింట్‌మెంట్ {date} న {time}కు విజయవంతంగా మళ్లీ షెడ్యూల్ చేయబడింది.',
    rescheduleFailed: 'మళ్లీ షెడ్యూల్ చేయడం విఫలమైంది',

    // Reason Modal
    reasonForReschedule: 'మళ్లీ షెడ్యూల్ చేయడానికి కారణం',
    provideReason: 'దయచేసి మీ అపాయింట్‌మెంట్‌ను మళ్లీ షెడ్యూల్ చేయడానికి కారణం提供ండి (ఐచ్ఛికం):',
    enterReason: 'మళ్లీ షెడ్యూల్ చేయడానికి కారణం నమోదు చేయండి...',

    // Calendar
    selectDate: 'తేదీని ఎంచుకోండి',
    monthNames: ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'],
    weekDays: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],

  },
  Hindi: {
    // Header & Titles
    selectTimeSlot: 'समय स्लॉट चुनें',
    rescheduleAppointment: 'अपॉइंटमेंट पुनर्निर्धारित करें',
    availableDates: 'उपलब्ध तिथियां',
    selectTime: 'समय चुनें',
    selectedAppointment: 'चयनित अपॉइंटमेंट',
    rescheduledAppointment: 'पुनर्निर्धारित अपॉइंटमेंट',

    // Doctor Information
    doctor: 'डॉक्टर',
    specialization: 'विशेषज्ञता',
    hospitalId: 'हॉस्पिटल आईडी',
    doctorId: 'डॉक्टर आईडी',
    reschedulingAppointment: 'अपॉइंटमेंट पुनर्निर्धारित किया जा रहा है',

    // Date & Time
    selectedDate: 'चयनित तिथि',
    date: 'तिथि',
    time: 'समय',
    today: 'आज',
    tomorrow: 'कल',

    // Status & Availability
    available: 'उपलब्ध',
    full: 'पूर्ण',
    loading: 'लोड हो रहा है...',
    loadingDates: 'तिथियां लोड हो रही हैं...',
    loadingSlots: 'समय स्लॉट लोड हो रहे हैं...',
    noAvailableDates: 'कोई उपलब्ध तिथियां नहीं',
    noTimeSlots: 'कोई समय स्लॉट उपलब्ध नहीं',
    pleaseSelectDate: 'कृपया पहले एक तिथि चुनें',
    checkBackLater: 'कृपया बाद में पुनः जांचें या कोई अन्य तिथि आज़माएं।',

    // Buttons & Actions
    continueToDetails: 'विवरण पर जारी रखें',
    retry: 'पुनः प्रयास करें',
    confirmReschedule: 'पुनर्निर्धारण की पुष्टि करें',
    cancel: 'रद्द करें',

    // Fees & Payment
    opdFee: 'OPD शुल्क',

    // Alerts & Messages
    selectTime: 'समय चुनें',
    pleaseSelectTimeSlot: 'जारी रखने के लिए कृपया एक समय स्लॉट चुनें।',
    slotUnavailable: 'स्लॉट उपलब्ध नहीं',
    slotNoLongerAvailable: 'यह समय स्लॉट अब उपलब्ध नहीं है। कृपया कोई अन्य स्लॉट चुनें।',
    rescheduleNote: 'यह आपके मौजूदा अपॉइंटमेंट को नई तिथि और समय पर पुनर्निर्धारित करेगा।',
    appointmentRescheduled: 'अपॉइंटमेंट पुनर्निर्धारित',
    rescheduleSuccess: 'आपका अपॉइंटमेंट {date} को {time} बजे सफलतापूर्वक पुनर्निर्धारित कर दिया गया है।',
    rescheduleFailed: 'पुनर्निर्धारण विफल',

    // Reason Modal
    reasonForReschedule: 'पुनर्निर्धारण का कारण',
    provideReason: 'कृपया अपना अपॉइंटमेंट पुनर्निर्धारित करने का कारण दें (वैकल्पिक):',
    enterReason: 'पुनर्निर्धारण का कारण दर्ज करें...',

    // Calendar
    selectDate: 'तारीख चुनें',
    monthNames: ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    weekDays: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],

  },
  Tamil: {
    // Header & Titles
    selectTimeSlot: 'நேர இடத்தைத் தேர்ந்தெடுக்கவும்',
    rescheduleAppointment: 'பதிவை மீண்டும் திட்டமிடவும்',
    availableDates: 'கிடைக்கும் தேதிகள்',
    selectTime: 'நேரத்தைத் தேர்ந்தெடுக்கவும்',
    selectedAppointment: 'தேர்ந்தெடுக்கப்பட்ட பதிவு',
    rescheduledAppointment: 'மீண்டும் திட்டமிடப்பட்ட பதிவு',

    // Doctor Information
    doctor: 'மருத்துவர்',
    specialization: 'நிபுணத்துவம்',
    hospitalId: 'மருத்துவமனை ID',
    doctorId: 'மருத்துவர் ID',
    reschedulingAppointment: 'பதிவு மீண்டும் திட்டமிடப்படுகிறது',

    // Date & Time
    selectedDate: 'தேர்ந்தெடுக்கப்பட்ட தேதி',
    date: 'தேதி',
    time: 'நேரம்',
    today: 'இன்று',
    tomorrow: 'நாளை',

    // Status & Availability
    available: 'கிடைக்கும்',
    full: 'நிரம்பியது',
    loading: 'ஏற்றப்படுகிறது...',
    loadingDates: 'தேதிகள் ஏற்றப்படுகின்றன...',
    loadingSlots: 'நேர இடங்கள் ஏற்றப்படுகின்றன...',
    noAvailableDates: 'கிடைக்கும் தேதிகள் இல்லை',
    noTimeSlots: 'நேர இடங்கள் கிடைக்கவில்லை',
    pleaseSelectDate: 'தயவுசெய்து முதலில் ஒரு தேதியைத் தேர்ந்தெடுக்கவும்',
    checkBackLater: 'தயவுசெய்து பின்னர் சரிபார்க்கவும் அல்லது வேறு தேதியை முயற்சிக்கவும்.',

    // Buttons & Actions
    continueToDetails: 'விவரங்களுக்குத் தொடரவும்',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    confirmReschedule: 'மீண்டும் திட்டமிடுவதை உறுதிப்படுத்தவும்',
    cancel: 'ரத்து செய்யவும்',

    // Fees & Payment
    opdFee: 'OPD கட்டணம்',

    // Alerts & Messages
    selectTime: 'நேரத்தைத் தேர்ந்தெடுக்கவும்',
    pleaseSelectTimeSlot: 'தொடர தயவுசெய்து ஒரு நேர இடத்தைத் தேர்ந்தெடுக்கவும்.',
    slotUnavailable: 'இடம் கிடைக்கவில்லை',
    slotNoLongerAvailable: 'இந்த நேர இடம் இனி கிடைக்கவில்லை. தயவுசெய்து வேறு இடத்தைத் தேர்ந்தெடுக்கவும்.',
    rescheduleNote: 'இது உங்கள் இருக்கும் பதிவை புதிய தேதி மற்றும் நேரத்திற்கு மீண்டும் திட்டமிடும்.',
    appointmentRescheduled: 'பதிவு மீண்டும் திட்டமிடப்பட்டது',
    rescheduleSuccess: 'உங்கள் பதிவு {date} அன்று {time} மணிக்கு வெற்றிகரமாக மீண்டும் திட்டமிடப்பட்டது.',
    rescheduleFailed: 'மீண்டும் திட்டமிடுதல் தோல்வியடைந்தது',

    // Reason Modal
    reasonForReschedule: 'மீண்டும் திட்டமிடுவதற்கான காரணம்',
    provideReason: 'தயவுசெய்து உங்கள் பதிவை மீண்டும் திட்டமிடுவதற்கான காரணத்தை提供வும் (விருப்பமானது):',
    enterReason: 'மீண்டும் திட்டமிடுவதற்கான காரணத்தை உள்ளிடவும்...',

    // Calendar
    selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
    monthNames: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
    weekDays: ['ஞாயி', 'திங்', 'செவ்', 'புதன்', 'வியா', 'வெள்', 'சனி'],

  },
  Kannada: {
    // Header & Titles
    selectTimeSlot: 'ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ',
    rescheduleAppointment: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮರುನಿಗದಿ ಮಾಡಿ',
    availableDates: 'ಲಭ್ಯವಿರುವ ದಿನಾಂಕಗಳು',
    selectTime: 'ಸಮಯ ಆಯ್ಕೆಮಾಡಿ',
    selectedAppointment: 'ಆಯ್ಕೆ ಮಾಡಿದ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್',
    rescheduledAppointment: 'ಮರುನಿಗದಿ ಮಾಡಿದ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್',

    // Doctor Information
    doctor: 'ಡಾಕ್ಟರ್',
    specialization: 'ವಿಶೇಷತೆ',
    hospitalId: 'ಆಸ್ಪತ್ರೆ ID',
    doctorId: 'ಡಾಕ್ಟರ್ ID',
    reschedulingAppointment: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮರುನಿಗದಿ ಮಾಡಲಾಗುತ್ತಿದೆ',

    // Date & Time
    selectedDate: 'ಆಯ್ಕೆ ಮಾಡಿದ ದಿನಾಂಕ',
    date: 'ದಿನಾಂಕ',
    time: 'ಸಮಯ',
    today: 'ಇಂದು',
    tomorrow: 'ನಾಳೆ',

    // Status & Availability
    available: 'ಲಭ್ಯವಿದೆ',
    full: 'ಪೂರ್ಣ',
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    loadingDates: 'ದಿನಾಂಕಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...',
    loadingSlots: 'ಸಮಯ ಸ್ಲಾಟ್‌ಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...',
    noAvailableDates: 'ಲಭ್ಯವಿರುವ ದಿನಾಂಕಗಳು ಇಲ್ಲ',
    noTimeSlots: 'ಸಮಯ ಸ್ಲಾಟ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ',
    pleaseSelectDate: 'ದಯವಿಟ್ಟು ಮೊದಲು ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    checkBackLater: 'ದಯವಿಟ್ಟು ನಂತರ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಬೇರೆ ದಿನಾಂಕವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',

    // Buttons & Actions
    continueToDetails: 'ವಿವರಗಳಿಗೆ ಮುಂದುವರಿಸಿ',
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    confirmReschedule: 'ಮರುನಿಗದಿಯನ್ನು ಖಚಿತಪಡಿಸಿ',
    cancel: 'ರದ್ದು ಮಾಡಿ',

    // Fees & Payment
    opdFee: 'OPD ಶುಲ್ಕ',

    // Alerts & Messages
    selectTime: 'ಸಮಯ ಆಯ್ಕೆಮಾಡಿ',
    pleaseSelectTimeSlot: 'ಮುಂದುವರೆಯಲು ದಯವಿಟ್ಟು ಸಮಯ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ.',
    slotUnavailable: 'ಸ್ಲಾಟ್ ಲಭ್ಯವಿಲ್ಲ',
    slotNoLongerAvailable: 'ಈ ಸಮಯ ಸ್ಲಾಟ್ ಇನ್ನು ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಬೇರೆ ಸ್ಲಾಟ್ ಆಯ್ಕೆಮಾಡಿ.',
    rescheduleNote: 'ಇದು ನಿಮ್ಮ ಅಸ್ತಿತ್ವದಲ್ಲಿರುವ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಹೊಸ ದಿನಾಂಕ ಮತ್ತು ಸಮಯಕ್ಕೆ ಮರುನಿಗದಿ ಮಾಡುತ್ತದೆ.',
    appointmentRescheduled: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಮರುನಿಗದಿ ಮಾಡಲಾಗಿದೆ',
    rescheduleSuccess: 'ನಿಮ್ಮ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು {date} ರಂದು {time} ಗೆ ಯಶಸ್ವಿಯಾಗಿ ಮರುನಿಗದಿ ಮಾಡಲಾಗಿದೆ.',
    rescheduleFailed: 'ಮರುನಿಗದಿ ವಿಫಲವಾಗಿದೆ',

    // Reason Modal
    reasonForReschedule: 'ಮರುನಿಗದಿಗೆ ಕಾರಣ',
    provideReason: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ಮರುನಿಗದಿ ಮಾಡಲು ಕಾರಣವನ್ನು提供ವಿ (ಐಚ್ಛಿಕ):',
    enterReason: 'ಮರುನಿಗದಿಗೆ ಕಾರಣವನ್ನು ನಮೂದಿಸಿ...',

    // Calendar
    selectDate: 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    monthNames: ['ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'],
    weekDays: ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'],
  }
};

export default function SelectSlot() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const params = route.params as RootStackParamList['SelectSlot'];
  const {
    doctorId,
    hospitalId,
    doctorName = 'Dr. Vinod Krishna',
    specializationName = 'General Physician',
    selectedDate: initialSelectedDate,
    slotData,
    fromReschedule,
    previousAppointmentData
  } = params;

  const [selectedDate, setSelectedDate] = useState<string>(initialSelectedDate || '');
  const [selectedTime, setSelectedTime] = useState('');
  const [loading, setLoading] = useState(true);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [availableDates, setAvailableDates] = useState<AvailableDate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dateSlotsMap, setDateSlotsMap] = useState<Map<string, TimeSlot[]>>(new Map());
  const [isProcessingReschedule, setIsProcessingReschedule] = useState(false);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);
  const [datesStartDate, setDatesStartDate] = useState<Date>(new Date());
  const [consultationFee, setConsultationFee] = useState<number | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const summaryRef = useRef<View>(null);

  const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  // Enhanced ID resolution with multiple fallbacks
  const resolveEffectiveIds = () => {
    const resolvedDoctorId =
      doctorId ||
      previousAppointmentData?.doctorId ||
      params?.previousAppointmentData?.doctorId;

    const resolvedHospitalId =
      hospitalId ||
      previousAppointmentData?.hospitalId ||
      params?.previousAppointmentData?.hospitalId;

    return { resolvedDoctorId, resolvedHospitalId };
  };

  const { resolvedDoctorId: effectiveDoctorId, resolvedHospitalId: effectiveHospitalId } = resolveEffectiveIds();

  const effectiveDoctorName = doctorName || previousAppointmentData?.doctorName || 'Doctor';
  const effectiveSpecializationName = specializationName || previousAppointmentData?.specialization || 'General Physician';

  // Format time from "HH:MM:SS" to "HH:MM AM/PM"
  const formatTime = (timeString: string): string => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const formattedHour = hour % 12 || 12;
    return `${formattedHour}:${minutes} ${ampm}`;
  };

  // Format date for API (YYYY-MM-DD)
  const formatApiDate = (dateString: string): string => {
    // Create date in local timezone to avoid timezone conversion issues
    const date = new Date(dateString + 'T00:00:00'); // Add time to ensure local date
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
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

  // Replace the current isPastDate function with this improved version:
  const isPastDate = (dateString: string): boolean => {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const inputDate = new Date(dateString + 'T00:00:00');
    const inputDateStart = new Date(inputDate.getFullYear(), inputDate.getMonth(), inputDate.getDate());

    // Return true if the date is before today
    return inputDateStart < todayStart;
  };

  // Check if a time slot has passed for today
  const isPastTimeSlot = (slot: TimeSlot): boolean => {
    const today = new Date();
    const slotDate = new Date(slot.date);
    const isToday = slotDate.toDateString() === today.toDateString();

    if (!isToday) {
      return false;
    }

    // Parse the slot END time (not start time)
    const [endHours, endMinutes] = slot.toTime.split(':');
    const slotEndTime = new Date();
    slotEndTime.setHours(parseInt(endHours), parseInt(endMinutes), 0, 0);

    // Check if slot END time has passed (current time > slot end time)
    // This allows booking until the very end of the time slot
    return today > slotEndTime;
  };

  // Check if slot is available
  const isSlotAvailable = (slot: TimeSlot): boolean => {
    return slot.persons < slot.availableSlots && !isPastTimeSlot(slot);
  };

  // Get remaining slots count
  const getRemainingSlots = (slot: TimeSlot): number => {
    return Math.max(0, slot.availableSlots - slot.persons);
  };
  

  // Update the fetchTimeSlotsForDate function with better logging
  const fetchTimeSlotsForDate = async (date: string) => {

    if (!effectiveHospitalId || !effectiveDoctorId) {
      setError('Hospital ID or Doctor ID not available. Please try again.');
      return;
    }

    try {
      setSlotsLoading(true);
      setSelectedTime(''); // Reset selected time when date changes
      setError(null);

      const apiDate = formatApiDate(date);

  

      // Use the same API endpoint as DoctorProfile
      const response = await apiRequest(
        `/doctor/${effectiveHospitalId}/${effectiveDoctorId}/${apiDate}/getDoctorAppointmentsSlotsByDate`,
        'GET'
      );



      if (response && response.message === 'success' && response.data) {

        // Update the date slots map
        const newDateSlotsMap = new Map(dateSlotsMap);
        newDateSlotsMap.set(date, response.data);
        setDateSlotsMap(newDateSlotsMap);

        // Update available dates with slot information
        updateAvailableDatesWithSlots(newDateSlotsMap);

        setTimeSlots(response.data);
      } else {
        throw new Error(response?.message || 'Failed to fetch time slots');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to load time slots. Please try again.');

      // Use fallback data for the selected date
      const fallbackSlots = generateFallbackTimeSlotsForDate(date);
      const newDateSlotsMap = new Map(dateSlotsMap);
      newDateSlotsMap.set(date, fallbackSlots);
      setDateSlotsMap(newDateSlotsMap);
      updateAvailableDatesWithSlots(newDateSlotsMap);
      setTimeSlots(fallbackSlots);
    } finally {
      setSlotsLoading(false);
    }
  };

  // Update available dates with slot availability information
  const updateAvailableDatesWithSlots = (slotsMap: Map<string, TimeSlot[]>) => {
    setAvailableDates(prevDates =>
      prevDates.map(dateItem => {
        const slotsForDate = slotsMap.get(dateItem.date) || [];
        const availableSlotsCount = slotsForDate.filter(slot => isSlotAvailable(slot)).length;

        return {
          ...dateItem,
          hasAvailableSlots: availableSlotsCount > 0,
          totalSlots: slotsForDate.length,
          availableSlotsCount: availableSlotsCount
        };
      })
    );
  };
  const generateAvailableDates = (startDate?: Date): AvailableDate[] => {
    const dates: AvailableDate[] = [];
    const start = startDate ? new Date(startDate) : new Date();

    // Set to beginning of day in local timezone to avoid timezone issues
    const startDateStart = new Date(start.getFullYear(), start.getMonth(), start.getDate());

    for (let i = 0; i < 7; i++) {
      const date = new Date(startDateStart);
      date.setDate(startDateStart.getDate() + i);

      // Get date string in YYYY-MM-DD format without timezone issues
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      const dateString = `${year}-${month}-${day}`;

      let label = '';
      let dayName = '';

      // Set labels based on comparison with today
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());

      const diffTime = dateStart.getTime() - todayStart.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        label = language.today;
        dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      } else if (diffDays === 1) {
        label = language.tomorrow;
        dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
      } else {
        label = date.toLocaleDateString('en-US', { weekday: 'short' });
        dayName = ''; // Empty for other days to avoid duplication
      }

      const isPast = isPastDate(dateString);

      dates.push({
        date: dateString,
        label: label,
        day: dayName,
        fullDate: date.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        }),
        hasAvailableSlots: !isPast,
        totalSlots: 0,
        availableSlotsCount: 0
      });
    }

    return dates;
  };
  // Generate fallback time slots for a specific date (with available slots)
  const generateFallbackTimeSlotsForDate = (date: string): TimeSlot[] => {
    const baseTimes = [
      '09:00:00', '10:00:00', '11:00:00', '14:00:00', '15:00:00', '16:00:00'
    ];

    return baseTimes.map((time, index) => {
      const fromTime = time;
      const toTime = `${parseInt(time.split(':')[0]) + 1}:00:00`;

      // Create some available slots for fallback
      const availableSlots = 6;
      const persons = Math.floor(Math.random() * 3); // 0-2 persons booked

      return {
        id: index + 1000, // Use high IDs to distinguish from real data
        scheduleID: 1,
        date: date + 'T00:00:00.000Z', // Match API format
        fromTime: fromTime,
        toTime: toTime,
        availableSlots: availableSlots,
        persons: persons,
        bookedIds: [],
        addedOn: new Date().toISOString(),
        updatedOn: new Date().toISOString(),
        dayToggles: null,
        shiftFromTime: '09:00:00',
        shiftToTime: '17:00:00'
      };
    });
  };

  const getInitials = (name: string): string => {
    const cleanName = name.replace(/^Dr\.\s*/i, '').trim();
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length === 0) {
      return 'DR';
    } else if (words.length === 1) {
      return words[0].substring(0, 2).toUpperCase();
    } else {
      const firstInitial = words[0].charAt(0);
      const lastInitial = words[words.length - 1].charAt(0);
      return (firstInitial + lastInitial).toUpperCase();
    }
  };

  // Get all time slots for selected date (both available and full)
  const getAllTimeSlotsForSelectedDate = () => {
    if (!selectedDate) return [];

    const slotsForDate = dateSlotsMap.get(selectedDate) || [];

    return slotsForDate;
  };
  const handleDateSelect = async (date: string) => {

    // Validate the selected date
    const selectedDateObj = new Date(date + 'T00:00:00');

    setSelectedDate(date);
    setDatesStartDate(selectedDateObj); // Update the start date for generating available dates

    // Regenerate available dates starting from selected date
    const newAvailableDates = generateAvailableDates(selectedDateObj);
    setAvailableDates(newAvailableDates);

    // Always fetch fresh slots for the selected date
    await fetchTimeSlotsForDate(date);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);

    // Scroll to summary after a short delay to ensure the state is updated
    setTimeout(() => {
      scrollToSummary();
    }, 100);
  };

  const scrollToSummary = () => {
    if (summaryRef.current && scrollViewRef.current) {
      summaryRef.current.measureLayout(
        scrollViewRef.current as any,
        (x, y, width, height) => {
          scrollViewRef.current?.scrollTo({ y: y - 100, animated: true });
        },
        () => console.log('Failed to measure layout')
      );
    }
  };

  // Handle reschedule API call
  const handleRescheduleAppointment = async () => {
    if (!selectedTime) {
      Alert.alert(language.selectTime, language.pleaseSelectTimeSlot);
      return;
    }

    const selectedDateData = availableDates.find(date => date.date === selectedDate);

    // Find the selected slot data
    const selectedSlot = timeSlots.find(slot => {
      const slotTimeString = `${formatTime(slot.fromTime)} - ${formatTime(slot.toTime)}`;
      return slotTimeString === selectedTime;
    });

    if (!selectedSlot) {
      Alert.alert('Error', language.slotUnavailable);
      return;
    }

    // Check if slot is still available
    if (!isSlotAvailable(selectedSlot)) {
      Alert.alert(language.slotUnavailable, language.slotNoLongerAvailable);
      return;
    }

    // Show reason modal for reschedule
    setShowReasonModal(true);
  };

  // Call reschedule API
  const callRescheduleAPI = async () => {
    setIsProcessingReschedule(true);
    setShowReasonModal(false);

    try {
      const appointmentID = previousAppointmentData?.appointmentId;
      const patientID = previousAppointmentData?.patientId || 3142; // Fallback patient ID

      if (!appointmentID) {
        throw new Error('Appointment ID not found for rescheduling');
      }

      // Find the selected slot data
      const selectedSlot = timeSlots.find(slot => {
        const slotTimeString = `${formatTime(slot.fromTime)} - ${formatTime(slot.toTime)}`;
        return slotTimeString === selectedTime;
      });

      if (!selectedSlot) {
        throw new Error('Selected slot data not found');
      }

      const requestData = {
        appointmentID: appointmentID,
        rescheduledDate: formatApiDate(selectedDate),
        rescheduledTime: selectedSlot.fromTime, // Use the fromTime directly in HH:MM:SS format
        reason: rescheduleReason || "Patient requested reschedule",
        patientID: patientID,
        departmentID: params.departmentID
      };


      const response = await AuthPost(
        `appointment/${effectiveHospitalId}/rescheduleAppointment`,
        requestData
      );

      if (response && (response.status === 200 || response.message === 'Appointment rescheduled successfully')) {
        Alert.alert(
          language.appointmentRescheduled,
          language.rescheduleSuccess.replace('{date}', selectedDate).replace('{time}', selectedTime),
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('MyAppointments')
            }
          ]
        );
      } else {
        throw new Error(response?.message || 'Failed to reschedule appointment');
      }
    } catch (error: any) {
      Alert.alert(
        language.rescheduleFailed,
        error.message || 'Failed to reschedule appointment. Please try again.'
      );
    } finally {
      setIsProcessingReschedule(false);
      setRescheduleReason('');
    }
  };

  // Handle normal booking flow
  const handleNormalBooking = (selectedSlot: TimeSlot, selectedDateData: AvailableDate | undefined) => {


    // Navigate to ConfirmBooking with all necessary data including slot data
    navigation.navigate('ConfirmBooking', {
      doctorId: effectiveDoctorId!,
      hospitalId: effectiveHospitalId!,
      doctorName: effectiveDoctorName,
      specializationName: effectiveSpecializationName,
      selectedDate: selectedDate,
      selectedTime: selectedTime,
      appointmentDate: selectedDateData?.fullDate || selectedDate,
      appointmentFee: consultationFee ,
      slotData: selectedSlot,
      fromTime: selectedSlot.fromTime,
      toTime: selectedSlot.toTime,
      appointmentSlotId: selectedSlot.id,
      fromReschedule: fromReschedule,
      previousAppointmentData: previousAppointmentData,
        departmentID: params.departmentID || previousAppointmentData?.departmentID, // Add this fallback
    });
  };

  const handleContinue = () => {
    if (fromReschedule) {
      handleRescheduleAppointment();
    } else {
      handleNormalBookingFlow();
    }
  };

  const handleNormalBookingFlow = () => {
    if (!selectedTime) {
      Alert.alert(language.selectTime, language.pleaseSelectTimeSlot);
      return;
    }

    const selectedDateData = availableDates.find(date => date.date === selectedDate);

    // Find the selected slot data
    const selectedSlot = timeSlots.find(slot => {
      const slotTimeString = `${formatTime(slot.fromTime)} - ${formatTime(slot.toTime)}`;
      return slotTimeString === selectedTime;
    });

    if (!selectedSlot) {
      Alert.alert('Error', language.slotUnavailable);
      return;
    }

    // Check if slot is still available
    if (!isSlotAvailable(selectedSlot)) {
      Alert.alert(language.slotUnavailable, language.slotNoLongerAvailable);
      return;
    }

    // Navigate to ConfirmBooking with all necessary data including slot data
    navigation.navigate('ConfirmBooking', {
      doctorId: effectiveDoctorId!,
      hospitalId: effectiveHospitalId!,
      doctorName: effectiveDoctorName,
      specializationName: effectiveSpecializationName,
      selectedDate: selectedDate,
      selectedTime: selectedTime,
      appointmentDate: selectedDateData?.fullDate || selectedDate,
      appointmentFee: consultationFee,
      slotData: selectedSlot,
      fromTime: selectedSlot.fromTime,
      toTime: selectedSlot.toTime,
      appointmentSlotId: selectedSlot.id,
      fromReschedule: fromReschedule,
      previousAppointmentData: previousAppointmentData,
      departmentID: params.departmentID,
    });
  };

  const doctorData = {
    name: effectiveDoctorName,
    specialization: effectiveSpecializationName,
  };

  const getSelectedDateInfo = () => {
    const dateInfo = availableDates.find(date => date.date === selectedDate);
    return {
      displayDate: selectedDate || language.selectDate,
      fullDate: dateInfo?.fullDate || selectedDate || language.selectDate
    };
  };

  const selectedDateInfo = getSelectedDateInfo();
  const allTimeSlots = getAllTimeSlotsForSelectedDate();
  const availableTimeSlots = allTimeSlots.filter(slot => isSlotAvailable(slot));

  const currentDateInfo = availableDates.find(date => date.date === selectedDate);

  useEffect(() => {
    const initializeData = async () => {
      try {
        setLoading(true);

        // Generate available dates starting from initial selected date or today
        const startDate = initialSelectedDate ? new Date(initialSelectedDate + 'T00:00:00') : new Date();
        const dates = generateAvailableDates(startDate);
        setAvailableDates(dates);
        setDatesStartDate(startDate);

        // Set initial selected date if not provided
        if (!selectedDate && dates.length > 0) {
          const firstDate = dates[0].date;
          setSelectedDate(firstDate);
          // Fetch slots for the first date
          await fetchTimeSlotsForDate(firstDate);
        } else if (selectedDate) {
          // Fetch slots for the provided date
          await fetchTimeSlotsForDate(selectedDate);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to initialize data');
      } finally {
        setLoading(false);
      }
    };

    initializeData();
  }, []);
useEffect(() => {
  const fetchConsultationFee = async () => {
    try {

      const res = await apiRequest(
        `/user/consultationFee/active/${doctorId}/${hospitalId}`,
      );
      if (res?.message === 'success' && res?.data?.fee != null) {
        setConsultationFee(res?.data?.fee);
      } else {
        setConsultationFee(0);       
      }
    } catch (e) {
      setConsultationFee(0); 
    }
  };

  fetchConsultationFee();
}, [doctorId, hospitalId]);

const renderCalendar = () => {
  const today = new Date();
  
  // Use the state variables for current month and year
  // const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // Remove this local state
  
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

  // Navigation functions - UPDATE THESE
  const goToPreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const handleCalendarDateSelect = (date: Date) => {
    // Format date as YYYY-MM-DD without timezone issues
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    handleDateSelect(dateString);
    setShowCalendar(false);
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
              // Format the day for comparison (YYYY-MM-DD)
              const year = day.getFullYear();
              const month = String(day.getMonth() + 1).padStart(2, '0');
              const dayNumber = String(day.getDate()).padStart(2, '0');
              const dayFormatted = `${year}-${month}-${dayNumber}`;
              
              const isSelected = dayFormatted === selectedDate;
              const isToday = day.toDateString() === today.toDateString();
              const isPast = isPastDate(dayFormatted);

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayButton,
                    isSelected && styles.selectedDayButton,
                    isToday && styles.todayButton,
                    isPast && styles.pastDayButton,
                  ]}
                  onPress={() => !isPast && handleCalendarDateSelect(day)}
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
                  
                  {/* Show "Past" indicator for past dates */}
                  {isPast && (
                    <View style={styles.pastDayIndicator} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Selected Date Display - Add this section */}
          <View style={styles.selectedDateContainer}>
            <Text style={styles.selectedDateLabel}>{language.selectedDate}:</Text>
            <Text style={styles.selectedDateText}>
              {selectedDateInfo.fullDate}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};
  // Reason Modal
  const renderReasonModal = () => (
    <Modal
      visible={showReasonModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowReasonModal(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{language.reasonForReschedule}</Text>
            <TouchableOpacity
              onPress={() => setShowReasonModal(false)}
              style={styles.closeButton}
            >
              <X size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalDescription}>
            {language.provideReason}
          </Text>

          <TextInput
            style={styles.reasonInput}
            placeholder={language.enterReason}
            placeholderTextColor={"#9ca3af"}
            value={rescheduleReason}
            onChangeText={setRescheduleReason}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.cancelModalButton}
              onPress={() => setShowReasonModal(false)}
            >
              <Text style={styles.cancelModalButtonText}>{language.cancel}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmModalButton,
                isProcessingReschedule && styles.confirmModalButtonDisabled
              ]}
              onPress={callRescheduleAPI}
              disabled={isProcessingReschedule}
            >
              {isProcessingReschedule ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.confirmModalButtonText}>
                  {language.confirmReschedule}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>


      <ScrollView
        ref={scrollViewRef}
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >


        {/* Doctor Profile Header */}
        <View style={styles.doctorHeader}>
          {/* Glossy Gradient Avatar */}
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#19b699', '#128b76', '#0d6e5a']}
              style={styles.avatarGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.avatarText}>
                {getInitials(doctorData.name)}
              </Text>
            </LinearGradient>
          </View>
          <View style={styles.doctorInfo}>
            <Text style={styles.doctorName}>{doctorData.name}</Text>
            <Text style={styles.doctorSpecialization}>{doctorData.specialization}</Text>
            {/* <Text style={styles.hospitalInfo}>{language.hospitalId}: {effectiveHospitalId}</Text> */}
            {/* <Text style={styles.doctorIdInfo}>{language.doctorId}: {effectiveDoctorId}</Text> */}
            {fromReschedule && (
              <Text style={styles.rescheduleBadge}>{language.reschedulingAppointment}</Text>
            )}
          </View>
        </View>

        {/* Available Dates Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Calendar size={20} color="#3b82f6" />
            <Text style={styles.sectionTitle}>{language.availableDates}</Text>
            <View style={styles.dateHeaderRight}>
              <TouchableOpacity
                style={styles.calendarButton}
                onPress={() => setShowCalendar(true)}
              >
                <Calendar size={16} color="#3b82f6" />
                <Text style={styles.calendarButtonText}>{language.selectDate}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#3b82f6" />
              <Text style={styles.loadingText}>{language.loadingDates}</Text>
            </View>
          ) : availableDates.length === 0 ? (
            <View style={styles.noSlotsContainer}>
              <Text style={styles.noSlotsText}>{language.noAvailableDates}</Text>
            </View>
          ) : (
            // In the Available Dates Section, update the TouchableOpacity:
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.datesScrollView}
              contentContainerStyle={styles.datesContentContainer}
            >
              {availableDates.map((dateItem) => {
                const isPast = isPastDate(dateItem.date);

                return (
                  <TouchableOpacity
                    key={dateItem.date}
                    style={[
                      styles.dateCard,
                      selectedDate === dateItem.date && styles.selectedDateCard,
                      !dateItem.hasAvailableSlots && dateItem.totalSlots > 0 && styles.fullDateCard,
                      isPast && styles.pastDateCard // Add this
                    ]}
                    onPress={() => !isPast && handleDateSelect(dateItem.date)}
                    disabled={isPast} // Add this
                  >
                    {selectedDate === dateItem.date ? (
                      <LinearGradient
                        colors={['#19b699', '#128b76', '#0d6e5a']}
                        style={styles.dateCardGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.selectedDateNumber}>
                          {new Date(dateItem.date).getDate()}
                        </Text>
                        <Text style={styles.selectedDateLabel}>
                          {dateItem.label}
                        </Text>
                        <Text style={styles.selectedDateDay}>
                          {dateItem.day}
                        </Text>

                        {/* Show availability status */}
                        {dateItem.totalSlots > 0 && (
                          <View style={styles.availabilityBadge}>
                            {dateItem.hasAvailableSlots ? (
                              <Text style={styles.selectedAvailableBadgeText}>
                                {dateItem.availableSlotsCount} {language.available}
                              </Text>
                            ) : (
                              <Text style={styles.selectedFullBadgeText}>{language.full}</Text>
                            )}
                          </View>
                        )}

                        {/* Loading indicator for dates being fetched */}
                        {selectedDate === dateItem.date && slotsLoading && (
                          <View style={styles.dateLoadingIndicator}>
                            <ActivityIndicator size="small" color="#ffffff" />
                          </View>
                        )}
                      </LinearGradient>
                    ) : (
                      <>
                        <Text style={[
                          styles.dateNumber,
                          !dateItem.hasAvailableSlots && dateItem.totalSlots > 0 && styles.fullDateNumber,
                          isPast && styles.pastDateText // Add this
                        ]}>
                          {new Date(dateItem.date).getDate()}
                        </Text>
                        <Text style={[
                          styles.dateLabel,
                          !dateItem.hasAvailableSlots && dateItem.totalSlots > 0 && styles.fullDateLabel,
                          isPast && styles.pastDateText // Add this
                        ]}>
                          {dateItem.label}
                        </Text>
                        <Text style={[
                          styles.dateDay,
                          !dateItem.hasAvailableSlots && dateItem.totalSlots > 0 && styles.fullDateDay,
                          isPast && styles.pastDateText // Add this
                        ]}>
                          {dateItem.day}
                        </Text>

                        {/* Show availability status */}
                        {dateItem.totalSlots > 0 && (
                          <View style={styles.availabilityBadge}>
                            {dateItem.hasAvailableSlots ? (
                              <Text style={styles.availableBadgeText}>
                                {dateItem.availableSlotsCount} {language.available}
                              </Text>
                            ) : (
                              <Text style={styles.fullBadgeText}>{language.full}</Text>
                            )}
                          </View>
                        )}

                        {/* Show "Past" badge for past dates */}
                        {isPast && (
                          <View style={styles.pastDateBadge}>
                            <Text style={styles.pastDateBadgeText}>Past</Text>
                          </View>
                        )}
                      </>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Select Time Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Clock size={20} color="#10b981" />
            <Text style={styles.sectionTitle}>
              {language.selectTime}
              {slotsLoading && (
                <Text style={styles.loadingIndicator}> • {language.loading}</Text>
              )}
            </Text>
            {currentDateInfo && allTimeSlots.length > 0 && (
              <Text style={styles.slotsSummary}>
                {availableTimeSlots.length} of {allTimeSlots.length} {language.available}
              </Text>
            )}
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3b82f6" />
              <Text style={styles.loadingText}>{language.loadingSlots}</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => selectedDate && fetchTimeSlotsForDate(selectedDate)}
              >
                <Text style={styles.retryButtonText}>{language.retry}</Text>
              </TouchableOpacity>
            </View>
          ) : !selectedDate ? (
            <View style={styles.noSlotsContainer}>
              <Text style={styles.noSlotsText}>{language.pleaseSelectDate}</Text>
            </View>
          ) : slotsLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#3b82f6" />
              <Text style={styles.loadingText}>{language.loadingSlots}</Text>
            </View>
          ) : allTimeSlots.length === 0 ? (
            <View style={styles.noSlotsContainer}>
              <Text style={styles.noSlotsText}>{language.noTimeSlots} {selectedDate}</Text>
              <Text style={styles.noSlotsSubText}>
                {language.checkBackLater}
              </Text>
            </View>
          ) : (
            <View style={styles.timeSlotsGrid}>
              {allTimeSlots.map((slot) => {
                const timeDisplay = `${formatTime(slot.fromTime)} - ${formatTime(slot.toTime)}`;
                const isAvailable = isSlotAvailable(slot);
                const isPast = isPastTimeSlot(slot);
                const remainingSlots = getRemainingSlots(slot);
                const isSelected = selectedTime === timeDisplay;

                return (
                  <TouchableOpacity
                    key={slot.id}
                    style={[
                      styles.timeSlot,
                      isSelected && styles.selectedTimeSlot,
                      !isAvailable && styles.fullTimeSlot,
                      isPast && styles.pastTimeSlot,
                    ]}
                    onPress={() => isAvailable && handleTimeSelect(timeDisplay)}
                    disabled={!isAvailable}
                  >
                    {isSelected && isAvailable ? (
                      <LinearGradient
                        colors={['#19b699', '#128b76', '#0d6e5a']}
                        style={styles.timeSlotGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                      >
                        <Text style={styles.selectedTimeSlotText}>
                          {formatTime(slot.fromTime)}
                        </Text>
                        <Text style={styles.selectedTimeSlotText}>
                          to {formatTime(slot.toTime)}
                        </Text>

                        <Text style={styles.selectedSlotsAvailableText}>
                          {remainingSlots} slot{remainingSlots !== 1 ? 's' : ''} {language.available}
                        </Text>
                      </LinearGradient>
                    ) : (
                      <>
                        <Text style={[
                          styles.timeSlotText,
                          !isAvailable && styles.fullTimeSlotText,
                          isPast && styles.pastTimeSlotText,
                        ]}>
                          {formatTime(slot.fromTime)}
                        </Text>
                        <Text style={[
                          styles.timeSlotRange,
                          !isAvailable && styles.fullTimeSlotText,
                          isPast && styles.pastTimeSlotText,
                        ]}>
                          to {formatTime(slot.toTime)}
                        </Text>

                        {isAvailable ? (
                          <Text style={styles.slotsAvailableText}>
                            {remainingSlots} slot{remainingSlots !== 1 ? 's' : ''} {language.available}
                          </Text>
                        ) : isPast ? (
                          <Text style={styles.slotsPastText}>Time Passed</Text>
                        ) : (
                          <Text style={styles.slotsFullText}>{language.full}</Text>
                        )}
                      </>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Selected Appointment Summary - Only show when time is selected */}
        {selectedTime && (
          <View ref={summaryRef} style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>
              {fromReschedule ? language.rescheduledAppointment : language.selectedAppointment}
            </Text>

            <View style={styles.summaryContent}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.doctor}:</Text>
                <Text style={styles.summaryValue}>{doctorData.name}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.specialization}:</Text>
                <Text style={styles.summaryValue}>{doctorData.specialization}</Text>
              </View>

              {/* <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.hospitalId}:</Text>
                <Text style={styles.summaryValue}>{effectiveHospitalId}</Text>
              </View> */}

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.date}:</Text>
                <Text style={styles.summaryValue}>{selectedDateInfo.fullDate}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.time}:</Text>
                <Text style={styles.summaryValue}>{selectedTime}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{language.opdFee}:</Text>
                <Text style={styles.summaryValue}>
                  ₹{consultationFee || 0} 
                </Text>
              </View>


              {fromReschedule && (
                <View style={styles.rescheduleNote}>
                  <Text style={styles.rescheduleNoteText}>
                    {language.rescheduleNote}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!selectedTime || slotsLoading || isProcessingReschedule) && styles.continueButtonDisabled
          ]}
          onPress={handleContinue}
          disabled={!selectedTime || slotsLoading || isProcessingReschedule}
        >
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']}
            style={styles.continueButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            {isProcessingReschedule ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.continueButtonText}>
                {fromReschedule
                  ? (slotsLoading ? language.loading : language.rescheduleAppointment)
                  : (slotsLoading ? language.loading : language.continueToDetails)
                }
              </Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {/* Calendar Modal */}
      {renderCalendar()}

      {/* Reason Modal */}
      {renderReasonModal()}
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
    paddingHorizontal: 16,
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
  doctorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    gap: 16,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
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
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 4,
  },
  hospitalInfo: {
    fontSize: 14,
    color: '#9ca3af',
  },
  doctorIdInfo: {
    fontSize: 14,
    color: '#9ca3af',
  },
  rescheduleBadge: {
    fontSize: 12,
    color: '#128b76',
    fontWeight: '600',
    marginTop: 4,
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  // Add to your styles:
  pastDateCard: {
    backgroundColor: '#f9fafb',
    borderColor: '#d1d5db',
    opacity: 0.5,
  },
  pastDateText: {
    color: '#9ca3af',
  },
  pastDateBadge: {
    marginTop: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#6b7280',
  },
  pastDateBadgeText: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: '600',
  },
  section: {
    marginBottom: 30,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
    flex: 1,
  },
  slotsSummary: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  loadingIndicator: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: 'normal',
  },
  // Add these to your styles object:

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
  dateHeaderRight: {
    alignItems: 'flex-end',
  },
  calendarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  calendarButtonText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  datesScrollView: {
    marginHorizontal: -16,
  },
  datesContentContainer: {
    paddingHorizontal: 16,
    gap: 12,
  },
  dateCard: {
    width: 100,
    height: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    position: 'relative',
    overflow: 'hidden',
    alignItems: 'center', // Add this
    justifyContent: 'center', // Add this
  },
  dateCardGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  selectedDateCard: {
    borderColor: '#128b76',
  },
  fullDateCard: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    opacity: 0.7,
  },
  dateNumber: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
    textAlign: 'center',
  },
  selectedDateNumber: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  fullDateNumber: {
    color: '#6b7280',
  },
  dateLabel: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  selectedDateLabel: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  fullDateLabel: {
    color: '#9ca3af',
  },
  dateDay: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 2,
    textAlign: 'center',
  },
  selectedDateDay: {
    color: '#d1fae5',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  fullDateDay: {
    color: '#d1d5db',
  },
  availabilityBadge: {
    marginTop: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  availableBadgeText: {
    fontSize: 10,
    color: '#10b981',
    fontWeight: '600',
  },
  selectedAvailableBadgeText: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: '600',
  },
  fullBadgeText: {
    fontSize: 10,
    color: '#ef4444',
    fontWeight: '600',
  },
  selectedFullBadgeText: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: '600',
  },
  dateLoadingIndicator: {
    position: 'absolute',
    top: 4,
    right: 4,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeSlot: {
    height: 100,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
    width: '48%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  timeSlotGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  selectedTimeSlot: {
    borderColor: '#128b76',
  },
  fullTimeSlot: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
    opacity: 0.6,
  },
  pastTimeSlot: {
    backgroundColor: '#f9fafb',
    borderColor: '#d1d5db',
    opacity: 0.4,
  },
  timeSlotText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  timeSlotRange: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 2,
  },
  selectedTimeSlotText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  fullTimeSlotText: {
    color: '#9ca3af',
  },
  pastTimeSlotText: {
    color: '#9ca3af',
  },
  slotsAvailableText: {
    fontSize: 12,
    color: '#10b981',
    marginTop: 6,
    fontWeight: '500',
  },
  selectedSlotsAvailableText: {
    fontSize: 12,
    color: '#ffffff',
    marginTop: 6,
    fontWeight: '500',
  },
  slotsFullText: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 6,
    fontWeight: '500',
  },
  slotsPastText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 6,
    fontWeight: '500',
  },
  summaryCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  summaryContent: {
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  rescheduleNote: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#e0f2fe',
    borderRadius: 4,
  },
  rescheduleNoteText: {
    fontSize: 12,
    color: '#0369a1',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  continueButton: {
    borderRadius: 12,
    marginBottom: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  continueButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonDisabled: {
    opacity: 0.6,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  errorContainer: {
    padding: 20,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  noSlotsContainer: {
    padding: 40,
    alignItems: 'center',
  },
  noSlotsText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '500',
    marginBottom: 8,
    textAlign: 'center',
  },
  noSlotsSubText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 8,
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
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 16,
    lineHeight: 20,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#374151',
    minHeight: 100,
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelModalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  cancelModalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  confirmModalButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#19b699',
    alignItems: 'center',
  },
  confirmModalButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  confirmModalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});