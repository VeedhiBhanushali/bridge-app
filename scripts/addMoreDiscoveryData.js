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

// Additional sample discovery data
const moreItems = [
  // More Grocery stores
  {
    category: 'grocery',
    id: 'grocery-trader-joes',
    name: "Trader Joe's",
    description: 'Popular grocery chain with specialty items, organic foods, and affordable prices.',
    address: '635 Coleman Ave, San Jose, CA 95110',
    mapLink: 'https://maps.google.com/?q=Trader+Joes+San+Jose',
    type: 'grocery',
    rating: 4.7,
    distance: '1.2 mi',
    tags: ['organic', 'budget', 'american']
  },
  {
    category: 'grocery',
    id: 'grocery-whole-foods',
    name: 'Whole Foods Market',
    description: 'Premium grocery store specializing in organic and natural products.',
    address: '777 The Alameda, San Jose, CA 95126',
    mapLink: 'https://maps.google.com/?q=Whole+Foods+San+Jose',
    type: 'grocery',
    rating: 4.4,
    distance: '1.5 mi',
    tags: ['organic', 'premium', 'vegan-options']
  },
  
  // More Restaurants
  {
    category: 'restaurant',
    id: 'restaurant-la-victoria',
    name: 'La Victoria Taqueria',
    description: 'Popular Mexican restaurant near campus, famous for their orange sauce.',
    address: '131 W Santa Clara St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=La+Victoria+Taqueria+San+Jose',
    type: 'restaurant',
    rating: 4.5,
    distance: '0.5 mi',
    tags: ['mexican', 'budget', 'student-friendly']
  },
  {
    category: 'restaurant',
    id: 'restaurant-bonchon',
    name: 'Bonchon',
    description: 'Korean fried chicken restaurant popular with students.',
    address: '150 S 1st St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=Bonchon+San+Jose',
    type: 'restaurant',
    rating: 4.3,
    distance: '0.7 mi',
    tags: ['korean', 'student-friendly', 'casual']
  },
  
  // Housing options
  {
    category: 'housing',
    id: 'housing-sjsu-cvb',
    name: 'SJSU Campus Village',
    description: 'On-campus housing complex for SJSU students with various apartment styles.',
    address: '1 Washington Square, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=SJSU+Campus+Village',
    type: 'housing',
    rating: 3.8,
    distance: 'On Campus',
    tags: ['on-campus', 'student-housing', 'furnished']
  },
  {
    category: 'housing',
    id: 'housing-the-grad',
    name: 'The Graduate Apartments',
    description: 'Modern apartment complex specifically designed for students, close to campus.',
    address: '88 E San Carlos St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=The+Graduate+San+Jose',
    type: 'housing',
    rating: 4.0,
    distance: '0.2 mi',
    tags: ['student-housing', 'furnished', 'near-campus']
  },
  
  // Banking options
  {
    category: 'bank',
    id: 'bank-chase',
    name: 'Chase Bank',
    description: 'Full-service bank with student account options and no monthly service fees.',
    address: '10 Almaden Blvd, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=Chase+Bank+San+Jose',
    type: 'bank',
    rating: 4.2,
    distance: '0.8 mi',
    tags: ['student-accounts', 'international-wire', 'atm']
  },
  {
    category: 'bank',
    id: 'bank-bofa',
    name: 'Bank of America',
    description: 'Major bank offering international student accounts without SSN requirements.',
    address: '99 S 4th St, San Jose, CA 95112',
    mapLink: 'https://maps.google.com/?q=Bank+of+America+San+Jose',
    type: 'bank',
    rating: 4.0,
    distance: '0.4 mi',
    tags: ['student-accounts', 'international-banking', 'no-ssn-required']
  },
  
  // Transportation options
  {
    category: 'transportation',
    id: 'transportation-clipper',
    name: 'Clipper Card Service Center',
    description: 'Transit card for Bay Area public transportation with student discounts.',
    address: '2 N 1st St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=Clipper+Card+San+Jose',
    type: 'transportation',
    rating: 4.3,
    distance: '0.6 mi',
    tags: ['public-transit', 'student-discount', 'bay-area']
  },
  {
    category: 'transportation',
    id: 'transportation-zipcar',
    name: 'Zipcar - SJSU',
    description: 'Car sharing service with vehicles parked on campus. Special student rates available.',
    address: '1 Washington Sq, San Jose, CA 95192',
    mapLink: 'https://maps.google.com/?q=Zipcar+SJSU',
    type: 'transportation',
    rating: 4.1,
    distance: 'On Campus',
    tags: ['car-sharing', 'student-discount', 'hourly-rental']
  },
  
  // SIM Card options
  {
    category: 'sim-cards',
    id: 'sim-t-mobile-downtown',
    name: 'T-Mobile',
    description: 'Major carrier offering international student plans with no contract options.',
    address: '70 S 1st St, San Jose, CA 95113',
    mapLink: 'https://maps.google.com/?q=T-Mobile+Downtown+San+Jose',
    type: 'sim-cards',
    rating: 4.4,
    distance: '0.5 mi',
    tags: ['international-plan', 'no-contract', 'student-discount']
  },
  {
    category: 'sim-cards',
    id: 'sim-h2o-wireless',
    name: 'H2O Wireless',
    description: 'Affordable prepaid carrier with international calling features for students.',
    address: '1040 S King Rd, San Jose, CA 95122',
    mapLink: 'https://maps.google.com/?q=H2O+Wireless+San+Jose',
    type: 'sim-cards',
    rating: 4.0,
    distance: '3.2 mi',
    tags: ['prepaid', 'international-calling', 'budget']
  }
];

async function addMoreDiscoveryData() {
  try {
    console.log('Starting to add more discovery data...');

    for (const item of moreItems) {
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
    
    console.log('Additional discovery data added successfully!');
  } catch (error) {
    console.error('Error adding additional discovery data:', error);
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
addMoreDiscoveryData(); 
 