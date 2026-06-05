/**
 * DataLake 3.0 – Dashboard Screen
 * Overview of today's attendance, sync status, quick-action cards
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import { useAppStore } from '../store/appStore';
import {
  getTodaysAttendanceCount,
  getUnSyncedRecords,
  getRecentRecords,
} from '../utils/database';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Dashboard'>;
};

interface Stats {
  todayCount: number;
  pendingSync: number;
  totalRecords: number;
}

export default function DashboardScreen({ navigation }: Props) {
  const { currentUser, setAuthenticated, isOnline } = useAppStore();
  const [stats, setStats] = useState<Stats>({ todayCount: 0, pendingSync: 0, totalRecords: 0 });
  const [recentRecords, setRecentRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  const loadStats = useCallback(async () => {
    try {
      const [today, unsyncedList, recent] = await Promise.all([
        getTodaysAttendanceCount(),
        getUnSyncedRecords(),
        getRecentRecords(5),
      ]);
      setStats({
        todayCount: today,
        pendingSync: unsyncedList.length,
        totalRecords: recent.length,
      });
      setRecentRecords(recent);
    } catch (e) {
      console.error('Stats load failed:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    const unsubscribe = navigation.addListener('focus', loadStats);
    return unsubscribe;
  }, [navigation, loadStats]);

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  const handleLogout = () => {
    setAuthenticated(false);
    navigation.replace('Login');
  };

  return (
    <SafeAreaView style={styles.container}>
      <Animated.ScrollView
        contentContainerStyle={styles.scroll}
        style={{ opacity: fadeAnim }}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {currentUser?.name?.toUpperCase() ?? 'OPERATOR'}
            </Text>
            <Text style={styles.employeeId}>ID: {currentUser?.id}</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>EXIT</Text>
          </TouchableOpacity>
        </View>

        {/* Time / Date + Network Status */}
        <View style={styles.timeCard}>
          <View>
            <Text style={styles.timeText}>{timeStr}</Text>
            <Text style={styles.dateText}>{dateStr}</Text>
          </View>
          <View style={styles.networkBadge}>
            <View style={[
              styles.networkDot,
              { backgroundColor: isOnline ? Colors.success : Colors.error },
            ]} />
            <Text style={[
              styles.networkText,
              { color: isOnline ? Colors.success : Colors.error },
            ]}>
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard
            label="TODAY"
            value={loading ? '—' : String(stats.todayCount)}
            sub="Authenticated"
            color={Colors.cyan}
          />
          <StatCard
            label="PENDING"
            value={loading ? '—' : String(stats.pendingSync)}
            sub="Unsynced"
            color={stats.pendingSync > 0 ? Colors.warning : Colors.success}
          />
          <StatCard
            label="DEVICE"
            value="OK"
            sub="Offline Mode"
            color={Colors.success}
          />
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>// QUICK ACTIONS</Text>
        <View style={styles.actionsGrid}>
          <ActionCard
            icon="▶"
            title="MARK ATTENDANCE"
            sub="Scan face to authenticate"
            color={Colors.cyan}
            onPress={() => navigation.navigate('Camera', { mode: 'authenticate' })}
          />
          <ActionCard
            icon="+"
            title="ENROLL FACE"
            sub="Register new field staff"
            color={Colors.success}
            onPress={() => navigation.navigate('Camera', { mode: 'register' })}
          />
          <ActionCard
            icon="↑"
            title="SYNC DATA"
            sub={`${stats.pendingSync} records pending`}
            color={stats.pendingSync > 0 ? Colors.warning : Colors.textMuted}
            onPress={() => navigation.navigate('Sync')}
          />
        </View>

        {/* Recent Activity */}
        <Text style={styles.sectionTitle}>// RECENT ACTIVITY</Text>
        <View style={styles.activityList}>
          {recentRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No activity recorded today</Text>
            </View>
          ) : (
            recentRecords.map((record) => (
              <ActivityRow key={record.id} record={record} />
            ))
          )}
        </View>

      </Animated.ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ label, value, sub, color }: {
  label: string; value: string; sub: string; color: string;
}) {
  return (
    <View style={[styles.statCard, { borderColor: color + '33' }]}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statSub}>{sub}</Text>
    </View>
  );
}

function ActionCard({ icon, title, sub, color, onPress }: {
  icon: string; title: string; sub: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.actionCard, { borderColor: color + '40' }]}
      onPress={onPress}
      activeOpacity={0.8}>
      <View style={[styles.actionIcon, { backgroundColor: color + '20' }]}>
        <Text style={[styles.actionIconText, { color }]}>{icon}</Text>
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSub}>{sub}</Text>
    </TouchableOpacity>
  );
}

function ActivityRow({ record }: { record: any }) {
  const isSuccess = record.status === 'present';
  const time = new Date(record.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit',
  });
  return (
    <View style={styles.activityRow}>
      <View style={[
        styles.activityDot,
        { backgroundColor: isSuccess ? Colors.success : Colors.error },
      ]} />
      <View style={{ flex: 1 }}>
        <Text style={styles.activityName}>{record.user_name ?? 'Unknown'}</Text>
        <Text style={styles.activityTime}>{time} · Score: {(record.face_match_score * 100).toFixed(0)}%</Text>
      </View>
      <View style={[
        styles.activityBadge,
        { backgroundColor: isSuccess ? Colors.successGlow : Colors.errorGlow },
      ]}>
        <Text style={[
          styles.activityBadgeText,
          { color: isSuccess ? Colors.success : Colors.error },
        ]}>
          {isSuccess ? 'OK' : 'FAIL'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scroll: { padding: Spacing.lg, paddingBottom: Spacing.xxl },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  greeting: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xl,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    letterSpacing: 2,
  },
  employeeId: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginTop: 2,
  },
  logoutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
  },
  logoutText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
  },

  timeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  timeText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
  },
  dateText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.full,
  },
  networkDot: { width: 6, height: 6, borderRadius: 3 },
  networkText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    letterSpacing: 2,
    fontWeight: Typography.weight.bold,
  },

  statsRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.lg },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statValue: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.black,
  },
  statLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginTop: 2,
  },
  statSub: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    color: Colors.textMuted,
    marginTop: 2,
  },

  sectionTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: Spacing.sm,
  },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  actionCard: {
    flex: 1,
    minWidth: '44%',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  actionIconText: { fontSize: 16, fontWeight: Typography.weight.bold },
  actionTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    letterSpacing: 1,
  },
  actionSub: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 4,
  },

  activityList: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  emptyState: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textMuted,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    gap: Spacing.sm,
  },
  activityDot: { width: 8, height: 8, borderRadius: 4 },
  activityName: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textPrimary,
    fontWeight: Typography.weight.medium,
  },
  activityTime: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  activityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  activityBadgeText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.bold,
    letterSpacing: 1,
  },
});
