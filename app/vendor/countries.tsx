import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const COUNTRIES = [
    { id: 'usa', label: 'أمريكا', flag: 'https://flagcdn.com/w640/us.png' },
    { id: 'korea', label: 'كوريا الجنوبية', flag: 'https://flagcdn.com/w640/kr.png' },
    { id: 'japan', label: 'اليابان', flag: 'https://flagcdn.com/w640/jp.png' },
    { id: 'germany', label: 'ألمانيا', flag: 'https://flagcdn.com/w640/de.png' },
    { id: 'china', label: 'الصين', flag: 'https://flagcdn.com/w640/cn.png' },
    { id: 'uk', label: 'بريطانيا', flag: 'https://flagcdn.com/w640/gb.png' },
    { id: 'france', label: 'فرنسا', flag: 'https://flagcdn.com/w640/fr.png' },
];

export default function VendorCountriesScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams();
    const [selected, setSelected] = useState<string[]>([]);

    const toggleCountry = (id: string) => {
        if (selected.includes(id)) {
            setSelected(selected.filter(c => c !== id));
        } else {
            setSelected([...selected, id]);
        }
    };

    const handleNext = () => {
        if (selected.length === 0) {
            Alert.alert('تنبيه', 'الرجاء اختيار دولة واحدة على الأقل');
            return;
        }

        router.push({
            pathname: '/vendor/category',
            params: { ...params, countries: JSON.stringify(selected) }
        });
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

                <Text style={styles.title}>بلد المنشأ</Text>
                <Text style={styles.subtitle}>اختر الدول التي تستورد منها (يمكن اختيار أكثر من دولة)</Text>
            </View>

            <ScrollView contentContainerStyle={styles.grid}>
                {COUNTRIES.map((country) => {
                    const isSelected = selected.includes(country.id);
                    return (
                        <TouchableOpacity
                            key={country.id}
                            style={[
                                styles.tile,
                                isSelected && styles.tileSelected
                            ]}
                            onPress={() => toggleCountry(country.id)}
                            activeOpacity={0.8}
                        >
                            <View style={styles.flagContainer}>
                                <Image
                                    source={{ uri: country.flag }}
                                    style={styles.flagImage}
                                    resizeMode="contain"
                                />
                            </View>
                            <Text style={[styles.countryName, isSelected && styles.countryNameSelected]} numberOfLines={1}>
                                {country.label}
                            </Text>
                            {isSelected && <View style={styles.checkIcon} />}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.nextButton, selected.length === 0 && styles.nextButtonDisabled]}
                    onPress={handleNext}
                    disabled={selected.length === 0}
                >
                    <Text style={styles.nextButtonText}>حفظ</Text>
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
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    tile: {
        width: '30%',
        aspectRatio: 0.85,
        backgroundColor: Colors.card,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.border + '40',
        padding: 8,
        position: 'relative',
    },
    tileSelected: {
        borderColor: Colors.primary,
        borderWidth: 2,
        backgroundColor: Colors.primary + '10',
    },
    flagContainer: {
        width: 60,
        height: 60,
        backgroundColor: '#FFFFFF',
        borderRadius: 30, // Circle
        marginBottom: 8,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: 8, // Adjust padding for flags if needed
    },
    flagImage: {
        width: '100%',
        height: '100%',
    },
    checkIcon: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    countryName: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
        fontWeight: '500',
    },
    countryNameSelected: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    footer: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: Colors.border + '20',
        backgroundColor: Colors.background,
    },
    nextButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    nextButtonDisabled: {
        backgroundColor: Colors.card,
        opacity: 0.5,
    },
    nextButtonText: {
        color: Colors.textPrimary,
        fontSize: 18,
        fontWeight: '600',
    },
});
