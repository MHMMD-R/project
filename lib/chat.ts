import { db } from '@/app/firebase';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  increment,
  setDoc,
} from 'firebase/firestore';
import { sendPushNotification } from './notifications';
import { getCustomerProfile } from './customers';
import { getVendorProfile } from './vendors';

export type ChatMessage = {
  id: string;
  text: string;
  senderId: string;
  senderName?: string;
  createdAt: number; // ms epoch for UI sorting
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

/**
 * Get collection reference for messages in a room
 */
export function roomCollection(roomId: string) {
  return collection(db, 'rooms', roomId, 'messages');
}

/**
 * Get collection reference for messages in a conversation
 */
export function conversationMessagesCollection(conversationId: string) {
  return collection(db, 'conversations', conversationId, 'messages');
}

/**
 * Subscribe to messages in a room (legacy support)
 */
export function subscribeToRoom(roomId: string, cb: (messages: ChatMessage[]) => void) {
  const q = query(roomCollection(roomId), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    const items: ChatMessage[] = snap.docs.map((d) => {
      const data: any = d.data();
      const ts = data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now();
      return {
        id: d.id,
        text: data.text ?? '',
        senderId: data.senderId ?? 'other',
        senderName: data.senderName,
        createdAt: ts,
      };
    });
    cb(items);
  });
}

/**
 * Send a message to a room (legacy support)
 */
export async function sendToRoom(roomId: string, senderId: string, text: string) {
  const trimmed = text.trim();
  if (!trimmed) return;
  await addDoc(roomCollection(roomId), {
    text: trimmed,
    senderId,
    createdAt: serverTimestamp(),
  });
}

// ========================
// NEW CONVERSATION SYSTEM
// ========================

/**
 * Create a new conversation between customer and vendor
 */
export async function createConversation(data: {
  customerId: string;
  customerName: string;
  vendorId: string;
  vendorName: string;
  partRequestId?: string;
  partRequestSummary?: string;
}): Promise<string> {
  // Check if conversation already exists between these users (SINGLE CHAT THREAD ENFORCEMENT)
  const q = query(
    collection(db, 'conversations'),
    where('customerId', '==', data.customerId),
    where('vendorId', '==', data.vendorId)
  );
  const snap = await getDocs(q);

  if (!snap.empty) {
    const existingDoc = snap.docs[0];

    // Add system message about new request
    if (data.partRequestSummary) {
      await addDoc(collection(db, 'conversations', existingDoc.id, 'messages'), {
        text: `>>> طلب جديد: ${data.partRequestSummary}`,
        senderId: 'system',
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'conversations', existingDoc.id), {
        lastMessage: `طلب جديد: ${data.partRequestSummary}`,
        lastMessageAt: serverTimestamp(),
        unreadByVendor: increment(1),
        partRequestId: data.partRequestId // Update context to latest request
      });
    }

    return existingDoc.id;
  }

  const conversationRef = await addDoc(collection(db, 'conversations'), {
    customerId: data.customerId,
    customerName: data.customerName,
    vendorId: data.vendorId,
    vendorName: data.vendorName,
    partRequestId: data.partRequestId || null,
    partRequestSummary: data.partRequestSummary || null,
    lastMessage: data.partRequestSummary ? `طلب جديد: ${data.partRequestSummary}` : '',
    lastMessageAt: serverTimestamp(),
    unreadByCustomer: 0,
    unreadByVendor: 1, // New request is unread by vendor
    createdAt: serverTimestamp(),
  });

  return conversationRef.id;
}

/**
 * Get conversation by customer and vendor (Single Chat Thread)
 */
export async function getConversationByPair(customerId: string, vendorId: string): Promise<Conversation | null> {
  const q = query(
    collection(db, 'conversations'),
    where('customerId', '==', customerId),
    where('vendorId', '==', vendorId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return docToConversation(snap.docs[0]);
}

/**
 * Get conversation by part request and vendor
 */
async function getConversationByRequest(partRequestId: string, vendorId: string): Promise<Conversation | null> {
  const q = query(
    collection(db, 'conversations'),
    where('partRequestId', '==', partRequestId),
    where('vendorId', '==', vendorId)
  );
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const doc = snap.docs[0];
  return docToConversation(doc);
}

/**
 * Convert Firestore doc to Conversation object
 */
function docToConversation(d: any): Conversation {
  const data = d.data();
  return {
    id: d.id,
    customerId: data.customerId,
    customerName: data.customerName,
    vendorId: data.vendorId,
    vendorName: data.vendorName,
    partRequestId: data.partRequestId,
    partRequestSummary: data.partRequestSummary,
    lastMessage: data.lastMessage || '',
    lastMessageAt: data.lastMessageAt?.toMillis?.() || Date.now(),
    unreadByCustomer: data.unreadByCustomer || 0,
    unreadByVendor: data.unreadByVendor || 0,
    customerPushToken: data.customerPushToken,
    vendorPushToken: data.vendorPushToken,
    createdAt: data.createdAt?.toMillis?.() || Date.now(),
  };
}

/**
 * Subscribe to all conversations for a customer
 */
export function subscribeToCustomerConversations(
  customerId: string,
  callback: (conversations: Conversation[]) => void
) {
  const q = query(
    collection(db, 'conversations'),
    where('customerId', '==', customerId)
    // orderBy('lastMessageAt', 'desc') // Removed to avoid index requirement
  );

  return onSnapshot(q, (snap) => {
    const conversations = snap.docs.map(docToConversation);
    // Sort client-side
    conversations.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    callback(conversations);
  });
}

/**
 * Subscribe to all conversations for a vendor
 */
export function subscribeToVendorConversations(
  vendorId: string,
  callback: (conversations: Conversation[]) => void
) {
  const q = query(
    collection(db, 'conversations'),
    where('vendorId', '==', vendorId)
    // orderBy('lastMessageAt', 'desc') // Removed to avoid index requirement
  );

  return onSnapshot(q, (snap) => {
    const conversations = snap.docs.map(docToConversation);
    // Sort client-side
    conversations.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    callback(conversations);
  });
}

/**
 * Subscribe to messages in a conversation
 */
export function subscribeToConversation(
  conversationId: string,
  callback: (messages: ChatMessage[]) => void
) {
  const q = query(
    conversationMessagesCollection(conversationId),
    orderBy('createdAt', 'desc')
  );

  return onSnapshot(q, (snap) => {
    const messages: ChatMessage[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        text: data.text ?? '',
        senderId: data.senderId ?? 'other',
        senderName: data.senderName,
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
      };
    });
    callback(messages);
  });
}

