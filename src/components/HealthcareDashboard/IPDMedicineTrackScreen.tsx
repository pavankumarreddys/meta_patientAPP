import React, { useState, useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  SectionList,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LucidePill, Capsule, Syringe, Droplets, Spray } from 'lucide-react-native';
import { apiRequest, fetchPatientData } from '../Auth/Auth';
import LinearGradient from 'react-native-linear-gradient';
import Footer from './Layout/Footer';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Language Translations
const TRANSLATIONS = {
  English: {
    medicineTracker: 'Medicine Tracker',
    loadingMedicineData: 'Loading medicine data...',
    noMedicineData: 'No medicine data available',
    tablet: 'Tablet',
    syrup: 'Syrup',
    injection: 'Injection',
    capsule: 'Capsule',
    ipdMedicine: 'IPD Medicine',
    treatmentProgress: 'Treatment Progress',
    courseCompleted: 'Course Completed',
    continuingTreatment: 'Continuing treatment',
    completed: 'Completed',
    nextDose: 'Next Dose',
    schedule: 'Schedule',
    timesDaily: 'x/day',
    days: 'days',
    notes: 'Notes',
    error: 'Error',
    failedToLoad: 'Failed to load medicine data',
    tryAgain: 'Try Again',
    failedToLoadData: 'Failed to load medicine data. Please try again.',
    medicineScheduleAppear: 'Your medicine schedule will appear here once available',
    unknownMedicine: 'Unknown Medicine',
    type: 'Type',
    dose: 'Dose',
    medicationTime: 'Time',
    medicineName: 'Medicine',
    givenBy: 'Given By',
    timestamp: 'Time',
    status: 'Status',
    pending: 'Pending',
    notRequired: 'Not Required',
  },
  Telugu: {
    medicineTracker: 'మందు ట్రాకర్',
    loadingMedicineData: 'మందు డేటా లోడ్ అవుతోంది...',
    noMedicineData: 'మందు డేటా అందుబాటులో లేదు',
    tablet: 'టాబ్లెట్',
    syrup: 'సిరప్',
    injection: 'ఇంజెక్షన్',
    capsule: 'క్యాప్సూల్',
    ipdMedicine: 'IPD మందు',
    treatmentProgress: 'చికిత్స పురోగతి',
    courseCompleted: 'కోర్సు పూర్తయింది',
    continuingTreatment: 'చికిత్స కొనసాగుతోంది',
    completed: 'పూర్తయింది',
    nextDose: 'తదుపరి డోస్',
    schedule: 'షెడ్యూల్',
    timesDaily: 'సార్లు/రోజు',
    days: 'రోజులు',
    notes: 'గమనికలు',
    error: 'లోపం',
    failedToLoad: 'మందు డేటాను లోడ్ చేయడంలో విఫలమైంది',
    tryAgain: 'మళ్లీ ప్రయత్నించండి',
    failedToLoadData: 'మందు డేటాను లోడ్ చేయడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    medicineScheduleAppear: 'మీ మందు షెడ్యూల్ అందుబాటులో ఉన్న తర్వాత ఇక్కడ కనిపిస్తుంది',
    unknownMedicine: 'తెలియని మందు',
    type: 'రకం',
    dose: 'డోస్',
    medicationTime: 'సమయం',
    medicineName: 'మందు',
    givenBy: 'ఇచ్చినవారు',
    timestamp: 'సమయం',
    status: 'స్థితి',
    pending: 'పెండింగ్',
    notRequired: 'అవసరం లేదు',
  },
  Hindi: {
    medicineTracker: 'दवा ट्रैकर',
    loadingMedicineData: 'दवा डेटा लोड हो रहा है...',
    noMedicineData: 'कोई दवा डेटा उपलब्ध नहीं',
    tablet: 'टैबलेट',
    syrup: 'सिरप',
    injection: 'इंजेक्शन',
    capsule: 'कैप्सूल',
    ipdMedicine: 'आईपीडी दवा',
    treatmentProgress: 'उपचार प्रगति',
    courseCompleted: 'कोर्स पूरा हो गया',
    continuingTreatment: 'उपचार जारी है',
    completed: 'पूर्ण',
    nextDose: 'अगली खुराक',
    schedule: 'अनुसूची',
    timesDaily: 'बार/दिन',
    days: 'दिन',
    notes: 'नोट्स',
    error: 'त्रुटि',
    failedToLoad: 'दवा डेटा लोड करने में विफल',
    tryAgain: 'पुनः प्रयास करें',
    failedToLoadData: 'दवा डेटा लोड करने में विफल। कृपया पुनः प्रयास करें।',
    medicineScheduleAppear: 'आपकी दवा अनुसूची उपलब्ध होने पर यहां दिखाई देगी',
    unknownMedicine: 'अज्ञात दवा',
    type: 'प्रकार',
    dose: 'खुराक',
    medicationTime: 'समय',
    medicineName: 'दवा',
    givenBy: 'द्वारा दिया गया',
    timestamp: 'समय',
    status: 'स्थिति',
    pending: 'लंबित',
    notRequired: 'आवश्यक नहीं',
  },
  Tamil: {
    medicineTracker: 'மருந்து டிராக்கர்',
    loadingMedicineData: 'மருந்து தரவு ஏற்றப்படுகிறது...',
    noMedicineData: 'மருந்து தரவு கிடைக்கவில்லை',
    tablet: 'மாத்திரை',
    syrup: 'சிரப்',
    injection: 'ஊசி',
    capsule: 'கேப்சூல்',
    ipdMedicine: 'IPD மருந்து',
    treatmentProgress: 'சிகிச்சை முன்னேற்றம்',
    courseCompleted: 'கோர்ஸ் முடிந்தது',
    continuingTreatment: 'சிகிச்சை தொடர்கிறது',
    completed: 'முடிந்தது',
    nextDose: 'அடுத்த டோஸ்',
    schedule: 'அட்டவணை',
    timesDaily: 'முறை/நாள்',
    days: 'நாட்கள்',
    notes: 'குறிப்புகள்',
    error: 'பிழை',
    failedToLoad: 'மருந்து தரவை ஏற்ற முடியவில்லை',
    tryAgain: 'மீண்டும் முயற்சிக்கவும்',
    failedToLoadData: 'மருந்து தரவை ஏற்ற முடியவில்லை. தயவு செய்து மீண்டும் முயற்சிக்கவும்.',
    medicineScheduleAppear: 'உங்கள் மருந்து அட்டவணை கிடைக்கும் போது இங்கே காண்பிக்கப்படும்',
    unknownMedicine: 'அறியப்படாத மருந்து',
    type: 'வகை',
    dose: 'டோஸ்',
    medicationTime: 'நேரம்',
    medicineName: 'மருந்து',
    givenBy: 'கொடுத்தவர்',
    timestamp: 'நேரம்',
    status: 'நிலை',
    pending: 'நிலுவையில்',
    notRequired: 'தேவையில்லை',
  },
  Kannada: {
    medicineTracker: 'ಮದ್ದು ಟ್ರ್ಯಾಕರ್',
    loadingMedicineData: 'ಮದ್ದು ಡೇಟಾ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    noMedicineData: 'ಮದ್ದು ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ',
    tablet: 'ಟ್ಯಾಬ್ಲೆಟ್',
    syrup: 'ಸಿರಪ್',
    injection: 'ಇಂಜೆಕ್ಷನ್',
    capsule: 'ಕ್ಯಾಪ್ಸೂಲ್',
    ipdMedicine: 'IPD ಮದ್ದು',
    treatmentProgress: 'ಚಿಕಿತ್ಸೆ ಪ್ರಗತಿ',
    courseCompleted: 'ಕೋರ್ಸ್ ಪೂರ್ಣಗೊಂಡಿದೆ',
    continuingTreatment: 'ಚಿಕಿತ್ಸೆ ಮುಂದುವರೆದಿದೆ',
    completed: 'ಪೂರ್ಣಗೊಂಡಿದೆ',
    nextDose: 'ಮುಂದಿನ ಡೋಸ್',
    schedule: 'ಷೆಡ್ಯೂಲ್',
    timesDaily: 'ಸಾರಿ/ದಿನ',
    days: 'ದಿನಗಳು',
    notes: 'ನೋಟ್ಸ್',
    error: 'ದೋಷ',
    failedToLoad: 'ಮದ್ದು ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ',
    tryAgain: 'ಮರುಪ್ರಯತ್ನಿಸಿ',
    failedToLoadData: 'ಮದ್ದು ಡೇಟಾ ಲೋಡ್ ಮಾಡಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮರುಪ್ರಯತ್ನಿಸಿ.',
    medicineScheduleAppear: 'ನಿಮ್ಮ ಮದ್ದು ಷೆಡ್ಯೂಲ್ ಲಭ್ಯವಾದ ನಂತರ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ',
    unknownMedicine: 'ಅಜ್ಞಾತ ಮದ್ದು',
    type: 'ವಿಧ',
    dose: 'ಡೋಸ್',
    medicationTime: 'ಸಮಯ',
    medicineName: 'ಮದ್ದು',
    givenBy: 'ಕೊಟ್ಟವರು',
    timestamp: 'ಸಮಯ',
    status: 'ಸ್ಥಿತಿ',
    pending: 'ಬಾಕಿ',
    notRequired: 'ಅಗತ್ಯವಿಲ್ಲ',
  }
};

