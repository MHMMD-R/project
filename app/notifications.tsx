import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, AlertCircle } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { useEffect, useState } from 'react';
import { auth } from '@/app/firebase';
import { subscribeToVendorRequests, subscribeToAllRequests, PartRequest } from '@/lib/partRequests';
import { getVendorProfile } from '@/lib/vendors';
import { getCustomerProfile } from '@/lib/customers';
import { Conversation, getConversationByPair, subscribeToCustomerConversations, subscribeToVendorConversations } from '@/lib/chat';

export default function NotificationsScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [navigating, setNavigating] = useState(false);
    const [notifications, setNotifications] = useState<(PartRequest | Conversation)[]>([]);

    useEffect(() => {
        const user = auth.currentUser;
        console.log('[Notifications] Current user:', user?.uid);
        if (!user) return;

        let unsubRequests = () => { };
        let unsubChats = () => { };

        const setup = async () => {
            const vendor = await getVendorProfile(user.uid);
            console.log('[Notifications] Vendor profile:', vendor);

            if (vendor) {
                // --- VENDOR LOGIC ---
                // 1. Part Requests
                if (vendor.isUniversal) {
                    console.log('[Notifications] Subscribing to ALL requests (universal vendor)');
                    unsubRequests = subscribeToAllRequests((reqs) => {
                        console.log('[Notifications] Received ALL requests:', reqs.length);
                        updateNotifications('request', reqs);
                    });
                } else {
                    console.log('[Notifications] Subscribing to vendor requests for brands:', vendor.specializedBrands);
                    unsubRequests = subscribeToVendorRequests(vendor.specializedBrands || [], (reqs) => {
                        console.log('[Notifications] Received vendor requests:', reqs.length);
                        updateNotifications('request', reqs);
                    });
                }

                // 2. Unread Messages
                unsubChats = subscribeToVendorConversations(user.uid, (chats) => {
                    const unread = chats.filter(c => c.unreadByVendor > 0);
                    console.log('[Notifications] Received chats:', chats.length, 'unread:', unread.length);
                    updateNotifications('chat', unread);
                });

            } else {
                const customer = await getCustomerProfile(user.uid);
                console.log('[Notifications] Customer profile:', customer);
                if (customer) {
                    // --- CUSTOMER LOGIC ---
                    // 1. Unread Messages
                    unsubChats = subscribeToCustomerConversations(user.uid, (chats) => {
                        const unread = chats.filter(c => c.unreadByCustomer > 0);
                        console.log('[Notifications] Customer chats:', chats.length, 'unread:', unread.length);
                        updateNotifications('chat', unread);
                    });

                    // (Optional) Could also subscribe to request status updates here
                }
            }
            setLoading(false);
        };

        // Helper to merge sources
        let requestItems: PartRequest[] = [];
        let chatItems: Conversation[] = [];

        const updateNotifications = (type: 'request' | 'chat', items: any[]) => {
            if (type === 'request') requestItems = items;
            if (type === 'chat') chatItems = items;

            // Merge and Sort by Date (newest first)
            const merged = [...requestItems, ...chatItems].sort((a, b) => {
                const timeA = (a as PartRequest).createdAt || (a as Conversation).lastMessageAt;
                const timeB = (b as PartRequest).createdAt || (b as Conversation).lastMessageAt;
                return timeB - timeA;
            });
            setNotifications(merged);
        };

        setup();
        return () => {
            unsubRequests();
            unsubChats();
        };
    }, []);

    const handlePress = async (item: PartRequest | Conversation) => {
        if (navigating) return;
        setNavigating(true);
        const user = auth.currentUser;

        try {
            // Check if it's a Conversation (has unread counts) or a PartRequest
            if ('unreadByVendor' in item || 'unreadByCustomer' in item) {
                // It's a Conversation
                const conv = item as Conversation;
                const isVendor = user?.uid === conv.vendorId;

                router.push({
                    pathname: isVendor ? '/vendor/chat' : '/customer/chat',
                    params: {
                        conversationId: conv.id,
                        recipientName: isVendor ? conv.customerName : conv.vendorName,
                        recipientId: isVendor ? conv.customerId : conv.vendorId,
                    } as any
                });
            } else {
                // It's a PartRequest (Vendor only)
                const req = item as PartRequest;
                const conversation = await getConversationByPair(req.customerId, user?.uid || '');

                if (conversation) {
                    router.push({
                        pathname: '/vendor/chat',
                        params: {
                            conversationId: conversation.id,
                            recipientName: req.customerName,
                            recipientId: req.customerId,
                        } as any
                    });
                } else {
                    // Should create convo if not exists? Usually createPartRequest does that.
                    // Fallback to list
                    router.push('/vendor/conversations' as any);
                }
            }
        } catch (e) {
            console.error('Nav error:', e);
        } finally {
            setNavigating(false);
        }
    };

    const renderItem = ({ item }: { item: PartRequest | Conversation }) => {
        const isChat = 'unreadByVendor' in item || 'unreadByCustomer' in item;

        // Type Guard
        if (isChat) {
            const chat = item as Conversation;
            return (
                <TouchableOpacity style={styles.notificationCard} onPress={() => handlePress(item)}>
                    <View style={[styles.iconContainer, { backgroundColor: Colors.accent + '20' }]}>
                        <Bell size={24} color={Colors.accent} />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.title}>{chat.lastMessage || 'رسالة جديدة'}</Text>
                        <Text style={styles.subtitle}>من: {auth.currentUser?.uid === chat.vendorId ? chat.customerName : chat.vendorName}</Text>
                        <Text style={styles.time}>{new Date(chat.lastMessageAt).toLocaleString('ar-EG')}</Text>
                    </View>
                    <View style={styles.badge} />
                </TouchableOpacity>
            );
        } else {
            const req = item as PartRequest;
            return (
                <TouchableOpacity style={styles.notificationCard} onPress={() => handlePress(item)}>
                    <View style={[styles.iconContainer, { backgroundColor: Colors.primary + '20' }]}>
                        <AlertCircle size={24} color={Colors.primary} />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.title}>طلب جديد: {req.partName}</Text>
                        <Text style={styles.subtitle}>{req.brandName} - {req.customerName}</Text>
                        <Text style={styles.time}>{new Date(req.createdAt).toLocaleString('ar-EG')}</Text>
                    </View>
                    {req.status === 'pending' && <View style={styles.badge} />}
                </TouchableOpacity>
            );
        }
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity
                    style={[styles.backButton, { transform: [{ scaleX: -1 }] }]}
                    onPress={() => router.back()}
                >
                    <ArrowLeft size={24} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>الإشعارات</Text>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator color={Colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Bell size={48} color={Colors.textSecondary} />
                            <Text style={styles.emptyText}>لا توجد إشعارات حالياً</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
        padding: 24,
        paddingTop: 60,
    },
    header: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        marginBottom: 24,
        gap: 16,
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
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: Colors.textPrimary,
        flex: 1,
        textAlign: 'right',
    },
    list: {
        gap: 12,
    },
    notificationCard: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        backgroundColor: Colors.card,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border + '40',
        gap: 16,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        flex: 1,
        alignItems: 'flex-end',
    },
    title: {
        fontSize: 16,
        fontWeight: 'bold',
        color: Colors.textPrimary,
        textAlign: 'right',
    },
    subtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        marginTop: 4,
        textAlign: 'right',
    },
    time: {
        fontSize: 12,
        color: Colors.textSecondary + '80',
        marginTop: 4,
        textAlign: 'right',
    },
    badge: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: Colors.primary,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
        gap: 16,
    },
    emptyText: {
        fontSize: 16,
        color: Colors.textSecondary,
    }
});
