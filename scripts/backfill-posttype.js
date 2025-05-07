// Script to backfill postType for all posts in Firestore
const admin = require('firebase-admin');
const serviceAccount = require('../firebase-key.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const postsRef = db.collection('posts');

// Define category-based fallback
const NON_PROFESSIONAL_CATEGORIES = ['Introduce Yourself'];
const PROFESSIONAL_CATEGORIES = ['General', 'SJSU'];

async function backfillPostType() {
  const snapshot = await postsRef.get();
  let updated = 0;

  for (const doc of snapshot.docs) {
    const post = doc.data();
    let postType = post.postType;

    // If already set, skip
    if (postType) continue;

    // Heuristic: If category is in NON_PROFESSIONAL_CATEGORIES, set as non-professional
    if (NON_PROFESSIONAL_CATEGORIES.includes(post.category)) {
      postType = 'non-professional';
    } else if (PROFESSIONAL_CATEGORIES.includes(post.category)) {
      // Otherwise, default to professional
      postType = 'professional';
    } else {
      // If category is missing or unknown, default to professional
      postType = 'professional';
    }

    await doc.ref.update({ postType });
    updated++;
    console.log(`Updated post ${doc.id} with postType: ${postType}`);
  }

  console.log(`Backfill complete. Updated ${updated} posts.`);
}

backfillPostType().catch(console.error); 