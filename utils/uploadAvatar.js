// Optional avatar upload helper. If you want remote upload, create app/firebaseConfig.js exporting the firebase config object
// Example: export default { apiKey: '...', authDomain: '...', projectId: '...', storageBucket: '...' }
// This file will attempt a dynamic firebase import and upload; if firebase is not configured or package is missing,
// uploadAvatar will reject and callers should fallback to local URI.

import { Platform } from 'react-native';

export async function uploadAvatar(uri, onProgress) {
  // Try to load firebase config
  let firebaseConfig = null;
  try {
    // eslint-disable-next-line global-require, import/no-dynamic-require
    // require here so bundlers don't break when file missing
    // This will throw if app/firebaseConfig.js doesn't exist
    // eslint-disable-next-line import/no-unresolved
    // Note: users must install 'firebase' package to enable this feature
    // and add app/firebaseConfig.js with their config.
    // If missing, we'll throw and callers should fallback to local behavior.
    // dynamic require
    // @ts-ignore
    firebaseConfig = require('../app/firebaseConfig').default;
  } catch (e) {
    return Promise.reject(new Error('firebase-config-missing'));
  }

  if (!firebaseConfig) return Promise.reject(new Error('firebase-config-missing'));

  // Try to import firebase modules
  let firebaseAppModule;
  try {
    firebaseAppModule = await import('firebase/app');
  } catch (e) {
    return Promise.reject(new Error('firebase-not-installed'));
  }

  let storageModule;
  try {
    storageModule = await import('firebase/storage');
  } catch (e) {
    return Promise.reject(new Error('firebase-storage-not-installed'));
  }

  const { initializeApp, getApps } = firebaseAppModule;
  const { getStorage, ref, uploadBytesResumable, getDownloadURL } = storageModule;

  // initialize if needed
  let app = null;
  try {
    if (getApps && getApps().length === 0) {
      app = initializeApp(firebaseConfig);
    } else if (getApps) {
      app = getApps()[0];
    }
  } catch (e) {
    // ignore
    app = null;
  }

  if (!app) return Promise.reject(new Error('firebase-init-failed'));

  const storage = getStorage(app);

  // Convert file:// URI to blob if needed (react-native)
  const fetchBlob = async (u) => {
    if (Platform.OS === 'web') {
      // on web the uri is likely a data URL or object URL
      const resp = await fetch(u);
      return await resp.blob();
    }
    // react-native: fetch local file as blob
    const resp = await fetch(u);
    const blob = await resp.blob();
    return blob;
  };

  const fileName = `avatars/${Date.now()}_${Math.floor(Math.random() * 10000)}.jpg`;
  const storageRef = ref(storage, fileName);

  try {
    const blob = await fetchBlob(uri);
    const uploadTask = uploadBytesResumable(storageRef, blob);

    return await new Promise((resolve, reject) => {
      uploadTask.on('state_changed', (snapshot) => {
        if (onProgress && snapshot.totalBytes) {
          onProgress(Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100));
        }
      }, (error) => reject(error), async () => {
        try {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        } catch (e) {
          reject(e);
        }
      });
    });
  } catch (e) {
    return Promise.reject(e);
  }
}