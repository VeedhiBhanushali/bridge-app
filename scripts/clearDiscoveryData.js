const { initializeApp } = require('firebase/app');
const { 
  getFirestore, 
  collection, 
  doc, 
  deleteDoc, 
  getDocs
} = require('firebase/firestore');

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC02jvmEnBuJzpsKPUAJdkWHV5tnDDwhgY",
  authDomain: "bridge-app-d3a59.firebaseapp.com",
  projectId: "bridge-app-d3a59",
  storageBucket: "bridge-app-d3a59.firebasestorage.app",
  messagingSenderId: "37327431767",
  appId: "1:37327431767:web:5c2574e9ce0e92a2741b12",
  measurementId: "G-JL81CG0HXP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function clearDiscoveryData() {
  try {
    console.log('Starting to clear discovery data...');
    
    // Get all discovery categories
    const discoveryRef = collection(db, 'discovery');
    const categorySnapshot = await getDocs(discoveryRef);
    
    if (categorySnapshot.empty) {
      console.log('No discovery categories found to clear.');
      return;
    }
    
    console.log(`Found ${categorySnapshot.size} categories to clear.`);
    
    // For each category, delete all items and then the category itself
    for (const categoryDoc of categorySnapshot.docs) {
      const categoryId = categoryDoc.id;
      console.log(`Clearing category: ${categoryId}`);
      
      // Get all items in this category
      const itemsRef = collection(db, 'discovery', categoryId, 'items');
      const itemsSnapshot = await getDocs(itemsRef);
      
      console.log(`Found ${itemsSnapshot.size} items to delete in category ${categoryId}`);
      
      // Delete all items
      for (const itemDoc of itemsSnapshot.docs) {
        const itemId = itemDoc.id;
        await deleteDoc(doc(db, 'discovery', categoryId, 'items', itemId));
        console.log(`Deleted item: ${itemId}`);
      }
      
      // Delete the category document
      await deleteDoc(doc(db, 'discovery', categoryId));
      console.log(`Deleted category: ${categoryId}`);
    }
    
    console.log('Successfully cleared all discovery data!');
  } catch (error) {
    console.error('Error clearing discovery data:', error);
  }
}

// Run the function
clearDiscoveryData().then(() => console.log('Cleanup completed.')); 
 