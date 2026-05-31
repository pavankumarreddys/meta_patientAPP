import React, { useState, useEffect, useCallback } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Picker } from '@react-native-picker/picker';
import LinearGradient from 'react-native-linear-gradient';
import { apiRequest, AuthPut, fetchPatientData } from './Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import DateTimePicker from '@react-native-community/datetimepicker';
import { memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './Store';
import { Calendar } from 'lucide-react-native';

type RootStackParamList = {
  Login: undefined;
  ProfileSetup: undefined;
  Dashboard: undefined;
};

type ProfileNavProp = NativeStackNavigationProp<RootStackParamList, 'ProfileSetup'>;

interface PatientData {
  pName?: string;
  firstName?: string;
  lastName?: string;
  dob?: string;
  gender?: number | string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  relation?: string;
  age?: string;
}

interface ProfileSetupProps {
  navigation: ProfileNavProp;
  route: {
    params: {
      patientData?: PatientData;
      isNewUser?: boolean;
      hospitalId?: string;
      patientId?: string;
      isEdit?: boolean;
      relationDisabled?: boolean;
    };
  };
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TRANSLATIONS = {
  English: {
    completeProfile: 'Complete Your Profile',
    updateProfile: 'Update Profile',
    personalInformation: 'Personal Information',
    addressDetails: 'Address Details',
    relation: 'Relation',
    firstName: 'First Name',
    lastName: 'Last Name',
    dob: 'Date of Birth',
    gender: 'Gender',
    email: 'Email',
    address: 'Address',
    addressLine1: 'Address Line 1',
    addressLine2: 'Address Line 2',
    city: 'City',
    state: 'State',
    pincode: 'Pincode',
    country: 'Country',
    age: 'Age',
    enterAge: 'Enter age',
    ageNumber: 'Age must be a number',
    ageRange: 'Age must be between 0 and 150',
    ageCalculated: 'Age is calculated from date of birth',
    enterFirstName: 'Enter first name',
    enterLastName: 'Enter last name',
    selectDob: 'Select DOB',
    enterEmail: 'Enter email address',
    enterAddress: 'Enter your address',
    enterAddressLine1: 'Enter address line 1',
    enterAddressLine2: 'Enter address line 2 (optional)',
    enterCity: 'Enter city',
    enterState: 'Enter state',
    enterPincode: 'Enter pincode',
    enterCountry: 'Enter country',
    male: 'Male',
    female: 'Female',
    other: 'Other',
    father: 'Father',
    mother: 'Mother',
    brother: 'Brother',
    sister: 'Sister',
    son: 'Son',
    daughter: 'Daughter',
    husband: 'Husband',
    wife: 'Wife',
    grandfather: 'Grandfather',
    grandmother: 'Grandmother',
    uncle: 'Uncle',
    aunt: 'Aunt',
    cousin: 'Cousin',
    self: 'Self',
    otherRelation: 'Other',
    refresh: '🔄 Refresh',
    completeSetup: 'Complete Setup & Continue',
    update: 'Update Profile',
    cancel: 'Cancel',
    loadingProfile: 'Loading your profile...',
    pleaseComplete: 'Please complete your profile to continue',
    keepUpdated: 'Keep your information up to date',
    relationCannotChange: 'Relation cannot be changed',
    requiredFields: '* Required fields',
    validationError: 'Validation Error',
    fixErrors: 'Please fix all errors before submitting.',
    success: 'Success',
    error: 'Error',
    profileUpdated: 'Your profile has been updated successfully.',
    failedUpdate: 'Failed to update profile. Please try again.',
    selectDate: 'Select Date',
    selectedDate: 'Selected Date',
    close: 'Close',
    today: 'Today',
    sun: 'Sun',
    mon: 'Mon',
    tue: 'Tue',
    wed: 'Wed',
    thu: 'Thu',
    fri: 'Fri',
    sat: 'Sat',
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    may: 'May',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December',
    fieldRequired: 'This field is required',
    minCharacters: 'Must be at least 2 characters',
    lettersOnly: 'Only letters and spaces allowed',
    invalidEmail: 'Invalid email format',
    invalidDob: 'Please select a valid date',
    invalidPincode: 'Must be 6 digits',
  },
  Telugu: {
    completeProfile: 'మీ ప్రొఫైల్‌ను పూర్తి చేయండి',
    updateProfile: 'ప్రొఫైల్‌ని నవీకరించండి',
    personalInformation: 'వ్యక్తిగత సమాచారం',
    addressDetails: 'చిరునామా వివరాలు',
    relation: 'సంబంధం',
    firstName: 'మొదటి పేరు',
    lastName: 'చివరి పేరు',
    dob: 'పుట్టిన తేదీ',
    gender: 'లింగం',
    email: 'ఇమెయిల్',
    address: 'చిరునామా',
    addressLine1: 'చిరునామా లైన్ 1',
    addressLine2: 'చిరునామా లైన్ 2',
    city: 'నగరం',
    state: 'రాష్ట్రం',
    pincode: 'పిన్‌కోడ్',
    country: 'దేశం',
    age: 'వయస్సు',
    enterAge: 'వయస్సును నమోదు చేయండి',
    ageNumber: 'వయస్సు సంఖ్య అయి ఉండాలి',
    ageRange: 'వయస్సు 0 మరియు 150 మధ్య ఉండాలి',
    ageCalculated: 'వయస్సు పుట్టిన తేదీ నుండి లెక్కించబడుతుంది',
    enterFirstName: 'మొదటి పేరును నమోదు చేయండి',
    enterLastName: 'చివరి పేరును నమోదు చేయండి',
    selectDob: 'పుట్టిన తేదీని ఎంచుకోండి',
    enterEmail: 'ఇమెయిల్ చిరునామాను నమోదు చేయండి',
    enterAddress: 'మీ చిరునామాను నమోదు చేయండి',
    enterAddressLine1: 'చిరునామా లైన్ 1 నమోదు చేయండి',
    enterAddressLine2: 'చిరునామా లైన్ 2 నమోదు చేయండి (ఐచ్ఛికం)',
    enterCity: 'నగరాన్ని నమోదు చేయండి',
    enterState: 'రాష్ట్రాన్ని నమోదు చేయండి',
    enterPincode: 'పిన్‌కోడ్‌ను నమోదు చేయండి',
    enterCountry: 'దేశాన్ని నమోదు చేయండి',
    male: 'పురుషుడు',
    female: 'స్త్రీ',
    other: 'ఇతర',
    father: 'తండ్రి',
    mother: 'తల్లి',
    brother: 'సోదరుడు',
    sister: 'సోదరి',
    son: 'కుమారుడు',
    daughter: 'కుమార్తె',
    husband: 'భర్త',
    wife: 'భార్య',
    grandfather: 'తాత',
    grandmother: 'అమ్మమ్మ',
    uncle: 'మామ',
    aunt: 'అత్త',
    cousin: 'కజిన్',
    self: 'స్వయం',
    otherRelation: 'ఇతర',
    refresh: '🔄 రిఫ్రెష్',
    completeSetup: 'సెటప్ పూర్తి చేయండి & కొనసాగించండి',
    update: 'ప్రొఫైల్ నవీకరించండి',
    cancel: 'రద్దు చేయండి',
    loadingProfile: 'మీ ప్రొఫైల్ లోడ్ అవుతోంది...',
    pleaseComplete: 'కొనసాగించడానికి దయచేసి మీ ప్రొఫైల్‌ను పూర్తి చేయండి',
    keepUpdated: 'మీ సమాచారం నవీకరించబడి ఉంచండి',
    relationCannotChange: 'సంబంధాన్ని మార్చలేరు',
    requiredFields: '* అవసరమైన ఫీల్డ్‌లు',
    validationError: 'వాలిడేషన్ లోపం',
    fixErrors: 'దయచేసి సమర్పించే ముందు అన్ని లోపాలను సరిచేయండి.',
    success: 'విజయం',
    error: 'లోపం',
    profileUpdated: 'మీ ప్రొఫైల్ విజయవంతంగా నవీకరించబడింది.',
    failedUpdate: 'ప్రొఫైల్ నవీకరించడంలో విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    selectDate: 'తేదీని ఎంచుకోండి',
    selectedDate: 'ఎంచుకున్న తేదీ',
    close: 'మూసివేయండి',
    today: 'ఈరోజు',
    sun: 'ఆది',
    mon: 'సోమ',
    tue: 'మంగళ',
    wed: 'బుధ',
    thu: 'గురు',
    fri: 'శుక్ర',
    sat: 'శని',
    january: 'జనవరి',
    february: 'ఫిబ్రవరి',
    march: 'మార్చి',
    april: 'ఏప్రిల్',
    may: 'మే',
    june: 'జూన్',
    july: 'జూలై',
    august: 'ఆగస్టు',
    september: 'సెప్టెంబర్',
    october: 'అక్టోబర్',
    november: 'నవంబర్',
    december: 'డిసెంబర్',
    fieldRequired: 'ఈ ఫీల్డ్ అవసరం',
    minCharacters: 'కనీసం 2 అక్షరాలు ఉండాలి',
    lettersOnly: 'కేవలం అక్షరాలు మరియు ఖాళీలు మాత్రమే అనుమతి',
    invalidEmail: 'చెల్లని ఇమెయిల్ ఫార్మాట్',
    invalidDob: 'దయచేసి చెల్లుబాటు అయ్యే తేదీని ఎంచుకోండి',
    invalidPincode: '6 అంకెలు ఉండాలి',
  },
  Hindi: {
    completeProfile: 'अपनी प्रोफाइल पूरी करें',
    updateProfile: 'प्रोफाइल अपडेट करें',
    personalInformation: 'व्यक्तिगत जानकारी',
    addressDetails: 'पता विवरण',
    relation: 'संबंध',
    firstName: 'पहला नाम',
    lastName: 'अंतिम नाम',
    dob: 'जन्म तिथि',
    gender: 'लिंग',
    email: 'ईमेल',
    address: 'पता',
    addressLine1: 'पता पंक्ति 1',
    addressLine2: 'पता पंक्ति 2',
    city: 'शहर',
    state: 'राज्य',
    pincode: 'पिनकोड',
    country: 'देश',
    age: 'उम्र',
    enterAge: 'उम्र दर्ज करें',
    ageNumber: 'उम्र एक संख्या होनी चाहिए',
    ageRange: 'उम्र 0 और 150 के बीच होनी चाहिए',
    ageCalculated: 'उम्र जन्म तिथि से गणना की जाती है',
    enterFirstName: 'पहला नाम दर्ज करें',
    enterLastName: 'अंतिम नाम दर्ज करें',
    selectDob: 'जन्म तिथि चुनें',
    enterEmail: 'ईमेल पता दर्ज करें',
    enterAddress: 'अपना पता दर्ज करें',
    enterAddressLine1: 'पता पंक्ति 1 दर्ज करें',
    enterAddressLine2: 'पता पंक्ति 2 दर्ज करें (वैकल्पिक)',
    enterCity: 'शहर दर्ज करें',
    enterState: 'राज्य दर्ज करें',
    enterPincode: 'पिनकोड दर्ज करें',
    enterCountry: 'देश दर्ज करें',
    male: 'पुरुष',
    female: 'महिला',
    other: 'अन्य',
    father: 'पिता',
    mother: 'माता',
    brother: 'भाई',
    sister: 'बहन',
    son: 'बेटा',
    daughter: 'बेटी',
    husband: 'पति',
    wife: 'पत्नी',
    grandfather: 'दादा',
    grandmother: 'दादी',
    uncle: 'चाचा',
    aunt: 'चाची',
    cousin: 'चचेरा भाई/बहन',
    self: 'स्वयं',
    otherRelation: 'अन्य',
    refresh: '🔄 रिफ्रेश',
    completeSetup: 'सेटअप पूरा करें और जारी रखें',
    update: 'प्रोफाइल अपडेट करें',
    cancel: 'रद्द करें',
    loadingProfile: 'आपकी प्रोफाइल लोड हो रही है...',
    pleaseComplete: 'जारी रखने के लिए कृपया अपनी प्रोफाइल पूरी करें',
    keepUpdated: 'अपनी जानकारी को अप टू डेट रखें',
    relationCannotChange: 'संबंध नहीं बदला जा सकता',
    requiredFields: '* आवश्यक फ़ील्ड',
    validationError: 'सत्यापन त्रुटि',
    fixErrors: 'कृपया सबमिट करने से पहले सभी त्रुटियों को ठीक करें।',
    success: 'सफलता',
    error: 'त्रुटि',
    profileUpdated: 'आपकी प्रोफाइल सफलतापूर्वक अपडेट की गई है।',
    failedUpdate: 'प्रोफाइल अपडेट करने में विफल। कृपया पुनः प्रयास करें।',
    selectDate: 'तिथि चुनें',
    selectedDate: 'चयनित तिथि',
    close: 'बंद करें',
    today: 'आज',
    sun: 'रवि',
    mon: 'सोम',
    tue: 'मंगल',
    wed: 'बुध',
    thu: 'गुरु',
    fri: 'शुक्र',
    sat: 'शनि',
    january: 'जनवरी',
    february: 'फरवरी',
    march: 'मार्च',
    april: 'अप्रैल',
    may: 'मई',
    june: 'जून',
    july: 'जुलाई',
    august: 'अगस्त',
    september: 'सितंबर',
    october: 'अक्टूबर',
    november: 'नवंबर',
    december: 'दिसंबर',
    fieldRequired: 'यह फ़ील्ड आवश्यक है',
    minCharacters: 'कम से कम 2 वर्ण होने चाहिए',
    lettersOnly: 'केवल अक्षर और रिक्त स्थान की अनुमति है',
    invalidEmail: 'अमान्य ईमेल प्रारूप',
    invalidDob: 'कृपया एक वैध तिथि चुनें',
    invalidPincode: '6 अंक होने चाहिए',
  },
  Tamil: {
    completeProfile: 'உங்கள் சுயவிவரத்தை முடிக்கவும்',
    updateProfile: 'சுயவிவரத்தைப் புதுப்பிக்கவும்',
    personalInformation: 'தனிப்பட்ட தகவல்',
    addressDetails: 'முகவரி விவரங்கள்',
    relation: 'உறவு',
    firstName: 'முதல் பெயர்',
    lastName: 'கடைசி பெயர்',
    dob: 'பிறந்த தேதி',
    gender: 'பாலினம்',
    email: 'மின்னஞ்சல்',
    address: 'முகவரி',
    addressLine1: 'முகவரி வரி 1',
    addressLine2: 'முகவரி வரி 2',
    city: 'நகரம்',
    state: 'மாநிலம்',
    pincode: 'அஞ்சல் குறியீடு',
    country: 'நாடு',
    age: 'வயது',
    enterAge: 'வயதை உள்ளிடவும்',
    ageNumber: 'வயது ஒரு எண்ணாக இருக்க வேண்டும்',
    ageRange: 'வயது 0 மற்றும் 150 க்கு இடையில் இருக்க வேண்டும்',
    ageCalculated: 'வயது பிறந்த தேதியில் இருந்து கணக்கிடப்படுகிறது',
    enterFirstName: 'முதல் பெயரை உள்ளிடவும்',
    enterLastName: 'கடைசி பெயரை உள்ளிடவும்',
    selectDob: 'பிறந்த தேதியைத் தேர்ந்தெடுக்கவும்',
    enterEmail: 'மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    enterAddress: 'உங்கள் முகவரியை உள்ளிடவும்',
    enterAddressLine1: 'முகவரி வரி 1 உள்ளிடவும்',
    enterAddressLine2: 'முகவரி வரி 2 உள்ளிடவும் (விருப்பத்தேர்வு)',
    enterCity: 'நகரத்தை உள்ளிடவும்',
    enterState: 'மாநிலத்தை உள்ளிடவும்',
    enterPincode: 'அஞ்சல் குறியீட்டை உள்ளிடவும்',
    enterCountry: 'நாட்டை உள்ளிடவும்',
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',
    father: 'தந்தை',
    mother: 'தாய்',
    brother: 'சகோதரன்',
    sister: 'சகோதரி',
    son: 'மகன்',
    daughter: 'மகள்',
    husband: 'கணவன்',
    wife: 'மனைவி',
    grandfather: 'தாத்தா',
    grandmother: 'பாட்டி',
    uncle: 'மாமா',
    aunt: 'அத்தை',
    cousin: 'சகோதரத்தி',
    self: 'சுயம்',
    otherRelation: 'மற்றவை',
    refresh: '🔄 புதுப்பிப்பு',
    completeSetup: 'அமைப்பை முடித்து தொடரவும்',
    update: 'சுயவிவரத்தைப் புதுப்பிக்கவும்',
    cancel: 'ரத்து செய்',
    loadingProfile: 'உங்கள் சுயவிவரம் ஏற்றப்படுகிறது...',
    pleaseComplete: 'தொடர உங்கள் சுயவிவரத்தை முடிக்கவும்',
    keepUpdated: 'உங்கள் தகவலைப் புதுப்பித்து வைக்கவும்',
    relationCannotChange: 'உறவை மாற்ற முடியாது',
    requiredFields: '* தேவையான புலங்கள்',
    validationError: 'சரிபார்ப்பு பிழை',
    fixErrors: 'சமர்ப்பிக்கும் முன் அனைத்து பிழைகளையும் சரிசெய்யவும்.',
    success: 'வெற்றி',
    error: 'பிழை',
    profileUpdated: 'உங்கள் சுயவிவரம் வெற்றிகரமாக புதுப்பிக்கப்பட்டது.',
    failedUpdate: 'சுயவிவரத்தைப் புதுப்பிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
    selectedDate: 'தேர்ந்தெடுக்கப்பட்ட தேதி',
    close: 'மூடு',
    today: 'இன்று',
    sun: 'ஞாயிறு',
    mon: 'திங்கள்',
    tue: 'செவ்வாய்',
    wed: 'புதன்',
    thu: 'வியாழன்',
    fri: 'வெள்ளி',
    sat: 'சனி',
    january: 'ஜனவரி',
    february: 'பிப்ரவரி',
    march: 'மார்ச்',
    april: 'ஏப்ரல்',
    may: 'மே',
    june: 'ஜூன்',
    july: 'ஜூலை',
    august: 'ஆகஸ்ட்',
    september: 'செப்டம்பர்',
    october: 'அக்டோபர்',
    november: 'நவம்பர்',
    december: 'டிசம்பர்',
    fieldRequired: 'இந்த புலம் தேவை',
    minCharacters: 'குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்',
    lettersOnly: 'எழுத்துகள் மற்றும் இடைவெளிகள் மட்டுமே அனுமதிக்கப்படுகின்றன',
    invalidEmail: 'தவறான மின்னஞ்சல் வடிவம்',
    invalidDob: 'செல்லுபடியாகும் தேதியைத் தேர்ந்தெடுக்கவும்',
    invalidPincode: '6 இலக்கங்கள் இருக்க வேண்டும்',
  },
  Kannada: {
    completeProfile: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ನನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ',
    updateProfile: 'ಪ್ರೊಫೈಲ್‌ನನ್ನು ನವೀಕರಿಸಿ',
    personalInformation: 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ',
    addressDetails: 'ವಿಳಾಸ ವಿವರಗಳು',
    relation: 'ಸಂಬಂಧ',
    firstName: 'ಮೊದಲ ಹೆಸರು',
    lastName: 'ಕೊನೆಯ ಹೆಸರು',
    dob: 'ಜನ್ಮ ದಿನಾಂಕ',
    gender: 'ಲಿಂಗ',
    email: 'ಇಮೇಲ್',
    address: 'ವಿಳಾಸ',
    addressLine1: 'ವಿಳಾಸ ಲೈನ್ 1',
    addressLine2: 'ವಿಳಾಸ ಲೈನ್ 2',
    city: 'ನಗರ',
    state: 'ರಾಜ್ಯ',
    pincode: 'ಪಿನ್‌ಕೋಡ್',
    country: 'ದೇಶ',
    age: 'ವಯಸ್ಸು',
    enterAge: 'ವಯಸ್ಸನ್ನು ನಮೂದಿಸಿ',
    ageNumber: 'ವಯಸ್ಸು ಸಂಖ್ಯೆಯಾಗಿರಬೇಕು',
    ageRange: 'ವಯಸ್ಸು 0 ಮತ್ತು 150 ರ ನಡುವೆ ಇರಬೇಕು',
    ageCalculated: 'ವಯಸ್ಸು ಜನ್ಮ ದಿನಾಂಕದಿಂದ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ',
    enterFirstName: 'ಮೊದಲ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    enterLastName: 'ಕೊನೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    selectDob: 'ಜನ್ಮ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    enterEmail: 'ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ',
    enterAddress: 'ನಿಮ್ಮ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ',
    enterAddressLine1: 'ವಿಳಾಸ ಲೈನ್ 1 ನಮೂದಿಸಿ',
    enterAddressLine2: 'ವಿಳಾಸ ಲೈನ್ 2 ನಮೂದಿಸಿ (ಐಚ್ಛಿಕ)',
    enterCity: 'ನಗರವನ್ನು ನಮೂದಿಸಿ',
    enterState: 'ರಾಜ್ಯವನ್ನು ನಮೂದಿಸಿ',
    enterPincode: 'ಪಿನ್‌ಕೋಡ್ ನಮೂದಿಸಿ',
    enterCountry: 'ದೇಶವನ್ನು ನಮೂದಿಸಿ',
    male: 'ಪುರುಷ',
    female: 'ಮಹಿಳೆ',
    other: 'ಇತರೆ',
    father: 'ತಂದೆ',
    mother: 'ತಾಯಿ',
    brother: 'ಸಹೋದರ',
    sister: 'ಸಹೋದರಿ',
    son: 'ಮಗ',
    daughter: 'ಮಗಳು',
    husband: 'ಗಂಡ',
    wife: 'ಹೆಂಡತಿ',
    grandfather: 'ತಾತ',
    grandmother: 'ಅಜ್ಜಿ',
    uncle: 'ಮಾವ',
    aunt: 'ಅತ್ತೆ',
    cousin: 'ಚಿಕ್ಕಪ್ಪ/ಚಿಕ್ಕಮ್ಮನ ಮಗು',
    self: 'ಸ್ವಯಂ',
    otherRelation: 'ಇತರೆ',
    refresh: '🔄 ರಿಫ್ರೆಶ್',
    completeSetup: 'ಸೆಟಪ್ ಪೂರ್ಣಗೊಳಿಸಿ ಮತ್ತು ಮುಂದುವರಿಸಿ',
    update: 'ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಿ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    loadingProfile: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    pleaseComplete: 'ಮುಂದುವರಿಯಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ನನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ',
    keepUpdated: 'ನಿಮ್ಮ ಮಾಹಿತಿಯನ್ನು ನವೀಕರಿಸಿ',
    relationCannotChange: 'ಸಂಬಂಧವನ್ನು ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ',
    requiredFields: '* ಅಗತ್ಯವಿರುವ ಫೀಲ್ಡ್‌ಗಳು',
    validationError: 'ಮೌಲ್ಯೀಕರಣ ದೋಷ',
    fixErrors: 'ಸಲ್ಲಿಸುವ ಮೊದಲು ಎಲ್ಲಾ ದೋಷಗಳನ್ನು ಸರಿಪಡಿಸಿ.',
    success: 'ಯಶಸ್ಸು',
    error: 'ದೋಷ',
    profileUpdated: 'ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ.',
    failedUpdate: 'ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    selectDate: 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectedDate: 'ಆಯ್ಕೆಮಾಡಿದ ದಿನಾಂಕ',
    close: 'ಮುಚ್ಚಿ',
    today: 'ಇಂದು',
    sun: 'ಭಾನು',
    mon: 'ಸೋಮ',
    tue: 'ಮಂಗಳ',
    wed: 'ಬುಧ',
    thu: 'ಗುರು',
    fri: 'ಶುಕ್ರ',
    sat: 'ಶನಿ',
    january: 'ಜನವರಿ',
    february: 'ಫೆಬ್ರವರಿ',
    march: 'ಮಾರ್ಚ್',
    april: 'ಏಪ್ರಿಲ್',
    may: 'ಮೇ',
    june: 'ಜೂನ್',
    july: 'ಜುಲೈ',
    august: 'ಆಗಸ್ಟ್',
    september: 'ಸೆಪ್ಟೆಂಬರ್',
    october: 'ಅಕ್ಟೋಬರ್',
    november: 'ನವೆಂಬರ್',
    december: 'ಡಿಸೆಂಬರ್',
    fieldRequired: 'ಈ ಫೀಲ್ಡ್ ಅಗತ್ಯವಿದೆ',
    minCharacters: 'ಕನಿಷ್ಠ 2 ಅಕ್ಷರಗಳು ಇರಬೇಕು',
    lettersOnly: 'ಕೇವಲ ಅಕ್ಷರಗಳು ಮತ್ತು ಖಾಲಿ ಜಾಗಗಳು ಮಾತ್ರ ಅನುಮತಿಸಲಾಗಿದೆ',
    invalidEmail: 'ಅಮಾನ್ಯ ಇಮೇಲ್ ಸ್ವರೂಪ',
    invalidDob: 'ದಯವಿಟ್ಟು ಮಾನ್ಯ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    invalidPincode: '6 ಅಂಕಿಗಳು ಇರಬೇಕು',
  }
};

const genderMap: { [key: string]: number } = {
  'Male': 1,
  'Female': 2,
  'Other': 3
};

const reverseGenderMap: { [key: number]: string } = {
  1: 'Male',
  2: 'Female',
  3: 'Other'
};

const splitName = (fullName: string) => {
  if (!fullName) return { firstName: '', lastName: '' };

  const names = fullName.trim().split(' ');
  if (names.length === 1) return { firstName: names[0], lastName: '' };

  const lastName = names.pop() || '';
  const firstName = names.join(' ');
  return { firstName, lastName };
};

const RELATION_KEYS = [
  'Father',
  'Mother',
  'Brother',
  'Sister',
  'Son',
  'Daughter',
  'Husband',
  'Wife',
  'Grandfather',
  'Grandmother',
  'Uncle',
  'Aunt',
  'Cousin',
  'Self',
  'Other'
];

const ProfileSetup: React.FC<ProfileSetupProps> = ({ navigation, route }) => {
  const {
    patientData,
    isNewUser = false,
    hospitalId: routeHospitalId,
    patientId: routePatientId,
    isEdit = false,
    relationDisabled = true
  } = route.params || {};

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    dob: '',
    gender: 'Male',
    relation: 'Self',
    email: '',
    age: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });
  
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [hospitalId, setHospitalId] = useState('');
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [familyRelations, setFamilyRelations] = useState<string[]>([]);
  
  const dispatch = useDispatch();
  const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);
  const reduxPatientId = useSelector((s: RootState) => s.patientId);
  const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
  
  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  // Move getRelationOptions inside the component
  const getRelationOptions = useCallback(() => {
    // Start with static relation options
    const staticOptions = RELATION_KEYS.map(key => ({
      value: key,
      label: language[key.toLowerCase()] || key
    }));
    
    // Add family member relations (avoid duplicates)
    const familyOptions = familyRelations
      .filter(relation => !RELATION_KEYS.includes(relation))
      .map(relation => ({
        value: relation,
        label: relation // Display the relation as it is (custom values)
      }));
    
    return [...staticOptions, ...familyOptions];
  }, [familyRelations, language]);

  const relationOptions = getRelationOptions();

  const calculateAgeFromDob = (dobDate: Date): string => {
    const today = new Date();
    const birthDate = new Date(dobDate);
    
    // Use noon time to avoid timezone issues in calculation
    const todayNoon = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12, 0, 0);
    const birthDateNoon = new Date(birthDate.getFullYear(), birthDate.getMonth(), birthDate.getDate(), 12, 0, 0);
    
    let age = todayNoon.getFullYear() - birthDateNoon.getFullYear();
    const monthDiff = todayNoon.getMonth() - birthDateNoon.getMonth();
    const dayDiff = todayNoon.getDate() - birthDateNoon.getDate();

    if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
      age--;
    }
    
    // If age is 0 (less than 1 year), calculate in months and days
    if (age === 0) {
      let months = todayNoon.getMonth() - birthDateNoon.getMonth();
      let days = todayNoon.getDate() - birthDateNoon.getDate();
      
      if (days < 0) {
        // Borrow days from previous month
        const lastMonth = new Date(todayNoon.getFullYear(), todayNoon.getMonth(), 0);
        days += lastMonth.getDate();
        months--;
      }
      
      if (months < 0) {
        months += 12;
      }
      
      // If less than 1 month, return in days
      if (months === 0) {
        return `${days}d`; // e.g., "15d" for 15 days
      }
      
      // Return in months (and days if you want more precision)
      return `${months}m`; // e.g., "4m" for 4 months
    }
    
    return Math.max(0, age).toString();
  };

  const parseDateFromApiFormat = (dateString: string): Date | null => {
    if (!dateString) return null;

    try {
      const s = dateString.trim();

      // If it's DD/MM/YYYY -> return local date
      if (s.includes('/') && s.split('/').length === 3) {
        const [d, m, y] = s.split('/').map(Number);
        if (d && m && y) return new Date(y, m - 1, d);
      }

      // If it contains a time/ISO -> parse as Date and return that Date (which will be in local timezone)
      if (s.includes('T')) {
        const dt = new Date(s);
        if (!isNaN(dt.getTime())) {
          // dt is the correct local instant, but for DatePicker prefer a Date with local Y/M/D at midnight
          return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
        }
      }

      // If it's YYYY-MM-DD (date-only), parse numeric parts and build local date (avoid new Date(string))
      if (s.includes('-')) {
        const datePart = s.split('T')[0];
        const [y, m, d] = datePart.split('-').map(Number);
        if (y && m && d) return new Date(y, m - 1, d);
      }

      return null;
    } catch (error) {
      return null;
    }
  };

  const formatDateForDisplay = (dateString: string): string => {
    if (!dateString) return '';

    try {
      const s = dateString.trim();

      // If it's already DD/MM/YYYY, return as-is (but sanity-check lengths)
      if (s.includes('/') && s.split('/').length === 3) {
        const [d, m, y] = s.split('/');
        if (d.length === 2 && m.length === 2 && y.length === 4) return s;
      }

      // If it contains a time or 'T' (ISO), parse it as a Date object and use local date parts.
      if (s.includes('T')) {
        // create a Date from the server string (works for "2020-09-10T18:30:00.000Z" etc.)
        const dt = new Date(s);
        if (!isNaN(dt.getTime())) {
          const day = String(dt.getDate()).padStart(2, '0');
          const month = String(dt.getMonth() + 1).padStart(2, '0');
          const year = String(dt.getFullYear());
          return `${day}/${month}/${year}`;
        }
      }

      // If it's YYYY-MM-DD (date-only), parse numeric parts and treat as local date (avoid new Date(string) for YYYY-MM-DD)
      if (s.includes('-')) {
        const datePart = s.split('T')[0];
        const [year, month, day] = datePart.split('-').map(Number);
        if (year && month && day) {
          const formattedDay = String(day).padStart(2, '0');
          const formattedMonth = String(month).padStart(2, '0');
          const formattedYear = String(year);
          return `${formattedDay}/${formattedMonth}/${formattedYear}`;
        }
      }

      return dateString;
    } catch (error) {
      return dateString;
    }
  };

