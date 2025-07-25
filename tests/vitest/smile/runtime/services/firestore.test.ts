import { describe, it, expect, vi, beforeEach } from "vitest";

const VERBOSE = false;
// Mock Firebase modules
vi.mock("firebase/app", () => ({
  initializeApp: vi.fn(() => ({
    // Mock firebase app instance
  })),
}));

vi.mock("firebase/auth", () => ({
  getAuth: vi.fn(() => ({
    // Mock auth instance
  })),
  signInAnonymously: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  getFirestore: vi.fn(() => ({
    _setSettings: vi.fn(),
  })),
  collection: vi.fn(),
  doc: vi.fn(),
  addDoc: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  getDoc: vi.fn(),
  Timestamp: {
    now: vi.fn(() => ({ seconds: 1234567890, nanoseconds: 123456789 })),
  },
  connectFirestoreEmulator: vi.fn(),
}));

vi.mock("../../../../../modules/smile/runtime/stores/log", () => ({
  default: () => ({
    log: (...args: unknown[]) => {
      if (VERBOSE) console.log("LOG:", ...args);
      return vi.fn();
    },
    error: (...args: unknown[]) => {
      if (VERBOSE) console.error("ERROR:", ...args);
      return vi.fn();
    },
  }),
}));

import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously, type UserCredential } from "firebase/auth";
import {
  doc,
  getDoc,
  addDoc,
  setDoc,
  updateDoc,
  Timestamp,
  connectFirestoreEmulator,
  type DocumentReference,
  type DocumentSnapshot,
} from "firebase/firestore";

import {
  anonymousAuth,
  configureFirestore,
  createDoc,
  createPrivateDoc,
  loadDoc,
  updateSubjectDataRecord,
  updatePrivateSubjectDataRecord,
  fsnow,
  type FirestoreSettings,
} from "../../../../../modules/smile/runtime/services/firestore";

// Placeholder settings: the Firebase modules are mocked, so no credentials,
// network access or emulator are needed.
const testSettings = (overrides: Partial<FirestoreSettings> = {}): FirestoreSettings => ({
  mode: "production",
  activeExperiment: "stroop@pilot",
  project: {
    name: "Test Project",
    ref: "test-project",
    maxWrites: 1000,
    minWriteInterval: 2000,
    anonymousMode: false,
  },
  firebase: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  },
  ...overrides,
});

