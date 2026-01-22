import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { createConversation } from '@/lib/chat';
import { subscribeToVendorRequests, PartRequest } from '@/lib/partRequests';
import { getVendorProfile } from '@/lib/vendors';
import { auth } from '@/app/firebase';
import { Colors } from '@/constants/Colors';
import { ArrowLeft, Clock, MapPin, User, CheckCircle } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function VendorRequestsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [requests, setRequests] = useState<PartRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [acceptingId, setAcceptingId] = useState<string | null>(null); // Track which request is being accepted

    const user = auth.currentUser;

    useEffect(() => {
        if (!user) return;

        let unsubscribe: () => void;

        // 1. Get vendor profile to know their brands
        getVendorProfile(user.uid).then((vendor) => {
            console.log('[VendorRequests] Fetched profile for', user.uid, ':', JSON.stringify(vendor, null, 2));

            if (vendor?.isUniversal) {
                console.log('[VendorRequests] Vendor is UNIVERSAL');
                // 3. Subscribe to ALL requests for Universal Vendor
                const { subscribeToAllRequests } = require('@/lib/partRequests');
                unsubscribe = subscribeToAllRequests((data: PartRequest[]) => {
                    console.log('[VendorRequests] Universal requests:', data.length);
                    setRequests(data);
                    setLoading(false);
                });
            } else if (vendor && vendor.specializedBrands && vendor.specializedBrands.length > 0) {
                console.log('[VendorRequests] Vendor has specialized brands:', vendor.specializedBrands);
                // 2. Subscribe to requests for those brands
                unsubscribe = subscribeToVendorRequests(vendor.specializedBrands, (data) => {
                    console.log('[VendorRequests] Specialized requests:', data.length);
                    setRequests(data);
                    setLoading(false);
                });
            } else {
                console.log('[VendorRequests] No brands found or not universal. Specialized:', vendor?.specializedBrands);
                setLoading(false);
            }
        });

        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [user]);

    const handleAccept = async (req: PartRequest) => {
        if (!user || acceptingId) return;
        setAcceptingId(req.id);

        try {
            const vendorProfile = await getVendorProfile(user.uid);
            if (!vendorProfile) throw new Error("Vendor profile not found");

            // Create conversation
            const conversationId = await createConversation({
                customerId: req.customerId,
                customerName: req.customerName,
                vendorId: user.uid,
                vendorName: vendorProfile.name,
                partRequestId: req.id,
                partRequestSummary: `${req.partName} - ${req.brandName}`,
            });

            // Navigate to chat
            router.push({
                pathname: '/vendor/chat' as any,
                params: { conversationId, name: req.customerName }
            });
        } catch (error) {
            console.error('Failed to accept request:', error);
            Alert.alert('خطأ', 'فشل قبول الطلب. يرجى المحاولة مرة أخرى.');
        } finally {
            setAcceptingId(null);
        }
    };

    const renderItem = ({ item }: { item: PartRequest }) => (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <View style={styles.brandBadge}>
                    <Text style={styles.brandText}>{item.brandName}</Text>
                </View>
                <Text style={styles.timeAgo}>قبل {getTimeAgo(item.createdAt)}</Text>
            </View>

            <Text style={styles.partName}>{item.partName}</Text>

            <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                    <User size={14} color={Colors.textSecondary} />
                    <Text style={styles.detailText}>{item.customerName}</Text>
                </View>
                <View style={styles.detailItem}>
                    <MapPin size={14} color={Colors.textSecondary} />
                    <Text style={styles.detailText}>{item.countries.join('، ')}</Text>
                </View>
            </View>

            {item.notes ? (
                <Text style={styles.notes} numberOfLines={2}>{item.notes}</Text>
            ) : null}

            {item.imageUrl && (
                <Image source={{ uri: item.imageUrl }} style={styles.requestImage} />
            )}

            <TouchableOpacity
                style={[styles.acceptButton, acceptingId === item.id && styles.disabledButton]}
                onPress={() => handleAccept(item)}
                disabled={!!acceptingId}
            >
                {acceptingId === item.id ? (
                    <ActivityIndicator color="#FFF" />
                ) : (
                    <>
                        <Text style={styles.acceptButtonText}>قبول و بدء المحادثة</Text>
                        <CheckCircle size={18} color="#FFF" />
                    </>
                )}
            </TouchableOpacity>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={22} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>الطلبات المتاحة</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={styles.loader}>
                    <ActivityIndicator size="large" color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={requests}
                    keyExtractor={(item) => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <Clock size={48} color={Colors.textSecondary} />
                            <Text style={styles.emptyText}>لا توجد طلبات جديدة حالياً</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

function getTimeAgo(timestamp: number) {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'الآن';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} دقيقة`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ساعة`;
    return `${Math.floor(hours / 24)} يوم`;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 16,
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
        transform: [{ scaleX: -1 }]
    },
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        gap: 16,
    },
    card: {
        backgroundColor: Colors.card,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: Colors.border + '40',
    },
    cardHeader: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    brandBadge: {
        backgroundColor: Colors.primary + '20',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.primary + '40',
    },
    brandText: {
        color: Colors.primary,
        fontSize: 12,
        fontWeight: '700',
    },
    timeAgo: {
        color: Colors.textSecondary,
        fontSize: 12,
    },
    partName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: Colors.textPrimary,
        marginBottom: 8,
        textAlign: 'right',
    },
    detailsRow: {
        flexDirection: 'row-reverse',
        gap: 16,
        marginBottom: 12,
    },
    detailItem: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        gap: 6,
    },
    detailText: {
        color: Colors.textSecondary,
        fontSize: 13,
    },
    notes: {
        color: Colors.textSecondary,
        fontSize: 14,
        marginBottom: 12,
        textAlign: 'right',
        backgroundColor: Colors.background,
        padding: 8,
        borderRadius: 8,
    },
    requestImage: {
        width: '100%',
        height: 150,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.border + '20',
    },
    acceptButton: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: Colors.success, // Green for accept action
        paddingVertical: 12,
        borderRadius: 12,
    },
    acceptButtonText: {
        color: '#FFF',
        fontSize: 16,
        fontWeight: 'bold',
    },
    disabledButton: {
        opacity: 0.7
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 60,
        gap: 12,
    },
    emptyText: {
        color: Colors.textSecondary,
        fontSize: 16,
    },
});
