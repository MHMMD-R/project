import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Send, Store } from 'lucide-react-native';
import { Colors } from '@/constants/Colors';
import { ChatMessage, subscribeToConversation, sendMessage, markConversationRead, subscribeToRoom, sendToRoom } from '@/lib/chat';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { auth } from '@/app/firebase';

export default function CustomerChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams();

  const user = auth.currentUser;
  const customerId = user?.uid || 'guest';
  const customerName = user?.displayName || 'زبون';

  // Support both new conversation system and legacy room system
  const conversationId = params.conversationId as string;
  const roomId = params.roomId as string;
  const recipientName = (params.recipientName as string) || 'محادثة';

  const [text, setText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    let unsub: () => void;

    if (conversationId) {
      // New conversation system
      unsub = subscribeToConversation(conversationId, setMessages);
      // Mark as read when opening
      markConversationRead(conversationId, 'customer').catch(console.warn);
    } else if (roomId) {
      // Legacy room system
      unsub = subscribeToRoom(roomId, setMessages);
    } else {
      // Default public room
      unsub = subscribeToRoom('public', setMessages);
    }

    return () => unsub?.();
  }, [conversationId, roomId]);

  const data = useMemo(() => [...messages].sort((a, b) => b.createdAt - a.createdAt), [messages]);

  const send = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    setText('');

    try {
      if (conversationId) {
        await sendMessage(conversationId, customerId, customerName, trimmed, 'customer');
      } else {
        await sendToRoom(roomId || 'public', customerId, trimmed);
      }
    } catch (err) {
      console.warn('Failed to send message:', err);
    }
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    const isMe = item.senderId === customerId || item.senderId === 'customer';
    return (
      <View style={[styles.msgRow, isMe ? styles.msgRowMe : styles.msgRowOther]}>
        {!isMe && (
          <View style={styles.senderAvatar}>
            <Store size={16} color={Colors.textPrimary} />
          </View>
        )}
        <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}>
          {!isMe && item.senderName && (
            <Text style={styles.senderName}>{item.senderName}</Text>
          )}
          <Text style={[styles.msgText, isMe ? styles.msgTextMe : styles.msgTextOther]}>{item.text}</Text>
          <Text style={styles.msgTime}>
            {new Date(item.createdAt).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={22} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.title}>{recipientName}</Text>
          <Text style={styles.subtitle}>تاجر</Text>
        </View>
        <View style={styles.headerAvatar}>
          <Store size={20} color={Colors.textPrimary} />
        </View>
      </View>

      <FlatList
        data={data}
        keyExtractor={(m) => m.id}
        renderItem={renderItem}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        inverted
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="اكتب رسالة..."
          placeholderTextColor="#8A8A8A"
          value={text}
          onChangeText={setText}
          multiline
          textAlign="right"
        />
        <TouchableOpacity
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
          onPress={send}
          disabled={!text.trim()}
        >
          <Send size={18} color={Colors.textOnLight} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingBottom: 12,
    paddingHorizontal: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: Colors.inputBorder,
    backgroundColor: Colors.card,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    transform: [{ scaleX: -1 }],
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 8 },
  msgRow: {
    marginVertical: 6,
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    gap: 8,
  },
  msgRowMe: { justifyContent: 'flex-end' },
  msgRowOther: { justifyContent: 'flex-start' },
  senderAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '75%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  bubbleMe: {
    backgroundColor: Colors.primary,
    borderBottomLeftRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.card,
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
  },
  senderName: {
    fontSize: 12,
    color: Colors.accent,
    fontWeight: '600',
    marginBottom: 2,
    textAlign: 'right',
  },
  msgText: {
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'right',
  },
  msgTextMe: { color: Colors.textPrimary },
  msgTextOther: { color: Colors.textPrimary },
  msgTime: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'left',
    marginTop: 4,
  },
  inputBar: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.inputBorder,
    backgroundColor: Colors.background,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: Colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: Colors.inputBorder,
    color: Colors.textPrimary,
    textAlignVertical: 'center',
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.5 },
});
