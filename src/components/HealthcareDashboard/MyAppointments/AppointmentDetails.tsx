import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { ChevronLeft, Calendar, Clock, MapPin, Phone, CreditCard, AlertCircle, User, Mail, Hash, FileText } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import LinearGradient from 'react-native-linear-gradient';
import { fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'AppointmentDetails'>;

interface AppointmentData {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  fee: string;
  doctorId: string;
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

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    appointmentDetails: 'Appointment Details',
    appointmentStatus: 'Appointment Status',
    appointmentDetailsTitle: 'Appointment Details',
    doctorDetails: 'Doctor Details',
    patientDetails: 'Patient Details',
    paymentDetails: 'Payment Details',
    importantNotes: 'Important Notes',

    // Status & Labels
    bookingId: 'Booking ID',
    date: 'Date',
    time: 'Time',
    hospital: 'Hospital',
    fullName: 'Full Name',
    age: 'Age',
    gender: 'Gender',
    mobileNumber: 'Mobile Number',
    emailAddress: 'Email Address',
    consultationFee: 'Consultation Fee',
    platformFee: 'Platform Fee',
    totalAmount: 'Total Amount',
    paymentStatus: 'Payment Status',
    paid: 'Paid',

    // Actions & Buttons
    cancelAppointment: 'Cancel Appointment',
    reschedule: 'Reschedule',
    rebookWithSameDoctor: '🔄 Rebook with Same Doctor',

    // Alert Messages
    cancelAppointmentConfirm: 'Cancel Appointment',
    cancelAppointmentMessage: 'Are you sure you want to cancel this appointment?',
    no: 'No',
    yes: 'Yes',

    // Important Notes
    note1: 'Please arrive 15 minutes before your appointment time',
    note2: 'Bring a valid ID and any previous medical reports',
    note3: 'You can reschedule or cancel up to 2 hours before the appointment',
    note4: 'A confirmation SMS has been sent to your registered mobile number',

    // Gender Display
    male: 'Male',
    female: 'Female',
    other: 'Other',
    notSpecified: 'Not specified',
    notAvailable: 'Not available',
  },
  Telugu: {
    // Header & Titles
    appointmentDetails: 'అపాయింట్‌మెంట్ వివరాలు',
    appointmentStatus: 'అపాయింట్‌మెంట్ స్థితి',
    appointmentDetailsTitle: 'అపాయింట్‌మెంట్ వివరాలు',
    doctorDetails: 'డాక్టర్ వివరాలు',
    patientDetails: 'పేషెంట్ వివరాలు',
    paymentDetails: 'చెల్లింపు వివరాలు',
    importantNotes: 'ముఖ్యమైన గమనికలు',

    // Status & Labels
    bookingId: 'బుకింగ్ ID',
    date: 'తేదీ',
    time: 'సమయం',
    hospital: 'హాస్పిటల్',
    fullName: 'పూర్తి పేరు',
    age: 'వయస్సు',
    gender: 'లింగం',
    mobileNumber: 'మొబైల్ నంబర్',
    emailAddress: 'ఇమెయిల్ చిరునామా',
    consultationFee: 'కన్సల్టేషన్ ఫీజు',
    platformFee: 'ప్లాట్‌ఫారమ్ ఫీజు',
    totalAmount: 'మొత్తం మొత్తం',
    paymentStatus: 'చెల్లింపు స్థితి',
    paid: 'చెల్లించబడింది',

    // Actions & Buttons
    cancelAppointment: 'అపాయింట్‌మెంట్ రద్దు చేయండి',
    reschedule: 'మళ్లీ షెడ్యూల్ చేయండి',
    rebookWithSameDoctor: '🔄 అదే డాక్టర్‌తో మళ్లీ బుక్ చేయండి',

    // Alert Messages
    cancelAppointmentConfirm: 'అపాయింట్‌మెంట్ రద్దు చేయండి',
    cancelAppointmentMessage: 'మీరు ఖచ్చితంగా ఈ అపాయింట్‌మెంట్‌ను రద్దు చేయాలనుకుంటున్నారా?',
    no: 'లేదు',
    yes: 'అవును',

    // Important Notes
    note1: 'దయచేసి మీ అపాయింట్‌మెంట్ సమయానికి 15 నిమిషాల ముందు వెళ్లండి',
    note2: 'చెల్లుబాటు అయ్యే ID మరియు ఏవైనా మునుపటి మెడికల్ రిపోర్ట్‌లను తీసుకురండి',
    note3: 'మీరు అపాయింట్‌మెంట్ కు 2 గంటల ముందు వరకు మళ్లీ షెడ్యూల్ చేయవచ్చు లేదా రద్దు చేయవచ్చు',
    note4: 'నమోదు చేసుకున్న మొబైల్ నంబర్‌కు ధృవీకరణ SMS పంపబడింది',

    // Gender Display
    male: 'పురుషుడు',
    female: 'స్త్రీ',
    other: 'ఇతర',
    notSpecified: 'పేర్కొనలేదు',
    notAvailable: 'అందుబాటులో లేదు',
  },
  Hindi: {
    // Header & Titles
    appointmentDetails: 'अपॉइंटमेंट विवरण',
    appointmentStatus: 'अपॉइंटमेंट स्थिति',
    appointmentDetailsTitle: 'अपॉइंटमेंट विवरण',
    doctorDetails: 'डॉक्टर विवरण',
    patientDetails: 'मरीज विवरण',
    paymentDetails: 'भुगतान विवरण',
    importantNotes: 'महत्वपूर्ण नोट्स',

    // Status & Labels
    bookingId: 'बुकिंग आईडी',
    date: 'तारीख',
    time: 'समय',
    hospital: 'अस्पताल',
    fullName: 'पूरा नाम',
    age: 'उम्र',
    gender: 'लिंग',
    mobileNumber: 'मोबाइल नंबर',
    emailAddress: 'ईमेल पता',
    consultationFee: 'परामर्श शुल्क',
    platformFee: 'प्लेटफॉर्म शुल्क',
    totalAmount: 'कुल राशि',
    paymentStatus: 'भुगतान स्थिति',
    paid: 'भुगतान किया गया',

    // Actions & Buttons
    cancelAppointment: 'अपॉइंटमेंट रद्द करें',
    reschedule: 'पुनर्निर्धारित करें',
    rebookWithSameDoctor: '🔄 उसी डॉक्टर के साथ फिर से बुक करें',

    // Alert Messages
    cancelAppointmentConfirm: 'अपॉइंटमेंट रद्द करें',
    cancelAppointmentMessage: 'क्या आप वाकई इस अपॉइंटमेंट को रद्द करना चाहते हैं?',
    no: 'नहीं',
    yes: 'हाँ',

    // Important Notes
    note1: 'कृपया अपनी अपॉइंटमेंट समय से 15 मिनट पहले पहुंचें',
    note2: 'एक वैध आईडी और कोई पिछली मेडिकल रिपोर्ट लाएं',
    note3: 'आप अपॉइंटमेंट से 2 घंटे पहले तक पुनर्निर्धारित या रद्द कर सकते हैं',
    note4: 'आपके पंजीकृत मोबाइल नंबर पर एक पुष्टिकरण एसएमएस भेजा गया है',

    // Gender Display
    male: 'पुरुष',
    female: 'महिला',
    other: 'अन्य',
    notSpecified: 'निर्दिष्ट नहीं',
    notAvailable: 'उपलब्ध नहीं',
  },
  Tamil: {
    // Header & Titles
    appointmentDetails: 'பதிவு விவரங்கள்',
    appointmentStatus: 'பதிவு நிலை',
    appointmentDetailsTitle: 'பதிவு விவரங்கள்',
    doctorDetails: 'டாக்டர் விவரங்கள்',
    patientDetails: 'நோயாளி விவரங்கள்',
    paymentDetails: 'கட்டண விவரங்கள்',
    importantNotes: 'முக்கியமான குறிப்புகள்',

    // Status & Labels
    bookingId: 'பதிவு ID',
    date: 'தேதி',
    time: 'நேரம்',
    hospital: 'மருத்துவமனை',
    fullName: 'முழு பெயர்',
    age: 'வயது',
    gender: 'பாலினம்',
    mobileNumber: 'மொபைல் எண்',
    emailAddress: 'மின்னஞ்சல் முகவரி',
    consultationFee: 'கலந்தாய்வுக் கட்டணம்',
    platformFee: 'மேடைக் கட்டணம்',
    totalAmount: 'மொத்த தொகை',
    paymentStatus: 'கட்டண நிலை',
    paid: 'செலுத்தப்பட்டது',

    // Actions & Buttons
    cancelAppointment: 'பதிவை ரத்து செய்யவும்',
    reschedule: 'மீண்டும் திட்டமிடுங்கள்',
    rebookWithSameDoctor: '🔄 அதே டாக்டருடன் மீண்டும் பதிவு செய்யவும்',

    // Alert Messages
    cancelAppointmentConfirm: 'பதிவை ரத்து செய்யவும்',
    cancelAppointmentMessage: 'இந்த பதிவை ரத்து செய்ய விரும்புகிறீர்களா?',
    no: 'இல்லை',
    yes: 'ஆம்',

    // Important Notes
    note1: 'தயவுசெய்து உங்கள் பதிவு நேரத்திற்கு 15 நிமிடங்களுக்கு முன்னதாக வரவும்',
    note2: 'செல்லுபடியாகும் அடையாள அட்டை மற்றும் முந்தைய மருத்துவ அறிக்கைகளைக் கொண்டு வாருங்கள்',
    note3: 'பதிவுக்கு 2 மணி நேரம் முன்பு வரை நீங்கள் மீண்டும் திட்டமிடலாம் அல்லது ரத்து செய்யலாம்',
    note4: 'உங்கள் பதிவுசெய்த மொபைல் எண்ணுக்கு உறுதிப்படுத்தல் SMS அனுப்பப்பட்டுள்ளது',

    // Gender Display
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',
    notSpecified: 'குறிப்பிடப்படவில்லை',
    notAvailable: 'கிடைக்கவில்லை',
  },
  Kannada: {
    // Header & Titles
    appointmentDetails: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ವಿವರಗಳು',
    appointmentStatus: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸ್ಥಿತಿ',
    appointmentDetailsTitle: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ವಿವರಗಳು',
    doctorDetails: 'ಡಾಕ್ಟರ್ ವಿವರಗಳು',
    patientDetails: 'ರೋಗಿ ವಿವರಗಳು',
    paymentDetails: 'ಪಾವತಿ ವಿವರಗಳು',
    importantNotes: 'ಮುಖ್ಯವಾದ ಗಮನಿಸಬೇಕಾದ ಅಂಶಗಳು',

    // Status & Labels
    bookingId: 'ಬುಕಿಂಗ್ ID',
    date: 'ದಿನಾಂಕ',
    time: 'ಸಮಯ',
    hospital: 'ಆಸ್ಪತ್ರೆ',
    fullName: 'ಪೂರ್ಣ ಹೆಸರು',
    age: 'ವಯಸ್ಸು',
    gender: 'ಲಿಂಗ',
    mobileNumber: 'ಮೊಬೈಲ್ ನಂಬರ್',
    emailAddress: 'ಇಮೇಲ್ ವಿಳಾಸ',
    consultationFee: 'ಕನ್ಸಲ್ಟೇಷನ್ ಫೀಜು',
    platformFee: 'ಪ್ಲಾಟ್‌ಫಾರಮ್ ಫೀಜು',
    totalAmount: 'ಒಟ್ಟು ಮೊತ್ತ',
    paymentStatus: 'ಪಾವತಿ ಸ್ಥಿತಿ',
    paid: 'ಪಾವತಿಸಲಾಗಿದೆ',

    // Actions & Buttons
    cancelAppointment: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಿ',
    reschedule: 'ಮರುನಿಗದಿ ಪಡಿಸಿ',
    rebookWithSameDoctor: '🔄 ಅದೇ ಡಾಕ್ಟರ್‌ನೊಂದಿಗೆ ಮರುಬುಕ್ ಮಾಡಿ',

    // Alert Messages
    cancelAppointmentConfirm: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದು ಮಾಡಿ',
    cancelAppointmentMessage: 'ಈ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಅನ್ನು ರದ್ದು ಮಾಡಲು ನೀವು ಖಚಿತವಾಗಿ ಬಯಸುವಿರಾ?',
    no: 'ಇಲ್ಲ',
    yes: 'ಹೌದು',

    // Important Notes
    note1: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸಮಯಕ್ಕೆ 15 ನಿಮಿಷಗಳ ಮುಂಚಿತವಾಗಿ ಬನ್ನಿ',
    note2: 'ಮಾನ್ಯವಾದ ID ಮತ್ತು ಯಾವುದೇ ಹಿಂದಿನ ವೈದ್ಯಕೀಯ ವರದಿಗಳನ್ನು ತನ್ನೊಂದಿಗೆ ತನ್ನಿ',
    note3: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗೆ 2 ಗಂಟೆಗಳ ಮುಂಚೆ ವರೆಗೆ ನೀವು ಮರುನಿಗದಿ ಪಡಿಸಬಹುದು ಅಥವಾ ರದ್ದು ಮಾಡಬಹುದು',
    note4: 'ನಿಮ್ಮ ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ನಂಬರ್‌ಗೆ ದೃಢೀಕರಣ SMS ಕಳುಹಿಸಲಾಗಿದೆ',

    // Gender Display
    male: 'ಪುರುಷ',
    female: 'ಸ್ತ್ರೀ',
    other: 'ಇತರೆ',
    notSpecified: 'ನಿರ್ದಿಷ್ಟಪಡಿಸಲಾಗಿಲ್ಲ',
    notAvailable: 'ಲಭ್ಯವಿಲ್ಲ',
  }
};

