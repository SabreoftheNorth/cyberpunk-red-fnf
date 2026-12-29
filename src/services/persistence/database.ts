import Dexie from "dexie";
import { z } from "zod";

const rowSchema = z.strictObject({
  id: z.literal("latest"), savedAt: z.iso.datetime(), revision: z.int().nonnegative(),
  data: z.string(), digest: z.string(),
});
export type RecoveryRow = z.infer<typeof rowSchema>;

export interface RecoveryStorage {
  read(): Promise<RecoveryRow | undefined>;
  replace(expected: RecoveryRow | undefined, next: RecoveryRow): Promise<void>;
}

async function digest(data: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
}

export async function encode(data: string, revision: number): Promise<RecoveryRow> {
  return { id: "latest", savedAt: new Date().toISOString(), revision, data, digest: await digest(data) };
}

export async function decode(row: RecoveryRow): Promise<unknown> {
  if (!rowSchema.safeParse(row).success || row.digest !== await digest(row.data)) {
    throw new Error("Damaged recovery record.");
  }
  const data = JSON.parse(row.data);
  if (data?.revision !== row.revision) throw new Error("Invalid recovery revision.");
  return data;
}

export class StorageConflict extends Error {
  constructor() {
    super("The local save changed. Reload to use the saved encounter. Reloading discards in-memory changes.");
  }
}

// This comparison and the put must run in one IndexedDB read/write transaction.
// Compare the actual last read, even when two tabs have the same revision.
export function guardWrite(current: RecoveryRow | undefined, expected: RecoveryRow | undefined, revision: number) {
  if (current === undefined && expected === undefined) return;
  if (!current || !expected || current.revision !== expected.revision || revision <= current.revision ||
      current.savedAt !== expected.savedAt || current.digest !== expected.digest || current.data !== expected.data) {
    throw new StorageConflict();
  }
}

export function recoveryDatabase(): RecoveryStorage {
  // Defer construction until the guarded startup read, including private
  // browsing environments where simply accessing indexedDB can throw.
  let instance: Dexie | undefined;
  function database() {
    if (!instance) {
      instance = new Dexie("cyberpunk-red-fnf");
      instance.version(1).stores({ recovery: "id" });
    }
    return instance;
  }
  return {
    read: () => database().table<RecoveryRow, string>("recovery").get("latest"),
    async replace(expected, next) {
      const db = database();
      const table = db.table<RecoveryRow, string>("recovery");
      await db.transaction("rw", table, async () => {
        guardWrite(await table.get("latest"), expected, next.revision);
        await table.put(next);
      });
    },
  };
}
