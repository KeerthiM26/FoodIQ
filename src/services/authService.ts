import {
  getAuth,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  ConfirmationResult,
  signOut,
  onAuthStateChanged,
  User,
  AuthError
} from 'firebase/auth';
import { app } from '../config/firebase';

// Initialize Firebase Auth
const auth = getAuth(app);

// Store confirmation result for OTP verification
let confirmationResult: ConfirmationResult | null = null;

// Mock user storage key
const MOCK_USER_KEY = 'mock_firebase_user';

// Add recaptcha verifier to window type
declare global {
  interface Window {
    recaptchaVerifier: any;
  }
}

export interface AuthUser {
  uid: string;
  phoneNumber: string | null;
  displayName: string | null;
  emailVerified: boolean;
}

export class FirebaseAuthService {
  static async sendOTP(phoneNumber: string): Promise<void> {
    try {
      // TEMPORARY: Use mock authentication for development
      console.log(`Mock OTP sent to ${phoneNumber} (Firebase billing required for real SMS)`);

      // Store mock confirmation result
      confirmationResult = {
        confirm: async (otp: string) => {
          if (otp === '123456') {
            const mockUser = {
              uid: 'mock-uid-' + phoneNumber.replace(/\D/g, ''),
              phoneNumber: phoneNumber,
              displayName: 'Mock User',
              emailVerified: false
            };

            // Persist user in localStorage
            localStorage.setItem(MOCK_USER_KEY, JSON.stringify(mockUser));

            return {
              user: mockUser
            };
          } else {
            throw new Error('Invalid OTP');
          }
        }
      } as any;

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (error: any) {
      console.error('Mock OTP send error:', error);
      throw new Error('Failed to send OTP. Using mock mode.');
    }
  }

  static async verifyOTP(otp: string): Promise<AuthUser> {
    try {
      if (!confirmationResult) {
        throw new Error('No OTP request found. Please request OTP first.');
      }

      const result = await confirmationResult.confirm(otp);
      const user = result.user;

      return {
        uid: user.uid,
        phoneNumber: user.phoneNumber,
        displayName: user.displayName,
        emailVerified: false, // Phone auth doesn't have email verification
      };
    } catch (error: any) {
      console.error('Mock OTP verify error:', error);
      throw new Error('Invalid OTP code. Use 123456 for testing.');
    }
  }

  static async signOutUser(): Promise<void> {
    try {
      // Clear mock auth state first (most important)
      confirmationResult = null;
      localStorage.removeItem(MOCK_USER_KEY);
      
      // Try Firebase signOut but don't let it fail the logout
      try {
        await signOut(auth);
      } catch {
        // Ignore Firebase signOut errors in mock mode
      }
    } catch (error) {
      console.error('Sign out error:', error);
      // Always ensure localStorage is cleared even if something fails
      localStorage.removeItem(MOCK_USER_KEY);
      confirmationResult = null;
    }
  }

  static getCurrentUser(): AuthUser | null {
    try {
      const storedUser = localStorage.getItem(MOCK_USER_KEY);
      return storedUser ? JSON.parse(storedUser) : null;
    } catch (error) {
      console.error('Error reading mock user from localStorage:', error);
      return null;
    }
  }

  static async getIdToken(): Promise<string | null> {
    const user = this.getCurrentUser();
    if (user) {
      return `mock-jwt-token-${user.uid}`;
    }
    return null;
  }

  static onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    // For mock auth, just return the current user and set up a no-op unsubscribe
    callback(this.getCurrentUser());
    return () => {}; // No-op unsubscribe function
  }

  private static getErrorMessage(errorCode: string): string {
    switch (errorCode) {
      case 'auth/user-disabled':
        return 'This account has been disabled';
      case 'auth/user-not-found':
        return 'No account found with this email';
      case 'auth/wrong-password':
        return 'Incorrect password';
      case 'auth/email-already-in-use':
        return 'An account with this email already exists';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters';
      case 'auth/invalid-email':
        return 'Invalid email address';
      case 'auth/operation-not-allowed':
        return 'This sign-in method is not enabled';
      case 'auth/network-request-failed':
        return 'Network error. Please check your connection';
      default:
        return 'An error occurred. Please try again';
    }
  }
}

export { auth };