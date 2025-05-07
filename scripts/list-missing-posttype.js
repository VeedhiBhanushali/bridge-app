// Script to list all posts missing postType in Firestore
const admin = require('firebase-admin');
const serviceAccount = require('../firebase-key.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const postsRef = db.collection('posts');

async function listMissingPostType() {
  const snapshot = await postsRef.get();
  let missing = 0;

  for (const doc of snapshot.docs) {
    const post = doc.data();
    if (!post.postType) {
      missing++;
      console.log(`ID: ${doc.id}`);
      console.log(`  Title: ${post.title}`);
      console.log(`  Category: ${post.category}`);
      console.log(`  Content: ${(post.content || '').slice(0, 80)}...`);
      console.log('---');
    }
  }

  console.log(`Total posts missing postType: ${missing}`);
}

listMissingPostType().catch(console.error); 