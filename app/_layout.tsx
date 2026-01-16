import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

export default function RootLayout() {
  useFrameworkReady();

  useEffect(() => {
    // Listen for incoming notifications while app is foregrounded
    const subscription1 = Notifications.addNotificationReceivedListener(notification => {
      console.log('[DEBUG] Notification Received (Foreground):', notification);
    });

    // Listen for user interacting with notification
    const subscription2 = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('[DEBUG] Notification Interaction:', response);
    });

    return () => {
      subscription1.remove();
      subscription2.remove();
    };
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="create-account" />
        <Stack.Screen name="notifications" options={{ presentation: 'modal', headerShown: false }} />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
