import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Mail, Phone } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { signUpEmail } from '@/lib/auth';

type SignupMethod = 'email' | 'phone';

export default function CreateAccountScreen() {
  const router = useRouter();
  const [method, setMethod] = useState<SignupMethod>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateIraqiPhone = (phoneNumber: string) => {
    const cleaned = phoneNumber.replace(/\s+/g, '');
    const iraqiPhoneRegex = /^((\+964|00964|964)?7[0-9]{9}|07[0-9]{9})$/;
    return iraqiPhoneRegex.test(cleaned);
  };

  const validateEmail = (emailAddress: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(emailAddress);
  };

  const canSubmit = method === 'email'
    ? name.trim().length > 1 && validateEmail(email) && password.length >= 6 && password === confirmPassword
    : name.trim().length > 1 && validateIraqiPhone(phone);

  const handleSubmit = async () => {
    if (!canSubmit || loading) return;

    if (!name.trim()) {
      Alert.alert('خطأ', 'الرجاء إدخال الاسم');
      return;
    }

    if (method === 'phone') {
      if (!phone.trim()) {
        Alert.alert('خطأ', 'الرجاء إدخال رقم الهاتف');
        return;
      }
      if (!validateIraqiPhone(phone)) {
        Alert.alert('خطأ', 'الرجاء إدخال رقم هاتف عراقي صحيح');
        return;
      }
      // Phone signup - navigate to OTP or account type
      router.push({
        pathname: '/account-type',
        params: { name, phone }
      });
    } else {
      // Email signup with Firebase
      setLoading(true);
      setError(null);
      try {
        const user = await signUpEmail(name.trim(), email.trim(), password);
        const displayName = user.displayName || name || 'مستخدم';
        router.replace({ pathname: '/account-type' as any, params: { name: displayName, email: email.trim(), phone: phone.trim() || undefined } });
      } catch (e: any) {
        let errorMessage = 'تعذّر إنشاء الحساب';
        if (e?.code === 'auth/email-already-in-use') {
          errorMessage = 'البريد الإلكتروني مستخدم بالفعل';
        } else if (e?.code === 'auth/invalid-email') {
          errorMessage = 'البريد الإلكتروني غير صالح';
        } else if (e?.code === 'auth/weak-password') {
          errorMessage = 'كلمة المرور ضعيفة جداً';
        }
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity
          style={[styles.backButton, { transform: [{ scaleX: -1 }] }]}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color={Colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>إنشاء حساب جديد</Text>
          <Text style={styles.subtitle}>أدخل معلوماتك للبدء</Text>
        </View>

        {/* Method Toggle */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleButton, method === 'phone' && styles.toggleActive]}
            onPress={() => { setMethod('phone'); setError(null); }}
          >
            <Phone size={18} color={method === 'phone' ? Colors.textPrimary : Colors.textSecondary} />
            <Text style={[styles.toggleText, method === 'phone' && styles.toggleTextActive]}>رقم الهاتف</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, method === 'email' && styles.toggleActive]}
            onPress={() => { setMethod('email'); setError(null); }}
          >
            <Mail size={18} color={method === 'email' ? Colors.textPrimary : Colors.textSecondary} />
            <Text style={[styles.toggleText, method === 'email' && styles.toggleTextActive]}>البريد الإلكتروني</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>الاسم</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="أدخل اسمك"
              placeholderTextColor="#999999"
              textAlign="right"
            />
          </View>

          {method === 'phone' ? (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>رقم الهاتف</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="07XX XXX XXXX"
                placeholderTextColor="#999999"
                keyboardType="phone-pad"
                textAlign="right"
                maxLength={11}
              />
            </View>
          ) : (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>البريد الإلكتروني</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  placeholderTextColor="#999999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  textAlign="right"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>كلمة المرور</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#999999"
                  secureTextEntry
                  textAlign="right"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>تأكيد كلمة المرور</Text>
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="••••••••"
                  placeholderTextColor="#999999"
                  secureTextEntry
                  textAlign="right"
                />
                {password !== confirmPassword && confirmPassword.length > 0 && (
                  <Text style={styles.errorHint}>كلمات المرور غير متطابقة</Text>
                )}
              </View>
            </>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.submitButton, !canSubmit && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={!canSubmit || loading}
          >
            {loading ? (
              <ActivityIndicator color={Colors.textPrimary} />
            ) : (
              <Text style={styles.submitButtonText}>إنشاء الحساب</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.alt} onPress={() => router.replace('/auth/login' as any)}>
            <Text style={styles.altText}>لديك حساب بالفعل؟ تسجيل الدخول</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 32,
    paddingTop: 60,
    paddingBottom: 40,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
    alignSelf: 'flex-end',
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  header: {
    marginBottom: 24,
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
    gap: 16,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    textAlign: 'right',
  },
  input: {
    backgroundColor: Colors.inputBackground,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  error: {
    color: Colors.error,
    textAlign: 'center',
    marginTop: 4,
  },
  errorHint: {
    color: Colors.error,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '600',
  },
  alt: {
    alignItems: 'center',
    marginTop: 16,
  },
  altText: {
    color: Colors.textSecondary,
  },
});
