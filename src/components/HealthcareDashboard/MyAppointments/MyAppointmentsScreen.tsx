import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
  Pressable,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { Calendar, Bell, User, Clock, MapPin, MoreVertical, CheckCircle, X, Eye, ChevronLeft } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../Routing/NavigationTypes';
import { apiRequest, fetchPatientData } from '../../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LinearGradient from 'react-native-linear-gradient';
import Footer from '../Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../../Store';
const { width: SCREEN_WIDTH } = Dimensions.get('window');

type Nav = NativeStackNavigationProp<RootStackParamList, 'MyAppointments'>;

type ApiAppointment = {
  appointmentID: string;
  doctorID: string;
  status: string;
  doctorName: string;
  services: string;
  patientName: string;
  age: number;
  gender: string;
  mobileNumber: string;
  email: string;
  appointmentDate: string;
  timeSlot: string;
  hospitalID: string;
  departmentID: string;
  patientTimelineID: string;
  patientStartStatus: number;
  patientEndStatus: number | null;
};

type Appointment = {
  id: string;
  doctor: string;
  specialty: string;
  date: string;
  time: string;
  location: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  fee: string;
  doctorId: string;
  category: 'upcoming' | 'completed' | 'cancelled';
  reason?: string;
  profileImage?: string;
  hospitalId: string;
  patientName: string;
  age: number;
  gender: string;
  mobileNumber: string;
  email: string;
  appointmentDate: string;
  departmentID: string;
  patientTimelineID: string;
  patientStartStatus: number;
  patientEndStatus: number | null;
};

