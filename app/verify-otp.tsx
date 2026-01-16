import { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { signInAnonymously, updateProfile } from 'firebase/auth';
import { auth } from '@/app/firebase';
import { saveVendorProfile } from '@/lib/vendors';

export default function VerifyOtpScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [otp, setOtp] = useState(['', '', '', '']);
    const inputs = useRef<Array<TextInput | null>>([]);
    const [loading, setLoading] = useState(false);

    const handleOtpChange = (text: string, index: number) => {
        const newOtp = [...otp];
        newOtp[index] = text;
        setOtp(newOtp);

        // Auto-focus next input
        if (text.length === 1 && index < 3) {
            inputs.current[index + 1]?.focus();
        }
    };

    const handleBackspace = (text: string, index: number) => {
        if (text.length === 0 && index > 0) {
            inputs.current[index - 1]?.focus();
        }
    };

    const authenticateAndProceed = async () => {
        setLoading(true);
        try {
            let user = auth.currentUser;
            let userId = user?.uid;

            // If not logged in (Phone flow), sign in anonymously
            if (!user) {
                try {
                    const cred = await signInAnonymously(auth);
                    user = cred.user;
                    userId = user.uid;
                    // Update profile name
                    if (params.name) {
                        await updateProfile(user, { displayName: params.name as string });
                    }
                } catch (authError: any) {
                    console.error('Auth failed:', authError);
                    // Handle blocked anonymous auth
                    if (authError.code === 'auth/admin-restricted-operation' || authError.code === 'auth/operation-not-allowed') {
                        Alert.alert('تنبيه', 'يرجى تفعيل "Anonymous" في إعدادات Firebase Authentication.\nسيتم المتابعة بحساب تعريفي مؤقت.');
                        userId = 'mock_' + Date.now();
                    } else {
                        throw authError; // Rethrow other errors
                    }
                }
            }

            // If we have vendor specialization data passed from category page (Vendor Flow)
            if (params.specializedBrands && userId) {
                await saveVendorProfile(userId, {
                    name: (params.name as string) || user?.displayName || 'Vendor',
                    email: (params.email as string) || user?.email || undefined,
                    phone: (params.phone as string) || undefined,
                    specializedCountries: JSON.parse(params.specializedCountries as string || '[]'),
                    specializedBrands: JSON.parse(params.specializedBrands as string || '[]'),
                });
            }

            // Navigate to appropriate home
            const targetPath = params.accountType === 'vendor' ? '/vendor/home' : '/customer/home';

            router.replace({
                pathname: targetPath as any,
                params: { ...params }
            });

        } catch (error) {
            console.error(error);
            Alert.alert('خطأ', 'فشل إنشاء الحساب');
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async () => {
        const code = otp.join('');
        if (code.length !== 4) {
            Alert.alert('خطأ', 'الرجاء إدخال الرمز كاملاً');
            return;
        }
        await authenticateAndProceed();
    };

    const handleSkip = async () => {
        await authenticateAndProceed();
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.header}>
                <View style={styles.topRow}>
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <ArrowLeft size={24} color={Colors.textPrimary} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.skipButton} onPress={handleSkip} disabled={loading}>
                        <Text style={styles.skipButtonText}>تخطي</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.welcomeText}>أهلاً بك في جيكلي، {params.name}</Text>
                <Text style={styles.title}>تأكيد الرقم</Text>
                <Text style={styles.subtitle}>أدخل الرمز الذي تم إرساله إلى رقمك</Text>
                <Text style={styles.phoneNumber}>{params.phone}</Text>
            </View>

            <View style={styles.content}>
                <View style={styles.otpContainer}>
                    {otp.map((digit, index) => (
                        <TextInput
                            key={index}
                            ref={(ref) => { inputs.current[index] = ref; }}
                            style={[styles.otpInput, digit ? styles.otpInputFilled : null]}
                            value={digit}
                            onChangeText={(text) => handleOtpChange(text, index)}
                            onKeyPress={({ nativeEvent }) => {
                                if (nativeEvent.key === 'Backspace') {
                                    handleBackspace('', index);
                                }
                            }}
                            keyboardType="number-pad"
                            maxLength={1}
                            selectTextOnFocus
                            textAlign="center"
                        />
                    ))}
                </View>

                <TouchableOpacity
                    style={[styles.verifyButton, (otp.some(d => !d) || loading) && styles.verifyButtonDisabled]}
                    onPress={handleVerify}
                    disabled={otp.some(d => !d) || loading}
                >
                    {loading ? (
                        <ActivityIndicator color={Colors.textPrimary} />
                    ) : (
                        <Text style={styles.verifyButtonText}>تأكيد</Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.resendButton}>
                    <Text style={styles.resendButtonText}>أعد إرسال الرمز</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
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
        width: '100%',
    },
    topRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: Colors.card,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.inputBorder,
        transform: [{ scaleX: -1 }],
    },
    skipButton: {
        paddingVertical: 8,
        paddingHorizontal: 16,
    },
    skipButtonText: {
        color: Colors.textSecondary,
        fontSize: 16,
        fontWeight: '500',
    },
    welcomeText: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.primary,
        marginBottom: 8,
        textAlign: 'right',
        alignSelf: 'flex-end',
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginBottom: 8,
        textAlign: 'right',
        alignSelf: 'flex-end',
    },
    subtitle: {
        fontSize: 16,
        color: Colors.textSecondary,
        marginBottom: 24,
        textAlign: 'right',
        alignSelf: 'flex-end',
    },
    phoneNumber: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.textPrimary,
        textAlign: 'right',
        direction: 'ltr', // Keep number LTR but aligned right
        alignSelf: 'flex-end',
    },
    content: {
        width: '100%',
        alignItems: 'center',
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
        marginBottom: 48,
        direction: 'ltr', // Keep inputs LTR for logic flow 0->3
    },
    otpInput: {
        width: 64,
        height: 64,
        borderRadius: 16,
        backgroundColor: Colors.inputBackground,
        borderWidth: 1,
        borderColor: Colors.inputBorder,
        fontSize: 24,
        fontWeight: '700',
        textAlign: 'center',
        color: Colors.textPrimary,
    },
    otpInputFilled: {
        borderColor: Colors.primary,
        backgroundColor: Colors.card,
    },
    verifyButton: {
        width: '100%',
        backgroundColor: Colors.primary,
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 24,
    },
    verifyButtonDisabled: {
        backgroundColor: Colors.card, // Disabled state
        opacity: 0.5,
    },
    verifyButtonText: {
        color: Colors.textPrimary,
        fontSize: 18,
        fontWeight: '600',
    },
    resendButton: {
        padding: 8,
    },
    resendButtonText: {
        color: '#666',
        fontSize: 16,
    },
});