// Medicine category mapping
const MEDICINE_CATEGORY = {
  capsules: 4,
  injections: 3,
  ivLine: 5,
  syrups: 2,
  tablets: 1,
  Tubing: 6,
  Topical: 7,
  Drops: 8,
  Spray: 9
};

const MEDICINE_UNITS = {
  [MEDICINE_CATEGORY.capsules]: "mg",
  [MEDICINE_CATEGORY.injections]: "ml",
  [MEDICINE_CATEGORY.ivLine]: "ml",
  [MEDICINE_CATEGORY.syrups]: "ml",
  [MEDICINE_CATEGORY.tablets]: "mg",
  [MEDICINE_CATEGORY.Tubing]: "ml",
  [MEDICINE_CATEGORY.Topical]: "g",
  [MEDICINE_CATEGORY.Drops]: "ml",
  [MEDICINE_CATEGORY.Spray]: "ml"
};
const getValidDate = (dateString) => {
  if (!dateString) return new Date();
  
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return new Date();
    return date;
  } catch (e) {
    return new Date();
  }
};

const IPDMedicineTrackScreen = () => {
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [TimeLineID, setTimeLineID] = useState(null);

  const patientId = useSelector((s: RootState) => s.patientId);

const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);
  // Load language preference and timeline ID
  useEffect(() => {
    const loadUserData = async () => {
      try {
        if (patientId) {
          const response = await fetchPatientData(patientId);
          if (response.message === "success" && response.patient) {
            const patient = response.patient;

            if (patient.patientTimeLineID) {
              setTimeLineID(patient.patientTimeLineID);
            } else {
              console.log('No patientTimeLineID found in patient data');
            }
          } else {
            console.log('Failed to fetch patient data');
          }
        } else {
          console.log('No patientId found in storage');
        }
      } catch (error) {
        console.log('Error loading user data:', error);
      }
    };

    loadUserData();
  }, []);

  const t = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const fetchMedicineData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (!TimeLineID) {
        console.log('No TimeLineID available');
        setMedicines([]);
        setLoading(false);
        return;
      }

      const response = await apiRequest(`/medicine/${TimeLineID}/reminders/all`, 'GET');
      console.log('Medicine API Response:', response);

      if (response?.message === 'success') {
        const transformedMedicines = transformApiResponse(response);
        setMedicines(transformedMedicines);
      } else {
        setMedicines([]);
        console.log('API returned non-success message:', response?.message);
      }
    } catch (err) {
      console.error('Error fetching medicine data:', err);
      setError(t.failedToLoad);
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  };

  const transformApiResponse = (apiResponse) => {
    if (apiResponse?.message === 'success' && Array.isArray(apiResponse?.reminders)) {
      // Group by date and medicine
      const groupedByDateAndMedicine = {};
      
      apiResponse.reminders.forEach((reminder) => {
        // Get date from dosageTime
        let dateKey = 'Unknown';
        if (reminder.dosageTime) {
          const d = new Date(reminder.dosageTime);
          dateKey = d.toDateString();
        }

        // Create a unique key for this medicine on this date
        const medicineKey = `${reminder.medicineID || reminder.medicineName}`;
        const groupKey = `${dateKey}_${medicineKey}`;

        if (!groupedByDateAndMedicine[groupKey]) {
          groupedByDateAndMedicine[groupKey] = {
            dateKey,
            medicineID: reminder.medicineID,
            medicineName: reminder.medicineName,
            medicineType: reminder.medicineType,
            note: reminder.note,
            reminders: [],
          };
        }

        groupedByDateAndMedicine[groupKey].reminders.push(reminder);
      });

      // Transform to the format needed for the UI
      const transformed = Object.values(groupedByDateAndMedicine).map((group) => {
        const { dateKey, medicineID, medicineName, medicineType, note, reminders } = group;
        
        // Sort reminders by dosageTime
        const sortedReminders = reminders.sort((a, b) => {
          const timeA = a.dosageTime ? new Date(a.dosageTime).getTime() : 0;
          const timeB = b.dosageTime ? new Date(b.dosageTime).getTime() : 0;
          return timeA - timeB;
        });

        const firstReminder = sortedReminders[0];
        const completedCount = reminders.filter(r => r.doseStatus === 1).length;
        const totalCount = reminders.length;
const progress = calculateProgress({
  ...firstReminder,
  allReminders: sortedReminders // Pass all reminders for this medicine
});
        return {
          id: `${dateKey}-${medicineID}-${firstReminder.id}`,
          dateKey,
          name: medicineName || t.unknownMedicine,
          type: getMedicineTypeText(medicineType),
          progress,
          time: formatMedicationTime(firstReminder.medicationTime),
          doseCount: firstReminder?.doseCount || null,
          daysCount: firstReminder?.daysCount || null,
          notes: note || firstReminder?.note || '',
          dosageTime: firstReminder.dosageTime,
          doseStatus: firstReminder.doseStatus,
          completedReminders: completedCount,
          totalReminders: totalCount,
          allReminders: sortedReminders,
          reminderIds: sortedReminders.map(r => r.id),
          givenTime: firstReminder.givenTime,
          firstName: firstReminder.firstName,
          medicineType: medicineType,
        };
      });

      return transformed;
    }
    return [];
  };

  const formatMedicationTime = (medicationTime) => {
    if (!medicationTime) return 'Not scheduled';
    
    // Handle the complex time format from your API
    // Example: "05:00 AM - 07:00 AM (Before Breakfast),09:00 AM - 11:00 AM (After Breakfast)"
    try {
      // Extract just the first time slot for display
      const firstTimeSlot = medicationTime.split(',')[0];
      const timeRange = firstTimeSlot.split('(')[0].trim();
      return timeRange;
    } catch (e) {
      return medicationTime;
    }
  };
