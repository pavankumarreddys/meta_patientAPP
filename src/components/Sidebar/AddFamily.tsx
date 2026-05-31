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
import { AuthPost, AuthPut, fetchPatientData } from '../Auth/Auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar as CalendarIcon } from 'lucide-react-native';
import { useSelector } from 'react-redux';
import { RootState } from '../Store';

type RootStackParamList = {
  Login: undefined;
  ProfileSetup: undefined;
  Dashboard: undefined;
  FamilyMembers: undefined;
  AddFamily: undefined;
};

type AddFamilyNavProp = NativeStackNavigationProp<RootStackParamList, 'AddFamily'>;

interface FamilyMemberData {
  pName?: string;
  firstName?: string;
  lastName?: string;
  age?: string;
  gender?: number | string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  country?: string;
  relation?: string;
  dob?: string;
  phone?: string;
}

interface AddFamilyProps {
  navigation: AddFamilyNavProp;
  route: {
    params?: {
      familyMemberData?: FamilyMemberData;
      isEdit?: boolean;
      memberId?: string;
      relationDisabled?: boolean;
    };
  };
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TRANSLATIONS = {
  English: {
    addFamilyMember: 'Add Family Member',
    editFamilyMember: 'Edit Family Member',
    personalInformation: 'Personal Information',
    addressDetails: 'Address Details',
    firstName: 'First Name',
    lastName: 'Last Name',
    age: 'Age',
    dateOfBirth: 'Date of Birth',
    enterDateOfBirth: 'Select Date of Birth',
    selectDate: 'Select Date',
    gender: 'Gender',
    relation: 'Relation',
    email: 'Email',
    address: 'Address',
    city: 'City',
    state: 'State',
    pincode: 'Pincode',
    country: 'Country',
    enterFirstName: 'Enter first name',
    enterLastName: 'Enter last name',
    enterAge: 'Enter age',
    enterEmail: 'Enter email address',
    enterAddress: 'Enter your address',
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
    selectGender: 'Select Gender',
    selectRelation: 'Select Relation',
    son: 'Son',
    daughter: 'Daughter',
    husband: 'Husband',
    wife: 'Wife',
    grandfather: 'Grandfather',
    grandmother: 'Grandmother',
    uncle: 'Uncle',
    aunt: 'Aunt',
    cousin: 'Cousin',
    otherRelation: 'Other',
    cancel: 'Cancel',
    addMember: 'Add Member',
    updateMember: 'Update Member',
    requiredFields: '* Required fields',
    relationCannotChange: 'Relation cannot be changed',
    validationError: 'Validation Error',
    fixErrors: 'Please fix all errors before submitting.',
    fieldRequired: 'This field is required',
    minCharacters: 'Must be at least 2 characters',
    lettersOnly: 'Only letters and spaces allowed',
    ageNumber: 'Age must be a number',
    ageRange: 'Age must be between 0 and 150',
    invalidEmail: 'Invalid email format',
    invalidPincode: 'Must be 6 digits',
    success: 'Success',
    error: 'Error',
    ageFormats: 'Formats: 25 for years, 6m for months, 45d for days',
    familyMemberAdded: 'Family member added successfully',
    familyMemberUpdated: 'Family member updated successfully',
    failedToAdd: 'Failed to add family member',
    failedToUpdate: 'Failed to update family member',
    mainPatientIdError: 'Main Patient ID not found',
    memberIdRequired: 'Member ID is required for editing',
    authTokenError: 'Authentication token not found',
    ageCalculated: 'Age is calculated from date of birth',
  },
  Telugu: {
    addFamilyMember: 'కుటుంబ సభ్యుని జోడించండి',
    editFamilyMember: 'కుటుంబ సభ్యుని సవరించండి',
    personalInformation: 'వ్యక్తిగత సమాచారం',
    addressDetails: 'చిరునామా వివరాలు',
    firstName: 'మొదటి పేరు',
    lastName: 'చివరి పేరు',
    age: 'వయస్సు',
    dateOfBirth: 'పుట్టిన తేదీ',
    enterDateOfBirth: 'పుట్టిన తేదీని ఎంచుకోండి',
    selectDate: 'తేదీని ఎంచుకోండి',
    gender: 'లింగం',
    relation: 'సంబంధం',
    email: 'ఇమెయిల్',
    address: 'చిరునామా',
    city: 'నగరం',
    state: 'రాష్ట్రం',
    pincode: 'పిన్‌కోడ్',
    country: 'దేశం',
    enterFirstName: 'మొదటి పేరును నమోదు చేయండి',
    enterLastName: 'చివరి పేరును నమోదు చేయండి',
    enterAge: 'వయస్సును నమోదు చేయండి',
    enterEmail: 'ఇమెయిల్ చిరునామాను నమోదు చేయండి',
    enterAddress: 'మీ చిరునామాను నమోదు చేయండి',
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
    selectGender: 'లింగం ఎంచుకోండి',
    selectRelation: 'సంబంధం ఎంచుకోండి',
    son: 'కుమారుడు',
    daughter: 'కుమార్తె',
    husband: 'భర్త',
    wife: 'భార్య',
    grandfather: 'తాత',
    grandmother: 'అమ్మమ్మ',
    uncle: 'మామ',
    aunt: 'అత్త',
    cousin: 'కజిన్',
    otherRelation: 'ఇతర',
    cancel: 'రద్దు చేయండి',
    addMember: 'సభ్యుని జోడించండి',
    updateMember: 'సభ్యుని నవీకరించండి',
    requiredFields: '* అవసరమైన ఫీల్డ్‌లు',
    relationCannotChange: 'సంబంధాన్ని మార్చలేరు',
    validationError: 'వాలిడేషన్ లోపం',
    fixErrors: 'దయచేసి అన్ని లోపాలను సరిచేయండి.',
    fieldRequired: 'ఈ ఫీల్డ్ అవసరం',
    minCharacters: 'కనీసం 2 అక్షరాలు ఉండాలి',
    lettersOnly: 'కేవలం అక్షరాలు మరియు ఖాళీలు మాత్రమే అనుమతి',
    ageNumber: 'వయస్సు సంఖ్య అయి ఉండాలి',
    ageRange: 'వయస్సు 0 మరియు 150 మధ్య ఉండాలి',
    invalidEmail: 'చెల్లని ఇమెయిల్ ఫార్మాట్',
    invalidPincode: '6 అంకెలు ఉండాలి',
    success: 'విజయం',
    error: 'లోపం',
    ageFormats: 'ఫార్మాట్లు: సంవత్సరాలకు 25, నెలలకు 6m, రోజులకు 45d',
    familyMemberAdded: 'కుటుంబ సభ్యుడు జోడించబడ్డాడు',
    familyMemberUpdated: 'కుటుంబ సభ్యుడు నవీకరించబడ్డాడు',
    failedToAdd: 'కుటుంబ సభ్యుని జోడించడంలో విఫలమైంది',
    failedToUpdate: 'కుటుంబ సభ్యుని నవీకరించడంలో విఫలమైంది',
    mainPatientIdError: 'మెయిన్ పేషెంట్ ID కనుగొనబడలేదు',
    memberIdRequired: 'సవరించడానికి సభ్యుని ID అవసరం',
    authTokenError: 'ఆథెంటికేషన్ టోకెన్ కనుగొనబడలేదు',
    ageCalculated: 'వయస్సు పుట్టిన తేదీ నుండి లెక్కించబడుతుంది',
  },
  Hindi: {
    addFamilyMember: 'परिवार सदस्य जोड़ें',
    editFamilyMember: 'परिवार सदस्य संपादित करें',
    personalInformation: 'व्यक्तिगत जानकारी',
    addressDetails: 'पता विवरण',
    firstName: 'पहला नाम',
    lastName: 'अंतिम नाम',
    age: 'उम्र',
    dateOfBirth: 'जन्म तिथि',
    enterDateOfBirth: 'जन्म तिथि चुनें',
    selectDate: 'तिथि चुनें',
    gender: 'लिंग',
    relation: 'संबंध',
    email: 'ईमेल',
    address: 'पता',
    city: 'शहर',
    state: 'राज्य',
    pincode: 'पिनकोड',
    country: 'देश',
    enterFirstName: 'पहला नाम दर्ज करें',
    enterLastName: 'अंतिम नाम दर्ज करें',
    enterAge: 'उम्र दर्ज करें',
    enterEmail: 'ईमेल पता दर्ज करें',
    enterAddress: 'अपना पता दर्ज करें',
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
    selectGender: 'लिंग चुनें',
    selectRelation: 'संबंध चुनें',
    son: 'बेटा',
    daughter: 'बेटी',
    husband: 'पति',
    wife: 'पत्नी',
    grandfather: 'दादा',
    grandmother: 'दादी',
    uncle: 'चाचा',
    aunt: 'चाची',
    cousin: 'चचेरा भाई/बहन',
    otherRelation: 'अन्य',
    cancel: 'रद्द करें',
    addMember: 'सदस्य जोड़ें',
    updateMember: 'सदस्य अपडेट करें',
    requiredFields: '* आवश्यक फील्ड',
    relationCannotChange: 'संबंध नहीं बदला जा सकता',
    validationError: 'वैलिडेशन त्रुटि',
    fixErrors: 'कृपया सभी त्रुटियों को ठीक करें',
    fieldRequired: 'यह फील्ड आवश्यक है',
    minCharacters: 'कम से कम 2 वर्ण होने चाहिए',
    lettersOnly: 'केवल अक्षर और रिक्त स्थान की अनुमति है',
    ageNumber: 'उम्र एक संख्या होनी चाहिए',
    ageRange: 'उम्र 0 और 150 के बीच होनी चाहिए',
    invalidEmail: 'अमान्य ईमेल प्रारूप',
    invalidPincode: '6 अंक होने चाहिए',
    success: 'सफलता',
    error: 'त्रुटि',
    ageFormats: 'प्रारूप: साल के लिए 25, महीनों के लिए 6m, दिनों के लिए 45d',
    familyMemberAdded: 'परिवार सदस्य जोड़ा गया',
    familyMemberUpdated: 'परिवार सदस्य अपडेट किया गया',
    failedToAdd: 'परिवार सदस्य जोड़ने में विफल',
    failedToUpdate: 'परिवार सदस्य अपडेट करने में विफल',
    mainPatientIdError: 'मुख्य रोगी आईडी नहीं मिली',
    memberIdRequired: 'संपादन के लिए सदस्य आईडी आवश्यक है',
    authTokenError: 'प्रमाणीकरण टोकन नहीं मिला',
    ageCalculated: 'उम्र जन्म तिथि से गणना की जाती है',
  },
  Kannada: {
    addFamilyMember: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ',
    editFamilyMember: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸಂಪಾದಿಸಿ',
    personalInformation: 'ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ',
    addressDetails: 'ವಿಳಾಸ ವಿವರಗಳು',
    firstName: 'ಮೊದಲ ಹೆಸರು',
    lastName: 'ಕೊನೆಯ ಹೆಸರು',
    age: 'ವಯಸ್ಸು',
    dateOfBirth: 'ಜನ್ಮ ದಿನಾಂಕ',
    enterDateOfBirth: 'ಜನ್ಮ ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectDate: 'ದಿನಾಂಕವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    gender: 'ಲಿಂಗ',
    relation: 'ಸಂಬಂಧ',
    email: 'ಇಮೇಲ್',
    address: 'ವಿಳಾಸ',
    city: 'ನಗರ',
    state: 'ರಾಜ್ಯ',
    pincode: 'ಪಿನ್‌ಕೋಡ್',
    country: 'ದೇಶ',
    enterFirstName: 'ಮೊದಲ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    enterLastName: 'ಕೊನೆಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ',
    enterAge: 'ವಯಸ್ಸನ್ನು ನಮೂದಿಸಿ',
    enterEmail: 'ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ',
    enterAddress: 'ನಿಮ್ಮ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ',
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
    selectGender: 'ಲಿಂಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    selectRelation: 'ಸಂಬಂಧವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    son: 'ಮಗ',
    daughter: 'ಮಗಳು',
    husband: 'ಗಂಡ',
    wife: 'ಹೆಂಡತಿ',
    grandfather: 'ತಾತ',
    grandmother: 'ಅಜ್ಜಿ',
    uncle: 'ಮಾವ',
    aunt: 'ಅತ್ತೆ',
    cousin: 'ಚಿಕ್ಕಪ್ಪ/ಅತ್ತೆಯ ಮಗು',
    otherRelation: 'ಇತರೆ',
    cancel: 'ರದ್ದುಮಾಡಿ',
    addMember: 'ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ',
    updateMember: 'ಸದಸ್ಯರನ್ನು ನವೀಕರಿಸಿ',
    requiredFields: '* ಅಗತ್ಯವಿರುವ ಫೀಲ್ಡ್‌ಗಳು',
    relationCannotChange: 'ಸಂಬಂಧವನ್ನು ಬದಲಾಯಿಸಲಾಗುವುದಿಲ್ಲ',
    validationError: 'ಮೌಲ್ಯೀಕರಣ ದೋಷ',
    fixErrors: 'ದಯವಿಟ್ಟು ಎಲ್ಲಾ ದೋಷಗಳನ್ನು ಸರಿಪಡಿಸಿ.',
    fieldRequired: 'ಈ ಫೀಲ್ಡ್ ಅಗತ್ಯವಿದೆ',
    minCharacters: 'ಕನಿಷ್ಠ 2 ಅಕ್ಷರಗಳು ಇರಬೇಕು',
    lettersOnly: 'ಕೇವಲ ಅಕ್ಷರಗಳು ಮತ್ತು ಖಾಲಿ ಜಾಗಗಳು ಮಾತ್ರ ಅನುಮತಿಸಲಾಗಿದೆ',
    ageNumber: 'ವಯಸ್ಸು ಒಂದು ಸಂಖ್ಯೆಯಾಗಿರಬೇಕು',
    ageRange: 'ವಯಸ್ಸು 0 ಮತ್ತು 150 ರ ನಡುವೆ ಇರಬೇಕು',
    invalidEmail: 'ಅಮಾನ್ಯ ಇಮೇಲ್ ಸ್ವರೂಪ',
    invalidPincode: '6 ಅಂಕಿಗಳು ಇರಬೇಕು',
    success: 'ಯಶಸ್ಸು',
    error: 'ದೋಷ',
    ageFormats: 'ಫಾರ್ಮ್ಯಾಟ್‌ಗಳು: ವರ್ಷಗಳಿಗೆ 25, ತಿಂಗಳಿಗೆ 6m, ದಿನಗಳಿಗೆ 45d',
    familyMemberAdded: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಯಶಸ್ವಿಯಾಗಿ ಸೇರಿಸಲಾಗಿದೆ',
    familyMemberUpdated: 'ಕುಟುಂಬ ಸದಸ್ಯರು ಯಶಸ್ವಿಯಾಗಿ ನವೀಕರಿಸಲಾಗಿದೆ',
    failedToAdd: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಲು ವಿಫಲವಾಗಿದೆ',
    failedToUpdate: 'ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ನವೀಕರಿಸಲು ವಿಫಲವಾಗಿದೆ',
    mainPatientIdError: 'ಮುಖ್ಯ ರೋಗಿ ID ಕಂಡುಬಂದಿಲ್ಲ',
    memberIdRequired: 'ಸಂಪಾದಿಸಲು ಸದಸ್ಯ ID ಅಗತ್ಯವಿದೆ',
    authTokenError: 'ದೃಢೀಕರಣ ಟೋಕನ್ ಕಂಡುಬಂದಿಲ್ಲ',
    ageCalculated: 'ವಯಸ್ಸು ಜನ್ಮ ದಿನಾಂಕದಿಂದ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ',
  },
  Tamil: {
    addFamilyMember: 'குடும்ப உறுப்பினரைச் சேர்க்கவும்',
    editFamilyMember: 'குடும்ப உறுப்பினரைத் திருத்தவும்',
    personalInformation: 'தனிப்பட்ட தகவல்',
    addressDetails: 'முகவரி விவரங்கள்',
    firstName: 'முதல் பெயர்',
    lastName: 'கடைசி பெயர்',
    age: 'வயது',
    dateOfBirth: 'பிறந்த தேதி',
    enterDateOfBirth: 'பிறந்த தேதியைத் தேர்ந்தெடுக்கவும்',
    selectDate: 'தேதியைத் தேர்ந்தெடுக்கவும்',
    gender: 'பாலினம்',
    relation: 'உறவு',
    email: 'மின்னஞ்சல்',
    address: 'முகவரி',
    city: 'நகரம்',
    state: 'மாநிலம்',
    pincode: 'பின்கோட்',
    country: 'நாடு',
    enterFirstName: 'முதல் பெயரை உள்ளிடவும்',
    enterLastName: 'கடைசி பெயரை உள்ளிடவும்',
    enterAge: 'வயதை உள்ளிடவும்',
    enterEmail: 'மின்னஞ்சல் முகவரியை உள்ளிடவும்',
    enterAddress: 'உங்கள் முகவரியை உள்ளிடவும்',
    enterCity: 'நகரத்தை உள்ளிடவும்',
    enterState: 'மாநிலத்தை உள்ளிடவும்',
    enterPincode: 'பின்கோட் உள்ளிடவும்',
    enterCountry: 'நாட்டை உள்ளிடவும்',
    male: 'ஆண்',
    female: 'பெண்',
    other: 'மற்றவை',
    father: 'தந்தை',
    mother: 'தாய்',
    brother: 'சகோதரர்',
    sister: 'சகோதரி',
    selectGender: 'பாலினத்தைத் தேர்ந்தெடுக்கவும்',
    selectRelation: 'உறவைத் தேர்ந்தெடுக்கவும்',
    son: 'மகன்',
    daughter: 'மகள்',
    husband: 'கணவர்',
    wife: 'மனைவி',
    grandfather: 'தாத்தா',
    grandmother: 'பாட்டி',
    uncle: 'மாமா',
    aunt: 'அத்தை',
    cousin: 'சகோதரத்தை/சகோதரி',
    otherRelation: 'மற்றவை',
    cancel: 'ரத்து செய்',
    addMember: 'உறுப்பினரைச் சேர்க்கவும்',
    updateMember: 'உறுப்பினரைப் புதுப்பிக்கவும்',
    requiredFields: '* தேவையான புலங்கள்',
    relationCannotChange: 'உறவை மாற்ற முடியாது',
    validationError: 'சரிபார்ப்பு பிழை',
    fixErrors: 'தயவு செய்து அனைத்து பிழைகளையும் சரிசெய்யவும்.',
    fieldRequired: 'இந்த புலம் தேவை',
    minCharacters: 'குறைந்தது 2 எழுத்துகள் இருக்க வேண்டும்',
    lettersOnly: 'எழுத்துகள் மற்றும் இடைவெளிகள் மட்டுமே அனுமதிக்கப்படுகின்றன',
    ageNumber: 'வயது ஒரு எண்ணாக இருக்க வேண்டும்',
    ageRange: 'வயது 0 மற்றும் 150 க்கு இடையில் இருக்க வேண்டும்',
    invalidEmail: 'தவறான மின்னஞ்சல் வடிவம்',
    invalidPincode: '6 இலக்கங்கள் இருக்க வேண்டும்',
    success: 'வெற்றி',
    error: 'பிழை',
    ageFormats: 'வடிவங்கள்: ஆண்டுகளுக்கு 25, மாதங்களுக்கு 6m, நாட்களுக்கு 45d',
    familyMemberAdded: 'குடும்ப உறுப்பினர் வெற்றிகரமாக சேர்க்கப்பட்டது',
    familyMemberUpdated: 'குடும்ப உறுப்பினர் வெற்றிகரமாக புதுப்பிக்கப்பட்டது',
    failedToAdd: 'குடும்ப உறுப்பினரைச் சேர்க்க முடியவில்லை',
    failedToUpdate: 'குடும்ப உறுப்பினரைப் புதுப்பிக்க முடியவில்லை',
    mainPatientIdError: 'முக்கிய நோயாளி ஐடி காணப்படவில்லை',
    memberIdRequired: 'திருத்துவதற்கு உறுப்பினர் ஐடி தேவை',
    authTokenError: 'அங்கீகார டோக்கன் காணப்படவில்லை',
    ageCalculated: 'வயது பிறந்த தேதியிலிருந்து கணக்கிடப்படுகிறது',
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

const safeDateParse = (dateString: string): Date | null => {
  try {
    if (!dateString) return null;

    if (typeof dateString === 'string') {
      if (dateString.includes('/')) {
        const [day, month, year] = dateString.split('/').map(Number);
        if (day && month && year) {
          return new Date(year, month - 1, day);
        }
      }

      const parsed = new Date(dateString);
      return isNaN(parsed.getTime()) ? null : parsed;
    }

    return null;
  } catch (error) {
    console.error('Date parsing error:', error);
    return null;
  }
};

const AddFamily: React.FC<AddFamilyProps> = ({ navigation, route }) => {
  const { familyMemberData, isEdit = false, memberId, relationDisabled = false } = route.params || {};
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dob, setDob] = useState<Date | null>(null);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    age: '',
    gender: '', 
    relation: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    country: 'India',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [navigationLoading, setNavigationLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
  const patientId = useSelector((s: RootState) => s.patientId);
  const selectedLanguage = useSelector((s: RootState) => s.selectedLanguage);

  const effectiveLanguage =
    (selectedLanguage && TRANSLATIONS[selectedLanguage as keyof typeof TRANSLATIONS])
      ? (selectedLanguage as keyof typeof TRANSLATIONS)
      : ('English' as keyof typeof TRANSLATIONS);

  const language = TRANSLATIONS[effectiveLanguage] || TRANSLATIONS.English;

  const calculateAgeFromDob = (dobDate: Date): string => {
    const today = new Date();
    const birthDate = new Date(dobDate);

    if (birthDate > today) {
      return '0';
    }

    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    let days = today.getDate() - birthDate.getDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
      days += prevMonth.getDate();
    }

    if (months < 0) {
      years--;
      months += 12;
    }

    // Return in appropriate format
    if (years > 0) {
      return years.toString(); // Just show years if older than 1 year
    } else if (months > 0) {
      return `${months}m`; // Show months if less than 1 year but more than 1 month
    } else {
      return `${days}d`; // Show days if less than 1 month
    }
  };

  // Initialize form - FIXED: Add cleanup
  useEffect(() => {
    let isMounted = true;

    const initializeForm = async () => {
      try {
        if (familyMemberData && isMounted) {
          const { firstName, lastName } = splitName(familyMemberData?.pName || '');
          const genderDisplay = typeof familyMemberData?.gender === 'number'
            ? reverseGenderMap[familyMemberData.gender] || 'Male'
            : familyMemberData?.gender || 'Male';

          let dobDate: Date | null = null;

          if (familyMemberData?.dob) {
            dobDate = safeDateParse(familyMemberData.dob);
          }

          if (isMounted) {
            if (dobDate) {
              setDob(dobDate);
              setSelectedDate(dobDate);
            }

            setForm(prev => ({
              ...prev,
              firstName: firstName || '',
              lastName: lastName || '',
              age: familyMemberData?.age?.toString() || '',
              gender: genderDisplay,
              relation: familyMemberData?.relation || 'Father',
              email: familyMemberData?.email || '',
              address: familyMemberData?.address || '',
              city: familyMemberData?.city || '',
              state: familyMemberData?.state || '',
              pincode: familyMemberData?.pincode || '',
              country: familyMemberData?.country || 'India'
            }));

            if (dobDate) {
              const calculatedAge = calculateAgeFromDob(dobDate);
              setForm(prev => ({ ...prev, age: calculatedAge }));
            }
          }
        }
      } catch (error) {
        console.log('Error initializing form', error);
      }
    };

    initializeForm();

    return () => {
      isMounted = false;
    };
  }, [familyMemberData]);
const normalizeAddress = (value: string) => {
  return value
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const handleChange = useCallback((field: string, value: string) => {
  let formattedValue = value;

  switch (field) {
    case 'address':
      formattedValue = normalizeAddress(value);
      break;

    case 'city':
    case 'state':
    case 'country':
      formattedValue = value.replace(/[^a-zA-Z\s]/g, '').trim();
      break;

    case 'pincode':
      formattedValue = value.replace(/\D/g, '').slice(0, 6);
      break;

    case 'email':
      formattedValue = value.toLowerCase().trim();
      break;
  }

  setForm(prev => ({ ...prev, [field]: formattedValue }));

  setErrors(prev => ({ ...prev, [field]: '' }));
}, []);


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

        if (!/^(\d+[md]?)$/.test(value)) return language.ageNumber;

        let numericValue: number;
        if (value.includes('m')) {
          numericValue = parseInt(value.replace('m', '')) / 12; // Convert months to years
        } else if (value.includes('d')) {
          numericValue = parseInt(value.replace('d', '')) / 365; // Convert days to years
        } else {
          numericValue = parseInt(value);
        }

        if (numericValue < 0 || numericValue > 150) return language.ageRange;
        return '';

      case 'relation':
        if (!value.trim()) return language.fieldRequired;
        return '';

      case 'email':
        if (!value.trim()) return language.fieldRequired;

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(value)) {
          return language.invalidEmail;
        }

        const domainPart = value.split('@')[1];
        const domainParts = domainPart.split('.');
        const tld = domainParts[domainParts.length - 1].toLowerCase();

        if (tld.length < 2) {
          return language.invalidEmail;
        }

        const invalidShortTlds = ['co', 'cm', 'or', 'ne', 'ac', 'ad'];
        if (invalidShortTlds.includes(tld)) {
          return language.invalidEmail;
        }

        if (domainPart.includes('gmail')) {
          if (!domainPart.endsWith('.com')) {
            return language.invalidEmail;
          }
        }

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

      default:
        return '';
    }
  }, [language]);

  const validateForm = useCallback((): boolean => {
    const newErrors: { [key: string]: string } = {};

    const requiredFields = ['firstName', 'lastName', 'age', 'relation', 'email', 'address', 'city', 'state'];
    requiredFields.forEach(field => {
      const error = validateField(field, form[field as keyof typeof form]);
      if (error) {
        newErrors[field] = error;
      }
    });

    if (!dob && !form.age) {
      newErrors.age = language.fieldRequired;
    }

    const optionalFields = ['pincode'];
    optionalFields.forEach(field => {
      if (form[field as keyof typeof form].trim()) {
        const error = validateField(field, form[field as keyof typeof form]);
        if (error) {
          newErrors[field] = error;
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [form, validateField, dob, isEdit, language]);

  const handleDateChange = (event: any, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (event.type === 'dismissed') {
      setShowDatePicker(false);
      return;
    }

    if (selected) {
      const localDate = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
      setDob(localDate);
      setSelectedDate(localDate);

      const calculatedAge = calculateAgeFromDob(localDate);

      setForm(prevForm => ({
        ...prevForm,
        age: calculatedAge
      }));

      setErrors(prevErrors => ({ ...prevErrors, age: '' }));

      if (Platform.OS === 'ios') {
        setShowDatePicker(false);
      }
    }
  };

  const showDatepicker = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const initialDate = dob || yesterday;

    setSelectedDate(initialDate);
    setShowDatePicker(true);
  };

  const formatDate = (date: Date | null): string => {
    if (!date || isNaN(date.getTime())) {
      return language.enterDateOfBirth;
    }

    try {
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();

      return `${day}/${month}/${year}`;
    } catch (error) {
      return language.enterDateOfBirth;
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Toast.show({
        type: 'error',
        text1: language.validationError,
        text2: language.fixErrors,
        position: 'top'
      });
      return;
    }

    setLoading(true);

    try {
      if (!mainPatientId) {
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: language.mainPatientIdError,
          position: 'top'
        });
        setLoading(false);
        return;
      }

      if (isEdit && !memberId) {
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: language.memberIdRequired,
          position: 'top'
        });
        setLoading(false);
        return;
      }
const safeAgeForApi = (age: string): string => {
  if (!age || age.trim() === '') return '';
  
  const trimmedAge = age.trim();
  
  // If age is in format like "4m", "15d", or regular number
  if (/^\d+[md]?$/i.test(trimmedAge)) {
    // Capitalize 'm' to 'M' and 'd' to 'D'
    if (trimmedAge.endsWith('m')) {
      return trimmedAge.slice(0, -1) + 'M';
    } else if (trimmedAge.endsWith('d')) {
      return trimmedAge.slice(0, -1) + 'D';
    }
    // If it's just a number, return as is
    return trimmedAge;
  }
  
  // If it's just a number, return it as string
  const n = parseInt(trimmedAge, 10);
  if (Number.isFinite(n) && n >= 0) {
    return n.toString();
  }
  
  return '';
};
      const formattedDob = dob
        ? `${dob.getFullYear()}-${String(dob.getMonth() + 1).padStart(2, '0')}-${String(dob.getDate()).padStart(2, '0')}`
        : '';

      const requestData = {
        pName: `${form.firstName} ${form.lastName}`.trim(),
        age: safeAgeForApi(form.age),
        dob: formattedDob, // Always include dob field, empty string if no date
        gender: genderMap[form.gender] || 1,
        email: form.email.trim(),
        address: normalizeAddress(form.address),
        city: form.city.trim(),
        state: form.state.trim(),
        pinCode: form.pincode,
        relation: form.relation,
        addedBy: Number(mainPatientId),
      };

      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: language.authTokenError,
          position: 'top'
        });
        setLoading(false);
        return;
      }

      let result;

      if (isEdit) {
        result = await AuthPut(`patient/updateProfile/${memberId}`, requestData, token);
      } else {
        result = await AuthPost(`patient/addFamilyMember`, requestData, token);
      }

      if (result?.message === 'Family member added successfully' || result?.message === 'Patient Details Updated Successfully') {
        Toast.show({
          type: 'success',
          text1: language.success,
          text2: isEdit ? language.familyMemberUpdated : language.familyMemberAdded,
          position: 'top',
          visibilityTime: 1500
        });
        setNavigationLoading(true);

        // Use replace instead of navigate to avoid stack buildup
        setTimeout(() => {
          navigation.replace('FamilyMembers', { refresh: true });
        }, 1600);
      } else {
        const errorMessage = result?.message || (isEdit ? language.failedToUpdate : language.failedToAdd);
        Toast.show({
          type: 'error',
          text1: language.error,
          text2: errorMessage,
          position: 'top'
        });
      }
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: language.error,
        text2: isEdit ? language.failedToUpdate : language.failedToAdd,
        position: 'top'
      });
    } finally {
      setLoading(false);
    }
  };

  const getFilteredRelations = (gender: string) => {
    const maleRelations = [
      'Father', 'Brother', 'Son', 'Husband', 'Grandfather', 'Uncle', 'Cousin', 'Other'
    ];

    const femaleRelations = [
      'Mother', 'Sister', 'Daughter', 'Wife', 'Grandmother', 'Aunt', 'Cousin', 'Other'
    ];

    const allRelations = [
      'Father', 'Mother', 'Brother', 'Sister', 'Son', 'Daughter',
      'Husband', 'Wife', 'Grandfather', 'Grandmother', 'Uncle',
      'Aunt', 'Cousin', 'Other'
    ];

    switch (gender) {
      case 'Male':
        return maleRelations;
      case 'Female':
        return femaleRelations;
      case 'Other':
      default:
        return allRelations;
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

  const localizedGenders = [language.male, language.female];
  const filteredRelations = getFilteredRelations(form.gender);
  const relationOptions = filteredRelations.map(relation => ({
    label: (language as any)[relation.toLowerCase()] || relation,
    value: relation
  }));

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
                    style={[styles.input, errors.firstName && styles.inputError]}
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
                    style={[styles.input, errors.lastName && styles.inputError]}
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
                  <Text style={styles.label}>{language.dateOfBirth} *</Text>
                  <TouchableOpacity
                    style={[styles.dateInput, errors.age && styles.inputError]}
                    onPress={showDatepicker}
                  >
                    <Text style={[styles.dateInputText, !dob && styles.placeholderText]}>
                      {formatDate(dob)}
                    </Text>
                    <CalendarIcon size={20} color="#6B7280" />
                  </TouchableOpacity>
                  {!!errors.age && <Text style={styles.errorText}>{errors.age}</Text>}
                </View>
                <View style={styles.flex}>
                  <Text style={styles.label}>{language.gender} *</Text>
                  <View style={[
                    styles.pickerWrapper,
                    errors.gender && styles.inputError,
                    isEdit && styles.disabledField
                  ]}>
                    <Picker
                      selectedValue={form.gender}
                      onValueChange={(v) => handleChange('gender', String(v))}
                      style={styles.picker}
                      dropdownIconColor="#2563EB"
                      enabled={!isEdit}
                    >
                      <Picker.Item
                        label={language.selectGender || "Select Gender"}
                        value=""
                        color="#9ca3af"
                      />
                      {localizedGenders.map((g) => (
                        <Picker.Item
                          label={g}
                          value={g}
                          key={g}
                        />
                      ))}
                    </Picker>
                  </View>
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
  <View style={[
    styles.pickerWrapper,
    errors.relation && styles.inputError,
    (!form.gender || relationDisabled) && styles.disabledField // Add this condition
  ]}>
    <Picker
      selectedValue={form.relation}
      onValueChange={(v) => handleChange('relation', String(v))}
      style={styles.picker}
      dropdownIconColor="#2563EB"
      enabled={!relationDisabled && !!form.gender} // Enable only when gender is selected and not relationDisabled
    >
      <Picker.Item
        label={form.gender ? language.selectRelation : "Select gender first"} // Dynamic placeholder
        value=""
        color="#9ca3af"
      />
      {relationOptions.map((option) => (
        <Picker.Item
          label={option.label}
          value={option.value}
          key={option.value}
        />
      ))}
    </Picker>
  </View>
  {!form.gender && ( 
    <Text style={styles.helperText}>Please select gender first to enable relation selection</Text>
  )}
  {relationDisabled && (
    <Text style={styles.disabledText}>{language.relationCannotChange}</Text>
  )}
  {!!errors.relation && <Text style={styles.errorText}>{errors.relation}</Text>}
</View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{language.email} *</Text>
                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  value={form.email}
                  onChangeText={(v) => handleChange('email', v)}
                  placeholder={language.enterEmail}
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {!!errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
              </View>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                maximumDate={new Date()}
                minimumDate={new Date(1900, 0, 1)}
                style={Platform.OS === 'ios' ? styles.iosDatePicker : {}}
              />
            )}

            <Text style={styles.sectionTitle}>{language.addressDetails}</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{language.address} *</Text>
              <TextInput
                style={[styles.input, errors.address && styles.inputError,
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
                  style={[styles.input, errors.city && styles.inputError]}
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
                  style={[styles.input, errors.state && styles.inputError]}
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
                  style={[styles.input, errors?.pincode && styles.inputError]}
                  value={form?.pincode}
                  onChangeText={(v) => handleChange('pincode', v.replace(/\D/g, '').slice(0, 6))}
                  placeholder={language?.enterPincode}
                  placeholderTextColor="#9ca3af"
                  keyboardType="number-pad"
                  maxLength={6}
                />
                {!!errors.pincode && <Text style={styles.errorText}>{errors.pincode}</Text>}
              </View>
              <View style={styles.flex}>
                <Text style={styles.label}>{language.country}</Text>
                <TextInput
                  style={styles.input}
                  value={form.country}
                  onChangeText={(v) => handleChange('country', v)}
                  placeholder={language.enterCountry}
                  placeholderTextColor="#9ca3af"
                />
              </View>
            </View>

            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => navigation.goBack()}
                disabled={loading || navigationLoading}
              >
                <Text style={styles.cancelButtonText}>{language.cancel}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
                disabled={loading || navigationLoading}
              >
                <LinearGradient
                  colors={['#3b82f6', '#2563eb', '#1d4ed8']}
                  style={styles.submitGradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  {loading || navigationLoading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.submitText}>
                      {isEdit ? language.updateMember : language.addMember}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {navigationLoading && (
              <View style={styles.navigationLoading}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.navigationLoadingText}>
                  {isEdit ? language.updateMember + '...' : language.addMember + '...'}
                </Text>
              </View>
            )}

            <Text style={styles.requiredText}>{language.requiredFields}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: Platform.OS === 'ios' ? 50 : 50,
  },
  dateInputText: {
    fontSize: 16,
    color: '#111827',
    flex: 1,
  },
  placeholderText: {
    color: '#9ca3af',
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
  helperText: {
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
  cancelButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    color: '#374151',
    fontWeight: '600',
    fontSize: 16,
  },
  submitButton: {
    flex: 2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  submitGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
  iosDatePicker: {
    backgroundColor: '#FFFFFF',
  },
  navigationLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  navigationLoadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  requiredText: {
    color: '#6B7280',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});

export default React.memo(AddFamily);