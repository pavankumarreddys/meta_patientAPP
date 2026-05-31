import React, { useState, useEffect } from 'react';
import { 
  SafeAreaView, 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert, 
  TextInput,
  Dimensions,
  Linking
} from 'react-native';
import { Calendar, Clock, MapPin, Download, FileText, Search } from 'lucide-react-native';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import LinearGradient from 'react-native-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRADIENT = {
  colors: ['#19b699', '#19b699', '#0d6e5a'],
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;
// Language Translations
const TRANSLATIONS = {
  English: {
    // Header & Titles
    medicalReports: 'Medical Reports',
    loadingReports: 'Loading your medical reports...',
    noReportsFound: 'No reports found',
    medicalReport: 'Medical Report',
    
    // File Types
    imageReport: 'Image Report',
    pdfReport: 'PDF Report',
    diagnosticReport: 'Diagnostic Report',
    
    // Labels
    date: 'Date',
    time: 'Time',
    status: 'Status',
    completed: 'Completed',
    
    // Actions
    view: 'View',
    download: 'Download',
    refreshReports: 'Refresh Reports',
    openFile: 'Open File',
    openInBrowser: 'Open in Browser',
    
    // Messages
    error: 'Error',
    failedToLoad: 'Failed to load reports. Please try again.',
    noFileAvailable: 'No file available for download',
    invalidUrl: 'Invalid file URL',
    cannotOpenFile: 'Cannot Open File',
    noAppFound: 'No App Found',
    
    // Search
    searchReports: 'Search reports...',
    noMatchSearch: 'No reports match your search.',
    noReportsAvailable: 'There are no medical reports available at the moment.',
    
    // Locations
    mainHospital: 'Main Hospital, City Center',
    diagnosticCenter: 'Diagnostic Center, Branch Office',
    labFacility: 'Lab Facility, Downtown',
    medicalCenter: 'Medical Diagnostic Center',
    
    // Sample Data
    drSpecialist: 'Dr. Specialist',
     opd: 'OPD',
    ipd: 'IPD',
  },
  Telugu: {
    // Header & Titles
    medicalReports: 'మెడికల్ రిపోర్ట్లు',
    loadingReports: 'మీ మెడికల్ రిపోర్ట్లు లోడ్ అవుతున్నాయి...',
    noReportsFound: 'రిపోర్ట్లు కనుగొనబడలేదు',
    medicalReport: 'మెడికల్ రిపోర్ట్',
    
    // File Types
    imageReport: 'ఇమేజ్ రిపోర్ట్',
    pdfReport: 'PDF రిపోర్ట్',
    diagnosticReport: 'డయాగ్నోస్టిక్ రిపోర్ట్',
    
    // Labels
    date: 'తేదీ',
    time: 'సమయం',
    location: 'స్థానం',
    category: 'వర్గం',
    referredBy: 'రిఫర్ చేసినవారు',
    status: 'స్టేటస్',
    completed: 'పూర్తయింది',
    
    // Actions
    view: 'వీక్షించండి',
    download: 'డౌన్లోడ్',
    refreshReports: 'రిపోర్ట్లను రిఫ్రెష్ చేయండి',
    openFile: 'ఫైల్ తెరవండి',
    openInBrowser: 'బ్రౌజర్లో తెరవండి',
    
    // Messages
    error: 'లోపం',
    failedToLoad: 'రిపోర్ట్లను లోడ్ చేయడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    noFileAvailable: 'డౌన్లోడ్ కోసం ఫైల్ అందుబాటులో లేదు',
    invalidUrl: 'చెల్లని ఫైల్ URL',
    cannotOpenFile: 'ఫైల్ తెరవడం సాధ్యం కాదు',
    noAppFound: 'ఏప్ కనుగొనబడలేదు',
    
    // Search
    searchReports: 'రిపోర్ట్లను వెతకండి...',
    noMatchSearch: 'మీ శోధనకు సరిపోలే రిపోర్ట్లు లేవు.',
    noReportsAvailable: 'ప్రస్తుతం మెడికల్ రిపోర్ట్లు అందుబాటులో లేవు.',
    
    // Locations
    mainHospital: 'మెయిన్ హాస్పిటల్, సిటీ సెంటర్',
    diagnosticCenter: 'డయాగ్నోస్టిక్ సెంటర్, బ్రాంచ్ ఆఫీస్',
    labFacility: 'ల్యాబ్ సదుపాయం, డౌన్టౌన్',
    medicalCenter: 'మెడికల్ డయాగ్నోస్టిక్ సెంటర్',
    
    // Sample Data
    drSpecialist: 'డాక్టర్ స్పెషలిస్ట్',
     opd: 'ఓపీడీ',
    ipd: 'ఐపీడీ'
  },
  Hindi: {
    // Header & Titles
    medicalReports: 'मेडिकल रिपोर्ट्स',
    loadingReports: 'आपकी मेडिकल रिपोर्ट्स लोड हो रही हैं...',
    noReportsFound: 'कोई रिपोर्ट नहीं मिली',
    medicalReport: 'मेडिकल रिपोर्ट',
    
    // File Types
    imageReport: 'इमेज रिपोर्ट',
    pdfReport: 'PDF रिपोर्ट',
    diagnosticReport: 'डायग्नोस्टिक रिपोर्ट',
    
    // Labels
    date: 'तारीख',
    time: 'समय',
    location: 'स्थान',
    category: 'श्रेणी',
    referredBy: 'द्वारा संदर्भित',
    status: 'स्थिति',
    completed: 'पूर्ण',
    
    // Actions
    view: 'देखें',
    download: 'डाउनलोड',
    refreshReports: 'रिपोर्ट्स रिफ्रेश करें',
    openFile: 'फ़ाइल खोलें',
    openInBrowser: 'ब्राउज़र में खोलें',
    
    // Messages
    error: 'त्रुटि',
    failedToLoad: 'रिपोर्ट्स लोड करने में विफल। कृपया पुनः प्रयास करें।',
    noFileAvailable: 'डाउनलोड के लिए कोई फ़ाइल उपलब्ध नहीं',
    invalidUrl: 'अमान्य फ़ाइल URL',
    cannotOpenFile: 'फ़ाइल नहीं खोल सकते',
    noAppFound: 'कोई ऐप नहीं मिला',
    
    // Search
    searchReports: 'रिपोर्ट्स खोजें...',
    noMatchSearch: 'आपकी खोज से मेल खाने वाली कोई रिपोर्ट नहीं।',
    noReportsAvailable: 'इस समय कोई मेडिकल रिपोर्ट उपलब्ध नहीं है।',
    
    // Locations
    mainHospital: 'मुख्य अस्पताल, सिटी सेंटर',
    diagnosticCenter: 'डायग्नोस्टिक सेंटर, ब्रांच ऑफिस',
    labFacility: 'लैब सुविधा, डाउनटाउन',
    medicalCenter: 'मेडिकल डायग्नोस्टिक सेंटर',
    
    // Sample Data
    drSpecialist: 'डॉ. स्पेशलिस्ट',
     opd: 'ओपीडी',
    ipd: 'आईपीडी'
  },
  Tamil: {
    // Header & Titles
    medicalReports: 'மருத்துவ அறிக்கைகள்',
    loadingReports: 'உங்கள் மருத்துவ அறிக்கைகள் ஏற்றப்படுகின்றன...',
    noReportsFound: 'அறிக்கைகள் காணப்படவில்லை',
    medicalReport: 'மருத்துவ அறிக்கை',
    
    // File Types
    imageReport: 'பட அறிக்கை',
    pdfReport: 'PDF அறிக்கை',
    diagnosticReport: 'நோயறிதல் அறிக்கை',
    
    // Labels
    date: 'தேதி',
    time: 'நேரம்',
    location: 'இடம்',
    category: 'வகை',
    referredBy: 'பரிந்துரைக்கப்பட்டவர்',
    status: 'நிலை',
    completed: 'முடிந்தது',
    
    // Actions
    view: 'காண்க',
    download: 'பதிவிறக்க',
    refreshReports: 'அறிக்கைகளை புதுப்பிக்கவும்',
    openFile: 'கோப்பை திறக்கவும்',
    openInBrowser: 'உலாவியில் திறக்கவும்',
    
    // Messages
    error: 'பிழை',
    failedToLoad: 'அறிக்கைகளை ஏற்ற முடியவில்லை. தயவு செய்து மீண்டும் முயற்சிக்கவும்.',
    noFileAvailable: 'பதிவிறக்கத்திற்கு கோப்பு இல்லை',
    invalidUrl: 'தவறான கோப்பு URL',
    cannotOpenFile: 'கோப்பை திறக்க முடியாது',
    noAppFound: 'பயன்பாடு காணப்படவில்லை',
    
    // Search
    searchReports: 'அறிக்கைகளை தேடவும்...',
    noMatchSearch: 'உங்கள் தேடலுடன் பொருந்தும் அறிக்கைகள் இல்லை.',
    noReportsAvailable: 'தற்போது மருத்துவ அறிக்கைகள் எதுவும் இல்லை.',
    
    // Locations
    mainHospital: 'முதன்மை மருத்துவமனை, நகர மையம்',
    diagnosticCenter: 'நோயறிதல் மையம், கிளை அலுவலகம்',
    labFacility: 'ஆய்வக வசதி, நகர்மையம்',
    medicalCenter: 'மருத்துவ நோயறிதல் மையம்',
    
    // Sample Data
    drSpecialist: 'டாக்டர். நிபுணர்',
    opd: 'ஓபிடி',
    ipd: 'ஐபிடி'
  },
  Kannada: {
    // Header & Titles
    medicalReports: 'ಮೆಡಿಕಲ್ ರಿಪೋರ್ಟ್‌ಗಳು',
    loadingReports: 'ನಿಮ್ಮ ಮೆಡಿಕಲ್ ರಿಪೋರ್ಟ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    noReportsFound: 'ರಿಪೋರ್ಟ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    medicalReport: 'ಮೆಡಿಕಲ್ ರಿಪೋರ್ಟ್',
    
    // File Types
    imageReport: 'ಚಿತ್ರ ರಿಪೋರ್ಟ್',
    pdfReport: 'PDF ರಿಪೋರ್ಟ್',
    diagnosticReport: 'ಡಯಾಗ್ನೋಸ್ಟಿಕ್ ರಿಪೋರ್ಟ್',
    
    // Labels
    date: 'ದಿನಾಂಕ',
    time: 'ಸಮಯ',
    location: 'ಸ್ಥಳ',
    category: 'ವರ್ಗ',
    referredBy: 'ರೆಫರ್ ಮಾಡಿದವರು',
    status: 'ಸ್ಥಿತಿ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    
    // Actions
    view: 'ವೀಕ್ಷಿಸಿ',
    download: 'ಡೌನ್‌ಲೋಡ್',
    refreshReports: 'ರಿಪೋರ್ಟ್‌ಗಳನ್ನು ರಿಫ್ರೆಶ್ ಮಾಡಿ',
    openFile: 'ಫೈಲ್ ತೆರೆಯಿರಿ',
    openInBrowser: 'ಬ್ರೌಸರ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    
    // Messages
    error: 'ದೋಷ',
    failedToLoad: 'ರಿಪೋರ್ಟ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    noFileAvailable: 'ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಫೈಲ್ ಲಭ್ಯವಿಲ್ಲ',
    invalidUrl: 'ಅಮಾನ್ಯ ಫೈಲ್ URL',
    cannotOpenFile: 'ಫೈಲ್ ತೆರೆಯಲು ಸಾಧ್ಯವಿಲ್ಲ',
    noAppFound: 'ಯಾವುದೇ ಅಪ್ಲಿಕೇಶನ್ ಕಂಡುಬಂದಿಲ್ಲ',
    
    // Search
    searchReports: 'ರಿಪೋರ್ಟ್‌ಗಳನ್ನು ಹುಡುಕಿ...',
    noMatchSearch: 'ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದಿಕೆಯಾಗುವ ರಿಪೋರ್ಟ್‌ಗಳು ಇಲ್ಲ.',
    noReportsAvailable: 'ಪ್ರಸ್ತುತ ಮೆಡಿಕಲ್ ರಿಪೋರ್ಟ್‌ಗಳು ಲಭ್ಯವಿಲ್ಲ.',
    
    // Locations
    mainHospital: 'ಮುಖ್ಯ ಆಸ್ಪತ್ರೆ, ನಗರ ಕೇಂದ್ರ',
    diagnosticCenter: 'ಡಯಾಗ್ನೋಸ್ಟಿಕ್ ಸೆಂಟರ್, ಶಾಖೆ ಕಚೇರಿ',
    labFacility: 'ಲ್ಯಾಬ್ ಸೌಲಭ್ಯ, ಡೌನ್‌ಟೌನ್',
    medicalCenter: 'ಮೆಡಿಕಲ್ ಡಯಾಗ್ನೋಸ್ಟಿಕ್ ಸೆಂಟರ್',
    
    // Sample Data
    drSpecialist: 'ಡಾಕ್ಟರ್. ಸ್ಪೆಷಲಿಸ್ಟ್',
      opd: 'ಒಪಿಡಿ',
    ipd: 'ಐಪಿಡಿ'
  }
};

