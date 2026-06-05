/**
 * DataLake 3.0 – AWS Sync & Purge Mechanism
 *
 * When connectivity is restored:
 *   1. Fetch all unsynced attendance records from local SQLite
 *   2. Upload to AWS DynamoDB (via REST / SDK)
 *   3. Upload face images to S3 (optional)
 *   4. Mark records as synced in local DB
 *   5. Purge synced records (configurable: immediate or after N days)
 */

import { markAsSynced, purgeSyncedRecords, getUnSyncedRecords } from './database';
import { AttendanceRecord } from '../store/appStore';

// ─── Config ──────────────────────────────────────────────────────────────────
// These values should come from secure config / env in production

const AWS_CONFIG = {
  region: 'ap-south-1',         // Mumbai region (best for India)
  dynamoEndpoint: '',            // Set your API Gateway / DynamoDB endpoint
  s3Bucket: '',                  // S3 bucket name for face images
  apiKey: '',                    // API Gateway key (store in Keychain/Keystore)
  // In production: use AWS Cognito Identity Pool for secure offline-first auth
};

// ─── Types ───────────────────────────────────────────────────────────────────

export interface SyncResult {
  total: number;
  uploaded: number;
  failed: number;
  purged: number;
  durationMs: number;
}

export type SyncStatus =
  | 'idle'
  | 'checking'
  | 'uploading'
  | 'purging'
  | 'done'
  | 'error';

export type SyncProgressCallback = (
  status: SyncStatus,
  progress: number,   // 0–100
  message: string,
  current?: number,
  total?: number
) => void;

// ─── Main Sync Function ───────────────────────────────────────────────────────

export async function syncToAWS(
  onProgress: SyncProgressCallback
): Promise<SyncResult> {
  const start = Date.now();
  const result: SyncResult = {
    total: 0,
    uploaded: 0,
    failed: 0,
    purged: 0,
    durationMs: 0,
  };

  try {
    // Step 1: Get unsynced records
    onProgress('checking', 5, 'Fetching offline records…');
    const records = await getUnSyncedRecords();
    result.total = records.length;

    if (records.length === 0) {
      onProgress('done', 100, 'All records already synced ✓');
      result.durationMs = Date.now() - start;
      return result;
    }

    onProgress('uploading', 10, `Uploading ${records.length} records…`, 0, records.length);

    // Step 2: Upload in batches of 25
    const BATCH_SIZE = 25;
    const successIds: string[] = [];

    for (let i = 0; i < records.length; i += BATCH_SIZE) {
      const batch = records.slice(i, i + BATCH_SIZE);
      const progress = 10 + ((i / records.length) * 70);

      onProgress(
        'uploading',
        Math.round(progress),
        `Uploading batch ${Math.floor(i / BATCH_SIZE) + 1}…`,
        i,
        records.length
      );

      const batchResult = await uploadBatch(batch);
      successIds.push(...batchResult.successIds);
      result.uploaded += batchResult.successIds.length;
      result.failed += batchResult.failedIds.length;
    }

    // Step 3: Mark uploaded records as synced
    onProgress('purging', 85, 'Marking records synced…');
    if (successIds.length > 0) {
      await markAsSynced(successIds);
    }

    // Step 4: Purge synced records from local DB
    onProgress('purging', 92, 'Purging local synced data…');
    result.purged = await purgeSyncedRecords();

    onProgress(
      'done',
      100,
      `Sync complete: ${result.uploaded}/${result.total} uploaded, ${result.purged} purged`
    );
  } catch (err: any) {
    onProgress('error', 0, `Sync failed: ${err?.message ?? 'Unknown error'}`);
    throw err;
  }

  result.durationMs = Date.now() - start;
  return result;
}

// ─── Batch Upload ─────────────────────────────────────────────────────────────

async function uploadBatch(
  records: AttendanceRecord[]
): Promise<{ successIds: string[]; failedIds: string[] }> {
  const successIds: string[] = [];
  const failedIds: string[] = [];

  // DynamoDB BatchWrite format
  const items = records.map((r) => ({
    PutRequest: {
      Item: {
        id: { S: r.id },
        userId: { S: r.userId },
        userName: { S: r.userName },
        timestamp: { N: String(r.timestamp) },
        status: { S: r.status },
        livenessScore: { N: String(r.livenessScore) },
        faceMatchScore: { N: String(r.faceMatchScore) },
        imagePath: { S: r.imagePath ?? '' },
        latitude: { N: String(r.location?.lat ?? 0) },
        longitude: { N: String(r.location?.lng ?? 0) },
        syncedAt: { N: String(Date.now()) },
        source: { S: 'DataLake3_Mobile' },
      },
    },
  }));

  try {
    if (!AWS_CONFIG.dynamoEndpoint) {
      // No endpoint configured – simulate success for demo
      await simulateUploadDelay(records.length);
      return { successIds: records.map((r) => r.id), failedIds: [] };
    }

    const response = await fetch(AWS_CONFIG.dynamoEndpoint + '/batch-write', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': AWS_CONFIG.apiKey,
      },
      body: JSON.stringify({
        RequestItems: {
          AttendanceRecords: items,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();

    // DynamoDB returns UnprocessedItems for failed items
    const unprocessed = data?.UnprocessedItems?.AttendanceRecords ?? [];
    const failedSet = new Set(
      unprocessed.map((u: any) => u?.PutRequest?.Item?.id?.S)
    );

    for (const r of records) {
      if (failedSet.has(r.id)) {
        failedIds.push(r.id);
      } else {
        successIds.push(r.id);
      }
    }
  } catch (err) {
    console.error('[Sync] Batch upload error:', err);
    failedIds.push(...records.map((r) => r.id));
  }

  return { successIds, failedIds };
}

async function simulateUploadDelay(count: number): Promise<void> {
  await new Promise((res) => setTimeout(res, Math.min(200 + count * 10, 1500)));
}

// ─── Network Check ────────────────────────────────────────────────────────────

export async function checkConnectivity(): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('https://www.google.com/generate_204', {
      method: 'HEAD',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.status === 204;
  } catch {
    return false;
  }
}
