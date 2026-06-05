/**
 * DataLake 3.0 – Result Screen
 * Animated success / failure display with score breakdown and next actions
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Result'>;
  route: RouteProp<RootStackParamList, 'Result'>;
};

const { width: SCREEN_W } = Dimensions.get('window');

export default function ResultScreen({ navigation, route }: Props) {
  const { success, userId, message, timestamp } = route.params;
  const { pendingRecords } = useAppStore();

  // Find matching record for score details
  const record = pendingRecords.find((r) => r.userId === userId);

  const color = success ? Colors.success : Colors.error;
  const glowColor = success ? Colors.successGlow : Colors.errorGlow;

  // Animations
  const circleScale = useRef(new Animated.Value(0)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    // Entrance sequence
    Animated.sequence([
      Animated.spring(circleScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(checkAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(contentAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Glow pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.5, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    // Auto-navigate to dashboard after success
    if (success) {
      const timer = setTimeout(() => {
        navigation.replace('Dashboard');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, []);

  const formattedTime = new Date(timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  });
  const formattedDate = new Date(timestamp).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Background radial glow */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glowBg,
          {
            backgroundColor: glowColor,
            opacity: glowAnim,
          },
        ]}
      />

      {/* Horizontal scan lines bg */}
      <View style={styles.scanBg} pointerEvents="none">
        {Array.from({ length: 20 }).map((_, i) => (
          <View key={i} style={styles.scanBgLine} />
        ))}
      </View>

      <View style={styles.content}>

        {/* Result circle */}
        <Animated.View
          style={[
            styles.resultCircleWrapper,
            { transform: [{ scale: circleScale }] },
          ]}>
          <View style={[styles.resultCircleOuter, { borderColor: color + '40' }]}>
            <View style={[styles.resultCircleMid, { borderColor: color + '70' }]}>
              <View style={[styles.resultCircleInner, { borderColor: color, backgroundColor: glowColor }]}>
                <Animated.Text
                  style={[
                    styles.resultIcon,
                    {
                      color,
                      opacity: checkAnim,
                      transform: [{ scale: checkAnim }],
                    },
                  ]}>
                  {success ? '✓' : '✗'}
                </Animated.Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Result label */}
        <Animated.View style={{ opacity: contentAnim, alignItems: 'center' }}>
          <Text style={[styles.resultLabel, { color }]}>
            {success ? 'AUTHENTICATED' : 'ACCESS DENIED'}
          </Text>
          <Text style={styles.resultMessage}>{message}</Text>

          {/* Timestamp */}
          <View style={styles.timestampRow}>
            <Text style={styles.timestampText}>{formattedDate}</Text>
            <View style={styles.timestampDot} />
            <Text style={styles.timestampText}>{formattedTime}</Text>
          </View>

          {/* Score breakdown */}
          {record && (
            <View style={styles.scoreCard}>
              <Text style={styles.scoreCardTitle}>// VERIFICATION SCORES</Text>
              <ScoreRow
                label="FACE MATCH"
                score={record.faceMatchScore}
                threshold={0.72}
              />
              <ScoreRow
                label="LIVENESS"
                score={record.livenessScore}
                threshold={0.5}
              />
              <View style={styles.scoreDivider} />
              <ScoreRow
                label="OVERALL"
                score={(record.faceMatchScore + record.livenessScore) / 2}
                threshold={0.6}
                bold
              />
            </View>
          )}

          {/* Sync indicator */}
          <View style={styles.syncBadge}>
            <View style={styles.syncDot} />
            <Text style={styles.syncText}>
              Saved locally · Will sync when online
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => navigation.replace('Dashboard')}>
              <Text style={styles.primaryBtnText}>→ DASHBOARD</Text>
            </TouchableOpacity>

            {!success && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => navigation.replace('Camera', { mode: 'authenticate' })}>
                <Text style={styles.secondaryBtnText}>↺ TRY AGAIN</Text>
              </TouchableOpacity>
            )}
          </View>

          {success && (
            <Text style={styles.autoRedirect}>
              Auto-redirecting in 4 seconds…
            </Text>
          )}
        </Animated.View>

      </View>
    </SafeAreaView>
  );
}

function ScoreRow({
  label,
  score,
  threshold,
  bold,
}: {
  label: string;
  score: number;
  threshold: number;
  bold?: boolean;
}) {
  const passed = score >= threshold;
  const color = passed ? Colors.success : Colors.error;
  const pct = Math.round(score * 100);

  return (
    <View style={styles.scoreRow}>
      <Text style={[styles.scoreLabel, bold && styles.scoreLabelBold]}>
        {label}
      </Text>
      <View style={styles.scoreBarTrack}>
        <View
          style={[
            styles.scoreBarFill,
            {
              width: `${pct}%` as any,
              backgroundColor: color,
            },
          ]}
        />
      </View>
      <Text style={[styles.scoreValue, { color }, bold && styles.scoreValueBold]}>
        {pct}%
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  glowBg: {
    position: 'absolute',
    top: '15%',
    alignSelf: 'center',
    width: SCREEN_W * 1.2,
    height: SCREEN_W * 1.2,
    borderRadius: SCREEN_W * 0.6,
    opacity: 0.08,
  },
  scanBg: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-evenly',
    opacity: 0.03,
  },
  scanBgLine: {
    height: 1,
    backgroundColor: Colors.cyan,
  },

  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },

  resultCircleWrapper: {
    marginBottom: Spacing.sm,
  },
  resultCircleOuter: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCircleMid: {
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCircleInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIcon: {
    fontSize: 44,
    fontWeight: Typography.weight.black,
  },

  resultLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xxl,
    fontWeight: Typography.weight.black,
    letterSpacing: 4,
    marginBottom: Spacing.xs,
  },
  resultMessage: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },

  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  timestampText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  timestampDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.textMuted,
  },

  scoreCard: {
    width: '100%',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  scoreCardTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: Spacing.xs,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  scoreLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    width: 90,
    letterSpacing: 1,
  },
  scoreLabelBold: {
    color: Colors.textPrimary,
    fontWeight: Typography.weight.bold,
  },
  scoreBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.bgElevated,
    borderRadius: 3,
    overflow: 'hidden',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  scoreValue: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    width: 38,
    textAlign: 'right',
  },
  scoreValueBold: {
    fontWeight: Typography.weight.bold,
  },
  scoreDivider: {
    height: 1,
    backgroundColor: Colors.divider,
  },

  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.sm,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.warning,
  },
  syncText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },

  actions: {
    width: '100%',
    gap: Spacing.sm,
  },
  primaryBtn: {
    backgroundColor: Colors.cyan,
    borderRadius: Radius.md,
    paddingVertical: 15,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textInverse,
    letterSpacing: 3,
  },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    borderRadius: Radius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.cyan,
    letterSpacing: 3,
  },

  autoRedirect: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