const fetchPatientFromAPI = useCallback(async (pId: string) => {
  try {
    setFetchLoading(true);

    const result = await fetchPatientData(pId);

    if (result && result?.message === "success" && result?.patient) {
      const patientData = result?.patient;
      const { firstName, lastName } = splitName(patientData?.pName || '');
      const genderDisplay = typeof patientData?.gender === 'number'
        ? reverseGenderMap[patientData?.gender] || 'Male'
        : patientData?.gender || 'Male';

      let dobValue = '';
      let initialSelectedDate = new Date();
      let calculatedAge = '';

      if (patientData?.dob) {
        dobValue = formatDateForDisplay(patientData?.dob);

        const parsedDate = parseDateFromApiFormat(patientData?.dob);
        if (parsedDate) {
          initialSelectedDate = parsedDate;
          calculatedAge = calculateAgeFromDob(parsedDate);
        }
      }

      // IMPORTANT: Don't set relation here
      // The family members useEffect will handle it

      setForm(prev => ({
        ...prev,
        firstName: firstName || patientData?.firstName || '',
        lastName: lastName || '',
        dob: dobValue,
        age: calculatedAge,
        gender: genderDisplay,
        // Don't set relation - leave it for family members check
        email: patientData?.email || '',
        address: patientData?.address || '',
        city: patientData?.city || '',
        state: patientData?.state || '',
        pincode: patientData?.pinCode || '',
        country: 'India'
      }));

      setSelectedDate(initialSelectedDate);
      return true;
    } else {
      return false;
    }
  } catch (error) {
    Toast.show({
      type: 'error',
      text1: language.error,
      text2: language.failedUpdate,
      position: 'top'
    });
    return false;
  } finally {
    setFetchLoading(false);
  }
}, [language.error, language.failedUpdate]);

