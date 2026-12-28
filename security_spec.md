# Firestore Security Specification — Highway Engineering Virtual Lab

## 1. Data Invariants
1. **Collection Paths**: All user profiles live in `/users/{userId}` with an accompanying uniqueness index entry in `/userEmails/{emailHash}` where `emailHash` is the lowercase 64-character SHA-256 hex digest of the normalized email address.
2. **No Enumeration / Scraping**: `allow list: if false;` on both `/users` and `/userEmails` prevents any client from downloading or enumerating registered email addresses.
3. **Immutable Profiles (No Accidental Overwrites or Deletes)**: Client updates and deletes are denied (`allow update, delete: if false;`) so logout or duplicate registration attempts cannot overwrite or remove existing user records.
4. **Strict Schema Enforcement**: Every `create` on `/users/{userId}` must contain **only** `userId`, `fullName`, `email`, `occupation`, and `createdAt`, adhering strictly to length, type, and regex bounds defined in `firebase-blueprint.json`.
5. **Temporal Integrity**: `createdAt` must strictly equal `request.time` (Firestore server timestamp). Client-supplied timestamps are rejected.
6. **Atomic Registration**: Creating `/userEmails/{emailHash}` requires `existsAfter(/databases/$(database)/documents/users/$(incoming().userId))` and `!exists(/databases/$(database)/documents/userEmails/$(emailHash))`.

## 2. Production Authentication Note
This app currently implements the requested password-free registration flow (Name, Email ID, Occupation) without requiring passwords or OAuth login steps. **Security limitation**: collecting an email address alone does not cryptographically verify a user's identity. For hardened production deployments involving sensitive data, enable Firebase Authentication and restrict `/users/{userId}` access to `request.auth.uid == userId && request.auth.token.email_verified == true`.

## 3. Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on `users`**: `{ userId, fullName, email, occupation, createdAt, isAdmin: true }` → rejected by `hasOnly(...)`.
2. **Missing Required Field**: `{ userId, fullName, email, createdAt }` (no `occupation`) → rejected by `hasAll(...)`.
3. **Mismatched `userId` vs Path**: path `/users/abc`, body `{ userId: "xyz", ... }` → rejected by `data.userId == userId`.
4. **ID Poisoning Attack**: path `/users/` + 200-char string or spaces/symbols → rejected by `isValidId(userId)`.
5. **Client-Spoofed Timestamp**: `createdAt: "2020-01-01T00:00:00Z"` → rejected by `createdAt == request.time`.
6. **Oversized `fullName` (1MB string)**: `fullName: "A".repeat(1000)` → rejected by `fullName.size() <= 100`.
7. **Invalid Email Format**: `email: "not-an-email"` → rejected by email regex check.
8. **Invalid `emailHash` Path**: path `/userEmails/test@example.com` (plain email instead of 64-hex SHA-256) → rejected by `isValidEmailHash(emailHash)`.
9. **Overwrite Existing Email Registration**: creating `/userEmails/{existingHash}` → rejected by `!exists(...)`.
10. **Orphaned Email Index Entry**: creating `/userEmails/{hash}` pointing to nonexistent `userId` without matching batch write → rejected by `existsAfter(...)`.
11. **Collection Enumeration (`list` query)**: `getDocs(collection(db, 'users'))` → rejected by `allow list: if false;`.
12. **Profile Overwrite / Delete**: `updateDoc(doc(db, 'users', id), ...)` or `deleteDoc(...)` → rejected by `allow update, delete: if false;`.
