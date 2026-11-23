import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'AIzaSyCDlwUuAe9aZNMSf0eMkGmINSV_77QK2JM',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'rebuild-up.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'rebuild-up',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'rebuild-up.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '671712005798',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:671712005798:web:83b53a4b2bc0962c4c6e67',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-6JZ1SYD9BL',
};

// Initialize Firebase only once
export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const getFirebaseAuth = () => {
  return getAuth(app);
};

export const auth = typeof window !== 'undefined' ? getAuth(app) : null;
export { RecaptchaVerifier, signInWithPhoneNumber, type ConfirmationResult };
