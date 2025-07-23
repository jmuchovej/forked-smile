/**
 * What the participant store needs from a data backend: create, update and
 * read back a participant's public and private records, and timestamp
 * events with the backend's clock. Firestore implements it today; a
 * structured trial-data backend can implement the same six members later
 * without touching the store or `smile.config.ts`.
 */
export interface ParticipantDataService {
  /** Creates the public record, returning its identifier or null on failure. */
  createRecord(data: object): Promise<string | null>;
  /** Creates the private record for a public record, returning its identifier or null. */
  createPrivateRecord(data: object, recordId: string): Promise<string | null>;
  /** Merges data into the public record. */
  updateRecord(data: object, recordId: string): Promise<void>;
  /** Merges data into the private record. */
  updatePrivateRecord(data: object, recordId: string): Promise<void>;
  /** Loads a public record, or undefined when it is missing or not the caller's. */
  loadRecord(recordId: string): Promise<Record<string, unknown> | undefined>;
  /**
   * The backend's current timestamp, stored opaquely by the store so that
   * recorded times are comparable across participants.
   */
  now(): unknown;
}
