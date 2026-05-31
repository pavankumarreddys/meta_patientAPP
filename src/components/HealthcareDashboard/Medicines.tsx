import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
  TouchableOpacity,
  StatusBar
} from 'react-native';
import { Pill, Clock, Calendar, CheckCircle, RotateCcw, ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Footer from "./Layout/Footer";
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Medicines'>;

// Language Translations
const TRANSLATIONS = {
  English: {
    medicineTracker: 'Medicine Tracker',
    loadingMedications: 'Loading your medications...',
    noActiveMedications: 'No Active Medications',
    noCompletedMedications: 'No Completed Medications',
    activeReminders: 'Active Reminders',
    history: 'History',
    tablet: 'Tablet',
    syrup: 'Syrup',
    advice: 'Advice',
    injection: 'Injection',
    capsule: 'Capsule',
    medicine: 'Medicine',
    active: 'Active',
    pending: 'Pending',
    taken: 'Taken',
    duration: 'Duration',
    time: 'Time',
    startDate: 'Start Date',
    frequency: 'Frequency',
    instructions: 'Instructions',
    markTaken: 'Mark Taken',
    markPending: 'Mark Pending',
    refresh: 'Refresh',
    success: 'Success',
    error: 'Error',
    failedToLoad: 'Failed to load medicines',
    failedToUpdate: 'Failed to update medicine status',
    medicineMarkedTaken: 'Medicine marked as taken',
    medicineStatusReset: 'Medicine status reset to pending',
    noActiveReminders: 'You have no active medication reminders at the moment.',
    noHistoryFound: 'No completed medication history found.',
  },
  Telugu: {
    medicineTracker: 'మందు ట్రాకర్',
    loadingMedications: 'మీ మందులు లోడ్ అవుతున్నాయి...',
    noActiveMedications: 'యాక్టివ్ మందులు లేవు',
    noCompletedMedications: 'పూర్తయిన మందులు లేవు',
    activeReminders: 'యాక్టివ్ రిమైండర్లు',
    history: 'చరిత్ర',
    tablet: 'టాబ్లెట్',
    syrup: 'సిరప్',
    advice: 'సలహా',
    injection: 'ఇంజెక్షన్',
    capsule: 'క్యాప్సూల్',
    medicine: 'మందు',
    active: 'యాక్టివ్',
    pending: 'పెండింగ్',
    taken: 'తీసుకున్నారు',
    duration: 'వ్యవధి',
    time: 'సమయం',
    startDate: 'ప్రారంభ తేదీ',
    frequency: 'ఫ్రీక్వెన్సీ',
    instructions: 'సూచనలు',
    markTaken: 'తీసుకున్నట్లు గుర్తించండి',
    markPending: 'పెండింగ్ గా గుర్తించండి',
    refresh: 'రిఫ్రెష్',
    success: 'విజయం',
    error: 'లోపం',
    failedToLoad: 'మందులు లోడ్ చేయడంలో విఫలమైంది',
    failedToUpdate: 'మందు స్టేటస్ నవీకరించడంలో విఫలమైంది',
    medicineMarkedTaken: 'మందు తీసుకున్నట్లు గుర్తించబడింది',
    medicineStatusReset: 'మందు స్టేటస్ పెండింగ్ గా రీసెట్ చేయబడింది',
    noActiveReminders: 'ప్రస్తుతం మీకు యాక్టివ్ మందు రిమైండర్లు లేవు.',
    noHistoryFound: 'పూర్తయిన మందు చరిత్ర కనుగొనబడలేదు.',
  },
  Hindi: {
    medicineTracker: 'दवा ट्रैकर',
    loadingMedications: 'आपकी दवाएं लोड हो रही हैं...',
    noActiveMedications: 'कोई सक्रिय दवाएं नहीं',
    noCompletedMedications: 'कोई पूर्ण दवाएं नहीं',
    activeReminders: 'सक्रिय अनुस्मारक',
    history: 'इतिहास',
    tablet: 'टैबलेट',
    advice: 'सलाह',
    syrup: 'सिरप',
    injection: 'इंजेक्शन',
    capsule: 'कैप्सूल',
    medicine: 'दवा',
    active: 'सक्रिय',
    pending: 'लंबित',
    taken: 'ली गई',
    duration: 'अवधि',
    time: 'समय',
    startDate: 'प्रारंभ तिथि',
    frequency: 'आवृत्ति',
    instructions: 'निर्देश',
    markTaken: 'ली गई चिह्नित करें',
    markPending: 'लंबित चिह्नित करें',
    refresh: 'रिफ्रेश',
    success: 'सफलता',
    error: 'त्रुटि',
    failedToLoad: 'दवाएं लोड करने में विफल',
    failedToUpdate: 'दवा स्थिति अपडेट करने में विफल',
    medicineMarkedTaken: 'दवा ली गई चिह्नित की गई',
    medicineStatusReset: 'दवा स्थिति लंबित पर रीसेट की गई',
    noActiveReminders: 'आपके पास इस समय कोई सक्रिय दवा अनुस्मारक नहीं है।',
    noHistoryFound: 'कोई पूर्ण दवा इतिहास नहीं मिला।',
  },
  Tamil: {
    medicineTracker: 'மருந்து டிராக்கர்',
    loadingMedications: 'உங்கள் மருந்துகள் ஏற்றப்படுகின்றன...',
    noActiveMedications: 'செயலில் உள்ள மருந்துகள் இல்லை',
    noCompletedMedications: 'முடிந்த மருந்துகள் இல்லை',
    activeReminders: 'செயலில் உள்ள நினைவூட்டல்கள்',
    history: 'வரலாறு',
    tablet: 'மாத்திரை',
    syrup: 'சிரப்',
    advice: 'ஆலோசனை',
    injection: 'ஊசி',
    capsule: 'கேப்சூல்',
    medicine: 'மருந்து',
    active: 'செயலில்',
    pending: 'நிலுவையில்',
    taken: 'எடுத்தது',
    duration: 'காலம்',
    time: 'நேரம்',
    startDate: 'தொடக்க தேதி',
    frequency: 'அதிர்வெண்',
    instructions: 'வழிமுறைகள்',
    markTaken: 'எடுத்ததாக குறிக்கவும்',
    markPending: 'நிலுவையில் குறிக்கவும்',
    refresh: 'புதுப்பிக்கவும்',
    success: 'வெற்றி',
    error: 'பிழை',
    failedToLoad: 'மருந்துகளை ஏற்ற முடியவில்லை',
    failedToUpdate: 'மருந்து நிலையைப் புதுப்பிக்க முடியவில்லை',
    medicineMarkedTaken: 'மருந்து எடுத்ததாக குறிக்கப்பட்டது',
    medicineStatusReset: 'மருந்து நிலை நிலுவையில் மீட்டமைக்கப்பட்டது',
    noActiveReminders: 'தற்போது உங்களுக்கு செயலில் உள்ள மருந்து நினைவூட்டல்கள் இல்லை.',
    noHistoryFound: 'முடிந்த மருந்து வரலாறு காணப்படவில்லை.',
  },
  Kannada: {
    medicineTracker: 'ಮದ್ದು ಟ್ರ್ಯಾಕರ್',
    loadingMedications: 'ನಿಮ್ಮ ಮದ್ದುಗಳು ಲೋಡ್ ಆಗುತ್ತಿವೆ...',
    noActiveMedications: 'ಸಕ್ರಿಯ ಮದ್ದುಗಳು ಇಲ್ಲ',
    noCompletedMedications: 'ಪೂರ್ಣಗೊಂಡ ಮದ್ದುಗಳು ಇಲ್ಲ',
    activeReminders: 'ಸಕ್ರಿಯ ರಿಮೈಂಡರ್‌ಗಳು',
    history: 'ಇತಿಹಾಸ',
    tablet: 'ಟ್ಯಾಬ್ಲೆಟ್',
    advice: 'ಸಲಹೆ',
    syrup: 'ಸಿರಪ್',
    injection: 'ಇಂಜೆಕ್ಷನ್',
    capsule: 'ಕ್ಯಾಪ್ಸೂಲ್',
    medicine: 'ಮದ್ದು',
    active: 'ಸಕ್ರಿಯ',
    pending: 'ಬಾಕಿ',
    taken: 'ತೆಗೆದುಕೊಂಡ',
    duration: 'ಅವಧಿ',
    time: 'ಸಮಯ',
    startDate: 'ಆರಂಭ ದಿನಾಂಕ',
    frequency: 'ಆವರ್ತನ',
    instructions: 'ಸೂಚನೆಗಳು',
    markTaken: 'ತೆಗೆದುಕೊಂಡಂತೆ ಗುರುತಿಸಿ',
    markPending: 'ಬಾಕಿ ಎಂದು ಗುರುತಿಸಿ',
    refresh: 'ರಿಫ್ರೆಶ್',
    success: 'ಯಶಸ್ಸು',
    error: 'ದೋಷ',
    failedToLoad: 'ಮದ್ದುಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    failedToUpdate: 'ಮದ್ದು ಸ್ಥಿತಿಯನ್ನು ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ',
    medicineMarkedTaken: 'ಮದ್ದು ತೆಗೆದುಕೊಂಡಂತೆ ಗುರುತಿಸಲಾಗಿದೆ',
    medicineStatusReset: 'ಮದ್ದು ಸ್ಥಿತಿ ಬಾಕಿ ಎಂದು ಮರುಹೊಂದಿಸಲಾಗಿದೆ',
    noActiveReminders: 'ನೀವು ಇದೀಗ ಸಕ್ರಿಯ ಮದ್ದು ರಿಮೈಂಡರ್‌ಗಳನ್ನು ಹೊಂದಿಲ್ಲ.',
    noHistoryFound: 'ಪೂರ್ಣಗೊಂಡ ಮದ್ದು ಇತಿಹಾಸ ಕಂಡುಬಂದಿಲ್ಲ.',
  }
};

const MedicinesScreen = () => {
  const navigation = useNavigation<Nav>();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('active');

const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
const patientId = useSelector((s: RootState) => s.patientId);
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  useEffect(() => {
    fetchMedicines();
  }, []);

  const getMedicineType = (type: string): string => {
    const types: { [key: string]: string } = {
      '1': language.tablet,
      '4': language.syrup,
      '5': language.capsule,
      '7': language.syrup,
      '9': language.injection,
    };
    return types[type] || language.medicine;
  };

  const getMedicineTypeColor = (type) => {
    const colors = {
      '1': '#3B82F6',
      '4': '#06B6D4',
      '5': '#8B5CF6',
      '7': '#06B6D4',
      '9': '#EF4444',
    };
    return colors[type] || '#6B7280';
  };

  const fetchMedicines = async () => {

    try {
      setLoading(true);
      const response = await apiRequest(`/prescription/getAllPrecriptionByPatientID/${patientId}`);
     

      if (response?.message === 'success' && response.prescriptions) {
        const transformedMedicines = response?.prescriptions
          .filter(item => item?.medicine?.trim())
          .map((item, index) => ({
            id: item.id?.toString() || `med-${index}`,
            name: item?.medicine || `${language.medicine} ${index + 1}`,
            dosage: formatDosage(item),
            status: language?.active,
            days: item?.medicineDuration || 1,
            timing: formatMedicineTime(item?.medicineTime),
            instructions: item?.advice || item?.medicineNotes || item?.notes || 'Take as directed',
            medicineType: item?.medicineType,
            startDate: item?.medicineStartDate,
            frequency: item?.medicineFrequency,
            meddosage: item?.meddosage,
            dosageUnit: item?.dosageUnit,
          }));

        setMedicines(transformedMedicines);
      } else {
        setMedicines([]);
      }
    } catch (error) {
      console.error('Error fetching medicines');
      Alert.alert(language.error, language.failedToLoad);
      setMedicines([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const formatMedicineTime = (timeString) => {
    if (!timeString) return 'As directed';
    return timeString;
  };

  const formatDosage = (medicine) => {
    const dose = medicine.meddosage && medicine.dosageUnit
      ? `${medicine.meddosage} ${medicine.dosageUnit}`
      : '1 dose';

    const frequency = medicine.medicineFrequency
      ? ` • ${medicine.medicineFrequency}x daily`
      : '';

    const days = medicine.medicineDuration
      ? ` • ${medicine.medicineDuration} days`
      : '';

    return `${dose}${frequency}${days}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case language.taken:
        return '#10B981';
      case language.pending:
        return '#F59E0B';
      case language.active:
        return '#3B82F6';
      default:
        return '#3B82F6';
    }
  };

  const getStatusBgColor = (status) => {
    switch (status) {
      case language.taken:
        return '#ECFDF5';
      case language.pending:
        return '#FFFBEB';
      case language.active:
        return '#EFF6FF';
      default:
        return '#EFF6FF';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not specified';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const handleMarkAsTaken = async (medicineId) => {
    try {
      setMedicines(prevMedicines =>
        prevMedicines.map(med =>
          med.id === medicineId
            ? {
              ...med,
              status: language.taken,
              givenTime: new Date().toISOString()
            }
            : med
        )
      );

      Alert.alert(language.success, language.medicineMarkedTaken);
    } catch (error) {
      console.error('Error marking medicine as taken');
      Alert.alert(language.error, language.failedToUpdate);
    }
  };

  const handleMarkAsPending = async (medicineId) => {
    try {
      setMedicines(prevMedicines =>
        prevMedicines.map(med =>
          med.id === medicineId
            ? {
              ...med,
              status: language.pending,
              givenTime: null
            }
            : med
        )
      );

      Alert.alert(language.success, language.medicineStatusReset);
    } catch (error) {
      console.error('Error resetting medicine status');
      Alert.alert(language.error, language.failedToUpdate);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchMedicines();
  };

  const filteredMedicines = medicines.filter(med => {
    if (activeTab === 'active') {
      return med.status === language.active || med.status === language.pending;
    } else {
      return med.status === language.taken;
    }
  });

  const MedicineCard = ({ medicine }) => (
    <View style={styles.card}>
      {/* Medicine Header */}
      <View style={styles.medicineHeader}>
        <View style={styles.medicineInfo}>
          <View style={[styles.medicineIcon, { backgroundColor: getStatusBgColor(medicine.status) }]}>
            <Pill size={20} color={getStatusColor(medicine.status)} />
          </View>
          <View style={styles.medicineDetails}>
            <Text style={styles.medicineName}>{medicine.name}</Text>
            <Text style={styles.dosageText}>{medicine.dosage}</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <View style={styles.typeBadge}>
            <Text style={[styles.typeText, { color: getMedicineTypeColor(medicine.medicineType) }]}>
              {getMedicineType(medicine.medicineType)}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusBgColor(medicine.status) }]}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(medicine.status) }]} />
            <Text style={[styles.statusText, { color: getStatusColor(medicine.status) }]}>
              {medicine.status}
            </Text>
          </View>
        </View>
      </View>

      {/* Schedule Information */}
      <View style={styles.scheduleSection}>
        <View style={styles.scheduleRow}>
          <View style={styles.scheduleItem}>
            <Calendar size={14} color="#6B7280" />
            <Text style={styles.scheduleLabel}>{language.duration}</Text>
            <Text style={styles.scheduleValue}>{medicine.days} days</Text>
          </View>

        </View>
        <View style={styles.scheduleSection}>

          <View style={styles.scheduleItem}>
            <Clock size={14} color="#6B7280" />
            <Text style={styles.scheduleLabel}>{language.time}</Text>
            <Text style={styles.scheduleValue} numberOfLines={1}>
              {medicine.timing}
            </Text>
          </View>
        </View>


        {medicine.startDate && (
          <View style={styles.dateRow}>
            <Text style={styles.dateLabel}>{language.startDate}:</Text>
            <Text style={styles.dateValue}>{formatDate(medicine.startDate)}</Text>
          </View>
        )}

        {medicine.frequency && (
          <View style={styles.frequencyRow}>
            <Text style={styles.frequencyLabel}>{language.frequency}:</Text>
            <Text style={styles.frequencyValue}>{medicine.frequency} times daily</Text>
          </View>
        )}
      </View>

      {/* Instructions */}
      {medicine.instructions && (
        <View style={styles.instructionsSection}>
          <Text style={styles.instructionsLabel}>{language.advice}:</Text>
          <Text style={styles.instructionsText} numberOfLines={2}>
            {medicine.instructions}
          </Text>
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionSection}>
        {medicine.status === language.pending && (
          <TouchableOpacity
            style={[styles.actionButton, styles.takenButton]}
            onPress={() => handleMarkAsTaken(medicine.id)}
          >
            <CheckCircle size={18} color="#10B981" />
            <Text style={styles.takenButtonText}>{language.markTaken}</Text>
          </TouchableOpacity>
        )}

        {medicine.status === language.taken && (
          <TouchableOpacity
            style={[styles.actionButton, styles.pendingButton]}
            onPress={() => handleMarkAsPending(medicine.id)}
          >
            <RotateCcw size={18} color="#F59E0B" />
            <Text style={styles.pendingButtonText}>{language.markPending}</Text>
          </TouchableOpacity>
        )}

        {medicine.status === language.active && (
          <View style={[styles.actionButton, styles.activeButton]}>
            <CheckCircle size={18} color="#3B82F6" />
            <Text style={styles.activeButtonText}>{language.active}</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{language.medicineTracker}</Text>
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']}
            style={styles.loadingGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <ActivityIndicator size="large" color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.loadingText}>{language.loadingMedications}</Text>
        </View>
        <Footer />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#3B82F6']}
            tintColor="#3B82F6"
          />
        }
        showsVerticalScrollIndicator={false}
      >

        {/* Medicine Cards */}
        <View style={styles.medicinesList}>
          {filteredMedicines.length > 0 ? (
            filteredMedicines.map((medicine) => (
              <MedicineCard key={medicine.id} medicine={medicine} />
            ))
          ) : (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyContent}>
                <LinearGradient
                  colors={['#9CA3AF', '#6B7280', '#4B5563']}
                  style={styles.emptyIconContainer}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <Pill size={32} color="#FFFFFF" />
                </LinearGradient>
                <Text style={styles.emptyTitle}>
                  {activeTab === 'active' ? language.noActiveMedications : language.noCompletedMedications}
                </Text>
                <Text style={styles.emptyDescription}>
                  {activeTab === 'active' ? language.noActiveReminders : language.noHistoryFound}
                </Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
      <Footer />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F8FAFC'
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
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
  container: {
    flex: 1,
    paddingHorizontal: 20,
    marginBottom: 50,
    marginTop: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  loadingGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '600',
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginHorizontal: 20,
    marginBottom: 24,
    marginTop: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: '#3B82F6',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  medicinesList: {
    flex: 1,
    minHeight: 400,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  medicineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  medicineInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 12,
  },
  medicineIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  medicineDetails: {
    flex: 1,
  },
  medicineName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  dosageText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  typeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scheduleSection: {
    marginBottom: 16,
  },
  scheduleRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  scheduleItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scheduleLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginRight: 4,
  },
  scheduleValue: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
    flex: 1,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  dateLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  dateValue: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
  },
  frequencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  frequencyLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  frequencyValue: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
  },
  instructionsSection: {
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  instructionsLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 4,
  },
  instructionsText: {
    fontSize: 12,
    color: '#374151',
    lineHeight: 16,
  },
  actionSection: {
    alignItems: 'flex-end',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  takenButton: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  pendingButton: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  activeButton: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  takenButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#10B981',
  },
  pendingButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
  },
  activeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B82F6',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 500,
    marginTop: 150,
    marginBottom: 50
  },
  emptyContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,

  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  refreshButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  refreshButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  bottomSpacer: {
    height: 20,
  },
});

export default MedicinesScreen;