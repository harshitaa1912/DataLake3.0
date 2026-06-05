/**
 * DataLake 3.0 – Offline SQLite Database
 * Stores enrolled faces, attendance records, and sync queue locally.
 */

import SQLite from 'react-native-sqlite-storage';
import { AttendanceRecord } from '../store/appStore';

SQLite.enablePromise(true);

let db: SQLite.SQLiteDatabase | null = null;

export async function initDatabase(): Promise<void> {
  db = await SQLite.openDatabase({
    name: 'datalake3.db',
    location: 'default',
  });

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'field_staff',
      employee_id TEXT UNIQUE,
      department TEXT,
      face_embedding BLOB,
      face_image_path TEXT,
      enrolled_at INTEGER,
      is_active INTEGER DEFAULT 1
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS attendance_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT,
      timestamp INTEGER NOT NULL,
      status TEXT NOT NULL,
      liveness_score REAL DEFAULT 0,
      face_match_score REAL DEFAULT 0,
      image_path TEXT,
      synced INTEGER DEFAULT 0,
      sync_attempted_at INTEGER,
      latitude REAL,
      longitude REAL,
      device_id TEXT,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  await db.executeSql(`
    CREATE TABLE IF NOT EXISTS face_templates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      embedding BLOB NOT NULL,
      created_at INTEGER,
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_attendance_synced
    ON attendance_records(synced);
  `);

  await db.executeSql(`
    CREATE INDEX IF NOT EXISTS idx_attendance_timestamp
    ON attendance_records(timestamp DESC);
  `);
}

function getDb(): SQLite.SQLiteDatabase {
  if (!db) throw new Error('Database not initialized');
  return db;
}

// ─── Users ──────────────────────────────────────────────────────────────────

export async function insertUser(user: {
  id: string;
  name: string;
  role?: string;
  employeeId?: string;
  department?: string;
  faceEmbedding?: number[];
  faceImagePath?: string;
}): Promise<void> {
  const embeddingBlob = user.faceEmbedding
    ? JSON.stringify(user.faceEmbedding)
    : null;

  await getDb().executeSql(
    `INSERT OR REPLACE INTO users
     (id, name, role, employee_id, department, face_embedding, face_image_path, enrolled_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.name,
      user.role ?? 'field_staff',
      user.employeeId ?? null,
      user.department ?? null,
      embeddingBlob,
      user.faceImagePath ?? null,
      Date.now(),
    ]
  );
}

export async function getAllUsers(): Promise<any[]> {
  const [result] = await getDb().executeSql(
    'SELECT * FROM users WHERE is_active = 1'
  );
  const rows: any[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
}

export async function getUserById(id: string): Promise<any | null> {
  const [result] = await getDb().executeSql(
    'SELECT * FROM users WHERE id = ?',
    [id]
  );
  return result.rows.length > 0 ? result.rows.item(0) : null;
}

export async function updateUserEmbedding(
  userId: string,
  embedding: number[]
): Promise<void> {
  await getDb().executeSql(
    'UPDATE users SET face_embedding = ? WHERE id = ?',
    [JSON.stringify(embedding), userId]
  );
}

// ─── Attendance Records ──────────────────────────────────────────────────────

export async function insertAttendanceRecord(
  record: AttendanceRecord
): Promise<void> {
  await getDb().executeSql(
    `INSERT INTO attendance_records
     (id, user_id, user_name, timestamp, status, liveness_score,
      face_match_score, image_path, synced, latitude, longitude, device_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.userId,
      record.userName,
      record.timestamp,
      record.status,
      record.livenessScore,
      record.faceMatchScore,
      record.imagePath,
      record.synced ? 1 : 0,
      record.location?.lat ?? null,
      record.location?.lng ?? null,
      null,
    ]
  );
}

export async function getUnSyncedRecords(): Promise<AttendanceRecord[]> {
  const [result] = await getDb().executeSql(
    'SELECT * FROM attendance_records WHERE synced = 0 ORDER BY timestamp ASC'
  );
  const rows: AttendanceRecord[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    const r = result.rows.item(i);
    rows.push({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      timestamp: r.timestamp,
      status: r.status,
      livenessScore: r.liveness_score,
      faceMatchScore: r.face_match_score,
      imagePath: r.image_path,
      synced: r.synced === 1,
      location: r.latitude ? { lat: r.latitude, lng: r.longitude } : undefined,
    });
  }
  return rows;
}

export async function markAsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const placeholders = ids.map(() => '?').join(',');
  await getDb().executeSql(
    `UPDATE attendance_records
     SET synced = 1, sync_attempted_at = ?
     WHERE id IN (${placeholders})`,
    [Date.now(), ...ids]
  );
}

export async function purgeSyncedRecords(): Promise<number> {
  const [result] = await getDb().executeSql(
    'DELETE FROM attendance_records WHERE synced = 1'
  );
  return result.rowsAffected;
}

export async function getTodaysAttendanceCount(): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [result] = await getDb().executeSql(
    'SELECT COUNT(*) as count FROM attendance_records WHERE timestamp >= ? AND status = ?',
    [startOfDay.getTime(), 'present']
  );
  return result.rows.item(0).count;
}

export async function getRecentRecords(limit = 10): Promise<any[]> {
  const [result] = await getDb().executeSql(
    'SELECT * FROM attendance_records ORDER BY timestamp DESC LIMIT ?',
    [limit]
  );
  const rows: any[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    rows.push(result.rows.item(i));
  }
  return rows;
}
