import React, { useEffect, useRef } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  Animated,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../Routing/NavigationTypes';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from './Store';

type SplashNavProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

const PROGRESS_BAR_WIDTH = 150;
const SPLASH_DURATION = 2700;

const SplashScreen: React.FC = () => {
  const navigation = useNavigation<SplashNavProp>();
  const progress = useRef(new Animated.Value(0)).current;
  const mainPatientId = useSelector((s: RootState) => s.mainPatientId);
  const dispatch = useDispatch();
  const profileCompleted = useSelector((s: RootState) => s.profileCompleted);
const patientId = useSelector((s: RootState) => s.patientId);
  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: SPLASH_DURATION - 200,
      useNativeDriver: false,
    }).start();

    const checkAuthAndNavigate = async () => {
      try {
        // Check if user is authenticated by checking authToken in AsyncStorage
        const token = await AsyncStorage.getItem('authToken');
        const patientId = await AsyncStorage.getItem('patientId');
        const profileCompleted = await AsyncStorage.getItem('profileCompleted');
        const mainPatientId = await AsyncStorage.getItem('mainPatientId');
        const selectedLanguage = await AsyncStorage.getItem('selectedLanguage');

        // Wait for splash duration before navigating
        setTimeout(() => {
          if (token && patientId) {
            // ✅ Sync Redux state with AsyncStorage
            if (mainPatientId) {
              dispatch({ type: 'mainPatientId', payload: mainPatientId });
            }
            dispatch({ type: 'patientId', payload: patientId });
            dispatch({ type: 'SET_AUTH_TOKEN', payload: token });
            
            if (selectedLanguage) {
              dispatch({ type: 'SelectedLanguage', payload: selectedLanguage });
            }

            if (profileCompleted === 'true') {
              // User is authenticated and profile is completed - go to Dashboard
             
              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Dashboard' }],
                })
              );
            } else {
              // User is authenticated but profile is not completed - go to ProfileSetup

              navigation.dispatch(
                CommonActions.reset({
                  index: 0,
                  routes: [{ name: 'Login' }],
                })
              );
            }
          } else {
            // User is not authenticated - go to Login
            dispatch({ type: 'CLEAR_USER' });
            navigation.dispatch(
              CommonActions.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              })
            );
          }
        }, SPLASH_DURATION);
      } catch (error) {
        setTimeout(() => {
          dispatch({ type: 'CLEAR_USER' });
          navigation.dispatch(
            CommonActions.reset({
              index: 0,
              routes: [{ name: 'Login' }],
            })
          );
        }, SPLASH_DURATION);
      }
    };

    checkAuthAndNavigate();
  }, [navigation, progress, dispatch]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PROGRESS_BAR_WIDTH],
  });

  const handleLanguagePress = () => {
    // Clear any existing navigation and go directly to LanguageSelection
    navigation.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: 'LanguageSelection' }],
      })
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../Assets/Logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.appName}>Meta Health</Text>
        <Text style={styles.tagline}>Your Health, Our Care</Text>

        <View style={styles.progressBar}>
          <Animated.View 
            style={[styles.progressFill, { width: progressWidth }]} 
          />
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Auto-detecting language...</Text>
        <TouchableOpacity 
          onPress={handleLanguagePress}
        >
          <Text style={styles.changeLanguageText}>Tap to change language</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#20D9B6',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 28,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  logo: {
    width: 160,
    height: 160,
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 48,
    textAlign: 'center',
    fontWeight: '400',
    opacity: 0.95,
  },
  progressBar: {
    width: PROGRESS_BAR_WIDTH,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  footerText: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 8,
    fontWeight: '400',
  },
  changeLanguageText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '400',
    opacity: 0.9,
  },
});

export default SplashScreen;