
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { ChevronRight, Globe, Car, Check, ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { auth } from '@/app/firebase';
import { saveVendorProfile } from '@/lib/vendors';
import { useState } from 'react';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function VendorCategoryScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams();
    const [loading, setLoading] = useState(false);

    // Parse selected countries if available
    const selectedCountries = params.countries ? JSON.parse(params.countries as string) : [];
    const countriesCount = selectedCountries.length;

    const handleCountrySelection = () => {
        router.push({
            pathname: '/vendor/countries',
            params: { ...params, classification: 'country' }
        });
    };

    // Parse selected brands if available
    const selectedBrands = params.brands ? JSON.parse(params.brands as string) : [];
    const brandsCount = selectedBrands.length;

    const handleModelSelection = () => {
        router.push({
            pathname: '/vendor/model-filter',
            params: { ...params, countries: params.countries, brands: params.brands }
        });
    };

    const handleNext = async () => {
        console.log('[Category] handleNext called');
        console.log('[Category] Params:', JSON.stringify(params));
        console.log('[Category] Selected Countries:', selectedCountries);
        console.log('[Category] Selected Brands:', selectedBrands);
        console.log('[Category] Saving profile with:', JSON.stringify({
            specializedCountries: selectedCountries,
            specializedBrands: selectedBrands
        }));

        if (selectedCountries.length === 0 || selectedBrands.length === 0) {
            Alert.alert('تنبيه', 'الرجاء اختيار الدول والموديلات التي تتاجر بها');
            return;
        }

        setLoading(true);
        try {
            let user = auth.currentUser;
            let userId = user?.uid;

            // If phone/unauth, sign in anonymously immediately (Skipping OTP)
            if (!user) {
                try {
                    const cred = await signInAnonymously(auth);
                    user = cred.user;
                    userId = user.uid;
                    if (params.name) {
                        await updateProfile(user, { displayName: params.name as string });
                    }
                } catch (authError: any) {
                    console.warn('Anonymous auth failed', authError);
                    // Handle blocked anonymous auth by falling back to mock ID
                    if (authError.code === 'auth/admin-restricted-operation' || authError.code === 'auth/operation-not-allowed') {
                        Alert.alert('تنبيه', 'يرجى تفعيل "Anonymous" في إعدادات Firebase.\nسيتم المتابعة بحساب مؤقت.');
                        userId = 'mock_' + Date.now();
                    } else {
                        // For other errors, we might want to throw or show alert
                        console.error(authError);
                        Alert.alert('خطأ', 'فشل تسجيل الدخول');
                        setLoading(false);
                        return;
                    }
                }
            }

            if (userId) {
                await saveVendorProfile(userId, {
                    name: (params.name as string) || user?.displayName || 'Vendor',
                    email: (params.email as string) || user?.email || undefined,
                    phone: (params.phone as string) || undefined,
                    specializedCountries: selectedCountries,
                    specializedBrands: selectedBrands,
                });

                router.replace({
                    pathname: '/vendor/home',
                    params: { ...params }
                });
            }

        } catch (error) {
            console.error(error);
            Alert.alert('خطأ', 'حدث خطأ أثناء حفظ البيانات');
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top + 20 }]}>
            <View style={styles.header}>

                <TouchableOpacity
                    style={[styles.backButton, { transform: [{ scaleX: -1 }] }]}
                    onPress={() => router.back()}
                >
                    <ArrowLeft size={24} color={Colors.textPrimary} />
                </TouchableOpacity>

                <Text style={styles.title}>تصنيف المنتجات</Text>
                <Text style={styles.subtitle}>كيف تريد تصنيف منتجاتك؟</Text>
            </View>

            <View style={styles.content}>
                <TouchableOpacity
                    style={[styles.card, countriesCount > 0 && styles.cardSelected]}
                    onPress={handleCountrySelection}
                >
                    <View style={styles.iconContainer}>
                        {countriesCount > 0 ? (
                            <Check size={32} color={Colors.textPrimary} />
                        ) : (
                            <Globe size={32} color={Colors.textPrimary} />
                        )}
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.cardTitle}>اختر الدولة</Text>
                        {countriesCount > 0 ? (
                            <Text style={styles.cardStatus}>تم اختيار {countriesCount} دولة</Text>
                        ) : (
                            <Text style={styles.cardDescription}>بيع قطع غيار لدول محددة</Text>
                        )}
                    </View>
                    <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.card, brandsCount > 0 && styles.cardSelected]}
                    onPress={handleModelSelection}
                >
                    <View style={styles.iconContainer}>
                        {brandsCount > 0 ? (
                            <Check size={32} color={Colors.textPrimary} />
                        ) : (
                            <Car size={32} color={Colors.textPrimary} />
                        )}
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.cardTitle}>اختر الموديل</Text>
                        {brandsCount > 0 ? (
                            <Text style={styles.cardStatus}>تم اختيار {brandsCount} موديل</Text>
                        ) : (
                            <Text style={styles.cardDescription}>بيع قطع غيار لموديلات محددة</Text>
                        )}
                    </View>
                    <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
                </TouchableOpacity>
            </View>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.nextButton}
                    onPress={handleNext}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color={Colors.textPrimary} />
                    ) : (
                        <Text style={styles.nextButtonText}>متابعة</Text>
                    )}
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
    },
    header: {
        marginBottom: 32,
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
    },
    backIcon: {
        transform: [{ scaleX: -1 }],
    },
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
        flex: 1,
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
    cardSelected: {
        backgroundColor: Colors.card,
        borderColor: Colors.primary,
        borderWidth: 2,
    },
    iconContainer: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.2, // Increased for dark mode
        shadowRadius: 4,
        elevation: 3,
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
        textAlign: 'right',
    },
    cardDescription: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'right',
    },
    cardStatus: {
        fontSize: 14,
        color: Colors.accent, // Using accent color (Yellow) for status
        fontWeight: '600',
        textAlign: 'right',
    },
    cardArrow: {
        transform: [{ scaleX: -1 }],
    },
    footer: {
        marginTop: 'auto',
    },
    nextButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
    },
    nextButtonText: {
        color: Colors.textPrimary,
        fontSize: 18,
        fontWeight: '600',
    },
});
