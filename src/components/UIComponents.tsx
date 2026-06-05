/**
 * DataLake 3.0 – Shared UI Components
 * All reusable building blocks used across multiple screens.
 */

import React, { useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Colors, Typography, Spacing, Radius, Shadow } from '../theme';

// ─── CyberButton ─────────────────────────────────────────────────────────────

interface CyberButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: string;
}

export function CyberButton({
  label,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  style,
  icon,
}: CyberButtonProps) {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () =>
    Animated.timing(pressAnim, { toValue: 0.97, duration: 80, useNativeDriver: true }).start();
  const onPressOut = () =>
    Animated.timing(pressAnim, { toValue: 1, duration: 80, useNativeDriver: true }).start();

  const bgColor =
    variant === 'primary' ? Colors.cyan
    : variant === 'secondary' ? 'transparent'
    : variant === 'danger' ? 'transparent'
    : 'transparent';

  const borderColor =
    variant === 'primary' ? Colors.cyan
    : variant === 'secondary' ? Colors.cyanBorder
    : variant === 'danger' ? Colors.errorBorder
    : Colors.border;

  const textColor =
    variant === 'primary' ? Colors.textInverse
    : variant === 'secondary' ? Colors.cyan
    : variant === 'danger' ? Colors.error
    : Colors.textSecondary;

  return (
    <Animated.View style={[{ transform: [{ scale: pressAnim }] }, style]}>
      <TouchableOpacity
        style={[
          btnStyles.base,
          { backgroundColor: bgColor, borderColor, opacity: disabled ? 0.5 : 1 },
          variant === 'primary' && Shadow.cyan,
        ]}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        disabled={disabled || loading}
        activeOpacity={1}>
        {loading ? (
          <ActivityIndicator color={textColor} size="small" />
        ) : (
          <View style={btnStyles.inner}>
            {icon && <Text style={[btnStyles.icon, { color: textColor }]}>{icon}</Text>}
            <Text style={[btnStyles.text, { color: textColor }]}>{label}</Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const btnStyles = StyleSheet.create({
  base: {
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  icon: { fontSize: 16 },
  text: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.sm,
    fontWeight: Typography.weight.bold,
    letterSpacing: 2.5,
  },
});

// ─── StatusChip ──────────────────────────────────────────────────────────────

interface StatusChipProps {
  label: string;
  status: 'online' | 'offline' | 'syncing' | 'ok' | 'error' | 'warn';
}

export function StatusChip({ label, status }: StatusChipProps) {
  const color =
    status === 'online' || status === 'ok' ? Colors.success
    : status === 'error' ? Colors.error
    : status === 'syncing' ? Colors.cyan
    : status === 'warn' ? Colors.warning
    : Colors.textMuted;

  return (
    <View style={[chipStyles.chip, { borderColor: color + '50', backgroundColor: color + '15' }]}>
      <View style={[chipStyles.dot, { backgroundColor: color }]} />
      <Text style={[chipStyles.text, { color }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: {
    fontFamily: Typography.fontDisplay,
    fontSize: 10,
    letterSpacing: 1.5,
    fontWeight: Typography.weight.semibold,
  },
});

// ─── ScanCorners ─────────────────────────────────────────────────────────────
// The iconic four-corner bracket that frames a scan target

interface ScanCornersProps {
  size?: number;
  color?: string;
  thickness?: number;
  cornerLength?: number;
  style?: ViewStyle;
}

export function ScanCorners({
  size = 200,
  color = Colors.cyan,
  thickness = 2.5,
  cornerLength = 24,
  style,
}: ScanCornersProps) {
  return (
    <View style={[{ width: size, height: size }, style]}>
      {/* Top-left */}
      <View style={[
        scanStyles.corner,
        {
          top: 0, left: 0,
          borderTopWidth: thickness, borderLeftWidth: thickness,
          borderColor: color, width: cornerLength, height: cornerLength,
        },
      ]} />
      {/* Top-right */}
      <View style={[
        scanStyles.corner,
        {
          top: 0, right: 0,
          borderTopWidth: thickness, borderRightWidth: thickness,
          borderColor: color, width: cornerLength, height: cornerLength,
        },
      ]} />
      {/* Bottom-left */}
      <View style={[
        scanStyles.corner,
        {
          bottom: 0, left: 0,
          borderBottomWidth: thickness, borderLeftWidth: thickness,
          borderColor: color, width: cornerLength, height: cornerLength,
        },
      ]} />
      {/* Bottom-right */}
      <View style={[
        scanStyles.corner,
        {
          bottom: 0, right: 0,
          borderBottomWidth: thickness, borderRightWidth: thickness,
          borderColor: color, width: cornerLength, height: cornerLength,
        },
      ]} />
    </View>
  );
}

const scanStyles = StyleSheet.create({
  corner: { position: 'absolute' },
});

// ─── MonoText ─────────────────────────────────────────────────────────────────

interface MonoTextProps {
  children: string;
  size?: number;
  color?: string;
  style?: TextStyle;
  letterSpacing?: number;
}

export function MonoText({
  children,
  size = Typography.size.base,
  color = Colors.textPrimary,
  style,
  letterSpacing = 1,
}: MonoTextProps) {
  return (
    <Text
      style={[
        {
          fontFamily: Typography.fontDisplay,
          fontSize: size,
          color,
          letterSpacing,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

// ─── Card ────────────────────────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  glowColor?: string;
  padding?: number;
}

export function Card({ children, style, glowColor, padding = Spacing.md }: CardProps) {
  return (
    <View
      style={[
        cardStyles.card,
        { padding },
        glowColor && {
          borderColor: glowColor + '40',
          shadowColor: glowColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
          elevation: 4,
        },
        style,
      ]}>
      {children}
    </View>
  );
}

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
});

// ─── PulsingDot ───────────────────────────────────────────────────────────────

interface PulsingDotProps {
  color?: string;
  size?: number;
}

export function PulsingDot({ color = Colors.success, size = 10 }: PulsingDotProps) {
  const anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1.8, duration: 900, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: anim.interpolate({ inputRange: [1, 1.8], outputRange: [0.4, 0] }),
          transform: [{ scale: anim }],
        }}
      />
      <View style={{ width: size * 0.55, height: size * 0.55, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

// ─── SectionHeader ────────────────────────────────────────────────────────────

export function SectionHeader({ label, action, onAction }: {
  label: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={secStyles.row}>
      <Text style={secStyles.label}>{label}</Text>
      {action && (
        <TouchableOpacity onPress={onAction}>
          <Text style={secStyles.action}>{action}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const secStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  label: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.textMuted,
    letterSpacing: 2,
  },
  action: {
    fontFamily: Typography.fontDisplay,
    fontSize: Typography.size.xs,
    color: Colors.cyan,
    letterSpacing: 1,
  },
});