const calculateProgress = (reminder) => {
  if (!reminder) return 0;

  // For multiple reminders, calculate percentage based on completed doses
  if (reminder.allReminders && reminder.allReminders.length > 0) {
    const completedCount = reminder.allReminders.filter(r => r.doseStatus === 1).length;
    const totalCount = reminder.allReminders.length;
    
    if (totalCount > 0) {
      return Math.round((completedCount / totalCount) * 100);
    }
  }

  // For single doses
  return reminder.doseStatus === 1 ? 100 : 0;
};

  const getMedicineTypeText = (medicineType) => {
    const types = {
      [MEDICINE_CATEGORY.tablets]: t.tablet,
      [MEDICINE_CATEGORY.syrups]: t.syrup,
      [MEDICINE_CATEGORY.injections]: t.injection,
      [MEDICINE_CATEGORY.capsules]: t.capsule,
      [MEDICINE_CATEGORY.ivLine]: "IV Line",
      [MEDICINE_CATEGORY.Tubing]: "Tubing",
      [MEDICINE_CATEGORY.Topical]: "Topical",
      [MEDICINE_CATEGORY.Drops]: "Drops",
      [MEDICINE_CATEGORY.Spray]: "Spray"
    };
    return types[medicineType] || "Unknown";
  };

  const CreateIcon = ({ medicineType }) => {
    const iconProps = { size: 18, color: "#3B82F6" };
    
    switch (medicineType) {
      case MEDICINE_CATEGORY.capsules:
        return <Capsule {...iconProps} />;
      case MEDICINE_CATEGORY.injections:
        return <Syringe {...iconProps} />;
      case MEDICINE_CATEGORY.Drops:
        return <Droplets {...iconProps} />;
      case MEDICINE_CATEGORY.Spray:
        return <Spray {...iconProps} />;
      default:
        return <LucidePill {...iconProps} />;
    }
  };

  const getProgressGradient = (progress) => {
    if (progress === 100) return ['#10B981', '#059669', '#047857'];
    if (progress >= 70) return ['#3B82F6', '#2563EB', '#1D4ED8'];
    if (progress >= 50) return ['#8B5CF6', '#7C3AED', '#6D28D9'];
    if (progress >= 25) return ['#F59E0B', '#D97706', '#B45309'];
    return ['#EF4444', '#DC2626', '#B91C1C'];
  };

  const getStatusBadgeColors = (progress) => {
    if (progress === 100) {
      return { background: '#ECFDF5', text: '#065F46', icon: '#10B981' };
    } else if (progress >= 70) {
      return { background: '#EFF6FF', text: '#1E40AF', icon: '#3B82F6' };
    } else if (progress >= 50) {
      return { background: '#F5F3FF', text: '#5B21B6', icon: '#8B5CF6' };
    } else if (progress >= 25) {
      return { background: '#FEF3C7', text: '#92400E', icon: '#F59E0B' };
    } else {
      return { background: '#FEF2F2', text: '#991B1B', icon: '#EF4444' };
    }
  };

