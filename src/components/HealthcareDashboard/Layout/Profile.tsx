import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Animated,
  Alert,
  Modal,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Calendar as CalendarIcon,
  Globe,
  HelpCircle,
  LogOut,
  Users,
  Edit2,
  CheckCircle,
  X,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react-native';
import { FileText, ClipboardList } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { RootStackParamList } from '../../../Routing/NavigationTypes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchPatientData } from '../../Auth/Auth';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';

// Constants
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SIDEBAR_WIDTH = Math.min(SCREEN_WIDTH * 0.82, 350);

// Types
interface PatientData {
  pName?: string;
  firstName?: string;
  lastName?: string;
  dob?: string;
  gender?: number | string;
  email?: string;
  phone?: string;
  city?: string;
  phoneNumber?: string;
  selected_language?: string;
}

// Language Translations
const TRANSLATIONS = {
  English: {
    // Sidebar
    menu: 'Menu',
    verified: 'Verified',
    editProfile: 'Edit Profile',
    quickActions: 'Quick Actions',
    familyMembers: 'Family Members',
    language: 'Language',
    helpSupport: 'Help & Support',
    logout: 'Logout',
    
    // Personal Info
    personalInfo: 'Personal Info===',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    location: 'Location',
   dateOfBirth: 'Date of Birth',
    
    // Common
    loading: 'Loading...',
    notSet: 'Not set',
    guestUser: 'Guest User',
    
    // Logout
    logoutConfirm: 'Are you sure you want to logout?',
    logoutSuccess: 'User logged out',
    cancel: 'Cancel',
    
    // Profile Screen
    profile: 'Profile',
    tapToOpenMenu: 'Tap on your profile to open menu',
    prescriptions: 'Prescriptions',
    reports: 'Reports',
    address: 'Delivery Address',
  },
  Telugu: {
    // Sidebar
    menu: 'మెనూ',
    verified: 'ధృవీకరించబడింది',
    editProfile: 'ప్రొఫైల్‌ని సవరించండి',
    quickActions: 'త్వరిత చర్యలు',
    familyMembers: 'కుటుంబ సభ్యులు',
    language: 'భాష',
    helpSupport: 'సహాయం & మదదు',
    logout: 'లాగ్ అవుట్',
    
    // Personal Info
    personalInfo: 'వ్యక్తిగత సమాచారం',
    name: 'పేరు',
    phone: 'ఫోన్',
    email: 'ఇమెయిల్',
    location: 'స్థానం',
    age: 'వయస్సు',
    
    // Common
    loading: 'లోడ్ అవుతోంది...',
    notSet: 'సెట్ చేయలేదు',
    guestUser: 'గెస్ట్ యూజర్',
    
    // Logout
    logoutConfirm: 'మీరు ఖచ్చితంగా లాగ్ అవుట్ చేయాలనుకుంటున్నారా?',
    logoutSuccess: 'వినియోగదారు లాగ్ అవుట్ అయ్యారు',
    cancel: 'రద్దు చేయండి',
    
    // Profile Screen
    profile: 'ప్రొఫైల్',
    tapToOpenMenu: 'మెనూని తెరవడానికి మీ ప్రొఫైల్‌పై తట్టండి',
    prescriptions: 'ప్రిస్క్రిప్షన్లు',
    reports: 'రిపోర్ట్లు',
    address: 'డెలివరీ చిరునామా',
  },
  Hindi: {
    // Sidebar
    menu: 'मेनू',
    verified: 'सत्यापित',
    editProfile: 'प्रोफाइल संपादित करें',
    quickActions: 'त्वरित कार्य',
    familyMembers: 'परिवार के सदस्य',
    language: 'भाषा',
    helpSupport: 'सहायता और समर्थन',
    logout: 'लॉग आउट',
    
    // Personal Info
    personalInfo: 'व्यक्तिगत जानकारी',
    name: 'नाम',
    phone: 'फोन',
    email: 'ईमेल',
    location: 'स्थान',
    age: 'उम्र',
    
    // Common
    loading: 'लोड हो रहा है...',
    notSet: 'सेट नहीं',
    guestUser: 'अतिथि उपयोगकर्ता',
    
    // Logout
    logoutConfirm: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
    logoutSuccess: 'उपयोगकर्ता लॉगआउट हो गया',
    cancel: 'रद्द करें',
    
    // Profile Screen
    profile: 'प्रोफाइल',
    tapToOpenMenu: 'मेनू खोलने के लिए अपने प्रोफाइल पर टैप करें',
    prescriptions: 'प्रिस्क्रिप्शन',
    reports: 'रिपोर्ट',
    address: 'डिलीवरी पता',
  },
  Tamil: {
    // Sidebar
    menu: 'பட்டி',
    verified: 'சரிபார்க்கப்பட்டது',
    editProfile: 'சுயவிவரத்தைத் திருத்து',
    quickActions: 'விரைவு செயல்கள்',
    familyMembers: 'குடும்ப உறுப்பினர்கள்',
    language: 'மொழி',
    helpSupport: 'உதவி & ஆதரவு',
    logout: 'வெளியேறு',
    
    // Personal Info
    personalInfo: 'தனிப்பட்ட தகவல்',
    name: 'பெயர்',
    phone: 'தொலைபேசி',
    email: 'மின்னஞ்சல்',
    location: 'இடம்',
    age: 'வயது',
    
    // Common
    loading: 'ஏற்றப்படுகிறது...',
    notSet: 'அமைக்கப்படவில்லை',
    guestUser: 'விருந்தினர் பயனர்',
    
    // Logout
    logoutConfirm: 'நிச்சயமாக வெளியேற விரும்புகிறீர்களா?',
    logoutSuccess: 'பயனர் வெளியேறினார்',
    cancel: 'ரத்து செய்',
    
    // Profile Screen
    profile: 'சுயவிவரம்',
    tapToOpenMenu: 'மெனுவைத் திறக்க உங்கள் சுயவிவரத்தைத் தட்டவும்',
    prescriptions: 'மருந்துப்பதிவுகள்',
    reports: 'அறிக்கைகள்',
    address: 'டெலிவரி முகவரி',
  },
  Kannada: {
    // Sidebar
    menu: 'ಮೆನು',
    verified: 'ಪರಿಶೀಲಿಸಲಾಗಿದೆ',
    editProfile: 'ಪ್ರೊಫೈಲ್‌ನನ್ನು ಸಂಪಾದಿಸಿ',
    quickActions: 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು',
    familyMembers: 'ಕುಟುಂಬ ಸದಸ್ಯರು',
    language: 'ಭಾಷೆ',
    helpSupport: 'ಸಹಾಯ & ಬೆಂಬಲ',
    logout: 'ಲಾಗ್ ಔಟ್',
    
    // Personal Info
    personalInfo: 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ',
    name: 'ಹೆಸರು',
    phone: 'ಫೋನ್',
    email: 'ಇಮೇಲ್',
    location: 'ಸ್ಥಳ',
    age: 'ವಯಸ್ಸು',
    
    // Common
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    notSet: 'ಸೆಟ್ ಆಗಿಲ್ಲ',
    guestUser: 'ಅತಿಥಿ ಬಳಕೆದಾರ',
    
    // Logout
    logoutConfirm: 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?',
    logoutSuccess: 'ಬಳಕೆದಾರ ಲಾಗ್ ಔಟ್ ಆದರು',
    cancel: 'ರದ್ದುಮಾಡಿ',
    
    // Profile Screen
    profile: 'ಪ್ರೊಫೈಲ್',
    tapToOpenMenu: 'ಮೆನು ತೆರೆಯಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿ ಟ್ಯಾಪ್ ಮಾಡಿ',
    prescriptions: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
    reports: 'ರಿಪೋರ್ಟ್‌ಗಳು',
    address: 'ಡೆಲಿವರಿ ವಿಳಾಸ',
  }
};

