import { useEffect } from 'react';
import { Platform } from 'react-native';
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

    // ==========================================
    // REALTIME DATABASE NOTIFICATION LISTENER
    // ==========================================
    const { auth } = require('./firebase');
    const { subscribeToCustomerConversations, subscribeToVendorConversations } = require('@/lib/chat');
    const { getCustomerProfile } = require('@/lib/customers');
    const { getVendorProfile } = require('@/lib/vendors');

    // Track conversation subscription to clean up on auth change or unmount
    let conversationUnsub: (() => void) | null = null;

    const unsubscribeAuth = auth.onAuthStateChanged(async (user: any) => {
      // Clean up previous conversation subscription before setting up new one
      if (conversationUnsub) {
        conversationUnsub();
        conversationUnsub = null;
      }

      if (!user) return;

      // Determine role safely
      let role = null;
      const c = await getCustomerProfile(user.uid);
      if (c) role = 'customer';
      else {
        const v = await getVendorProfile(user.uid);
        if (v) role = 'vendor';
      }

      if (role === 'customer') {
        conversationUnsub = subscribeToCustomerConversations(user.uid, (conversations: any[]) => {
          // Check for unread variations
          conversations.forEach(conv => {
            if (conv.unreadByCustomer > 0 && Date.now() - conv.lastMessageAt < 10000) {
              // New message in last 10s
              if (Platform.OS !== 'web') {
                try {
                  Notifications.scheduleNotificationAsync({
                    content: {
                      title: conv.vendorName,
                      body: conv.lastMessage,
                      data: { conversationId: conv.id }
                    },
                    trigger: null, // Immediate
                  });
                } catch (err) {
                  console.warn('Failed to schedule local notification', err);
                }
              }
            }
          });
        });
      } else if (role === 'vendor') {
        conversationUnsub = subscribeToVendorConversations(user.uid, (conversations: any[]) => {
          // Check for unread variations
          conversations.forEach(conv => {
            if (conv.unreadByVendor > 0 && Date.now() - conv.lastMessageAt < 10000) {
              // New message in last 10s
              if (Platform.OS !== 'web') {
                try {
                  Notifications.scheduleNotificationAsync({
                    content: {
                      title: conv.customerName,
                      body: conv.lastMessage,
                      data: { conversationId: conv.id }
                    },
                    trigger: null, // Immediate
                  });
                } catch (err) {
                  console.warn('Failed to schedule local notification', err);
                }
              }
            }
          });
        });
      }
    });

    return () => {
      subscription1.remove();
      subscription2.remove();
      // Clean up conversation subscription on unmount
      if (conversationUnsub) {
        conversationUnsub();
      }
      unsubscribeAuth();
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
