import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Store, User, ChevronRight, ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { auth } from '@/app/firebase';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { useState } from 'react';
import { saveCustomerProfile } from '@/lib/customers';

export default function AccountTypeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);

  const handleSelection = async (type: 'seller' | 'customer') => {
    if (type === 'seller') {
      // Vendor flow: Proceeds to selecting countries -> categories -> then auth happens in category.tsx
      router.push({ pathname: '/vendor/countries', params: { ...params, accountType: type } });
    } else {
      // Customer flow: Auto-login and go to home
      setLoading(true);
      try {
        let user = auth.currentUser;
        if (!user) {
          try {
            const cred = await signInAnonymously(auth);
            user = cred.user;
            if (params.name) {
              await updateProfile(user, { displayName: params.name as string });
            }

            // Save customer profile data
            await saveCustomerProfile(user.uid, {
              name: (params.name as string) || user.displayName || 'زبون',
              phone: (params.phone as string) || undefined,
              email: (params.email as string) || user.email || undefined,
            });
          } catch (error) {
            console.error('Anonymous auth failed', error);
            // Proceed anyway (mock mode for prototype)
          }
        } else {
          // User already exists, still ensure profile is saved/updated
          await saveCustomerProfile(user.uid, {
            name: (params.name as string) || user.displayName || 'زبون',
            phone: (params.phone as string) || undefined,
            email: (params.email as string) || user.email || undefined,
          });
        }

        router.replace({
          pathname: '/customer/home' as any,
          params: { ...params, accountType: type }
        });
      } catch (error) {
        console.error(error);
        Alert.alert('خطأ', 'حدث خطأ غير متوقع');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={Colors.textPrimary} style={styles.backIcon} />
        </TouchableOpacity>

        <Text style={styles.title}>اختر نوع الحساب</Text>
        <Text style={styles.subtitle}>يرجى اختيار نوع الحساب المناسب لك</Text>
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={[styles.card, loading && styles.cardDisabled]}
          onPress={() => !loading && handleSelection('seller')}
          disabled={loading}
        >
          <View style={styles.iconContainer}>
            <Store size={32} color={Colors.textPrimary} />
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitle}>تاجر</Text>
            <Text style={styles.cardDescription}>إدارة المنتجات والطلبات بسهولة</Text>
          </View>
          <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, loading && styles.cardDisabled]}
          onPress={() => !loading && handleSelection('customer')}
          disabled={loading}
        >
          <View style={styles.iconContainer}>
            {loading ? (
              <ActivityIndicator color={Colors.textPrimary} />
            ) : (
              <User size={32} color={Colors.textPrimary} />
            )}
          </View>
          <View style={styles.textContainer}>
            <Text style={styles.cardTitle}>زبون</Text>
            <Text style={styles.cardDescription}>تصفح واطلب قطع الغيار</Text>
          </View>
          <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: 32,
    paddingTop: 60,
  },
  header: {
    marginBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    alignSelf: 'flex-end',
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    transform: [{ scaleX: -1 }],
  },
  backIcon: {},
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 8,
    textAlign: 'right',
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  content: {
    gap: 16,
  },
  card: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    padding: 24,
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border + '20',
    gap: 16,
  },
  cardDisabled: {
    opacity: 0.7,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'right',
  },
  cardArrow: {
    transform: [{ scaleX: -1 }],
  },
});
