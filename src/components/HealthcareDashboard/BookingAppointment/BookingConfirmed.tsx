import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { CheckCircle, Calendar, Clock, MapPin, User, Home, ClipboardList, FileText, UserCircle } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import LinearGradient from 'react-native-linear-gradient';
import { fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'BookingConfirmed'>;

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    bookingConfirmed: 'Booking Confirmed!',
    bookingConfirmedSubtitle: 'Your appointment has been successfully booked',
    bookingDetails: 'Booking Details',
    importantReminders: 'Important Reminders',
    
    // Labels & Details
    bookingId: 'Booking ID',
    status: 'Status',
    confirmed: 'Confirmed',
    doctor: 'Doctor',
    specialization: 'Specialization',
    date: 'Date',
    time: 'Time',
    hospital: 'Hospital',
    fee: 'Fee',
    
    // Reminders
    arriveEarly: 'Please arrive 15 minutes before your appointment time',
    bringDocuments: 'Bring a valid ID and any previous medical reports',
    reschedulePolicy: 'You can reschedule or cancel up to 2 hours before the appointment',
    confirmationSMS: 'A confirmation SMS will be sent to your registered mobile number',
    
    // Buttons & Actions
    goToHome: 'Go to Home',
    viewAppointments: 'View Appointments',
    
    // Bottom Navigation
    home: 'Home',
    appointments: 'Appointments',
    prescriptions: 'Prescriptions',
    reports: 'Reports',
    profile: 'Profile',
  },
  Telugu: {
    // Header & Titles
    bookingConfirmed: 'బుకింగ్ నిర్ధారించబడింది!',
    bookingConfirmedSubtitle: 'మీ అపాయింట్‌మెంట్ విజయవంతంగా బుక్ చేయబడింది',
    bookingDetails: 'బుకింగ్ వివరాలు',
    importantReminders: 'ముఖ్యమైన గుర్తుచేసుకోవలసినవి',
    
    // Labels & Details
    bookingId: 'బుకింగ్ ID',
    status: 'స్థితి',
    confirmed: 'నిర్ధారించబడింది',
    doctor: 'డాక్టర్',
    specialization: 'స్పెషాలిటీ',
    date: 'తేదీ',
    time: 'సమయం',
    hospital: 'హాస్పిటల్',
    fee: 'ఫీజు',
    
    // Reminders
    arriveEarly: 'దయచేసి మీ అపాయింట్‌మెంట్ సమయానికి 15 నిమిషాల ముందు వెళ్లండి',
    bringDocuments: 'చెల్లుబాటు అయ్యే ID మరియు మునుపటి వైద్య నివేదికలను తీసుకురండి',
    reschedulePolicy: 'మీరు అపాయింట్‌మెంట్ కు 2 గంటల ముందు వరకు మళ్లీ షెడ్యూల్ చేయవచ్చు లేదా రద్దు చేయవచ్చు',
    confirmationSMS: 'మీరు నమోదు చేసుకున్న మొబైల్ నంబర్‌కు ధ్రువీకరణ SMS పంపబడుతుంది',
    
    // Buttons & Actions
    goToHome: 'హోమ్‌కు వెళ్లండి',
    viewAppointments: 'అపాయింట్‌మెంట్లను వీక్షించండి',
    
    // Bottom Navigation
    home: 'హోమ్',
    appointments: 'అపాయింట్‌మెంట్లు',
    prescriptions: 'ప్రిస్క్రిప్షన్లు',
    reports: 'నివేదికలు',
    profile: 'ప్రొఫైల్',
  },
  Hindi: {
    // Header & Titles
    bookingConfirmed: 'बुकिंग की पुष्टि हो गई!',
    bookingConfirmedSubtitle: 'आपकी अपॉइंटमेंट सफलतापूर्वक बुक हो गई है',
    bookingDetails: 'बुकिंग विवरण',
    importantReminders: 'महत्वपूर्ण अनुस्मारक',
    
    // Labels & Details
    bookingId: 'बुकिंग आईडी',
    status: 'स्थिति',
    confirmed: 'पुष्टि हुई',
    doctor: 'डॉक्टर',
    specialization: 'विशेषज्ञता',
    date: 'तारीख',
    time: 'समय',
    hospital: 'अस्पताल',
    fee: 'शुल्क',
    
    // Reminders
    arriveEarly: 'कृपया अपनी अपॉइंटमेंट के समय से 15 मिनट पहले पहुंचें',
    bringDocuments: 'एक वैध आईडी और कोई पिछली मेडिकल रिपोर्ट लाएं',
    reschedulePolicy: 'आप अपॉइंटमेंट से 2 घंटे पहले तक पुनर्निर्धारित या रद्द कर सकते हैं',
    confirmationSMS: 'आपके पंजीकृत मोबाइल नंबर पर एक पुष्टिकरण एसएमएस भेजा जाएगा',
    
    // Buttons & Actions
    goToHome: 'होम पर जाएं',
    viewAppointments: 'अपॉइंटमेंट देखें',
    
    // Bottom Navigation
    home: 'होम',
    appointments: 'अपॉइंटमेंट',
    prescriptions: 'प्रिस्क्रिप्शन',
    reports: 'रिपोर्ट',
    profile: 'प्रोफाइल',
  },
  Tamil: {
    // Header & Titles
    bookingConfirmed: 'பதிவு உறுதிப்படுத்தப்பட்டது!',
    bookingConfirmedSubtitle: 'உங்கள் பதிவு வெற்றிகரமாக செய்யப்பட்டது',
    bookingDetails: 'பதிவு விவரங்கள்',
    importantReminders: 'முக்கியமான நினைவூட்டல்கள்',
    
    // Labels & Details
    bookingId: 'பதிவு ID',
    status: 'நிலை',
    confirmed: 'உறுதிப்படுத்தப்பட்டது',
    doctor: 'மருத்துவர்',
    specialization: 'நிபுணத்துவம்',
    date: 'தேதி',
    time: 'நேரம்',
    hospital: 'மருத்துவமனை',
    fee: 'கட்டணம்',
    
    // Reminders
    arriveEarly: 'தயவுசெய்து உங்கள் பதிவு நேரத்திற்கு 15 நிமிடங்களுக்கு முன்னதாக வரவும்',
    bringDocuments: 'செல்லுபடியாகும் அடையாள அட்டை மற்றும் முந்தைய மருத்துவ அறிக்கைகளைக் கொண்டு வாருங்கள்',
    reschedulePolicy: 'பதிவுக்கு 2 மணி நேரத்திற்கு முன்பு வரை மீண்டும் திட்டமிடலாம் அல்லது ரத்து செய்யலாம்',
    confirmationSMS: 'உங்கள் பதிவுசெய்த மொபைல் எண்ணுக்கு உறுதிப்படுத்தல் SMS அனுப்பப்படும்',
    
    // Buttons & Actions
    goToHome: 'முகப்புக்குச் செல்லவும்',
    viewAppointments: 'பதிவுகளைக் காண்க',
    
    // Bottom Navigation
    home: 'முகப்பு',
    appointments: 'பதிவுகள்',
    prescriptions: 'மருந்துப்பதிவுகள்',
    reports: 'அறிக்கைகள்',
    profile: 'சுயவிவரம்',
  },
  Kannada: {
    // Header & Titles
    bookingConfirmed: 'ಬುಕಿಂಗ್ ಖಚಿತಪಡಿಸಲಾಗಿದೆ!',
    bookingConfirmedSubtitle: 'ನಿಮ್ಮ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಯಶಸ್ವಿಯಾಗಿ ಬುಕ್ ಆಗಿದೆ',
    bookingDetails: 'ಬುಕಿಂಗ್ ವಿವರಗಳು',
    importantReminders: 'ಮುಖ್ಯವಾದ ನೆನಪಿನ ಸೂಚನೆಗಳು',
    
    // Labels & Details
    bookingId: 'ಬುಕಿಂಗ್ ID',
    status: 'ಸ್ಥಿತಿ',
    confirmed: 'ಖಚಿತಪಡಿಸಲಾಗಿದೆ',
    doctor: 'ಡಾಕ್ಟರ್',
    specialization: 'ವಿಶೇಷತೆ',
    date: 'ದಿನಾಂಕ',
    time: 'ಸಮಯ',
    hospital: 'ಆಸ್ಪತ್ರೆ',
    fee: 'ಶುಲ್ಕ',
    
    // Reminders
    arriveEarly: 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಸಮಯಕ್ಕೆ 15 ನಿಮಿಷಗಳ ಮೊದಲು ಬನ್ನಿ',
    bringDocuments: 'ಮಾನ್ಯವಾದ ID ಮತ್ತು ಯಾವುದೇ ಹಿಂದಿನ ವೈದ್ಯಕೀಯ ವರದಿಗಳನ್ನು ತನ್ನಿ',
    reschedulePolicy: 'ನೀವು ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗೆ 2 ಗಂಟೆಗಳ ಮೊದಲು ವರೆಗೆ ಮರುನಿಗದಿ ಮಾಡಬಹುದು ಅಥವಾ ರದ್ದು ಮಾಡಬಹುದು',
    confirmationSMS: 'ನಿಮ್ಮ ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಗೆ ಒಂದು ಖಾತರಿ SMS ಕಳುಹಿಸಲಾಗುವುದು',
    
    // Buttons & Actions
    goToHome: 'ಹೋಮ್‌ಗೆ ಹೋಗಿ',
    viewAppointments: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
    
    // Bottom Navigation
    home: 'ಹೋಮ್',
    appointments: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    prescriptions: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
    reports: 'ವರದಿಗಳು',
    profile: 'ಪ್ರೊಫೈಲ್',
  }
};

