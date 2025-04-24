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

// Extra discovery data for more categories
const extraItems = [
  // Healthcare options
  {
    category: 'healthcare',
    id: 'healthcare-sjsu-health-center',
    name: "SJSU Student Health Center",
    description: 'On-campus healthcare facility providing medical services, counseling, and wellness resources for students.',
    address: '1 Washington Square, San Jose, CA 95192',
    mapLink: 'https://maps.google.com/?q=SJSU+Student+Health+Center',
    type: 'healthcare',
    rating: 4.2,
    distance: 'On Campus',
    tags: ['student-health', 'counseling', 'on-campus']
  },
  {
    category: 'healthcare',
    id: 'healthcare-minute-clinic',
    name: 'CVS MinuteClinic',
    description: 'Walk-in clinic providing basic healthcare services and vaccinations with no appointment needed.',
    address: '1555 S Winchester Blvd, San Jose, CA 95128',
    mapLink: 'https://maps.google.com/?q=CVS+MinuteClinic+San+Jose',
    type: 'healthcare',
    rating: 4.0,
    distance: '2.7 mi',
    tags: ['walk-in', 'vaccinations', 'student-discount']
  },
  
  // Recreation spots
  {
    category: 'recreation',
    id: 'recreation-sjsu-rec-center',
    name: 'SJSU Recreation Center',
    description: 'State-of-the-art campus recreation facility with fitness equipment, pool, and recreation spaces.',
    address: '1 Washington Sq, San Jose, CA 95192',
    mapLink: 'https://maps.google.com/?q=SJSU+Recreation+Center',
    type: 'recreation',
    rating: 4.5,
    distance: 'On Campus',
    tags: ['gym', 'sports', 'swimming']
  },
  {
    category: 'recreation',
    id: 'recreation-guadalupe-river-park',
    name: 'Guadalupe River Park',
    description: 'Urban park with trails, open spaces, and gardens perfect for outdoor recreation and study breaks.',
    address: '438 Coleman Ave, San Jose, CA 95110',
    mapLink: 'https://maps.google.com/?q=Guadalupe+River+Park',
    type: 'recreation',
    rating: 4.3,
    distance: '1.1 mi',
    tags: ['outdoor', 'trails', 'picnic']
  },
  {
    category: 'recreation',
    id: 'recreation-castle-rock',
    name: 'Castle Rock State Park',
    description: 'Popular hiking and rock climbing destination with spectacular views of the Silicon Valley.',
    address: '15000 Skyline Blvd, Los Gatos, CA 95033',
    mapLink: 'https://maps.google.com/?q=Castle+Rock+State+Park',
    type: 'recreation',
    rating: 4.8,
    distance: '15.3 mi',
    tags: ['hiking', 'climbing', 'nature']
  },
  
  // Study spots
  {
    category: 'study',
    id: 'study-mlk-library',
    name: 'Martin Luther King Jr. Library',
    description: 'Joint university-city library with extensive resources, study rooms, and quiet spaces.',
    address: '150 E San Fernando St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=MLK+Library+San+Jose',
    type: 'study',
    rating: 4.6,
    distance: 'On Campus',
    tags: ['library', 'quiet', 'resources']
  },
  {
    category: 'study',
    id: 'study-academic-innovation-center',
    name: 'Academic Innovation Center',
    description: 'Modern campus facility with collaborative learning spaces, tech resources, and study areas.',
    address: '1 Washington Sq, San Jose, CA 95192',
    mapLink: 'https://maps.google.com/?q=Academic+Innovation+Center+SJSU',
    type: 'study',
    rating: 4.4,
    distance: 'On Campus',
    tags: ['collaboration', 'tech', 'quiet']
  },
  {
    category: 'study',
    id: 'study-philz-coffee',
    name: 'Philz Coffee',
    description: 'Popular coffee shop with free WiFi, plenty of seating, and student-friendly atmosphere.',
    address: '118 Paseo de San Antonio, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Philz+Coffee+San+Jose',
    type: 'study',
    rating: 4.7,
    distance: '0.3 mi',
    tags: ['coffee', 'wifi', 'social']
  },
  
  // International Student Services
  {
    category: 'international',
    id: 'international-office',
    name: 'SJSU International Student and Scholar Services',
    description: 'Campus office providing visa assistance, cultural adjustment support, and resources for international students.',
    address: '1 Washington Sq, San Jose, CA 95192',
    mapLink: 'https://maps.google.com/?q=SJSU+International+Office',
    type: 'international',
    rating: 4.2,
    distance: 'On Campus',
    tags: ['visa', 'support', 'resources']
  },
  {
    category: 'international',
    id: 'international-house',
    name: 'SJSU International House',
    description: 'Residential community fostering cultural exchange between U.S. and international students.',
    address: '360 S 11th St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=SJSU+International+House',
    type: 'international',
    rating: 4.3,
    distance: '0.5 mi',
    tags: ['housing', 'community', 'cultural-exchange']
  },
  
  // Electronics and Tech
  {
    category: 'technology',
    id: 'tech-best-buy',
    name: 'Best Buy',
    description: 'Electronics retailer offering student discounts on laptops, tablets, and tech accessories.',
    address: '181 Curtner Ave, San Jose, CA 95125',
    mapLink: 'https://maps.google.com/?q=Best+Buy+San+Jose',
    type: 'technology',
    rating: 4.2,
    distance: '2.3 mi',
    tags: ['electronics', 'student-discount', 'laptops']
  },
  {
    category: 'technology',
    id: 'tech-apple-store',
    name: 'Apple Store',
    description: 'Official Apple retailer offering education pricing for students on MacBooks and iPads.',
    address: '2855 Stevens Creek Blvd, Santa Clara, CA 95050',
    mapLink: 'https://maps.google.com/?q=Apple+Store+Valley+Fair',
    type: 'technology',
    rating: 4.5,
    distance: '4.2 mi',
    tags: ['apple', 'student-discount', 'tech-support']
  }
];

async function addExtraDiscoveryData() {
  try {
    console.log('Starting to add extra discovery data...');

    for (const item of extraItems) {
      // Check if the category exists, create it if not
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
    
    console.log('Extra discovery data added successfully!');
  } catch (error) {
    console.error('Error adding extra discovery data:', error);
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
    'sim-cards': 'phone-portrait-outline',
    'healthcare': 'medical-outline',
    'recreation': 'bicycle-outline',
    'study': 'book-outline',
    'international': 'globe-outline',
    'technology': 'laptop-outline'
  };
  
  return icons[category] || 'help-circle-outline';
}

// Run the function
addExtraDiscoveryData(); 
 