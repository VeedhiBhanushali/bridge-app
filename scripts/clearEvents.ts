import * as fs from 'fs';
import * as path from 'path';
import { initializeApp, cert, ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin
try {
  const serviceAccount = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'firebase-key.json'), 'utf8')
  ) as ServiceAccount;
  
  initializeApp({
    credential: cert(serviceAccount)
  });
  
  console.log('Firebase Admin initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
  process.exit(1);
}

const db = getFirestore();

async function clearEvents() {
  try {
    console.log("Fetching all events...");
    const eventsRef = db.collection('events');
    const snapshot = await eventsRef.get();
    
    if (snapshot.empty) {
      console.log('No events found to delete.');
      return;
    }
    
    console.log(`Found ${snapshot.size} events. Deleting...`);
    
    // Delete in batches of 500 (Firestore limit)
    const batchSize = 500;
    let batch = db.batch();
    let count = 0;
    let totalDeleted = 0;
    
    snapshot.forEach(doc => {
      batch.delete(doc.ref);
      count++;
      
      if (count >= batchSize) {
        console.log(`Committing batch of ${count} deletions...`);
        totalDeleted += count;
        count = 0;
        batch.commit().then(() => {
          batch = db.batch();
        });
      }
    });
    
    if (count > 0) {
      console.log(`Committing final batch of ${count} deletions...`);
      totalDeleted += count;
      await batch.commit();
    }
    
    console.log(`Successfully deleted ${totalDeleted} events.`);
  } catch (error) {
    console.error('Error deleting events:', error);
  }
}

clearEvents()
  .then(() => console.log('Operation complete'))
  .catch(err => console.error('Error in operation:', err)); 
 