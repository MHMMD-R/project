import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { signUpEmail } from '@/lib/auth';

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = name.trim().length > 1 && email.trim().length > 3 && password.length >= 6 && password === confirm;

  const onSubmit = async () => {
    if (!canSubmit || loading) return;
    setLoading(true);
    setError(null);
    try {
      const user = await signUpEmail(name.trim(), email, password);
      const displayName = user.displayName || name || 'مستخدم';
      router.replace({ pathname: '/account-type' as any, params: { name: displayName } });
    } catch (e: any) {
      setError(e?.message || 'تعذّر إنشاء الحساب');
    } finally {
      setLoading(false);
    }
  };

  const skip = () => router.replace({ pathname: '/account-type' as any, params: { name: name.trim() || 'مستخدم تجريبي' } });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>إنشاء حساب</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>الاسم</Text>
        <TextInput
          style={styles.input}
          placeholder="الاسم الكامل"
          placeholderTextColor="#8A8A8A"
          value={name}
          onChangeText={setName}
          textAlign="right"
        />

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

        <Text style={styles.label}>تأكيد كلمة المرور</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor="#8A8A8A"
          value={confirm}
          onChangeText={setConfirm}
          textAlign="right"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity style={[styles.submit, !canSubmit && styles.submitDisabled]} onPress={onSubmit} disabled={!canSubmit || loading}>
          {loading ? <ActivityIndicator color={Colors.textOnLight} /> : <Text style={styles.submitText}>إنشاء حساب</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={styles.alt} onPress={() => router.replace('/auth/login' as any)}>
          <Text style={styles.altText}>لديك حساب بالفعل؟ تسجيل الدخول</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.alt} onPress={skip}>
          <Text style={styles.altText}>إنشاء حساب تجريبي بدون تسجيل</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, padding: 24, paddingTop: 56 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.inputBorder, transform: [{ scaleX: -1 }] },
  title: { color: Colors.textPrimary, fontSize: 22, fontWeight: '700' },
  form: { gap: 12 },
  label: { color: Colors.textPrimary, fontSize: 14, textAlign: 'right' },
  input: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.inputBorder, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 12, color: Colors.textPrimary },
  error: { color: Colors.error, textAlign: 'center', marginTop: 4 },
  submit: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  submitDisabled: { opacity: 0.5 },
  submitText: { color: Colors.textPrimary, fontWeight: '700' },
  link: { alignItems: 'center', marginTop: 8 },
  linkText: { color: Colors.textSecondary },
  alt: { alignItems: 'center', marginTop: 16 },
  altText: { color: Colors.textSecondary },
});
