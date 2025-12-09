// import AsyncStorage from '@react-native-async-storage/async-storage';
// import api from './api';
// import { isAuthenticated } from './authService';

// /**
//  * Get user profile from server
//  */
// export const getUserProfile = async () => {
//   try {
//     const authenticated = await isAuthenticated();
//     if (!authenticated) {
//       return { success: false, message: 'Not authenticated' };
//     }

//     const response = await api.get('/api/user/profile');

//     if (response.success) {
//       // Update stored user info
//       await AsyncStorage.setItem('userInfo', JSON.stringify(response.user));
//       return { success: true, user: response.user };
//     }

//     return { success: false, message: response.message };
//   } catch (error) {
//     console.error('Get user profile error:', error);
//     return { success: false, message: error.message };
//   }
// };

// /**
//  * Update user profile (name and/or avatar)
//  */
// export const updateProfile = async (name, avatar) => {
//   try {
//     const authenticated = await isAuthenticated();
//     if (!authenticated) {
//       return { success: false, message: 'Not authenticated' };
//     }

//     const body = {};
//     if (name !== undefined) body.name = name;
//     if (avatar !== undefined) body.avatar = avatar;

//     const response = await api.put('/api/user/profile', body);

//     if (response.success) {
//       // Update stored user info
//       await AsyncStorage.setItem('userInfo', JSON.stringify(response.user));
//       return { success: true, user: response.user };
//     }

//     return { success: false, message: response.message };
//   } catch (error) {
//     console.error('Update profile error:', error);
//     return { success: false, message: error.message };
//   }
// };

// /**
//  * Update user avatar only
//  */
// export const updateAvatar = async (avatarUrl) => {
//   try {
//     const authenticated = await isAuthenticated();
//     if (!authenticated) {
//       return { success: false, message: 'Not authenticated' };
//     }

//     const response = await api.put('/api/user/avatar', { avatar: avatarUrl });

//     if (response.success) {
//       // Update stored user info
//       const userInfo = await AsyncStorage.getItem('userInfo');
//       if (userInfo) {
//         const user = JSON.parse(userInfo);
//         user.avatar = response.avatar;
//         await AsyncStorage.setItem('userInfo', JSON.stringify(user));
//       }
//       return { success: true, avatar: response.avatar };
//     }

//     return { success: false, message: response.message };
//   } catch (error) {
//     console.error('Update avatar error:', error);
//     return { success: false, message: error.message };
//   }
// };

// /**
//  * Delete user account
//  */
// export const deleteAccount = async (password) => {
//   try {
//     const authenticated = await isAuthenticated();
//     if (!authenticated) {
//       return { success: false, message: 'Not authenticated' };
//     }

//     const response = await api.delete('/api/user/account', {
//       body: JSON.stringify({ password }),
//     });

//     if (response.success) {
//       // Clear all local data
//       await AsyncStorage.clear();
//       return { success: true, message: response.message };
//     }

//     return { success: false, message: response.message };
//   } catch (error) {
//     console.error('Delete account error:', error);
//     return { success: false, message: error.message };
//   }
// };