import { AppState } from 'react-native';
import { autoSync } from '../services/progressService';
import { isAuthenticated } from '../services/authService';

let appStateSubscription = null;
let syncInterval = null;

/**
 * Initialize auto-sync
 * Call this in your App.js after user is logged in
 */
export const initializeAutoSync = () => {
  // Sync when app comes to foreground
  appStateSubscription = AppState.addEventListener('change', async (nextAppState) => {
    if (nextAppState === 'active') {
      const authenticated = await isAuthenticated();
      if (authenticated) {
        console.log('🔄 App foregrounded, syncing...');
        await autoSync();
      }
    }
  });

  // Periodic sync every 5 minutes (optional)
  syncInterval = setInterval(async () => {
    const authenticated = await isAuthenticated();
    if (authenticated) {
      console.log('🔄 Periodic sync...');
      await autoSync();
    }
  }, 5 * 60 * 1000); // 5 minutes

  console.log('✅ Auto-sync initialized');
};

/**
 * Stop auto-sync
 * Call this when user logs out
 */
export const stopAutoSync = () => {
  if (appStateSubscription) {
    appStateSubscription.remove();
    appStateSubscription = null;
  }

  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }

  console.log('🛑 Auto-sync stopped');
};

/**
 * Manual sync trigger
 * Call this when you want to force a sync
 */
export const manualSync = async () => {
  try {
    const authenticated = await isAuthenticated();
    if (!authenticated) {
      return { success: false, message: 'Not authenticated' };
    }

    console.log('🔄 Manual sync triggered...');
    const result = await autoSync();
    return result;
  } catch (error) {
    console.error('Manual sync error:', error);
    return { success: false, message: error.message };
  }
};