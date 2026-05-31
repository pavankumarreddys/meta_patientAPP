import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  StatusBar,
  ListRenderItemInfo,
  ActivityIndicator,
  RefreshControl,
  Keyboard,
} from 'react-native';
import {
  Search,
  Stethoscope,
  Baby,
  Heart,
  Brain,
  Bone,
  Shield,
  User,
  Ear,
  Eye,
  Smile,
  Activity as ActivityIcon,
  Wind,
  Plus,
  Droplets,
  Zap,
  TestTube,
  Syringe,
  Utensils,
  MessageCircle,
  Microscope,
} from 'lucide-react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Footer from '../Layout/Footer';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiRequest, fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

// Types
type Nav = NativeStackNavigationProp<RootStackParamList, 'ChooseSpecialization'>;

type Spec = {
  id: string;
  name: string;
  icon: keyof typeof iconComponents;
  bgColor: string;
  iconColor: string;
};

type Department = {
  name: string;
  _id?: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type ApiResponse = {
  departments: Department[];
  message: string;
};

// Language Translations
const TRANSLATIONS = {
  English: {
    // Search & Header
    searchSpecializations: 'Search specializations...',
    searchSpecializationsButton: 'Search Specializations',
    selectSpecialization: 'Select the medical specialization you need',
    
    // Status Messages
    loadingSpecializations: 'Loading specializations...',
    noSpecializations: 'No specializations available',
    failedToLoad: 'Failed to load specializations',
    failedToLoadFromServer: 'Failed to load specializations from server',
    noSpecializationsFound: 'No specializations found',
    someDataNotCurrent: 'Some data may not be current',
    
    // Buttons
    retry: 'Retry',
    goBack: 'Go Back',
    clearSearch: 'Clear Search',
    
    // Error Messages
    networkError: 'Network error. Please check your connection.',
    serverError: 'Server error. Please try again later.',
    unknownError: 'An unknown error occurred.',
  },
  Telugu: {
    // Search & Header
    searchSpecializations: 'స్పెషాలిటీలను వెతకండి...',
    searchSpecializationsButton: 'స్పెషాలిటీలను వెతకండి',
    selectSpecialization: 'మీకు అవసరమైన వైద్య స్పెషాలిటీని ఎంచుకోండి',
    
    // Status Messages
    loadingSpecializations: 'స్పెషాలిటీలు లోడ్ అవుతున్నాయి...',
    noSpecializations: 'స్పెషాలిటీలు అందుబాటులో లేవు',
    failedToLoad: 'స్పెషాలిటీలు లోడ్ చేయడంలో విఫలమైంది',
    failedToLoadFromServer: 'సర్వర్ నుండి స్పెషాలిటీలు లోడ్ చేయడంలో విఫలమైంది',
    noSpecializationsFound: 'స్పెషాలిటీలు కనుగొనబడలేదు',
    someDataNotCurrent: 'కొన్ని డేటా ప్రస్తుతం లేకపోవచ్చు',
    
    // Buttons
    retry: 'మళ్లీ ప్రయత్నించండి',
    goBack: 'వెనక్కి వెళ్లండి',
    clearSearch: 'శోధనను తొలగించండి',
    
    // Error Messages
    networkError: 'నెట్‌వర్క్ లోపం. దయచేసి మీ కనెక్షన్‌ని తనిఖీ చేయండి.',
    serverError: 'సర్వర్ లోపం. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.',
    unknownError: 'తెలియని లోపం సంభవించింది.',
  },
  Hindi: {
    // Search & Header
    searchSpecializations: 'विशेषज्ञता खोजें...',
    searchSpecializationsButton: 'विशेषज्ञता खोजें',
    selectSpecialization: 'आवश्यक चिकित्सा विशेषज्ञता चुनें',
    
    // Status Messages
    loadingSpecializations: 'विशेषज्ञता लोड हो रही है...',
    noSpecializations: 'कोई विशेषज्ञता उपलब्ध नहीं',
    failedToLoad: 'विशेषज्ञता लोड करने में विफल',
    failedToLoadFromServer: 'सर्वर से विशेषज्ञता लोड करने में विफल',
    noSpecializationsFound: 'कोई विशेषज्ञता नहीं मिली',
    someDataNotCurrent: 'कुछ डेटा वर्तमान नहीं हो सकता है',
    
    // Buttons
    retry: 'पुनः प्रयास करें',
    goBack: 'वापस जाएं',
    clearSearch: 'खोज साफ करें',
    
    // Error Messages
    networkError: 'नेटवर्क त्रुटि। कृपया अपना कनेक्शन जांचें।',
    serverError: 'सर्वर त्रुटि। कृपया बाद में पुनः प्रयास करें।',
    unknownError: 'एक अज्ञात त्रुटि हुई।',
  },
  Tamil: {
    // Search & Header
    searchSpecializations: 'நிபுணத்துவங்களைத் தேடு...',
    searchSpecializationsButton: 'நிபுணத்துவங்களைத் தேடு',
    selectSpecialization: 'உங்களுக்குத் தேவையான மருத்துவ நிபுணத்துவத்தைத் தேர்ந்தெடுக்கவும்',
    
    // Status Messages
    loadingSpecializations: 'நிபுணத்துவங்கள் ஏற்றப்படுகின்றன...',
    noSpecializations: 'நிபுணத்துவங்கள் இல்லை',
    failedToLoad: 'நிபுணத்துவங்களை ஏற்ற முடியவில்லை',
    failedToLoadFromServer: 'சேவையகத்திலிருந்து நிபுணத்துவங்களை ஏற்ற முடியவில்லை',
    noSpecializationsFound: 'நிபுணத்துவங்கள் கிடைக்கவில்லை',
    someDataNotCurrent: 'சில தரவுகள் தற்போதையதாக இல்லாமல் இருக்கலாம்',
    
    // Buttons
    retry: 'மீண்டும் முயற்சிக்கவும்',
    goBack: 'திரும்பிச் செல்லவும்',
    clearSearch: 'தேடலை அழிக்கவும்',
    
    // Error Messages
    networkError: 'பிணையப் பிழை. தயவுசெய்து உங்கள் இணைப்பைச் சரிபார்க்கவும்.',
    serverError: 'சேவையகப் பிழை. தயவுசெய்து பின்னர் மீண்டும் முயற்சிக்கவும்.',
    unknownError: 'அறியப்படாத பிழை ஏற்பட்டது.',
  },
  Kannada: {
    // Search & Header
    searchSpecializations: 'ವಿಶೇಷತೆಗಳನ್ನು ಹುಡುಕಿ...',
    searchSpecializationsButton: 'ವಿಶೇಷತೆಗಳನ್ನು ಹುಡುಕಿ',
    selectSpecialization: 'ನಿಮಗೆ ಅಗತ್ಯವಿರುವ ವೈದ್ಯಕೀಯ ವಿಶೇಷತೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    
    // Status Messages
    loadingSpecializations: 'ವಿಶೇಷತೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    noSpecializations: 'ವಿಶೇಷತೆಗಳು ಲಭ್ಯವಿಲ್ಲ',
    failedToLoad: 'ವಿಶೇಷತೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    failedToLoadFromServer: 'ಸರ್ವರ್ನಿಂದ ವಿಶೇಷತೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    noSpecializationsFound: 'ವಿಶೇಷತೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    someDataNotCurrent: 'ಕೆಲವು ಡೇಟಾ ಪ್ರಸ್ತುತ ಇಲ್ಲದಿರಬಹುದು',
    
    // Buttons
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    goBack: 'ಹಿಂದೆ ಹೋಗಿ',
    clearSearch: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ',
    
    // Error Messages
    networkError: 'ನೆಟ್‌ವರ್ಕ್ ದೋಷ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ.',
    serverError: 'ಸರ್ವರ್ ದೋಷ. ದಯವಿಟ್ಟು ನಂತರ ಮರುಪ್ರಯತ್ನಿಸಿ.',
    unknownError: 'ಅಜ್ಞಾತ ದೋಷ ಸಂಭವಿಸಿದೆ.',
  }
};

// Icon Components
const iconComponents = {
  Stethoscope,
  Baby,
  Heart,
  Brain,
  Bone,
  Shield,
  User,
  Ear,
  Eye,
  Smile,
  Activity: ActivityIcon,
  Wind,
  Plus,
  Droplets,
  Zap,
  TestTube,
  Syringe,
  Utensils,
  MessageCircle,
  Microscope,
};

// Helper Functions
const getIconForDepartment = (departmentName: string): keyof typeof iconComponents => {
  const name = departmentName?.toLowerCase() || '';
  
  const iconMap: { [key: string]: keyof typeof iconComponents } = {
    'pediatr': 'Baby', 'child': 'Baby',
    'cardio': 'Heart', 'heart': 'Heart',
    'neuro': 'Brain',
    'ortho': 'Bone', 'bone': 'Bone',
    'dermato': 'Shield', 'skin': 'Shield',
    'gyneco': 'User',
    'ent': 'Ear', 'ear': 'Ear', 'nose': 'Ear', 'throat': 'Ear',
    'ophthal': 'Eye', 'eye': 'Eye',
    'dent': 'Smile', 'dental': 'Smile',
    'psych': 'Brain',
    'pulmon': 'Wind', 'lung': 'Wind', 'respir': 'Wind',
    'gastro': 'Plus', 'stomach': 'Plus', 'digest': 'Plus',
    'nephro': 'Droplets', 'kidney': 'Droplets',
    'uro': 'Activity',
    'endocrin': 'TestTube', 'hormone': 'TestTube',
    'rheumat': 'User',
    'onco': 'Heart', 'cancer': 'Heart',
    'hemat': 'TestTube', 'blood': 'TestTube',
    'radio': 'Zap',
    'patho': 'Microscope',
    'anesthes': 'Syringe',
    'physio': 'Activity', 'therapy': 'Activity',
    'diet': 'Utensils', 'nutrition': 'Utensils',
    'speech': 'MessageCircle',
  };

  for (const [key, icon] of Object.entries(iconMap)) {
    if (name.includes(key)) return icon;
  }
  
  return 'Stethoscope';
};

const getColorForIndex = (index: number): { bgColor: string; iconColor: string } => {
  const colorPairs = [
    { bgColor: '#dbeafe', iconColor: '#1e40af' },
    { bgColor: '#d1fae5', iconColor: '#065f46' },
    { bgColor: '#fecdd3', iconColor: '#be123c' },
    { bgColor: '#e9d5ff', iconColor: '#7e22ce' },
    { bgColor: '#fed7aa', iconColor: '#ea580c' },
    { bgColor: '#fbcfe8', iconColor: '#be185d' },
    { bgColor: '#fde68a', iconColor: '#d97706' },
    { bgColor: '#a5f3fc', iconColor: '#0e7490' },
    { bgColor: '#bbf7d0', iconColor: '#15803d' },
    { bgColor: '#d9f99d', iconColor: '#3f6212' },
    { bgColor: '#fef08a', iconColor: '#ca8a04' },
    { bgColor: '#e5e7eb', iconColor: '#374151' },
  ];
  
  return colorPairs[index % colorPairs.length];
};

const generateId = (name: string, index: number): string => {
  return name.toLowerCase().replace(/\s+/g, '_') + '_' + index;
};

// Components
const SearchButton: React.FC<{ onPress: () => void; language: string }> = ({ onPress, language }) => {
  const currentlanguage = TRANSLATIONS[language as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;
  
  return (
    <TouchableOpacity style={styles.searchButton} onPress={onPress}>
      <View style={[styles.iconContainer, { backgroundColor: '#dbeafe' }]}>
        <Search size={28} color="#1e40af" />
      </View>
      <Text style={styles.searchButtonText}>{currentlanguage.searchSpecializationsButton}</Text>
    </TouchableOpacity>
  );
};

const SearchHeader: React.FC<{
  search: string;
  onSearchChange: (text: string) => void;
  searchInputRef: React.RefObject<TextInput>;
  language: string;
}> = ({ search, onSearchChange, searchInputRef, language }) => {
  const currentlanguage = TRANSLATIONS[language as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;
  
  return (
    <View style={styles.searchContainer}>
      <Search size={20} color="#6b7280" style={styles.searchIcon} />
      <TextInput
        ref={searchInputRef}
        style={styles.searchInput}
        placeholder={currentlanguage.searchSpecializations}
        placeholderTextColor="#9ca3af"
        value={search}
        onChangeText={onSearchChange}
        returnKeyType="search"
      />
    </View>
  );
};

const SpecializationCard: React.FC<{
  item: Spec;
  onPress: (item: Spec) => void;
}> = ({ item, onPress }) => {
  const IconComponent = iconComponents[item.icon];
  
  return (
    <TouchableOpacity style={styles.card} onPress={() => onPress(item)}>
      <View style={[styles.iconContainer, { backgroundColor: item.bgColor }]}>
        {IconComponent && (
          <IconComponent size={28} color={item.iconColor} strokeWidth={2} />
        )}
      </View>
      <Text style={styles.cardText} numberOfLines={2}>
        {item.name}
      </Text>
    </TouchableOpacity>
  );
};

export default function ChooseSpecialization() {
  const navigation = useNavigation<Nav>();
  const [search, setSearch] = useState('');
  const [departments, setDepartments] = useState<Spec[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
   const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);
  // Refs
  const flatListRef = useRef<FlatList>(null);
  const searchInputRef = useRef<TextInput>(null);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 300);

      return () => clearTimeout(timer);
    }, [])
  );
 
  const transformDepartments = useCallback((data: Department[]): Spec[] => {
    if (!Array.isArray(data)) {
      return [];
    }

    return data.map((dept, index) => {
      const id = dept._id || generateId(dept.name, index);
      const colors = getColorForIndex(index);
      
      return {
        id,
        name: dept.name,
        icon: getIconForDepartment(dept.name),
        bgColor: colors.bgColor,
        iconColor: colors.iconColor,
      };
    });
  }, []);

  // API call - only sets departments if API call is successful
  const fetchDepartments = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);

      const response = await apiRequest('/user/getAllDepartments', 'GET');

      if (response?.message === 'success' && Array.isArray(response?.departments)) {
        const transformed = transformDepartments(response.departments);
        setDepartments(transformed);
      } else if (response?.departments && Array.isArray(response.departments)) {
        const transformed = transformDepartments(response.departments);
        setDepartments(transformed);
      } else {
        const msg = response?.message || language.failedToLoad;
        setError(msg);
        // Don't set any departments - keep empty array
        setDepartments([]);
      }
    } catch (err: any) {
      console.error('Error fetching departments:', err);
      const errorMsg = err.message || language.failedToLoad;
      setError(errorMsg);
      // Don't set any departments - keep empty array
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  }, [transformDepartments, language]);

  // Effects
  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        setRefreshing(true);
        await fetchDepartments();
        if (active) setRefreshing(false);
      })();
      return () => { active = false; };
    }, [fetchDepartments])
  );

  // Handlers
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDepartments();
    setRefreshing(false);
  }, [fetchDepartments]);

  const handlePress = useCallback((item: Spec) => {
    navigation.navigate('FindDoctors', {
      specialization: item.name,
    });
  }, [navigation]);

  const handleSearchButtonPress = useCallback(() => {
    // Scroll to top first
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    
    // Then focus the search input and open keyboard after a small delay
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 300);
  }, []);

  const clearSearch = useCallback(() => {
    setSearch('');
    Keyboard.dismiss();
  }, []);

  // Data processing - only use API data
  const filteredData = useMemo(() => 
    departments.filter(s => s.name.toLowerCase().includes(search.toLowerCase())),
    [departments, search]
  );

  const keyExtractor = useCallback((item: Spec) => item.id, []);

  const renderSpecializationCard = useCallback(
    ({ item }: ListRenderItemInfo<Spec>) => (
      <SpecializationCard item={item} onPress={handlePress} />
    ),
    [handlePress]
  );

  // Loading State - show only when loading and no data exists
  if (loading && !refreshing && departments.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>{language.loadingSpecializations}</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error State - show only when error and no data exists
  if (error && departments.length === 0 && !loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{language.failedToLoad}</Text>
          <Text style={styles.errorSubtext}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchDepartments}>
            <Text style={styles.retryButtonText}>{language.retry}</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.retryButton, styles.secondaryButton]} 
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.retryButtonText}>{language.goBack}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Search Header */}
      <SearchHeader 
        search={search}
        onSearchChange={setSearch}
        searchInputRef={searchInputRef}
        language={effectiveLanguage}
      />

      {/* Subtitle */}
      <Text style={styles.subtitle}>{language.selectSpecialization}</Text>

      {/* Warning Banner - only show if we have some data but there was an error */}
      {error && departments.length > 0 && (
        <View style={styles.warningContainer}>
          <Text style={styles.warningText}>{language.someDataNotCurrent}: {error}</Text>
        </View>
      )}

      {/* Specializations Grid */}
      <FlatList
        ref={flatListRef}
        data={search ? filteredData : departments}
        keyExtractor={keyExtractor}
        numColumns={3}
        contentContainerStyle={[
          styles.gridContainer,
          departments.length === 0 && !loading && styles.emptyGridContainer
        ]}
        showsVerticalScrollIndicator={false}
        renderItem={renderSpecializationCard}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListFooterComponent={
          departments.length > 0 ? (
            <SearchButton onPress={handleSearchButtonPress} language={effectiveLanguage} />
          ) : null
        }
        ListEmptyComponent={
          !loading && departments.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{language.noSpecializations}</Text>
              <Text style={styles.emptySubtext}>
                {error ? language.failedToLoadFromServer : language.noSpecializationsFound}
              </Text>
              <TouchableOpacity style={styles.retryButton} onPress={fetchDepartments}>
                <Text style={styles.retryButtonText}>{language.retry}</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />

      {/* Footer Navigation */}
      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    padding: 0,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 24,
  },
  gridContainer: {
    paddingHorizontal: 8,
    paddingBottom: 120,
  },
  emptyGridContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 8,
    marginBottom: 32,
    maxWidth: '30%',
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 18,
  },
  searchButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginVertical: 24,
    paddingVertical: 24,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
    borderRadius: 16,
    backgroundColor: '#fefefe',
  },
  searchButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginTop: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  warningContainer: {
    backgroundColor: '#fef3c7',
    padding: 12,
    marginHorizontal: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  warningText: {
    fontSize: 14,
    color: '#92400e',
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 18,
    color: '#374151',
    marginBottom: 8,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  clearSearchText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#6b7280',
    marginTop: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});