export default function BookingConfirmed() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  
  const params = route.params as RootStackParamList['BookingConfirmed'];
  const { 
    bookingId = 'APT10245',
    doctorName,
    specializationName,
    appointmentDate,
    selectedTime,
    hospitalName,
    appointmentFee
  } = params || {};

  const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
 
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);



  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const handleGoToHome = () => {
    navigation.navigate('Dashboard');
  };

  const handleViewAppointments = () => {
    navigation.navigate('MyAppointments');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#19b699" />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Success Header */}
        <LinearGradient
          colors={['#19b699', '#128b76', '#0d6e5a']}
          style={styles.successHeader}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.successContent}>
            <CheckCircle size={80} color="#fff" />
            <Text style={styles.successTitle}>{language.bookingConfirmed}</Text>
            <Text style={styles.successSubtitle}>
              {language.bookingConfirmedSubtitle}
            </Text>
          </View>
        </LinearGradient>

        {/* Booking Details Card */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>{language.bookingDetails}</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{language.bookingId}:</Text>
            <Text style={styles.detailValue}>{bookingId}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{language.status}:</Text>
            <View style={styles.statusContainer}>
              <Text style={styles.statusText}>{language.confirmed}</Text>
              <CheckCircle size={16} color="#10b981" style={styles.checkmark} />
            </View>
          </View>

          {doctorName && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{language.doctor}:</Text>
              <Text style={styles.detailValue}>{doctorName}</Text>
            </View>
          )}

          {specializationName && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{language.specialization}:</Text>
              <Text style={styles.detailValue}>{specializationName}</Text>
            </View>
          )}

          <View style={styles.detailRow}>
            <Calendar size={18} color="#6b7280" />
            <Text style={[styles.detailLabel, styles.detailLabelWithIcon]}>{language.date}:</Text>
            <Text style={styles.detailValue}>{appointmentDate}</Text>
          </View>

          <View style={styles.detailRow}>
            <Clock size={18} color="#6b7280" />
            <Text style={[styles.detailLabel, styles.detailLabelWithIcon]}>{language.time}:</Text>
            <Text style={styles.detailValue}>{selectedTime}</Text>
          </View>

          {hospitalName && (
            <View style={styles.detailRow}>
              <MapPin size={18} color="#6b7280" />
              <Text style={[styles.detailLabel, styles.detailLabelWithIcon]}>{language.hospital}:</Text>
              <Text style={styles.detailValue}>{hospitalName}</Text>
            </View>
          )}

          {appointmentFee && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{language.fee}:</Text>
              <Text style={[styles.detailValue, styles.feeValue]}>₹{appointmentFee}</Text>
            </View>
          )}
        </View>

        {/* Important Reminders */}
        <View style={styles.remindersCard}>
          <Text style={styles.remindersTitle}>{language.importantReminders}</Text>
          
          <View style={styles.reminderItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.reminderText}>
              {language.arriveEarly}
            </Text>
          </View>
          
          <View style={styles.reminderItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.reminderText}>
              {language.bringDocuments}
            </Text>
          </View>
          
          <View style={styles.reminderItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.reminderText}>
              {language.reschedulePolicy}
            </Text>
          </View>
          
          <View style={styles.reminderItem}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.reminderText}>
              {language.confirmationSMS}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={handleGoToHome}
          >
            <Text style={styles.secondaryButtonText}>{language.goToHome}</Text>
          </TouchableOpacity>
          
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']}
            style={styles.primaryButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <TouchableOpacity 
              style={styles.primaryButtonTouchable}
              onPress={handleViewAppointments}
            >
              <Text style={styles.primaryButtonText}>{language.viewAppointments}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f9fafb' 
  },
  content: { 
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  successHeader: {
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  successContent: {
    alignItems: 'center',
    padding: 30,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 16,
    color: '#e5e7eb',
    textAlign: 'center',
    lineHeight: 22,
  },
  detailsCard: {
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
  detailsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 4,
  },
  detailLabel: {
    fontSize: 15,
    color: '#6b7280',
    width: 120,
    marginLeft: 0,
  },
  detailLabelWithIcon: {
    marginLeft: 8,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'right',
  },
  feeValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#19b699',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'flex-end',
  },
  statusText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#10b981',
    marginRight: 6,
  },
  checkmark: {
    marginLeft: 0,
  },
  remindersCard: {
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
  remindersTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 16,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bullet: {
    fontSize: 16,
    color: '#19b699',
    marginRight: 8,
    marginTop: 2,
  },
  reminderText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    flex: 1,
  },
  actionsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  primaryButton: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  primaryButtonTouchable: {
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 12,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButton: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  navText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  activeNavText: {
    color: '#19b699',
    fontWeight: '600',
  },
});