const getStatusText = (medicine) => {
  // If already completed, show completed
  if (medicine.doseStatus === 1) {
    return t.completed;
  }

  // Check if this is for a future date
  const now = new Date();
  const medicineDate = getValidDate(medicine.dateKey);
  
  // Reset time part for date comparison
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const medDate = new Date(medicineDate.getFullYear(), medicineDate.getMonth(), medicineDate.getDate());

  // If medicine date is in the future
  if (medDate > today) {
    return 'Upcoming';
  }

  // If medicine date is in the past and not completed, it's missed
  if (medDate < today) {
    return 'Missed';
  }

  // For today's medicines, check the time
  if (medicine.dosageTime) {
    const dosageTime = getValidDate(medicine.dosageTime);
    const currentTime = now.getTime();
    
    // If dosage time is in the future today
    if (dosageTime > currentTime) {
      return 'Upcoming';
    }
    
    // If dosage time has passed (within last 2 hours, consider it pending)
    const timeDiff = currentTime - dosageTime.getTime();
    const twoHoursInMs = 2 * 60 * 60 * 1000;
    
    if (timeDiff <= twoHoursInMs) {
      return 'Pending';
    }
    
    // If more than 2 hours have passed since dosage time
    return 'Missed';
  }

  // Default fallback
  if (medicine.progress >= 50) {
    return 'Upcoming';
  } else if (medicine.progress >= 25) {
    return 'Pending';
  } else {
    return 'Missed';
  }
};

  const formatTime = (timeString) => {
    if (!timeString) return 'Not scheduled';
    if (typeof timeString === 'string' && (timeString.includes('AM') || timeString.includes('PM'))) {
      return timeString;
    }
    try {
      const date = new Date(timeString);
      if (isNaN(date.getTime())) return timeString;
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return timeString;
    }
  };

  useEffect(() => {
    fetchMedicineData();
  }, [TimeLineID]);

