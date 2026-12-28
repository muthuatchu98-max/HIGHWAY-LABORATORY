import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, Firestore } from 'firebase/firestore';
import appletConfig from '../../firebase-applet-config.json';

interface ResolvedFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  firestoreDatabaseId: string;
}

const resolvedConfig: ResolvedFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletConfig.appId,
  firestoreDatabaseId:
    import.meta.env.VITE_FIREBASE_DATABASE_ID || appletConfig.firestoreDatabaseId,
};

export const firebaseConfigInfo = {
  projectId: resolvedConfig.projectId,
  databaseId: resolvedConfig.firestoreDatabaseId,
  configured: Boolean(resolvedConfig.apiKey && resolvedConfig.projectId && resolvedConfig.appId),
};

export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(resolvedConfig);
export const db: Firestore = getFirestore(app, resolvedConfig.firestoreDatabaseId);
export const auth: Auth = getAuth(app);

let connectionChecked = false;

/**
 * Startup Firestore connectivity check (runs once).
 * Verifies the SDK can reach the provisioned database and catches offline config issues early.
 */
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
    // Permission denied on /test/connection is expected under default-deny rules
    // and confirms the app reached Firestore servers.
  }
}

void testConnection();