// Color Scheme
const COLORS = {
  primary: '#19b699',
  primaryDark: '#128b76',
  primaryLight: '#e0f7f4',
  secondary: '#6366F1',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textTertiary: '#64748B',
  border: '#E2E8F0',
  overlay: 'rgba(15, 23, 42, 0.6)',
};

// Helper Functions
const getInitials = (name: string): string => {
  if (!name) return '?';
  const names = name.trim().split(' ');
  if (names.length === 1) return names[0].charAt(0).toUpperCase();
  return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
};

const getAvatarColor = (name: string): string => {
  const colors = ['#19b699', '#6366F1', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const calculateAge = (dob: string): string => {
  if (!dob) return '';
  try {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return `${age} yrs`;
  } catch (error) {
    return '';
  }
};

const formatPhoneNumber = (phone: string): string => {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
};

// Logout Handler
const handleLogout = async (currentLanguage: string, onClose: () => void, navigation: any) => {
  const t = TRANSLATIONS[currentLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;
  
  Alert.alert(
    t.logout,
    t.logoutConfirm,
    [
      { 
        text: t.cancel, 
        style: 'cancel' 
      },
      { 
        text: t.logout, 
        style: 'destructive', 
        onPress: async () => {
          try {
            // Clear all stored data
            await AsyncStorage.multiRemove([
              'authToken',
              'userId', 
              'patientId',
              'userData',
              'currentUser',
            ]);
            
         
            
            // Navigate to login screen and reset navigation stack
            navigation.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            });
            
            onClose();
          } catch (error) {
            console.error('Error during logout:', error);
          }
        }
      },
    ]
  );
};
// Components
const AvatarWithInitials: React.FC<{ name: string; size?: number; onPress?: () => void }> = ({ 
  name, 
  size = 100, 
  onPress 
}) => (
  <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
    <View style={[styles.avatar, { 
      width: size, 
      height: size, 
      borderRadius: size / 2, 
      backgroundColor: getAvatarColor(name),
    }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.32 }]}>
        {getInitials(name)}
      </Text>
    </View>
  </TouchableOpacity>
);

