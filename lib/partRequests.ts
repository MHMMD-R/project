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
    Timestamp
} from 'firebase/firestore';
import { getVendorsByBrand, getUniversalVendors } from './vendors';
import { createConversation } from './chat';
import { sendPushNotification } from './notifications';

export type PartRequestStatus = 'pending' | 'responded' | 'closed';

export type PartRequest = {
    id: string;
    customerId: string;
    customerName: string;
    partName: string;
    brandId: string;
    brandName: string;
    countries: string[];
    notes: string;
    imageUrl?: string;
    status: PartRequestStatus;
    createdAt: number;
    expiresAt?: number; // Optional 24h expiry
};

/**
 * Create a new part request and automatically route it to matching vendors
 */
export async function createPartRequest(data: {
    customerId: string;
    customerName: string;
    partName: string;
    brandId: string;
    brandName: string;
    countries: string[];
    notes: string;
    imageUrl?: string;
}): Promise<{ requestId: string; matchedVendorsCount: number }> {
    // Create the request
    const requestRef = await addDoc(collection(db, 'partRequests'), {
        ...data,
        imageUrl: data.imageUrl || null, // Fix: Firestore doesn't accept undefined
        status: 'pending',
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    });

    // Find matching vendors
    const matchingVendors = await getVendorsByBrand(data.brandId);
    const universalVendors = await getUniversalVendors();

    // Merge and deduplicate (Universal vendors also get the request)
    const allVendors = [...matchingVendors];
    for (const uni of universalVendors) {
        if (!allVendors.find(v => v.uid === uni.uid)) {
            allVendors.push(uni);
        }
    }

    // Create a conversation with each matching vendor
    // Create a conversation with each matching vendor
    console.log(`[DEBUG] Found ${allVendors.length} matched vendors for part request ${requestRef.id}`);

    for (const vendor of allVendors) {
        // REMOVED: Automatic chat creation
        /*
        await createConversation({
            customerId: data.customerId,
            customerName: data.customerName,
            vendorId: vendor.uid,
            vendorName: vendor.name,
            partRequestId: requestRef.id,
            partRequestSummary: `${data.partName} - ${data.brandName}`,
        });
        */

        // Send Push Notification
        if (vendor.pushToken) {
            console.log(`[DEBUG] Sending available part push to vendor ${vendor.name} (${vendor.uid})`);
            try {
                await sendPushNotification(
                    vendor.pushToken,
                    'طلب جديد',
                    `طلب ${data.partName} لسيارة ${data.brandName}`,
                    { requestId: requestRef.id, type: 'new_request' }, // Added type for navigation
                    vendor.uid // Persist for vendor
                );
                console.log(`[DEBUG] Push sent successfully to ${vendor.name}`);
            } catch (e) {
                console.error(`[ERROR] Failed to send push to ${vendor.name}`, e);
            }
        } else {
            console.log(`[DEBUG] No push token for vendor ${vendor.name} (${vendor.uid})`);
        }
    }

    return {
        requestId: requestRef.id,
        matchedVendorsCount: allVendors.length,
    };
}

/**
 * Subscribe to part requests for a specific vendor (based on their specialized brands)
 */
export function subscribeToVendorRequests(
    vendorBrands: string[],
    callback: (requests: PartRequest[]) => void
) {
    if (vendorBrands.length === 0) {
        callback([]);
        return () => { };
    }

    // Listen to requests matching any of the vendor's brands
    const q = query(
        collection(db, 'partRequests'),
        where('brandId', 'in', vendorBrands.slice(0, 10)) // Firestore limit
        // orderBy('createdAt', 'desc') // Removed to avoid composite index requirement
    );

    return onSnapshot(q, (snap) => {
        const requests: PartRequest[] = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toMillis?.() || Date.now(),
            expiresAt: d.data().expiresAt?.toMillis?.(),
        } as PartRequest));

        // Sort client-side
        requests.sort((a, b) => b.createdAt - a.createdAt);

        callback(requests);
    }, (error) => {
        console.error('[subscribeToVendorRequests] Error:', error);
    });
}

/**
 * Subscribe to a customer's own part requests
 */
export function subscribeToCustomerRequests(
    customerId: string,
    callback: (requests: PartRequest[]) => void
) {
    const q = query(
        collection(db, 'partRequests'),
        where('customerId', '==', customerId)
        // orderBy('createdAt', 'desc') // Removed to avoid composite index requirement
    );

    return onSnapshot(q, (snap) => {
        const requests: PartRequest[] = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toMillis?.() || Date.now(),
            expiresAt: d.data().expiresAt?.toMillis?.(),
        } as PartRequest));

        // Sort client-side
        requests.sort((a, b) => b.createdAt - a.createdAt);

        callback(requests);
    });
}

/**
 * Subscribe to ALL part requests (for Universal Vendors)
 */
export function subscribeToAllRequests(
    callback: (requests: PartRequest[]) => void
) {
    const q = query(
        collection(db, 'partRequests'),
        orderBy('createdAt', 'desc')
    );

    return onSnapshot(q, (snap) => {
        const requests: PartRequest[] = snap.docs.map(d => ({
            id: d.id,
            ...d.data(),
            createdAt: d.data().createdAt?.toMillis?.() || Date.now(),
            expiresAt: d.data().expiresAt?.toMillis?.(),
        } as PartRequest));
        callback(requests);
    });
}

/**
 * Update the status of a part request
 */
export async function updateRequestStatus(
    requestId: string,
    status: PartRequestStatus
): Promise<void> {
    const ref = doc(db, 'partRequests', requestId);
    await updateDoc(ref, { status });
}

/**
 * Get a single part request by ID
 */
export async function getPartRequest(requestId: string): Promise<PartRequest | null> {
    const ref = doc(db, 'partRequests', requestId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
        id: snap.id,
        ...data,
        createdAt: data.createdAt?.toMillis?.() || Date.now(),
        expiresAt: data.expiresAt?.toMillis?.(),
    } as PartRequest;
}

/**
 * Migrate all requests for a customer from old UID to new UID
 */
export async function migrateCustomerRequests(oldUid: string, newUid: string): Promise<void> {
    console.log(`[migrateCustomerRequests] Migrating requests from ${oldUid} to ${newUid}`);
    const q = query(collection(db, 'partRequests'), where('customerId', '==', oldUid));
    const snap = await getDocs(q);

    if (snap.empty) {
        console.log('[migrateCustomerRequests] No requests found.');
        return;
    }

    const promises = snap.docs.map(d => updateDoc(d.ref, { customerId: newUid }));
    await Promise.all(promises);
    console.log(`[migrateCustomerRequests] Migrated ${snap.size} requests.`);
}
