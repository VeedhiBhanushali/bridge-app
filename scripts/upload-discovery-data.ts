import * as fs from 'fs';
import * as path from 'path';
import * as xlsx from 'xlsx';
import * as admin from 'firebase-admin';
import { v4 as uuidv4 } from 'uuid';

// Initialize Firebase Admin
const serviceAccountPath = path.join(process.cwd(), 'firebase-service-account.json');

if (!fs.existsSync(serviceAccountPath)) {
  console.error('Error: Firebase service account file not found.');
  console.error('Please create a firebase-service-account.json file in the project root.');
  process.exit(1);
}

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
  process.exit(1);
}

// Function to upload discovery data
const uploadDiscoveryData = async () => {
  // Path to the Excel file
  const excelPath = path.join(process.cwd(), 'data', 'discovery_template.xlsx');
  
  if (!fs.existsSync(excelPath)) {
    console.error(`Error: Discovery template file not found at ${excelPath}`);
    console.error('Please create a template using the create-discovery-template script first.');
    process.exit(1);
  }

  // Read the Excel file
  const workbook = xlsx.readFile(excelPath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  
  // Convert to JSON
  const data = xlsx.utils.sheet_to_json(worksheet);
  
  if (data.length === 0) {
    console.error('Error: No data found in the Excel file.');
    process.exit(1);
  }

  console.log(`Found ${data.length} records to upload.`);
  
  // Process and upload each record
  const db = admin.firestore();
  const batch = db.batch();
  const collection = db.collection('discoveries');
  
  // Define proper interface for the discovery items
  interface DiscoveryItem {
    id: string;
    name: string;
    tags: string[] | string;
    createdAt: any;
    updatedAt: any;
    [key: string]: any; // Allow additional properties
  }
  
  for (const item of data) {
    const record = { ...(item as Record<string, any>) } as DiscoveryItem;
    
    // Generate ID if not provided
    if (!record.id || record.id === '') {
      record.id = uuidv4();
    }
    
    // Format tags if provided as a string
    if (typeof record.tags === 'string') {
      record.tags = (record.tags as string).split(',').map((tag) => tag.trim());
    } else if (!record.tags) {
      // Initialize as empty array if missing
      record.tags = [];
    }
    
    // Set timestamps if not provided
    if (!record.createdAt) {
      record.createdAt = admin.firestore.FieldValue.serverTimestamp();
    }
    if (!record.updatedAt) {
      record.updatedAt = admin.firestore.FieldValue.serverTimestamp();
    }
    
    // Add to batch
    const docRef = collection.doc(record.id);
    batch.set(docRef, record);
    
    console.log(`Prepared record: ${record.id} - ${record.name}`);
  }
  
  // Commit the batch
  try {
    await batch.commit();
    console.log('Successfully uploaded all records to Firestore collection "discoveries".');
  } catch (error) {
    console.error('Error uploading data to Firestore:', error);
    process.exit(1);
  }
};

// Run the upload
uploadDiscoveryData().then(() => {
  console.log('Discovery data upload complete.');
  process.exit(0);
}).catch((error) => {
  console.error('Error in upload process:', error);
  process.exit(1);
}); 
 