type Nav = NativeStackNavigationProp<RootStackParamList>;

const SideBar: React.FC<{ 
  visible: boolean; 
  onClose: () => void; 
  patientData: PatientData | null; 
  loading: boolean;
  currentLanguage: string;
}> = ({ 
  visible, 
  onClose, 
  patientData, 
  loading,
  currentLanguage
}) => {
  const navigation = useNavigation<Nav>();
  const slideAnim = React.useRef(new Animated.Value(SIDEBAR_WIDTH)).current;
  const backdropAnim = React.useRef(new Animated.Value(0)).current;

  // Get translations based on current language
  const t = TRANSLATIONS[currentLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  React.useEffect(() => {
    if (visible) {
      // Reset animations to ensure smooth movement every time
      slideAnim.setValue(SIDEBAR_WIDTH);
      backdropAnim.setValue(0);
      
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: SIDEBAR_WIDTH,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  // Data Getters
  const getDisplayName = (): string => {
    if (loading) return t.loading;
    
    const name = patientData?.pName || 
                (patientData?.firstName ? `${patientData.firstName} ${patientData.lastName || ''}`.trim() : '');
    
    return name || t.guestUser;
  };

  const getPhone = (): string => {
    if (loading) return t.loading;
    return patientData?.phoneNumber || patientData?.phone || t.notSet;
  };

  const getEmail = (): string => {
    if (loading) return t.loading;
    return patientData?.email || t.notSet;
  };

  const getLocation = (): string => {
    if (loading) return t.loading;
    return patientData?.city || t.notSet;
  };

  const getAge = (): string => {
    if (loading) return t.loading;
    return patientData?.dob ? calculateAge(patientData.dob) : t.notSet;
  };

  const quickActions = [
    {
      key: 'family',
      icon: <Users size={20} />,
      label: t.familyMembers,
      color: '#6366F1',
      bgColor: '#EEF2FF',
    },
    {
      key: 'language',
      icon: <Globe size={20} />,
      label: t.language,
      color: '#10B981',
      bgColor: '#ECFDF5',
    },
    {
      key: 'address',
      icon: <MapPin size={20} />,
      label: t.address,
      color: '#F59E0B',
      bgColor: '#FEF3C7',
    },
    {
      key: 'help',
      icon: <HelpCircle size={20} />,
      label: t.helpSupport,
      color: '#8B5CF6',
      bgColor: '#F5F3FF',
    },
    {
      key: 'logout',
      icon: <LogOut size={20} />,
      label: t.logout,
      color: '#EF4444',
      bgColor: '#FEF2F2',
    },
  ];

  // Add prescriptions and reports as quick links inside profile sidebar
  const profileQuickLinks = [
    {
      key: 'prescriptions',
      icon: <FileText size={18} />,
      label: t.prescriptions || 'Prescriptions',
    },
    {
      key: 'reports',
      icon: <ClipboardList size={18} />,
      label: t.reports || 'Reports',
    },
  ];

  const getDateOfBirth = (): string => {
    if (loading) return t.loading;
    if (!patientData?.dob) return t.notSet;
    try {
      const dob = new Date(patientData.dob);
      return dob.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch {
      return patientData.dob || t.notSet;
    }
  };

const personalInfo = [
  {
    icon: <UserIcon size={18} />,
    label: t.name,
    value: getDisplayName(),
  },
  {
    icon: <Phone size={18} />,
    label: t.phone,
    value: formatPhoneNumber(getPhone()),
  },
  {
    icon: <Mail size={18} />,
    label: t.email,
    value: getEmail(),
  },
  {
    icon: <MapPin size={18} />,
    label: t.location,
    value: getLocation(),
  },
  {
    icon: <CalendarIcon size={18} />,
    label: 'Date of Birth', 
    value: getDateOfBirth(),
  },
];
  const go = (key: string) => {
    switch (key) {
      case 'language':
        (navigation as any).navigate('LanguageSelection');
        onClose();
        break;
      case 'address':
        (navigation as any).navigate('DeliveryAddressManager');
        onClose();
        break;
      case 'help':
        (navigation as any).navigate('HelpAndSupport');
        onClose();
        break;
      case 'family':
        (navigation as any).navigate('FamilyMembers');
        onClose();
        break;
      case 'logout':
        handleLogout(currentLanguage, onClose, navigation);
        break;
      default:
        break;
    }
  };

  const backdropOpacity = backdropAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Modal 
      animationType="none"
      transparent 
      visible={visible} 
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.sidebarOverlay}>
        <Animated.View 
          style={[
            styles.sidebarBackdrop, 
            { opacity: backdropOpacity }
          ]}
        >
          <TouchableOpacity 
            style={styles.sidebarBackdropTouchable} 
            activeOpacity={1} 
            onPress={onClose}
          />
        </Animated.View>
        
        <Animated.View 
          style={[
            styles.sidebarContainer, 
            { 
              width: SIDEBAR_WIDTH, 
              transform: [{ translateX: slideAnim }],
              right: 0,
              left: 'auto',
            }
          ]}
        >
          {/* Header */}
          <View style={styles.sidebarHeader}>
            <Text style={styles.sidebarTitle}>{t.menu}</Text>
            <TouchableOpacity 
              style={styles.closeButton} 
              onPress={onClose}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={22} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.sidebarContent} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Profile Card */}
            <View style={styles.profileCard}>
              <View style={styles.profileHeader}>
                {loading ? (
                  <View style={[styles.avatar, styles.avatarLoading]}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                ) : (
                  <AvatarWithInitials name={getDisplayName()} />
                )}
                <View style={styles.profileInfo}>
                  <Text style={styles.profileName} numberOfLines={1}>
                    {getDisplayName()}
                  </Text>
                  <View style={styles.verifiedBadge}>
                    <CheckCircle size={14} color={COLORS.success} />
                    <Text style={styles.verifiedText}>{t.verified}</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.editButton} 
                onPress={() => { 
                  navigation.navigate('ProfileSetup'); 
                  onClose(); 
                }}
                disabled={loading}
              >
                <Edit2 size={16} color="#FFFFFF" />
                <Text style={styles.editButtonText}>
                  {t.editProfile}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quick Actions */}
            <View style={styles.quickActionsCard}>
              <Text style={styles.sectionTitle}>{t.quickActions}</Text>
              <View style={styles.quickActionsList}>
                {quickActions.map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={styles.quickActionItem}
                    onPress={() => go(item.key)}
                    disabled={loading}
                  >
                    <View style={[styles.actionIconContainer, { backgroundColor: item.bgColor }]}>
                      {React.cloneElement(item.icon, { color: item.color })}
                    </View>
                    <Text style={styles.actionLabel}>{item.label}</Text>
                    <ChevronRight size={16} color={COLORS.textTertiary} />
                  </TouchableOpacity>
                ))}
                {/* Profile-specific quick links */}
                {profileQuickLinks.map((link) => (
                  <TouchableOpacity
                    key={link.key}
                    style={styles.quickActionItem}
                    onPress={() => {
                      if (link.key === 'prescriptions') {
                        (navigation as any).navigate('Prescriptions');
                      } else if (link.key === 'reports') {
                        (navigation as any).navigate('Reports');
                      }
                      onClose();
                    }}
                    disabled={loading}
                  >
                    <View style={styles.actionIconContainer}>
                      {React.cloneElement(link.icon, { color: COLORS.textPrimary })}
                    </View>
                    <Text style={styles.actionLabel}>{link.label}</Text>
                    <ChevronRight size={16} color={COLORS.textTertiary} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Personal Information */}
            <View style={styles.personalInfoCard}>
              <Text style={styles.sectionTitle}>{t.personalInfo}</Text>
              <View style={styles.personalInfoList}>
                {personalInfo.map((item, index) => (
                  <View key={item.label} style={styles.infoItem}>
                    <View style={styles.infoIconContainer}>
                      {React.cloneElement(item.icon, { color: COLORS.textTertiary })}
                    </View>
                    <View style={styles.infoContent}>
                      <Text style={styles.infoLabel}>{item.label}</Text>
                      <Text style={styles.infoValue} numberOfLines={1}>
                        {item.value}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Footer Space */}
            <View style={styles.footerSpace} />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
};

const Profile: React.FC = () => {
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentLanguage, setCurrentLanguage] = useState<string>('English');
  const navigation = useNavigation<Nav>();
  const currentPatientId = useSelector((s: RootState) => s.patientId);
  // Load patient data when screen focuses
  useFocusEffect(
    React.useCallback(() => {
      const fetchPatientInfo = async () => {
        try {
          setLoading(true);          
          if (currentPatientId) {
            const response = await fetchPatientData(currentPatientId);
            
            if (response?.message === "success" && response?.patient) {
              setPatientData(response?.patient);
              // Update language preference from patient data
              if (response?.patient?.selected_language && 
                  TRANSLATIONS[response?.patient?.selected_language as keyof typeof TRANSLATIONS]) {
                setCurrentLanguage(response?.patient?.selected_language);
              }
            } else if (response?.success === true && response?.data) {
              setPatientData(response?.data);
            } else {
              setPatientData(null);
            }
          } else {
            setPatientData(null);
          }
        } catch (err: any) {
          console.error('Error fetching patient details:', err);
          setPatientData(null);
        } finally {
          setLoading(false);
        }
      };

      fetchPatientInfo();
    }, [])
  );

  // Get translations
  const t = TRANSLATIONS[currentLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  // Data Getters
  const getDisplayName = (): string => {
    if (loading) return t.loading;
    
    const name = patientData?.pName || 
                (patientData?.firstName ? `${patientData.firstName} ${patientData.lastName || ''}`.trim() : '');
    
    return name || t.guestUser;
  };

  const handleOpenSidebar = () => {
    setSidebarVisible(true);
  };

  const handleCloseSidebar = () => {
    setSidebarVisible(false);
  };

  return (
    <SafeAreaView style={styles.profileContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.profile}</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Main Content */}
      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Avatar Section */}
        <View style={styles.avatarSection}>
          <AvatarWithInitials 
            name={getDisplayName()} 
            size={120} 
            onPress={handleOpenSidebar}
          />
          <Text style={styles.avatarName}>{getDisplayName()}</Text>
          <Text style={styles.avatarHint}>{t.tapToOpenMenu}</Text>
        </View>

        {/* Additional Profile Content Can Go Here */}
        <View style={styles.additionalContent}>
          <Text style={styles.additionalTitle}>
            {t.personalInfo}
          </Text>
          {/* You can add more profile content here */}
        </View>
      </ScrollView>

      {/* Sidebar */}
      <SideBar 
        visible={sidebarVisible} 
        onClose={handleCloseSidebar} 
        patientData={patientData}
        loading={loading}
        currentLanguage={currentLanguage}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  profileContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerPlaceholder: {
    width: 32,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: COLORS.surface,
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatarName: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  avatarHint: {
    fontSize: 14,
    color: COLORS.textTertiary,
    textAlign: 'center',
  },
  additionalContent: {
    backgroundColor: COLORS.surface,
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  additionalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },

  // Sidebar Styles (copied from previous implementation)
  sidebarOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  sidebarBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.overlay,
  },
  sidebarBackdropTouchable: {
    flex: 1,
  },
  sidebarContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderLeftWidth: 1,
    borderLeftColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 16,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sidebarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeButton: {
    padding: 4,
  },
  sidebarContent: {
    flex: 1,
  },

  // Avatar Styles
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: COLORS.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  avatarLoading: {
    backgroundColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.surface,
    fontWeight: '700',
  },

  // Profile Card
  profileCard: {
    backgroundColor: COLORS.surface,
    margin: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontWeight: '700',
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  verifiedText: {
    color: '#166534',
    fontWeight: '600',
    fontSize: 11,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingVertical: 10,
    gap: 6,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  editButtonText: {
    color: COLORS.surface,
    fontWeight: '600',
    fontSize: 14,
  },

  // Quick Actions
  quickActionsCard: {
    backgroundColor: COLORS.surface,
    margin: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontWeight: '700',
    fontSize: 16,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  quickActionsList: {
    gap: 4,
  },
  quickActionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 10,
    padding: 12,
  },
  actionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    flex: 1,
    fontWeight: '600',
    fontSize: 14,
    color: COLORS.textPrimary,
  },

  // Personal Info
  personalInfoCard: {
    backgroundColor: COLORS.surface,
    margin: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  personalInfoList: {
    gap: 14,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    color: COLORS.textTertiary,
    fontWeight: '500',
    fontSize: 12,
    marginBottom: 2,
  },
  infoValue: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: 14,
  },
  footerSpace: {
    height: 10,
  },
});

export default Profile;