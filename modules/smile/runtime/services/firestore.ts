/**
 * Firebase/Firestore database configuration and utility functions.
 * Provides functionality for:
 * - Firebase/Firestore initialization and configuration
 * - Authentication utilities
 * - Database operations (read/write)
 * - Timestamp management
 *
 * This module handles:
 * - Setting up Firebase/Firestore connections
 * - Managing authentication state
 * - Providing database operation utilities
 * - Supporting both production and testing environments
 *
 * @module firestore-db
 * @description Core Firebase/Firestore database functionality for the application
 */

import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, signInAnonymously, type Auth, type User } from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  getDoc,
  Timestamp,
  connectFirestoreEmulator,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";

import type { SmileSettings } from "../settings";
import useLog from "../stores/log";
import type { ParticipantDataService } from "./participant-data";

/** The settings the service connects with. */
export type FirestoreSettings = Pick<
  SmileSettings,
  "mode" | "project" | "firebase" | "activeExperiment"
>;

/** The web SDK of the era exposes this setting only through a private method. */
type SettableFirestore = Firestore & {
  _setSettings(settings: { ignoreUndefinedProperties: boolean }): void;
};

// The settings are injected at application start (or by a test) and the
// Firebase connection is created on first use, so importing this module
// never contacts Firebase.
let smileSettings: FirestoreSettings | null = null;
let firebaseApp: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: SettableFirestore | null = null;

/**
 * Supplies the resolved runtime settings (mode, project, firebase, active
 * experiment) the service connects with. Resets any existing connection.
 * @param {Object} settings - The resolved smile settings
 */
export const configureFirestore = (settings: FirestoreSettings | null): void => {
  smileSettings = settings;
  firebaseApp = null;
  auth = null;
  db = null;
};

const settings = (): FirestoreSettings => {
  if (!smileSettings) {
    throw new Error(
      "FIRESTORE-DB: configureFirestore(settings) must be called before using the data service",
    );
  }
  return smileSettings;
};

/**
 * Creates the Firebase app, the auth handle and the Firestore connection on
 * first use, pointing at the local emulator in testing mode.
 */
const getFirebase = (): { app: FirebaseApp; auth: Auth; db: Firestore } => {
  if (!db || !auth || !firebaseApp) {
    firebaseApp = initializeApp(settings().firebase);
    auth = getAuth(firebaseApp);
    if (settings().mode === "testing") {
      db = getFirestore() as SettableFirestore;
      db._setSettings({ ignoreUndefinedProperties: true });
      connectFirestoreEmulator(db, "127.0.0.1", 8080);
      console.warn("WARNING: using local firestore emulator");
    } else {
      db = getFirestore(firebaseApp) as SettableFirestore;
      db._setSettings({ ignoreUndefinedProperties: true });
    }
  }
  return { app: firebaseApp, auth, db };
};
const getDb = (): Firestore => getFirebase().db;
const getAuthHandle = (): Auth => getFirebase().auth;

// Records live under `real` in production and under `testing` otherwise
const bucket = (): "real" | "testing" => {
  if (settings().mode === "development" || settings().mode === "testing") {
    return "testing";
  }
  return "real";
};

/**
 * Get current Firestore timestamp
 * @returns {Timestamp} Current Firestore timestamp
 */
export const fsnow = (): Timestamp => Timestamp.now();

/**
 * Authenticate anonymously with Firebase
 * @returns {Promise<Object|null>} Firebase user object if successful, null if failed
 */
export const anonymousAuth = async (): Promise<User | null> => {
  const log = useLog();
  try {
    const userCredential = await signInAnonymously(getAuthHandle());
    log.log("FIRESTORE-DB: Anonymous auth successful");
    return userCredential.user;
  } catch (error) {
    log.error("FIRESTORE-DB: Error in anonymous authentication:", error);
    return null;
  }
};

/**
 * Validates data structure for Firestore compatibility
 * @param {*} data - Data to validate
 * @param {string} [path=''] - Current path in object for error reporting
 * @returns {boolean} True if valid
 * @throws {Error} If data structure is invalid for Firestore
 */
const validateFirestoreData = (data: unknown, path = ""): boolean => {
  // Check if value is null or undefined
  if (data === null || data === undefined) {
    return true;
  }

  // Check data type
  if (
    typeof data === "string" ||
    typeof data === "number" ||
    typeof data === "boolean" ||
    data instanceof Date ||
    (typeof data === "object" && "seconds" in data && "nanoseconds" in data) // Check for Timestamp-like object
  ) {
    return true;
  }

  // Check arrays
  if (Array.isArray(data)) {
    // Empty arrays are valid
    if (data.length === 0) {
      return true;
    }
    for (let i = 0; i < data.length; i++) {
      if (Array.isArray(data[i])) {
        throw new Error(`Nested arrays are not allowed in Firestore at path: ${path}[${i}]`);
      }
      validateFirestoreData(data[i], `${path}[${i}]`);
    }
    return true;
  }

  // Check objects
  if (typeof data === "object") {
    // Empty objects are valid
    if (Object.keys(data).length === 0) {
      return true;
    }
    for (const [key, value] of Object.entries(data)) {
      if (/[\.\/\[\]\*]/.test(key)) {
        throw new Error(
          `Invalid key name "${key}" at path: ${path}. Keys cannot contain ".", "/", "[", "]", or "*"`,
        );
      }

      if (value instanceof Function || value instanceof Symbol) {
        throw new Error(
          `Unsupported data type for key "${key}" at path: ${path}. Value type: ${typeof value}`,
        );
      }

      validateFirestoreData(value, path ? `${path}.${key}` : key);
    }
    return true;
  }

  throw new Error(`Unsupported data type at path: ${path}. Value type: ${typeof data}`);
};

