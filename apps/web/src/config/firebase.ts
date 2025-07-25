import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics } from 'firebase/analytics';

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyChrzOmK3XWypuaEIIghZksx15C2tz7hQU",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "big-gains.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "big-gains",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "big-gains.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "400090007624",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:400090007624:web:afc06c50d295e72fee307d",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-P39XY9EZB9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Initialize Analytics and get a reference to the service (only in production)
export const analytics = import.meta.env.PROD ? getAnalytics(app) : null;

export default app;