import { Auth } from 'firebase/auth';
import { Firestore } from 'firebase/firestore';
import { FirebaseStorage } from 'firebase/storage';
import { Functions } from 'firebase/functions';
import { UserProfile } from '../types/profile';

// Declare types for the exports from firebase.ts
export declare const auth: Auth;
export declare const db: Firestore;
export declare const storage: FirebaseStorage;
export declare const functions: Functions;

// Type declarations for exported functions
export declare function getUserProfile(userId: string): Promise<UserProfile | null>;
export declare function updateUserProfile(userId: string, updates: Partial<UserProfile>): Promise<void>;
export declare function initializeUserProfile(userId: string, email: string, name: string): Promise<UserProfile>;

// Other exported types and functions... 