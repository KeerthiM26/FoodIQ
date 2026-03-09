// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCGDeSIWlPleE7JHmLTSbXvBRk8m36fXyA",
  authDomain: "foodiq-42857.firebaseapp.com",
  databaseURL: "https://foodiq-42857-default-rtdb.firebaseio.com",
  projectId: "foodiq-42857",
  storageBucket: "foodiq-42857.firebasestorage.app",
  messagingSenderId: "1074779161696",
  appId: "1:1074779161696:web:cd7c4830217773c767ef05",
  measurementId: "G-5FC662T81W"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Analytics (only in production and when not in SSR)
let analytics;
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  try {
    analytics = getAnalytics(app);
  } catch (error) {
    console.warn('Firebase Analytics initialization failed:', error);
  }
}

export { app, analytics };
export default app;