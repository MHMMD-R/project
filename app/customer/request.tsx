import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Image, Alert, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import TypeSelectorModal, { TypeSelection, COUNTRIES } from '@/app/customer/components/TypeSelectorModal';
import { createPartRequest } from '@/lib/partRequests';

import { auth } from '@/app/firebase';

export default function RequestScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [partName, setPartName] = useState('');
  const [typeSel, setTypeSel] = useState<TypeSelection>({ countries: [], brand: null });
  const [notes, setNotes] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const user = auth.currentUser;
  const customerId = user?.uid || 'guest';
  const customerName = user?.displayName || 'زبون (ضيف)';

  // ... (keeping existing functions pickFromLibrary, takePhoto, confirm unchanged) ... 
  // NOTE: In replace_file_content, I am not replacing the functions themselves if I don't select them, 
  // but I need to make sure I don't break the component body.
  // The tool replaces the RANGE. So I must be careful.
  // I will just replace the render part mostly.

  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('السماح بالصور', 'يرجى منح إذن الوصول للصور.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] as any, quality: 0.8 });
    if (!result.canceled && result.assets?.length) { setImage(result.assets[0].uri); }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('السماح بالكاميرا', 'يرجى منح إذن الوصول للكاميرا.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!result.canceled && result.assets?.length) { setImage(result.assets[0].uri); }
  };

  const confirm = async () => {
    if (!partName.trim()) return Alert.alert('بيانات مطلوبة', 'أدخل اسم القطعة');
    if (typeSel.countries.length === 0 || !typeSel.brand) return Alert.alert('بيانات مطلوبة', 'اختر النوع (الدولة + الماركة)');

    setLoading(true);

    try {
      const result = await createPartRequest({
        customerId,
        customerName,
        partName: partName.trim(),
        brandId: typeSel.brand.id,
        brandName: typeSel.brand.name,
        countries: typeSel.countries,
        notes: notes.trim(),
        imageUrl: image || undefined,
      });

      if (result.matchedVendorsCount > 0) {
        Alert.alert(
          'تم إرسال الطلب ✓',
          `تم إرسال طلبك إلى ${result.matchedVendorsCount} تاجر متخصص. ستتلقى ردوداً قريباً.`,
          [
            {
              text: 'عرض المحادثات',
              onPress: () => router.replace('/customer/conversations' as any)
            },
            {
              text: 'الرئيسية',
              onPress: () => router.replace('/customer/home' as any),
              style: 'cancel'
            },
          ]
        );
      } else {
        Alert.alert(
          'تم إنشاء الطلب',
          'لا يوجد تجار متخصصين في هذه الماركة حالياً. سيتم إعلامك عند توفر تاجر.',
          [{ text: 'حسناً', onPress: () => router.replace('/customer/home' as any) }]
        );
      }
    } catch (error) {
      console.error('Failed to create request:', error);
      Alert.alert('خطأ', 'فشل في إرسال الطلب. يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = () => {
    if (!typeSel.brand) return 'اختر النوع';
    const countryName = COUNTRIES.find(c => c.id === typeSel.countries[0])?.label || '';
    return `${typeSel.brand.name} • ${countryName}`;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>طلب قطعة غيار</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.pageSubtitle}>سيتم إرسال طلبك لجميع التجار المتخصصين</Text>

        <Text style={styles.label}>اسم القطعة</Text>
        <TextInput
          style={styles.input}
          placeholder="مثال: فلتر زيت"
          placeholderTextColor="#8A8A8A"
          value={partName}
          onChangeText={setPartName}
          textAlign="right"
        />

        <Text style={styles.label}>النوع</Text>
        <TouchableOpacity style={styles.selectorBtn} onPress={() => setModalOpen(true)}>
          <Text style={styles.selectorText}>
            {getStatusText()}
          </Text>
        </TouchableOpacity>

        <Text style={styles.label}>ملاحظات</Text>
        <TextInput
          style={[styles.input, styles.notes]}
          placeholder="ملاحظات إضافية (اختياري)"
          placeholderTextColor="#8A8A8A"
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlign="right"
        />

        <Text style={styles.label}>صورة</Text>
        <View style={styles.row}>
          <TouchableOpacity style={styles.imageBtn} onPress={pickFromLibrary}>
            <Text style={styles.imageBtnText}>اختيار من المعرض</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.imageBtn, { backgroundColor: Colors.primary }]} onPress={takePhoto}>
            <Text style={[styles.imageBtnText, { color: '#FFF' }]}>التقاط صورة</Text>
          </TouchableOpacity>
        </View>

        {image && (
          <View style={styles.previewContainer}>
            <Image source={{ uri: image }} style={styles.preview} />
            <TouchableOpacity style={styles.removeBtn} onPress={() => setImage(null)}>
              <Text style={styles.removeBtnText}>إزالة</Text>
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[styles.confirm, loading && styles.confirmDisabled]}
          onPress={confirm}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={Colors.textPrimary} />
          ) : (
            <Text style={styles.confirmText}>إرسال الطلب</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <TypeSelectorModal
        visible={modalOpen}
        initial={typeSel}
        onClose={() => setModalOpen(false)}
        onConfirm={(sel) => { setTypeSel(sel); setModalOpen(false); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    transform: [{ scaleX: -1 }] // Flip for RTL arrow
  },
  pageSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'right',
    marginBottom: 16,
  },
  label: { color: Colors.textPrimary, fontSize: 14, textAlign: 'right' },
  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    color: Colors.textPrimary
  },
  notes: { minHeight: 100, textAlignVertical: 'top' },
  selectorBtn: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    borderRadius: 12,
    padding: 14,
    alignItems: 'flex-end'
  },
  selectorText: { color: Colors.textPrimary },
  row: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  imageBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14
  },
  imageBtnText: { color: Colors.textOnLight, fontWeight: '700' },
  previewContainer: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  preview: {
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.inputBorder
  },
  removeBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: Colors.error + '20',
    borderRadius: 8,
  },
  removeBtnText: { color: Colors.error, fontWeight: '600' },
  confirm: {
    marginTop: 16,
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center'
  },
  confirmDisabled: {
    opacity: 0.6,
  },
  confirmText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 16 },
});
