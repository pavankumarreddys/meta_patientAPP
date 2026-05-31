import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions
} from 'react-native';
import { ChevronLeft, Pill, Heart, ClipboardList, Stethoscope, FileText } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../Routing/NavigationTypes';
import LinearGradient from 'react-native-linear-gradient';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type Nav = NativeStackNavigationProp<RootStackParamList, 'PrescriptionDetails'>;

const { width } = Dimensions.get('window');

// Language Translations
const TRANSLATIONS = {
  English: {
    medicalRecords: 'Medical Records',
    accessCompleteHealth: 'Access your complete health information in one place',
    symptoms: 'Symptoms',
    viewSymptoms: 'View your symptoms and health concerns',
    vitals: 'Vitals',
    checkVitals: 'Check your vital signs and measurements',
    tests: 'Tests',
    reviewTests: 'Review recommended tests and results',
    medicines: 'Medicines',
    trackMedicines: 'Track your medications and schedule',
    manageSymptoms: 'Manage your symptoms, track vitals, view test results, and stay on top of your medication schedule.',
    healthRecords: 'Health Records'
  },
  Telugu: {
    medicalRecords: 'వైద్య రికార్డులు',
    accessCompleteHealth: 'మీ పూర్తి ఆరోగ్య సమాచారాన్ని ఒకే చోట యాక్సెస్ చేయండి',
    symptoms: 'లక్షణాలు',
    viewSymptoms: 'మీ లక్షణాలు మరియు ఆరోగ్య సమస్యలను వీక్షించండి',
    vitals: 'ముఖ్యమైన సంకేతాలు',
    checkVitals: 'మీ ముఖ్యమైన సంకేతాలు మరియు కొలతలను తనిఖీ చేయండి',
    tests: 'పరీక్షలు',
    reviewTests: 'సిఫారసు చేయబడిన పరీక్షలు మరియు ఫలితాలను సమీక్షించండి',
    medicines: 'మందులు',
    trackMedicines: 'మీ మందులు మరియు షెడ్యూల్ను ట్రాక్ చేయండి',
    manageSymptoms: 'మీ లక్షణాలను నిర్వహించండి, ముఖ్యమైన సంకేతాలను ట్రాక్ చేయండి, పరీక్ష ఫలితాలను వీక్షించండి మరియు మీ మందుల షెడ్యూల్ పై శ్రద్ధ వహించండి.',
    healthRecords: 'ఆరోగ్య రికార్డులు'
  },
  Hindi: {
    medicalRecords: 'मेडिकल रिकॉर्ड',
    accessCompleteHealth: 'एक ही स्थान पर अपनी संपूर्ण स्वास्थ्य जानकारी तक पहुंचें',
    symptoms: 'लक्षण',
    viewSymptoms: 'अपने लक्षणों और स्वास्थ्य संबंधी चिंताओं को देखें',
    vitals: 'वाइटल्स',
    checkVitals: 'अपने महत्वपूर्ण संकेतों और मापों की जांच करें',
    tests: 'टेस्ट',
    reviewTests: 'अनुशंसित टेस्ट और परिणामों की समीक्षा करें',
    medicines: 'दवाएं',
    trackMedicines: 'अपनी दवाओं और शेड्यूल को ट्रैक करें',
    manageSymptoms: 'अपने लक्षणों को प्रबंधित करें, वाइटल्स को ट्रैक करें, टेस्ट रिजल्ट देखें और अपने दवा शेड्यूल पर नज़र रखें।',
    healthRecords: 'स्वास्थ्य रिकॉर्ड'
  },
  Tamil: {
    medicalRecords: 'மருத்துவ பதிவுகள்',
    accessCompleteHealth: 'உங்கள் முழு சுகாதார தகவல்களையும் ஒரே இடத்தில் அணுகவும்',
    symptoms: 'அறிகுறிகள்',
    viewSymptoms: 'உங்கள் அறிகுறிகள் மற்றும் சுகாதார கவலைகளைப் பாருங்கள்',
    vitals: 'முக்கிய அறிகுறிகள்',
    checkVitals: 'உங்கள் முக்கிய அறிகுறிகள் மற்றும் அளவீடுகளை சரிபார்க்கவும்',
    tests: 'சோதனைகள்',
    reviewTests: 'பரிந்துரைக்கப்பட்ட சோதனைகள் மற்றும் முடிவுகளை மதிப்பாய்வு செய்யவும்',
    medicines: 'மருந்துகள்',
    trackMedicines: 'உங்கள் மருந்துகள் மற்றும் அட்டவணையைக் கண்காணிக்கவும்',
    manageSymptoms: 'உங்கள் அறிகுறிகளை நிர்வகிக்கவும், முக்கிய அறிகுறிகளைக் கண்காணிக்கவும், சோதனை முடிவுகளைப் பாருங்கள் மற்றும் உங்கள் மருந்து அட்டவணையைக் கவனிக்கவும்.',
    healthRecords: 'சுகாதார பதிவுகள்'
  },
  Kannada: {
    medicalRecords: 'ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು',
    accessCompleteHealth: 'ನಿಮ್ಮ ಸಂಪೂರ್ಣ ಆರೋಗ್ಯ ಮಾಹಿತಿಯನ್ನು ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ ಪ್ರವೇಶಿಸಿ',
    symptoms: 'ಲಕ್ಷಣಗಳು',
    viewSymptoms: 'ನಿಮ್ಮ ಲಕ್ಷಣಗಳು ಮತ್ತು ಆರೋಗ್ಯ ಕಾಳಜಿಗಳನ್ನು ವೀಕ್ಷಿಸಿ',
    vitals: 'ಮುಖ್ಯ ಸೂಚಕಗಳು',
    checkVitals: 'ನಿಮ್ಮ ಮುಖ್ಯ ಸೂಚಕಗಳು ಮತ್ತು ಅಳತೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
    tests: 'ಪರೀಕ್ಷೆಗಳು',
    reviewTests: 'ಶಿಫಾರಸು ಮಾಡಿದ ಪರೀಕ್ಷೆಗಳು ಮತ್ತು ಫಲಿತಾಂಶಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
    medicines: 'ಔಷಧಿಗಳು',
    trackMedicines: 'ನಿಮ್ಮ ಔಷಧಿಗಳು ಮತ್ತು ವೇಳಾಪಟ್ಟಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ',
    manageSymptoms: 'ನಿಮ್ಮ ಲಕ್ಷಣಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ಮುಖ್ಯ ಸೂಚಕಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ, ಪರೀಕ್ಷಾ ಫಲಿತಾಂಶಗಳನ್ನು ವೀಕ್ಷಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಔಷಧಿ ವೇಳಾಪಟ್ಟಿಯ ಮೇಲೆ ಕಾಳಜಿ ವಹಿಸಿ.',
    healthRecords: 'ಆರೋಗ್ಯ ದಾಖಲೆಗಳು'
  }
};