// Update this useEffect
useEffect(() => {
  const fetchFamilyForRelations = async () => {
    try {
      const finalPatientId = mainPatientId || reduxPatientId || '';
      if (!finalPatientId) return;
      
      const token = await AsyncStorage.getItem('authToken');
      if (!token) return;
      
      // Fetch family members to get relations
      const response = await apiRequest(`/patient/getAllFamilyMembers/${finalPatientId}`, 'GET');
      
      if (response?.message === 'success' && response?.familyMembers) {
        // Extract unique relation values from family members
        const relations = response.familyMembers
          .map((member: any) => member.relation)
          .filter((relation: string, index: number, self: string[]) => 
            relation && 
            relation.trim() !== '' && 
            self.indexOf(relation) === index
          );
        
        setFamilyRelations(relations);
        
        // Check if current patient is a family member and get their relation
        if (patientData?.id) {
          const currentPatientId = patientData?.id.toString();
          const familyMember = response?.familyMembers?.find(
            (member: any) => member.id.toString() === currentPatientId
          );
if (familyMember && familyMember.relation) {
  // If current patient is a family member, set their relation
  setForm(prev => ({
    ...prev,
    relation: familyMember?.relation
  }));
} else if (patientData?.id) {
  // If not a family member, check if it's main user
  const isMainUser = mainPatientId && 
                    mainPatientId.toString() === patientData?.id.toString();
  if (isMainUser && !form?.relation) {
    setForm(prev => ({
      ...prev,
      relation: 'Self'
    }));
  }
}

        }
      }
    } catch (error) {
      setFamilyRelations([]);
    }
  };
  
  fetchFamilyForRelations();
}, [mainPatientId, reduxPatientId]); // Removed patientData from dependencies to prevent infinite loop