const ReportsScreen = () => {
  const [reports, setReports] = useState([]);
  const [ipdReports, setIpdReports] = useState([]); // IPD
  const [activeTab, setActiveTab] = useState<'OPD' | 'IPD'>('OPD');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
    const patientId = useSelector((s: RootState) => s.patientId);

const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await apiRequest(`/attachment/getAllAttachmentsByPatientID/${patientId}`);
      
      if (response && response.attachments && response.attachments.length > 0) {
        const transformedReports = response.attachments.map((attachment, index) => ({
          id: attachment.id || index + 1,
          title: attachment.fileName || `${language.medicalReport} ${index + 1}`,
          date: formatDate(attachment.addedOn),
          time: formatTime(attachment.addedOn),
          status: language.completed,
          statusColor: '#10B981',
          bgColor: '#ECFDF5',
          fileUrl: attachment.fileURL,
          fileName: attachment.fileName,
          mimeType: attachment.mimeType,
          category: attachment.category,
          originalData: attachment,
          patientStartStatus: attachment?.patientStartStatus,
        }));
        
         const hasFlag = transformedReports.some(r =>
          r?.patientStartStatus === 1 || r?.patientStartStatus === 2
        );
        if (hasFlag) {
          const opdReports = transformedReports?.filter(r => r?.patientStartStatus === 1);
          const ipdReports = transformedReports?.filter(r => r?.patientStartStatus === 2);
          setReports(opdReports);
          setIpdReports(ipdReports);
        } else {
          // fallback: all under OPD
          setReports(transformedReports);
          setIpdReports([]);
        }
      } else {
        setReports([]);
        setIpdReports([]);
      }
    } catch (error) {
      Alert.alert(language.error, language.failedToLoad);
      setReports([]);
      setIpdReports([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return `${language.date} not available`;
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return `${language.date} not available`;
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return `${language.time} not available`;
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return `${language.time} not available`;
    }
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.startsWith('image/')) {
      return '🖼️';
    } else if (mimeType === 'application/pdf') {
      return '📄';
    } else {
      return '📋';
    }
  };

  const handleDownload = async (report) => {
    try {


      if (!report.fileUrl) {
        Alert.alert(language.error, language.noFileAvailable);
        return;
      }

      // Validate and clean the URL
      let fileUrl = report.fileUrl;
      
      // Check if URL is valid
      if (!fileUrl.startsWith('http')) {
        Alert.alert(language.error, language.invalidUrl);
        return;
      }

      // For S3 URLs, we might need to handle them differently
      // Try to open the URL directly first
      const supported = await Linking.canOpenURL(fileUrl);
      
      if (supported) {
        await Linking.openURL(fileUrl);
      } else {
        // If direct opening fails, try to handle different file types
        if (report.mimeType?.startsWith('image/')) {
          // For images, we can try to open in browser
          await Linking.openURL(fileUrl);
        } else if (report.mimeType === 'application/pdf') {
          // For PDFs, try to open in browser
          await Linking.openURL(fileUrl);
        } else {
          Alert.alert(
            language.cannotOpenFile,
            `This file type (${report.mimeType || 'unknown'}) cannot be opened directly. Would you like to try opening in browser?`,
            [
              { text: 'Cancel', style: 'cancel' },
              { 
                text: language.openInBrowser, 
                onPress: () => Linking.openURL(fileUrl)
              }
            ]
          );
        }
      }
    } catch (error) {
      console.error('Download error:', error);
      
      // More specific error messages
      if (error.message.includes('No app')) {
        Alert.alert(
          language.noAppFound,
          'No application found to open this file type. Please install a compatible app or try opening in browser.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: language.openInBrowser, 
              onPress: () => Linking.openURL(report.fileUrl)
            }
          ]
        );
      } else if (error.message.includes('URL')) {
        Alert.alert(language.error, language.invalidUrl);
      } else {
        Alert.alert(
          language.error, 
          'Failed to open file. Please try again or contact support.',
          [
            { text: 'OK', style: 'default' },
            { 
              text: 'Retry', 
              onPress: () => handleDownload(report)
            }
          ]
        );
      }
    }
  };

  const handleViewReport = (report) => {
    if (report.mimeType?.startsWith('image/')) {
      Alert.alert(
        'View Image Report',
        `Would you like to view ${report.fileName}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: language.view, 
            onPress: () => handleDownload(report)
          },
          { 
            text: language.download, 
            onPress: () => handleDownload(report)
          }
        ]
      );
    } else {
      Alert.alert(
        'View Report',
        `How would you like to open ${report.fileName}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: language.openFile, 
            onPress: () => handleDownload(report)
          },
          {
            text: language.openInBrowser,
            onPress: () => Linking.openURL(report.fileUrl)
          }
        ]
      );
    }
  };

  const getFileTypeText = (mimeType) => {
    if (mimeType?.startsWith('image/')) {
      return language.imageReport;
    } else if (mimeType === 'application/pdf') {
      return language.pdfReport;
    } else {
      return language.medicalReport;
    }
  };

 const selectedReports = (activeTab === 'OPD' ? reports : ipdReports);
  const filteredReports = selectedReports.filter(report => 
    report.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.date.toLowerCase().includes(searchQuery.toLowerCase())
  );
