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
import { ChevronLeft, Stethoscope, Calendar, Clock, RotateCcw } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Symptoms'>;

interface Symptom {
  id: number;
  timeLineID: number;
  userID: number;
  symptom: string;
  conceptID: number;
  duration: string;
  durationParameter: string;
  addedOn: string;
  patientID: number;
}

interface ApiResponse {
  message: string;
  symptoms: Symptom[];
}

const TRANSLATIONS = {
  English: {
    symptoms: 'Symptoms',
    loadingSymptoms: 'Loading your symptoms...',
    noSymptomsFound: 'No Symptoms Found',
    noSymptomsAvailable: 'There are no symptoms recorded at the moment.',
    symptom: 'Symptom',
    duration: 'Duration',
    recordedOn: 'Recorded On',
    refresh: 'Refresh',
    error: 'Error',
    failedToLoad: 'Failed to load symptoms',
    tryAgain: 'Try Again',
    opd: 'OPD',
    ipd: 'IPD',
  },
  Telugu: {
    symptoms: 'లక్షణాలు',
    loadingSymptoms: 'మీ లక్షణాలు లోడ్ అవుతున్నాయి...',
    noSymptomsFound: 'లక్షణాలు కనుగొనబడలేదు',
    noSymptomsAvailable: 'ప్రస్తుతం రికార్డ్ చేయబడిన లక్షణాలు లేవు.',
    symptom: 'లక్షణం',
    duration: 'వ్యవధి',
    recordedOn: 'రికార్డ్ చేసిన తేదీ',
    refresh: 'రిఫ్రెష్',
    error: 'లోపం',
    failedToLoad: 'లక్షణాలు లోడ్ చేయడంలో విఫలమైంది',
    tryAgain: 'మళ్లీ ప్రయత్నించండి',
    opd: 'ఓపీడీ',
    ipd: 'ఐపీడీ'
  },
  Hindi: {
    symptoms: 'लक्षण',
    loadingSymptoms: 'आपके लक्षण लोड हो रहे हैं...',
    noSymptomsFound: 'कोई लक्षण नहीं मिला',
    noSymptomsAvailable: 'इस समय कोई लक्षण दर्ज नहीं हैं।',
    symptom: 'लक्षण',
    duration: 'अवधि',
    recordedOn: 'दर्ज किया गया',
    refresh: 'रिफ्रेश',
    error: 'त्रुटि',
    failedToLoad: 'लक्षण लोड करने में विफल',
    tryAgain: 'पुनः प्रयास करें',
     opd: 'ओपीडी',
    ipd: 'आईपीडी'
  },
  Tamil: {
    symptoms: 'அறிகுறிகள்',
    loadingSymptoms: 'உங்கள் அறிகுறிகள் ஏற்றப்படுகின்றன...',
    noSymptomsFound: 'அறிகுறிகள் காணப்படவில்லை',
    noSymptomsAvailable: 'தற்போது பதிவு செய்யப்பட்ட அறிகுறிகள் எதுவும் இல்லை.',
    symptom: 'அறிகுறி',
    duration: 'கால அளவு',
    recordedOn: 'பதிவு செய்யப்பட்ட தேதி',
    refresh: 'புதுப்பிக்கவும்',
    error: 'பிழை',
    failedToLoad: 'அறிகுறிகளை ஏற்ற முடியவில்லை',
    tryAgain: 'மீண்டும் முயற்சிக்கவும்',
     opd: 'ஓபிடி',
    ipd: 'ஐபிடி'
  },
  Kannada: {
    symptoms: 'ಲಕ್ಷಣಗಳು',
    loadingSymptoms: 'ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    noSymptomsFound: 'ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noSymptomsAvailable: 'ಪ್ರಸ್ತುತ ರೆಕಾರ್ಡ್ ಮಾಡಲಾದ ಲಕ್ಷಣಗಳು ಇಲ್ಲ.',
    symptom: 'ಲಕ್ಷಣ',
    duration: 'ಅವಧಿ',
    recordedOn: 'ರೆಕಾರ್ಡ್ ಮಾಡಿದ ದಿನಾಂಕ',
    refresh: 'ರಿಫ್ರೆಶ್',
    error: 'ದೋಷ',
    failedToLoad: 'ಲಕ್ಷಣಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    tryAgain: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
     opd: 'ಒಪಿಡಿ',
    ipd: 'ಐಪಿಡಿ'
  }
};

