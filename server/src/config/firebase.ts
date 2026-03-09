import * as admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

// Firebase configuration
const firebaseConfig = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'foodiq-42857',
  privateKeyId: process.env.FIREBASE_PRIVATE_KEY_ID,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  clientId: process.env.FIREBASE_CLIENT_ID,
  authUri: process.env.FIREBASE_AUTH_URI,
  tokenUri: process.env.FIREBASE_TOKEN_URI,
  authProviderX509CertUrl: process.env.FIREBASE_AUTH_PROVIDER_CERT_URL,
};

// Initialize Firebase Admin SDK
let firebaseApp: admin.app.App;

try {
  // For now, use mock mode since we don't have the full service account JSON
  // To use real Firebase Admin SDK, you need to:
  // 1. Go to Firebase Console > Project Settings > Service Accounts
  // 2. Generate a new private key and download the JSON file
  // 3. Set the environment variables with the values from the JSON file
  console.log('⚠️ Using mock Firebase authentication (no service account configured)');
  firebaseApp = null as any;
  console.log('✅ Firebase Admin SDK mock mode initialized');
} catch (error) {
  console.error('❌ Firebase Admin SDK initialization failed:', error);
  console.log('⚠️ Falling back to mock mode');
  firebaseApp = null as any;
}

// Firebase Auth instance
export const auth = firebaseApp ? admin.auth(firebaseApp) : null;

// Firestore instance (optional, for future use)
export const firestore = firebaseApp ? admin.firestore(firebaseApp) : null;

// Verify Firebase ID token
export const verifyFirebaseToken = async (token: string) => {
  if (!firebaseApp || !auth) {
    // Mock token verification for development when Firebase is not configured
    console.log('Mock Firebase token verification');
    
    // Extract phone number from mock token format: mock-jwt-token-mock-uid-PHONEDIGITS
    let phoneNumber = '+911234567890'; // fallback
    const match = token.match(/mock-uid-(\d+)/);
    if (match) {
      const digits = match[1];
      // Re-construct the phone number with + prefix
      phoneNumber = '+' + digits;
    }
    
    return {
      uid: 'mock-uid-' + Date.now(),
      email: 'mock@example.com',
      email_verified: true,
      phone_number: phoneNumber,
      name: 'Mock User'
    };
  }

  try {
    const decodedToken = await auth.verifyIdToken(token);
    return decodedToken;
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    throw error;
  }
};

// Get user by Firebase UID
export const getFirebaseUser = async (uid: string) => {
  if (!auth) {
    // Mock user for development
    console.log('Mock Firebase user lookup:', uid);
    return {
      uid,
      email: 'mock@example.com',
      displayName: 'Mock User'
    };
  }

  try {
    const userRecord = await auth.getUser(uid);
    return userRecord;
  } catch (error) {
    console.error('Failed to get Firebase user:', error);
    throw error;
  }
};

// Create custom token (for future use)
export const createCustomToken = async (uid: string, additionalClaims?: Record<string, any>) => {
  if (!auth) {
    // Mock token for development
    console.log('Mock custom token creation:', uid);
    return 'mock-custom-token-' + uid;
  }

  try {
    const customToken = await auth.createCustomToken(uid, additionalClaims);
    return customToken;
  } catch (error) {
    console.error('Failed to create custom token:', error);
    throw error;
  }
};

export default firebaseApp;