/**
 * Mark conversation as read AND update push token
 */
export async function markConversationRead(
  conversationId: string,
  role: 'customer' | 'vendor'
): Promise<void> {
  const conversationRef = doc(db, 'conversations', conversationId);
  const field = role === 'customer' ? 'unreadByCustomer' : 'unreadByVendor';

  // Also update the push token while we are here to ensure deliverability
  const updateData: any = { [field]: 0 };

  try {
    if (role === 'customer') {
      const { getCustomerProfile } = require('./customers');
      const { auth } = require('@/app/firebase');
      if (auth.currentUser) {
        const profile = await getCustomerProfile(auth.currentUser.uid);
        if (profile?.pushToken) updateData.customerPushToken = profile.pushToken;
      }
    } else {
      const { getVendorProfile } = require('./vendors');
      const { auth } = require('@/app/firebase');
      if (auth.currentUser) {
        const profile = await getVendorProfile(auth.currentUser.uid);
        if (profile?.pushToken) updateData.vendorPushToken = profile.pushToken;
      }
    }
  } catch (e) {
    console.warn('Failed to refresh token on read', e);
  }

  await updateDoc(conversationRef, updateData);
}

/**
 * Send a message to a conversation
 */
export async function sendMessage(
  conversationId: string,
  senderId: string,
  senderName: string,
  text: string,
  senderRole: 'customer' | 'vendor'
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed) return;

  // Add message
  await addDoc(conversationMessagesCollection(conversationId), {
    text: trimmed,
    senderId,
    senderName,
    createdAt: serverTimestamp(),
  });

  // Update conversation metadata
  const conversationRef = doc(db, 'conversations', conversationId);
  const updateData: any = {
    lastMessage: trimmed,
    lastMessageAt: serverTimestamp(),
  };

  // Increment unread count for the other party
  if (senderRole === 'customer') {
    updateData.unreadByVendor = increment(1);
  } else {
    updateData.unreadByCustomer = increment(1);
  }

  await updateDoc(conversationRef, updateData);

  // Send Push Notification to Recipient
  try {
    const conversationSnap = await getDoc(conversationRef);
    if (conversationSnap.exists()) {
      const convData = conversationSnap.data();
      let recipientToken: string | undefined;

      console.log(`[DEBUG] Sending msg. Role: ${senderRole}. ConvID: ${conversationId}`);

      if (senderRole === 'customer') {
        // Send to Vendor: try cache first
        recipientToken = convData.vendorPushToken;

        if (!recipientToken) {
          console.log(`[DEBUG] Cache miss. Fetching Vendor Profile for ${convData.vendorId}...`);
          const vendor = await getVendorProfile(convData.vendorId);
          recipientToken = vendor?.pushToken;
        }
      } else {
        // Send to Customer: try cache first
        recipientToken = convData.customerPushToken;

        if (!recipientToken) {
          console.log(`[DEBUG] Cache miss. Fetching Customer Profile for ${convData.customerId}...`);
          const customer = await getCustomerProfile(convData.customerId);
          recipientToken = customer?.pushToken;
        }
      }

      console.log(`[DEBUG] Recipient Token: ${recipientToken}`);

      if (recipientToken) {
        await sendPushNotification(
          recipientToken,
          senderName,
          trimmed,
          { conversationId }
        );
      } else {
        console.warn('No push token found for recipient');
      }
    }
  } catch (e) {
    console.error('Failed to send chat push notification', e);
  }
}

/**
 * Get a single conversation by ID
 */
export async function getConversation(conversationId: string): Promise<Conversation | null> {
  const ref = doc(db, 'conversations', conversationId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return docToConversation(snap);
}
