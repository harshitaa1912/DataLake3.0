/**
 * DataLake 3.0 – Offline Facial Recognition & Liveness Detection
 * Root App Entry Point
 */

import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import LoginScreen from './src/screens/LoginScreen';
import CameraScreen from './src/screens/CameraScreen';
import LivenessScreen from './src/screens/LivenessScreen';
import ResultScreen from './src/screens/ResultScreen';
import SyncScreen from './src/screens/SyncScreen';
import DashboardScreen from './src/screens/DashboardScreen';

import { initDatabase } from './src/utils/database';
import { useAppStore } from './src/store/appStore';

LogBox.ignoreLogs(['Non-serializable values']);

export type RootStackParamList = {
  Login: undefined;
  Dashboard: undefined;
  Camera: { mode: 'register' | 'authenticate' };
  Liveness: { capturedImagePath: string; userId: string };
  Result: { success: boolean; userId: string; message: string; timestamp: number };
  Sync: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function App() {
  const { setDbReady } = useAppStore();

  useEffect(() => {
    initDatabase()
      .then(() => setDbReady(true))
      .catch(err => console.error('DB init failed:', err));
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#050E1A" />
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Login"
            screenOptions={{
              headerShown: false,
              cardStyle: { backgroundColor: '#050E1A' },
              gestureEnabled: false,
            }}>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Dashboard" component={DashboardScreen} />
            <Stack.Screen name="Camera" component={CameraScreen} />
            <Stack.Screen name="Liveness" component={LivenessScreen} />
            <Stack.Screen name="Result" component={ResultScreen} />
            <Stack.Screen name="Sync" component={SyncScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
