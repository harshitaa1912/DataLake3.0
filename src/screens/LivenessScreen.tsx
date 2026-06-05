/**
 * DataLake 3.0 – Liveness Detection Screen
 * Presents randomized challenges (blink, smile, head turn, nod)
 * with animated progress indicators and real-time face feedback.
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import {
  livenessDetector,
  LivenessChallenge,
  LivenessState,
  FaceFrameData,
  challengeLabel,
  challengeIcon,
  passiveAntiSpoofScore,
} from '../utils/livenessDetection';
import { FaceEngine } from '../utils/faceRecognition';
import { insertAttendanceRecord } from '../utils/database';
import { useAppStore } from '../store/appStore';

const { width: SCREEN_W } = Dimensions.get('window');
const OVAL_W = SCREEN_W * 0.68;
const OVAL_H = OVAL_W * 1.28;

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Liveness'>;
  route: RouteProp<RootStackParamList, 'Liveness'>;
};

export default function LivenessScreen({ navigation, route }: Props) {
  const { capturedImagePath, userId } = route.params;
  const { currentUser, addPendingRecord } = useAppStore();

  const cameraRef = useRef<RNCamera>(null);
  const [phase, setPhase] = useState<'liveness' | 'recognizing' | 'done'>('liveness');
  const [challenges, setChallenges] = useState<LivenessChallenge[]>([]);
  const [livenessState, setLivenessState] = useState<LivenessState | null>(null);
  const [faceData, setFaceData] = useState<any>(null);
  const [antiSpoofScore, setAntiSpoofScore] = useState(0.5);

  // Animations
  const challengeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const timerAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Start liveness session
    const challengeList = livenessDetector.start(
      (state) => {
        setLivenessState(state);
        // Animate timer bar
        Animated.timing(timerAnim, {
          toValue: state.timeRemainingMs / 4000,
          duration: 100,
          useNativeDriver: false,
        }).start();
      },
      async (passed, score) => {
        if (passed) {
          await handleLivenessPassed(score);
        } else {
          navigation.replace('Result', {
            success: false,
            userId,
            message: 'Liveness check failed. Please try again.',
            timestamp: Date.now(),
          });
        }
      }
    );

    setChallenges(challengeList);
    animateIn();

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const animateIn = () => {
    challengeAnim.setValue(0);
    Animated.timing(challengeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  };

  const handleLivenessPassed = async (livenessScore: number) => {
    setPhase('recognizing');

    try {
      // Run face recognition against enrolled faces
      const matchResult = await FaceEngine.recognizeFace(faceData, capturedImagePath);

      const success = matchResult?.matched ?? false;
      const confidence = matchResult?.confidence ?? 0;
      const matchedUserId = matchResult?.userId ?? userId;
      const matchedName = matchResult?.userName ?? currentUser?.name ?? 'Unknown';

      // Build attendance record
      const record = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        userId: matchedUserId,
        userName: matchedName,
        timestamp: Date.now(),
        status: success ? ('present' as const) : ('failed' as const),
        livenessScore,
        faceMatchScore: confidence,
        imagePath: capturedImagePath,
        synced: false,
      };

      await insertAttendanceRecord(record);
      addPendingRecord(record);

      navigation.replace('Result', {
        success,
        userId: matchedUserId,
        message: success
          ? `Welcome, ${matchedName}! Attendance recorded.`
          : `Face not recognized. Score: ${(confidence * 100).toFixed(0)}%`,
        timestamp: Date.now(),
      });
    } catch (err) {
      console.error('Recognition error:', err);
      navigation.replace('Result', {
        success: false,
        userId,
        message: 'Recognition error. Please retry.',
        timestamp: Date.now(),
      });
    }
  };

  // ── Face detection handler ─────────────────────────────────────────────────

  const handleFacesDetected = useCallback(
    ({ faces }: { faces: any[] }) => {
      if (phase !== 'liveness' || !faces?.length) return;

      const face = faces[0];
      setFaceData(face);

      const frameData: FaceFrameData = {
        leftEyeOpenProbability: face.leftEyeOpenProbability ?? 0.8,
        rightEyeOpenProbability: face.rightEyeOpenProbability ?? 0.8,
        smilingProbability: face.smilingProbability ?? 0.1,
        yawAngle: face.yawAngle ?? 0,
        pitchAngle: face.pitchAngle ?? 0,
        rollAngle: face.rollAngle ?? 0,
        bounds: {
          x: face.bounds?.origin?.x ?? 0,
          y: face.bounds?.origin?.y ?? 0,
          width: face.bounds?.size?.width ?? 100,
          height: face.bounds?.size?.height ?? 100,
        },
      };

      // Update anti-spoof score
      setAntiSpoofScore(passiveAntiSpoofScore(frameData));

      // Feed to liveness detector
      livenessDetector.processFrame(frameData);
    },
    [phase]
  );

  const currentChallenge = livenessState?.currentChallenge ?? challenges[0];
  const challengeProgress = livenessState
    ? livenessState.challengeIndex / livenessState.totalChallenges
    : 0;

  return (
    <View style={styles.container}>
      {/* Camera feed */}
      <RNCamera
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        type={RNCamera.Constants.Type.front}
        flashMode={RNCamera.Constants.FlashMode.off}
        onFacesDetected={handleFacesDetected}
        faceDetectionMode={RNCamera.Constants.FaceDetection.Mode.accurate}
        faceDetectionLandmarks={RNCamera.Constants.FaceDetection.Landmarks.all}
        faceDetectionClassifications={RNCamera.Constants.FaceDetection.Classifications.all}
        captureAudio={false}
      />

      {/* Dark overlay */}
      <View style={styles.overlay} pointerEvents="none" />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>LIVENESS CHECK</Text>
          <View style={styles.antiSpoofBadge}>
            <Text style={styles.antiSpoofLabel}>ANTI-SPOOF</Text>
            <View style={styles.antiSpoofBar}>
              <View style={[
                styles.antiSpoofFill,
                { width: `${antiSpoofScore * 100}%` as any },
              ]} />
            </View>
          </View>
        </View>

        {/* Overall progress */}
        <View style={styles.overallProgress}>
          {challenges.map((c, i) => {
            const done = livenessState ? i < livenessState.challengeIndex : false;
            const active = livenessState ? i === livenessState.challengeIndex : i === 0;
            return (
              <View
                key={i}
                style={[
                  styles.progressDot,
                  done && styles.progressDotDone,
                  active && styles.progressDotActive,
                ]}>
                {done && <Text style={styles.progressDotCheck}>✓</Text>}
              </View>
            );
          })}
        </View>

        {/* Oval + challenge */}
        <View style={styles.ovalArea}>
          <Animated.View
            style={[
              styles.oval,
              {
                borderColor: phase === 'recognizing' ? Colors.cyan : Colors.success,
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />

          {/* Challenge card */}
          {phase === 'liveness' && currentChallenge && (
            <Animated.View
              style={[
                styles.challengeCard,
                {
                  opacity: challengeAnim,
                  transform: [
                    {
                      translateY: challengeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                },
              ]}>
              <Text style={styles.challengeIcon}>{challengeIcon(currentChallenge)}</Text>
              <Text style={styles.challengeText}>
                {challengeLabel(currentChallenge).toUpperCase()}
              </Text>
            </Animated.View>
          )}

          {phase === 'recognizing' && (
            <View style={styles.challengeCard}>
              <Text style={styles.challengeIcon}>⬡</Text>
              <Text style={styles.challengeText}>VERIFYING IDENTITY…</Text>
            </View>
          )}
        </View>

        {/* Timer bar */}
        {phase === 'liveness' && livenessState && (
          <View style={styles.timerContainer}>
            <Animated.View
              style={[
                styles.timerBar,
                {
                  width: timerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                  backgroundColor: livenessState.timeRemainingMs > 2000
                    ? Colors.success
                    : Colors.warning,
                },
              ]}
            />
          </View>
        )}

        {/* Face data indicators */}
        {faceData && phase === 'liveness' && (
          <View style={styles.faceIndicators}>
            <FaceIndicator
              label="LEFT EYE"
              value={faceData.leftEyeOpenProbability ?? 0.8}
              format={(v) => `${(v * 100).toFixed(0)}%`}
            />
            <FaceIndicator
              label="SMILE"
              value={faceData.smilingProbability ?? 0}
              format={(v) => `${(v * 100).toFixed(0)}%`}
            />
            <FaceIndicator
              label="YAW"
              value={Math.abs(faceData.yawAngle ?? 0) / 90}
              format={(v) => `${(v * 90).toFixed(0)}°`}
            />
          </View>
        )}

      </SafeAreaView>
    </View>
  );
}

function FaceIndicator({
  label,
  value,
  format,
}: {
  label: string;
  value: number;
  format: (v: number) => string;
}) {
  return (
    <View style={styles.faceIndicator}>
      <Text style={styles.faceIndicatorLabel}>{label}</Text>
      <View style={styles.faceIndicatorBar}>
        <View
          style={[
            styles.faceIndicatorFill,
            {
              width: `${Math.min(1, value) * 100}%` as any,
              backgroundColor: value > 0.5 ? Colors.success : Colors.cyan,
            },
          ]}
        />
      </View>
      <Text style={styles.faceIndicatorValue}>{format(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  headerTitle: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    letterSpacing: 3,
  },
  antiSpoofBadge: {
    alignItems: 'flex-end',
    gap: 3,
  },
  antiSpoofLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  antiSpoofBar: {
    width: 60,
    height: 4,
    backgroundColor: Colors.bgElevated,
    borderRadius: 2,
    overflow: 'hidden',
  },
  antiSpoofFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: 2,
  },

  overallProgress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: Spacing.md,
  },
  progressDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDotDone: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  progressDotActive: {
    borderColor: Colors.cyan,
    backgroundColor: Colors.cyanGlow,
  },
  progressDotCheck: {
    color: Colors.textInverse,
    fontSize: 12,
    fontWeight: Typography.weight.bold,
  },

  ovalArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oval: {
    width: OVAL_W,
    height: OVAL_H,
    borderRadius: OVAL_W / 2,
    borderWidth: 3,
    position: 'absolute',
  },
  challengeCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(5,14,26,0.85)',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    marginTop: OVAL_H * 0.55,
    gap: 6,
  },
  challengeIcon: {
    fontSize: 32,
  },
  challengeText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textPrimary,
    letterSpacing: 2,
    textAlign: 'center',
  },

  timerContainer: {
    height: 4,
    backgroundColor: Colors.bgElevated,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  timerBar: {
    height: '100%',
    borderRadius: 2,
  },

  faceIndicators: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingBottom: Spacing.md,
    backgroundColor: 'rgba(5,14,26,0.75)',
    borderRadius: Radius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  faceIndicator: { flex: 1, gap: 3 },
  faceIndicatorLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    color: Colors.textMuted,
    letterSpacing: 1,
  },
  faceIndicatorBar: {
    height: 3,
    backgroundColor: Colors.bgElevated,
    borderRadius: 2,
    overflow: 'hidden',
  },
  faceIndicatorFill: {
    height: '100%',
    borderRadius: 2,
  },
  faceIndicatorValue: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    color: Colors.textSecondary,
  },
});
