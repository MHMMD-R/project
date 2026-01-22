import { db } from '@/app/firebase';
import { doc, setDoc, getDoc, query, where, collection, getDocs, deleteDoc } from 'firebase/firestore';

export type CustomerProfile = {
    uid: string;
    name: string;
    email?: string;
    phone?: string;
    pushToken?: string; // Expo Push Token
    createdAt: number;
    updatedAt: number;
};

/**
 * Save or update a customer's profile
 */
export async function saveCustomerProfile(
    uid: string,
    data: Omit<CustomerProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
    const ref = doc(db, 'customers', uid);
    const existing = await getDoc(ref);

    const now = Date.now();
    const profile: any = {
        uid,
        ...data,
        createdAt: existing.exists() ? existing.data().createdAt : now,
        updatedAt: now,
    };

    // Remove undefined fields which Firestore rejects
    Object.keys(profile).forEach(key => profile[key] === undefined && delete profile[key]);

    await setDoc(ref, profile, { merge: true });
}

/**
 * Get a customer's profile by their UID
 */
export async function getCustomerProfile(uid: string): Promise<CustomerProfile | null> {
    const ref = doc(db, 'customers', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as CustomerProfile;
}

/**
 * Find a customer by their phone number
 */
export async function getCustomerByPhone(phone: string): Promise<CustomerProfile | null> {
    const q = query(
        collection(db, 'customers'),
        where('phone', '==', phone)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as CustomerProfile;
}

/**
 * Delete a customer profile (used to clean up old UIDs after migration)
 */
export async function deleteCustomerProfile(uid: string): Promise<void> {
    console.log(`[deleteCustomerProfile] Deleting profile for ${uid}`);
    const ref = doc(db, 'customers', uid);
    await deleteDoc(ref);
}
