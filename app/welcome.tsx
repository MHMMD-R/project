import { View, Text, TouchableOpacity, StyleSheet, Image, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { auth } from '@/app/firebase';
import { saveVendorProfile } from '@/lib/vendors';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>مرحباً بك في جيكلي</Text>
        <Text style={styles.subtitle}>مكان افضل لبيع وشراء المنتجات</Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push('/create-account')}
          >
            <Text style={styles.primaryButtonText}>إنشاء حساب</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push('/auth/login' as any)}>
            <Text style={styles.secondaryButtonText}>لدي حساب</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryButton, { marginTop: 20, borderColor: Colors.primary }]}
            onPress={async () => {
              try {
                const cred = await signInAnonymously(auth);
                const user = cred.user;
                await updateProfile(user, { displayName: 'المورد الشامل' });

                await saveVendorProfile(user.uid, {
                  name: 'المورد الشامل',
                  specializedBrands: [],
                  specializedCountries: [],
                  isUniversal: true
                });

                router.replace({ pathname: '/vendor/home' as any, params: { name: 'المورد الشامل' } });
              } catch (e) {
                console.error(e);
                Alert.alert('Error', 'Failed to login as Super Vendor');
              }
            }}>
            <Text style={[styles.secondaryButtonText, { color: Colors.primary }]}>دخول (مورد شامل - تجريبي)</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background, // Restore dark background
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoContainer: {
    width: 200,
    height: 200,
    marginBottom: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 32, // Slightly smaller to fit with logo
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: Colors.textSecondary,
    marginBottom: 60,
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: Colors.card,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  secondaryButtonText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
});


