import AsyncStorage from '@react-native-async-storage/async-storage';
import { Dispatch } from 'redux';

export const loginUser = (token: string) => async (dispatch: Dispatch) => {
  try {
    // Save token in AsyncStorage
    await AsyncStorage.setItem('authToken', token);

    // Update Redux store
    dispatch({ type: 'LOGIN_SUCCESS', payload: token });
  } catch (error) {
    console.error('Error saving token:', error);
  }
};

export const loadUser = () => async (dispatch: Dispatch) => {
  try {
    // Load token from AsyncStorage
    const token = await AsyncStorage.getItem('authToken');

    if (token) {
      dispatch({ type: 'LOGIN_SUCCESS', payload: token });
    }
  } catch (error) {
    console.error('Error loading token:', error);
  }
};
