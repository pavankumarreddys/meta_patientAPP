import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';

import {
  ArrowLeft,
  Calendar,
  User,
  Heart,
  Pill,
  AlertTriangle,
  FileText,
  Activity,
  Brain,
  Droplets,
  Shield,
  Thermometer,
} from 'lucide-react-native';

import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../Routing/NavigationTypes';
import { AuthFetch } from '../../Auth/Auth';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
import LinearGradient from 'react-native-linear-gradient';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

interface DashboardUserProfile {
  id: string;
  name: string;
  location: string;
  relationship?: string;
  patientId?: string;
  createdByPatientId?: string;
  isFamilyMember?: boolean;
  familyData?: any;
}

interface PatientInfo {
  id: number;
  hospitalID: number;
  deviceID: string | null;
  pID: string;
  pUHID: number;
  category: number;
  ptype: number;
  dob: string;
  gender: number;
  weight: number;
  height: number;
  pName: string;
  photo: string | null;
  phoneNumber: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  referredBy: string | null;
  relation: string | null;
  addedOn: string;
  lastModified: string;
  insurance: number;
  insuranceNumber: string | null;
  insuranceCompany: string | null;
  insurance_type: string | null;
  insurance_mode: string | null;
  zone: string | null;
  isViewed: number;
  addedBy: number;
  age: string;
  emergency_contact_name: string | null;
  emergency_contact_mobile: string | null;
  emergency_contact_relation: string | null;
  emergency_contact_relation_other: string | null;
  is_patient_discharged: number;
  selected_language: string;
  appointmentDate: string | null;
  refreshToken: string;
}

interface MedicalHistoryData {
  id: number;
  patientID: number;
  userID: number;
  givenName: string;
  givenPhone: string;
  givenRelation: string;
  bloodGroup: string;
  bloodPressure: string;
  disease: string;
  foodAllergy: string;
  medicineAllergy: string;
  anaesthesia: string;
  meds: string;
  selfMeds: string;
  chestCondition: string;
  neurologicalDisorder: string;
  heartProblems: string;
  infections: string;
  mentalHealth: string;
  drugs: string;
  pregnant: string;
  hereditaryDisease: string;
  lumps: string;
  cancer: string;
  addedOn: string;
  lastModified: string;
  familyDisease: string;
}

interface ApiResponse {
  message: string;
  data: {
    patient: PatientInfo;
    medicalHistory: MedicalHistoryData[];
  };
}

const HEADER_HEIGHT = Platform.OS === 'ios' ? 90 : 80;

const MedicalHistoryScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const storedPatientId = useSelector((s: RootState) => s.patientId);
  const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
  const dashboardCurrentUser = useSelector((s: RootState) => s.dashboardCurrentUser) as DashboardUserProfile | null;

  const [medicalHistory, setMedicalHistory] = useState<MedicalHistoryData[]>([]);
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const patientId = useSelector((s: RootState) => s.patientId);

  const currentPatientId = dashboardCurrentUser?.patientId || storedPatientId || mainPatientId;

  const fetchMedicalHistory = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      if (!currentPatientId) {
        throw new Error('Patient ID not found');
      }

      console.log('Fetching medical history for patient ID:', currentPatientId);
      const response = await AuthFetch(`/history/patient-details/${currentPatientId}`);
      console.log('Medical History Response:', response);
      
      if (response?.message === 'success' && response?.data) {
        setPatientInfo(response.data.patient);
        setMedicalHistory(response.data.medicalHistory || []);
      } else {
        throw new Error('Failed to fetch medical history');
      }
    } catch (err: any) {
      console.error('Error fetching medical history:', err);
      setError(err?.message || 'Failed to load medical history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchMedicalHistory();
    }, [currentPatientId])
  );

  const onRefresh = () => {
    fetchMedicalHistory(true);
  };

  const parseDataWithDates = (data: string): Array<{ condition: string; date?: string }> => {
    if (!data || data.trim() === '') return [];
    
    return data.split(',').map(item => {
      const parts = item.split(':');
      if (parts.length >= 2) {
        return {
          condition: parts[0].trim(),
          date: parts[1].trim()
        };
      }
      return { condition: item.trim() };
    }).filter(item => item.condition);
  };

  const parseMedication = (medString: string): Array<{ name: string; dosage?: string; frequency?: string; duration?: string; date?: string }> => {
    if (!medString || medString.trim() === '') return [];

    const medications = medString.split('),');
    return medications.map(med => {
      const nameMatch = med.match(/^([^(]+)/);
      const dosageMatch = med.match(/Dosage:\s*([^|]+)/);
      const frequencyMatch = med.match(/Frequency:\s*([^|]+)/);
      const durationMatch = med.match(/Duration:\s*([^)]+)/);
      const dateMatch = med.match(/Date:\s*([^)]+)\)?\s*$/);

      return {
        name: nameMatch ? nameMatch[1].trim() : med.trim(),
        dosage: dosageMatch ? dosageMatch[1].trim() : undefined,
        frequency: frequencyMatch ? frequencyMatch[1].trim() : undefined,
        duration: durationMatch ? durationMatch[1].trim() : undefined,
        date: dateMatch ? dateMatch[1].trim() : undefined,
      };
    }).filter(med => med.name);
  };

  const renderSection = (title: string, icon: any, data: string, parser?: (data: string) => any[]) => {
    if (!data || data.trim() === '') return null;

    const IconComponent = icon;
    const parsedData = parser ? parser(data) : [{ condition: data }];

    return (
      <View style={styles.modernSection}>
        <LinearGradient
          colors={['#128b76', '#0d6e5a']}
          style={styles.sectionHeaderGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.sectionIconContainer}>
            <IconComponent size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.modernSectionTitle}>{title}</Text>
        </LinearGradient>
        <View style={styles.modernSectionContent}>
          {parsedData.map((item: any, index: number) => (
            <View key={index} style={styles.modernConditionItem}>
              <View style={styles.conditionDot} />
              <View style={styles.conditionDetails}>
                <Text style={styles.modernConditionText}>{item.condition || item.name}</Text>
                {item.date && (
                  <View style={styles.dateContainer}>
                    <Calendar size={12} color="#128b76" />
                    <Text style={styles.modernDateText}>{item.date}</Text>
                  </View>
                )}
                {item.dosage && (
                  <View style={styles.medicationContainer}>
                    <Text style={styles.medicationDetail}>
                      💊 {item.dosage}
                      {item.frequency && ` • ${item.frequency}x`}
                      {item.duration && ` • ${item.duration}`}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderBasicInfo = () => {
    if (!patientInfo && (!medicalHistory || medicalHistory.length === 0)) return null;

    const medicalRecord = medicalHistory && medicalHistory.length > 0 ? medicalHistory[0] : null;

    return (
      <LinearGradient
        colors={['#128b76', '#19b699', '#0d6e5a']}
        style={styles.patientInfoCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.patientInfoHeader}>
          <View style={styles.patientAvatarContainer}>
            <Text style={styles.patientAvatar}>
              {patientInfo?.pName?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.patientHeaderInfo}>
            <Text style={styles.patientName}>{patientInfo?.pName || 'N/A'}</Text>
            <Text style={styles.patientSubInfo}>Patient Information</Text>
          </View>
        </View>
        
        <View style={styles.patientInfoGrid}>
          <View style={styles.patientInfoItem}>
            <View style={styles.infoIconContainer}>
              <Calendar size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.infoLabel}>Age</Text>
            <Text style={styles.infoValue}>{patientInfo?.age || 'N/A'}</Text>
          </View>
          
          <View style={styles.patientInfoItem}>
            <View style={styles.infoIconContainer}>
              <User size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.infoLabel}>Gender</Text>
            <Text style={styles.infoValue}>
              {patientInfo?.gender === 1 ? 'Male' : patientInfo?.gender === 2 ? 'Female' : 'Other'}
            </Text>
          </View>
          
          {medicalRecord && medicalRecord.bloodGroup && (
            <View style={styles.patientInfoItem}>
              <View style={styles.infoIconContainer}>
                <Droplets size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.infoLabel}>Blood Group</Text>
              <Text style={styles.infoValue}>{medicalRecord.bloodGroup}</Text>
            </View>
          )}
        </View>
        
        <View style={styles.cardGlow} />
      </LinearGradient>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#128b76" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#128b76" />
          <Text style={styles.loadingText}>Loading medical history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#128b76" />
        <View style={styles.errorContainer}>
          <AlertTriangle size={48} color="#FF6B6B" />
          <Text style={styles.errorTitle}>Unable to Load</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => fetchMedicalHistory()}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#128b76" />
      
      {/* Header */}
      {/* <LinearGradient colors={['#128b76', '#0d6e5a']} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <ArrowLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Medical History</Text>
        <View style={styles.headerSpacer} />
      </LinearGradient> */}

      {/* Content */}
      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {medicalHistory && medicalHistory.length > 0 ? (
          <>
            {renderBasicInfo()}
            {medicalHistory.map((record, index) => (
              <View key={record.id || index} style={styles.recordContainer}>
                <LinearGradient 
                  colors={['#F8F9FA', '#FFFFFF']} 
                  style={styles.modernRecordHeader}
                >
                  <View style={styles.recordBadge}>
                    <Text style={styles.recordBadgeText}>{index + 1}</Text>
                  </View>
                  <View style={styles.recordHeaderContent}>
                    <Text style={styles.modernRecordTitle}>Medical History Record</Text>
                    <View style={styles.recordDateContainer}>
                      <Calendar size={14} color="#128b76" />
                      <Text style={styles.modernRecordDate}>
                        Added: {new Date(record.addedOn).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.recordAccent} />
                </LinearGradient>
                {renderSection('Diseases', FileText, record.disease, parseDataWithDates)}
                {renderSection('Food Allergies', AlertTriangle, record.foodAllergy, parseDataWithDates)}
                {renderSection('Medicine Allergies', Pill, record.medicineAllergy, parseDataWithDates)}
                {renderSection('Current Medications', Pill, record.meds, parseMedication)}
                {renderSection('Self Medications', Pill, record.selfMeds, parseMedication)}
                {renderSection('Chest Conditions', Thermometer, record.chestCondition, parseDataWithDates)}
                {renderSection('Neurological Disorders', Brain, record.neurologicalDisorder, parseDataWithDates)}
                {renderSection('Heart Problems', Heart, record.heartProblems, parseDataWithDates)}
                {renderSection('Infections', Shield, record.infections, parseDataWithDates)}
                {renderSection('Mental Health', Brain, record.mentalHealth, parseDataWithDates)}
                {renderSection('Hereditary Diseases', User, record.hereditaryDisease)}
                {renderSection('Lumps', Activity, record.lumps)}
                {renderSection('Cancer History', AlertTriangle, record.cancer)}
                {renderSection('Family Disease History', User, record.familyDisease)}

                <View style={styles.lastUpdated}>
                  <Calendar size={16} color="#666" />
                  <Text style={styles.lastUpdatedText}>
                    Last updated: {new Date(record.lastModified).toLocaleDateString()}
                  </Text>
                </View>
                {index < medicalHistory.length - 1 && <View style={styles.recordSeparator} />}
              </View>
            ))}
          </>
        ) : (
          <View style={styles.emptyContainer}>
            <FileText size={48} color="#CCCCCC" />
            <Text style={styles.emptyTitle}>No Medical History</Text>
            <Text style={styles.emptyMessage}>No medical history data found for this patient.</Text>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FFFE',
  },
  header: {
    height: HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 10 : StatusBar.currentHeight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    marginRight: 40,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerSpacer: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8FFFE',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#128b76',
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#128b76',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  sectionContent: {
    paddingLeft: 28,
  },
  conditionItem: {
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  conditionText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    marginBottom: 2,
  },
  dateText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  medicationDetail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  basicInfoGrid: {
    paddingLeft: 28,
  },
  basicInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  basicInfoLabel: {
    fontSize: 16,
    color: '#666',
    flex: 1,
  },
  basicInfoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  lastUpdated: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  lastUpdatedText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  recordHeader: {
    backgroundColor: '#F8F9FA',
    padding: 16,
    marginBottom: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#128b76',
  },
  recordTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  recordDate: {
    fontSize: 14,
    color: '#666',
  },
  recordSeparator: {
    height: 20,
    backgroundColor: '#F5F5F5',
    marginVertical: 16,
  },
  
  // Modern Patient Info Card
  patientInfoCard: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#128b76',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  patientInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  patientAvatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  patientAvatar: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  patientHeaderInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  patientSubInfo: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  patientInfoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  patientInfoItem: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    minHeight: 90,
  },
  infoIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  infoValue: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
  },
  cardGlow: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  // Modern Sections
  modernSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    overflow: 'hidden',
  },
  sectionHeaderGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  modernSectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  modernSectionContent: {
    padding: 20,
  },
  modernConditionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F8',
  },
  conditionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#128b76',
    marginTop: 6,
    marginRight: 12,
  },
  conditionDetails: {
    flex: 1,
  },
  modernConditionText: {
    fontSize: 16,
    color: '#2D3748',
    fontWeight: '600',
    marginBottom: 6,
    lineHeight: 22,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modernDateText: {
    fontSize: 14,
    color: '#128b76',
    fontWeight: '500',
    marginLeft: 6,
  },
  medicationContainer: {
    backgroundColor: '#F7FAFC',
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },

  // Modern Record Headers
  recordContainer: {
    marginBottom: 24,
  },
  modernRecordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
  },
  recordBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#128b76',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    shadowColor: '#128b76',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  recordBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  recordHeaderContent: {
    flex: 1,
  },
  modernRecordTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3748',
    marginBottom: 4,
  },
  recordDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  modernRecordDate: {
    fontSize: 14,
    color: '#128b76',
    fontWeight: '500',
    marginLeft: 6,
  },
  recordAccent: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: '#128b76',
    borderTopRightRadius: 16,
    borderBottomRightRadius: 16,
  },
});

export default MedicalHistoryScreen;
