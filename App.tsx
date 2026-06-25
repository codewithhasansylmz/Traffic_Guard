import 'react-native-gesture-handler';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { RiskProvider } from './src/context/RiskContext';
import TabNavigator from './src/navigation/TabNavigator';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import LoginScreen from './src/screens/LoginScreen';

const NAV_THEME = {
  dark: true,
  colors: {
    primary: '#60A5FA',
    background: '#18181B',
    card: '#27272A',
    text: '#FAFAFA',
    border: '#3F3F46',
    notification: '#F87171',
  },
};

function AuthGate() {
  const { isAuthenticated } = useAuth();
  // If not authenticated, show LoginScreen; otherwise show main app
  if (!isAuthenticated) return <LoginScreen />;
  return (
    <RiskProvider>
      <StatusBar style="light" backgroundColor="#18181B" />
      <TabNavigator />
    </RiskProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SafeAreaProvider>
        <NavigationContainer theme={NAV_THEME}>
          <AuthGate />
        </NavigationContainer>
      </SafeAreaProvider>
    </AuthProvider>
  );
}
