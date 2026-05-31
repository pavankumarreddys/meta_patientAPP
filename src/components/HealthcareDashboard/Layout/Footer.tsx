import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Platform,
  Modal,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Animated,
  Alert,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useIsFocused } from '@react-navigation/native';
import {
  Home,
  Calendar,
  FileText,
  ClipboardList,
  User,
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
} from 'lucide-react-native';
import { RootStackParamList } from '../../../Routing/NavigationTypes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchPatientData } from '../../Auth/Auth';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../Store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Constants
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const SIDEBAR_WIDTH = SCREEN_WIDTH; 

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
  state?: string;
  selected_language?: string;
  address?: string;
  isFamilyMember?: boolean;
  relation?: string;
  age?: string;
}

type TabId = 'home' | 'appointments' | 'prescriptions' | 'reports' | 'ambulance' | 'profile';
// Keep prescriptions/reports in TabId for route tracking but we'll remove them from visible NAV_ITEMS
// and add an 'ambulance' action in the footer navigation

// Language Translations
const TRANSLATIONS = {
  English: {
    // Navigation
    home: 'Home',
    appointments: 'Appointments',
  prescriptions: 'Prescriptions',
  ambulance: 'Ambulance',
  reports: 'Reports',
    profile: 'Profile',
    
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
    personalInfo: 'Personal Info',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    location: 'Location',
    age: 'Age',
    relation: 'Relation',
    
    // Common
    loading: 'Loading...',
    notSet: 'Not set',
    guestUser: 'Guest User',
    notProvided: 'Not provided',
    
    // Logout
    logoutConfirm: 'Are you sure you want to logout?',
    logoutSuccess: 'User logged out',
    cancel: 'Cancel',
    address: 'Delivery Address',
  },
  Telugu: {
    // Navigation
    home: 'హోమ్',
    appointments: 'అపాయింట్‌మెంట్లు',
  prescriptions: 'ప్రిస్క్రిప్షన్లు',
  ambulance: 'అంబులెన్స్',
  reports: 'రిపోర్ట్లు',
    profile: 'ప్రొఫైల్',
    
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
    relation: 'సంబంధం',
    
    // Common
    loading: 'లోడ్ అవుతోంది...',
    notSet: 'సెట్ చేయలేదు',
    guestUser: 'గెస్ట్ యూజర్',
    notProvided: 'ఇవ్వలేదు',
    
    // Logout
    logoutConfirm: 'మీరు ఖచ్చితంగా లాగ్ అవుట్ చేయాలనుకుంటున్నారా?',
    logoutSuccess: 'వినియోగదారు లాగ్ అవుట్ అయ్యారు',
    cancel: 'రద్దు చేయండి',
    address: 'డెలివరీ చిరునామా',
  },
  Hindi: {
    // Navigation
    home: 'होम',
    appointments: 'अपॉइंटमेंट',
  prescriptions: 'प्रिस्क्रिप्शन',
  ambulance: 'एम्बुलेंस',
  reports: 'रिपोर्ट',
    profile: 'प्रोफाइल',
    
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
    relation: 'संबंध',
    
    // Common
    loading: 'लोड हो रहा है...',
    notSet: 'सेट नहीं',
    guestUser: 'अतिथि उपयोगकर्ता',
    notProvided: 'प्रदान नहीं किया गया',
    
    // Logout
    logoutConfirm: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
    logoutSuccess: 'उपयोगकर्ता लॉगआउट हो गया',
    cancel: 'रद्द करें',
    address: 'डिलीवरी पता',
  },
  Tamil: {
    // Navigation
    home: 'முகப்பு',
    appointments: 'பதிவுகள்',
  prescriptions: 'மருந்துப்பதிவுகள்',
  ambulance: 'ஆம்புலன்ஸ்',
  reports: 'அறிக்கைகள்',
    profile: 'சுயவிவரம்',
    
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
    relation: 'உறவு',
    
    // Common
    loading: 'ஏற்றப்படுகிறது...',
    notSet: 'அமைக்கப்படவில்லை',
    guestUser: 'விருந்தினர் பயனர்',
    notProvided: 'வழங்கப்படவில்லை',
    
    // Logout
    logoutConfirm: 'நிச்சயமாக வெளியேற விரும்புகிறீர்களா?',
    logoutSuccess: 'பயனர் வெளியேறினார்',
    cancel: 'ரத்து செய்',
    address: 'டெலிவரி முகவரி',
  },
  Kannada: {
    // Navigation
    home: 'ಹೋಮ್',
    appointments: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
  prescriptions: 'ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್‌ಗಳು',
  ambulance: 'ಆಂಬುಲೆನ್ಸ್',
  reports: 'ರಿಪೋರ್ಟ್‌ಗಳು',
    profile: 'ಪ್ರೊಫೈಲ್',
    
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
    relation: 'ಸಂಬಂಧ',
    
    // Common
    loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    notSet: 'ಸೆಟ್ ಆಗಿಲ್ಲ',
    guestUser: 'ಅತಿಥಿ ಬಳಕೆದಾರ',
    notProvided: 'ಒದಗಿಸಲಾಗಿಲ್ಲ',
    
    // Logout
    logoutConfirm: 'ನೀವು ಖಚಿತವಾಗಿ ಲಾಗ್ ಔಟ್ ಮಾಡಲು ಬಯಸುವಿರಾ?',
    logoutSuccess: 'ಬಳಕೆದಾರ ಲಾಗ್ ಔಟ್ ಆದರು',
    cancel: 'ರದ್ದುಮಾಡಿ',
    address: 'ಡೆಲಿವರಿ ವಿಳಾಸ',
  }
};

