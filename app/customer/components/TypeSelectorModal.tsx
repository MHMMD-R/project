import React, { useMemo, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView, Image } from 'react-native';
import { Colors } from '@/constants/Colors';

export const COUNTRIES = [
  { id: 'usa', label: 'أمريكا', flag: 'https://flagcdn.com/w640/us.png' },
  { id: 'korea', label: 'كوريا الجنوبية', flag: 'https://flagcdn.com/w640/kr.png' },
  { id: 'japan', label: 'اليابان', flag: 'https://flagcdn.com/w640/jp.png' },
  { id: 'germany', label: 'ألمانيا', flag: 'https://flagcdn.com/w640/de.png' },
  { id: 'china', label: 'الصين', flag: 'https://flagcdn.com/w640/cn.png' },
  { id: 'uk', label: 'بريطانيا', flag: 'https://flagcdn.com/w640/gb.png' },
  { id: 'france', label: 'فرنسا', flag: 'https://flagcdn.com/w640/fr.png' },
];

const BRANDS: { id: string; name: string; country: string; logo: any }[] = [
  { id: 'toyota', name: 'Toyota', country: 'japan', logo: require('@/assets/images/brands/toyota.png') },
  { id: 'ford', name: 'Ford', country: 'usa', logo: require('@/assets/images/brands/ford.png') },
  { id: 'mg', name: 'MG', country: 'china', logo: require('@/assets/images/brands/mg.png') },
  { id: 'soueast', name: 'Soueast', country: 'china', logo: require('@/assets/images/brands/soueast.png') },
  { id: 'bmw', name: 'BMW', country: 'germany', logo: require('@/assets/images/brands/bmw.png') },
  { id: 'kia', name: 'Kia', country: 'korea', logo: require('@/assets/images/brands/kia.png') },
  { id: 'nissan', name: 'Nissan', country: 'japan', logo: require('@/assets/images/brands/nissan.png') },
  { id: 'honda', name: 'Honda', country: 'japan', logo: require('@/assets/images/brands/honda.png') },
  { id: 'hyundai', name: 'Hyundai', country: 'korea', logo: require('@/assets/images/brands/hyundai.png') },
  { id: 'mercedes', name: 'Mercedes', country: 'germany', logo: require('@/assets/images/brands/mercedes.png') },
  { id: 'audi', name: 'Audi', country: 'germany', logo: require('@/assets/images/brands/audi.png') },
  { id: 'chevrolet', name: 'Chevrolet', country: 'usa', logo: require('@/assets/images/brands/chevrolet.png') },
  { id: 'lexus', name: 'Lexus', country: 'japan', logo: require('@/assets/images/brands/lexus.png') },
  { id: 'volkswagen', name: 'Volkswagen', country: 'germany', logo: require('@/assets/images/brands/volkswagen.png') },
  { id: 'mazda', name: 'Mazda', country: 'japan', logo: require('@/assets/images/brands/mazda.png') },
];

export type TypeSelection = {
  countries: string[];
  brand?: { id: string; name: string; image?: string } | null;
};

