// services/authService.js
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';

// 🔐 Save token + user in storage
async function saveAuthData(token, user) {
  await AsyncStorage.setItem('userToken', token);
  await AsyncStorage.setItem('userInfo', JSON.stringify(user));
}

/**
 * Helper to safely extract message from error object
 */
function getErrorMessage(error, fallback = 'Something went wrong') {
  return (
    error?.data?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

/**
 * Register new user
 * body: { name, email, password }
 */
export const register = async (name, email, password) => {
  try {
    const response = await api.post(
      '/api/auth/register',
      { name, email, password },
      { skipAuth: true }
    );

    // In case api returns either data or full response
    const data = response?.data || response;

    if (data?.success && data?.token && data?.user) {
      await saveAuthData(data.token, data.user);
      return { success: true, user: data.user, token: data.token };
    }

    return {
      success: false,
      message: data?.message || 'Registration failed',
    };
  } catch (error) {
    console.log('Register error (handled):', JSON.stringify(error));
    return {
      success: false,
      message: getErrorMessage(error, 'Registration failed'),
    };
  }
};

/**
 * Login user
 * body: { email, password }
 */
export const login = async (email, password) => {
  try {
    const response = await api.post(
      '/api/auth/login',
      { email, password },
      { skipAuth: true }
    );

    // In case api returns either data or full response
    const data = response?.data || response;

    if (data?.success && data?.token && data?.user) {
      await saveAuthData(data.token, data.user);
      return { success: true, user: data.user, token: data.token };
    }

    return {
      success: false,
      message: data?.message || 'Login failed',
    };
  } catch (error) {
    // ❗ This was causing the red error overlay when it was console.error
    console.log('Login error (handled):', JSON.stringify(error));

    return {
      success: false,
      message: getErrorMessage(error, 'Login failed'),
    };
  }
};

export const logout = async () => {
  try {
    await AsyncStorage.multiRemove(['userToken', 'userInfo']);
    return { success: true };
  } catch (error) {
    console.log('Logout error:', JSON.stringify(error));
    return { success: false, message: 'Logout failed' };
  }
};

export const verifyToken = async () => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    if (!token) {
      return { success: false, message: 'No token found' };
    }

    const response = await api.get('/api/auth/verify');
    const data = response?.data || response;

    if (data?.success && data?.user) {
      await AsyncStorage.setItem('userInfo', JSON.stringify(data.user));
      return { success: true, user: data.user };
    }

    return {
      success: false,
      message: data?.message || 'Token invalid',
    };
  } catch (error) {
    console.log('Token verification error:', JSON.stringify(error));

    await AsyncStorage.multiRemove(['userToken', 'userInfo']);
    return {
      success: false,
      message: getErrorMessage(error, 'Token verification failed'),
    };
  }
};

export const getStoredUser = async () => {
  try {
    const userInfo = await AsyncStorage.getItem('userInfo');
    return userInfo ? JSON.parse(userInfo) : null;
  } catch (error) {
    console.log('Get stored user error:', JSON.stringify(error));
    return null;
  }
};
