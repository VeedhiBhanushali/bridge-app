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

// Sample discovery data
const categories = [
  {
    id: 'grocery',
    title: 'Grocery',
    icon: 'cart-outline',
    items: [
      {
        id: 'grocery-1',
        name: 'Patel Brothers',
        description: 'Popular Indian grocery store with wide selection of spices, lentils, and snacks.',
        address: '1535 S Winchester Blvd, San Jose, CA 95128',
        mapLink: 'https://maps.google.com/?q=Patel+Brothers+San+Jose',
        type: 'grocery',
        rating: 4.6,
        distance: '2.5 mi',
        tags: ['indian', 'budget', 'student-friendly']
      },
      {
        id: 'grocery-2',
        name: '99 Ranch Market',
        description: 'Large Asian supermarket chain known for Chinese, Korean, and Japanese items.',
        address: '1688 Hostetter Rd, San Jose, CA 95131',
        mapLink: 'https://maps.google.com/?q=99+Ranch+Market+San+Jose',
        type: 'grocery',
        rating: 4.5,
        distance: '5.2 mi',
        tags: ['asian', 'budget', 'student-friendly']
      }
    ]
  },
  {
    id: 'restaurant',
    title: 'Restaurant',
    icon: 'restaurant-outline',
    items: [
      {
        id: 'restaurant-1',
        name: 'Chaat Bhavan',
        description: 'Vegetarian Indian street food spot with authentic chaats, dosas, and thalis.',
        address: '5355 Mowry Ave, Fremont, CA 94538',
        mapLink: 'https://maps.google.com/?q=Chaat+Bhavan+San+Jose',
        type: 'restaurant',
        rating: 4.3,
        distance: '4.8 mi',
        tags: ['indian', 'vegetarian', 'casual']
      },
      {
        id: 'restaurant-2',
        name: 'Cafe Stritch',
        description: 'Trendy downtown San Jose café with live music and affordable meals.',
        address: '374 S 1st St, San Jose, CA 95113',
        mapLink: 'https://maps.google.com/?q=Cafe+Stritch+San+Jose',
        type: 'restaurant',
        rating: 4.4,
        distance: '0.3 mi',
        tags: ['american', 'student-friendly', 'budget']
      }
    ]
  },
  {
    id: 'essentials',
    title: 'Essentials',
    icon: 'basket-outline',
    items: [
      {
        id: 'essentials-1',
        name: 'T-Mobile - San Jose State',
        description: 'Mobile phone store offering SIM cards, student plans, and phone accessories.',
        address: '1 Washington Sq, San Jose, CA 95192',
        mapLink: 'https://maps.google.com/?q=T-Mobile+San+Jose+State',
        type: 'essentials',
        rating: 4.2,
        distance: 'On Campus',
        tags: ['sim', 'student-discount', 'campus']
      },
      {
        id: 'essentials-2',
        name: 'Goodwill San Jose',
        description: 'Popular thrift store near campus with budget clothing and furniture options.',
        address: '1080 N 7th St, San Jose, CA 95112',
        mapLink: 'https://maps.google.com/?q=Goodwill+San+Jose',
        type: 'essentials',
        rating: 4.1,
        distance: '1.5 mi',
        tags: ['thrift', 'budget', 'student-friendly']
      }
    ]
  }
];

async function addSampleData() {
  try {
    console.log('Starting to add sample discovery data...');

    for (const category of categories) {
      // Add the category document
      await setDoc(doc(db, 'discovery', category.id), {
        title: category.title,
        icon: category.icon,
        createdAt: Timestamp.now()
      });
      
      console.log(`Added category: ${category.id}`);
      
      // Add items to the category
      for (const item of category.items) {
        await setDoc(doc(db, 'discovery', category.id, 'items', item.id), {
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
        
        console.log(`Added item: ${item.id} to category: ${category.id}`);
      }
    }
    
    console.log('Sample discovery data added successfully!');
  } catch (error) {
    console.error('Error adding sample data:', error);
  }
}

// Run the function
addSampleData(); 
 