export default function TypeSelectorModal({
  visible,
  onClose,
  onConfirm,
  initial,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: (sel: TypeSelection) => void;
  initial?: TypeSelection;
}) {
  const [page, setPage] = useState(0);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(initial?.countries || []);
  const [brand, setBrand] = useState<TypeSelection['brand']>(initial?.brand || null);

  const toggleCountry = (id: string) => {
    // Single selection: if clicking the same one, toggle off (optional) or just keep it.
    // Making it behave like a radio button: always set to just this one.
    // If we want to allow deselecting:
    // setSelectedCountries((prev) => (prev.includes(id) ? [] : [id]));
    
    // But usually "select one" implies straightforward switching. 
    // Let's allow deselecting if clicking the same one, otherwise switch.
    setSelectedCountries((prev) => (prev.includes(id) ? [] : [id]));
  };

  const filteredBrands = useMemo(() => BRANDS.filter(b => selectedCountries.length===0 || selectedCountries.includes(b.country)), [selectedCountries]);
  const canNext = page === 0 ? selectedCountries.length > 0 : !!brand;

  const handleNext = () => {
    if (page === 0) setPage(1);
    else if (brand && selectedCountries.length) onConfirm({ countries: selectedCountries, brand });
  };

  const handleBack = () => {
    if (page === 1) setPage(0);
    else onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack} style={styles.navBtn}><Text style={styles.navText}>{page === 0 ? 'إلغاء' : 'رجوع'}</Text></TouchableOpacity>
            <Text style={styles.title}>{page === 0 ? 'اختر الدولة' : 'اختر الماركة'}</Text>
            <TouchableOpacity onPress={handleNext} disabled={!canNext} style={[styles.navBtn, !canNext && { opacity: 0.4 }]}>
              <Text style={styles.navText}>{page === 0 ? 'التالي' : 'تأكيد'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tabs}>
            <TouchableOpacity style={[styles.tab, page === 0 && styles.tabActive]} onPress={() => setPage(0)}>
              <Text style={styles.tabText}>الدول</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.tab, page === 1 && styles.tabActive]} onPress={() => selectedCountries.length && setPage(1)}>
              <Text style={styles.tabText}>الماركات</Text>
            </TouchableOpacity>
          </View>

          {page === 0 ? (
            <ScrollView contentContainerStyle={styles.grid}>
              {COUNTRIES.map((c) => {
                const sel = selectedCountries.includes(c.id);
                return (
                  <TouchableOpacity key={c.id} style={[styles.tile, sel && styles.tileSel]} onPress={() => toggleCountry(c.id)}>
                    <View style={styles.flagWrap}><Image source={{ uri: c.flag }} style={styles.flag} /></View>
                    <Text style={[styles.countryName, sel && styles.countryNameSel]} numberOfLines={1}>{c.label}</Text>
                    {sel && <View style={styles.dot} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <ScrollView>
              <View style={styles.brandGrid}>
                {filteredBrands.map((b) => {
                  const sel = brand?.id === b.id;
                  return (
                    <TouchableOpacity key={b.id} style={[styles.brandCard, sel && styles.brandCardSel]} onPress={() => setBrand(sel ? null : { id: b.id, name: b.name })}>
                      <Image source={b.logo} style={styles.logo} resizeMode="contain" />
                      <Text style={[styles.brandName, sel && styles.brandNameSel]} numberOfLines={1}>{b.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {brand ? (
                <View style={styles.preview}>
                  <Image source={BRANDS.find(x=>x.id===brand?.id)?.logo} style={styles.previewImg} />
                  <Text style={styles.previewText}>المحدد: {brand?.name}</Text>
                </View>
              ) : null}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' },
  card: { width: '92%', maxHeight: '85%', backgroundColor: Colors.background, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: Colors.inputBorder },
  header: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderBottomWidth: 1, borderBottomColor: Colors.inputBorder },
  title: { color: Colors.textPrimary, fontSize: 16, fontWeight: '700' },
  navBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  navText: { color: Colors.primary, fontWeight: '700' },
  tabs: { flexDirection: 'row-reverse', paddingHorizontal: 12, paddingVertical: 8, gap: 8, borderBottomWidth: 1, borderBottomColor: Colors.inputBorder },
  tab: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: Colors.card },
  tabActive: { backgroundColor: Colors.primary + '22' },
  tabText: { color: Colors.textPrimary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16, justifyContent: 'space-between' },
  tile: { width: '30%', aspectRatio: 0.85, backgroundColor: Colors.card, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border + '40', padding: 8, position: 'relative' },
  tileSel: { borderColor: Colors.primary, borderWidth: 2, backgroundColor: Colors.primary + '10' },
  flagWrap: { width: 60, height: 60, backgroundColor: '#fff', borderRadius: 30, marginBottom: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 8 },
  flag: { width: '100%', height: '100%' },
  countryName: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', fontWeight: '500' },
  countryNameSel: { color: Colors.primary, fontWeight: 'bold' },
  dot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  brandGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16, justifyContent: 'space-between' },
  brandCard: { width: '30%', aspectRatio: 0.85, backgroundColor: Colors.card, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border + '40', padding: 8, position: 'relative' },
  brandCardSel: { borderColor: Colors.primary, borderWidth: 2, backgroundColor: Colors.primary + '10' },
  logo: { width: 60, height: 60, marginBottom: 8 },
  brandName: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', fontWeight: '500' },
  brandNameSel: { color: Colors.primary, fontWeight: 'bold' },
  preview: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  previewImg: { width: 40, height: 40, borderRadius: 8 },
  previewText: { color: Colors.textPrimary },
});
