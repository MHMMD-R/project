
// Firebase bootstrap for Expo (RN + Web)
import { getApp, getApps, initializeApp, type FirebaseOptions, type FirebaseApp } from 'firebase/app';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { initializeAuth } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Use internal RN entrypoint to access persistence until firebase exports typings here
// eslint-disable-next-line @typescript-eslint/no-var-requires
// Access RN persistence helper from the runtime bundle (TS may not expose it)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getReactNativePersistence } = require('firebase/auth') as any;

// Prefer EXPO_PUBLIC_* env vars, fall back to in-file defaults (safe for dev)
const configFromEnv: Partial<FirebaseOptions> = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Fallback to your existing config if env is missing (development only)
const fallback: FirebaseOptions = {
  apiKey: 'AIzaSyDNDk-1PWr548Q0W9BNEkKrTK2SnPvlsQE',
  authDomain: 'jackly-128a8.firebaseapp.com',
  projectId: 'jackly-128a8',
  storageBucket: 'jackly-128a8.firebasestorage.app',
  messagingSenderId: '1037317786372',
  appId: '1:1037317786372:web:6b8862cd6609876161de51',
};

const firebaseConfig: FirebaseOptions = {
  ...fallback,
  ...Object.fromEntries(Object.entries(configFromEnv).filter(([, v]) => !!v)),
} as FirebaseOptions;

// Avoid re-initializing in Expo Fast Refresh
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Services
// Use long polling on Android to fix connection issues (offline errors)
// Clean initialization to handle HMR
const getDb = (appInstance: FirebaseApp) => {
  try {
    if (Platform.OS === 'android') {
      return initializeFirestore(appInstance, { experimentalForceLongPolling: true });
    }
    return getFirestore(appInstance);
  } catch (e) {
    // If already initialized, return the existing instance
    return getFirestore(appInstance);
  }
};

export const db = getDb(app);
export const storage = getStorage(app);
export const auth = ((): import('firebase/auth').Auth => {
  try {
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch (e: any) {
    // If already initialized (HMR), return existing instance
    const { getAuth } = require('firebase/auth');
    return getAuth(app);
  }
})();

export default app;
