/**
 * DataLake 3.0 – Login Screen
 * Industrial field-tech aesthetic: deep navy, cyan accents, monospace type
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../App';
import { Colors, Typography, Spacing, Radius } from '../theme';
import { useAppStore } from '../store/appStore';

type Props = {
  navigation: StackNavigationProp<RootStackParamList, 'Login'>;
};

export default function LoginScreen({ navigation }: Props) {
  const [employeeId, setEmployeeId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { setAuthenticated, setCurrentUser, isDbReady } = useAppStore();

  // Animations
  const logoAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const scanAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Stagger entrance animations
    Animated.sequence([
      Animated.timing(logoAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(formAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse the logo glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.12, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ])
    ).start();

    // Scan line animation
    Animated.loop(
      Animated.timing(scanAnim, {
        toValue: 1,
        duration: 2500,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const scanLineY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-80, 80],
  });

  const handleLogin = async () => {
    if (!employeeId.trim()) {
      setError('Employee ID is required');
      return;
    }
    if (!isDbReady) {
      setError('Database loading, please wait…');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // In production: validate against local DB users table
      await new Promise((r) => setTimeout(r, 800));

      setCurrentUser({
        id: employeeId.trim().toUpperCase(),
        name: 'Field Officer',
        role: 'field_staff',
      });
      setAuthenticated(true);
      navigation.replace('Dashboard');
    } catch (e) {
      setError('Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFaceLogin = () => {
    if (!isDbReady) return;
    navigation.navigate('Camera', { mode: 'authenticate' });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Background grid */}
      <View style={styles.gridOverlay} pointerEvents="none">
        {Array.from({ length: 8 }).map((_, i) => (
          <View key={i} style={[styles.gridLine, { top: `${i * 14}%` as any }]} />
        ))}
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">

          {/* Logo Block */}
          <Animated.View
            style={[
              styles.logoBlock,
              {
                opacity: logoAnim,
                transform: [
                  {
                    translateY: logoAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-30, 0],
                    }),
                  },
                ],
              },
            ]}>

            {/* Animated face scan icon */}
            <View style={styles.faceIconContainer}>
              <Animated.View style={[styles.faceIconGlow, { transform: [{ scale: pulseAnim }] }]} />
              <View style={styles.faceIconOuter}>
                <View style={styles.faceIconInner}>
                  {/* Corner brackets */}
                  <View style={[styles.corner, styles.cornerTL]} />
                  <View style={[styles.corner, styles.cornerTR]} />
                  <View style={[styles.corner, styles.cornerBL]} />
                  <View style={[styles.corner, styles.cornerBR]} />

                  {/* Scan line */}
                  <Animated.View
                    style={[
                      styles.scanLine,
                      { transform: [{ translateY: scanLineY }] },
                    ]}
                  />

                  {/* Face silhouette dots */}
                  <View style={styles.faceDot} />
                  <View style={[styles.faceDot, styles.faceDotRight]} />
                  <View style={styles.faceNoseDot} />
                  <View style={styles.faceMouthLine} />
                </View>
              </View>
            </View>

            <View style={styles.titleBlock}>
              <Text style={styles.appLabel}>DATALAKE</Text>
              <View style={styles.versionRow}>
                <View style={styles.versionBadge}>
                  <Text style={styles.versionText}>v3.0</Text>
                </View>
                <Text style={styles.appSub}>Field Authentication System</Text>
              </View>
            </View>

            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: isDbReady ? Colors.success : Colors.warning }]} />
              <Text style={styles.statusText}>
                {isDbReady ? 'OFFLINE READY' : 'INITIALIZING…'}
              </Text>
            </View>
          </Animated.View>

          {/* Form Block */}
          <Animated.View
            style={[
              styles.formBlock,
              {
                opacity: formAnim,
                transform: [
                  {
                    translateY: formAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [20, 0],
                    }),
                  },
                ],
              },
            ]}>

            <Text style={styles.sectionLabel}>// OPERATOR LOGIN</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>EMPLOYEE ID</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  value={employeeId}
                  onChangeText={setEmployeeId}
                  placeholder="e.g. DL-2024-0042"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>PIN (OPTIONAL)</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  value={pin}
                  onChangeText={setPin}
                  placeholder="4-digit PIN"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="numeric"
                  secureTextEntry
                  maxLength={4}
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
              </View>
            </View>

            {!!error && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>⚠ {error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.loginBtn}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}>
              {loading ? (
                <ActivityIndicator color={Colors.textInverse} />
              ) : (
                <Text style={styles.loginBtnText}>ACCESS SYSTEM</Text>
              )}
            </TouchableOpacity>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.faceBtn}
              onPress={handleFaceLogin}
              activeOpacity={0.85}>
              <View style={styles.faceBtnIcon}>
                <View style={[styles.corner, styles.cornerTL, styles.cornerSmall]} />
                <View style={[styles.corner, styles.cornerTR, styles.cornerSmall]} />
                <View style={[styles.corner, styles.cornerBL, styles.cornerSmall]} />
                <View style={[styles.corner, styles.cornerBR, styles.cornerSmall]} />
              </View>
              <Text style={styles.faceBtnText}>AUTHENTICATE WITH FACE</Text>
            </TouchableOpacity>

          </Animated.View>

          {/* Footer */}
          <Text style={styles.footer}>
            All data processed on-device · Zero network required
          </Text>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: Colors.divider,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },

  // ── Logo ─────────────────────────────────────────────────────────────────
  logoBlock: {
    alignItems: 'center',
    paddingTop: Spacing.xxl + 8,
    marginBottom: Spacing.xl,
  },
  faceIconContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  faceIconGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 60,
    backgroundColor: Colors.cyanGlow,
  },
  faceIconOuter: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  faceIconInner: {
    width: 70,
    height: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderColor: Colors.cyan,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 2, borderRightWidth: 2 },
  cornerSmall: { width: 10, height: 10 },

  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: Colors.scanLine,
  },
  faceDot: {
    position: 'absolute',
    top: 22,
    left: 16,
    width: 8,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.cyan,
    opacity: 0.9,
  },
  faceDotRight: { left: undefined, right: 16 },
  faceNoseDot: {
    position: 'absolute',
    top: 34,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.cyanDim,
  },
  faceMouthLine: {
    position: 'absolute',
    bottom: 18,
    width: 20,
    height: 2,
    borderRadius: 1,
    backgroundColor: Colors.cyan,
    opacity: 0.7,
  },

  titleBlock: { alignItems: 'center', marginBottom: Spacing.sm },
  appLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: 32,
    fontWeight: Typography.weight.black,
    color: Colors.cyan,
    letterSpacing: 8,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  versionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: Colors.cyanGlow,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  versionText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.cyan,
    fontWeight: Typography.weight.bold,
  },
  appSub: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.sm,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    letterSpacing: 2,
  },

  // ── Form ──────────────────────────────────────────────────────────────────
  formBlock: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  sectionLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
    marginBottom: Spacing.lg,
  },
  inputGroup: { marginBottom: Spacing.md },
  inputLabel: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textSecondary,
    letterSpacing: 2,
    marginBottom: 6,
  },
  inputWrapper: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgElevated,
  },
  input: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    color: Colors.textPrimary,
    letterSpacing: 1,
  },
  errorBanner: {
    backgroundColor: Colors.errorGlow,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.errorBorder,
    padding: Spacing.sm,
    marginBottom: Spacing.md,
  },
  errorText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.error,
  },
  loginBtn: {
    backgroundColor: Colors.cyan,
    borderRadius: Radius.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  loginBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.md,
    fontWeight: Typography.weight.bold,
    color: Colors.textInverse,
    letterSpacing: 3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.md,
    gap: Spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.divider,
  },
  dividerText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  faceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    borderRadius: Radius.md,
    paddingVertical: 14,
    backgroundColor: Colors.cyanGlow,
  },
  faceBtnIcon: {
    width: 22,
    height: 22,
    position: 'relative',
  },
  faceBtnText: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    color: Colors.cyan,
    letterSpacing: 2,
    fontWeight: Typography.weight.semibold,
  },

  footer: {
    textAlign: 'center',
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 1,
    marginTop: Spacing.md,
  },
});
