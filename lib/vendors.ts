import { db } from '@/app/firebase';
import { doc, setDoc, getDoc, getDocs, collection, query, where } from 'firebase/firestore';

export type VendorProfile = {
    uid: string;
    name: string;
    email?: string;
    phone?: string;
    specializedBrands: string[]; // Brand IDs like 'toyota', 'ford'
    specializedCountries: string[]; // Country IDs like 'japan', 'usa'
    isUniversal?: boolean; // Receives all requests regardless of filters
    pushToken?: string; // Expo Push Token
    createdAt: number;
    updatedAt: number;
};

/**
 * Save or update a vendor's profile with their specializations
 */
export async function saveVendorProfile(
    uid: string,
    data: Omit<VendorProfile, 'uid' | 'createdAt' | 'updatedAt'>
): Promise<void> {
    const ref = doc(db, 'vendors', uid);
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
 * Get a vendor's profile by their UID
 */
export async function getVendorProfile(uid: string): Promise<VendorProfile | null> {
    const ref = doc(db, 'vendors', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as VendorProfile;
}

/**
 * Find all vendors who specialize in the given brand
 */
export async function getVendorsByBrand(brandId: string): Promise<VendorProfile[]> {
    const q = query(
        collection(db, 'vendors'),
        where('specializedBrands', 'array-contains', brandId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as VendorProfile);
}

/**
 * Find all vendors who specialize in any of the given brands
 */
export async function getVendorsByBrands(brandIds: string[]): Promise<VendorProfile[]> {
    if (brandIds.length === 0) return [];

    // Firestore array-contains-any supports up to 10 values
    const chunks: string[][] = [];
    for (let i = 0; i < brandIds.length; i += 10) {
        chunks.push(brandIds.slice(i, i + 10));
    }

    const results: VendorProfile[] = [];
    for (const chunk of chunks) {
        const q = query(
            collection(db, 'vendors'),
            where('specializedBrands', 'array-contains-any', chunk)
        );
        const snap = await getDocs(q);
        snap.docs.forEach(d => {
            const vendor = d.data() as VendorProfile;
            // Avoid duplicates
            if (!results.find(v => v.uid === vendor.uid)) {
                results.push(vendor);
            }
        });
    }

    return results;
}

/**
 * Find a vendor by their phone number
 */
export async function getVendorByPhone(phone: string): Promise<VendorProfile | null> {
    const q = query(
        collection(db, 'vendors'),
        where('phone', '==', phone)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as VendorProfile;
}

/**
 * Find all universal vendors (Super Vendors)
 */
export async function getUniversalVendors(): Promise<VendorProfile[]> {
    const q = query(
        collection(db, 'vendors'),
        where('isUniversal', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as VendorProfile);
}
