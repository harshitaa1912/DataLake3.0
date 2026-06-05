/**
 * DataLake 3.0 – usePermissions Hook
 * Handles camera + location permission requests on both platforms.
 */

import { useEffect, useState, useCallback } from 'react';
import { Platform, Alert, Linking } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  Permission,
} from 'react-native-permissions';

export type PermissionStatus = 'unknown' | 'granted' | 'denied' | 'blocked';

interface PermissionsState {
  camera: PermissionStatus;
  location: PermissionStatus;
  allGranted: boolean;
  requesting: boolean;
  requestAll: () => Promise<void>;
  openSettings: () => void;
}

const CAMERA_PERMISSION: Permission =
  Platform.OS === 'ios'
    ? PERMISSIONS.IOS.CAMERA
    : PERMISSIONS.ANDROID.CAMERA;

const LOCATION_PERMISSION: Permission =
  Platform.OS === 'ios'
    ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
    : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

function mapResult(result: string): PermissionStatus {
  switch (result) {
    case RESULTS.GRANTED:
    case RESULTS.LIMITED:
      return 'granted';
    case RESULTS.DENIED:
      return 'denied';
    case RESULTS.BLOCKED:
    case RESULTS.UNAVAILABLE:
      return 'blocked';
    default:
      return 'unknown';
  }
}

export function usePermissions(): PermissionsState {
  const [camera, setCamera] = useState<PermissionStatus>('unknown');
  const [location, setLocation] = useState<PermissionStatus>('unknown');
  const [requesting, setRequesting] = useState(false);

  const checkStatus = useCallback(async () => {
    const [camResult, locResult] = await Promise.all([
      check(CAMERA_PERMISSION),
      check(LOCATION_PERMISSION),
    ]);
    setCamera(mapResult(camResult));
    setLocation(mapResult(locResult));
  }, []);

  useEffect(() => {
    checkStatus();
  }, []);

  const requestAll = useCallback(async () => {
    setRequesting(true);
    try {
      // Request camera (required)
      const camResult = await request(CAMERA_PERMISSION);
      const camStatus = mapResult(camResult);
      setCamera(camStatus);

      if (camStatus === 'blocked') {
        Alert.alert(
          'Camera Access Required',
          'DataLake 3.0 needs camera access for facial recognition. Please enable it in Settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
          ]
        );
        return;
      }

      // Request location (optional, for geo-tagging)
      const locResult = await request(LOCATION_PERMISSION);
      setLocation(mapResult(locResult));
    } finally {
      setRequesting(false);
    }
  }, []);

  const openSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  return {
    camera,
    location,
    allGranted: camera === 'granted',
    requesting,
    requestAll,
    openSettings,
  };
}