const GRADIENT = {
  colors: ['#19b699', '#19b699', '#0d6e5a'],
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

export default function SymptomsScreen() {
  const navigation = useNavigation<Nav>();
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [ipdSymptoms, setIpdSymptoms] = useState<[]>([])
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
 const patientId = useSelector((s: RootState) => s.patientId);
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);
// below other useState declarations
const [activeTab, setActiveTab] = useState<'OPD' | 'IPD'>('OPD');

  useEffect(() => {
    fetchSymptoms();
  }, []);

  

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const fetchSymptoms = async () => {
    try {
      setError(null);
      
      
      if (!patientId) {
        setError('Patient ID not found');
        return;
      }

      const response = await apiRequest(`/symptom/${patientId}`) as ApiResponse;
      
      if (response?.message === 'success' && response?.symptoms) {
       const IPD= response.symptoms.filter((each)=>each?.patientStartStatus === 2)
       const OPD = response.symptoms.filter((each)=>each?.patientStartStatus === 1)
       setIpdSymptoms(IPD)
        setSymptoms(OPD);
      } else {
        setSymptoms([]);
      }
    } catch (err) {
      console.error('Error fetching symptoms:', err);
      setError(language.failedToLoad);
      setSymptoms([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchSymptoms();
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

  const SymptomCard = ({ symptom }: { symptom: Symptom }) => (
    <View style={styles.symptomCard}>
      <View style={styles.symptomHeader}>
        <View style={styles.symptomIcon}>
          <Stethoscope size={20} color="#3B82F6" />
        </View>
        <View style={styles.symptomInfo}>
          <Text style={styles.symptomName}>{symptom.symptom}</Text>
          <View style={styles.durationRow}>
            <Clock size={14} color="#6B7280" />
            <Text style={styles.durationText}>
              {symptom.duration} {symptom.durationParameter}
            </Text>
          </View>
        </View>
      </View>
      
      <View style={styles.dateRow}>
        <Calendar size={14} color="#6B7280" />
        <Text style={styles.dateText}>{formatDate(symptom.addedOn)}</Text>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <ChevronLeft size={24} color="#111827" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{language.symptoms}</Text>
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
          <Text style={styles.loadingText}>{language.loadingSymptoms}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
    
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



{error ? (
  <View style={styles.errorContainer}>
    <Stethoscope size={48} color="#EF4444" />
    <Text style={styles.errorText}>{error}</Text>
    <TouchableOpacity style={styles.retryButton} onPress={fetchSymptoms}>
      <RotateCcw size={18} color="#FFFFFF" />
      <Text style={styles.retryButtonText}>{language.tryAgain}</Text>
    </TouchableOpacity>
  </View>
) : (activeTab === 'OPD' ? symptoms : ipdSymptoms).length > 0 ? (
  <View style={styles.symptomsList}>
    {(activeTab === 'OPD' ? symptoms : ipdSymptoms).map((symptom) => (
      <SymptomCard key={symptom.id} symptom={symptom} />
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
      <Stethoscope size={32} color="#FFFFFF" />
    </LinearGradient>
    <Text style={styles.emptyText}>{language.noSymptomsFound}</Text>
    <Text style={styles.emptySubtext}>{language.noSymptomsAvailable}</Text>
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
    paddingBottom: 20,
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
    flex: 1,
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
  symptomsList: {
    padding: 20,
    gap: 16,
  },
  symptomCard: {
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
  symptomHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  symptomIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  symptomInfo: {
    flex: 1,
  },
  symptomName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 22,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationText: {
    fontSize: 14,
    color: '#6B7280',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  dateText: {
    fontSize: 12,
    color: '#6B7280',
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
  overflow: 'hidden', // so the gradient respects rounded corners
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
  color: '#FFFFFF', // white text on gradient
},


});