// Create sections grouped by dateKey
const sections = useMemo(() => {
  const grouped = {};
  medicines.forEach((m) => {
    const key = m.dateKey || new Date().toDateString();
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(m);
  });

  // Convert to array in ascending date order (oldest first)
  const keys = Object.keys(grouped).sort((a, b) => {
    const da = new Date(a);
    const db = new Date(b);
    return da - db; // Ascending order
  });

  return keys.map(k => ({
    title: k,
    data: grouped[k],
  }));
}, [medicines]);
  const GradientProgressBar = ({ progress }) => {
    const gradientColors = getProgressGradient(progress);
    return (
      <View style={styles.progressBarBg}>
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.progressBar, { width: `${progress}%` }]}
        >
          <View style={styles.progressBarShine} />
        </LinearGradient>
      </View>
    );
  };

  const renderMedicineCard = ({ item }) => {
    const statusColors = getStatusBadgeColors(item.progress);
    const statusText = getStatusText(item);

    return (
      <View style={styles.medicineCardWrap}>
        <View style={styles.medicineCard}>
          <View style={styles.leftIcon}>
            <LinearGradient
              colors={['#E6F0FF', '#EEF6FF']}
              style={styles.iconCircle}
            >
              <CreateIcon medicineType={item.medicineType} />
            </LinearGradient>
          </View>

          <View style={styles.cardContent}>
            <View style={styles.cardTopRow}>
              <Text style={styles.medName}>{item.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: statusColors.background }]}>
                <View style={[styles.statusDot, { backgroundColor: statusColors.icon }]} />
                <Text style={[styles.statusText, { color: statusColors.text }]}>{statusText}</Text>
              </View>
            </View>

            <Text style={styles.medMeta}>
              {item.type} • {item.doseCount ? `${item.doseCount}${t.timesDaily}` : ''} {item.daysCount ? `• ${item.daysCount} ${t.days}` : ''}
            </Text>

            {item.notes ? <Text style={styles.notesText}>{t.notes}: {item.notes}</Text> : null}

            <View style={styles.timeColumn}>
  <Text style={styles.timeValue}>{item.time}</Text>
  {item.givenTime && (
    <Text style={styles.givenSmall}>Given At: {formatTime(item.givenTime)}</Text>
  )}
