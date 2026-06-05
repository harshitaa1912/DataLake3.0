/**
 * DataLake 3.0 – Camera / Face Scan Screen
 * Full-screen camera with face detection overlay, corner brackets,
 * and real-time face quality feedback (distance, alignment, lighting)
 */

import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { RNCamera } from 'react-native-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import { FaceEngine } from '../utils/faceRecognition';
import { useAppStore } from '../store/appStore';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const OVAL_W = SCREEN_W * 0.72;
const OVAL_H = OVAL_W * 1.3;

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Camera'>;
  route: RouteProp<RootStackParamList, 'Camera'>;
};

type FaceQuality = 'none' | 'too_far' | 'too_close' | 'not_centered' | 'good';

export default function CameraScreen({ navigation, route }: Props) {
  const { mode } = route.params;
  const { currentUser } = useAppStore();

  const cameraRef = useRef<RNCamera>(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceQuality, setFaceQuality] = useState<FaceQuality>('none');
  const [capturing, setCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [faceData, setFaceData] = useState<any>(null);
  const [processingTime, setProcessingTime] = useState(0);

  // Animations
  const ovalPulse = useRef(new Animated.Value(1)).current;
  const scanLine = useRef(new Animated.Value(0)).current;
  const captureFlash = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Scan line loop
    Animated.loop(
      Animated.timing(scanLine, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  // Pulse oval when face is detected
  useEffect(() => {
    if (faceQuality === 'good') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(ovalPulse, { toValue: 1.02, duration: 600, useNativeDriver: true }),
          Animated.timing(ovalPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      ).start();
    } else {
      ovalPulse.setValue(1);
    }
  }, [faceQuality]);

  const scanLineY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [-(OVAL_H / 2), OVAL_H / 2],
  });

  const ovalColor = {
    none: Colors.textMuted,
    too_far: Colors.warning,
    too_close: Colors.warning,
    not_centered: Colors.warning,
    good: Colors.success,
  }[faceQuality];

  const qualityMessage = {
    none: 'Position your face in the oval',
    too_far: 'Move closer to the camera',
    too_close: 'Move further from the camera',
    not_centered: 'Center your face in the oval',
    good: 'Hold still…',
  }[faceQuality];

  // ── Face Detection Handler ─────────────────────────────────────────────────

  const handleFacesDetected = useCallback(
    ({ faces }: { faces: any[] }) => {
      if (capturing) return;

      if (!faces || faces.length === 0) {
        setFaceDetected(false);
        setFaceQuality('none');
        setFaceData(null);
        return;
      }

      const face = faces[0];
      setFaceDetected(true);
      setFaceData(face);

      const bounds = face.bounds;
      const faceW = bounds?.size?.width ?? 0;
      const quality = evaluateFaceQuality(face, SCREEN_W, SCREEN_H);
      setFaceQuality(quality);

      // Auto-capture when quality is good
      if (quality === 'good' && !capturing) {
        startAutoCapture();
      }
    },
    [capturing]
  );

  function evaluateFaceQuality(face: any, sw: number, sh: number): FaceQuality {
    const bounds = face.bounds;
    if (!bounds) return 'none';

    const faceW = bounds.size?.width ?? 0;
    const faceH = bounds.size?.height ?? 0;
    const fx = bounds.origin?.x ?? 0;
    const fy = bounds.origin?.y ?? 0;

    const faceCenterX = fx + faceW / 2;
    const faceCenterY = fy + faceH / 2;
    const screenCenterX = sw / 2;
    const screenCenterY = sh / 2;

    const offsetX = Math.abs(faceCenterX - screenCenterX);
    const offsetY = Math.abs(faceCenterY - screenCenterY);

    const relativeSize = faceW / sw;

    if (relativeSize < 0.20) return 'too_far';
    if (relativeSize > 0.65) return 'too_close';
    if (offsetX > sw * 0.2 || offsetY > sh * 0.2) return 'not_centered';

    return 'good';
  }

  // ── Auto-capture with countdown ────────────────────────────────────────────

  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startAutoCapture = () => {
    if (capturing || countdownRef.current) return;
    setCountdown(2);
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c === null || c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          countdownRef.current = null;
          captureImage();
          return null;
        }
        return c - 1;
      });
    }, 1000);
  };

  const cancelCountdown = () => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
  };

  useEffect(() => {
    if (faceQuality !== 'good' && countdown !== null) {
      cancelCountdown();
    }
  }, [faceQuality]);

  useEffect(() => () => cancelCountdown(), []);

  // ── Capture Image ──────────────────────────────────────────────────────────

  const captureImage = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);

    // Flash effect
    Animated.sequence([
      Animated.timing(captureFlash, { toValue: 1, duration: 60, useNativeDriver: true }),
      Animated.timing(captureFlash, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();

    try {
      const t0 = Date.now();
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        base64: false,
        fixOrientation: true,
        forceUpOrientation: true,
      });

      setProcessingTime(Date.now() - t0);

      if (mode === 'authenticate') {
        // Go to liveness check
        navigation.navigate('Liveness', {
          capturedImagePath: photo.uri,
          userId: currentUser?.id ?? 'unknown',
        });
      } else {
        // Enroll mode: extract embedding and save
        navigation.navigate('Liveness', {
          capturedImagePath: photo.uri,
          userId: currentUser?.id ?? 'unknown',
        });
      }
    } catch (err) {
      console.error('Capture failed:', err);
      Alert.alert('Capture Failed', 'Please try again.');
      setCapturing(false);
    }
  };

  const handleManualCapture = () => {
    if (faceQuality !== 'good') {
      Alert.alert('Face Not Ready', qualityMessage);
      return;
    }
    captureImage();
  };

  return (
    <View style={styles.container}>
      {/* Camera */}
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

      {/* Capture Flash overlay */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: '#FFFFFF', opacity: captureFlash },
        ]}
      />

      {/* Dark vignette */}
      <View style={styles.vignette} pointerEvents="none" />

      {/* Safe area UI */}
      <SafeAreaView style={styles.overlay}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← BACK</Text>
          </TouchableOpacity>
          <View style={styles.modeBadge}>
            <Text style={styles.modeText}>
              {mode === 'authenticate' ? '⬤ AUTHENTICATION' : '⬤ ENROLLMENT'}
            </Text>
          </View>
        </View>

        {/* Center oval with scan line */}
        <View style={styles.ovalContainer}>
          <Animated.View
            style={[
              styles.ovalOuter,
              {
                borderColor: ovalColor,
                transform: [{ scale: ovalPulse }],
              },
            ]}>
            {/* Animated scan line inside oval */}
            <Animated.View
              style={[
                styles.internalScanLine,
                {
                  backgroundColor: ovalColor,
                  transform: [{ translateY: scanLineY }],
                  opacity: faceQuality === 'good' ? 0.8 : 0.3,
                },
              ]}
            />

            {/* Corner tick marks */}
            {[styles.tickTL, styles.tickTR, styles.tickBL, styles.tickBR].map((s, i) => (
              <View
                key={i}
                style={[
                  styles.tick,
                  s,
                  { borderColor: ovalColor },
                ]}
              />
            ))}
          </Animated.View>

          {/* Countdown badge */}
          {countdown !== null && (
            <View style={styles.countdownBadge}>
              <Text style={styles.countdownText}>{countdown}</Text>
            </View>
          )}
        </View>

        {/* Bottom controls */}
        <View style={styles.bottomBar}>
          {/* Quality indicator */}
          <View style={styles.qualityRow}>
            <View style={[styles.qualityDot, { backgroundColor: ovalColor }]} />
            <Text style={[styles.qualityText, { color: ovalColor }]}>
              {qualityMessage.toUpperCase()}
            </Text>
          </View>

          {/* Face metrics */}
          {faceData && (
            <View style={styles.metricsRow}>
              <MetricBadge
                label="YAW"
                value={`${(faceData.yawAngle ?? 0).toFixed(0)}°`}
                ok={Math.abs(faceData.yawAngle ?? 0) < 20}
              />
              <MetricBadge
                label="PITCH"
                value={`${(faceData.pitchAngle ?? 0).toFixed(0)}°`}
                ok={Math.abs(faceData.pitchAngle ?? 0) < 20}
              />
              <MetricBadge
                label="EYES"
                value={faceData.leftEyeOpenProbability > 0.5 ? 'OPEN' : 'CLOSED'}
                ok={faceData.leftEyeOpenProbability > 0.5}
              />
            </View>
          )}

          {/* Shutter */}
          <TouchableOpacity
            style={[
              styles.shutterBtn,
              { borderColor: ovalColor, opacity: capturing ? 0.5 : 1 },
            ]}
            onPress={handleManualCapture}
            disabled={capturing}>
            <View style={[styles.shutterInner, { backgroundColor: ovalColor }]} />
          </TouchableOpacity>

          <Text style={styles.hintText}>
            {capturing
              ? 'PROCESSING…'
              : 'AUTO-CAPTURE WHEN FACE IS ALIGNED'}
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