describe("firestore-db", () => {
  beforeEach(() => {
    // Clear all mocks before each test
    vi.clearAllMocks();
    configureFirestore(testSettings());
  });

  describe("anonymousAuth", () => {
    it("should successfully authenticate anonymously", async () => {
      const mockUser = {
        uid: "test-uid",
        emailVerified: false,
        isAnonymous: true,
        metadata: {},
        providerData: [],
      };
      const mockCredential = {
        user: mockUser,
        providerId: "anonymous",
        operationType: "signIn",
      } as unknown as UserCredential;
      vi.mocked(signInAnonymously).mockResolvedValueOnce(mockCredential);

      const result = await anonymousAuth();
      expect(result).toEqual(mockUser);
      expect(signInAnonymously).toHaveBeenCalled();
    });

    it("should handle authentication failure", async () => {
      vi.mocked(signInAnonymously).mockRejectedValueOnce(new Error("Auth failed"));

      const result = await anonymousAuth();
      expect(result).toBeNull();
    });
  });

  describe("createDoc", () => {
    it("should create a new document successfully", async () => {
      const mockUser = {
        uid: "test-uid",
        emailVerified: false,
        isAnonymous: true,
        metadata: {},
        providerData: [],
      };
      const mockCredential = {
        user: mockUser,
        providerId: "anonymous",
        operationType: "signIn",
      } as unknown as UserCredential;
      const mockDocId = "test-doc-id";
      const mockData = { field: "value" };

      vi.mocked(signInAnonymously).mockResolvedValueOnce(mockCredential);

      const mockMetadata = {
        hasPendingWrites: false,
        fromCache: false,
        isEqual: () => false,
      };

      const mockDocSnapshot = {
        exists: () => false,
        metadata: mockMetadata,
        ref: {},
        id: mockDocId,
        get: () => undefined,
      } as unknown as DocumentSnapshot;

      vi.mocked(getDoc).mockResolvedValueOnce(mockDocSnapshot);

      const mockDocRef = {
        id: mockDocId,
        path: `test/${mockDocId}`,
      } as unknown as DocumentReference;
      vi.mocked(addDoc).mockResolvedValueOnce(mockDocRef);

      const result = await createDoc(mockData);

      expect(result).toBe(mockDocId);
      expect(addDoc).toHaveBeenCalled();
      expect(updateDoc).toHaveBeenCalled();
    });
  });

  describe("loadDoc", () => {
    it("should load an existing document for authorized user", async () => {
      const mockUser = {
        uid: "test-uid",
        emailVerified: false,
        isAnonymous: true,
        metadata: {},
        providerData: [],
      };
      const mockCredential = {
        user: mockUser,
        providerId: "anonymous",
        operationType: "signIn",
      } as unknown as UserCredential;
      const mockData = {
        field: "value",
        firebaseAnonAuthID: "test-uid",
      };

      vi.mocked(signInAnonymously).mockResolvedValueOnce(mockCredential);

      const mockMetadata = {
        hasPendingWrites: false,
        fromCache: false,
        isEqual: () => false,
      };

      const mockDocSnapshot = {
        exists: () => true,
        data: () => mockData,
        metadata: mockMetadata,
        ref: {},
        id: "test-doc-id",
        get: () => mockData,
      } as unknown as DocumentSnapshot;

      vi.mocked(getDoc).mockResolvedValueOnce(mockDocSnapshot);

      const result = await loadDoc("test-doc-id");
      expect(result).toEqual(mockData);
    });

    it("should return undefined for unauthorized user", async () => {
      const mockUser = {
        uid: "test-uid",
        emailVerified: false,
        isAnonymous: true,
        metadata: {},
        providerData: [],
      };
      const mockCredential = {
        user: mockUser,
        providerId: "anonymous",
        operationType: "signIn",
      } as unknown as UserCredential;
      const mockData = {
        field: "value",
        firebaseAnonAuthID: "different-uid",
      };

      vi.mocked(signInAnonymously).mockResolvedValueOnce(mockCredential);

      const mockMetadata = {
        hasPendingWrites: false,
        fromCache: false,
        isEqual: () => false,
      };

      const mockDocSnapshot = {
        exists: () => true,
        data: () => mockData,
        metadata: mockMetadata,
        ref: {},
        id: "test-doc-id",
        get: () => mockData,
      } as unknown as DocumentSnapshot;

      vi.mocked(getDoc).mockResolvedValueOnce(mockDocSnapshot);

      const result = await loadDoc("test-doc-id");
      expect(result).toBeUndefined();
    });
  });

  describe("updateSubjectDataRecord", () => {
    it("should update document successfully", async () => {
      const mockData = { field: "value" };
      await updateSubjectDataRecord(mockData, "test-doc-id");
      expect(setDoc).toHaveBeenCalled();
    });
  });

  describe("updatePrivateSubjectDataRecord", () => {
    it("should update private document successfully", async () => {
      const mockData = { field: "value" };
      await updatePrivateSubjectDataRecord(mockData, "test-doc-id");
      expect(setDoc).toHaveBeenCalled();
    });
  });

  describe("createPrivateDoc", () => {
    it("should create a private document successfully", async () => {
      const mockUser = {
        uid: "test-uid",
        emailVerified: false,
        isAnonymous: true,
        metadata: {},
        providerData: [],
      };
      const mockCredential = {
        user: mockUser,
        providerId: "anonymous",
        operationType: "signIn",
      } as unknown as UserCredential;
      const mockData = { field: "value" };

      vi.mocked(signInAnonymously).mockResolvedValueOnce(mockCredential);
      vi.mocked(setDoc).mockResolvedValueOnce();

      const result = await createPrivateDoc(mockData, "test-doc-id");
      expect(setDoc).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe("fsnow", () => {
    it("should return a Firebase timestamp", () => {
      const timestamp = fsnow();
      expect(Timestamp.now).toHaveBeenCalled();
      expect(timestamp).toEqual({ seconds: 1234567890, nanoseconds: 123456789 });
    });
  });

  describe("configuration", () => {
    it("does not touch Firebase until the first record operation", async () => {
      expect(initializeApp).not.toHaveBeenCalled();
      await updateSubjectDataRecord({ field: "value" }, "test-doc-id");
      expect(initializeApp).toHaveBeenCalledTimes(1);
    });

    it("fails with a clear error when used before configuration", async () => {
      configureFirestore(null);
      await expect(updateSubjectDataRecord({ field: "value" }, "test-doc-id")).rejects.toThrow(
        /configureFirestore/,
      );
      expect(setDoc).not.toHaveBeenCalled();
    });

    it("writes development records under the testing bucket", async () => {
      configureFirestore(testSettings({ mode: "development" }));
      await updateSubjectDataRecord({ field: "value" }, "test-doc-id");
      expect(doc).toHaveBeenCalledWith(
        expect.anything(),
        "testing/test-project/data/",
        "test-doc-id",
      );
    });

    it("writes production records under the real bucket", async () => {
      await updateSubjectDataRecord({ field: "value" }, "test-doc-id");
      expect(doc).toHaveBeenCalledWith(expect.anything(), "real/test-project/data/", "test-doc-id");
    });

    it("connects to the emulator in testing mode", async () => {
      configureFirestore(testSettings({ mode: "testing" }));
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      await updateSubjectDataRecord({ field: "value" }, "test-doc-id");
      expect(connectFirestoreEmulator).toHaveBeenCalledWith(expect.anything(), "127.0.0.1", 8080);
      expect(warn).toHaveBeenCalled();
      warn.mockRestore();
    });

    it("registers the project document with the active experiment", async () => {
      vi.mocked(signInAnonymously).mockResolvedValueOnce({
        user: { uid: "test-uid" },
      } as unknown as UserCredential);
      vi.mocked(getDoc).mockResolvedValueOnce({
        exists: () => false,
      } as unknown as DocumentSnapshot);
      vi.mocked(addDoc).mockResolvedValueOnce({ id: "new-doc" } as unknown as DocumentReference);

      await createDoc({ field: "value" });

      expect(setDoc).toHaveBeenCalledWith(undefined, {
        projectName: "Test Project",
        projectRef: "test-project",
        experiment: "stroop@pilot",
      });
    });
  });
});