const CARD_DATA = [
  {
    id: 1,
    titleKey: 'symptoms',
    icon: Stethoscope,
    color: ['#96CEB4', '#96CEB4', '#96CEB4'],
    route: 'Symptoms' as keyof RootStackParamList,
    descriptionKey: 'viewSymptoms'
  },
  {
    id: 2,
    titleKey: 'vitals',
    icon: Heart,
    color: ['#96CEB4', '#96CEB4', '#96CEB4'],
    route: 'Vitals' as keyof RootStackParamList,
    descriptionKey: 'checkVitals'
  },
  {
    id: 3,
    titleKey: 'tests',
    icon: ClipboardList,
    color: ['#96CEB4', '#96CEB4', '#96CEB4'],
    route: 'Tests' as keyof RootStackParamList,
    descriptionKey: 'reviewTests'
  },
  {
    id: 4,
    titleKey: 'medicines',
    icon: Pill,
    color: ['#96CEB4', '#96CEB4', '#96CEB4'],
    route: 'Medicines' as keyof RootStackParamList,
    descriptionKey: 'trackMedicines'
  }
];

export default function PrescriptionDetailsScreen() {
  const navigation = useNavigation<Nav>();
 const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const Card = ({ item }: { item: typeof CARD_DATA[0] }) => {
    const Icon = item.icon;
    
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate(item.route)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={item.color}
          style={styles.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.cardContent}>
            <View style={styles.iconContainer}>
              <Icon size={24} color="#FFFFFF" />
            </View>
            <Text style={styles.cardTitle}>{language[item.titleKey]}</Text>
            <Text style={styles.cardDescription}>{language[item.descriptionKey]}</Text>
            <View style={styles.arrowContainer}>
              <View style={styles.arrowCircle}>
                <ChevronLeft size={16} color={item.color[0]} style={styles.arrowIcon} />
              </View>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />
      
      {/* Header */}
      {/* <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
        >
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{language.healthRecords}</Text>
        <View style={styles.headerPlaceholder} />
      </View> */}

      {/* Main Content */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Welcome Section */}
        <View style={styles.welcomeSection}>
          <LinearGradient
            colors={['#ffffff', '#ffffff']}
            style={styles.welcomeGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.welcomeContent}>
              <View style={styles.welcomeIcon}>
                <FileText size={32} color="#FFFFFF" />
              </View>
              <View style={styles.welcomeText}>
                <Text style={styles.welcomeTitle}>{language.medicalRecords}</Text>
                <Text style={styles.welcomeSubtitle}>
                  {language.accessCompleteHealth}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Cards Grid */}
        <View style={styles.cardsGrid}>
          {CARD_DATA.map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <Text style={styles.infoText}>
            {language.manageSymptoms}
          </Text>
        </View>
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
    paddingBottom: 20,
  },
  welcomeSection: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  welcomeGradient: {
    padding: 24,
    borderRadius: 20,
  },
  welcomeContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  welcomeIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  welcomeText: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
  },
  welcomeSubtitle: {
    fontSize: 14,
    color: '#000000',
    lineHeight: 20,
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  card: {
    width: (width - 60) / 2,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  cardGradient: {
    borderRadius: 20,
    padding: 20,
    minHeight: 160,
  },
  cardContent: {
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 16,
    marginBottom: 16,
  },
  arrowContainer: {
    alignItems: 'flex-end',
    marginTop: 'auto',
  },
  arrowCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowIcon: {
    transform: [{ rotate: '180deg' }],
  },
  infoSection: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 10,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
});