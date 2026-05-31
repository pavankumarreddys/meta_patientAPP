import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { User, Edit2, Plus } from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import { useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

// Types
interface FamilyMember {
  id: number;
  pName: string;
  relation: string;
  age: string;
  gender: number;
  email: string | null;
  phoneNumber: string | null;
  address: string;
  addedBy: number;
  dob?: string;
  dateOfBirth?: string;
}

type FamilyMembersNavigationProp = NativeStackNavigationProp<RootStackParamList, 'FamilyMembers'>;

// Language Translations
const TRANSLATIONS = {
  English: {
    familyMembers: 'Family Members',
    addFamilyMember: 'Add Family Member',
    noFamilyMembers: 'No Family Members',
    loadingFamilyMembers: 'Loading family members...',
    relation: 'Relation',
    age: 'Age',
    gender: 'Gender',
    male: 'Male',
    female: 'Female',
    other: 'Other',
    unknown: 'Unknown',
    noPhoneNumber: 'No phone number',
    emptyStateText: 'Add your family members to manage their health profiles',
    refresh: 'Refresh',
    edit: 'Edit',
    delete: 'Delete',
    deleteFamilyMember: 'Delete Family Member',
    deleteConfirmation: 'Are you sure you want to delete {name}?',
    cancel: 'Cancel',
    deleteBtn: 'Delete',
    success: 'Success',
    familyMemberDeleted: 'Family member deleted successfully',
    error: 'Error',
    failedToLoad: 'Failed to load family members',
    failedToDelete: 'Failed to delete family member',
  },
  Telugu: {
    familyMembers: 'కుటుంబ సభ్యులు',
    addFamilyMember: 'కుటుంబ సభ్యుని జోడించండి',
    noFamilyMembers: 'కుటుంబ సభ్యులు లేరు',
    loadingFamilyMembers: 'కుటుంబ సభ్యులు లోడ్ అవుతున్నాయి...',
    relation: 'సంబంధం',
    age: 'వయస్సు',
    gender: 'లింగం',
    male: 'పురుషుడు',
    female: 'స్త్రీ',
    other: 'ఇతర',
    unknown: 'తెలియదు',
    noPhoneNumber: 'ఫోన్ నంబర్ లేదు',
    emptyStateText: 'వారి ఆరోగ్య ప్రొఫైల్‌లను నిర్వహించడానికి మీ కుటుంబ సభ్యులను జోడించండి',
    refresh: 'రిఫ్రెష్',
    edit: 'సవరించు',
    delete: 'తొలగించు',
    deleteFamilyMember: 'కుటుంబ సభ్యుని తొలగించండి',
    deleteConfirmation: 'మీరు ఖచ్చితంగా {name}ని తొలగించాలనుకుంటున్నారా?',
    cancel: 'రద్దు చేయండి',
    deleteBtn: 'తొలగించు',
    success: 'విజయం',
    familyMemberDeleted: 'కుటుంబ సభ్యుడు విజయవంతంగా తొలగించబడ్డాడు',
    error: 'లోపం',
    failedToLoad: 'కుటుంబ సభ్యులను లోడ్ చేయడంలో విఫలమైంది',
    failedToDelete: 'కుటుంబ సభ్యుని తొలగించడంలో విఫలమైంది',
  },
  Hindi: {
    familyMembers: 'परिवार के सदस्य',
    addFamilyMember: 'परिवार सदस्य जोड़ें',
    noFamilyMembers: 'कोई परिवार सदस्य नहीं',
    loadingFamilyMembers: 'परिवार सदस्य लोड हो रहे हैं...',
    relation: 'संबंध',
    age: 'उम्र',
    gender: 'लिंग',
    male: 'पुरुष',
    female: 'महिला',
    other: 'अन्य',
    unknown: 'अज्ञात',
    noPhoneNumber: 'कोई फोन नंबर नहीं',
    emptyStateText: 'अपने परिवार के सदस्यों को उनके स्वास्थ्य प्रोफाइल प्रबंधित करने के लिए जोड़ें',
    refresh: 'रिफ्रेश',
    edit: 'संपादित करें',
    delete: 'हटाएं',
    deleteFamilyMember: 'परिवार सदस्य हटाएं',
    deleteConfirmation: 'क्या आप वाकई {name} को हटाना चाहते हैं?',
    cancel: 'रद्द करें',
    deleteBtn: 'हटाएं',
    success: 'सफलता',
    familyMemberDeleted: 'परिवार सदस्य सफलतापूर्वक हटा दिया गया',
    error: 'त्रुटि',
    failedToLoad: 'परिवार सदस्य लोड करने में विफल',
    failedToDelete: 'परिवार सदस्य हटाने में विफल',
  },
  Tamil: {
    familyMembers: 'குடும்ப உறுப்பினர்கள்',
    addFamilyMember: 'குடும்ப உறுப்பினரைச் சேர்க்கவும்',
    noFamilyMembers: 'குடும்ப உறுப்பினர்கள் இல்லை',
    loadingFamilyMembers: 'குடும்ப உறுப்பினர்கள் ஏற்றப்படுகின்றனர்...',
    relation: 'உறவு',
    age: 'வயது',
    gender: 'பாலினம்',
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',
    unknown: 'தெரியவில்லை',
    noPhoneNumber: 'தொலைபேசி எண் இல்லை',
    emptyStateText: 'அவர்களின் சுகாதார சுயவிவரங்களை நிர்வகிக்க உங்கள் குடும்ப உறுப்பினர்களைச் சேர்க்கவும்',
    refresh: 'புதுப்பிப்பு',
    edit: 'திருத்து',
    delete: 'நீக்கு',
    deleteFamilyMember: 'குடும்ப உறுப்பினரை நீக்கு',
    deleteConfirmation: 'நீங்கள் {name}ஐ நிச்சயமாக நீக்க விரும்புகிறீர்களா?',
    cancel: 'ரத்து செய்',
    deleteBtn: 'நீக்கு',
    success: 'வெற்றி',
    familyMemberDeleted: 'குடும்ப உறுப்பினர் வெற்றிகரமாக நீக்கப்பட்டது',
    error: 'பிழை',
    failedToLoad: 'குடும்ப உறுப்பினர்களை ஏற்ற முடியவில்லை',
    failedToDelete: 'குடும்ப உறுப்பினரை நீக்க முடியவில்லை',
  },
  Kannada: {
    familyMembers: 'ಕುಟುಂಬ ಸದಸ್ಯರು',
    addFamilyMember: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ',
    noFamilyMembers: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಇಲ್ಲ',
    loadingFamilyMembers: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಲೋಡ್ ಆಗುತ್ತಿದ್ದಾರೆ...',
    relation: 'ಸಂಬಂಧ',
    age: 'ವಯಸ್ಸು',
    gender: 'ಲಿಂಗ',
    male: 'ಪುರುಷ',
    female: 'ಸ್ತ್ರೀ',
    other: 'ಇತರೆ',
    unknown: 'ಅಜ್ಞಾತ',
    noPhoneNumber: 'ಫೋನ್ ನಂಬರ್ ಇಲ್ಲ',
    emptyStateText: 'ಅವರ ಆರೋಗ್ಯ ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಲು ನಿಮ್ಮ ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ',
    refresh: 'ರಿಫ್ರೆಶ್',
    edit: 'ಸಂಪಾದಿಸಿ',
    delete: 'ಅಳಿಸಿ',
    deleteFamilyMember: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಅಳಿಸಿ',
    deleteConfirmation: 'ನೀವು ಖಚಿತವಾಗಿ {name} ಅನ್ನು ಅಳಿಸಲು ಬಯಸುವಿರಾ?',
    cancel: 'ರದ್ದು ಮಾಡಿ',
    deleteBtn: 'ಅಳಿಸಿ',
    success: 'ಯಶಸ್ಸು',
    familyMemberDeleted: 'ಕುಟುಂಬ ಸದಸ್ಯ ಯಶಸ್ವಿಯಾಗಿ ಅಳಿಸಲ್ಪಟ್ಟಿದೆ',
    error: 'ದೋಷ',
    failedToLoad: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    failedToDelete: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಅಳಿಸಲು ವಿಫಲವಾಗಿದೆ',
  }
};

// Helper Functions
const getInitials = (name: string): string => {
  if (!name) return '?';
  const names = name.trim().split(' ');
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
};

const getAvatarColor = (name: string): string => {
  const colors = ['#3b82f6', '#2563eb', '#1d4ed8', '#6366f1', '#8b5cf6', '#a855f7'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const getGenderText = (gender: number, language: any): string => {
  switch (gender) {
    case 1: return language.male;
    case 2: return language.female;
    case 3: return language.other;
    default: return language.unknown;
  }
};

const FamilyMembers = () => {
  const navigation = useNavigation<FamilyMembersNavigationProp>();
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
  const route = useRoute();
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  // Fetch family members
  const fetchFamilyMembers = useCallback(async () => {
    try {
      setLoading(true);
      
      if (!mainPatientId) {
        setFamilyMembers([]);
        setLoading(false);
        return;
      }

      const response = await apiRequest(`/patient/getAllFamilyMembers/${mainPatientId}`, 'GET');
      
      if (response?.message === 'success' && response?.familyMembers) {
        setFamilyMembers(response.familyMembers);
      } else {
        setFamilyMembers([]);
      }
    } catch (error) {
      console.error('Error fetching family members:', error);
      setFamilyMembers([]);
      Alert.alert(language.error, language.failedToLoad);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []); 


  useEffect(() => {
    fetchFamilyMembers();
  }, []); 

  useFocusEffect(
    React.useCallback(() => {
      fetchFamilyMembers();
    }, []) 
  );

  useEffect(() => {
    const params = route.params as any;
    if (params?.refresh) {
      fetchFamilyMembers();
      setTimeout(() => {
        navigation.setParams?.({ refresh: false } as any);
      }, 100);
    }
  }, [(route.params as any)?.refresh]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchFamilyMembers();
  };

  const handleEditMember = useCallback((member: FamilyMember) => {
    navigation.navigate('AddFamily', {
      isEdit: true,
      memberId: member.id.toString(),
      relationDisabled: true,
      familyMemberData: {
        pName: member.pName,
        age: member.age,
        gender: member.gender,
        relation: member.relation,
        email: member.email || '',
        phone: member?.phoneNumber || '',
        address: member?.address,
        dob: member.dob || member.dateOfBirth || '',
        pincode:member?.pinCode || '',
        city:member?.city || '',
        state:member?.state || '',
      }
    });
  }, [navigation]);

  // Loading State
  if (loading && !refreshing) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>{language.loadingFamilyMembers}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Add Family Member Button */}
      <TouchableOpacity
        style={styles.addButtonContainer}
        onPress={() => navigation.navigate('AddFamily')}
      >
        <LinearGradient
          colors={['#3b82f6', '#2563eb', '#1d4ed8']}
          style={styles.addButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Plus size={20} color="#fff" />
          <Text style={styles.addButtonText}>{language.addFamilyMember}</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Family Members List */}
      <ScrollView 
        style={styles.listContainer}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={familyMembers.length === 0 && styles.emptyListContainer}
      >
        {familyMembers.length === 0 ? (
          <View style={styles.emptyState}>
            <User size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateTitle}>{language.noFamilyMembers}</Text>
            <Text style={styles.emptyStateText}>{language.emptyStateText}</Text>
          </View>
        ) : (
          familyMembers.map((member) => (
            <View key={member.id} style={styles.memberCard}>
              {/* Avatar with Gradient */}
              <LinearGradient
                colors={[getAvatarColor(member.pName), '#3b82f6']}
                style={styles.avatarGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.avatarText}>
                  {getInitials(member.pName)}
                </Text>
              </LinearGradient>

              {/* Member Info */}
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{member.pName}</Text>
                <Text style={styles.memberRelation}>{member.relation}</Text>
                <View style={styles.memberDetails}>
                  {/* <Text style={styles.detailText}>
                    {language.age}: {member.age}
                  </Text> */}
                </View>
                
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => handleEditMember(member)}
                >
                  <Edit2 size={18} color="#6B7280" />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh} disabled={refreshing}>
        <Text style={styles.refreshButtonText}>
          {refreshing ? '...' : language.refresh}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  addButtonContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 14,
    gap: 8,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  listContainer: {
    flex: 1,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    paddingTop: 80,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  memberCard: {
    backgroundColor: '#f8fafc',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  memberRelation: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  memberDetails: {
    marginBottom: 2,
  },
  detailText: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
  },
  memberPhone: {
    fontSize: 12,
    color: '#6B7280',
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 6,
  },
  refreshButton: {
    margin: 16,
    padding: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#374151',
    fontWeight: '500',
    fontSize: 14,
  },
});

export default React.memo(FamilyMembers);