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
import { ChevronLeft, ClipboardList, Calendar, AlertCircle, RotateCcw } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import LinearGradient from 'react-native-linear-gradient';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Tests'>;

interface Test {
  id: number;
  timeLineID: number;
  userID: number;
  hospitalID: number;
  test: string;
  addedOn: string;
  loinc_num_: string;
  status: string;
  alertStatus: string;
  category: string;
  isViewed: number;
  approved_status: string | null;
  rejected_status: string | null;
  completed_status: string | null;
  pIDNew: string | null;
  patientID: number;
  rejectedReason: string | null;
  testID: number;
  patientStartStatus?: number;
}

interface ApiResponse {
  message: string;
  tests: Test[];
}
const GRADIENT = {
  colors: ['#19b699', '#19b699', '#0d6e5a'],
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

const TRANSLATIONS = {
  English: {
    tests: 'Tests',
    loadingTests: 'Loading your tests...',
    noTestsFound: 'No Tests Found',
    noTestsAvailable: 'There are no tests recommended at the moment.',
    testName: 'Test Name',
    category: 'Category',
    status: 'Status',
    recordedOn: 'Recommended On',
    refresh: 'Refresh',
    error: 'Error',
    failedToLoad: 'Failed to load tests',
    tryAgain: 'Try Again',
    pending: 'Pending',
    completed: 'Completed',
    approved: 'Approved',
    rejected: 'Rejected',
    opd: 'OPD',
    ipd: 'IPD',
  },
  Telugu: {
    tests: 'టెస్ట్‌లు',
    loadingTests: 'మీ టెస్ట్‌లు లోడ్ అవుతున్నాయి...',
    noTestsFound: 'టెస్ట్‌లు కనుగొనబడలేదు',
    noTestsAvailable: 'ప్రస్తుతం సిఫారసు చేయబడిన టెస్ట్‌లు లేవు.',
    testName: 'టెస్ట్ పేరు',
    category: 'కేటగిరీ',
    status: 'స్టేటస్',
    recordedOn: 'సిఫారసు చేసిన తేదీ',
    refresh: 'రిఫ్రెష్',
    error: 'లోపం',
    failedToLoad: 'టెస్ట్‌లు లోడ్ చేయడంలో విఫలమైంది',
    tryAgain: 'మళ్లీ ప్రయత్నించండి',
    pending: 'పెండింగ్',
    completed: 'పూర్తయింది',
    approved: 'ఆమోదించబడింది',
    rejected: 'తిరస్కరించబడింది',
     opd: 'ఓపీడీ',
    ipd: 'ఐపీడీ'
  },
  Hindi: {
    tests: 'टेस्ट',
    loadingTests: 'आपके टेस्ट लोड हो रहे हैं...',
    noTestsFound: 'कोई टेस्ट नहीं मिला',
    noTestsAvailable: 'इस समय कोई टेस्ट सुझाए नहीं गए हैं।',
    testName: 'टेस्ट का नाम',
    category: 'श्रेणी',
    status: 'स्थिति',
    recordedOn: 'सुझाव दिया गया',
    refresh: 'रिफ्रेश',
    error: 'त्रुटि',
    failedToLoad: 'टेस्ट लोड करने में विफल',
    tryAgain: 'पुनः प्रयास करें',
    pending: 'लंबित',
    completed: 'पूर्ण',
    approved: 'स्वीकृत',
    rejected: 'अस्वीकृत',
     opd: 'ओपीडी',
    ipd: 'आईपीडी'
  },
  Tamil: {
    tests: 'பரிசோதனைகள்',
    loadingTests: 'உங்கள் பரிசோதனைகள் ஏற்றப்படுகின்றன...',
    noTestsFound: 'பரிசோதனைகள் காணப்படவில்லை',
    noTestsAvailable: 'தற்போது பரிந்துரைக்கப்பட்ட பரிசோதனைகள் எதுவும் இல்லை.',
    testName: 'பரிசோதனை பெயர்',
    category: 'வகை',
    status: 'நிலை',
    recordedOn: 'பரிந்துரைக்கப்பட்ட தேதி',
    refresh: 'புதுப்பிக்கவும்',
    error: 'பிழை',
    failedToLoad: 'பரிசோதனைகளை ஏற்ற முடியவில்லை',
    tryAgain: 'மீண்டும் முயற்சிக்கவும்',
    pending: 'நிலுவையில்',
    completed: 'முடிந்தது',
    approved: 'அனுமதிக்கப்பட்டது',
    rejected: 'நிராகரிக்கப்பட்டது',
     opd: 'ஓபிடி',
    ipd: 'ஐபிடி'
  },
  Kannada: {
    tests: 'ಪರೀಕ್ಷೆಗಳು',
    loadingTests: 'ನಿಮ್ಮ ಪರೀಕ್ಷೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    noTestsFound: 'ಪರೀಕ್ಷೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    noTestsAvailable: 'ಪ್ರಸ್ತುತ ಶಿಫಾರಸು ಮಾಡಲಾದ ಪರೀಕ್ಷೆಗಳು ಇಲ್ಲ.',
    testName: 'ಪರೀಕ್ಷೆಯ ಹೆಸರು',
    category: 'ವರ್ಗ',
    status: 'ಸ್ಥಿತಿ',
    recordedOn: 'ಶಿಫಾರಸು ಮಾಡಿದ ದಿನಾಂಕ',
    refresh: 'ರಿಫ್ರೆಶ್',
    error: 'ದೋಷ',
    failedToLoad: 'ಪರೀಕ್ಷೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    tryAgain: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    pending: 'ಬಾಕಿ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    approved: 'ಅನುಮೋದಿತ',
    rejected: 'ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
     opd: 'ಒಪಿಡಿ',
    ipd: 'ಐಪಿಡಿ'
  }
};

export default function TestsScreen() {
  const navigation = useNavigation<Nav>();
  const [tests, setTests] = useState<Test[]>([]);
  const [ipdTests, setIpdTests] = useState<Test[]>([]);
  const [activeTab, setActiveTab] = useState<'OPD' | 'IPD'>('OPD');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const patientId = useSelector((s: RootState) => s.patientId);
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  useEffect(() => {
   
    fetchTests();
  }, []);

  

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const fetchTests = async () => {
    try {
      setError(null);
      
      if (!patientId) {
        setError('Patient ID not found');
        return;
      }

      const response = await apiRequest(`/test/${patientId}`) as ApiResponse;
     
      if (response?.message === 'success' && response?.tests) {
         const all = response.tests || [];
        const hasStatusFlag = all.some(t => t?.patientStartStatus === 1 || t?.patientStartStatus === 2);
        if (hasStatusFlag) {
          const OPD = all.filter(t => t?.patientStartStatus === 1);
          const IPD = all.filter(t => t?.patientStartStatus === 2);
          setTests(OPD);
          setIpdTests(IPD);
        } else {
          // fallback: if no patientStartStatus provided, keep all under OPD
          setTests(all);
          setIpdTests([]);
        }
      } else {
        setTests([]);
        setIpdTests([]);
      }
    } catch (err) {
      setError(language.failedToLoad);
      setTests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchTests();
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
      case 'approved':
        return '#10B981';
      case 'pending':
        return '#F59E0B';
      case 'rejected':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  const getStatusText = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return language.completed;
      case 'approved':
        return language.approved;
      case 'pending':
        return language.pending;
      case 'rejected':
        return language.rejected;
      default:
        return status || language.pending;
    }
  };

  const TestCard = ({ test }: { test: Test }) => (
    <View style={styles.testCard}>
      <View style={styles.testHeader}>
        <View style={styles.testIcon}>
          <ClipboardList size={20} color="#3B82F6" />
        </View>
        <View style={styles.testInfo}>
          <Text style={styles.testName}>{test.test}</Text>
          <View style={styles.testMeta}>
            <Text style={styles.testCategory}>{test.category}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(test.status) + '20' }]}>
              <Text style={[styles.statusText, { color: getStatusColor(test.status) }]}>
                {getStatusText(test.status)}
              </Text>
            </View>
          </View>
        </View>
      </View>
      
      <View style={styles.testFooter}>
        <View style={styles.dateRow}>
          <Calendar size={14} color="#6B7280" />
          <Text style={styles.dateText}>{formatDate(test.addedOn)}</Text>
        </View>
        {test.loinc_num_ && (
          <Text style={styles.loincText}>LOINC: {test.loinc_num_}</Text>
        )}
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
          <Text style={styles.headerTitle}>{language.tests}</Text>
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
          <Text style={styles.loadingText}>{language.loadingTests}</Text>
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
            <ClipboardList size={48} color="#EF4444" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchTests}>
              <RotateCcw size={18} color="#FFFFFF" />
              <Text style={styles.retryButtonText}>{language.tryAgain}</Text>
            </TouchableOpacity>
          </View>
        ) : (activeTab === 'OPD' ? tests : ipdTests).length > 0 ? (
          <View style={styles.testsList}>
             {(activeTab === 'OPD' ? tests : ipdTests).map((test) => (
              <TestCard key={test.id} test={test} />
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
              <ClipboardList size={32} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.emptyText}>{language.noTestsFound}</Text>
            <Text style={styles.emptySubtext}>{language.noTestsAvailable}</Text>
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
  testsList: {
    padding: 20,
    gap: 16,
    marginBottom: 60,
  },
  testCard: {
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
  testHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  testIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testInfo: {
    flex: 1,
  },
  testName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
    lineHeight: 22,
  },
  testMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  testCategory: {
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  testFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: '#6B7280',
  },
  loincText: {
    fontSize: 10,
    color: '#9CA3AF',
    fontFamily: 'monospace',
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