const ReportCard = ({ report }) => (
  <View style={styles.reportCard}>
    {/* Header Section */}
    <View style={styles.reportHeader}>
      <View style={styles.titleContainer}>
        <View style={styles.titleTextContainer}>
          <Text style={styles.reportTitle} numberOfLines={2}>
            {report.fileName}
          </Text>
          <Text style={styles.fileTypeText}>
            {getFileTypeText(report.mimeType)}
          </Text>
        </View>
      </View>
      <TouchableOpacity 
        style={styles.downloadButton}
        onPress={() => handleDownload(report)}
      >
        <LinearGradient
          colors={['#19b699', '#128b76']}
          style={styles.downloadButtonGradient}
        >
          {/* <Download size={14} color="#FFFFFF" /> */}
          <Text style={styles.downloadText}>
            {report.mimeType?.startsWith('image/') ? language.view : language.download}
          </Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
    
    {/* Info Section - Only Date and Time */}
    <View style={styles.reportInfo}>
      <View style={styles.infoRow}>
        <View style={styles.infoItem}>
          <Calendar size={14} color="#6B7280" />
          <Text style={styles.infoText}>{report.date}</Text>
        </View>
      
      </View>
      <View style={styles.infoRow}>
        <View style={styles.infoItem}>
          <Clock size={14} color="#6B7280" />
          <Text style={styles.infoText}>{report.time}</Text>
        </View>
      </View>
    </View>
    
    {/* Footer Section */}
    <View style={styles.reportFooter}>
      <View style={styles.statusBadge}>
        <View style={[styles.statusDot, { backgroundColor: report.statusColor }]} />
        <Text style={[styles.statusText, { color: report.statusColor }]}>
          {report.status}
        </Text>
      </View>
    </View>
  </View>
);
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']}
            style={styles.loadingGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <ActivityIndicator size="large" color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.loadingText}>{language.loadingReports}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
  
      <View style={styles.contentContainer}>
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
 
        {/* Reports List */}
        {filteredReports.length > 0 ? (
          <ScrollView 
            style={styles.scrollView} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {filteredReports.map(report => (
              <ReportCard key={report.id} report={report} />
            ))}
            <View style={styles.listSpacer} />
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <LinearGradient
              colors={['#9CA3AF', '#6B7280', '#4B5563']}
              style={styles.emptyIconContainer}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <FileText size={32} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.emptyText}>{language.noReportsFound}</Text>
            <Text style={styles.emptySubtext}>
              {searchQuery ? language.noMatchSearch : language.noReportsAvailable}
            </Text>
          </View>
        )}
      </View>
      <Footer/>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F9FAFB'
  },
  headerGradient: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  searchContainer: {
    marginBottom: 8,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchTextInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#111827',
  },
  clearSearch: {
    fontSize: 16,
    color: '#6B7280',
    padding: 4,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
    marginTop: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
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
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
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
    marginBottom: 24,
    lineHeight: 20,
  },
  retryButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  retryButtonGradient: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  listSpacer: {
    height: 16,
  },
  reportCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  titleTextContainer: {
    flex: 1,
  },
  reportTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 20,
    marginBottom: 2,
  },
  fileTypeText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  reportInfo: {
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 6,
    flex: 1,
  },
  referredText: {
    fontSize: 13,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 2,
  },
  reportFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#ECFDF5',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  downloadButton: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  downloadButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  downloadText: {
    fontSize: 12,
    color: '#FFFFFF',
    marginLeft: 4,
    fontWeight: '600',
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

export default ReportsScreen;