const NAV_ITEMS: { id: TabId; label: string; Icon: any }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'appointments', label: 'Appointments', Icon: Calendar },
  // prescriptions/reports removed from footer; moved into Profile
  { id: 'ambulance', label: 'Ambulance', Icon: () => <Text style={{ fontSize: 18 }}>🚑</Text> },
  { id: 'profile', label: 'Profile', Icon: User },
];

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
    const birth = new Date(dob.split('T')[0]);
    const today = new Date();
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    let days = today.getDate() - birth.getDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      days += prevMonth.getDate();
    }

    if (months < 0) {
      years--;
      months += 12;
    }

    // Helper for pluralization
    const plural = (value: number, singular: string, plural: string) =>
      value === 1 ? singular : plural;

    // ✅ 1 year or more → show only years
    if (years >= 1) {
      return `${years} ${plural(years, 'yr', 'yrs')}`;
    }

    // ✅ Less than 1 year → months + days
    if (months > 0) {
      return `${months} ${plural(months, 'month', 'months')}${
        days > 0 ? ` ${days} ${plural(days, 'day', 'days')}` : ''
      }`;
    }

    // ✅ Less than 1 month → days only
    return `${days} ${plural(days, 'day', 'days')}`;
  } catch {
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

const extractCityFromAddress = (address: string): string => {
  if (!address) return '';
  
  try {
    const addressParts = address.split(',').map(part => part.trim());
    
    if (addressParts.length >= 5) {
      return addressParts[4] || addressParts[3] || addressParts[2] || '';
    } else if (addressParts.length >= 3) {
      return addressParts[addressParts.length - 2] || addressParts[addressParts.length - 1] || '';
    }
    
    return '';
  } catch (error) {
    console.error('Error extracting city from address:', error);
    return '';
  }
};

const calculateAgeForFamilyMember = (ageString: string): string => {
  if (!ageString) return '';
  try {
    const age = parseInt(ageString);
    if (isNaN(age)) return '';
    return `${age} yrs`;
  } catch (error) {
    return '';
  }
};

// Components
const AvatarWithInitials: React.FC<{ name: string; size?: number }> = ({ name, size = 60 }) => (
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
);

type Nav = NativeStackNavigationProp<RootStackParamList>;

interface SideBarProps {
  visible: boolean;
  onClose: () => void;
  patientData: PatientData | null;
  loading: boolean;
  currentLanguage: string;
  handleLogout: (currentLanguage: string, onClose: () => void) => void;
}

const SideBar: React.FC<SideBarProps> = ({ 
  visible, 
  onClose, 
  patientData, 
  loading,
  currentLanguage,
  handleLogout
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
  if (patientData?.isFamilyMember) {
    return '';
  }
  
  if (loading) return t.loading;
  const phone = patientData?.phoneNumber || patientData?.phone;
  return phone && phone !== 'null' ? phone : '';
};

  const getEmail = (): string => {
    if (loading) return t.loading;
    return patientData?.email || t.notSet;
  };
const getLocation = (): string => {
  if (loading) return t.loading;
  
  if (patientData?.isFamilyMember) {
    const city = patientData?.city || extractCityFromAddress(patientData?.address || '');
    return city || '';
  }
  
  const location = patientData?.city || patientData?.state;
  return location && location !== 'null' ? location : '';
};


const getAge = (): string => {
  if (loading) return t.loading;
  
  if (patientData?.isFamilyMember) {
    const age = (patientData as any)?.age;
    return age && age !== 'null' ? calculateAgeForFamilyMember(age) : '';
  }
  
  const dob = patientData?.dob;
  return dob && dob !== 'null' ? calculateAge(dob) : '';
};
  const getRelation = (): string => {
    if (loading) return t.loading;
    return patientData?.relation || t.notSet;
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
const personalInfo = [
  {
    icon: <UserIcon size={18} />,
    label: t.name,
    value: getDisplayName(),
  },
  ...(getPhone() && getPhone() !== t.notSet && getPhone() !== t.loading ? [{
    icon: <Phone size={18} />,
    label: t.phone,
    value: formatPhoneNumber(getPhone()),
  }] : []),
  {
    icon: <Mail size={18} />,
    label: t.email,
    value: getEmail(),
  },
  ...(getLocation() && getLocation() !== t.notSet && getLocation() !== t.loading ? [{
    icon: <MapPin size={18} />,
    label: t.location,
    value: getLocation(),
  }] : []),
  ...(getAge() && getAge() !== t.notSet && getAge() !== t.loading ? [{
    icon: <CalendarIcon size={18} />,
    label: t.age,
    value: getAge(),
  }] : []),
  ...(patientData?.isFamilyMember ? [{
    icon: <Users size={18} />,
    label: t.relation,
    value: getRelation(),
  }] : []),
];

  const go = (key: string) => {
    switch (key) {
      case 'language':
        navigation.navigate('LanguageSelection', { fromSidebar: true });
        onClose();
        break;
      case 'address':
        navigation.navigate('DeliveryAddressManager');
        onClose();
        break;
      case 'help':
        navigation.navigate('HelpAndSupport');
        onClose();
        break;
      case 'family':
        navigation.navigate('FamilyMembers');
        onClose();
        break;
      case 'logout':
        handleLogout(currentLanguage, onClose);
        break;
      default:
        break;
    }
  };

  return (
    <Modal 
      animationType="none"
      transparent 
      visible={visible} 
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.sidebarOverlay}>
          <TouchableOpacity 
            style={styles.sidebarBackdrop} 
            activeOpacity={1} 
            onPress={onClose}
          />
        
        <Animated.View 
          style={[
            styles.sidebarContainer, 
            { 
              width: SIDEBAR_WIDTH, 
              transform: [{ translateX: slideAnim }],
              right: 0,
            }
          ]}
        >
          {/* Header */}
          <View style={styles.sidebarHeader}>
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
                  {patientData?.isFamilyMember ? (
                    <View style={styles.familyBadge}>
                      <Text style={styles.familyBadgeText}>
                        {getRelation()}
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.verifiedBadge}>
                      <CheckCircle size={14} color={COLORS.success} />
                      <Text style={styles.verifiedText}>{t.verified}</Text>
                    </View>
                  )}
                </View>
              </View>

              {!patientData?.isFamilyMember && (
                <TouchableOpacity 
                  style={styles.editButton} 
                  onPress={() => { 
                    navigation.navigate('ProfileSetup', { 
                        patientData: patientData as any,
                        isEdit: true,
                        relationDisabled: true, 
                      }); 
                    onClose(); 
                  }}
                  disabled={loading}
                >
                  <Edit2 size={16} color="#FFFFFF" />
                  <Text style={styles.editButtonText}>
                    {t.editProfile}
                  </Text>
                </TouchableOpacity>
              )}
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
              </View>
            </View>

            {/* Personal Information */}
            <View style={styles.personalInfoCard}>
              <Text style={styles.sectionTitle}>{t.personalInfo}</Text>
              <View style={styles.personalInfoList}>
                {personalInfo.map((item, index) => (
                  <View key={`${item.label}-${index}`} style={styles.infoItem}>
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

const Footer: React.FC = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation<Nav>();
  const isFocused = useIsFocused();
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentLanguage, setCurrentLanguage] = useState<string>('English');
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [hasSoftNavigationButtons, setHasSoftNavigationButtons] = useState(false);
  
  const currentPatientId = useSelector((state: RootState) => state.patientId);
  const currentUserData = useSelector((state: RootState) => state.currentUser);
  const insets = useSafeAreaInsets();
  const screenHeight = Dimensions.get('window').height;
  const windowHeight = Dimensions.get('screen').height;
  
  // Logout Handler
  const handleLogout = async (currentLanguage: string, onClose: () => void) => {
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
              // Clear all stored data from AsyncStorage
              await AsyncStorage.multiRemove([
                'authToken',
                'userId', 
                'patientId',
                'userData',
                'currentUser',
                'mainPatientId',
                'currentUserType',
                'currentFamilyMember',
                'dashboardCurrentUser',
                'selectedLanguage',
                'profileCompleted',
              ]);
              
              // RESET REDUX STATE
              dispatch({ type: 'CLEAR_USER' });
              dispatch({ type: 'patientId', payload: null });
              dispatch({ type: 'mainPatientId', payload: null });
              dispatch({ type: 'dashboardCurrentUser', payload: null });
              dispatch({ type: 'currentUserType', payload: null });
              dispatch({ type: 'currentFamilyMember', payload: null });
              dispatch({ type: 'selectedLanguage', payload: null });
              dispatch({ type: 'profileCompleted', payload: null });
              
              // Reset navigation stack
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
  
  // Detect if device has soft navigation buttons
  useEffect(() => {
    const checkForSoftNavigationButtons = () => {
      const statusBarHeight = StatusBar.currentHeight || 0;
      const navigationBarHeight = windowHeight - screenHeight - statusBarHeight;
      setHasSoftNavigationButtons(navigationBarHeight > 50);
    };
    
    checkForSoftNavigationButtons();
    const subscription = Dimensions.addEventListener('change', checkForSoftNavigationButtons);
    
    return () => {
      subscription?.remove();
    };
  }, [screenHeight, windowHeight]);

  useEffect(() => {
    const updateActiveTab = (routeName: string) => {
      const appointmentRoutes = [
        'MyAppointments', 'ChooseSpecialization', 'FindDoctors', 
        'DoctorProfile', 'SelectSlot', 'AppointmentDetails', 
        'ConfirmBooking', 'BookingConfirmed', 'CancelAppointment'
      ];
      
      const prescriptionRoutes = ['Prescriptions', 'PrescriptionDetails'];
      const reportRoutes = ['Reports'];
      const ambulanceRoutes = ['AmbulanceModule', 'Ambulance', 'AmbulanceSearch'];
      const profileRoutes = [
        'ProfileSetup', 'FamilyMembers', 'LanguageSelection', 
        'HelpAndSupport', 'AddFamily', 'Notifications', 'Profile'
      ];

      if (routeName === 'Dashboard') {
        setActiveTab('home');
      } else if (appointmentRoutes.includes(routeName)) {
        setActiveTab('appointments');
      } else if (prescriptionRoutes.includes(routeName)) {
        setActiveTab('prescriptions');
      } else if (reportRoutes.includes(routeName)) {
        setActiveTab('reports');
      } else if (ambulanceRoutes.includes(routeName)) {
        setActiveTab('ambulance');
      } else if (profileRoutes.includes(routeName)) {
        setActiveTab('profile');
      }
      // If no match, keep the current active tab
    };

    // Initial check
    const currentRoute = navigation.getState()?.routes[navigation.getState()?.index]?.name;
    if (currentRoute) {
      updateActiveTab(currentRoute);
    }

    // Listen for state changes
    const unsubscribe = navigation.addListener('state', (e) => {
      const state = e.data.state;
      const currentRoute = state.routes[state.index].name;
      updateActiveTab(currentRoute);
    });

    return unsubscribe;
  }, [navigation]);

  // Listen to navigation state changes with better route detection
  useEffect(() => {
    const unsubscribe = navigation.addListener('state', (e) => {
      const state = e.data.state;
      if (state && state.routes && state.routes.length > 0) {
        const currentRoute = state.routes[state.index].name;
                
        // Map route names to tab IDs with better accuracy
        switch (currentRoute) {
          case 'Dashboard':
            setActiveTab('home');
            break;
          case 'MyAppointments':
          case 'ChooseSpecialization':
          case 'FindDoctors':
          case 'DoctorProfile':
          case 'SelectSlot':
          case 'AppointmentDetails':
          case 'ConfirmBooking':
          case 'BookingConfirmed':
          case 'CancelAppointment':
            setActiveTab('appointments');
            break;
          case 'Prescriptions':
          case 'PrescriptionDetails':
            setActiveTab('prescriptions');
            break;
          case 'Reports':
            setActiveTab('reports');
            break;
          case 'AmbulanceModule':
          case 'Ambulance':
          case 'AmbulanceSearch':
            setActiveTab('ambulance');
            break;
          case 'ProfileSetup':
          case 'FamilyMembers':
          case 'LanguageSelection':
          case 'HelpAndSupport':
          case 'AddFamily':
          case 'Notifications':
          case 'Profile':
            setActiveTab('profile');
            break;
          default:
            // Keep current tab if route doesn't match any
            break;
        }
      }
    });

    return unsubscribe;
  }, [navigation]);

  // Reload language when screen comes into focus
  useEffect(() => {
    if (isFocused) {
      const loadLanguage = async () => {
        try {
          if (currentPatientId) {
            const response = await fetchPatientData(currentPatientId);
           
            if (response?.message === "success" && response?.patient) {
              const patient = response?.patient;
              if (patient?.selected_language && TRANSLATIONS[patient.selected_language as keyof typeof TRANSLATIONS]) {
                setCurrentLanguage(patient.selected_language);
              }
            }
          }
        } catch (error) {
          console.log('Error loading language on focus:', error);
        }
      };
      
      loadLanguage();
    }
  }, [isFocused]);

  // Listen for profile changes when currentPatientId changes (removed the polling interval)
  useEffect(() => {
    const checkForProfileChange = async () => {
      try {
        if (currentPatientId) {
          const response = await fetchPatientData(currentPatientId);
          if (response?.message === "success" && response?.patient) {
            const patient = response?.patient;
            if (patient?.selected_language && TRANSLATIONS[patient.selected_language as keyof typeof TRANSLATIONS]) {
              setCurrentLanguage(patient.selected_language);
            }
          }
        }
      } catch (error) {
        console.log('Error checking profile change:', error);
      }
    };

    // Only check once when currentPatientId changes, not on an interval
    checkForProfileChange();
  }, [currentPatientId]);

  // Fetch patient data when sidebar opens - Updated to handle family members
  useEffect(() => {
    const fetchPatientInfo = async () => {
      try {
        setLoading(true);
        
        let patientInfo: PatientData | null = null;
        if (currentUserData) {
          // Parse current user data to check if it's a family member
          const userData = (currentUserData);
          if (userData.isFamilyMember) {
            patientInfo = {
              ...userData,
              isFamilyMember: true,
              city: extractCityFromAddress(userData.address || ''),
              dob: userData.dob || '',
            };
          }
        }
        if (!patientInfo && currentPatientId) {
          const response = await fetchPatientData(currentPatientId);
          if (response?.message === "success" && response?.patient) {
            patientInfo = response.patient;
          } else if (response?.success === true && response?.data) {
            patientInfo = response.data;
          }
        }
        
        setPatientData(patientInfo);
      } catch (err: any) {
        console.error('Error fetching patient details:', err);
        setPatientData(null);
      } finally {
        setLoading(false);
      }
    };

    if (sidebarVisible) {
      fetchPatientInfo();
    }
  }, [sidebarVisible, currentPatientId, currentUserData]);

  // Get translations for navigation items
  const t = TRANSLATIONS[currentLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  // Create localized navigation items
  const getLocalizedNavItems = () => {
    return NAV_ITEMS.map(item => ({
      ...item,
      label: t[item.id as keyof typeof t] || item.label
    }));
  };

  const localizedNavItems = getLocalizedNavItems();

  const handleTabPress = (tabId: TabId) => {
    setActiveTab(tabId);

    switch (tabId) {
      case 'home':
        (navigation as any).navigate('Dashboard');
        break;
      case 'appointments':
        (navigation as any).navigate('MyAppointments');
        break;
      case 'ambulance':
        try {
          (navigation as any).navigate('AmbulanceModule');
        } catch (e) {
          console.warn('[Footer] navigation to AmbulanceModule failed', e);
        }
        break;
      case 'prescriptions':
        (navigation as any).navigate('Prescriptions');
        break;
      case 'reports':
        (navigation as any).navigate('Reports');
        break;
      case 'profile':
        setSidebarVisible(true);
        break;
      default:
        break;
    }
  };

  const handleCloseSidebar = () => setSidebarVisible(false);

  // Calculate dynamic padding based on device safe area
  const getFooterPadding = () => {
    // Use safe area insets for both iOS and Android
    // This handles both physical home buttons and gesture navigation properly
    const safeBottomPadding = insets.bottom > 0 ? insets.bottom : 0;
    
    // Add minimum padding for visual appeal and accessibility
    const minPadding = Platform.OS === 'ios' ? 12 : 16;
    
    // For Android, ensure we have at least some padding even if safe area is detected
    // This helps with gesture navigation areas
    const finalPadding = Platform.OS === 'android' 
      ? Math.max(safeBottomPadding + 8, minPadding)
      : Math.max(safeBottomPadding, minPadding);
    
    // Debug logging
    console.log(`Footer padding - Platform: ${Platform.OS}, Safe area bottom: ${safeBottomPadding}, Final padding: ${finalPadding}`);
    
    return finalPadding;
  };

  return (
    <>
      {/* Sidebar */}
      <SideBar 
        visible={sidebarVisible} 
        onClose={handleCloseSidebar} 
        patientData={patientData}
        loading={loading}
        currentLanguage={currentLanguage}
        handleLogout={handleLogout}
      />

      {/* Footer Navigation */}
      <View style={[
        styles.footer,
        {
          paddingBottom: getFooterPadding(),
          elevation: 10,
          zIndex: 999,
        }
      ]}>
        <View style={styles.nav}>
          {localizedNavItems.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => handleTabPress(id)}
                style={styles.navItem}
                activeOpacity={0.8}
              >
                <View style={[
                  styles.navIconContainer,
                  isActive && styles.navIconContainerActive
                ]}>
                  <Icon 
                    size={22} 
                    strokeWidth={isActive ? 2.5 : 2} 
                    color={isActive ? '#FFFFFF' : COLORS.textTertiary} 
                  />
                </View>
                <Text style={[
                  styles.navLabel,
                  isActive && styles.navLabelActive
                ]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  // Footer Styles
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
      },
      android: {
        elevation: 12,
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
      },
    }),
  },
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: 68,
    paddingHorizontal: 4,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingVertical: 6,
  },
  navIconContainer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    backgroundColor: 'transparent',
  },
  navIconContainerActive: {
    backgroundColor: COLORS.primary,
    borderRadius: 21,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },

  // Sidebar Styles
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
  sidebarContainer: {
  position: 'absolute',
  top: 0,
  bottom: 0,
  width: SIDEBAR_WIDTH,
  backgroundColor: COLORS.surface,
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
  scrollContent: {
    paddingBottom: 20,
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
  familyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  familyBadgeText: {
    color: '#1E40AF',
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

export default Footer;
