import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Mail, Phone } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { signInEmail } from '@/lib/auth';

type LoginMethod = 'email' | 'phone';

export default function LoginScreen() {
    const router = useRouter();
    const [method, setMethod] = useState<LoginMethod>('email');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const validateIraqiPhone = (phoneNumber: string) => {
        const cleaned = phoneNumber.replace(/\s+/g, '');
        const iraqiPhoneRegex = /^((\+964|00964|964)?7[0-9]{9}|07[0-9]{9})$/;
        return iraqiPhoneRegex.test(cleaned);
    };

    const canSubmit = method === 'email'
        ? email.trim().length > 3 && password.length >= 6
        : validateIraqiPhone(phone); // No password needed for phone login

    const onSubmit = async () => {
        if (!canSubmit || loading) return;
        setLoading(true);
        setError(null);

        try {
            if (method === 'email') {
                const user = await signInEmail(email, password);
                const displayName = user.displayName || 'مستخدم';

                // Check if already has a profile to skip selection
                const { getVendorProfile } = await import('@/lib/vendors');
                const { getCustomerProfile } = await import('@/lib/customers');

                const vendor = await getVendorProfile(user.uid);
                if (vendor) {
                    router.replace({ pathname: '/vendor/home' as any, params: { name: vendor.name } });
                    return;
                }

                const customer = await getCustomerProfile(user.uid);
                if (customer) {
                    router.replace({ pathname: '/customer/home' as any, params: { name: customer.name } });
                    return;
                }

                router.replace({ pathname: '/account-type' as any, params: { name: displayName } });
            } else {
                // Phone lookup login
                const { getVendorByPhone } = await import('@/lib/vendors');
                const { getCustomerByPhone } = await import('@/lib/customers');
                const { signInAnonymously, updateProfile } = await import('firebase/auth');
                const { auth } = await import('@/app/firebase');

                // 1. Search Vendors
                const vendor = await getVendorByPhone(phone);
                if (vendor) {
                    const oldVendorId = vendor.uid;
                    const cred = await signInAnonymously(auth);
                    await updateProfile(cred.user, { displayName: vendor.name });

                    // Migrate the existing vendor profile to the new anonymous UID
                    const { saveVendorProfile, deleteVendorProfile } = await import('@/lib/vendors');
                    await saveVendorProfile(cred.user.uid, {
                        name: vendor.name,
                        phone: vendor.phone,
                        specializedBrands: vendor.specializedBrands,
                        specializedCountries: vendor.specializedCountries,
                        isUniversal: vendor.isUniversal,
                        pushToken: vendor.pushToken,
                    } as any);
                    console.log('[Login] Migrated vendor profile to new UID:', cred.user.uid);

                    // Migrate conversations from old UID to new UID
                    const { migrateConversations } = await import('@/lib/chat');
                    await migrateConversations(oldVendorId, cred.user.uid, 'vendor');
                    console.log('[Login] Migrated vendor conversations to new UID');

                    // Delete old profile to prevent duplicate lookups
                    if (oldVendorId !== cred.user.uid) {
                        await deleteVendorProfile(oldVendorId);
                        console.log('[Login] Deleted old vendor profile:', oldVendorId);
                    }

                    router.replace({ pathname: '/vendor/home' as any, params: { name: vendor.name, uid: cred.user.uid } });
                    return;
                }

                // 2. Search Customers
                const customer = await getCustomerByPhone(phone);
                if (customer) {
                    const oldCustomerId = customer.uid;
                    const cred = await signInAnonymously(auth);
                    await updateProfile(cred.user, { displayName: customer.name });

                    // Migrate the existing customer profile to the new anonymous UID
                    const { saveCustomerProfile, deleteCustomerProfile } = await import('@/lib/customers');
                    await saveCustomerProfile(cred.user.uid, {
                        name: customer.name,
                        phone: customer.phone,
                        pushToken: customer.pushToken,
                    } as any);
                    console.log('[Login] Migrated customer profile to new UID:', cred.user.uid);

                    // Migrate Requests (CRITICAL for persistency)
                    const { migrateCustomerRequests } = await import('@/lib/partRequests');
                    await migrateCustomerRequests(oldCustomerId, cred.user.uid);

                    // Migrate conversations from old UID to new UID
                    const { migrateConversations } = await import('@/lib/chat');
                    await migrateConversations(oldCustomerId, cred.user.uid, 'customer');
                    console.log('[Login] Migrated customer conversations to new UID');

                    // Delete old profile to prevent duplicate lookups
                    if (oldCustomerId !== cred.user.uid) {
                        await deleteCustomerProfile(oldCustomerId);
                        console.log('[Login] Deleted old customer profile:', oldCustomerId);
                    }

                    router.replace({ pathname: '/customer/home' as any, params: { name: customer.name, uid: cred.user.uid } });
                    return;
                }

                // 3. Not found
                setError('هذا الرقم غير مسجل لدينا. يرجى إنشاء حساب جديد.');
            }
        } catch (e: any) {
            console.error('Login error:', e);
            // Handle specific Firebase auth errors
            const errorCode = e?.code || '';
            switch (errorCode) {
                case 'auth/invalid-credential':
                case 'auth/wrong-password':
                case 'auth/user-not-found':
                    setError('البريد الإلكتروني أو كلمة المرور غير صحيحة.');
                    break;
                case 'auth/invalid-email':
                    setError('صيغة البريد الإلكتروني غير صحيحة.');
                    break;
                case 'auth/user-disabled':
                    setError('تم تعطيل هذا الحساب. يرجى التواصل مع الدعم.');
                    break;
                case 'auth/too-many-requests':
                    setError('محاولات كثيرة جداً. يرجى المحاولة لاحقاً.');
                    break;
                case 'auth/network-request-failed':
                    setError('فشل الاتصال بالشبكة. تحقق من اتصالك بالإنترنت.');
                    break;
                default:
                    setError('تعذّر تسجيل الدخول. يرجى المحاولة لاحقاً.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={22} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>تسجيل الدخول</Text>
                <View style={{ width: 44 }} />
            </View>

            {/* Method Toggle */}
            <View style={styles.toggleContainer}>
                <TouchableOpacity
                    style={[styles.toggleButton, method === 'phone' && styles.toggleActive]}
                    onPress={() => setMethod('phone')}
                >
                    <Phone size={18} color={method === 'phone' ? Colors.textPrimary : Colors.textSecondary} />
                    <Text style={[styles.toggleText, method === 'phone' && styles.toggleTextActive]}>رقم الهاتف</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.toggleButton, method === 'email' && styles.toggleActive]}
                    onPress={() => setMethod('email')}
                >
                    <Mail size={18} color={method === 'email' ? Colors.textPrimary : Colors.textSecondary} />
                    <Text style={[styles.toggleText, method === 'email' && styles.toggleTextActive]}>البريد الإلكتروني</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.form}>
                {method === 'email' ? (
                    <>
                        <Text style={styles.label}>البريد الإلكتروني</Text>
                        <TextInput
                            style={styles.input}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            placeholder="name@example.com"
                            placeholderTextColor="#8A8A8A"
                            value={email}
                            onChangeText={setEmail}
                            textAlign="right"
                        />
                    </>
                ) : (
                    <>
                        <Text style={styles.label}>رقم الهاتف</Text>
                        <TextInput
                            style={styles.input}
                            keyboardType="phone-pad"
                            placeholder="07XX XXX XXXX"
                            placeholderTextColor="#8A8A8A"
                            value={phone}
                            onChangeText={setPhone}
                            textAlign="right"
                            maxLength={11}
                        />
                    </>
                )}

                {method === 'email' && (
                    <>
                        <Text style={styles.label}>كلمة المرور</Text>
                        <TextInput
                            style={styles.input}
                            secureTextEntry
                            placeholder="••••••••"
                            placeholderTextColor="#8A8A8A"
                            value={password}
                            onChangeText={setPassword}
                            textAlign="right"
                        />
                    </>
                )}

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <TouchableOpacity
                    style={[styles.submit, !canSubmit && styles.submitDisabled]}
                    onPress={onSubmit}
                    disabled={!canSubmit || loading}
                >
                    {loading ? (
                        <ActivityIndicator color={Colors.textPrimary} />
                    ) : (
                        <Text style={styles.submitText}>تسجيل الدخول</Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.alt} onPress={() => router.replace('/create-account' as any)}>
                    <Text style={styles.altText}>ليس لديك حساب؟ إنشاء حساب جديد</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        padding: 24,
        paddingTop: 56
    },
    header: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 24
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
        transform: [{ scaleX: -1 }]
    },
    title: {
        color: Colors.textPrimary,
        fontSize: 22,
        fontWeight: '700'
    },
    toggleContainer: {
        flexDirection: 'row-reverse',
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 4,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: Colors.inputBorder,
    },
    toggleButton: {
        flex: 1,
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 10,
        gap: 8,
    },
    toggleActive: {
        backgroundColor: Colors.primary,
    },
    toggleText: {
        color: Colors.textSecondary,
        fontSize: 14,
        fontWeight: '600',
    },
    toggleTextActive: {
        color: Colors.textPrimary,
    },
    form: {
        gap: 12
    },
    label: {
        color: Colors.textPrimary,
        fontSize: 14,
        textAlign: 'right'
    },
    input: {
        backgroundColor: Colors.card,
        borderWidth: 1,
        borderColor: Colors.inputBorder,
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 12,
        color: Colors.textPrimary
    },
    error: {
        color: Colors.error,
        textAlign: 'center',
        marginTop: 4
    },
    submit: {
        backgroundColor: Colors.primary,
        borderRadius: 12,
        paddingVertical: 14,
        alignItems: 'center',
        marginTop: 8
    },
    submitDisabled: {
        opacity: 0.5
    },
    submitText: {
        color: Colors.textPrimary,
        fontWeight: '700',
        fontSize: 16,
    },
    alt: {
        alignItems: 'center',
        marginTop: 16
    },
    altText: {
        color: Colors.textSecondary
    },
});
