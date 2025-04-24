import * as fs from 'fs';
import * as path from 'path';
import * as xlsx from 'xlsx';

// Define the structure for discovery data
interface DiscoveryItem {
  id: string;
  name: string;
  description: string;
  type: string;
  address: string;
  mapLink: string;
  imageUrl: string;
  imagePath: string;
  rating: number;
  distance: string;
  tags: string;
}

// Create sample data template with real examples
const createSampleTemplate = () => {
  const sampleData: DiscoveryItem[] = [
    // Grocery stores
    {
      id: 'grocery-trader-joes',
      name: 'Trader Joe\'s',
      description: 'Popular grocery chain with unique and affordable items. Great for students on a budget.',
      type: 'grocery',
      address: '635 Coleman Ave, San Jose, CA 95110',
      mapLink: 'https://maps.app.goo.gl/HNj6p9tMAVQdGj247',
      imageUrl: 'https://cdn.vox-cdn.com/thumbor/v75pwzDr3wMwxN-rKwdSkBQeNxE=/0x0:2048x1365/1200x800/filters:focal(861x520:1187x846)/cdn.vox-cdn.com/uploads/chorus_image/image/70900114/TraderJoes.0.jpg',
      imagePath: '',
      rating: 4.5,
      distance: '1.2 mi',
      tags: 'affordable, organic, international, student-friendly'
    },
    {
      id: 'grocery-safeway',
      name: 'Safeway',
      description: 'Large supermarket with a wide selection of groceries, pharmacy, and household items.',
      type: 'grocery',
      address: '1300 W San Carlos St, San Jose, CA 95126',
      mapLink: 'https://maps.app.goo.gl/jSgPDm2pAY7zAJC78',
      imageUrl: 'https://cdn.businessyab.com/assets/uploads/36e7eb17e6f7e88e4d1c6086ac1d73f4.jpg',
      imagePath: '',
      rating: 3.8,
      distance: '1.5 mi',
      tags: 'supermarket, pharmacy, deli, bakery'
    },
    {
      id: 'grocery-target',
      name: 'Target',
      description: 'Retail chain offering groceries, clothing, electronics, and household essentials.',
      type: 'grocery',
      address: '95 Holger Way, San Jose, CA 95134',
      mapLink: 'https://maps.app.goo.gl/JDJqvCMmDMSLsS8HA',
      imageUrl: 'https://corporate.target.com/_media/TargetCorp/Press/B-roll%20and%20Press%20Materials/Store%20Exterior%20Images/Target_exterior_brooklyn_park_minnesota-1.png',
      imagePath: '',
      rating: 4.2,
      distance: '3.7 mi',
      tags: 'groceries, retail, household, clothing'
    },
    
    // Restaurants
    {
      id: 'restaurant-la-victoria-taqueria',
      name: 'La Victoria Taqueria',
      description: 'Popular Mexican restaurant known for their orange sauce. Great for quick, affordable meals.',
      type: 'restaurant',
      address: '131 W Santa Clara St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/zmRBkuVnzdqpmTqy5',
      imageUrl: 'https://s3-media0.fl.yelpcdn.com/bphoto/NwXC5nxn2ZuQEK8QAiCeBQ/o.jpg',
      imagePath: '',
      rating: 4.3,
      distance: '0.8 mi',
      tags: 'mexican, affordable, quick, student-favorite'
    },
    {
      id: 'restaurant-academic-coffee',
      name: 'Academic Coffee',
      description: 'Cozy coffee shop with great coffee, pastries and study space.',
      type: 'restaurant',
      address: '499 S 2nd St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/zZiCx9JHWmUdSPDC8',
      imageUrl: 'https://s3-media0.fl.yelpcdn.com/bphoto/wKNgXl7JQCnzjPR7yDjGsQ/o.jpg',
      imagePath: '',
      rating: 4.7,
      distance: '0.6 mi',
      tags: 'coffee, study, wifi, pastries'
    },
    {
      id: 'restaurant-original-gravity',
      name: 'Original Gravity Public House',
      description: 'Gastropub with a large selection of craft beers and gourmet sausages.',
      type: 'restaurant',
      address: '66 S 1st St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/dY7MZXDc3oaTixYD9',
      imageUrl: 'https://s3-media0.fl.yelpcdn.com/bphoto/t6zI6yrZiYHxDNY_l_JD4Q/o.jpg',
      imagePath: '',
      rating: 4.5,
      distance: '0.9 mi',
      tags: 'beer, pub, dinner, social'
    },
    
    // Essentials
    {
      id: 'essentials-sjsu-student-union',
      name: 'SJSU Student Union',
      description: 'Campus hub with essential services, study spaces, food options, and student resources.',
      type: 'essentials',
      address: '211 S 9th St, San Jose, CA 95112',
      mapLink: 'https://maps.app.goo.gl/yVKxhZdYzxwRPFXF6',
      imageUrl: 'https://www.sjsu.edu/studentunion/discover-student-union/about/_designs/images/student-union-building-day.jpg',
      imagePath: '',
      rating: 4.1,
      distance: '0.2 mi',
      tags: 'campus, resources, food, study'
    },
    {
      id: 'essentials-walgreens',
      name: 'Walgreens',
      description: 'Pharmacy and convenience store offering medications, toiletries, and everyday essentials.',
      type: 'essentials',
      address: '1376 W San Carlos St, San Jose, CA 95126',
      mapLink: 'https://maps.app.goo.gl/4zUQ5f8SuRmhWBs97',
      imageUrl: 'https://assets.bwbx.io/images/users/iqjWHBFdfxIU/iE.C2c.RVNcU/v1/-1x-1.jpg',
      imagePath: '',
      rating: 3.6,
      distance: '1.6 mi',
      tags: 'pharmacy, toiletries, convenience, health'
    },
    {
      id: 'essentials-target-essentials',
      name: 'Target',
      description: 'Retail store offering household essentials, toiletries, school supplies, and more.',
      type: 'essentials',
      address: '95 Holger Way, San Jose, CA 95134',
      mapLink: 'https://maps.app.goo.gl/JDJqvCMmDMSLsS8HA',
      imageUrl: 'https://corporate.target.com/_media/TargetCorp/Press/B-roll%20and%20Press%20Materials/Store%20Exterior%20Images/Target_exterior_brooklyn_park_minnesota-1.png',
      imagePath: '',
      rating: 4.2,
      distance: '3.7 mi',
      tags: 'household, toiletries, supplies, retail'
    },
    
    // Housing
    {
      id: 'housing-the-graduate',
      name: 'The Graduate',
      description: 'Student-oriented apartment complex close to campus with furnished units and amenities.',
      type: 'housing',
      address: '88 E San Carlos St, San Jose, CA 95112',
      mapLink: 'https://maps.app.goo.gl/vhCRG9L6E9g7A5jG7',
      imageUrl: 'https://rentpath-res.cloudinary.com/w_400,h_250,t_rp,cs_tinysrgb,fl_force_strip,c_fill,q_auto:low,e_improve/e_unsharp_mask:50/if_hw_gt_gh:h_250/if_hw_gt_gh:w_400/rp/6mupzofkthrjdlfpvzyv.jpg',
      imagePath: '',
      rating: 3.8,
      distance: '0.3 mi',
      tags: 'student, furnished, apartments, amenities'
    },
    {
      id: 'housing-27-north',
      name: '27 North',
      description: 'Modern apartment complex with studios and multi-bedroom units, close to downtown.',
      type: 'housing',
      address: '27 N 4th St, San Jose, CA 95112',
      mapLink: 'https://maps.app.goo.gl/7eKgqJsuxKx7BPDr7',
      imageUrl: 'https://images1.apartments.com/i2/fL3Z2Y0CBw2mgHPbWH9WNeL-zAZ89Gye16NE7fDt-aU/111/27-north-san-jose-ca-primary-photo.jpg',
      imagePath: '',
      rating: 4.0,
      distance: '0.7 mi',
      tags: 'modern, downtown, apartments, security'
    },
    
    // Banks
    {
      id: 'bank-chase',
      name: 'Chase Bank',
      description: 'Full-service bank with ATMs, personal banking, and student account options.',
      type: 'bank',
      address: '55 W Santa Clara St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/bRHXkZKrRbULgkYy7',
      imageUrl: 'https://cloudfront-us-east-1.images.arcpublishing.com/gray/VCZRWQJQVZBMPKWDR2TW7D53UQ.jpg',
      imagePath: '',
      rating: 3.9,
      distance: '0.9 mi',
      tags: 'banking, atm, student-accounts, financial'
    },
    {
      id: 'bank-bank-of-america',
      name: 'Bank of America',
      description: 'National bank offering checking, savings, credit cards, and student banking services.',
      type: 'bank',
      address: '100 N 1st St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/t2N1DgZJdFTwEUE67',
      imageUrl: 'https://cloudfront-us-east-1.images.arcpublishing.com/advancelocal/NALL5WLWHBBKTJUSVQKZRFBYBY.jpg',
      imagePath: '',
      rating: 3.7,
      distance: '0.8 mi',
      tags: 'banking, atm, loans, credit-cards'
    },
    
    // Transportation
    {
      id: 'transportation-diridon-station',
      name: 'Diridon Station',
      description: 'Major transit hub for Caltrain, VTA light rail, buses, and future BART expansion.',
      type: 'transportation',
      address: '65 Cahill St, San Jose, CA 95110',
      mapLink: 'https://maps.app.goo.gl/QLcQwFsLhF2XPJHL7',
      imageUrl: 'https://en.wikipedia.org/wiki/San_Jose_Diridon_station#/media/File:Diridon_Station.jpg',
      imagePath: '',
      rating: 4.1,
      distance: '1.3 mi',
      tags: 'train, bus, transit-hub, public-transportation'
    },
    {
      id: 'transportation-vta-light-rail',
      name: 'VTA Light Rail - Convention Center',
      description: 'Light rail station connecting SJSU to various parts of San Jose and the South Bay.',
      type: 'transportation',
      address: 'W San Carlos St & S Market St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/T2Yxsg5NCy3qDCsS8',
      imageUrl: 'https://www.sanjoseca.gov/Home/ShowPublishedImage/5412/636941244453370000',
      imagePath: '',
      rating: 3.8,
      distance: '0.5 mi',
      tags: 'light-rail, public-transit, commute, affordable'
    },
    
    // SIM Cards
    {
      id: 'sim-cards-t-mobile',
      name: 'T-Mobile',
      description: 'Mobile carrier offering SIM cards, phone plans, and international student plans.',
      type: 'sim-cards',
      address: '130 S 1st St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/qcqYhxYwscLuQ4Sd9',
      imageUrl: 'https://cdn.vox-cdn.com/thumbor/8hyQo_eq4Wmg-mSzFZj9QYMuaxA=/0x0:3000x2000/1200x800/filters:focal(1260x760:1740x1240)/cdn.vox-cdn.com/uploads/chorus_image/image/54391539/T_Mobile_Logo_Primary_RGB_M.0.jpg',
      imagePath: '',
      rating: 4.2,
      distance: '0.7 mi',
      tags: 'mobile, sim-card, international-plans, student-discount'
    },
    {
      id: 'sim-cards-at-t',
      name: 'AT&T Store',
      description: 'Telecommunications provider offering SIM cards and mobile plans for domestic and international students.',
      type: 'sim-cards',
      address: '170 S Market St, San Jose, CA 95113',
      mapLink: 'https://maps.app.goo.gl/k7PgmUcYR6G7gk8x8',
      imageUrl: 'https://cdn.corporate.walmart.com/dims4/WMT/54fcf93/2147483647/strip/true/crop/1056x594+0+0/resize/1056x594!/quality/90/?url=https%3A%2F%2Fcdn.corporate.walmart.com%2F7b%2F66%2F142c151b4cd3a1121db6ba9a3cc1%2Fatt-store.png',
      imagePath: '',
      rating: 3.9,
      distance: '0.6 mi',
      tags: 'mobile, sim-card, international-plans, phone-service'
    }
  ];

  // Convert to worksheet
  const worksheet = xlsx.utils.json_to_sheet(sampleData);
  
  // Set column widths
  const colWidths = [
    { wch: 25 }, // id
    { wch: 30 }, // name
    { wch: 80 }, // description
    { wch: 15 }, // type
    { wch: 40 }, // address
    { wch: 50 }, // mapLink
    { wch: 70 }, // imageUrl
    { wch: 40 }, // imagePath
    { wch: 10 }, // rating
    { wch: 10 }, // distance
    { wch: 40 }, // tags
  ];
  worksheet['!cols'] = colWidths;

  // Create instruction sheet
  const instructionsSheet = xlsx.utils.aoa_to_sheet([
    ['Sample Discovery Data Template'],
    [''],
    ['Instructions:'],
    ['1. This file contains sample data for the discovery feature.'],
    ['2. You can use this data as-is by running: npm run upload-discovery'],
    ['3. You can also modify this data or add more items before uploading.'],
    ['4. To clear all existing discovery data first, run the clearDiscoveryData.js script.'],
    ['5. The data includes examples for all supported categories: grocery, restaurant, essentials, housing, bank, transportation, sim-cards'],
    [''],
    ['Note: For best results with real deployment:'],
    ['- Replace the imageUrl links with actual uploaded images'],
    ['- Verify all addresses and map links'],
    ['- Add more items to each category as needed'],
  ]);

  // Set instructions column width
  instructionsSheet['!cols'] = [{ wch: 100 }];

  // Create workbook and add the worksheets
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Sample Discovery Data');

  // Create output directory if it doesn't exist
  const outputDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Write to file
  const outputPath = path.join(outputDir, 'discovery_template.xlsx');
  xlsx.writeFile(workbook, outputPath);
  
  console.log(`Sample discovery template created at: ${outputPath}`);
  console.log('You can upload this data using: npm run upload-discovery');
};

// Run the template creation
createSampleTemplate(); 