import {
  collection,
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from './FirebaseConfig';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export interface LabUserRecord {
  userId: string;
  fullName: string;
  email: string;
  occupation: string;
  createdAt: string; // ISO string representation for session storage & display
}

export const OCCUPATION_OPTIONS = [
  'Student',
  'Faculty',
  'Research Scholar',
  'Lab Technician',
  'Other',
] as const;

// Blueprint-synchronized validation constants (must match firebase-blueprint.json & firestore.rules)
export const USER_VALIDATION = {
  fullNameMin: 2,
  fullNameMax: 100,
  emailMin: 5,
  emailMax: 160,
  emailPattern: /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/,
  occupationMin: 2,
  occupationMax: 80,
} as const;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): string | null {
  const normalized = normalizeEmail(email);
  if (!normalized) return 'Please enter your email address.';
  if (normalized.length < USER_VALIDATION.emailMin || normalized.length > USER_VALIDATION.emailMax) {
    return `Email address must be between ${USER_VALIDATION.emailMin} and ${USER_VALIDATION.emailMax} characters.`;
  }
  if (!USER_VALIDATION.emailPattern.test(normalized)) {
    return 'Please enter a valid email address (for example, name@institution.edu).';
  }
  return null;
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (!trimmed) return 'Please enter your full name.';
  if (trimmed.length < USER_VALIDATION.fullNameMin) {
    return `Full name must be at least ${USER_VALIDATION.fullNameMin} characters.`;
  }
  if (trimmed.length > USER_VALIDATION.fullNameMax) {
    return `Full name must not exceed ${USER_VALIDATION.fullNameMax} characters.`;
  }
  return null;
}

export function validateOccupation(occupation: string, customOccupation: string): string | null {
  if (!occupation) return 'Please select your occupation.';
  if (occupation === 'Other') {
    const trimmed = customOccupation.trim();
    if (!trimmed) return 'Please specify your occupation.';
    if (trimmed.length < USER_VALIDATION.occupationMin) {
      return `Occupation must be at least ${USER_VALIDATION.occupationMin} characters.`;
    }
    if (trimmed.length > USER_VALIDATION.occupationMax) {
      return `Occupation must not exceed ${USER_VALIDATION.occupationMax} characters.`;
    }
  }
  return null;
}

/**
 * Computes a lowercase 64-character SHA-256 hex digest of the normalized email address
 * for duplicate prevention and returning-user lookup without exposing plaintext emails
 * in the lookup index path.
 */
async function hashEmail(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const encoded = new TextEncoder().encode(normalized);
  const buffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export interface RegistrationResult {
  status: 'created' | 'exists';
  user: LabUserRecord;
}

/**
 * Looks up an existing registered user strictly by email hash -> userId -> user doc.
 * Never performs a collection list query.
 */
export async function findUserByEmail(email: string): Promise<LabUserRecord | null> {
  const normalized = normalizeEmail(email);
  const emailHash = await hashEmail(normalized);
  const indexPath = `userEmails/${emailHash}`;

  let indexSnap;
  try {
    indexSnap = await getDoc(doc(db, 'userEmails', emailHash));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, indexPath);
  }

  if (!indexSnap.exists()) {
    return null;
  }

  const userId = String(indexSnap.data()?.userId || '');
  if (!userId) return null;

  const userPath = `users/${userId}`;
  let userSnap;
  try {
    userSnap = await getDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    return null;
  }

  const d = userSnap.data();
  const createdTs =
    d.createdAt && typeof d.createdAt.toDate === 'function'
      ? d.createdAt.toDate().toISOString()
      : new Date().toISOString();

  return {
    userId: String(d.userId || userSnap.id),
    fullName: String(d.fullName || ''),
    email: String(d.email || normalized),
    occupation: String(d.occupation || ''),
    createdAt: createdTs,
  };
}

/**
 * Registers a new user atomically into Firestore `users/{userId}` and `userEmails/{emailHash}`.
 * Uses an auto-generated Firestore document ID as `userId` and Firestore `serverTimestamp()`
 * for `createdAt`. Never overwrites an existing profile for the same email address.
 */
export async function registerUser(input: {
  fullName: string;
  email: string;
  occupation: string;
}): Promise<RegistrationResult> {
  const fullName = input.fullName.trim().slice(0, USER_VALIDATION.fullNameMax);
  const email = normalizeEmail(input.email).slice(0, USER_VALIDATION.emailMax);
  const occupation = input.occupation.trim().slice(0, USER_VALIDATION.occupationMax);

  // Check for existing email registration first (prevents overwriting)
  const existing = await findUserByEmail(email);
  if (existing) {
    return { status: 'exists', user: existing };
  }

  const emailHash = await hashEmail(email);
  const newUserRef = doc(collection(db, 'users'));
  const userId = newUserRef.id;
  const emailIndexRef = doc(db, 'userEmails', emailHash);

  const batch = writeBatch(db);
  batch.set(newUserRef, {
    userId,
    fullName,
    email,
    occupation,
    createdAt: serverTimestamp(),
  });
  batch.set(emailIndexRef, {
    userId,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    // Handle race condition where another submission registered the same email simultaneously
    const retryExisting = await findUserByEmail(email).catch(() => null);
    if (retryExisting) {
      return { status: 'exists', user: retryExisting };
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
  }

  return {
    status: 'created',
    user: {
      userId,
      fullName,
      email,
      occupation,
      createdAt: new Date().toISOString(),
    },
  };
}

/**
 * Converts low-level Firestore errors (including structured JSON errors from handleFirestoreError)
 * into concise, helpful messages for end users.
 */
export function formatFriendlyFirebaseError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  let inner = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed.error) inner = parsed.error;
  } catch {
    // Keep raw message
  }

  const lower = inner.toLowerCase();
  if (lower.includes('offline') || lower.includes('network')) {
    return 'Unable to reach Firebase. Please check your internet connection and try again.';
  }
  if (lower.includes('quota')) {
    return 'The daily database quota has been exceeded. Please try again tomorrow.';
  }
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return 'Database access was denied by security rules. Please verify your information and retry.';
  }
  return 'Could not save your registration right now. Please try again.';
}
