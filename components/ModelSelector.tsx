// components/ModelSelector.tsx
import React from 'react';
import { View, Text, Image, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Colors } from '@/constants/Colors';

// Placeholder brand data mapping country codes to brand arrays
const BRAND_DATA: Record<string, { id: string; name: string; image: string }[]> = {
    usa: [
        { id: 'brand1', name: 'Brand A', image: 'https://via.placeholder.com/80/FF0000/FFFFFF?text=A' },
        { id: 'brand2', name: 'Brand B', image: 'https://via.placeholder.com/80/00FF00/FFFFFF?text=B' },
    ],
    korea: [
        { id: 'brand3', name: 'Brand C', image: 'https://via.placeholder.com/80/0000FF/FFFFFF?text=C' },
        { id: 'brand4', name: 'Brand D', image: 'https://via.placeholder.com/80/FFFF00/FFFFFF?text=D' },
    ],
    japan: [
        { id: 'brand5', name: 'Brand E', image: 'https://via.placeholder.com/80/FF00FF/FFFFFF?text=E' },
        { id: 'brand6', name: 'Brand F', image: 'https://via.placeholder.com/80/00FFFF/FFFFFF?text=F' },
    ],
};

type ModelSelectorProps = {
    selectedCountries: string[];
};

export default function ModelSelector({ selectedCountries }: ModelSelectorProps) {
    // Build a map of unique brands based on selected countries
    const brandsMap = new Map<string, typeof BRAND_DATA['usa'][0]>();
    selectedCountries.forEach((c) => {
        const list = BRAND_DATA[c];
        if (list) {
            list.forEach((b) => brandsMap.set(b.id, b));
        }
    });
    const brands = Array.from(brandsMap.values());

    // Debug: log the filtered brands to the Expo console for manual verification
    console.log('ModelSelector - selectedCountries:', selectedCountries, 'filtered brands count:', brands.length);

    // Show a friendly message when no brands are available for the selected countries
    if (brands.length === 0) {
        return (
            <View style={styles.container}>
                <Text style={styles.title}>الماركات المتاحة</Text>
                <Text style={styles.empty}>No brands available for the selected country.</Text>
            </View>
        );
    }

    const renderItem = ({ item }: { item: typeof brands[0] }) => (
        <TouchableOpacity style={styles.card} activeOpacity={0.8}>
            <Image source={{ uri: item.image }} style={styles.image} />
            <Text style={styles.name}>{item.name}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.title}>الماركات المتاحة</Text>
            <FlatList
                data={brands}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.list}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingHorizontal: 16,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 12,
        textAlign: 'right',
    },
    list: {
        gap: 12,
    },
    card: {
        width: 80,
        alignItems: 'center',
        backgroundColor: Colors.card,
        borderRadius: 12,
        padding: 8,
        borderWidth: 1,
        borderColor: Colors.inputBorder,
    },
    image: {
        width: 48,
        height: 48,
        borderRadius: 8,
        marginBottom: 4,
    },
    name: {
        fontSize: 12,
        color: Colors.textPrimary,
        textAlign: 'center',
    },
    empty: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        marginTop: 8,
    },
});
