const { initializeApp } = require('firebase/app');
const { 
  getFirestore, 
  collection, 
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

async function checkDiscoveryData() {
  try {
    console.log('Checking discovery data in Firestore...');
    
    // Get all discovery categories
    const discoveryRef = collection(db, 'discovery');
    const categorySnapshot = await getDocs(discoveryRef);
    
    if (categorySnapshot.empty) {
      console.log('No discovery categories found in Firestore.');
      return;
    }
    
    console.log(`Found ${categorySnapshot.size} categories in Firestore:`);
    
    // For each category, get all items
    for (const categoryDoc of categorySnapshot.docs) {
      const categoryId = categoryDoc.id;
      const categoryData = categoryDoc.data();
      console.log(`\nCategory: ${categoryId}`);
      console.log(`- Title: ${categoryData.title || categoryId}`);
      console.log(`- Icon: ${categoryData.icon || 'N/A'}`);
      
      // Get all items in this category
      const itemsRef = collection(db, 'discovery', categoryId, 'items');
      const itemsSnapshot = await getDocs(itemsRef);
      
      console.log(`- Items: ${itemsSnapshot.size} found`);
      
      // Display the items
      if (itemsSnapshot.size > 0) {
        console.log('  Items:');
        itemsSnapshot.docs.forEach((itemDoc, index) => {
          const itemData = itemDoc.data();
          console.log(`    ${index + 1}. ${itemData.name} (ID: ${itemDoc.id})`);
          console.log(`       Description: ${(itemData.description || '').substring(0, 50)}${itemData.description && itemData.description.length > 50 ? '...' : ''}`);
          console.log(`       Tags: ${itemData.tags ? itemData.tags.join(', ') : 'N/A'}`);
        });
      }
    }
    
    console.log('\nDiscovery data check completed successfully!');
  } catch (error) {
    console.error('Error checking discovery data:', error);
  }
}

// Run the function
checkDiscoveryData().then(() => console.log('Check completed.')); 
 