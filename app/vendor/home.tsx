import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, ScrollView, LayoutAnimation, UIManager, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Bell, MessageCircle, User, ChevronRight, ChevronDown, Clock, AlertCircle, Sparkles, Wrench } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { auth } from '@/app/firebase';
import { registerForPushNotificationsAsync } from '@/lib/notifications';
import { saveVendorProfile } from '@/lib/vendors';
import { useEffect } from 'react';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android') {
    if (UIManager.setLayoutAnimationEnabledExperimental) {
        UIManager.setLayoutAnimationEnabledExperimental(true);
    }
}

export default function VendorHomeScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const params = useLocalSearchParams();
    const user = auth.currentUser;
    const vendorName = (params as any).name || user?.displayName || 'تاجر';
    const [expandedSection, setExpandedSection] = useState<'notifications' | 'chat' | null>(null);

    const [profileError, setProfileError] = useState<string | null>(null);
    const [isProfileMissing, setIsProfileMissing] = useState(false);

    useEffect(() => {
        if (!user) return;

        const checkProfile = async () => {
            try {
                const { getVendorProfile } = require('@/lib/vendors');
                const profile = await getVendorProfile(user.uid);
                console.log('[VendorHome] Profile Check Result:', JSON.stringify(profile, null, 2));

                if (!profile || !profile.specializedBrands || profile.specializedBrands.length === 0) {
                    if (profile?.isUniversal) return;

                    console.error('[VendorHome] Profile incomplete/missing after check.');
                    setProfileError('Profile Data Missing from Server');
                    return;
                }

                // If success, save token
                registerForPushNotificationsAsync().then(token => {
                    if (token) {
                        saveVendorProfile(user.uid, { pushToken: token } as any)
                            .catch(e => console.error('Token Save Error:', e));
                    }
                });
            } catch (err) {
                console.error('[VendorHome] Check Profile Error:', err);
                setProfileError((err as any).message);
            }
        };

        checkProfile();
    }, [user]);

    const WarningBanner = () => {
        if (!isProfileMissing) return null;
        return (
            <TouchableOpacity
                style={{ backgroundColor: Colors.error, padding: 10, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 10 }}
                onPress={() => router.push('/vendor/countries')}
            >
                <AlertCircle size={20} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: 'bold' }}>حسابك غير مكتمل. اضغط هنا لإكمال الإعداد.</Text>
            </TouchableOpacity>
        );
    };

    if (profileError) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: Colors.background }}>
                <AlertCircle size={64} color={Colors.error} />
                <Text style={{ color: Colors.textPrimary, fontSize: 20, marginTop: 20, fontWeight: 'bold' }}>خطأ في الحساب</Text>
                <Text style={{ color: Colors.textSecondary, marginTop: 10, textAlign: 'center' }}>
                    لم يتم العثور على بيانات الحساب في السيرفر.
                    {"\n"}
                    قد يكون السبب ضعف الإنترنت أو قيود الأمان (Rules).
                    {"\n\n"}
                    Technical: {profileError}
                </Text>
                <TouchableOpacity
                    style={{ marginTop: 30, backgroundColor: Colors.primary, padding: 15, borderRadius: 10, width: '100%', alignItems: 'center' }}
                    onPress={() => router.replace('/vendor/countries')}
                >
                    <Text style={{ color: Colors.textPrimary, fontWeight: 'bold' }}>إعادة إدخال البيانات</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={{ marginTop: 10, padding: 15 }}
                    onPress={() => { setProfileError(null); router.replace('/vendor/home'); }}
                >
                    <Text style={{ color: Colors.textSecondary }}>إعادة المحاولة</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const toggleSection = (section: 'notifications' | 'chat') => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setExpandedSection(expandedSection === section ? null : section);
    };

    const handleNotifications = () => {
        router.push('/notifications' as any);
    };

    const handleChat = () => {
        router.push('/vendor/conversations' as any);
    };

    const handleProfile = async () => {
        await auth.signOut();
        router.replace('/welcome');
    };

    return (
        <View style={styles.container}>
            {/* Welcome Header with Gradient */}
            <LinearGradient
                colors={[Colors.primary, '#2a2a2a']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.headerGradient, { paddingTop: insets.top + 20 }]}
            >
                <View style={styles.headerContent}>
                    <View>
                        <Text style={styles.welcomeText}>مرحبًا</Text>
                        <Text style={styles.vendorName}>{vendorName}</Text>
                    </View>
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={handleNotifications} style={styles.iconButton}>
                            <Bell size={24} color="#FFF" />
                            <View style={styles.badge} />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => router.push('/vendor/requests' as any)} style={styles.iconButton}>
                            <Wrench size={24} color="#FFF" />
                        </TouchableOpacity>
                        <TouchableOpacity onPress={handleChat} style={styles.iconButton}>
                            <MessageCircle size={24} color="#FFF" />
                        </TouchableOpacity>
                    </View>
                </View>
            </LinearGradient>

            <WarningBanner />

            <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>

                {/* Subscription Status Card */}
                <View style={styles.subscriptionCard}>
                    <LinearGradient
                        colors={['#2c2c2c', '#000000']}
                        style={styles.subscriptionGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.subHeader}>
                            <View style={styles.planInfo}>
                                <Sparkles size={24} color="#FFD700" />
                                <Text style={styles.planName}>الخطة الحالية</Text>
                            </View>
                            <View style={styles.statusBadge}>
                                <Text style={styles.statusText}>نشط</Text>
                            </View>
                        </View>

                        <View style={styles.expiryContainer}>
                            <Text style={styles.expiryLabel}>ينتهي في</Text>
                            <Text style={styles.expiryValue}>25 ديسمبر</Text>
                        </View>

                        <View style={styles.progressBarBg}>
                            <View style={[styles.progressBarFill, { width: '70%' }]} />
                        </View>

                        <TouchableOpacity style={styles.renewButton} onPress={() => console.log('Renew pressed')}>
                            <Text style={styles.renewButtonText}>تجديد الاشتراك</Text>
                            <ChevronRight size={16} color="#000" style={styles.renewIcon} />
                        </TouchableOpacity>
                    </LinearGradient>
                </View>

                {/* Profile Management Card */}
                <TouchableOpacity style={styles.card} onPress={handleProfile}>
                    <View style={[styles.iconContainer, { backgroundColor: '#4CAF50' }]}>
                        <User size={32} color="#FFF" />
                    </View>
                    <View style={styles.textContainer}>
                        <Text style={styles.cardTitle}>تسجيل الخروج</Text>
                        <Text style={styles.cardDescription}>سجل خروجك من الحساب بأمان</Text>
                    </View>
                    <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
                </TouchableOpacity>

                {/* Collapsible Recent Activity */}
                <Text style={styles.sectionTitle}>النشاط الأخير</Text>

                {/* Notifications Accordion */}
                <View style={styles.accordionContainer}>
                    <TouchableOpacity
                        style={styles.accordionHeader}
                        onPress={() => toggleSection('notifications')}
                    >
                        <View style={[styles.miniIcon, { backgroundColor: '#FF9800' }]}>
                            <Bell size={20} color="#FFF" />
                        </View>
                        <Text style={styles.accordionTitle}>الإشعارات</Text>
                        {expandedSection === 'notifications' ?
                            <ChevronDown size={20} color={Colors.textSecondary} /> :
                            <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
                        }
                    </TouchableOpacity>

                    {expandedSection === 'notifications' && (
                        <View style={styles.accordionBody}>
                            <View style={styles.activityItem}>
                                <AlertCircle size={16} color={Colors.accent} />
                                <Text style={styles.activityText}>لديك 3 طلبات جديدة.</Text>
                                <Text style={styles.timeText}>أمس</Text>
                            </View>
                            <View style={styles.activityItem}>
                                <AlertCircle size={16} color={Colors.primary} />
                                <Text style={styles.activityText}>لديك 3 طلبات جديدة.</Text>
                                <Text style={styles.timeText}>أمس</Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* Chats Accordion */}
                <View style={styles.accordionContainer}>
                    <TouchableOpacity
                        style={styles.accordionHeader}
                        onPress={() => toggleSection('chat')}
                    >
                        <View style={[styles.miniIcon, { backgroundColor: '#2196F3' }]}>
                            <MessageCircle size={20} color="#FFF" />
                        </View>
                        <Text style={styles.accordionTitle}>المحادثات</Text>
                        {expandedSection === 'chat' ?
                            <ChevronDown size={20} color={Colors.textSecondary} /> :
                            <ChevronRight size={20} color={Colors.textSecondary} style={styles.cardArrow} />
                        }
                    </TouchableOpacity>

                    {expandedSection === 'chat' && (
                        <View style={styles.accordionBody}>
                            <View style={styles.activityItem}>
                                <View style={styles.avatarPlaceholder}><Text style={styles.avatarText}>ﾘ｣</Text></View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.chatName}>أحمد علي</Text>
                                    <Text style={styles.activityText} numberOfLines={1}>آخر رسالة: نحتاج سعر القطعة.</Text>
                                </View>
                                <Text style={styles.timeText}>10:30 ص</Text>
                            </View>
                        </View>
                    )}
                </View>

                <TouchableOpacity
                    style={{ marginTop: 20, marginHorizontal: 20, padding: 15, backgroundColor: '#FF4444', borderRadius: 10, alignItems: 'center' }}
                    onPress={async () => {
                        try {
                            const { cleanupDuplicateVendors } = await import('@/lib/cleanup');
                            const count = await cleanupDuplicateVendors();
                            alert(`Deleted ${count} duplicates.`);
                        } catch (e) {
                            console.error(e);
                            alert('Cleanup failed');
                        }
                    }}
                >
                    <Text style={{ color: '#FFF', fontWeight: 'bold' }}>Cleanup Duplicate Vendors (Fix Spam)</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: Colors.background,
    },
    headerGradient: {
        paddingBottom: 30,
        paddingHorizontal: 24,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
    },
    headerContent: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    welcomeText: {
        fontSize: 16,
        color: '#E0E0E0',
        textAlign: 'right',
    },
    vendorName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#FFF',
        textAlign: 'right',
    },
    headerActions: {
        flexDirection: 'row',
        gap: 12,
    },
    iconButton: {
        padding: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 12,
        position: 'relative',
    },
    badge: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF5252',
    },
    content: {
        flex: 1,
    },
    contentContainer: {
        padding: 24,
        gap: 16,
    },
    card: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        padding: 20,
        backgroundColor: Colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border + '40',
        gap: 16,
        elevation: 2,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
    },
    textContainer: {
        flex: 1,
        alignItems: 'flex-end',
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: Colors.textPrimary,
        marginBottom: 4,
        textAlign: 'right',
    },
    cardDescription: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'right',
    },
    cardArrow: {
        transform: [{ scaleX: -1 }],
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: Colors.textPrimary,
        marginTop: 8,
        marginBottom: 4,
        textAlign: 'right',
    },
    accordionContainer: {
        backgroundColor: Colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Colors.border + '40',
        overflow: 'hidden',
    },
    accordionHeader: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    miniIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    accordionTitle: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: Colors.textPrimary,
        textAlign: 'right',
    },
    accordionBody: {
        padding: 16,
        paddingTop: 0,
        borderTopWidth: 1,
        borderTopColor: Colors.border + '20',
    },
    activityItem: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        marginTop: 12,
        gap: 12,
    },
    activityText: {
        flex: 1,
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'right',
    },
    timeText: {
        fontSize: 12,
        color: Colors.textSecondary + '80',
    },
    chatName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: Colors.textPrimary,
        textAlign: 'right',
    },
    avatarPlaceholder: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: '#FFF',
        fontWeight: 'bold',
    },
    subscriptionCard: {
        borderRadius: 20,
        overflow: 'hidden',
        marginVertical: 8,
        elevation: 4, // Reduced elevation
        shadowColor: '#000', // Changed to black for natural shadow
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2, // Reduced opacity
        shadowRadius: 8,
        borderWidth: 1,
        borderColor: 'rgba(255, 215, 0, 0.15)', // More subtle gold border
    },
    subscriptionGradient: {
        padding: 24,
    },
    subHeader: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    planInfo: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        gap: 12,
    },
    planName: {
        fontSize: 20, // Slightly smaller
        fontWeight: '700',
        color: '#E0E0E0', // Softer white/gold
        letterSpacing: 0.5,
    },
    statusBadge: {
        backgroundColor: 'rgba(76, 175, 80, 0.15)', // Green tint for active status
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#4CAF50', // Green border
    },
    statusText: {
        color: '#4CAF50', // Green text
        fontSize: 12,
        fontWeight: '600',
    },
    expiryContainer: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    expiryLabel: {
        color: '#888',
        fontSize: 14,
        fontWeight: '500',
    },
    expiryValue: {
        color: '#E0E0E0',
        fontWeight: '600',
        fontSize: 16,
    },
    progressBarBg: {
        height: 6, // Thinner bar
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 3,
        marginBottom: 24,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        borderRadius: 3,
        backgroundColor: '#FFD700', // Solid gold fill instead of gradient for cleaner look
    },
    renewButton: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: '#FFD700', // Solid gold button
        borderRadius: 12,
        gap: 8,
        shadowColor: '#FFD700',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 4,
    },
    renewButtonText: {
        color: '#000', // Black text on gold
        fontWeight: 'bold',
        fontSize: 16,
    },
    renewIcon: {
        transform: [{ scaleX: -1 }],
    },
});
