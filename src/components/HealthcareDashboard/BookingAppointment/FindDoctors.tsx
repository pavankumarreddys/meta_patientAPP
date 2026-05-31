import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, FlatList, TextInput, ActivityIndicator } from 'react-native';
import { ChevronLeft, Search, Filter } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../../Auth/Auth';
import LinearGradient from 'react-native-linear-gradient';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'FindDoctors'>;

interface Doctor {
  id: string;
  name: string;
  specialization: string;
  hospital: string;
  rating: number;
  experience: string;
  location: string;
  availability: string;
  phoneNo: string | null;
  email: string;
  hospitalID: number;
  doctorID: number;
}

interface RouteParams {
  specialization: string;
}

interface ApiDoctor {
  id: number;
  firstName: string;
  lastName: string | null;
  email: string;
  phoneNo: string | null;
  hospitalID: number;
  departmentID: number;
  departmentName: string;
}

// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    findDoctors: 'Find Doctors',
    specialization: 'Specialization',
    
    // Search & Filters
    searchPlaceholder: 'Search doctors by Doctor Name ',
    sortBy: 'Sort by',
    rating: 'Rating',
    name: 'Name',
    
    // Results
    doctorsFound: 'doctors found in',
    noDoctorsFound: 'No doctors found',
    adjustSearch: 'Try adjusting your search terms',
    noDoctorsInDepartment: 'No doctors available in this department',
    
    // Status Messages
    loadingDoctors: 'Loading doctors...',
    failedToLoad: 'Failed to load doctors',
    
    // Buttons
    retry: 'Retry',
    clearSearch: 'Clear Search',
    goBack: 'Go Back',
    
    // Doctor Info
    yearsExperience: 'years experience',
    nextAvailable: 'Next available:',
    today: 'Today',
    
    // Contact
    phone: 'Phone',
    email: 'Email',
  },
  Telugu: {
    // Header & Titles
    findDoctors: 'డాక్టర్లను కనుగొనండి',
    specialization: 'స్పెషాలిటీ',
    
    // Search & Filters
    searchPlaceholder: 'పేరు లేదా స్పెషాలిటీ ద్వారా డాక్టర్లను వెతకండి',
    sortBy: 'ద్వారా క్రమబద్ధీకరించు',
    rating: 'రేటింగ్',
    name: 'పేరు',
    
    // Results
    doctorsFound: 'డాక్టర్లు కనుగొనబడ్డారు',
    noDoctorsFound: 'డాక్టర్లు కనుగొనబడలేదు',
    adjustSearch: 'మీ శోధన పదాలను సర్దుబాటు చేయండి',
    noDoctorsInDepartment: 'ఈ విభాగంలో డాక్టర్లు అందుబాటులో లేరు',
    
    // Status Messages
    loadingDoctors: 'డాక్టర్లు లోడ్ అవుతున్నారు...',
    failedToLoad: 'డాక్టర్లను లోడ్ చేయడంలో విఫలమైంది',
    
    // Buttons
    retry: 'మళ్లీ ప్రయత్నించండి',
    clearSearch: 'శోధనను తొలగించండి',
    goBack: 'వెనక్కి వెళ్లండి',
    
    // Doctor Info
    yearsExperience: 'సంవత్సరాల అనుభవం',
    nextAvailable: 'తదుపరి అందుబాటు:',
    today: 'ఈరోజు',
    
    // Contact
    phone: 'ఫోన్',
    email: 'ఇమెయిల్',
  },
  Hindi: {
    // Header & Titles
    findDoctors: 'डॉक्टर ढूंढें',
    specialization: 'विशेषज्ञता',
    
    // Search & Filters
    searchPlaceholder: 'नाम या विशेषज्ञता से डॉक्टर खोजें',
    sortBy: 'क्रमबद्ध करें',
    rating: 'रेटिंग',
    name: 'नाम',
    
    // Results
    doctorsFound: 'डॉक्टर मिले',
    noDoctorsFound: 'कोई डॉक्टर नहीं मिले',
    adjustSearch: 'अपनी खोज शर्तों को समायोजित करें',
    noDoctorsInDepartment: 'इस विभाग में कोई डॉक्टर उपलब्ध नहीं',
    
    // Status Messages
    loadingDoctors: 'डॉक्टर लोड हो रहे हैं...',
    failedToLoad: 'डॉक्टर लोड करने में विफल',
    
    // Buttons
    retry: 'पुनः प्रयास करें',
    clearSearch: 'खोज साफ करें',
    goBack: 'वापस जाएं',
    
    // Doctor Info
    yearsExperience: 'साल का अनुभव',
    nextAvailable: 'अगली उपलब्धता:',
    today: 'आज',
    
    // Contact
    phone: 'फोन',
    email: 'ईमेल',
  },
  Tamil: {
    // Header & Titles
    findDoctors: 'மருத்துவர்களைக் கண்டறியவும்',
    specialization: 'நிபுணத்துவம்',
    
    // Search & Filters
    searchPlaceholder: 'பெயர் அல்லது நிபுணத்துவம் மூலம் மருத்துவர்களைத் தேடுங்கள்',
    sortBy: 'வரிசைப்படுத்து',
    rating: 'மதிப்பீடு',
    name: 'பெயர்',
    
    // Results
    doctorsFound: 'மருத்துவர்கள் கிடைத்தனர்',
    noDoctorsFound: 'மருத்துவர்கள் கிடைக்கவில்லை',
    adjustSearch: 'உங்கள் தேடல் சொற்களை சரிசெய்யவும்',
    noDoctorsInDepartment: 'இந்தத் துறையில் மருத்துவர்கள் இல்லை',
    
    // Status Messages
    loadingDoctors: 'மருத்துவர்கள் ஏற்றப்படுகிறார்கள்...',
    failedToLoad: 'மருத்துவர்களை ஏற்ற முடியவில்லை',
    
    // Buttons
    retry: 'மீண்டும் முயற்சிக்கவும்',
    clearSearch: 'தேடலை அழிக்கவும்',
    goBack: 'திரும்பிச் செல்லவும்',
    
    // Doctor Info
    yearsExperience: 'ஆண்டுகள் அனுபவம்',
    nextAvailable: 'அடுத்த கிடைக்கும் நேரம்:',
    today: 'இன்று',
    
    // Contact
    phone: 'தொலைபேசி',
    email: 'மின்னஞ்சல்',
  },
  Kannada: {
    // Header & Titles
    findDoctors: 'ಡಾಕ್ಟರ್‌ಗಳನ್ನು ಹುಡುಕಿ',
    specialization: 'ವಿಶೇಷತೆ',
    
    // Search & Filters
    searchPlaceholder: 'ಹೆಸರು ಅಥವಾ ವಿಶೇಷತೆಯಿಂದ ಡಾಕ್ಟರ್‌ಗಳನ್ನು ಹುಡುಕಿ',
    sortBy: 'ವಿಂಗಡಿಸು',
    rating: 'ರೇಟಿಂಗ್',
    name: 'ಹೆಸರು',
    
    // Results
    doctorsFound: 'ಡಾಕ್ಟರ್‌ಗಳು ಕಂಡುಬಂದಿದೆ',
    noDoctorsFound: 'ಡಾಕ್ಟರ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    adjustSearch: 'ನಿಮ್ಮ ಹುಡುಕಾಟ ಪದಗಳನ್ನು ಸರಿಹೊಂದಿಸಿ',
    noDoctorsInDepartment: 'ಈ ವಿಭಾಗದಲ್ಲಿ ಡಾಕ್ಟರ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ',
    
    // Status Messages
    loadingDoctors: 'ಡಾಕ್ಟರ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    failedToLoad: 'ಡಾಕ್ಟರ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    
    // Buttons
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    clearSearch: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ',
    goBack: 'ಹಿಂದೆ ಹೋಗಿ',
    
    // Doctor Info
    yearsExperience: 'ವರ್ಷಗಳ ಅನುಭವ',
    nextAvailable: 'ಮುಂದಿನ ಲಭ್ಯತೆ:',
    today: 'ಇಂದು',
    
    // Contact
    phone: 'ಫೋನ್',
    email: 'ಇಮೇಲ್',
  }
};