useEffect(() => {
  const initializeForm = async () => {
    try {
      const finalPatientId = routePatientId || patientId || '';
      const finalHospitalId = routeHospitalId || hospitalId || '';

      setPatientId(finalPatientId);
      setHospitalId(finalHospitalId);

      if (patientData) {
        const { firstName, lastName } = splitName(patientData?.pName || '');
        const genderDisplay = typeof patientData?.gender === 'number'
          ? reverseGenderMap[patientData?.gender] || 'Male'
          : patientData?.gender || 'Male';

        let dobValue = '';
        let initialSelectedDate = new Date();
        let calculatedAge = '';

        if (patientData?.dob) {
          dobValue = formatDateForDisplay(patientData?.dob);
          const parsedDate = parseDateFromApiFormat(patientData?.dob);
          if (parsedDate) {
            initialSelectedDate = parsedDate;
            calculatedAge = calculateAgeFromDob(parsedDate);
          }
        } else if (patientData?.age) {
          calculatedAge = patientData?.age;
        }

        // IMPORTANT: Don't set relation here - let the family members useEffect handle it
        // The family members useEffect will check if patient is a family member
        // and set the relation accordingly. If not found, it will remain empty
        // and will be set to "Self" only if this is the main user

        setForm(prev => ({
          ...prev,
          firstName: firstName || '',
          lastName: lastName || '',
          dob: dobValue,
          age: calculatedAge,
          gender: genderDisplay,
          // Don't set relation here - leave it for family members check
          email: patientData?.email || '',
          address: patientData?.address || '',
          city: patientData?.city || '',
          state: patientData?.state || '',
          pincode: patientData?.pinCode || '',
          country: 'India'
        }));

        setSelectedDate(initialSelectedDate);
      } else if (finalPatientId) {
        await fetchPatientFromAPI(finalPatientId);
      }
    } catch (error) {
      console.log('Error initializing form', error);
    }
  };

  initializeForm();
}, [patientData, routeHospitalId, routePatientId, fetchPatientFromAPI]);
// Add this useEffect to ensure relation always has a value
useEffect(() => {
  // If relation is empty, set it to 'Self' (for main user) or keep as is
  if (!form.relation) {
    const isMainUser = mainPatientId && patientData?.id && 
                      mainPatientId.toString() === patientData.id.toString();
    
    setForm(prev => ({
      ...prev,
      relation: isMainUser ? 'Self' : prev.relation || ''
    }));
  }
}, [form.relation, mainPatientId, patientData?.id]);
  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (event.type === 'dismissed') {
      setShowDatePicker(false);
      return;
    }

    if (selectedDate) {
      // Create local date without timezone issues
      const localDate = new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(), 
        selectedDate.getDate()
      );
      
      setSelectedDate(localDate);

      const calculatedAge = calculateAgeFromDob(localDate);

      // Format for display (DD/MM/YYYY)
      const day = String(localDate.getDate()).padStart(2, '0');
      const month = String(localDate.getMonth() + 1).padStart(2, '0');
      const year = localDate.getFullYear();
      const formattedDate = `${day}/${month}/${year}`;

      setForm(prev => ({
        ...prev,
        dob: formattedDate,
        age: calculatedAge
      }));

      if (errors.dob) {
        setErrors(prev => ({ ...prev, dob: '' }));
      }

      setShowDatePicker(false);
    }
  };

  const showDatePickerModal = () => {
    let initialDate = new Date();

    if (form.dob && form.dob.trim().length > 0) {
      const parsedDate = parseDateFromApiFormat(form.dob);
      if (parsedDate) {
        // Use the existing DOB from form
        initialDate = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
      }
    }

    setSelectedDate(initialDate);
    setShowDatePicker(true);
  };

  const handleChange = useCallback((field: string, value: string) => {
    let formattedValue = value;

    switch (field) {
      case 'firstName':
      case 'lastName':
      case 'city':
      case 'state':
      case 'country':
        formattedValue = value.replace(/[^a-zA-Z\s]/g, '');
        break;

      case 'pincode':
        formattedValue = value.replace(/\D/g, '').slice(0, 6);
        break;

      case 'email':
        formattedValue = value.toLowerCase();
        break;

      case 'address':
        formattedValue = value;
        break;
        
      case 'dob':
        return;
      default:
        break;
    }

    setForm((prev) => ({ ...prev, [field]: formattedValue }));

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  }, [errors]);