function MetricBadge({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <View style={[
      styles.metricBadge,
      { borderColor: ok ? Colors.success + '40' : Colors.warning + '40' },
    ]}>
      <Text style={[styles.metricLabel, { color: Colors.textMuted }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: ok ? Colors.success : Colors.warning }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  overlay: { flex: 1, justifyContent: 'space-between' },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
  },
  backBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  backText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.textSecondary,
    letterSpacing: 1,
  },
  modeBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  modeText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.cyan,
    letterSpacing: 2,
  },

  ovalContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  ovalOuter: {
    width: OVAL_W,
    height: OVAL_H,
    borderRadius: OVAL_W / 2,
    borderWidth: 2.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  internalScanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1.5,
  },
  tick: {
    position: 'absolute',
    width: 20,
    height: 20,
  },
  tickTL: { top: 10, left: 20, borderTopWidth: 2, borderLeftWidth: 2 },
  tickTR: { top: 10, right: 20, borderTopWidth: 2, borderRightWidth: 2 },
  tickBL: { bottom: 10, left: 20, borderBottomWidth: 2, borderLeftWidth: 2 },
  tickBR: { bottom: 10, right: 20, borderBottomWidth: 2, borderRightWidth: 2 },

  countdownBadge: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderWidth: 2,
    borderColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownText: {
    fontFamily: Typography.fontDisplay,
    fontSize: 28,
    fontWeight: Typography.weight.black,
    color: Colors.success,
  },

  bottomBar: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: 'rgba(5,14,26,0.85)',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  qualityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: Spacing.sm,
  },
  qualityDot: { width: 8, height: 8, borderRadius: 4 },
  qualityText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    letterSpacing: 2,
    fontWeight: Typography.weight.semibold,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  metricBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(10,22,40,0.9)',
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: 9,
    letterSpacing: 1,
  },
  metricValue: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    fontWeight: Typography.weight.bold,
    letterSpacing: 1,
  },

  shutterBtn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  shutterInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  hintText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