// Language Translations
const TRANSLATIONS = {
  English: {
    myAppointments: 'My Appointments',
    selectDate: 'Select Date',
    selectedDate: 'Selected Date',
    filterByDate: 'Filter by Date',
    bookingDetails: 'Booking Details',
    importantReminders: 'Important Reminders',
    upcoming: 'Upcoming',
    completed: 'Completed',
    cancelled: 'Cancelled',
    confirmed: 'Confirmed',
    status: 'Status',
    opdFee: 'OPD Fee',
    reason: 'Reason',
    view: 'View',
    cancel: 'Cancel',
    rebook: '🔄 Rebook',
    prescription: '📋 Prescription',
    retry: 'Retry',
    loadingAppointments: 'Loading appointments...',
    failedToLoad: 'Failed to load appointments. Please try again.',
    noAppointmentsFound: 'No {tab} appointments found',
    tryDifferentDate: 'Try selecting a different date',
    appointmentCancelled: 'Appointment cancelled',
    monthNames: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ],
    weekDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  Telugu: {
    myAppointments: 'నా అపాయింట్‌మెంట్లు',
    selectDate: 'తేదీని ఎంచుకోండి',
    selectedDate: 'ఎంచుకున్న తేదీ',
    filterByDate: 'తేదీ ద్వారా ఫిల్టర్ చేయండి',
    bookingDetails: 'బుకింగ్ వివరాలు',
    importantReminders: 'ముఖ్యమైన గుర్తుచేసుకోవలసినవి',
    upcoming: 'రాబోయే',
    completed: 'పూర్తయింది',
    cancelled: 'రద్దు చేయబడింది',
    confirmed: 'నిర్ధారించబడింది',
    status: 'స్థితి',
    opdFee: 'OPD ఫీజు',
    reason: 'కారణం',
    view: 'చూడండి',
    cancel: 'రద్దు చేయండి',
    rebook: '🔄 మళ్లీ బుక్ చేయండి',
    prescription: '📋 ప్రిస్క్రిప్షన్',
    retry: 'మళ్లీ ప్రయత్నించండి',
    loadingAppointments: 'అపాయింట్‌మెంట్లు లోడ్ అవుతున్నాయి...',
    failedToLoad: 'అపాయింట్‌మెంట్లను లోడ్ చేయడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    noAppointmentsFound: '{tab} అపాయింట్‌మెంట్లు కనుగొనబడలేదు',
    tryDifferentDate: 'వేరే తేదీని ఎంచుకోండి',
    appointmentCancelled: 'అపాయింట్‌మెంట్ రద్దు చేయబడింది',
    monthNames: [
      'జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్',
      'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'
    ],
    weekDays: ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'],
  },
  Hindi: {
    myAppointments: 'मेरी अपॉइंटमेंट',
    selectDate: 'तारीख चुनें',
    selectedDate: 'चयनित तारीख',
    filterByDate: 'तारीख से फिल्टर करें',
    bookingDetails: 'बुकिंग विवरण',
    importantReminders: 'महत्वपूर्ण अनुस्मारक',
    upcoming: 'आगामी',
    completed: 'पूर्ण',
    cancelled: 'रद्द',
    confirmed: 'पुष्टि हुई',
    status: 'स्थिति',
    opdFee: 'OPD शुल्क',
    reason: 'कारण',
    view: 'देखें',
    cancel: 'रद्द करें',
    rebook: '🔄 पुनः बुक करें',
    prescription: '📋 प्रिस्क्रिप्शन',
    retry: 'पुनः प्रयास करें',
    loadingAppointments: 'अपॉइंटमेंट लोड हो रही हैं...',
    failedToLoad: 'अपॉइंटमेंट लोड करने में विफल। कृपया पुनः प्रयास करें।',
    noAppointmentsFound: 'कोई {tab} अपॉइंटमेंट नहीं मिली',
    tryDifferentDate: 'कोई अन्य तारीख चुनें',
    appointmentCancelled: 'अपॉइंटमेंट रद्द हो गई',
    monthNames: [
      'जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
      'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
    ],
    weekDays: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  },
  Tamil: {
    myAppointments: 'என் பதிவுகள்',
    selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
    selectedDate: 'தேர்ந்தெடுக்கப்பட்ட தேதி',
    filterByDate: 'தேதியால் வடிகட்டவும்',
    bookingDetails: 'பதிவு விவரங்கள்',
    importantReminders: 'முக்கியமான நினைவூட்டல்கள்',
    upcoming: 'வரவிருக்கும்',
    completed: 'முடிந்தது',
    cancelled: 'ரத்து செய்யப்பட்டது',
    confirmed: 'உறுதிப்படுத்தப்பட்டது',
    status: 'நிலை',
    opdFee: 'OPD கட்டணம்',
    reason: 'காரணம்',
    view: 'காண்க',
    cancel: 'ரத்து செய்யவும்',
    rebook: '🔄 மீண்டும் பதிவு செய்யவும்',
    prescription: '📋 மருந்துப்பதிவு',
    retry: 'மீண்டும் முயற்சிக்கவும்',
    loadingAppointments: 'பதிவுகள் ஏற்றப்படுகின்றன...',
    failedToLoad: 'பதிவுகளை ஏற்ற முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
    noAppointmentsFound: '{tab} பதிவுகள் கிடைக்கவில்லை',
    tryDifferentDate: 'வேறு தேதியைத் தேர்ந்தெடுக்கவும்',
    appointmentCancelled: 'பதிவு ரத்து செய்யப்பட்டது',
    monthNames: [
      'ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்',
      'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'
    ],
    weekDays: ['ஞாயி', 'திங்', 'செவ்', 'புதன்', 'வியா', 'வெள்', 'சனி'],
  },
  Kannada: {
    myAppointments: 'ನನ್ನ ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
    selectDate: 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectedDate: 'ಆಯ್ಕೆ ಮಾಡಿದ ದಿನಾಂಕ',
    filterByDate: 'ದಿನಾಂಕದಿಂದ ಫಿಲ್ಟರ್ ಮಾಡಿ',
    bookingDetails: 'ಬುಕಿಂಗ್ ವಿವರಗಳು',
    importantReminders: 'ಮುಖ್ಯವಾದ ನೆನಪಿನ ಸೂಚನೆಗಳು',
    upcoming: 'ಮುಂಬರುವ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    cancelled: 'ರದ್ದುಗೊಂಡಿದೆ',
    confirmed: 'ಖಚಿತಪಡಿಸಲಾಗಿದೆ',
    status: 'ಸ್ಥಿತಿ',
    opdFee: 'OPD ಶುಲ್ಕ',
    reason: 'ಕಾರಣ',
    view: 'ನೋಡಿ',
    cancel: 'ರದ್ದು ಮಾಡಿ',
    rebook: '🔄 ಮರುಬುಕ್ ಮಾಡಿ',
    prescription: '📋 ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್',
    retry: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    loadingAppointments: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    failedToLoad: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.',
    noAppointmentsFound: '{tab} ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
    tryDifferentDate: 'ವಿಭಿನ್ನ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    appointmentCancelled: 'ಎಪಾಯಿಂಟ್‌ಮೆಂಟ್ ರದ್ದುಗೊಂಡಿದೆ',
    monthNames: [
      'ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್',
      'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'
    ],
    weekDays: ['ಭಾನು', 'ಸೋಮ', 'ಮಂಗಳ', 'ಬುಧ', 'ಗುರು', 'ಶುಕ್ರ', 'ಶನಿ'],
  }
};

