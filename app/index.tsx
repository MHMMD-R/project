import { useEffect, useRef } from 'react';
import { View, StyleSheet, Image, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { auth } from './firebase';
import { getVendorProfile } from '@/lib/vendors';
import { getCustomerProfile } from '@/lib/customers';
import { onAuthStateChanged } from 'firebase/auth';

export default function SplashScreen() {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    const checkAuth = async () => {
      // 1. Minimum splash time
      const minTimePromise = new Promise(resolve => setTimeout(resolve, 2000));

      // 2. Wait for Firebase Auth to settle
      const authPromise = new Promise<any>((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
          unsubscribe(); // We only need the first valid determination
          resolve(user);
        });
      });

      console.log('Waiting for Auth and Splash...');
      const [_, user] = await Promise.all([minTimePromise, authPromise]);
      console.log('Auth check complete. User:', user?.uid);

      if (user) {
        // Check if Vendor
        const vendor = await getVendorProfile(user.uid);
        if (vendor) {
          console.log('Redirecting to Vendor Home');
          router.replace('/vendor/home');
          return;
        }

        // Check if Customer
        const customer = await getCustomerProfile(user.uid);
        if (customer) {
          console.log('Redirecting to Customer Home');
          router.replace('/customer/home');
          return;
        }

        console.log('No profile, Welcome');
        router.replace('/welcome');
      } else {
        console.log('No user, Welcome');
        router.replace('/welcome');
      }
    };

    checkAuth();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.Image
        source={require('../assets/images/splash.jpeg')}
        style={[styles.image, { opacity: fadeAnim }]}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F1F23', // Matches the dark theme background
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '80%', // Reduced from 100% to avoid edge-to-edge if not desired
    height: '80%',
  },
});
