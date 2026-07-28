import * as SQLite from 'expo-sqlite';
import { ProgramDay, Progress } from '../types/domain';
import { generateId } from './id';

/**
 * Offline cache (spec 3b resolution): the server is authoritative for reads.
 * This module is a read-through mirror plus an outbound mutation queue.
 * We NEVER push a whole cached snapshot back to Supabase -- only specific
 * queued mutations -- so a stale cached read can never clobber newer server
 * state. On reconnect: flush the queue, then re-pull server state into cache.
 */

export type QueuedMutation =
  | { type: 'toggle_task'; day_number: number; task_id: string; next_status: 'pending' | 'complete' }
  | { type: 'apply_rollover'; resolved_through_day: number };

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('life_reset_cache.db').then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS cached_program_days (
          user_id TEXT NOT NULL,
          day_number INTEGER NOT NULL,
          tasks_json TEXT NOT NULL,
          day_status TEXT NOT NULL,
          PRIMARY KEY (user_id, day_number)
        );
        CREATE TABLE IF NOT EXISTS cached_progress (
          user_id TEXT PRIMARY KEY NOT NULL,
          progress_json TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS mutation_queue (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
      `);
      return db;
    });
  }
  return dbPromise;
}

/**
 * expo-sqlite's single shared connection has no built-in queueing: if two
 * callers' async functions both touch the db before either resolves (e.g.
 * the app-foreground rollover check firing again while the initial mount
 * load is still in flight), their statements interleave on the same
 * connection. That's exactly how `withTransactionAsync` calls step on each
 * other and throw "cannot start a transaction within a transaction" /
 * "cannot rollback - no transaction is active". Every exported function in
 * this module runs through this queue so only one db operation is ever
 * in flight at a time, regardless of how many callers overlap.
 */
let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(op: () => Promise<T>): Promise<T> {
  const result = queue.then(op, op);
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export function cacheProgramDays(userId: string, days: ProgramDay[]) {
  return serialized(async () => {
    const db = await getDb();
    await db.withTransactionAsync(async () => {
      for (const day of days) {
        await db.runAsync(
          `INSERT INTO cached_program_days (user_id, day_number, tasks_json, day_status)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(user_id, day_number) DO UPDATE SET tasks_json = excluded.tasks_json, day_status = excluded.day_status`,
          [userId, day.day_number, JSON.stringify(day.tasks), day.day_status]
        );
      }
    });
  });
}

export function getCachedProgramDays(userId: string): Promise<ProgramDay[]> {
  return serialized(async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<{ day_number: number; tasks_json: string; day_status: string }>(
      `SELECT day_number, tasks_json, day_status FROM cached_program_days WHERE user_id = ? ORDER BY day_number ASC`,
      [userId]
    );
    return rows.map((r) => ({
      id: `${userId}-${r.day_number}`,
      user_id: userId,
      day_number: r.day_number,
      tasks: JSON.parse(r.tasks_json),
      day_status: r.day_status as ProgramDay['day_status'],
    }));
  });
}

export function cacheProgress(userId: string, progress: Progress) {
  return serialized(async () => {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO cached_progress (user_id, progress_json) VALUES (?, ?)
       ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json`,
      [userId, JSON.stringify(progress)]
    );
  });
}

export function getCachedProgress(userId: string): Promise<Progress | null> {
  return serialized(async () => {
    const db = await getDb();
    const row = await db.getFirstAsync<{ progress_json: string }>(
      `SELECT progress_json FROM cached_progress WHERE user_id = ?`,
      [userId]
    );
    return row ? JSON.parse(row.progress_json) : null;
  });
}

export function enqueueMutation(userId: string, mutation: QueuedMutation) {
  return serialized(async () => {
    const db = await getDb();
    await db.runAsync(`INSERT INTO mutation_queue (id, user_id, payload_json, created_at) VALUES (?, ?, ?, ?)`, [
      generateId(),
      userId,
      JSON.stringify(mutation),
      new Date().toISOString(),
    ]);
  });
}

export function getQueuedMutations(userId: string): Promise<{ id: string; mutation: QueuedMutation }[]> {
  return serialized(async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<{ id: string; payload_json: string }>(
      `SELECT id, payload_json FROM mutation_queue WHERE user_id = ? ORDER BY created_at ASC`,
      [userId]
    );
    return rows.map((r) => ({ id: r.id, mutation: JSON.parse(r.payload_json) }));
  });
}

export function clearQueuedMutation(id: string) {
  return serialized(async () => {
    const db = await getDb();
    await db.runAsync(`DELETE FROM mutation_queue WHERE id = ?`, [id]);
  });
}

/**
 * Flushes every queued mutation for a user in order via `push`, removing each
 * one only after it is confirmed applied server-side. Callers must re-pull
 * authoritative server state into the cache after this resolves.
 */
export async function flushMutationQueue(userId: string, push: (mutation: QueuedMutation) => Promise<void>) {
  const queued = await getQueuedMutations(userId);
  for (const { id, mutation } of queued) {
    await push(mutation);
    await clearQueuedMutation(id);
  }
}