// Helper functions
const getApiDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDisplayDate = (date: Date): string => {
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const getFormattedTime = (timeString: string): string => {
  const time = timeString.split(':');
  const hours = parseInt(time[0]);
  const minutes = time[1];
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const formattedHours = hours % 12 || 12;
  return `${formattedHours}:${minutes} ${ampm}`;
};

const getAppointmentCategory = (status: string, patientEndStatus: number | null): 'upcoming' | 'completed' | 'cancelled' => {
  const statusLower = status?.toLowerCase() || '';

  switch (statusLower) {
    case 'cancelled':
    case 'canceled':
      return 'cancelled';
    case 'completed':
      return 'completed';
    case 'scheduled':
    default:
      return 'upcoming';
  }
};

const getAppointmentStatus = (status: string, patientEndStatus: number | null): 'Confirmed' | 'Completed' | 'Cancelled' => {
  const statusLower = status?.toLowerCase() || '';

  switch (statusLower) {
    case 'cancelled':
    case 'canceled':
      return 'Cancelled';
    case 'completed':
      return 'Completed';
    case 'scheduled':
    default:
      return 'Confirmed';
  }
};

// Calendar Component
const CalendarModal = ({
  visible,
  onClose,
  selectedDate,
  onDateSelect,
  currentLanguage
}: {
  visible: boolean;
  onClose: () => void;
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  currentLanguage: string;
}) => {
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth());
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear());

  const today = new Date();

  // Get days in current month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const days = [];
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(currentYear, currentMonth, i));
  }

  const language = TRANSLATIONS[currentLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;
  const monthNames = language.monthNames;
  const weekDays = language.weekDays;

  const goToPreviousMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

const isPastDate = (date: Date): boolean => {
  return false; // Allow all dates including past dates
};

  const handleDateSelect = (date: Date) => {
    // if (!isPastDate(date)) {
      onDateSelect(date);
      onClose();
    // }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.calendarOverlay}>
        <View style={styles.calendarContainer}>
          <View style={styles.calendarHeader}>
            <Text style={styles.calendarTitle}>{language.selectDate}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <View style={styles.monthNavigation}>
            <TouchableOpacity onPress={goToPreviousMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.monthYearText}>
              {monthNames[currentMonth]} {currentYear}
            </Text>
            <TouchableOpacity onPress={goToNextMonth} style={styles.navButton}>
              <Text style={styles.navButtonText}>›</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.daysGrid}>
            {weekDays.map(day => (
              <Text key={day} style={styles.weekDayText}>{day}</Text>
            ))}

            {days.map((day, index) => {
              const isSelected = day.toDateString() === selectedDate.toDateString();
              const isToday = day.toDateString() === today.toDateString();
              const isPast = isPastDate(day);

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayButton,
                    isSelected && styles.selectedDayButton,
                    isToday && styles.todayButton,
                    isPast && styles.pastDayButton,
                  ]}
                  onPress={() => handleDateSelect(day)}
                  disabled={isPast}
                >
                  <Text style={[
                    styles.dayText,
                    isSelected && styles.selectedDayText,
                    isToday && !isSelected && styles.todayText,
                    isPast && styles.pastDayText,
                  ]}>
                    {day.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.selectedDateContainer}>
            <Text style={styles.selectedDateLabel}>{language.selectedDate}:</Text>
            <Text style={styles.selectedDateText}>
              {getDisplayDate(selectedDate)}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function MyAppointmentsScreen() {
  const navigation = useNavigation<Nav>();
  const [selectedTab, setSelectedTab] = useState<'upcoming' | 'completed' | 'cancelled'>('upcoming');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [displayDate, setDisplayDate] = useState<string>(getDisplayDate(new Date()));
  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [modalPosition, setModalPosition] = useState({ x: 0, y: 0 });
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
 const patientId = useSelector((s: RootState) => s.patientId); 
const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
  const [consultationFees, setConsultationFees] = useState<Record<string, number>>({});

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);


  // Get translations based on current language
  const language = TRANSLATIONS[effectiveLanguage as keyof typeof TRANSLATIONS] || TRANSLATIONS.English;

  // Get API endpoint based on selected tab
  const getApiEndpoint = (tab: 'upcoming' | 'completed' | 'cancelled'): string => {
    const statusMap = {
      upcoming: 'scheduled',
      completed: 'completed',
      cancelled: 'canceled'
    };
    return statusMap[tab];
  };

  // Fetch appointments from API
  const fetchAppointments = async (date: Date = selectedDate, tab: 'upcoming' | 'completed' | 'cancelled' = selectedTab) => {
    try {
      setLoading(true);
      setError(null);

      const apiDate = getApiDate(date);
      const endpointType = getApiEndpoint(tab);

      const endpoint = `/patient/getPatientAppointments/${endpointType}/${patientId}?startDate=${apiDate}`;
      const response = await apiRequest(endpoint, 'GET');

      if (response?.status === 200 && response?.data && Array.isArray(response?.data)) {
      const apiAppointments: ApiAppointment[] = response.data;
      const feeCache: Record<string, number> = { ...consultationFees };

      const pairsToFetch = Array.from(
        new Set(
          apiAppointments
            .map(a =>
              a.doctorID && a.hospitalID
                ? `${a.doctorID}-${a.hospitalID}`
                : null
            )
            .filter(Boolean) as string[]
        )
      ).filter(key => feeCache[key] == null);

      if (pairsToFetch.length > 0) {
        await Promise.all(
          pairsToFetch.map(async key => {
            try {
              const [doctorId, hospitalId] = key.split('-');
              const feeRes = await apiRequest(
                `/user/consultationFee/active/${doctorId}/${hospitalId}`,
                'GET'
              );

              if (feeRes?.message === 'success' && feeRes?.data?.fee != null) {
                feeCache[key] = feeRes.data.fee;
              } else {
                feeCache[key] = 0; // fallback
              }
            } catch (e) {
              feeCache[key] = 0; // fallback
            }
          })
        );

        setConsultationFees(feeCache);
      }
      // ---- END NEW ----

      const transformedAppointments: Appointment[] = apiAppointments?.map((apiAppointment: ApiAppointment, index: number) => {
          const category = getAppointmentCategory(apiAppointment?.status, apiAppointment?.patientEndStatus);
          const statusDisplay = getAppointmentStatus(apiAppointment?.status, apiAppointment?.patientEndStatus);

          let displayDate;
          try {
            const [year, month, day] = apiAppointment?.appointmentDate?.split('-')?.map(Number);
            const appointmentDateObj = new Date(year, month - 1, day);
            displayDate = getDisplayDate(appointmentDateObj);
          } catch (error) {
            displayDate = 'Invalid Date';
          }

          const feeKey =
            apiAppointment.doctorID && apiAppointment.hospitalID
              ? `${apiAppointment.doctorID}-${apiAppointment.hospitalID}`
              : '';
          const feeValue = feeKey ? feeCache[feeKey] ?? 0 : 0;

          return {
            id: apiAppointment?.appointmentID?.toString() || `appt-${Date.now()}-${index}`,
            doctor: apiAppointment?.doctorName || 'Doctor',
            specialty: apiAppointment.services || 'General Consultation',
            date: displayDate,
            time: getFormattedTime(apiAppointment.timeSlot || '09:00:00'),
            location: `Hospital ID: ${apiAppointment.hospitalID || 'N/A'}`,
            status: statusDisplay,
            fee: `₹${feeValue}`,
            doctorId: apiAppointment.doctorID?.toString() || '',
            category: category,
            reason: (apiAppointment.status?.toLowerCase() === 'cancelled' || apiAppointment.status?.toLowerCase() === 'canceled') ? language.appointmentCancelled : undefined,
            profileImage: undefined,
            hospitalId: apiAppointment.hospitalID?.toString() || '',
            patientName: apiAppointment.patientName || '',
            age: apiAppointment.age || 0,
            gender: apiAppointment.gender || '',
            mobileNumber: apiAppointment.mobileNumber || '',
            email: apiAppointment.email || '',
            appointmentDate: apiAppointment.appointmentDate || '',
            departmentID: apiAppointment.departmentID || '',
            patientTimelineID: apiAppointment.patientTimelineID || '',
            patientStartStatus: apiAppointment.patientStartStatus || 0,
            patientEndStatus: apiAppointment.patientEndStatus || null,
          };
        });

        setAppointments(transformedAppointments);
      } else {
        setAppointments([]);
      }
    } catch (err: any) {
      setError(err.message || language.failedToLoad);
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchAppointments();
  }, []);

  // Handle tab change
  const handleTabChange = (tab: 'upcoming' | 'completed' | 'cancelled') => {
    setSelectedTab(tab);
    fetchAppointments(selectedDate, tab);
  };

  // Handle date selection
  const handleDateSelect = (date: Date) => {
    const selectedDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    setSelectedDate(selectedDate);
    setDisplayDate(getDisplayDate(selectedDate));
    fetchAppointments(selectedDate, selectedTab);
  };

  const getTabs = () => {
    return [
      { key: 'upcoming' as const, label: language.upcoming },
      { key: 'completed' as const, label: language.completed },
      { key: 'cancelled' as const, label: language.cancelled },
    ];
  };
  const showOptions = (appointment: Appointment, pageX: number, pageY: number) => {
    setModalPosition({
      x: Math.max(pageX - 140, 8),
      y: pageY + 8,
    });
    setSelectedAppointment(appointment);
    setOptionsModalVisible(true);
  };

  const hideOptions = () => {
    setOptionsModalVisible(false);
    setSelectedAppointment(null);
  };
const handleViewAppointment = () => {
  hideOptions();
  if (selectedAppointment) {
    navigation.navigate('AppointmentDetails', {
      appointmentData: selectedAppointment,
      doctorId: selectedAppointment.doctorId,
      doctorName: selectedAppointment.doctor,
      specializationName: selectedAppointment.specialty,
      selectedDate: selectedAppointment.appointmentDate,
      selectedTime: selectedAppointment.time,
      appointmentDate: selectedAppointment.date,
      appointmentFee: parseInt(selectedAppointment.fee.replace(/[^\d]/g, ''), 10),
      hospitalId: selectedAppointment.hospitalId,
    });
  }
};
  const getDoctorInitials = (doctorName: string): string => {
    if (!doctorName) return 'DR';

    const cleanName = doctorName.replace(/^Dr\.?\s*/i, '').trim();

    if (!cleanName) return 'DR';

    const names = cleanName.split(' ');

    if (names.length === 1) {
      return names[0].substring(0, 2).toUpperCase();
    }

    const firstName = names[0];
    const lastName = names[names.length - 1];

    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };
 const handleCancelAppointment = () => {
  hideOptions();
  if (selectedAppointment) {
    navigation.navigate('CancelAppointment', {
      appointmentId: selectedAppointment.id,
      doctorName: selectedAppointment.doctor,
      appointmentDate: selectedAppointment.date,
      appointmentTime: selectedAppointment.time,
      hospitalId: selectedAppointment.hospitalId,
      doctorId: selectedAppointment.doctorId,
      specializationName: selectedAppointment.specialty
    });
  }
};



const handleRebookAppointment = async (appointment: Appointment) => {
  hideOptions();
  
  navigation.navigate('SelectSlot', {
    doctorId: appointment.doctorId,
    hospitalId: appointment.hospitalId,
    doctorName: appointment.doctor,
    specializationName: appointment.specialty,
    fromReschedule: false,
    previousAppointmentData: undefined 
  });
};



const handlePrescription = (appointment: Appointment) => {
  hideOptions();
  navigation.navigate('Prescriptions', {
    appointmentData: appointment,
    doctorId: appointment.doctorId,
    hospitalId: appointment.hospitalId,
    appointmentId: appointment.id
  });
};
const handleViewCancelledAppointment = (appointment: Appointment) => {
  hideOptions();
  navigation.navigate('AppointmentDetails', {
    appointmentData: appointment,
    doctorId: appointment.doctorId,
    doctorName: appointment.doctor,
    specializationName: appointment.specialty,
    selectedDate: appointment.appointmentDate,
    selectedTime: appointment.time,
    appointmentDate: appointment.date,
    appointmentFee: parseInt(appointment.fee.replace(/[^\d]/g, ''), 10),
    hospitalId: appointment.hospitalId,
  });
};
  const filteredAppointments = appointments.filter(appointment => {
    return appointment.category === selectedTab;
  });

  const renderAppointmentCard = ({ item }: { item: Appointment }) => {
    const isCompleted = item.category === 'completed';
    const isCancelled = item.category === 'cancelled';

    return (
      <View style={[
        styles.card,
        isCompleted && styles.completedCard,
        isCancelled && styles.cancelledCard
      ]}>
        <View style={styles.cardRow}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#19b699', '#128b76', '#0d6e5a']}
              style={styles.avatarGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.avatarText}>
                {getDoctorInitials(item.doctor)}
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.cardInfo}>
            <Text style={styles.doctorName}>{item.doctor}</Text>
            <Text style={styles.specialty}>{item.specialty}</Text>

            <View style={styles.infoRow}>
              <Calendar size={16} color="#6b7280" />
              <Text style={styles.infoText}>{item.date}</Text>
              <Clock size={16} color="#6b7280" style={{ marginLeft: 12 }} />
              <Text style={styles.infoText}>{item.time}</Text>
            </View>

            <View style={styles.statusRow}>
              <View style={[
                styles.statusBadge,
                isCompleted && styles.completedBadge,
                isCancelled && styles.cancelledBadge
              ]}>
                {!isCancelled && <CheckCircle size={14} color={isCompleted ? "#1976D2" : "#4CAF50"} />}
                <Text style={[
                  styles.statusText,
                  isCompleted && styles.completedStatusText,
                  isCancelled && styles.cancelledStatusText
                ]}>
                  {item.status}
                </Text>
              </View>

              {!isCancelled && (
                <Text style={styles.feeText}>{language.opdFee}: {item.fee}</Text>
              )}
            </View>

           {/* {isCompleted && (
  <View style={styles.actionButtonsRow}>
    <TouchableOpacity 
      style={styles.rebookButton} 
      onPress={() => handleRebookAppointment(item)}
    >
      <Text style={styles.rebookButtonText}>{language.rebook}</Text>
    </TouchableOpacity>
    <TouchableOpacity 
      style={styles.prescriptionButton} 
      onPress={() => handlePrescription(item)}
    >
      <Text style={styles.prescriptionButtonText}>{language.prescription}</Text>
    </TouchableOpacity>
  </View>
)} */}
          </View>

          <Pressable
            onPress={(e) => {
              if (isCancelled) {
                handleViewCancelledAppointment(item);
              } else {
                const { pageX, pageY } = e.nativeEvent;
                showOptions(item, pageX, pageY);
              }
            }}
            hitSlop={8}
            style={styles.menuButton}
          >
            {isCancelled ? (
              <Text style={styles.viewButtonText}>View</Text>
            ) : (
              <MoreVertical size={20} color="#6b7280" />
            )}
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Filter Section */}
        <Text style={styles.filterLabel}>{language.filterByDate}</Text>
        <TouchableOpacity
          style={styles.dateSelector}
          onPress={() => setShowCalendar(true)}
        >
          <View style={styles.dateSelectorContent}>
            <Calendar size={20} color="#6b7280" />
            <Text style={styles.dateInput}>{displayDate}</Text>
            <Calendar size={20} color="#6b7280" />
          </View>
        </TouchableOpacity>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          {getTabs().map(tab => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                selectedTab === tab.key && styles.tabActive,
              ]}
              onPress={() => handleTabChange(tab.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  selectedTab === tab.key && styles.tabTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Loading State */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#128b76" />
            <Text style={styles.loadingText}>{language.loadingAppointments}</Text>
          </View>
        )}

        {/* Error State */}
        {error && !loading && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={() => fetchAppointments()}>
              <Text style={styles.retryButtonText}>{language.retry}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Appointments List */}
        {!loading && !error && (
          <FlatList
            data={filteredAppointments}
            keyExtractor={item => item.id}
            renderItem={renderAppointmentCard}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  {language.noAppointmentsFound.replace('{tab}', language[selectedTab])}
                </Text>
                <Text style={styles.emptySubText}>{language.tryDifferentDate}</Text>

              </View>
            }
          />
        )}
      </View>

      {/* Calendar Modal */}
      <CalendarModal
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
        selectedDate={selectedDate}
        onDateSelect={handleDateSelect}
        currentLanguage={language}
      />

      {/* Options Modal */}
      {optionsModalVisible && (
        <Modal
          visible={optionsModalVisible}
          transparent
          animationType="fade"
          onRequestClose={hideOptions}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={hideOptions}
          >
            <View
              style={[
                styles.dropdownMenu,
                { top: modalPosition.y, left: modalPosition.x }
              ]}
            >
              {selectedAppointment?.category === 'upcoming' && (
                <>
                  <Pressable
                    style={styles.dropdownItem}
                    onPress={handleViewAppointment}
                  >
                    <Eye size={16} color="#6b7280" />
                    <Text style={styles.dropdownText}>{language.view}</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.dropdownItem, styles.cancelDropdownItem]}
                    onPress={handleCancelAppointment}
                  >
                    <X size={16} color="#dc2626" />
                    <Text style={[styles.dropdownText, styles.cancelDropdownText]}>{language.cancel}</Text>
                  </Pressable>
                </>
              )}
{selectedAppointment?.category === 'completed' && (
  <>
    <Pressable
      style={styles.dropdownItem}
      onPress={() => handleRebookAppointment(selectedAppointment)}
    >
      <Text style={styles.dropdownText}>{language.rebook}</Text>
    </Pressable>
    <Pressable
      style={styles.dropdownItem}
      onPress={() => handlePrescription(selectedAppointment)}
    >
      <Text style={styles.dropdownText}>{language.prescription}</Text>
    </Pressable>
  </>
)}
            </View>
          </Pressable>
        </Modal>
      )}
      <Footer />
    </SafeAreaView>

  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff'
  },
  headerGradient: {
    paddingTop: 60,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  notificationButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  dateSelector: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  dateSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dateInput: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    backgroundColor: 'transparent',
    textAlign: 'center',
    fontWeight: '500',
  },
  tabsContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#128b76',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  tabTextActive: {
    color: '#fff',
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  completedCard: {
    backgroundColor: '#f8f9fa',
  },
  cancelledCard: {
    backgroundColor: '#fef2f2',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatarGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  cardInfo: {
    flex: 1,
    paddingRight: 8,
  },
  viewButtonText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ffffffff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fbfbfbff',
  },
  doctorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  specialty: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 4,
  },
  reasonText: {
    fontSize: 14,
    color: '#dc2626',
    marginTop: 4,
    fontWeight: '500',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#dcfce7',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  completedBadge: {
    backgroundColor: '#dbeafe',
  },
  cancelledBadge: {
    backgroundColor: '#fecaca',
  },
  statusText: {
    color: '#16a34a',
    fontWeight: '600',
    fontSize: 12,
  },
  completedStatusText: {
    color: '#1976D2',
  },
  cancelledStatusText: {
    color: '#dc2626',
  },
  feeText: {
    fontWeight: '600',
    color: '#111827',
    fontSize: 14,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  rebookButton: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0284c7',
  },
  rebookButtonText: {
    color: '#0369a1',
    fontSize: 12,
    fontWeight: '600',
  },
  prescriptionButton: {
    backgroundColor: '#fce7f3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#be185d',
  },
  prescriptionButtonText: {
    color: '#be185d',
    fontSize: 12,
    fontWeight: '600',
  },
  menuButton: {
    padding: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  dropdownMenu: {
    position: 'absolute',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 4,
    minWidth: 140,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  cancelDropdownItem: {
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  dropdownText: {
    fontSize: 14,
    color: '#374151',
  },
  cancelDropdownText: {
    color: '#dc2626',
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
  },
  errorContainer: {
    padding: 16,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    marginVertical: 8,
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: '#dc2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  // Calendar Styles
  calendarOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#f3f4f6',
  },
  navButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  weekDayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    paddingVertical: 8,
  },
  dayButton: {
    width: '14.28%',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 6,
    marginBottom: 4,
  },
  selectedDayButton: {
    backgroundColor: '#128b76',
  },
  todayButton: {
    backgroundColor: '#d1fae5',
    borderWidth: 1,
    borderColor: '#128b76',
  },
  pastDayButton: {
    opacity: 0.4,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  selectedDayText: {
    color: '#fff',
    fontWeight: '600',
  },
  todayText: {
    color: '#128b76',
    fontWeight: '600',
  },
  pastDayText: {
    color: '#9ca3af',
  },
  selectedDateContainer: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    alignItems: 'center',
  },
  selectedDateLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  selectedDateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
});