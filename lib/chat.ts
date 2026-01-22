import { rtdb } from '@/app/firebase';
import {
  ref,
  push,
  set,
  onValue,
  query,
  orderByChild,
  serverTimestamp,
  get,
  update,
  equalTo,
  DataSnapshot
} from 'firebase/database';
import { sendPushNotification } from './notifications';
import { getCustomerProfile } from './customers';
import { getVendorProfile } from './vendors';

/**
 * Migrate conversations from old UID to new UID when user re-logs in
 * This is needed because anonymous auth creates a new UID each login
 */
export async function migrateConversations(
  oldUid: string,
  newUid: string,
  role: 'customer' | 'vendor'
): Promise<void> {
  console.log(`[migrateConversations] Migrating ${role} from ${oldUid} to ${newUid}`);

  const field = role === 'customer' ? 'customerId' : 'vendorId';
  const nameField = role === 'customer' ? 'customerName' : 'vendorName';

  // Query conversations by old UID
  const conversationsRef = ref(rtdb, 'conversations');
  const q = query(conversationsRef, orderByChild(field), equalTo(oldUid));
  const snapshot = await get(q);

  if (!snapshot.exists()) {
    console.log('[migrateConversations] No conversations found for old UID');
    return;
  }

  const updates: { [key: string]: any } = {};

  snapshot.forEach((child) => {
    const convId = child.key!;
    updates[`conversations/${convId}/${field}`] = newUid;
    console.log(`[migrateConversations] Updating conversation ${convId}`);

    // Also migrate messages!
    const msgsRef = ref(rtdb, `messages/${convId}`);
    // We can't query by senderId easily without index, so we fetch all and filter
    // For a chat app, messages/convId isn't too huge usually
    get(msgsRef).then((msgsSnap) => {
      if (!msgsSnap.exists()) return;
      const msgUpdates: any = {};
      msgsSnap.forEach((msg) => {
        const val = msg.val();
        if (val.senderId === oldUid) {
          msgUpdates[`messages/${convId}/${msg.key}/senderId`] = newUid;
        }
      });
      if (Object.keys(msgUpdates).length > 0) {
        update(ref(rtdb), msgUpdates).then(() => {
          console.log(`[migrateConversations] Migrated messages in ${convId}`);
        });
      }
    });
  });

  if (Object.keys(updates).length > 0) {
    await update(ref(rtdb), updates);
    console.log(`[migrateConversations] Migrated ${Object.keys(updates).length} conversations (metadata only)`);
  }
}

export type ChatMessage = {
  id: string;
  text: string;
  senderId: string;
  senderName?: string;
  createdAt: number;
};

export type Conversation = {
  id: string;
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  partRequestId?: string;
  partRequestSummary?: string;
  lastMessage: string;
  lastMessageAt: number;
  unreadByCustomer: number;
  unreadByVendor: number;
  customerPushToken?: string;
  vendorPushToken?: string;
  createdAt: number;
};

// Converters
function snapshotToConversation(key: string, data: any): Conversation {
  return {
    id: key,
    customerId: data.customerId,
    customerName: data.customerName,
    vendorId: data.vendorId,
    vendorName: data.vendorName,
    partRequestId: data.partRequestId,
    partRequestSummary: data.partRequestSummary,
    lastMessage: data.lastMessage || '',
    lastMessageAt: data.lastMessageAt || Date.now(),
    unreadByCustomer: data.unreadByCustomer || 0,
    unreadByVendor: data.unreadByVendor || 0,
    customerPushToken: data.customerPushToken,
    vendorPushToken: data.vendorPushToken,
    createdAt: data.createdAt || Date.now(),
  };
}

/**
 * Create a new conversation (Check existing first)
 */
export async function createConversation(data: {
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  partRequestId?: string;
  partRequestSummary?: string;
}): Promise<string> {
  console.log('[createConversation] START', data);
  // 1. Query by customerId
  const conversationsRef = ref(rtdb, 'conversations');
  const q = query(conversationsRef, orderByChild('customerId'), equalTo(data.customerId));

  console.log('[createConversation] Querying RTDB...');
  const snapshot = await get(q);
  console.log('[createConversation] Query complete. Exists:', snapshot.exists());
  let foundId: string | null = null;

  if (snapshot.exists()) {
    snapshot.forEach((child) => {
      const val = child.val();
      // Client-side filter for vendorId matching
      if (val.vendorId === data.vendorId) {
        foundId = child.key;
      }
    });
  }

  if (foundId) {
    console.log('[createConversation] Found existing:', foundId);
    // Update existing conversation
    const updates: any = {};
    if (data.partRequestSummary) {
      // Add system message
      const msgsRef = ref(rtdb, `messages/${foundId}`);
      const newMsgRef = push(msgsRef);
      await set(newMsgRef, {
        text: `>>> طلب جديد: ${data.partRequestSummary}`,
        senderId: 'system',
        createdAt: serverTimestamp(),
      });

      updates[`conversations/${foundId}/lastMessage`] = `طلب جديد: ${data.partRequestSummary}`;
      updates[`conversations/${foundId}/lastMessageAt`] = serverTimestamp();

      // Increment unread by vendor
      const currentSnap = await get(ref(rtdb, `conversations/${foundId}`));
      const currentData = currentSnap.val();
      updates[`conversations/${foundId}/unreadByVendor`] = (currentData.unreadByVendor || 0) + 1;
      updates[`conversations/${foundId}/partRequestId`] = data.partRequestId;
    }
    await update(ref(rtdb), updates);
    return foundId;
  }

  console.log('[createConversation] Creating NEW conversation');
  // Create New Conversation
  const newConvRef = push(conversationsRef);
  await set(newConvRef, {
    customerId: data.customerId,
    customerName: data.customerName,
    vendorId: data.vendorId,
    vendorName: data.vendorName,
    partRequestId: data.partRequestId || null,
    partRequestSummary: data.partRequestSummary || null,
    lastMessage: data.partRequestSummary ? `طلب جديد: ${data.partRequestSummary}` : '',
    lastMessageAt: serverTimestamp(),
    unreadByCustomer: 0,
    unreadByVendor: 1,
    createdAt: serverTimestamp(),
  });
  console.log('[createConversation] Created new:', newConvRef.key);

  return newConvRef.key!;
}

