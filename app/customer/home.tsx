import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, MessageCircle, User, Wrench, ChevronRight } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { auth } from '@/app/firebase';
import { useEffect } from 'react';
import { registerForPushNotificationsAsync } from '@/lib/notifications';
import { saveCustomerProfile } from '@/lib/customers';

export default function CustomerHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();
  const user = auth.currentUser;
  const customerName = (params as any).name || user?.displayName || 'زبون';

  const goToSparePart = () => router.push('/customer/request' as any);
  const goToNotifications = () => router.push('/notifications' as any);
  const goToChat = () => router.push('/customer/conversations' as any);
  const handleLogout = async () => {
    await auth.signOut();
    router.replace('/welcome');
  };

  useEffect(() => {
    if (user) {
      console.log('Customer Home: Requesting push token for', user.uid);
      registerForPushNotificationsAsync().then(token => {
        console.log('Customer Home: Token result:', token);
        if (token) {
          saveCustomerProfile(user.uid, { pushToken: token } as any)
            .then(() => console.log('Customer Home: Token saved to profile'))
            .catch(e => console.error('Customer Home: Error saving token', e));
        } else {
          console.log('Customer Home: No token received');
        }
      });
    }
  }, [user]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.primary, '#2a2a2a']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerGradient, { paddingTop: insets.top + 20 }]}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.welcomeText}>أهلًا بعودتك</Text>
            <Text style={styles.customerName}>{customerName}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={goToNotifications} style={styles.iconButton}>
              <Bell size={24} color="#FFF" />
              <View style={styles.badge} />
            </TouchableOpacity>
            <TouchableOpacity onPress={goToChat} style={styles.iconButton}>
              <MessageCircle size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <TouchableOpacity style={styles.primaryCta} onPress={goToSparePart}>
          <View style={styles.primaryCtaIcon}>
            <Wrench size={28} color={Colors.textOnLight} />
          </View>
          <Text style={styles.primaryCtaText}>طلب قطعة غيار</Text>
          <ChevronRight size={18} color={Colors.textOnLight} style={styles.rtlFlip} />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
        <View style={styles.grid}>
          <TouchableOpacity style={styles.gridItem} onPress={goToNotifications}>
            <View style={[styles.gridIcon, { backgroundColor: '#3B82F6' }]}>
              <Bell size={26} color="#FFF" />
            </View>
            <Text style={styles.gridLabel}>الإشعارات</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridItem} onPress={goToChat}>
            <View style={[styles.gridIcon, { backgroundColor: '#8B5CF6' }]}>
              <MessageCircle size={26} color="#FFF" />
            </View>
            <Text style={styles.gridLabel}>الدردشة</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridItem} onPress={goToSparePart}>
            <View style={[styles.gridIcon, { backgroundColor: '#22C55E' }]}>
              <Wrench size={26} color="#FFF" />
            </View>
            <Text style={styles.gridLabel}>قطعة الغيار</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridItem} onPress={handleLogout}>
            <View style={[styles.gridIcon, { backgroundColor: '#EF4444' }]}>
              <User size={26} color="#FFF" />
            </View>
            <Text style={styles.gridLabel}>تسجيل خروج</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.gridItem} onPress={async () => {
            const token = (await import('@/lib/notifications')).registerForPushNotificationsAsync();
            const t = await token;
            if (t) {
              await (await import('@/lib/notifications')).sendPushNotification(t, 'Test', 'This is a test notification');
              alert('Sent test notification to ' + t);
            } else {
              alert('No token available');
            }
          }}>
            <View style={[styles.gridIcon, { backgroundColor: '#64748B' }]}>
              <Bell size={26} color="#FFF" />
            </View>
            <Text style={styles.gridLabel}>فحص الإشعارات</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerGradient: {
    paddingBottom: 24,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcomeText: {
    color: '#FFF',
    fontSize: 14,
    opacity: 0.9,
    textAlign: 'right',
  },
  customerName: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'right',
  },
  headerActions: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.secondary,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  primaryCta: {
    backgroundColor: Colors.accent,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryCtaIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaText: {
    flex: 1,
    marginHorizontal: 12,
    color: Colors.textOnLight,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'right',
  },
  rtlFlip: {
    transform: [{ scaleX: -1 }],
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'right',
  },
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  gridItem: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border + '40',
    alignItems: 'flex-end',
  },
  gridIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  gridLabel: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
  },
});
