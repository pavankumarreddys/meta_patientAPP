// Login.tsx
import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Alert,
  Dimensions,
  Image,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch } from 'react-redux';
import { CommonActions } from '@react-navigation/native';
import axios from 'axios';

// Add this import at the top with your other imports
import { BASE_URL } from './Auth/Auth';

type HttpMethod = 'get' | 'post' | 'put' | 'delete';

const handleError = (err: any) => {
  if (err?.response?.data?.message) {
    return { message: err.response.data.message, status: 'error' as const };
  } else if (err?.response?.data?.error) {
    return { message: err.response.data.error, status: 'error' as const };
  }
  return { message: 'Something went wrong', status: 'error' as const };
};

interface ApiRequestParams {
  url: string;
  method?: HttpMethod;
  data?: any;
  token?: string | null | undefined;
  contentType?: string;
}

async function apiRequest({
  url,
  method = 'get',
  data = null,
  token = null,
  contentType = 'application/json',
}: ApiRequestParams) {
  try {
    const fullUrl = `${BASE_URL}/${url}`;
    const config: any = {
      method,
      url: fullUrl,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(contentType ? { 'Content-Type': contentType } : {}),
      },
    };
    if (data !== null && typeof data === 'object') config.data = data;

    const response = await axios(config);
    return { data: response.data, status: 'success' as const };
  } catch (err) {
    return handleError(err);
  }
}

const post = (url: string, body?: any, token?: string | null) =>
  apiRequest({ url, method: 'post', data: body, token });

// Validation utils
import {
  validatePhoneNumber,
  validateName,
  validateOTP,
  validateGender,
  formatPhoneDisplay,
  cleanPhoneNumber,
} from '../Validations/validationUtils';
import Toast from 'react-native-toast-message';

type RootStackParamList = {
  Login: undefined;
  ProfileSetup: undefined;
  Dashboard: undefined;
};

type LoginNavProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const Login = ({ navigation }: { navigation: LoginNavProp }) => {
  const dispatch = useDispatch();

  // Main states
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isCheckingUser, setIsCheckingUser] = useState(false);
  const [userExists, setUserExists] = useState<boolean | null>(null);

  // Signup states
  const [name, setName] = useState('');
  const [gender, setGender] = useState('');

  // OTP screen state
  const [showOTP, setShowOTP] = useState(false);
  const [sentPhone, setSentPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [patientId, setPatientId] = useState('');

  // Validation states
  const [errors, setErrors] = useState({
    name: '',
    gender: '',
    phoneNumber: '',
    otp: '',
  });

  const clearErrors = () => {
    setErrors({ name: '', gender: '', phoneNumber: '', otp: '' });
  };

  // Check if user exists and automatically send OTP for existing users
  const checkUserExistsAndSendOTP = async (phone: string) => {
    try {
      setIsCheckingUser(true);
      const cleanedPhone = cleanPhoneNumber(phone);

      const response = await post('patient/requestOtp', {
        phoneNumber: cleanedPhone,
      });
     

      if (response.status === 'success') {
        // User exists - store patient ID and show OTP screen
        setPatientId(response.data.data?.patient_id ?? response.data?.patient_id);
        setUserExists(true);
        setShowOTP(true);
        setSentPhone(phone);
        return true;
      } else {
     
        setUserExists(false);
        return false;
      }
    } catch (error: any) {

      // If user doesn't exist
      if (error?.response?.data?.message?.includes('not found') ||
        error?.response?.data?.message?.includes('not exist') ||
        error?.response?.status === 404) {
        setUserExists(false);
        return false;
      }

      // For other errors, show message and return null
      Alert.alert('Error', 'Failed to check user. Please try again.');
      return null;
    } finally {
      setIsCheckingUser(false);
    }
  };

  const handlePhoneSubmit = async () => {
    clearErrors();

    const phoneValidation = validatePhoneNumber(phoneNumber);
    if (!phoneValidation.isValid) {
      setErrors((prev) => ({ ...prev, phoneNumber: phoneValidation.message }));
      return;
    }

    if (isCheckingUser) return;

    await checkUserExistsAndSendOTP(phoneNumber);
  };

  // Handle OTP sending for new users
  const handleSendOTPForNewUser = async () => {
    if (isCheckingUser) return;

    setIsCheckingUser(true);

    try {
      const cleanedPhone = cleanPhoneNumber(phoneNumber);

      // Validate new user data
      const nameValidation = validateName(name);
      if (!nameValidation.isValid) {
        setErrors((prev) => ({ ...prev, name: nameValidation.message }));
        return;
      }

      const genderValidation = validateGender(gender);
      if (!genderValidation.isValid) {
        setErrors((prev) => ({ ...prev, gender: genderValidation.message }));
        return;
      }

      // Create new user
      const signupResponse = await post('patient/signUp', {
        pName: name.trim(),
        gender: parseInt(gender, 10),
        phoneNumber: cleanedPhone,
      });

      if (signupResponse.status === 'success') {
        // Send OTP for new user
        const otpResponse = await post('patient/requestOtp', {
          phoneNumber: cleanedPhone,
        });

        if (otpResponse.status === 'success') {
          setShowOTP(true);
          setSentPhone(phoneNumber);
          setPatientId(otpResponse.data?.data?.patient_id ?? otpResponse.data?.patient_id);
        } else {
          Alert.alert('Error', 'Signup successful but failed to send OTP');
        }
      } else {
        Alert.alert('Error', signupResponse.message || 'Failed to sign up');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to sign up. Please try again.');
    } finally {
      setIsCheckingUser(false);
    }
  };

  // REMOVE the auto-login check useEffect from here
  // This is already handled by SplashScreen

  // Timer effect for OTP resend
  useEffect(() => {
    if (!showOTP) return;
    setCanResend(false);
    setResendTimer(60);
    const timer = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [showOTP]);

  const handleResend = async () => {
    if (!canResend) return;
    setCanResend(false);
    setResendTimer(60);

    const timer = setInterval(() => {
      setResendTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setCanResend(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    try {
      const response = await post('patient/requestOtp', {
        phoneNumber: cleanPhoneNumber(sentPhone),
      });
     
      if (response.status === 'success') {
        setPatientId(response.data?.data?.patient_id ?? response.data?.patient_id);
      } else {
        Alert.alert('Error', response.message || 'Failed to resend OTP');
      }
    } catch {
      Alert.alert('Error', 'Failed to resend OTP. Please try again.');
    }
  };

// OTP Verification
const handleVerifyPress = async () => {
  clearErrors();

  const otpValidation = validateOTP(otp);
  if (!otpValidation.isValid) {
    setErrors((prev) => ({ ...prev, otp: otpValidation.message }));
    return;
  }

  if (isVerifying) return;
  setIsVerifying(true);

  try {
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
    ]);

    // Reset Redux state
    dispatch({ type: 'CLEAR_USER' });
    dispatch({ type: 'patientId', payload: null });
    dispatch({ type: 'mainPatientId', payload: null });
    dispatch({ type: 'dashboardCurrentUser', payload: null });
    dispatch({ type: 'currentUserType', payload: null });
    dispatch({ type: 'currentFamilyMember', payload: null });
    dispatch({ type: 'selectedLanguage', payload: null });

    const response = await post('patient/verifyOtp', {
      patientID: patientId,
      phoneNumber: cleanPhoneNumber(sentPhone),
      otp: otp,
    });
    

    if (response.status === 'success') {
      const patient =
        response.data?.data?.patient ?? response.data?.patient ?? null;

      const extractedPatientId =
        patient?.id ??
        response.data?.data?.patient?.id ??
        response.data?.patient?.id;

      const accessToken =
        patient?.token ??
        response.data?.data?.patient?.token ??
        response.data?.patient?.token;

      if (!accessToken) {
        throw new Error('No access token received');
      }
      if (!extractedPatientId) {
        throw new Error('No patient ID received');
      }

      // Store authentication data
      await AsyncStorage.setItem('authToken', String(accessToken));
      await AsyncStorage.setItem('patientId', String(extractedPatientId));
      await AsyncStorage.setItem('mainPatientId', String(extractedPatientId));

      // Store profile completion status
      const isProfileComplete = patient?.email && patient?.address && patient?.dob;
      await AsyncStorage.setItem('profileCompleted', isProfileComplete ? 'true' : 'false');

      // Dispatch to Redux store
      dispatch({ type: 'patientId', payload: String(extractedPatientId) });
      dispatch({ type: 'mainPatientId', payload: String(extractedPatientId) });
      dispatch({ type: 'profileCompleted', payload: isProfileComplete });
      dispatch({ type: 'isNewUser', payload: userExists === false });

      // Set current user with fresh data
      dispatch({
        type: 'SET_CURRENT_USER',
        payload: patient || response.data?.patient,
      });
      dispatch({
        type: 'SET_AUTH_TOKEN',
        payload: accessToken,
      });

      // Reset dashboard user state
      dispatch({ type: 'dashboardCurrentUser', payload: null });
      dispatch({ type: 'currentUserType', payload: null });
      dispatch({ type: 'currentFamilyMember', payload: null });

      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'OTP Verified Successfully!',
        position: 'top',
        visibilityTime: 2000,
      });

      // Reset all states
      setShowOTP(false);
      setPhoneNumber('');
      setOtp('');
      setName('');
      setGender('');
      setUserExists(null);
      setPatientId('');
      clearErrors();

      // Determine navigation based on user type and profile completion
      const needsProfileSetup = !patient?.email || !patient?.address || !patient?.dob;

      setTimeout(() => {
        if (userExists === false) {
          // NEW USER FLOW: LanguageSelection → ProfileSetup
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'LanguageSelection' }],
            })
          );
        } else {
          // EXISTING USER FLOW: Direct to ProfileSetup or Dashboard
          if (needsProfileSetup) {
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'ProfileSetup' }],
              })
            );
          } else {
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'Dashboard',
                  params: { freshLogin: true }
                }],
              })
            );
          }
        }
      }, 500);
    } else {
      Alert.alert(
        'Verification Failed',
        (response as any).message || 'Invalid OTP. Please try again.'
      );
    }
  } catch (error: any) {
    
    Alert.alert(
      'Verification Error',
      error?.message ||
      'Failed to verify OTP. Please check your connection and try again.'
    );
    
  } finally {
    setIsVerifying(false);
  }
};

  // Format phone number as user types - only allow 10 digits starting from 6-9
  const handlePhoneNumberChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 10);

    // Prevent numbers starting with 0-5
    if (cleaned.length > 0 && ['0', '1', '2', '3', '4', '5'].includes(cleaned[0])) {
      setErrors((prev) => ({
        ...prev,
        phoneNumber: 'Phone number must start with 6, 7, 8, or 9'
      }));
      return;
    }

    setPhoneNumber(cleaned);
    setUserExists(null);

    if (errors.phoneNumber) {
      setErrors((prev) => ({ ...prev, phoneNumber: '' }));
    }
  };

  const handleNameChange = (text: string) => {
    setName(text);
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };

  const handleBackToPhone = () => {
    setShowOTP(false);
    setUserExists(null);
    setOtp('');
  };

  // OTP Screen
  if (showOTP) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={handleBackToPhone}
            style={styles.backButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verify OTP</Text>
          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.contentContainer}>
              <View style={[styles.iconCircle, styles.iconCircleGreen]}>
                <Text style={styles.iconEmoji}>💬</Text>
              </View>

              <Text style={styles.title}>Verify Your Number</Text>

              <View style={styles.messageBlock}>
                <Text style={styles.messageText}>We've sent a 6-digit code to</Text>
                <Text style={[styles.messageText, styles.boldMessage]}>
                  {formatPhoneDisplay(sentPhone)}
                </Text>
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.otpInstruction}>
                  Enter the code sent to your phone
                </Text>
                <TextInput
                  keyboardType="number-pad"
                  value={otp}
                  onChangeText={(t) => {
                    const cleaned = t.replace(/\D/g, '').slice(0, 6);
                    setOtp(cleaned);
                    if (errors.otp) {
                      setErrors((prev) => ({ ...prev, otp: '' }));
                    }
                  }}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor="#9ca3af"
                  style={[styles.otpInput, errors.otp && styles.inputError]}
                  maxLength={6}
                  autoFocus={true}
                />
                {errors.otp ? (
                  <Text style={styles.errorText}>{errors.otp}</Text>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  styles.verifyButton,
                  otp.length === 6 ? null : styles.verifyButtonDisabled,
                  isVerifying && { opacity: 0.8 },
                ]}
                onPress={handleVerifyPress}
                activeOpacity={0.9}
                disabled={otp.length !== 6 || isVerifying}
              >
                {isVerifying ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.verifyText}>Verify OTP</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={canResend ? handleResend : undefined}
                disabled={!canResend}
                style={styles.resendContainer}
              >
                <Text
                  style={
                    canResend ? styles.resendTextActive : styles.resendTextDisabled
                  }
                >
                  {canResend ? 'Resend OTP' : `Resend OTP in ${resendTimer}s`}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // Main phone input screen
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentContainer}>
            {/* Logo */}
            <View style={styles.logoContainer}>
              <Image
                source={require('../Assets/Logo.png')} // Update path as per your project structure
                style={styles.logo}
                resizeMode="contain"
              />
            </View>

            <Text style={styles.titleMain}>
              {userExists === null ? 'Welcome!' : userExists ? 'Welcome Back!' : 'Create Account'}
            </Text>
            <Text style={styles.subtitleMain}>
              {userExists === null
                ? 'Enter your mobile number to get started'
                : userExists
                  ? 'We found your account! Send OTP to login'
                  : 'Please complete your details to sign up'}
            </Text>

            {/* Phone Input Section */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabelMain}>Mobile Number</Text>
              <TextInput
                keyboardType="number-pad"
                value={phoneNumber}
                onChangeText={handlePhoneNumberChange}
                placeholder="9876543210"
                placeholderTextColor="#9ca3af"
                style={[styles.textInputMain, errors.phoneNumber && styles.inputError]}
                maxLength={10}
                editable={userExists === null}
              />
              {errors.phoneNumber ? (
                <Text style={styles.errorText}>{errors.phoneNumber}</Text>
              ) : (
                <Text style={styles.helperText}>
                  Enter 10-digit mobile number (must start with 6, 7, 8, or 9)
                </Text>
              )}
            </View>

            {/* Continue Button - Only show when user existence is not determined */}
            {userExists === null && (
              <TouchableOpacity
                style={[
                  styles.continueButtonMain,
                  (isCheckingUser || !phoneNumber) && styles.continueButtonDisabled,
                ]}
                onPress={handlePhoneSubmit}
                activeOpacity={0.9}
                disabled={isCheckingUser || !phoneNumber}
              >
                {isCheckingUser ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.continueButtonTextMain}>
                    Continue
                  </Text>
                )}
              </TouchableOpacity>
            )}

            {/* Signup Form - Show when user doesn't exist */}
            {userExists === false && (
              <>
                <View style={styles.inputSection}>
                  <Text style={styles.inputLabelMain}>Full Name</Text>
                  <TextInput
                    value={name}
                    onChangeText={handleNameChange}
                    placeholder="Enter your full name"
                    placeholderTextColor="#9ca3af"
                    style={[styles.textInputMain, errors.name && styles.inputError]}
                    maxLength={50}
                    autoCapitalize="words"
                  />
                  {errors.name ? (
                    <Text style={styles.errorText}>{errors.name}</Text>
                  ) : null}
                </View>

                <View style={styles.inputSection}>
                  <Text style={styles.inputLabelMain}>Gender</Text>
                  <View style={styles.genderContainer}>
                    <TouchableOpacity
                      style={[
                        styles.genderButton,
                        gender === '1' && styles.genderButtonActive,
                      ]}
                      onPress={() => {
                        setGender('1');
                        if (errors.gender) {
                          setErrors((prev) => ({ ...prev, gender: '' }));
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.genderText,
                          gender === '1' && styles.genderTextActive,
                        ]}
                      >
                        Male
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.genderButton,
                        gender === '2' && styles.genderButtonActive,
                      ]}
                      onPress={() => {
                        setGender('2');
                        if (errors.gender) {
                          setErrors((prev) => ({ ...prev, gender: '' }));
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.genderText,
                          gender === '2' && styles.genderTextActive,
                        ]}
                      >
                        Female
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.genderButton,
                        gender === '3' && styles.genderButtonActive,
                      ]}
                      onPress={() => {
                        setGender('3');
                        if (errors.gender) {
                          setErrors((prev) => ({ ...prev, gender: '' }));
                        }
                      }}
                    >
                      <Text
                        style={[
                          styles.genderText,
                          gender === '3' && styles.genderTextActive,
                        ]}
                      >
                        Other
                      </Text>
                    </TouchableOpacity>
                  </View>
                  {errors.gender ? (
                    <Text style={styles.errorText}>{errors.gender}</Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  style={[
                    styles.continueButtonMain,
                    (isCheckingUser || !name.trim() || !gender) && styles.continueButtonDisabled,
                  ]}
                  onPress={handleSendOTPForNewUser}
                  activeOpacity={0.9}
                  disabled={isCheckingUser || !name.trim() || !gender}
                >
                  {isCheckingUser ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.continueButtonTextMain}>
                      Create Account & Send OTP
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Change Phone Number - Show when user existence is determined */}
            {(userExists === true || userExists === false) && (
              // OTP Screen - Add this after the resend OTP section
              <TouchableOpacity
                onPress={() => {
                  setShowOTP(false);
                  setUserExists(null);
                  setPhoneNumber(''); // Clear the phone number
                  setName('');
                  setGender('');
                  setOtp('');
                  clearErrors();
                }}
                style={styles.changeNumberContainer}
              >
                <Text style={styles.changeNumberText}>
                  Change phone number
                </Text>
              </TouchableOpacity>
            )}

            <Text style={styles.termsTextMain}>
              By continuing, you agree to our{' '}
              <Text style={styles.linkTextMain}>Terms of Service</Text> and{' '}
              <Text style={styles.linkTextMain}>Privacy Policy</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  backButton: {
    padding: 4,
  },
  backArrow: {
    fontSize: 20,
    color: '#374151',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 32,
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
    alignItems: 'center',
    minHeight: '100%',
  },
  logoContainer: {
    width: 200,
    height: 200,
    borderRadius: 50,
    // backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -22,
    overflow: 'hidden',
  },
  logo: {
    width: 230,
    height: 230,
  },
  titleMain: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitleMain: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  inputSection: {
    width: '100%',
    marginBottom: 24,
  },
  inputLabelMain: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  textInputMain: {
    height: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    fontSize: 16,
    color: '#111827',
    fontWeight: '500',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4,
    fontWeight: '500',
  },
  helperText: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 6,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  genderContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  genderButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  genderButtonActive: {
    backgroundColor: '#20D9B6',
    borderColor: '#20D9B6',
  },
  genderText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748B',
  },
  genderTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  continueButtonMain: {
    width: '100%',
    backgroundColor: '#20D9B6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
        shadowColor: '#20D9B6',
      },
    }),
  },
  continueButtonDisabled: {
    backgroundColor: '#9CA3AF',
    ...Platform.select({
      ios: {
        shadowColor: '#9CA3AF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  changeNumberContainer: {
    marginTop: 8,
    marginBottom: 24,
    padding: 8,
  },
  changeNumberText: {
    color: '#14B8A6',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },
  continueButtonTextMain: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  changePhoneContainer: {
    marginBottom: 24,
  },
  changePhoneText: {
    color: '#14B8A6',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  termsTextMain: {
    color: '#64748B',
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 30,
  },
  linkTextMain: {
    color: '#14B8A6',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
      },
      android: {
        elevation: 2,
        shadowColor: '#000',
      },
    }),
  },
  iconCircleGreen: {
    backgroundColor: '#D1FAE5',
  },
  iconEmoji: {
    fontSize: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  messageBlock: {
    marginTop: 4,
    marginBottom: 32,
    alignItems: 'center',
  },
  messageText: {
    color: '#6B7280',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  boldMessage: {
    color: '#1F2937',
    fontWeight: '600',
    marginTop: 4,
    fontSize: 16,
  },
  inputCard: {
    width: '100%',
    marginBottom: 20,
  },
  otpInstruction: {
    textAlign: 'center',
    color: '#6B7280',
    marginBottom: 16,
    fontSize: 13,
  },
  otpInput: {
    height: 52,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    fontSize: 18,
    letterSpacing: 4,
    textAlign: 'center',
    color: '#111827',
    fontWeight: '600',
  },
  verifyButton: {
    width: '100%',
    backgroundColor: '#20D9B6',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#20D9B6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
        shadowColor: '#20D9B6',
      },
    }),
  },
  verifyButtonDisabled: {
    backgroundColor: '#D1D5DB',
    ...Platform.select({
      ios: {
        shadowColor: '#9CA3AF',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  verifyText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  resendContainer: {
    marginBottom: 24,
  },
  resendTextActive: {
    color: '#14B8A6',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  resendTextDisabled: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
  },
});

export default Login;