export default function FindDoctors() {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const { specialization = 'General Physician' } = route.params as RouteParams;

  const [searchText, setSearchText] = useState('');
  const [sortBy, setSortBy] = useState('Rating');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
   const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
 
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  // Helper Functions
  const getInitials = (name: string): string => {
    // Remove "Dr." prefix and any extra spaces
    const cleanName = name.replace(/^Dr\.\s*/i, '').trim();

    // Split into words
    const words = cleanName.split(' ').filter(word => word.length > 0);

    if (words.length === 0) {
      return 'DR'; // Fallback
    } else if (words.length === 1) {
      // Only one name - take first 2 letters
      return words[0].substring(0, 2).toUpperCase();
    } else {
      // Multiple names - take first letter of first and last name
      const firstInitial = words[0].charAt(0);
      const lastInitial = words[words.length - 1].charAt(0);
      return (firstInitial + lastInitial).toUpperCase();
    }
  };

  const getHospitalName = (hospitalID: number): string => {
    return `Hospital ID: ${hospitalID}`;
  };

  const getLocation = (hospitalID: number): string => {
    return `Location for Hospital ${hospitalID}`;
  };

  // Transform API doctor data to app doctor format
  const transformDoctorData = (apiDoctor: ApiDoctor): Doctor => {
    const fullName = apiDoctor.lastName 
      ? `${apiDoctor.firstName} ${apiDoctor.lastName}`
      : apiDoctor.firstName;

    const experienceYears = (apiDoctor.id % 20) + 1;
    const rating = 3.5 + (apiDoctor.id % 15) / 10;
    
    const availableHours = [9, 10, 11, 14, 15, 16];
    const randomHour = availableHours[apiDoctor.id % availableHours.length];
    const period = randomHour < 12 ? 'AM' : 'PM';
    const displayHour = randomHour > 12 ? randomHour - 12 : randomHour;

    return {
      id: apiDoctor.id.toString(),
      name: `Dr. ${fullName}`,
      specialization: apiDoctor.departmentName || specialization,
      hospital: getHospitalName(apiDoctor.hospitalID),
      rating: parseFloat(rating.toFixed(1)),
      experience: `${experienceYears} ${language.yearsExperience}`,
      location: getLocation(apiDoctor.hospitalID),
      availability: `${language.nextAvailable} ${language.today} ${displayHour}:00 ${period}`,
      phoneNo: apiDoctor.phoneNo,
      email: apiDoctor.email,
      hospitalID: apiDoctor.hospitalID,
      doctorID: apiDoctor.id,
    };
  };

  // Fetch doctors by department
  const fetchDoctorsByDepartment = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiRequest(`/user/getDoctorsByDepartmentID/${specialization}`, 'GET');
      if (response && response?.doctors && Array.isArray(response?.doctors)) {

        // Transform all doctors data
        const transformedDoctors = response?.doctors.map((doctor: ApiDoctor) =>
          transformDoctorData(doctor)
        );

        // Store the IDs for debugging

        setDoctors(transformedDoctors);
        setFilteredDoctors(transformedDoctors);
      } else {
        throw new Error('Invalid response format from server - doctors array not found');
      }
    } catch (err: any) {
      console.error('Error fetching doctors:', err);
      setError(language.failedToLoad);
      setDoctors([]);
      setFilteredDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorsByDepartment();
  }, [specialization]);

  // Filter doctors based on search text
  useEffect(() => {
    if (searchText.trim() === '') {
      setFilteredDoctors(doctors);
    } else {
      const filtered = doctors.filter(doctor =>
        doctor.name.toLowerCase().includes(searchText.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(searchText.toLowerCase()) ||
        doctor.hospital.toLowerCase().includes(searchText.toLowerCase()) ||
        doctor.location.toLowerCase().includes(searchText.toLowerCase())
      );
      setFilteredDoctors(filtered);
    }
  }, [searchText, doctors]);

  const navigateToDoctorProfile = (doctor: Doctor) => {

    navigation.navigate('DoctorProfile', {
      doctorId: doctor.doctorID,
      hospitalId: doctor.hospitalID, 
      doctorName: doctor.name,
      specializationName: doctor.specialization,
      doctorData: doctor,
    });
  };

  const handleSortPress = () => {
    setSortBy(current => current === language.rating ? language.name : language.rating);
  };

  const renderDoctorItem = ({ item }: { item: Doctor }) => (
    <TouchableOpacity style={styles.doctorCard} onPress={() => navigateToDoctorProfile(item)}>
      <View style={styles.doctorCardContent}>
        {/* Glossy Gradient Avatar */}
        <View style={styles.avatarContainer}>
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']} // Teal gradient matching your app theme
            style={styles.avatarGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Text style={styles.avatarText}>
              {getInitials(item.name)}
            </Text>
          </LinearGradient>
        </View>

        <View style={styles.doctorInfo}>
          <Text style={styles.doctorName}>{item.name}</Text>
          <Text style={styles.doctorSpecialization}>{item.specialization}</Text>
          {/* <Text style={styles.hospitalName}>{item.hospital}</Text> */}

          {/* Display actual phone number if available */}
          {/* {item.phoneNo && (
            <Text style={styles.phoneText}>📞 {item.phoneNo}</Text>
          )} */}

          {/* Display email */}
          {/* <Text style={styles.emailText}>✉️ {item.email}</Text> */}

          {/* Debug info - you can remove this in production */}
          {/* <Text style={styles.debugText}>Doctor ID: {item.doctorID} | Hospital ID: {item.hospitalID}</Text> */}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>{language.loadingDoctors}</Text>
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchDoctorsByDepartment}>
            <Text style={styles.retryButtonText}>{language.retry}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (filteredDoctors.length === 0) {
      return (
        <View style={styles.centerContainer}>
          <Text style={styles.noDoctorsText}>{language.noDoctorsFound}</Text>
          <Text style={styles.noDoctorsSubText}>
            {searchText ? language.adjustSearch : language.noDoctorsInDepartment}
          </Text>
          {searchText && (
            <TouchableOpacity style={styles.clearButton} onPress={() => setSearchText('')}>
              <Text style={styles.clearButtonText}>{language.clearSearch}</Text>
            </TouchableOpacity>
          )}
        </View>
      );
    }

    return (
      <FlatList
        data={filteredDoctors}
        renderItem={renderDoctorItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.title}>{language.findDoctors}</Text>
          <Text style={styles.specializationTitle}>{specialization}</Text>
        </View>
        {/* <TouchableOpacity style={styles.filterButton}>
          <Filter size={24} color="#111827" />
        </TouchableOpacity> */}
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#9ca3af" />
          <TextInput
            style={styles.searchInput}
            placeholder={language.searchPlaceholder}
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#9ca3af"
          />
        </View>
      </View>

      {/* Results Header */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          {filteredDoctors.length} {language.doctorsFound} <Text style={styles.specializationHighlight}>{specialization}</Text>
        </Text>
        {/* <TouchableOpacity style={styles.sortButton} onPress={handleSortPress}>
          <Text style={styles.sortText}>{language.sortBy} {sortBy}</Text>
        </TouchableOpacity> */}
      </View>

      {/* Doctors List or Loading/Error State */}
      {renderContent()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  header: {
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 4
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827'
  },
  specializationTitle: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '500',
    marginTop: 2,
  },
  filterButton: {
    padding: 4,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  resultsCount: {
    fontSize: 16,
    color: '#6b7280',
    flex: 1,
  },
  specializationHighlight: {
    color: '#06d6a0',
    fontWeight: '500',
  },
  sortButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sortText: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  doctorCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  doctorCardContent: {
    flexDirection: 'row',
    gap: 16,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  glossyOverlay: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    transform: [{ rotate: '-25deg' }],
    borderRadius: 20,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  doctorInfo: {
    flex: 1
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  doctorSpecialization: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  hospitalName: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  phoneText: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  emailText: {
    fontSize: 12,
    color: '#6b7280',
  },
  debugText: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 4,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  noDoctorsText: {
    fontSize: 18,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 8,
  },
  noDoctorsSubText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 16,
  },
  clearButton: {
    backgroundColor: '#6b7280',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  clearButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
});