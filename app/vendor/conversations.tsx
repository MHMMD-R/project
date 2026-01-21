import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, MessageCircle, User } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { Conversation, subscribeToVendorConversations } from '@/lib/chat';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth } from '@/app/firebase';

export default function VendorConversationsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribeAuth = auth.onAuthStateChanged((user) => {
            console.log('[Conversations] Auth state changed, user:', user?.uid);
            if (user) {
                const unsub = subscribeToVendorConversations(user.uid, (convos) => {
                    console.log('[Conversations] Received conversations:', convos.length);
                    setConversations(convos);
                    setLoading(false);
                });
                return () => unsub();
            } else {
                console.log('[Conversations] No user, clearing conversations');
                setConversations([]);
                setLoading(false);
            }
        });

        return () => unsubscribeAuth();
    }, []);

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        const now = new Date();
        const isToday = date.toDateString() === now.toDateString();

        if (isToday) {
            return date.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
        }
        return date.toLocaleDateString('ar-IQ', { day: 'numeric', month: 'short' });
    };

    const openChat = (conversation: Conversation) => {
        router.push({
            pathname: '/vendor/chat',
            params: {
                conversationId: conversation.id,
                recipientName: conversation.customerName,
                recipientId: conversation.customerId,
            },
        });
    };

    const renderItem = ({ item }: { item: Conversation }) => (
        <TouchableOpacity style={styles.conversationItem} onPress={() => openChat(item)}>
            <View style={styles.avatar}>
                <User size={24} color={Colors.textPrimary} />
            </View>
            <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                    <Text style={styles.recipientName}>{item.customerName}</Text>
                    <Text style={styles.time}>{formatTime(item.lastMessageAt)}</Text>
                </View>
                {item.partRequestSummary && (
                    <View style={styles.requestBadge}>
                        <Text style={styles.requestTag}>🔧 {item.partRequestSummary}</Text>
                    </View>
                )}
                <Text style={styles.lastMessage} numberOfLines={1}>
                    {item.lastMessage || 'لا توجد رسائل'}
                </Text>
            </View>
            {item.unreadByVendor > 0 && (
                <View style={styles.unreadBadge}>
                    <Text style={styles.unreadText}>{item.unreadByVendor}</Text>
                </View>
            )}
        </TouchableOpacity>
    );

    const renderEmpty = () => (
        <View style={styles.emptyContainer}>
            <MessageCircle size={64} color={Colors.textSecondary} />
            <Text style={styles.emptyTitle}>لا توجد محادثات</Text>
            <Text style={styles.emptySubtitle}>ستظهر هنا المحادثات مع الزبائن عند استلام طلبات قطع الغيار</Text>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
                <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                    <ArrowLeft size={22} color={Colors.textPrimary} />
                </TouchableOpacity>
                <Text style={styles.title}>الرسائل</Text>
                <View style={{ width: 44 }} />
            </View>

            <FlatList
                data={conversations}
                keyExtractor={(item) => item.id}
                renderItem={renderItem}
                contentContainerStyle={conversations.length === 0 ? styles.emptyList : styles.list}
                ListEmptyComponent={!loading ? renderEmpty : null}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    header: {
        paddingBottom: 16,
        paddingHorizontal: 16,
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottomWidth: 1,
        borderBottomColor: Colors.inputBorder,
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
        transform: [{ scaleX: -1 }],
    },
    title: {
        color: Colors.textPrimary,
        fontSize: 20,
        fontWeight: '700',
    },
    list: {
        padding: 16,
    },
    emptyList: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32,
    },
    conversationItem: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        padding: 16,
        backgroundColor: Colors.card,
        borderRadius: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: Colors.inputBorder,
        gap: 12,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: Colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    conversationContent: {
        flex: 1,
        gap: 4,
    },
    conversationHeader: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    recipientName: {
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
        textAlign: 'right',
    },
    time: {
        fontSize: 12,
        color: Colors.textSecondary,
    },
    requestBadge: {
        alignSelf: 'flex-end',
        backgroundColor: Colors.primary + '20',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    requestTag: {
        fontSize: 12,
        color: Colors.accent,
        textAlign: 'right',
        fontWeight: '500',
    },
    lastMessage: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'right',
    },
    unreadBadge: {
        minWidth: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: Colors.secondary,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 6,
    },
    unreadText: {
        color: Colors.textPrimary,
        fontSize: 12,
        fontWeight: '700',
    },
    emptyContainer: {
        alignItems: 'center',
        gap: 12,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        paddingHorizontal: 24,
    },
});
