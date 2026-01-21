import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, RotateCcw } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Local Assets and Data
const BRANDS = [
    { id: 'toyota', name: 'Toyota', country: 'japan', logo: require('../../assets/images/brands/toyota.png') },
    { id: 'ford', name: 'Ford', country: 'usa', logo: require('../../assets/images/brands/ford.png') },
    { id: 'mg', name: 'MG', country: 'china', logo: require('../../assets/images/brands/mg.png') },
    { id: 'soueast', name: 'Soueast', country: 'china', logo: require('../../assets/images/brands/soueast.png') },
    { id: 'bmw', name: 'BMW', country: 'germany', logo: require('../../assets/images/brands/bmw.png') },
    { id: 'kia', name: 'Kia', country: 'korea', logo: require('../../assets/images/brands/kia.png') },
    { id: 'nissan', name: 'Nissan', country: 'japan', logo: require('../../assets/images/brands/nissan.png') },
    { id: 'honda', name: 'Honda', country: 'japan', logo: require('../../assets/images/brands/honda.png') },
    { id: 'hyundai', name: 'Hyundai', country: 'korea', logo: require('../../assets/images/brands/hyundai.png') },
    { id: 'mercedes', name: 'Mercedes', country: 'germany', logo: require('../../assets/images/brands/mercedes.png') },
    { id: 'audi', name: 'Audi', country: 'germany', logo: require('../../assets/images/brands/audi.png') },
    { id: 'chevrolet', name: 'Chevrolet', country: 'usa', logo: require('../../assets/images/brands/chevrolet.png') },
    { id: 'lexus', name: 'Lexus', country: 'japan', logo: require('../../assets/images/brands/lexus.png') },
    { id: 'volkswagen', name: 'Volkswagen', country: 'germany', logo: require('../../assets/images/brands/volkswagen.png') },
    { id: 'mazda', name: 'Mazda', country: 'japan', logo: require('../../assets/images/brands/mazda.png') },
];

export default function ModelFilterScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams();

    // Parse initial selected brands from params
    const initialBrands = params.brands ? JSON.parse(params.brands as string) : [];
    const [selectedBrands, setSelectedBrands] = useState<string[]>(initialBrands);

    // Parse selected countries from params
    const selectedCountries = params.countries ? JSON.parse(params.countries as string) : [];

    // Filter brands based on selected countries
    const filteredBrands = selectedCountries.length > 0
        ? BRANDS.filter(brand => selectedCountries.includes(brand.country))
        : BRANDS;

    const handleBack = () => {
        router.back();
    };

    const handleReset = () => {
        setSelectedBrands([]);
    };

    const toggleBrand = (id: string) => {
        if (selectedBrands.includes(id)) {
            setSelectedBrands(prev => prev.filter(item => item !== id));
        } else {
            setSelectedBrands(prev => [...prev, id]);
        }
    };

    const handleSave = () => {
        router.push({
            pathname: '/vendor/category',
            params: { ...params, brands: JSON.stringify(selectedBrands) }
        });
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top + 20 }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={handleBack}
                >
                    <ArrowLeft size={24} color={Colors.textPrimary} />
                </TouchableOpacity>

                <Text style={styles.title}>ماركة السيارة</Text>
                <Text style={styles.subtitle}>اختر الماركات التي تتوفر قطع غيارها لديك</Text>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Brands Section */}
                <View style={styles.section}>
                    <View style={styles.brandsGrid}>
                        {filteredBrands.length > 0 ? (
                            filteredBrands.map((brand) => {
                                const isSelected = selectedBrands.includes(brand.id);
                                return (
                                    <TouchableOpacity
                                        key={brand.id}
                                        style={[
                                            styles.brandCard,
                                            isSelected && styles.brandCardSelected
                                        ]}
                                        onPress={() => toggleBrand(brand.id)}
                                    >
                                        <View style={styles.logoContainer}>
                                            <Image
                                                source={brand.logo}
                                                style={styles.brandLogo}
                                                resizeMode="contain"
                                            />
                                        </View>
                                        <Text style={[styles.brandName, isSelected && styles.brandNameSelected]} numberOfLines={1}>
                                            {brand.name}
                                        </Text>
                                        {isSelected && <View style={styles.checkmark} />}
                                    </TouchableOpacity>
                                );
                            })
                        ) : (
                            <Text style={styles.noBrandsText}>لا توجد ماركات متاحة للدول المختارة.</Text>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Footer */}
            <View style={styles.footer}>
                <TouchableOpacity
                    style={styles.saveButton}
                    onPress={handleSave}
                >
                    <Text style={styles.saveButtonText}>حفظ الاختيار ({selectedBrands.length})</Text>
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
        flex: 1,
        // paddingHorizontal: 20, // Removed as container has padding
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textSecondary,
        marginBottom: 12,
    },
    brandsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    brandCard: {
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
    brandCardSelected: {
        borderColor: Colors.primary,
        borderWidth: 2,
        backgroundColor: Colors.primary + '10',
    },
    logoContainer: {
        width: 60,
        height: 60,
        backgroundColor: '#FFFFFF',
        borderRadius: 30, // Circle
        marginBottom: 8,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        padding: 8,
    },
    brandLogo: {
        width: '100%',
        height: '100%',
    },
    brandName: {
        fontSize: 12,
        color: Colors.textSecondary,
        textAlign: 'center',
        fontWeight: '500',
    },
    brandNameSelected: {
        color: Colors.primary,
        fontWeight: 'bold',
    },
    checkmark: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
    },
    footer: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: Colors.border + '20',
        backgroundColor: Colors.background,
    },
    saveButton: {
        backgroundColor: Colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    saveButtonText: {
        color: Colors.textPrimary,
        fontSize: 18,
        fontWeight: '600',
    },
    noBrandsText: {
        color: Colors.textSecondary,
        fontSize: 16,
        textAlign: 'center',
        padding: 20,
        width: '100%',
    },
});
