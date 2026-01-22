import { db } from '@/app/firebase';
import { collection, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';

export async function cleanupDuplicateVendors() {
    console.log('[Cleanup] Starting duplicate cleanup...');
    const vendorsRef = collection(db, 'vendors');
    const snapshot = await getDocs(vendorsRef);

    const byPhone: { [phone: string]: any[] } = {};
    const noPhone: any[] = [];

    snapshot.forEach(doc => {
        const data = doc.data();
        // Skip specialized/universal if they are key accounts?
        // No, we want to clean duplicates of THOSE too if they exist.

        if (data.phone) {
            if (!byPhone[data.phone]) byPhone[data.phone] = [];
            byPhone[data.phone].push({ id: doc.id, ...data });
        } else {
            noPhone.push({ id: doc.id, ...data });
        }
    });

    let deletedCount = 0;

    // Process grouped vendors
    for (const phone in byPhone) {
        const group = byPhone[phone];
        if (group.length > 1) {
            console.log(`[Cleanup] Found ${group.length} profiles for phone ${phone}`);

            // Sort by createdAt desc (newest first)
            // If createdAt is missing, assumes 0
            group.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

            // Keep the first one (index 0)
            const toKeep = group[0];
            const toDelete = group.slice(1);

            console.log(`[Cleanup] Keeping ${toKeep.id} (${toKeep.name}). Deleting ${toDelete.length} others.`);

            for (const profile of toDelete) {
                await deleteDoc(doc(db, 'vendors', profile.id));
                deletedCount++;
                console.log(`[Cleanup] Deleted ${profile.id}`);
            }
        }
    }

    // 2. Cleanup by Push Token (Aggressive)
    console.log('[Cleanup] Starting Push Token cleanup...');
    const snapshot2 = await getDocs(vendorsRef);
    const byToken: { [token: string]: any[] } = {};
    
    snapshot2.forEach(doc => {
        const data = doc.data();
        if (data.pushToken) {
            if (!byToken[data.pushToken]) byToken[data.pushToken] = [];
            byToken[data.pushToken].push({ id: doc.id, ...data });
        }
    });

    for (const token in byToken) {
        const group = byToken[token];
        if (group.length > 1) {
             console.log(`[Cleanup] Found ${group.length} profiles for Push Token ${token.substring(0, 20)}...`);
             // Sort by createdAt or updatedAt desc
             group.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
             
             // Keep first
             const toKeep = group[0];
             const toDelete = group.slice(1);
             
             console.log(`[Cleanup] Keeping ${toKeep.id} (${toKeep.name}). Deleting ${toDelete.length} others.`);
             
             for (const profile of toDelete) {
                 await deleteDoc(doc(db, 'vendors', profile.id));
                 deletedCount++;
                 console.log(`[Cleanup] Deleted (token dup) ${profile.id}`);
             }
        }
    }

    console.log(`[Cleanup] Complete. Deleted ${deletedCount} duplicate profiles.`);
    return deletedCount;
}
