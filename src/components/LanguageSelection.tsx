import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../Routing/NavigationTypes';
import { apiRequest } from './Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './Store';

type LanguageSelectionNavProp = NativeStackNavigationProp<RootStackParamList, 'LanguageSelection'>;

interface Language {
  id: string;
  name: string;
  subtitle: string;
  apiValue: string;
}

const languages: Language[] = [
  {
    id: 'english',
    name: 'English',
    subtitle: 'Choose your language',
    apiValue: 'English'
  },
  {
    id: 'telugu',
    name: 'తెలుగు',
    subtitle: 'మీ భాష ఎంచుకోండి',
    apiValue: 'Telugu'
  },
  {
    id: 'hindi',
    name: 'हिंदी',
    subtitle: 'अपनी भाषा चुनें',
    apiValue: 'Hindi'
  },
  {
    id: 'tamil',
    name: 'தமிழ்',
    subtitle: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
    apiValue: 'Tamil'
  },
  {
    id: 'kannada',
    name: 'ಕನ್ನಡ',
    subtitle: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಮಾಡಿ',
    apiValue: 'Kannada'
  },
];

const LanguageSelectionScreen: React.FC = () => {
  const navigation = useNavigation<LanguageSelectionNavProp>();
  const route = useRoute();
   const selectedUserLanguage = useSelector((s: RootState) => s.selectedLanguage);
const [selectedLanguage, setSelectedLanguage] = useState<string>(
  selectedUserLanguage
    ? selectedUserLanguage.toLowerCase()
    : 'english'
);

  // const [selectedLanguage, setSelectedLanguage] = useState<string>(selectedUserLanguage);

  const [isLoading, setIsLoading] = useState(false);
const dispatch = useDispatch();
  const isFromSidebar = route.params?.fromSidebar || false;

const isNewUser = useSelector((state: RootState) => state.isNewUser);
  const handleLanguageSelect = (languageId: string) => {
    setSelectedLanguage(languageId);
  };
const patientId = useSelector((state: RootState) => state.patientId);
  const updateLanguagePreference = async () => {
    try {
      if (!patientId) {
        Alert.alert('Error', 'Patient ID not found');
        return false;
      }

      const selectedLang = languages.find(lang => lang.id === selectedLanguage);
      if (!selectedLang) return false;

      const response = await apiRequest(
        `/patient/updateLanguage/${patientId}`,
        'PUT',
        { selected_language: selectedLang.apiValue }
      );


      return response?.success !== false;
    } catch (error) {
      console.error('Language update error:', error);
      return false;
    }
  };

  const handleContinue = async () => {
    if (isLoading) return;
    
    setIsLoading(true);

    try {
      // Update language preference
      const success = await updateLanguagePreference();
      
      if (success) {
       dispatch({
  type: 'SelectedLanguage',
  payload: selectedLanguage
    ? selectedLanguage.trim().toLowerCase().replace(/^\w/, c => c.toUpperCase())
    : selectedLanguage,
});
        
        if (isFromSidebar) {
          navigation.goBack();
        } else {
          // For new users, navigate to ProfileSetup after language selection
          
          if (isNewUser === true) { // Compare with boolean true, not string "true"
          navigation.navigate('ProfileSetup', {
            isNewUser: true
            });
          } else {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Dashboard' }],
            });
          }
        }
      } else {
        Alert.alert('Error', 'Failed to update language preference');
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

useEffect(() => {
  if (selectedUserLanguage) {
    setSelectedLanguage(selectedUserLanguage.toLowerCase());
  }
}, [selectedUserLanguage]);


  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleGoBack} style={styles.backButton}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Language</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.languageList}>
          {languages.map((language) => (
            <TouchableOpacity
              key={language.id}
              style={[
                styles.languageOption,
                selectedLanguage === language.id && styles.selectedLanguageOption,
              ]}
              onPress={() => handleLanguageSelect(language.id)}
              activeOpacity={0.8}
            >
              <View style={styles.languageContent}>
                <Text style={styles.languageName}>{language.name}</Text>
                <Text style={styles.languageSubtitle}>{language.subtitle}</Text>
              </View>
              {selectedLanguage === language.id && (
                <Text style={styles.checkMark}>✓</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueButton, isLoading && styles.buttonDisabled]}
          onPress={handleContinue}
          activeOpacity={0.9}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.continueButtonText}>Continue</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 8,
  },
  backArrow: {
    fontSize: 20,
    color: '#374151',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  languageList: {
    paddingBottom: 24,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedLanguageOption: {
    backgroundColor: '#E3F2FD',
    borderColor: '#2196F3',
    borderWidth: 2,
  },
  languageContent: {
    flex: 1,
  },
  languageName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  languageSubtitle: {
    fontSize: 14,
    color: '#666666',
  },
  checkMark: {
    fontSize: 18,
    color: '#2196F3',
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 34 : 24,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  continueButton: {
    backgroundColor: '#20D9B6',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LanguageSelectionScreen;