export default function AppointmentDetailsScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();

  const {
    appointmentData,
    doctorId,
    doctorName,
    specializationName,
    selectedDate,
    selectedTime,
    appointmentDate,
    appointmentFee,
    hospitalId
  } = route.params as {
    appointmentData?: AppointmentData;
    doctorId: string;
    doctorName: string;
    specializationName: string;
    selectedDate: string;
    selectedTime: string;
    appointmentDate: string;
    appointmentFee: number;
    hospitalId: string;
  };

const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
const patientId = useSelector((s: RootState) => s.patientId);
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

 

  // Use appointmentData if available, otherwise use individual params
  const appointment: AppointmentData = appointmentData || {
    id: 'N/A',
    doctor: doctorName || 'Dr. Anil Reddy',
    specialty: specializationName || 'Cardiologist',
    date: appointmentDate || '14 Sep 2025',
    time: selectedTime || '4:00 PM',
    location: `Hospital ID: ${hospitalId || 'N/A'}`,
    status: 'Confirmed',
    fee: `₹${appointmentFee || 500}`,
    doctorId: doctorId || 'N/A',
    hospitalId: hospitalId || 'N/A',
    patientName: 'Patient Name',
    age: 0,
    gender: 'Not specified',
    mobileNumber: 'Not available',
    email: 'Not available',
    appointmentDate: selectedDate || '2025-09-14',
    departmentID: 'N/A',
    patientTimelineID: 'N/A',
    patientStartStatus: 0,
    patientEndStatus: null
  };

  // Format gender for display
  const getGenderDisplay = (gender: string): string => {
    const genderMap: { [key: string]: string } = {
      '1': language.male,
      '2': language.female,
      '3': language.other,
      'male': language.male,
      'female': language.female,
      'other': language.other
    };
    return genderMap[gender] || gender;
  };

  // Get status badge style
  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'Completed':
        return { backgroundColor: '#dbeafe', color: '#1976D2' };
      case 'Cancelled':
        return { backgroundColor: '#fecaca', color: '#dc2626' };
      default:
        return { backgroundColor: '#d1fae5', color: '#065f46' };
    }
  };

  const statusStyle = getStatusBadgeStyle(appointment.status);

  const handleCancelAppointment = () => {
    Alert.alert(
      language.cancelAppointmentConfirm,
      language.cancelAppointmentMessage,
      [
        { text: language.no, style: 'cancel' },
        {
          text: language.yes,
          onPress: () => {
            navigation.navigate('CancelAppointment', {
              appointmentId: appointment.id,
              doctorName: appointment.doctor,
              appointmentDate: appointment.date,
              appointmentTime: appointment.time,
              hospitalId: appointment.hospitalId,
              doctorId: appointment.doctorId,
              specializationName: appointment.specialty
            });
          }
        }
      ]
    );
  };
