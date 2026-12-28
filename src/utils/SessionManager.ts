import { LabUserRecord } from '../firebase/FirebaseUserService';

const SESSION_KEY = 'highway_lab_user_session_v1';

/**
 * Manages lightweight browser session persistence for the registered user profile.
 * Clearing the session on logout never deletes the user's Firestore record.
 */
export const SessionManager = {
  load(): LabUserRecord | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<LabUserRecord>;
      if (!parsed.userId || !parsed.fullName || !parsed.email || !parsed.occupation) {
        return null;
      }
      return {
        userId: parsed.userId,
        fullName: parsed.fullName,
        email: parsed.email,
        occupation: parsed.occupation,
        createdAt: parsed.createdAt || new Date().toISOString(),
      };
    } catch {
      return null;
    }
  },

  save(user: LabUserRecord): void {
    try {
      const minimal: LabUserRecord = {
        userId: user.userId,
        fullName: user.fullName,
        email: user.email,
        occupation: user.occupation,
        createdAt: user.createdAt,
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(minimal));
    } catch {
      // Ignore storage write errors in restricted browsing contexts.
    }
  },

  clear(): void {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage remove errors.
    }
  },
};