const validateField = useCallback((field: string, value: string): string => {
  switch (field) {
    case 'firstName':
    case 'lastName':
      if (!value.trim()) return language.fieldRequired;
      if (value.trim().length < 2) return language.minCharacters;
      if (!/^[a-zA-Z\s]+$/.test(value.trim())) return language.lettersOnly;
      return '';
    case 'age':
      if (!value.trim()) return language.fieldRequired;
      
      // Allow age formats: "4m", "15d", or regular numbers
      if (/^\d+[md]$/.test(value) || /^\d+$/.test(value)) {
        // If it's in days/months format (like "4m" or "15d"), it's automatically valid
        if (/^\d+[md]$/.test(value)) {
          return '';
        }
        
        // If it's a regular number, validate the range
        const ageNum = parseInt(value);
        if (ageNum < 0 || ageNum > 150) return language.ageRange;
        return '';
      }
      return language.ageNumber;
    case 'email':
      if (!value.trim()) return language.fieldRequired;
      if (!/^[^\s@]+@gmail\.com$/.test(value)) return 'Enter valid Email';
      return '';
    case 'dob':
      if (!value.trim()) return language.fieldRequired;
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return language.invalidDob;
      return '';
    case 'pincode':
      if (value.trim() && !/^\d{6}$/.test(value)) return language.invalidPincode;
      return '';
    case 'address':
      if (!value.trim()) return language.fieldRequired;
      if (value.trim().length < 10) return 'Address must be at least 10 characters';
      return '';
    case 'city':
    case 'state':
      if (!value.trim()) return language.fieldRequired;
      return '';
    case 'relation':
      // Only validate if not disabled
      if (!relationDisabled && !value.trim()) return language.fieldRequired;
      return '';
    default:
      return '';
  }
}, [language, relationDisabled]); // Added relationDisabled dependency