const handleRescheduleAppointment = async () => {
  try {
    // Get patient ID from AsyncStorage
    navigation.navigate('SelectSlot', {
      doctorId: appointment.doctorId,
      hospitalId: appointment.hospitalId,
      doctorName: appointment.doctor,
      specializationName: appointment.specialty,
      fromReschedule: true,
      previousAppointmentData: {
        appointmentId: appointment.id,
        doctorId: appointment.doctorId,
        doctorName: appointment.doctor,
        specialization: appointment.specialty,
        hospitalId: appointment.hospitalId,
        patientId: patientId, // Use dynamic patient ID
        departmentID: appointment.departmentID
      }
    });
  } catch (error) {
    console.error('Error getting patient ID for reschedule:', error);
    navigation.navigate('SelectSlot', {
      doctorId: appointment.doctorId,
      hospitalId: appointment.hospitalId,
      doctorName: appointment.doctor,
      specializationName: appointment.specialty,
      fromReschedule: true,
      previousAppointmentData: {
        appointmentId: appointment.id,
        doctorId: appointment.doctorId,
        doctorName: appointment.doctor,
        specialization: appointment.specialty,
        hospitalId: appointment.hospitalId,
        patientId: '3142', // Fallback
        departmentID: appointment.departmentID
      }
    });
  }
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

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Appointment Status */}
        <View style={styles.card}>
          <View style={styles.statusHeader}>
            <Text style={styles.sectionTitle}>{language.appointmentStatus}</Text>
            <View style={[styles.statusBadge, { backgroundColor: statusStyle.backgroundColor }]}>
              <Text style={[styles.statusText, { color: statusStyle.color }]}>
                {appointment.status}
              </Text>
            </View>
          </View>
          <Text style={styles.bookingIdText}>
            {language.bookingId}: <Text style={styles.bookingIdValue}>{appointment.id}</Text>
          </Text>
        </View>

        {/* Appointment Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{language.appointmentDetailsTitle}</Text>

          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Calendar size={20} color="#3b82f6" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.date}</Text>
                <Text style={styles.detailLabel}>{language.date}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Clock size={20} color="#10b981" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.time}</Text>
                <Text style={styles.detailLabel}>{language.time}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Doctor Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{language.doctorDetails}</Text>

          <View style={styles.doctorContainer}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['#19b699', '#128b76', '#0d6e5a']}
                style={styles.avatarGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.avatarText}>
                  {getInitials(appointment.doctor)}
                </Text>
              </LinearGradient>
            </View>
            <View style={styles.doctorInfo}>
              <Text style={styles.doctorName}>{appointment.doctor}</Text>
              <Text style={styles.doctorSpecialization}>{appointment.specialty}</Text>
            </View>
          </View>
        </View>

        {/* Patient Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{language.patientDetails}</Text>

          <View style={styles.patientDetailsContainer}>
            <View style={styles.detailRow}>
              <User size={20} color="#6b7280" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.patientName}</Text>
                <Text style={styles.detailLabel}>{language.fullName}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Hash size={20} color="#6b7280" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.age} {language.age}</Text>
                <Text style={styles.detailLabel}>{language.age}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <User size={20} color="#6b7280" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{getGenderDisplay(appointment.gender)}</Text>
                <Text style={styles.detailLabel}>{language.gender}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Phone size={20} color="#6b7280" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.mobileNumber}</Text>
                <Text style={styles.detailLabel}>{language.mobileNumber}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Mail size={20} color="#6b7280" style={styles.icon} />
              <View style={styles.detailContent}>
                <Text style={styles.detailValue}>{appointment.email}</Text>
                <Text style={styles.detailLabel}>{language.emailAddress}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Payment Details */}
        <View style={styles.card}>
          <View style={styles.paymentHeader}>
            <CreditCard size={20} color="#10b981" />
            <Text style={styles.sectionTitle}>{language.paymentDetails}</Text>
          </View>

          <View style={styles.paymentDetailsContainer}>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>{language.consultationFee}:</Text>
              <Text style={styles.paymentValue}>{appointment.fee}</Text>
            </View>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>{language.platformFee}:</Text>
              <Text style={styles.paymentValue}>₹0</Text>
            </View>
            <View style={styles.paymentDivider} />
            <View style={styles.paymentRow}>
              <Text style={styles.paymentTotalLabel}>{language.totalAmount}:</Text>
              <Text style={styles.paymentTotalValue}>{appointment.fee}</Text>
            </View>
            <View style={styles.paymentRow}>
              <Text style={styles.paymentLabel}>{language.paymentStatus}:</Text>
              <View style={styles.paidBadge}>
                <Text style={styles.paidText}>{language.paid}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons - Only show for upcoming appointments */}
        {appointment.status === 'Confirmed' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancelAppointment}
            >
              <Text style={styles.cancelButtonText}>{language.cancelAppointment}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.rescheduleButton}
              onPress={handleRescheduleAppointment}
            >
              <Text style={styles.rescheduleButtonText}>{language.reschedule}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Rebook Button for completed appointments */}
        {appointment.status === 'Completed' && (
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.rebookButton}
              onPress={handleRescheduleAppointment}
            >
              <Text style={styles.rebookButtonText}>{language.rebookWithSameDoctor}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Important Notes - Only show for non-cancelled appointments */}
        {appointment.status !== 'Cancelled' && (
          <View style={styles.notesContainer}>
            <View style={styles.notesHeader}>
              <AlertCircle size={20} color="#2563eb" />
              <Text style={styles.notesTitle}>{language.importantNotes}</Text>
            </View>

            <View style={styles.notesList}>
              <View style={styles.noteItem}>
                <Text style={styles.noteBullet}>•</Text>
                <Text style={styles.noteText}>{language.note1}</Text>
              </View>
              <View style={styles.noteItem}>
                <Text style={styles.noteBullet}>•</Text>
                <Text style={styles.noteText}>{language.note2}</Text>
              </View>
              <View style={styles.noteItem}>
                <Text style={styles.noteBullet}>•</Text>
                <Text style={styles.noteText}>{language.note3}</Text>
              </View>
              <View style={styles.noteItem}>
                <Text style={styles.noteBullet}>•</Text>
                <Text style={styles.noteText}>{language.note4}</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  headerPlaceholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
  },
  bookingIdText: {
    fontSize: 16,
    color: '#6b7280',
  },
  bookingIdValue: {
    color: '#111827',
    fontWeight: '600',
  },
  detailsContainer: {
    marginTop: 16,
    gap: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 12,
    marginTop: 2,
  },
  detailContent: {
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 2,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  doctorContainer: {
    flexDirection: 'row',
    marginTop: 16,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    marginRight: 16,
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  doctorInfo: {
    flex: 1,
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  doctorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  doctorId: {
    fontSize: 14,
    color: '#6b7280',
  },
  patientDetailsContainer: {
    marginTop: 16,
    gap: 16,
  },
  technicalDetailsContainer: {
    marginTop: 16,
    gap: 12,
  },
  technicalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  technicalLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  technicalValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  paymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  paymentDetailsContainer: {
    gap: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  paymentLabel: {
    fontSize: 16,
    color: '#6b7280',
  },
  paymentValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  paymentDivider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 4,
  },
  paymentTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  paymentTotalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  paidBadge: {
    backgroundColor: '#d1fae5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paidText: {
    color: '#065f46',
    fontSize: 14,
    fontWeight: '500',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#dc2626',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  rescheduleButton: {
    flex: 1,
    backgroundColor: '#14b8a6',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rescheduleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  rebookButton: {
    flex: 1,
    backgroundColor: '#e0f2fe',
    borderWidth: 2,
    borderColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rebookButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0369a1',
  },
  notesContainer: {
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 12,
    padding: 16,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e3a8a',
  },
  notesList: {
    gap: 8,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noteBullet: {
    fontSize: 16,
    color: '#1e3a8a',
    marginRight: 8,
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#1e3a8a',
    lineHeight: 20,
  },
});