</View>

            <View style={styles.inlineProgress}>
              <Text style={styles.progressLabelSmall}>{t.treatmentProgress}</Text>
              <Text style={styles.progressPercentSmall}>{item.progress}%</Text>
            </View>

            <GradientProgressBar progress={item.progress} />

            {/* Show reminder count if there are multiple reminders for this medicine */}
            {item.totalReminders > 1 && (
              <Text style={styles.reminderCount}>
                {item.completedReminders}/{item.totalReminders} doses today
              </Text>
            )}
          </View>
        </View>
      </View>
    );
  };

  const renderSectionHeader = ({ section }) => {
    let dateLabel = 'Unknown';
    try {
      const d = new Date(section.title);
      const opts = { month: 'short', day: 'numeric' };
      dateLabel = d.toLocaleDateString(undefined, opts);
    } catch (e) {
      dateLabel = section.title;
    }

    const avgProgress = section.data.length
      ? Math.round(section.data.reduce((s, m) => s + (m.progress || 0), 0) / section.data.length)
      : 0;

    return (
      <View style={styles.sectionHeader}>
        <View style={styles.dateColumn}>
          <View style={styles.dateBubble}>
            <Text style={styles.dateBubbleText}>{dateLabel}</Text>
          </View>
        </View>

        <View style={styles.timelineColumn}>
          <View style={styles.timelineBarBg}>
            <View style={[styles.timelineBarFill, { width: `${avgProgress}%` }]} />
          </View>
        </View>
      </View>
    );
  };

  // ... rest of your component (loading, error, and return sections remain the same)
  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerContainer}>
          <LinearGradient
            colors={['#19b699', '#128b76', '#0d6e5a']}
            style={styles.loadingGradient}
          >
            <ActivityIndicator size="large" color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.loadingText}>{t.loadingMedicineData}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerContainer}>
          <LinearGradient
            colors={['#F87171', '#EF4444', '#DC2626']}
            style={styles.errorIconContainer}
          >
            <LucidePill size={32} color="#FFFFFF" />
          </LinearGradient>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchMedicineData}>
            <LinearGradient
              colors={['#60A5FA', '#3B82F6']}
              style={styles.retryButtonGradient}
            >
              <Text style={styles.retryText}>{t.tryAgain}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        <Footer />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderMedicineCard}
        renderSectionHeader={renderSectionHeader}
        contentContainerStyle={sections.length === 0 ? styles.emptyListContainer : styles.listContainer}
        ListEmptyComponent={
          <View style={styles.centerContainer}>
            <LinearGradient
              colors={['#9CA3AF', '#6B7280', '#4B5563']}
              style={styles.emptyIconContainer}
            >
              <LucidePill size={32} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.emptyText}>{t.noMedicineData}</Text>
            <Text style={styles.emptySubtext}>{t.medicineScheduleAppear}</Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
      <Footer />
    </SafeAreaView>
  );
};


