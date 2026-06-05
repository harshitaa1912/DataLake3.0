/**
 * DataLake 3.0 – Sync & Purge Screen
 * Upload pending offline records to AWS when connectivity is restored.
 * Visual progress with batch upload status and purge confirmation.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import {
  syncToAWS,
  checkConnectivity,
  SyncStatus,
  SyncResult,
} from '../utils/syncManager';
import { getUnSyncedRecords } from '../utils/database';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Sync'>;
};

interface LogEntry {
  time: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warn';
}

export default function SyncScreen({ navigation }: Props) {
  const { setOnline, incrementSynced } = useAppStore();

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('Ready to sync');
  const [currentRecord, setCurrentRecord] = useState(0);
  const [totalRecords, setTotalRecords] = useState(0);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [isOnline, setIsOnline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [checking, setChecking] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const logScrollRef = useRef<ScrollView>(null);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const time = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    setLog((prev) => [...prev.slice(-49), { time, message, type }]);
    setTimeout(() => logScrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  useEffect(() => {
    loadInitialData();
    startSpinAnimation();
  }, []);

  const startSpinAnimation = () => {
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1500,
        useNativeDriver: true,
      })
    ).start();
  };

  const loadInitialData = async () => {
    const records = await getUnSyncedRecords();
    setPendingCount(records.length);
    addLog(`Found ${records.length} unsynced record(s)`, 'info');
  };

  const handleCheckConnectivity = async () => {
    setChecking(true);
    addLog('Checking network connectivity…', 'info');
    const online = await checkConnectivity();
    setIsOnline(online);
    setOnline(online);
    setChecking(false);
    addLog(
      online ? '✓ Network available — ready to sync' : '✗ No network — still offline',
      online ? 'success' : 'warn'
    );
  };

  const handleSync = async () => {
    if (!isOnline) {
      Alert.alert(
        'No Connection',
        'Please check your network connectivity before syncing.',
        [{ text: 'OK' }]
      );
      return;
    }

    setSyncStatus('checking');
    setSyncResult(null);
    setProgress(0);
    addLog('Starting sync process…', 'info');

    try {
      const result = await syncToAWS((status, prog, msg, current, total) => {
        setSyncStatus(status);
        setProgress(prog);
        setProgressMessage(msg);
        if (current !== undefined) setCurrentRecord(current);
        if (total !== undefined) setTotalRecords(total);

        Animated.timing(progressAnim, {
          toValue: prog / 100,
          duration: 300,
          useNativeDriver: false,
        }).start();

        const logType =
          status === 'error' ? 'error'
          : status === 'done' ? 'success'
          : 'info';
        addLog(msg, logType);
      });

      setSyncResult(result);
      incrementSynced(result.uploaded);
      setPendingCount(0);
      addLog(
        `Sync complete in ${result.durationMs}ms · ${result.uploaded} uploaded · ${result.purged} purged`,
        'success'
      );
    } catch (err: any) {
      setSyncStatus('error');
      addLog(`Sync failed: ${err?.message ?? 'Unknown error'}`, 'error');
    }
  };

  const handlePurgeAll = () => {
    Alert.alert(
      'Purge All Local Data',
      'This will permanently delete ALL local attendance records (synced and unsynced). Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'PURGE ALL',
          style: 'destructive',
          onPress: async () => {
            const { purgeSyncedRecords } = await import('../utils/database');
            const count = await purgeSyncedRecords();
            addLog(`Purged ${count} records from local storage`, 'warn');
            setPendingCount(0);
          },
        },
      ]
    );
  };

  const isRunning = ['checking', 'uploading', 'purging'].includes(syncStatus);

  const spinDeg = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← BACK</Text>
          </TouchableOpacity>
          <Text style={styles.title}>DATA SYNC</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* Network Status Card */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>// NETWORK STATUS</Text>
          <View style={styles.networkRow}>
            <View style={[
              styles.networkIndicator,
              { backgroundColor: isOnline ? Colors.success : Colors.error },
            ]} />
            <Text style={[
              styles.networkStatus,
              { color: isOnline ? Colors.success : Colors.error },
            ]}>
              {isOnline ? 'ONLINE — AWS REACHABLE' : 'OFFLINE — NO CONNECTION'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.checkBtn}
            onPress={handleCheckConnectivity}
            disabled={checking}>
            <Text style={styles.checkBtnText}>
              {checking ? 'CHECKING…' : '⟳ CHECK CONNECTIVITY'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatBox
            label="PENDING"
            value={String(pendingCount)}
            color={pendingCount > 0 ? Colors.warning : Colors.textMuted}
          />
          <StatBox
            label="UPLOADED"
            value={syncResult ? String(syncResult.uploaded) : '—'}
            color={Colors.success}
          />
          <StatBox
            label="PURGED"
            value={syncResult ? String(syncResult.purged) : '—'}
            color={Colors.textSecondary}
          />
          <StatBox
            label="FAILED"
            value={syncResult ? String(syncResult.failed) : '—'}
            color={Colors.error}
          />
        </View>

        {/* Progress Card */}
        <View style={styles.card}>
          <View style={styles.progressHeader}>
            <Text style={styles.cardLabel}>// SYNC PROGRESS</Text>
            {isRunning && (
              <Animated.Text
                style={[styles.spinnerIcon, { transform: [{ rotate: spinDeg }] }]}>
                ⟳
              </Animated.Text>
            )}
          </View>

          {/* Progress bar */}
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                  backgroundColor:
                    syncStatus === 'error'
                      ? Colors.error
                      : syncStatus === 'done'
                      ? Colors.success
                      : Colors.cyan,
                },
              ]}
            />
          </View>

          <View style={styles.progressDetails}>
            <Text style={styles.progressPct}>{progress}%</Text>
            <Text style={styles.progressMsg}>{progressMessage}</Text>
          </View>

          {isRunning && totalRecords > 0 && (
            <Text style={styles.batchText}>
              Record {currentRecord}/{totalRecords}
            </Text>
          )}

          {/* Sync result summary */}
          {syncResult && syncStatus === 'done' && (
            <View style={styles.resultBanner}>
              <Text style={styles.resultBannerText}>
                ✓ Synced {syncResult.uploaded} records in{' '}
                {(syncResult.durationMs / 1000).toFixed(1)}s
              </Text>
            </View>
          )}
          {syncStatus === 'error' && (
            <View style={[styles.resultBanner, styles.resultBannerError]}>
              <Text style={[styles.resultBannerText, { color: Colors.error }]}>
                ✗ Sync failed. Check connection and retry.
              </Text>
            </View>
          )}
        </View>

        {/* Sync Action Buttons */}
        <TouchableOpacity
          style={[
            styles.syncBtn,
            {
              backgroundColor: isRunning ? Colors.bgElevated : Colors.cyan,
              opacity: isRunning ? 0.6 : 1,
            },
          ]}
          onPress={handleSync}
          disabled={isRunning}>
          <Text style={[
            styles.syncBtnText,
            { color: isRunning ? Colors.textMuted : Colors.textInverse },
          ]}>
            {isRunning ? 'SYNCING…' : `↑ SYNC ${pendingCount} RECORDS TO AWS`}
          </Text>
        </TouchableOpacity>

        {/* Danger zone */}
        <View style={styles.dangerZone}>
          <Text style={styles.dangerTitle}>// DANGER ZONE</Text>
          <Text style={styles.dangerDesc}>
            Purge all local records after confirming they've been backed up.
            This action cannot be undone.
          </Text>
          <TouchableOpacity
            style={styles.purgeBtn}
            onPress={handlePurgeAll}
            disabled={isRunning}>
            <Text style={styles.purgeBtnText}>⚠ PURGE ALL LOCAL DATA</Text>
          </TouchableOpacity>
        </View>

        {/* Activity Log */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>// ACTIVITY LOG</Text>
          <ScrollView
            ref={logScrollRef}
            style={styles.logContainer}
            nestedScrollEnabled>
            {log.length === 0 ? (
              <Text style={styles.logEmpty}>No activity yet</Text>
            ) : (
              log.map((entry, i) => (
                <View key={i} style={styles.logRow}>
                  <Text style={styles.logTime}>{entry.time}</Text>
                  <Text style={[
                    styles.logMessage,
                    entry.type === 'success' && { color: Colors.success },
                    entry.type === 'error' && { color: Colors.error },
                    entry.type === 'warn' && { color: Colors.warning },
                  ]}>
                    {entry.message}
                  </Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

function StatBox({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statBox}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, paddingBottom: Spacing.xxl, gap: Spacing.md },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  backBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  title: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.lg,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    letterSpacing: 3,
  },

  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
  },

  networkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  networkIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  networkStatus: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.semibold,
    letterSpacing: 1,
  },
  checkBtn: {
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    borderRadius: Radius.sm,
    paddingVertical: 8,
    alignItems: 'center',
  },
  checkBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.cyan,
    letterSpacing: 2,
  },

  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.black,
  },
  statLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: 2,
  },

  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spinnerIcon: {
    fontSize: 20,
    color: Colors.cyan,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.bgElevated,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  progressPct: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.black,
    color: Colors.textPrimary,
  },
  progressMsg: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    flex: 1,
    letterSpacing: 0.5,
  },
  batchText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  resultBanner: {
    backgroundColor: Colors.successGlow,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.successBorder,
    padding: Spacing.sm,
  },
  resultBannerError: {
    backgroundColor: Colors.errorGlow,
    borderColor: Colors.errorBorder,
  },
  resultBannerText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.success,
    letterSpacing: 0.5,
  },

  syncBtn: {
    borderRadius: Radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  syncBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    letterSpacing: 2,
  },

  dangerZone: {
    backgroundColor: Colors.errorGlow,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  dangerTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.error,
    letterSpacing: 2,
  },
  dangerDesc: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  purgeBtn: {
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    borderRadius: Radius.sm,
    paddingVertical: 10,
    alignItems: 'center',
  },
  purgeBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.error,
    letterSpacing: 2,
    fontWeight: Typography.weight.semibold,
  },

  logContainer: {
    maxHeight: 200,
    backgroundColor: Colors.bg,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  logEmpty: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  logRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: 4,
  },
  logTime: {
    fontFamily: Typography.fontDisplay,
    fontSize: 10,
    color: Colors.textMuted,
    width: 70,
  },
  logMessage: {
    fontFamily: Typography.fontDisplay,
    fontSize: 10,
    color: Colors.textSecondary,
    flex: 1,
    flexWrap: 'wrap',
  },
});