/**
 * Subscribe to Vendor Conversations
 */
export function subscribeToVendorConversations(
  vendorId: string,
  callback: (conversations: Conversation[]) => void
) {
  const q = query(ref(rtdb, 'conversations'), orderByChild('vendorId'), equalTo(vendorId));

  return onValue(q, (snapshot) => {
    const items: Conversation[] = [];
    snapshot.forEach((child) => {
      items.push(snapshotToConversation(child.key!, child.val()));
    });
    items.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    callback(items);
  });
}

/**
 * Subscribe to Customer Conversations
 */
export function subscribeToCustomerConversations(
  customerId: string,
  callback: (conversations: Conversation[]) => void
) {
  const q = query(ref(rtdb, 'conversations'), orderByChild('customerId'), equalTo(customerId));

  return onValue(q, (snapshot) => {
    const items: Conversation[] = [];
    snapshot.forEach((child) => {
      items.push(snapshotToConversation(child.key!, child.val()));
    });
    items.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    callback(items);
  });
}

/**
 * Subscribe to Messages
 */
export function subscribeToConversation(
  conversationId: string,
  callback: (messages: ChatMessage[]) => void
) {
  const q = query(ref(rtdb, `messages/${conversationId}`), orderByChild('createdAt'));

  return onValue(q, (snapshot) => {
    const items: ChatMessage[] = [];
    snapshot.forEach((child) => {
      const val = child.val();
      items.push({
        id: child.key!,
        text: val.text,
        senderId: val.senderId,
        senderName: val.senderName,
        createdAt: val.createdAt || Date.now()
      });
    });
    // RTDB returns ascending by default; reverse for UI usually
    items.reverse();
    callback(items);
  });
}

/**
 * Send Message
 */
export async function sendMessage(
  conversationId: string,
  senderId: string,
  senderName: string,
  text: string,
  senderRole: 'customer' | 'vendor'
) {
  const trimmed = text.trim();
  if (!trimmed) return;

  // 1. Push message
  const msgsRef = ref(rtdb, `messages/${conversationId}`);
  await push(msgsRef, {
    text: trimmed,
    senderId,
    senderName,
    createdAt: serverTimestamp(),
  });

  // 2. Update Conversation
  const convRef = ref(rtdb, `conversations/${conversationId}`);
  const snap = await get(convRef);
  if (!snap.exists()) return;
  const convData = snap.val();

  const updates: any = {
    lastMessage: trimmed,
    lastMessageAt: serverTimestamp(),
  };

  if (senderRole === 'customer') {
    updates.unreadByVendor = (convData.unreadByVendor || 0) + 1;
  } else {
    updates.unreadByCustomer = (convData.unreadByCustomer || 0) + 1;
  }

  await update(convRef, updates);

  // 3. Push Notification
  try {
    let recipientToken: string | undefined;
    let recipientId: string | undefined;

    if (senderRole === 'customer') {
      const vendor = await getVendorProfile(convData.vendorId);
      recipientToken = vendor?.pushToken;
      recipientId = convData.vendorId;
    } else {
      const customer = await getCustomerProfile(convData.customerId);
      recipientToken = customer?.pushToken;
      recipientId = convData.customerId;
    }

    if (recipientToken) {
      await sendPushNotification(
        recipientToken,
        senderName,
        trimmed,
        { conversationId },
        recipientId // userId for persistence
      );
    }
  } catch (e) {
    console.error('Failed to send push', e);
  }
}

/**
 * Mark Read
 */
export async function markConversationRead(
  conversationId: string,
  role: 'customer' | 'vendor'
) {
  const field = role === 'customer' ? 'unreadByCustomer' : 'unreadByVendor';
  const updates: any = { [field]: 0 };
  await update(ref(rtdb, `conversations/${conversationId}`), updates);
}

/**
 * Legacy Room System - Subscribe to a room's messages
 */
export function subscribeToRoom(
  roomId: string,
  callback: (messages: ChatMessage[]) => void
) {
  const q = query(ref(rtdb, `rooms/${roomId}/messages`), orderByChild('createdAt'));

  return onValue(q, (snapshot) => {
    const items: ChatMessage[] = [];
    snapshot.forEach((child) => {
      const val = child.val();
      items.push({
        id: child.key!,
        text: val.text,
        senderId: val.senderId,
        senderName: val.senderName,
        createdAt: val.createdAt || Date.now()
      });
    });
    items.reverse();
    callback(items);
  });
}

/**
 * Legacy Room System - Send message to a room
 */
export async function sendToRoom(
  roomId: string,
  senderId: string,
  text: string
) {
  const trimmed = text.trim();
  if (!trimmed) return;

  const msgsRef = ref(rtdb, `rooms/${roomId}/messages`);
  await push(msgsRef, {
    text: trimmed,
    senderId,
    createdAt: serverTimestamp(),
  });
}