const REQUIRED_FIELDS = [
  'firstName',
  'lastName',
  'dob',
  'email',
  'address',
  'city',
  'state',
  // Only require relation if it's NOT disabled
  ...(!relationDisabled ? ['relation'] : [])
];

  const OPTIONAL_FIELDS = ['pincode'];

  const validateForm = useCallback((): boolean => {
    const newErrors: { [key: string]: string } = {};

    REQUIRED_FIELDS.forEach(field => {
      const error = validateField(field, form[field as keyof typeof form]);
      if (error) newErrors[field] = error;
    });

    OPTIONAL_FIELDS.forEach(field => {
      if (form[field as keyof typeof form]?.trim()) {
        const error = validateField(field, form[field as keyof typeof form]);
        if (error) newErrors[field] = error;
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form, validateField]);

  const formatDateForAPI = useCallback((dateString: string): string => {
    try {
      if (!dateString) return '';
      const parts = dateString.split('/');
      if (parts.length !== 3) return dateString;

      const [day, month, year] = parts.map(Number);
      if (!day || !month || !year) return dateString;

      const yyyy = String(year);
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');

      return `${yyyy}-${mm}-${dd}T12:00:00`;
    } catch (error) {
      return dateString;
    }
  }, []);

const handleSubmit = async () => {
  // Make sure relation has a value
  if (!form.relation) {
    const isMainUser = mainPatientId && patientData?.id && 
                      mainPatientId.toString() === patientData.id.toString();
    
    setForm(prev => ({
      ...prev,
      relation: isMainUser ? 'Self' : 'Self' // Default to Self
    }));
    
    // Wait for state update
    setTimeout(() => {
      if (validateForm()) {
        submitForm();
      } else {
        Toast.show({
          type: 'error',
          text1: language.validationError,
          text2: language.fixErrors,
          position: 'top'
        });
      }
    }, 100);
    return;
  }
  
    if (!validateForm()) {
      Toast.show({
        type: 'error',
        text1: language.validationError,
        text2: language.fixErrors,
        position: 'top'
      });
      return;
    }

  submitForm();
};

const submitForm = async () => {
  setLoading(true);

    try {
      const requestData = {
        pName: `${form.firstName} ${form.lastName}`.trim(),
        dob: formatDateForAPI(form.dob),
        age: form.age,
        gender: genderMap[form.gender] || 1,
        relation: form.relation || 'Self', // Ensure relation is always sent
        email: form.email,
        address: form.address,
        city: form?.city,
        state: form?.state,
        pinCode: form?.pincode
      };

      if (!reduxPatientId) {
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: 'Patient ID not found. Please login again.',
          position: 'top'
        });
        setLoading(false);
        return;
      }

      const url = `patient/updateProfile/${reduxPatientId}`;

      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: 'Authentication token not found. Please login again.',
          position: 'top'
        });
        setLoading(false);
        return;
      }

    const result = await AuthPut(url, requestData, token);

    if (result && (result?.message === "Patient Details Updated Successfully" || result?.message === "success")) {
      dispatch({ type: 'profileCompleted', payload: 'true' });
      Toast.show({
        type: 'success',
        text1: language.success,
        text2: language.profileUpdated,
        position: 'top',
        visibilityTime: 2000
      });

      // Immediately re-fetch the patient so UI shows the exact saved date
      try {
        if (patientId) {
          await fetchPatientFromAPI(patientId);
        }
      } catch (e) {
        console.log('Refetch failed after update', e);
      }

      // navigate after re-fetch done
      navigation.navigate('Dashboard');
    } else {
      Toast.show({
        type: 'error',
        text1: language.error,
        text2: result?.message || language.failedUpdate,
        position: 'top'
      });
    }

  } catch (error) {
    Toast.show({
      type: 'error',
      text1: language.error,
      text2: 'Failed to update profile. Please check your connection and try again.',
      position: 'top'
    });
  } finally {
    setLoading(false);
  }
};

  const getInitials = useCallback(() => {
    if (form.firstName && form.lastName) {
      return `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.toUpperCase();
    }
    if (form.firstName) {
      return `${form.firstName.charAt(0)}`.toUpperCase();
    }
    if (form.lastName) {
      return `${form.lastName.charAt(0)}`.toUpperCase();
    }
    return '👤';
  }, [form.firstName, form.lastName]);

  if (fetchLoading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>{language.loadingProfile}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['#3b82f6', '#2563eb', '#1d4ed8']}
                style={styles.avatarGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Text style={styles.avatarText}>{getInitials()}</Text>
              </LinearGradient>
              <Text style={styles.avatarName}>
                {form.firstName} {form.lastName}
              </Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.sectionTitle}>{language.personalInformation}</Text>

              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.firstName} *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.firstName && styles.inputError
                    ]}
                    value={form.firstName}
                    onChangeText={(v) => handleChange('firstName', v)}
                    placeholder={language.enterFirstName}
                    placeholderTextColor="#9ca3af"
                  />
                  {!!errors.firstName && <Text style={styles.errorText}>{errors.firstName}</Text>}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.lastName} *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.lastName && styles.inputError
                    ]}
                    value={form.lastName}
                    onChangeText={(v) => handleChange('lastName', v)}
                    placeholder={language.enterLastName}
                    placeholderTextColor="#9ca3af"
                  />
                  {!!errors.lastName && <Text style={styles.errorText}>{errors.lastName}</Text>}
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.dob} *</Text>
                  <TouchableOpacity
                    style={[
                      styles.dateInput,
                      errors.dob && styles.inputError
                    ]}
                    onPress={showDatePickerModal}
                  >
                    <Text style={form.dob && form.dob.trim().length > 0 ? styles.dateInputText : styles.dateInputPlaceholder}>
                      {form.dob && form.dob.trim().length > 0 ? form.dob : language.selectDob}
                    </Text>
                    <Calendar size={20} color="#6B7280" />
                  </TouchableOpacity>
                  {!!errors.dob && <Text style={styles.errorText}>{errors.dob}</Text>}
                </View>
<View style={styles.flex}>
  <Text style={styles.label}>{language.gender} *</Text>

  {isEdit ? (
    /* 🔒 READ-ONLY GENDER WHEN EDITING */
    <>
      <View style={[styles.input, styles.disabledField, { justifyContent: 'center' }]}>
        <Text style={{ fontSize: 16, color: '#111827' }}>
          {form.gender}
        </Text>
      </View>
      <Text style={styles.disabledText}>
        Gender cannot be changed
      </Text>
    </>
  ) : (
    /* 🟢 EDITABLE GENDER WHEN NOT EDITING */
                  <View style={[
                    styles.pickerWrapper,
                    errors.gender && styles.inputError
                  ]}>
                    <Picker
                      selectedValue={form.gender}
                      onValueChange={(v) => handleChange('gender', String(v))}
                      style={styles.picker}
                      dropdownIconColor="#2563EB"
                    >
                      <Picker.Item label={language.male} value="Male" />
                      <Picker.Item label={language.female} value="Female" />
                      <Picker.Item label={language.other} value="Other" />
                    </Picker>
                  </View>
                )}

                {!!errors.gender && <Text style={styles.errorText}>{errors.gender}</Text>}
              </View>

              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{language.age} *</Text>
                <TextInput
                  style={[styles.input, styles.disabledField]}
                  value={form.age}
                  editable={false}
                  placeholder={language.enterAge}
                  placeholderTextColor="#9ca3af"
                />
                <Text style={styles.helperText}>{language.ageCalculated}</Text>
                {!!errors.age && <Text style={styles.errorText}>{errors.age}</Text>}
              </View>

<View style={styles.inputGroup}>
  <Text style={styles.label}>{language.relation} *</Text>

  {/* 🔒 READ-ONLY MODE (NO PICKER) */}
  {relationDisabled ? (
    <>
      <View style={[styles.input, styles.disabledField, { justifyContent: 'center' }]}>
        <Text style={{ fontSize: 16, color: '#111827' }}>
          {form.relation}
        </Text>
      </View>

      <Text style={styles.disabledText}>
        {language.relationCannotChange}
      </Text>
    </>
  ) : (
    /* 🟢 EDITABLE MODE */
    <View style={[styles.pickerWrapper, errors.relation && styles.inputError]}>
                  <Picker
                    selectedValue={form.relation}
                    onValueChange={(v) => handleChange('relation', String(v))}
                    style={styles.picker}
                    dropdownIconColor="#2563EB"
                  >
                    {relationOptions.map(r => (
                      <Picker.Item key={r.value} label={r.label} value={r.value} />
                    ))}
                  </Picker>
                </View>
              )}

                {!!errors.relation && <Text style={styles.errorText}>{errors.relation}</Text>}
              </View>


              <View style={styles.inputGroup}>
                <Text style={styles.label}>{language.email} *</Text>
                <TextInput
                  style={[
                    styles.input,
                    errors.email && styles.inputError
                  ]}
                  value={form.email}
                  onChangeText={(v) => handleChange('email', v)}
                  placeholder={language.enterEmail}
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                {!!errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
              </View>

              <Text style={styles.sectionTitle}>{language.addressDetails}</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>{language.address} *</Text>
                <TextInput
                  style={[
                    styles.input,
                    errors.address && styles.inputError,
                    styles.multilineInput
                  ]}
                  value={form.address}
                  onChangeText={(v) => handleChange('address', v)}
                  placeholder={language.enterAddress}
                  placeholderTextColor="#9ca3af"
                  multiline={true}
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                {!!errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
              </View>

              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.city} *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.city && styles.inputError
                    ]}
                    value={form.city}
                    onChangeText={(v) => handleChange('city', v)}
                    placeholder={language.enterCity}
                    placeholderTextColor="#9ca3af"
                  />
                  {!!errors.city && <Text style={styles.errorText}>{errors.city}</Text>}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.state} *</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.state && styles.inputError
                    ]}
                    value={form.state}
                    onChangeText={(v) => handleChange('state', v)}
                    placeholder={language.enterState}
                    placeholderTextColor="#9ca3af"
                  />
                  {!!errors.state && <Text style={styles.errorText}>{errors.state}</Text>}
                </View>
              </View>

              <View style={styles.row}>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language?.pincode}</Text>
                  <TextInput
                    style={[
                      styles.input,
                      errors.pincode && styles.inputError
                    ]}
                    value={form?.pincode}
                    onChangeText={(v) => handleChange('pincode', v)}
                    placeholder={language.enterPincode}
                    placeholderTextColor="#9ca3af"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                  {!!errors?.pincode && <Text style={styles.errorText}>{errors?.pincode}</Text>}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.country}</Text>
                  <TextInput
                    style={[styles.input, styles.disabledField]} // Added disabled style
                    value={form.country}
                    editable={false} // Made non-editable
                    placeholder={language.enterCountry}
                    placeholderTextColor="#9ca3af"
                  />
                </View>
              </View>
              
              <View style={[
                styles.buttonRow,
                isNewUser && styles.singleButtonRow
              ]}>

                <TouchableOpacity
                  style={[
                    styles.submitButton,
                    isNewUser && styles.fullWidthButton
                  ]}
                  onPress={handleSubmit}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={['#3b82f6', '#2563eb', '#1d4ed8']}
                    style={styles.submitGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.submitText}>
                        {isNewUser ? language.completeSetup : language.update}
                      </Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <Text style={styles.requiredText}>{language.requiredFields}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
          onChange={handleDateChange}
          maximumDate={new Date()}
          minimumDate={new Date(1900, 0, 1)}
          textColor="#000000"
          themeVariant="light"
          style={Platform.OS === 'ios' ? styles.iosDatePicker : {}}
          {...(Platform.OS === 'android' && {
            positiveButton: { label: 'OK', textColor: '#2563EB' },
            negativeButton: { label: 'Cancel', textColor: '#6B7280' }
          })}
        />
      )}

      <Toast />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF'
  },
  keyboardView: {
    flex: 1
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 40
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 20,
  },
  avatarGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  iosDatePicker: {
    backgroundColor: '#FFFFFF',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  avatarName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
  },
  form: {
    width: '100%',
    marginTop: -20,
  },
  sectionTitle: {
    fontWeight: '600',
    fontSize: 18,
    color: '#111827',
    marginBottom: 20,
    marginTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  inputGroup: {
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16
  },
  flex: {
    flex: 1
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 16,
    color: '#111827',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  multilineInput: {
    minHeight: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  dateInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 14 : 12,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateInputText: {
    color: '#111827',
    fontSize: 16,
  },
  dateInputPlaceholder: {
    color: '#9ca3af',
    fontSize: 16,
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
    fontWeight: '500'
  },
  pickerWrapper: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  picker: {
    height: Platform.OS === 'ios' ? 140 : 50,
    color: '#111827',
  },
  disabledField: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
    opacity: 0.7,
  },
  disabledText: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
    marginBottom: 16,
  },
  singleButtonRow: {
    justifyContent: 'center',
  },
  submitButton: {
    flex: 2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  fullWidthButton: {
    flex: 1,
  },
  submitGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  requiredText: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default memo(ProfileSetup);