const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAFBFC',
  },
  listContainer: {
    paddingVertical: 20,
    paddingHorizontal: 18,
    paddingBottom: 80,
        marginBottom: 22,

  },
  reminderCount: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  
  emptyListContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  loadingGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  loadingText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '600',
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  dateColumn: {
    width: 72,
    alignItems: 'flex-start',
    paddingLeft: 6,
  },
  dateBubble: {
    backgroundColor: '#2563EB',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
  },
  dateBubbleText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  timelineColumn: {
    flex: 1,
    paddingLeft: 12,
    paddingRight: 6,
  },
  timelineBarBg: {
    height: 8,
    borderRadius: 20,
    backgroundColor: '#EEF2F7',
    overflow: 'hidden',
  },
  timelineBarFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
  },

  medicineCardWrap: {
    paddingLeft: 72,
    marginBottom: 6,
  },

  medicineCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F3F7FB',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(59,130,246,0.06)',
    shadowColor: '#000',
    shadowOpacity: 0.02,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  leftIcon: {
    marginRight: 12,
    marginTop: 4,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  medName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  medMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  notesText: {
    color: '#6B21A8',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 6,
  },

  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontWeight: '700',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },

  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timeColumn: {
  marginBottom: 8,
  
},
  timeValue: {
    color: '#0F172A',
    fontWeight: '700',
  },
  givenSmall: {
    color: '#9CA3AF',
    fontSize: 12,
  },

  inlineProgress: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabelSmall: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '600',
  },
  progressPercentSmall: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },

  progressBarBg: {
    height: 10,
    backgroundColor: '#E6EEF9',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBar: {
    height: 10,
    borderRadius: 6,
    position: 'relative',
  },
  progressBarShine: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    width: 20,
    backgroundColor: 'rgba(255,255,255,0.25)',
    transform: [{ skewX: '-20deg' }],
  },

  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },

  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorText: {
    fontSize: 18,
    color: '#374151',
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '600',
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
    fontSize: 16,
  },
});

export default IPDMedicineTrackScreen;