import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { rtdb } from '@/app/firebase';
import { ref, push, set, serverTimestamp, query, orderByChild, onValue, update } from 'firebase/database';

// Configure notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
    }),
});

/**
 * Register for push notifications and return the token
 */
export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            console.log('Failed to get push token for push notification!');
            return;
        }

        try {
            const projectId =
                Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;

            if (!projectId) {
                console.warn('Project ID not found. Push notifications may not work. Run "npx eas init" to configure.');
                // Try without projectId for Expo Go legacy (often fails but worth a shot)
                try {
                    token = (await Notifications.getExpoPushTokenAsync()).data;
                } catch (e) {
                    console.warn('Failed to get token without Project ID');
                    return null;
                }
            } else {
                token = (await Notifications.getExpoPushTokenAsync({
                    projectId,
                })).data;
            }

            console.log('Push token:', token);
        } catch (e) {
            console.error('Error getting push token:', e);
        }
    } else {
        console.log('Must use physical device for Push Notifications');
    }

    return token;
}

/**
 * Send a push notification to a specific token AND store in RTDB
 */
export async function sendPushNotification(
    expoPushToken: string,
    title: string,
    body: string,
    data: any = {},
    userId?: string // Optional: if provided, we store in RTDB
) {
    // 1. Send via Expo (Visual)
    const message = {
        to: expoPushToken,
        sound: 'default',
        title,
        body,
        data,
    };

    try {
        console.log('Sending push request to Expo...');
        const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Accept-encoding': 'gzip, deflate',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(message),
        });
        const result = await response.json();
        console.log('Expo Push Response:', result);
    } catch (error) {
        console.error('Error sending push notification:', error);
    }

    // 2. Store in RTDB (Persistence)
    // We need userId to store it. The caller should provide it if possible.
    // However, the current signature didn't require userId. 
    // We will rely on the caller to provide it if they want persistence.
    // But wait, the previous code didn't have userId. 
    // We can try to look up user by token? No, that's inefficient.
    // For now, if userId is missing, we skip persistence (or we update callers).
    // Let's check callers. In chat.ts we know the recipient ID. In partRequests.ts we know the vendor ID.

    if (userId) {
        try {
            const notifRef = push(ref(rtdb, `notifications/${userId}`));
            await set(notifRef, {
                title,
                body,
                data,
                read: false,
                createdAt: serverTimestamp(),
            });
        } catch (e) {
            console.error('Failed to save notification to RTDB', e);
        }
    }
}

/**
 * Subscribe to notifications for a user
 */
export function subscribeToNotifications(
    userId: string,
    callback: (notifications: any[]) => void
) {
    const q = query(ref(rtdb, `notifications/${userId}`), orderByChild('createdAt'));
    return onValue(q, (snapshot) => {
        const items: any[] = [];
        snapshot.forEach((child) => {
            items.push({
                id: child.key,
                ...child.val(),
                createdAt: child.val().createdAt || Date.now()
            });
        });
        items.reverse(); // Newest first
        callback(items);
    });
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(userId: string, notificationId: string) {
    await update(ref(rtdb, `notifications/${userId}/${notificationId}`), {
        read: true
    });
}