/**
 * Updates a subject's data record
 * @param {Object} data - Data to update
 * @param {string} docid - Document ID
 * @returns {Promise<void>}
 * @throws {Error} If update fails
 */
export const updateSubjectDataRecord = async (data: DocumentData, docid: string): Promise<void> => {
  const log = useLog();
  try {
    validateFirestoreData(data);
    const docRef = doc(getDb(), `${bucket()}/${settings().project.ref}/data/`, docid);
    await setDoc(docRef, data, { merge: true });
  } catch (e) {
    log.error("FIRESTORE-DB: Error updating document:", (e as Error).message);
    throw e; // Re-throw to allow caller to handle the error
  }
};

/**
 * Updates a subject's private data record
 * @param {Object} data - Private data to update
 * @param {string} docid - Document ID
 * @returns {Promise<void>}
 * @throws {Error} If update fails
 */
export const updatePrivateSubjectDataRecord = async (
  data: DocumentData,
  docid: string,
): Promise<void> => {
  const log = useLog();
  // is it weird to have a async method that doesn't return anything?
  try {
    const docRef = doc(
      getDb(),
      `${bucket()}/${settings().project.ref}/data/${docid}/private/`,
      "private_data",
    );
    setDoc(docRef, data, {
      merge: true,
    });
  } catch (e) {
    log.error("FIRESTORE-DB: Error updating private document", e);
    throw e;
  }
};

/**
 * Loads a document by ID
 * @param {string} docid - Document ID to load
 * @returns {Promise<Object|undefined>} Document data if found and authorized, undefined otherwise
 */
export const loadDoc = async (docid: string): Promise<DocumentData | undefined> => {
  const log = useLog();

  try {
    const user = await anonymousAuth();
    if (!user) throw new Error("Authentication failed");

    const docRef = doc(getDb(), `${bucket()}/${settings().project.ref}/data/`, docid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      // console.log('Document data:', data)
      if (data.firebaseAnonAuthID === user.uid) {
        return data;
      } else {
        log.error("FIRESTORE-DB: User does not have access to this document");
        return undefined;
      }
    }
    log.error("FIRESTORE-DB: No such document!");
    return undefined;
  } catch (e) {
    log.error("FIRESTORE-DB: Error updating document", e);
    return undefined;
  }
};

/**
 * Creates a new document
 * @param {Object} data - Data to store in new document
 * @returns {Promise<string|null>} Document ID if created successfully, null if failed
 */
export const createDoc = async (data: DocumentData): Promise<string | null> => {
  const log = useLog();
  try {
    const user = await anonymousAuth();
    if (!user) throw new Error("Authentication failed");

    validateFirestoreData(data);

    log.log(`FIRESTORE-DB: trying to create a main document.`, settings().project.ref);

    const expRef = doc(getDb(), bucket(), settings().project.ref);
    // Check if document exists first
    const docSnap = await getDoc(expRef);
    if (!docSnap.exists()) {
      await setDoc(expRef, {
        projectName: settings().project.name,
        projectRef: settings().project.ref,
        experiment: settings().activeExperiment,
      });
      log.log(
        "FIRESTORE-DB: New experiment registered with ID: ",
        `${bucket()}/${settings().project.ref}`,
      );
    }

    log.log(`FIRESTORE-DB: trying to create a main document.`, settings().project.ref);

    // Add a new document with a generated id.
    const docRef = await addDoc(collection(getDb(), `${bucket()}/${settings().project.ref}/data`), {
      ...data,
      firebaseAnonAuthID: user.uid,
    });

    // Update the document with its own ID
    await updateDoc(docRef, {
      firebaseDocID: docRef.id,
    });

    data.firebaseAnonAuthID = user.uid;
    log.log(`FIRESTORE-DB: New document written with ID: ${docRef.id} for user ${user.uid})`);
    return docRef.id;
  } catch (e) {
    log.error("FIRESTORE-DB: Error creating document:", (e as Error).message);
    return null;
  }
};

/**
 * Creates a private document
 * @param {Object} data - Private data to store
 * @param {string} docId - Parent document ID
 * @returns {Promise<string|null>} Document ID if created successfully, null if failed
 */
export const createPrivateDoc = async (
  data: DocumentData,
  docId: string,
): Promise<string | null> => {
  const log = useLog();
  log.log(`FIRESTORE-DB: trying to create a private document in ${docId}`);
  try {
    const user = await anonymousAuth();
    if (!user) throw new Error("Authentication failed");

    validateFirestoreData(data);
    // Add a new document with a generated id.
    const docRef = doc(
      getDb(),
      `${bucket()}/${settings().project.ref}/data/${docId}/private/`,
      "private_data",
    );
    await setDoc(docRef, {
      ...data,
      firebaseAnonAuthID: user.uid,
    });
    log.log(`FIRESTORE-DB: Private document written with ID: `, docRef.id);
    return docRef.id;
  } catch (e) {
    log.error("FIRESTORE-DB: Error adding private document: ", e);
    return null;
  }
};

/**
 * The Firestore implementation of the participant data interface the store
 * programs against.
 */
export const firestoreService: ParticipantDataService = {
  createRecord: createDoc,
  createPrivateRecord: createPrivateDoc,
  updateRecord: updateSubjectDataRecord,
  updatePrivateRecord: updatePrivateSubjectDataRecord,
  loadRecord: loadDoc,
  now: fsnow,
};
