/**
 * DataLake 3.0 – Global App State (Zustand)
 */

import { create } from 'zustand';

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  timestamp: number;
  status: 'present' | 'failed';
  livenessScore: number;
  faceMatchScore: number;
  imagePath: string;
  synced: boolean;
  location?: { lat: number; lng: number };
}

interface AppState {
  // Auth
  isAuthenticated: boolean;
  currentUser: { id: string; name: string; role: string } | null;

  // DB
  isDbReady: boolean;

  // Network
  isOnline: boolean;

  // Pending sync records
  pendingRecords: AttendanceRecord[];
  totalSynced: number;

  // Actions
  setAuthenticated: (val: boolean) => void;
  setCurrentUser: (user: AppState['currentUser']) => void;
  setDbReady: (val: boolean) => void;
  setOnline: (val: boolean) => void;
  addPendingRecord: (record: AttendanceRecord) => void;
  markRecordSynced: (id: string) => void;
  clearSyncedRecords: () => void;
  incrementSynced: (count: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isAuthenticated: false,
  currentUser: null,
  isDbReady: false,
  isOnline: false,
  pendingRecords: [],
  totalSynced: 0,

  setAuthenticated: (val) => set({ isAuthenticated: val }),
  setCurrentUser: (user) => set({ currentUser: user }),
  setDbReady: (val) => set({ isDbReady: val }),
  setOnline: (val) => set({ isOnline: val }),

  addPendingRecord: (record) =>
    set((state) => ({
      pendingRecords: [...state.pendingRecords, record],
    })),

  markRecordSynced: (id) =>
    set((state) => ({
      pendingRecords: state.pendingRecords.map((r) =>
        r.id === id ? { ...r, synced: true } : r
      ),
    })),

  clearSyncedRecords: () =>
    set((state) => ({
      pendingRecords: state.pendingRecords.filter((r) => !r.synced),
    })),

  incrementSynced: (count) =>
    set((state) => ({ totalSynced: state.totalSynced + count })),
}));
