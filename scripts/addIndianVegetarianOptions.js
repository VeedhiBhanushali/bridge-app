const { initializeApp } = require('firebase/app');
const { 
  getFirestore, 
  collection, 
  doc, 
  setDoc,
  Timestamp 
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

// Sample data for Indian and vegetarian options near campus
const indianVegetarianItems = [
  // Near campus, highly rated Indian restaurants with vegetarian options
  {
    category: 'restaurant',
    id: 'restaurant-urban-tadka',
    name: "Urban Tadka",
    description: 'Authentic North Indian restaurant with extensive vegetarian menu, located walking distance from campus.',
    address: '275 E San Fernando St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Urban+Tadka+San+Jose',
    type: 'restaurant',
    rating: 4.7,
    distance: '0.3 mi',
    tags: ['indian', 'vegetarian', 'budget', 'student-friendly', 'near-campus']
  },
  {
    category: 'restaurant',
    id: 'restaurant-madras-cafe',
    name: 'Madras Cafe',
    description: 'South Indian vegetarian restaurant known for dosas, idlis and other authentic dishes. Student discount available.',
    address: '165 E San Fernando St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Madras+Cafe+San+Jose',
    type: 'restaurant',
    rating: 4.6,
    distance: '0.2 mi',
    tags: ['indian', 'vegetarian', 'south-indian', 'budget', 'campus']
  },
  {
    category: 'restaurant',
    id: 'restaurant-curry-up-now',
    name: 'Curry Up Now',
    description: 'Modern Indian street food with plenty of vegetarian options. Popular with students for their affordable menu.',
    address: '181 S Market St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=Curry+Up+Now+San+Jose',
    type: 'restaurant',
    rating: 4.5,
    distance: '0.7 mi',
    tags: ['indian', 'vegetarian', 'street-food', 'fusion', 'budget', 'near-campus']
  },
  
  // Near campus Indian grocery stores
  {
    category: 'grocery',
    id: 'grocery-namaste-india-bazaar',
    name: 'Namaste India Bazaar',
    description: 'Small but well-stocked Indian grocery store with spices, lentils, frozen foods, and snacks within walking distance of campus.',
    address: '176 S Jackson St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Namaste+India+Bazaar+San+Jose',
    type: 'grocery',
    rating: 4.5,
    distance: '0.8 mi',
    tags: ['indian', 'spices', 'vegetarian', 'near-campus', 'budget']
  },
  {
    category: 'grocery',
    id: 'grocery-indian-grocery-express',
    name: 'Indian Grocery Express',
    description: 'Campus-adjacent Indian grocery offering pantry staples, fresh produce, and ready-to-eat meals for students.',
    address: '330 S 10th St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Indian+Grocery+Express+San+Jose',
    type: 'grocery',
    rating: 4.6,
    distance: '0.4 mi',
    tags: ['indian', 'vegetarian', 'campus', 'snacks', 'ready-to-eat']
  },
  
  // Pure vegetarian restaurants (not necessarily Indian)
  {
    category: 'restaurant',
    id: 'restaurant-vegetarian-house',
    name: 'The Vegetarian House',
    description: 'Vegan Asian restaurant with diverse menu including mock meats and organic ingredients. Popular with health-conscious students.',
    address: '520 E Santa Clara St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Vegetarian+House+San+Jose',
    type: 'restaurant',
    rating: 4.7,
    distance: '0.6 mi',
    tags: ['vegetarian', 'vegan', 'asian', 'healthy', 'near-campus']
  },
  {
    category: 'restaurant',
    id: 'restaurant-green-lotus',
    name: 'Green Lotus',
    description: 'Vegetarian fusion cafe with affordable lunch specials targeted at students. Offers Indian, Mediterranean and American options.',
    address: '110 S Market St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=Green+Lotus+San+Jose',
    type: 'restaurant',
    rating: 4.5,
    distance: '0.5 mi',
    tags: ['vegetarian', 'fusion', 'budget', 'student-friendly', 'near-campus']
  },
  
  // Campus dining with Indian/vegetarian options
  {
    category: 'restaurant',
    id: 'restaurant-campus-vegetarian-cafe',
    name: 'Campus Vegetarian Cafe',
    description: 'SJSU dining facility with dedicated vegetarian and Indian food stations. Uses meal swipes and dining dollars.',
    address: 'SJSU Student Union, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=SJSU+Student+Union',
    type: 'restaurant',
    rating: 4.5,
    distance: 'On Campus',
    tags: ['vegetarian', 'indian', 'campus', 'budget', 'student-friendly']
  }
];

async function addIndianVegetarianItems() {
  try {
    console.log('Adding Indian and vegetarian options to Firestore...');

    for (const item of indianVegetarianItems) {
      // Check if the category exists, create if not
      const categoryRef = doc(db, 'discovery', item.category);
      
      // Set or update the category
      await setDoc(categoryRef, {
        title: item.category.charAt(0).toUpperCase() + item.category.slice(1),
        icon: getCategoryIcon(item.category),
        createdAt: Timestamp.now()
      }, { merge: true });
      
      // Add the item to the category
      await setDoc(doc(db, 'discovery', item.category, 'items', item.id), {
        name: item.name,
        description: item.description,
        address: item.address,
        mapLink: item.mapLink,
        type: item.type,
        rating: item.rating,
        distance: item.distance,
        tags: item.tags,
        createdAt: Timestamp.now()
      });
      
      console.log(`Added item: ${item.id} to category: ${item.category}`);
    }
    
    console.log('Successfully added Indian and vegetarian options!');
  } catch (error) {
    console.error('Error adding Indian and vegetarian options:', error);
  }
}

function getCategoryIcon(category) {
  const icons = {
    'grocery': 'cart-outline',
    'restaurant': 'restaurant-outline',
    'essentials': 'basket-outline',
    'housing': 'home-outline',
    'bank': 'card-outline',
    'transportation': 'bus-outline',
    'sim-cards': 'phone-portrait-outline'
  };
  
  return icons[category] || 'help-circle-outline';
}

// Run the function
addIndianVegetarianItems(); 
 