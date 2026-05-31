import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  TouchableOpacity
} from 'react-native';
import { ChevronLeft, Heart, Thermometer, Gauge, Wind, RotateCcw, Calendar, Activity } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Vitals'>;

interface Vital {
  id: number;
  timeLineID: number;
  userID: number;
  pulse: number;
  hrv: number;
  hrvTime: string;
  temperature: number;
  oxygen: number;
  bp: string;
  addedOn: string;
  pulseTime: string;
  oxygenTime: string;
  temperatureTime: string;
  bpTime: string;
  givenTime: string;
  device: number;
  deviceTime: number;
  battery: number | null;
  respiratoryRate: number;
  respiratoryRateTime: string;
  patientID: number;
  patientStartStatus?: number; 
}

interface ApiResponse {
  message: string;
  vitals: Vital[];
}
const GRADIENT = {
  colors: ['#19b699', '#19b699', '#0d6e5a'],
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

const TRANSLATIONS = {
  English: {
    vitals: 'Vitals',
    loadingVitals: 'Loading your vital signs...',
    noVitalsFound: 'No Vitals Found',
    noVitalsAvailable: 'There are no vital signs recorded at the moment.',
    bloodPressure: 'Blood Pressure',
    pulse: 'Pulse Rate',
    temperature: 'Temperature',
    oxygen: 'Oxygen Saturation',
    respiratoryRate: 'Respiratory Rate',
    heartRateVariability: 'Heart Rate Variability',
    recordedOn: 'Recorded On',
    refresh: 'Refresh',
    error: 'Error',
    failedToLoad: 'Failed to load vital signs',
    tryAgain: 'Try Again',
    noHospitalId: 'Hospital ID not available',
    opd: 'OPD',
    ipd: 'IPD',
  },
  Telugu: {
    vitals: 'వైటల్స్',
    loadingVitals: 'మీ వైటల్ సైన్స్ లోడ్ అవుతున్నాయి...',
    noVitalsFound: 'వైటల్స్ కనుగొనబడలేదు',
    noVitalsAvailable: 'ప్రస్తుతం రికార్డ్ చేయబడిన వైటల్ సైన్స్ లేవు.',
    bloodPressure: 'బ్లడ్ ప్రెషర్',
    pulse: 'పల్స్ రేట్',
    temperature: 'తాపమానం',
    oxygen: 'ఆక్సిజన్ సంతృప్తత',
    respiratoryRate: 'శ్వాస రేటు',
    heartRateVariability: 'హృదయ రేటు వైవిధ్యం',
    recordedOn: 'రికార్డ్ చేసిన తేదీ',
    refresh: 'రిఫ్రెష్',
    error: 'లోపం',
    failedToLoad: 'వైటల్ సైన్స్ లోడ్ చేయడంలో విఫలమైంది',
    tryAgain: 'మళ్లీ ప్రయత్నించండి',
    noHospitalId: 'హాస్పిటల్ ID అందుబాటులో లేదు',
     opd: 'ఓపీడీ',
    ipd: 'ఐపీడీ'
  },
  Hindi: {
    vitals: 'वाइटल्स',
    loadingVitals: 'आपके वाइटल साइन लोड हो रहे हैं...',
    noVitalsFound: 'कोई वाइटल्स नहीं मिला',
    noVitalsAvailable: 'इस समय कोई वाइटल साइन दर्ज नहीं हैं।',
    bloodPressure: 'ब्लड प्रेशर',
    pulse: 'पल्स रेट',
    temperature: 'तापमान',
    oxygen: 'ऑक्सीजन संतृप्ति',
    respiratoryRate: 'श्वसन दर',
    heartRateVariability: 'हृदय गति परिवर्तनशीलता',
    recordedOn: 'दर्ज किया गया',
    refresh: 'रिफ्रेश',
    error: 'त्रुटि',
    failedToLoad: 'वाइटल साइन लोड करने में विफल',
    tryAgain: 'पुनः प्रयास करें',
    noHospitalId: 'हॉस्पिटल आईडी उपलब्ध नहीं',
     opd: 'ओपीडी',
    ipd: 'आईपीडी'
  },
  Tamil: {
    vitals: 'முக்கிய அறிகுறிகள்',
    loadingVitals: 'உங்கள் முக்கிய அறிகுறிகள் ஏற்றப்படுகின்றன...',
    noVitalsFound: 'முக்கிய அறிகுறிகள் காணப்படவில்லை',
    noVitalsAvailable: 'தற்போது பதிவு செய்யப்பட்ட முக்கிய அறிகுறிகள் எதுவும் இல்லை.',
    bloodPressure: 'இரத்த அழுத்தம்',
    pulse: 'நாடித்துடிப்பு விகிதம்',
    temperature: 'வெப்பநிலை',
    oxygen: 'ஆக்ஸிஜன் சதவீதம்',
    respiratoryRate: 'சுவாச விகிதம்',
    heartRateVariability: 'இதய துடிப்பு மாறுபாடு',
    recordedOn: 'பதிவு செய்யப்பட்ட தேதி',
    refresh: 'புதுப்பிக்கவும்',
    error: 'பிழை',
    failedToLoad: 'முக்கிய அறிகுறிகளை ஏற்ற முடியவில்லை',
    tryAgain: 'மீண்டும் முயற்சிக்கவும்',
    noHospitalId: 'மருத்துவமனை ஐடி கிடைக்கவில்லை',
    opd: 'ஓபிடி',
    ipd: 'ஐபிடி'
  },
  Kannada: {
    vitals: 'ವೈಟಲ್ಸ್',
    loadingVitals: 'ನಿಮ್ಮ ವೈಟಲ್ ಚಿಹ್ನೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    noVitalsFound: 'ವೈಟಲ್ಸ್ ಕಂಡುಬಂದಿಲ್ಲ',
    noVitalsAvailable: 'ಪ್ರಸ್ತುತ ರೆಕಾರ್ಡ್ ಮಾಡಲಾದ ವೈಟಲ್ ಚಿಹ್ನೆಗಳು ಇಲ್ಲ.',
    bloodPressure: 'ಬ್ಲಡ್ ಪ್ರೆಷರ್',
    pulse: 'ಪಲ್ಸ್ ರೇಟ್',
    temperature: 'ತಾಪಮಾನ',
    oxygen: 'ಆಕ್ಸಿಜನ್ ಸ್ಯಾಚುರೇಶನ್',
    respiratoryRate: 'ಉಸಿರಾಟದ ದರ',
    heartRateVariability: 'ಹೃದಯ ಬಡಿತ ವ್ಯತ್ಯಾಸ',
    recordedOn: 'ರೆಕಾರ್ಡ್ ಮಾಡಿದ ದಿನಾಂಕ',
    refresh: 'ರಿಫ್ರೆಶ್',
    error: 'ದೋಷ',
    failedToLoad: 'ವೈಟಲ್ ಚಿಹ್ನೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    tryAgain: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    noHospitalId: 'ಹಾಸ್ಪಿಟಲ್ ಐಡಿ ಲಭ್ಯವಿಲ್ಲ',
     opd: 'ಒಪಿಡಿ',
    ipd: 'ಐಪಿಡಿ'
  }
};

export default function VitalsScreen() {
  const navigation = useNavigation<Nav>();
  const [vitals, setVitals] = useState<Vital[]>([]);      // OPD
  const [ipdVitals, setIpdVitals] = useState<Vital[]>([]); // IPD
  const [activeTab, setActiveTab] = useState<'OPD' | 'IPD'>('OPD');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
    const patientId = useSelector((s: RootState) => s.patientId);
    const hospitalId = useSelector((s: RootState) => s.hospitalId);
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  useEffect(() => {
    fetchVitals();
  }, []);

  

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const fetchVitals = async () => {
    try {
      setError(null);

      
      if (!patientId) {
        setError('Patient ID not found');
        return;
      }

      const response = await apiRequest(`/vitals/${hospitalId}/${patientId}`) as ApiResponse;
    
      
      if (response?.message === 'success' && response?.vitals) {
        // Show all vitals instead of just the latest one
        const all = response.vitals || [];
        const OPD = all.filter(v => v?.patientStartStatus === 1);
        const IPD = all.filter(v => v?.patientStartStatus === 2);
        setVitals(OPD);
        setIpdVitals(IPD);
      } else {
        setVitals([]);
      }
    } catch (err) {
      console.error('Error fetching vitals:', err);
      setError(language.failedToLoad);
      setVitals([]);
        setIpdVitals([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchVitals();
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const formatValue = (value: number | string | null, type: string): string => {
    if (value === null || value === undefined) return 'N/A';
    
    if (typeof value === 'string') {
      return value.trim() || 'N/A';
    }
    
    // For numeric values, show 0 as actual value, not N/A
    if (typeof value === 'number') {
      switch (type) {
        case 'pulse':
          return value === 0 ? 'N/A' : `${value} BPM`;
        case 'temperature':
          return value === 0 ? 'N/A' : `${value}°C`;
        case 'oxygen':
          return value === 0 ? 'N/A' : `${value}%`;
        case 'respiratoryRate':
          return value === 0 ? 'N/A' : `${value}`;
        case 'hrv':
          return value === 0 ? 'N/A' : `${value} ms`;
        default:
          return value === 0 ? 'N/A' : `${value}`;
      }
    }
    
    return 'N/A';
  };

  const hasValidVitalData = (vital: Vital): boolean => {
    return (
      (vital?.pulse > 0) ||
      (vital?.temperature > 0) ||
      (vital?.oxygen > 0) ||
      (vital?.respiratoryRate > 0) ||
      (vital?.hrv > 0) ||
      (vital?.bp && vital.bp.trim() !== '')
    );
  };

  const VitalCard = ({ vital }: { vital: Vital }) => {
    // Only show vital items that have valid data
    const showBloodPressure = vital?.bp && vital.bp.trim() !== '';
    const showPulse = vital?.pulse > 0;
    const showTemperature = vital?.temperature > 0;
    const showOxygen = vital?.oxygen > 0;
    const showRespiratoryRate = vital?.respiratoryRate > 0;
    const showHRV = vital?.hrv > 0;

    // If no vital data is available, don'language render the card
    if (!hasValidVitalData(vital)) {
      return null;
    }

    return (
      <View style={styles.vitalCard}>
        <View style={styles.vitalHeader}>
          <View style={styles.vitalIcon}>
            <Activity size={20} color="#3B82F6" />
          </View>
          <Text style={styles.vitalTitle}>{language.vitals}</Text>
          <Text style={styles.vitalDate}>{formatDate(vital.addedOn)}</Text>
        </View>

        <View style={styles.vitalsGrid}>
          {/* Blood Pressure - Only show if has data */}
          {showBloodPressure && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#FEE2E2' }]}>
                <Gauge size={16} color="#DC2626" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.bloodPressure}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.bp, 'bp')}</Text>
            </View>
          )}

          {/* Pulse Rate - Only show if has data */}
          {showPulse && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#FEF3C7' }]}>
                <Heart size={16} color="#D97706" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.pulse}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.pulse, 'pulse')}</Text>
            </View>
          )}

          {/* Temperature - Only show if has data */}
          {showTemperature && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#DBEAFE' }]}>
                <Thermometer size={16} color="#2563EB" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.temperature}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.temperature, 'temperature')}</Text>
            </View>
          )}

          {/* Oxygen Saturation - Only show if has data */}
          {showOxygen && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#D1FAE5' }]}>
                <Wind size={16} color="#059669" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.oxygen}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.oxygen, 'oxygen')}</Text>
            </View>
          )}

          {/* Respiratory Rate - Only show if has data */}
          {showRespiratoryRate && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#E0E7FF' }]}>
                <Wind size={16} color="#4F46E5" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.respiratoryRate}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.respiratoryRate, 'respiratoryRate')}</Text>
            </View>
          )}

          {/* Heart Rate Variability - Only show if has data */}
          {showHRV && (
            <View style={styles.vitalItem}>
              <View style={[styles.vitalItemIcon, { backgroundColor: '#F3E8FF' }]}>
                <Activity size={16} color="#7C3AED" />
              </View>
              <Text style={styles.vitalItemLabel}>{language.heartRateVariability}</Text>
              <Text style={styles.vitalItemValue}>{formatValue(vital.hrv, 'hrv')}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{language.vitals}</Text>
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
          <Text style={styles.loadingText}>{language.loadingVitals}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Filter out vitals that have no valid data
const selectedVitals = (activeTab === 'OPD' ? vitals : ipdVitals);
  const validVitals = selectedVitals.filter(v => hasValidVitalData(v));
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
    
      {/* Header */}
      {/* <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{language.vitals}</Text>
        <View style={styles.headerPlaceholder} />
      </View> */}

      {/* Error State */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchVitals}>
            <RotateCcw size={16} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>{language.tryAgain}</Text>
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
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
         {/* OPD / IPD Tabs */}
        <View style={styles.tabsBar}>
          {(['OPD', 'IPD'] as const).map((tab) => {
            const isActive = activeTab === tab;
            const label = tab === 'OPD' ? language.opd : language.ipd;
            return (
              <TouchableOpacity
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                activeOpacity={0.9}
             >
                {isActive ? (
                  <LinearGradient
                    colors={GRADIENT.colors}
                    start={GRADIENT.start}
                    end={GRADIENT.end}
                    style={styles.tabBtnGradient}
                  >
                    <Text style={styles.tabTextOnGradient}>{label}</Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.tabBtnInner}>
                    <Text style={styles.tabText}>{label}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
        {validVitals.length > 0 ? (
          <View style={styles.vitalsList}>
            {validVitals.map((vital) => (
              <VitalCard key={vital.id} vital={vital} />
            ))}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <LinearGradient
              colors={['#9CA3AF', '#6B7280', '#4B5563']}
              style={styles.emptyIconContainer}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Activity size={32} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.emptyText}>{language.noVitalsFound}</Text>
            <Text style={styles.emptySubtext}>{language.noVitalsAvailable}</Text>
          </View>
        )}
      </ScrollView>

      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    paddingBottom: 50,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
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
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    lineHeight: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
    marginTop: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 60,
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
  emptyText: {
    fontSize: 18,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  vitalsList: {
    padding: 20,
    gap: 20,
  },
  vitalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  vitalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  vitalIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vitalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  vitalDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  vitalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  vitalItem: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  vitalItemIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  vitalItemLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
    textAlign: 'center',
  },
  vitalItemValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
   tabsBar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#f8fcfbff',
  },
  tabBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  tabBtnActive: {
    borderColor: '#14b8a6',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  tabBtnInner: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabBtnGradient: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
  },
  tabTextOnGradient: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});