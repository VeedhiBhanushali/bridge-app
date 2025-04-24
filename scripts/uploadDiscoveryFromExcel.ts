import * as fs from 'fs';
import * as path from 'path';
import * as xlsx from 'xlsx';
import { initializeApp, cert, ServiceAccount } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { v4 as uuidv4 } from 'uuid';

// Parse command line arguments
function parseArgs(): { file?: string } {
  const args: { file?: string } = {};
  process.argv.forEach((arg, index) => {
    if (arg === '--file' && process.argv[index + 1]) {
      args.file = process.argv[index + 1];
    }
    if (arg.startsWith('--file=')) {
      args.file = arg.split('=')[1];
    }
  });
  return args;
}

const args = parseArgs();

// Initialize Firebase Admin
// Use the existing firebase-key.json file in the root directory
try {
  const serviceAccount = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'firebase-key.json'), 'utf8')
  ) as ServiceAccount;
  
  initializeApp({
    credential: cert(serviceAccount),
    storageBucket: "bridge-app-d3a59.firebasestorage.app"
  });
  
  console.log('Firebase Admin initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
  process.exit(1);
}

const db = getFirestore();
const bucket = getStorage().bucket();

// Interface for discovery data
interface DiscoveryItemData {
  id?: string;
  name: string;
  description: string;
  address?: string;
  mapLink: string;
  type: 'grocery' | 'restaurant' | 'essentials' | 'housing' | 'bank' | 'transportation' | 'sim-cards';
  imageUrl?: string;
  imagePath?: string; // Path to local image file
  rating?: number;
  distance?: string;
  tags?: string[] | string;
}

// Validate the type
const validateType = (type: string): boolean => {
  const validTypes = [
    'grocery', 
    'restaurant', 
    'essentials', 
    'housing', 
    'bank', 
    'transportation', 
    'sim-cards'
  ];
  
  return validTypes.includes(type.toLowerCase());
};

// Create a slug from name (for IDs)
const createSlug = (name: string): string => {
  return name
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-')     // Convert spaces to hyphens
    .trim();
};

// Upload an image to Firebase Storage
async function uploadImage(filePath: string, itemId: string, category: string): Promise<string> {
  try {
    // Check if the file exists
    if (!fs.existsSync(filePath)) {
      console.warn(`Image file not found: ${filePath}`);
      return '';
    }

    // Generate a storage path
    const fileExtension = path.extname(filePath);
    const storageFileName = `${category}/${itemId}${fileExtension}`;
    
    // Upload file
    await bucket.upload(filePath, {
      destination: `discovery/${storageFileName}`,
      metadata: {
        contentType: `image/${fileExtension.substring(1)}`,
        cacheControl: 'public, max-age=31536000',
      }
    });
    
    // Get public URL
    const file = bucket.file(`discovery/${storageFileName}`);
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: '01-01-2100'
    });

    console.log(`Uploaded image to: ${url}`);
    return url;
    
  } catch (error) {
    console.error(`Error uploading image ${filePath}:`, error);
    return '';
  }
}

async function uploadDiscoveryData(): Promise<void> {
  try {
    let excelPath: string | undefined;
    
    // First check if a file was specified via command line
    if (args.file) {
      const specifiedPath = path.join(process.cwd(), args.file);
      if (fs.existsSync(specifiedPath)) {
        excelPath = specifiedPath;
        console.log(`Using specified file: ${args.file}`);
      } else {
        console.error(`Specified file not found: ${args.file}`);
      }
    }
    
    // If no file specified or specified file not found, check default locations
    if (!excelPath) {
      // Check if the Excel file exists in multiple possible locations
      const possiblePaths = [
        path.join(process.cwd(), 'Bridge_Discover_Upload_Template.xlsx'),
        path.join(process.cwd(), 'Bridge_Discovery_Upload_Template.xlsx'),
        path.join(process.cwd(), 'data', 'discovery_template.xlsx'),
        path.join(process.cwd(), 'data', 'Bridge_Discovery_Upload_Template.xlsx')
      ];
      
      for (const potentialPath of possiblePaths) {
        if (fs.existsSync(potentialPath)) {
          excelPath = potentialPath;
          break;
        }
      }
    }
    
    if (!excelPath) {
      console.error(`Discovery template file not found in any of the default locations.`);
      console.log('Please run npm run create-discovery-template to create the template file first.');
      process.exit(1);
    }

    console.log(`Using Excel file from: ${excelPath}`);

    // Load Excel file
    const workbook = xlsx.readFile(excelPath);
    // Find the appropriate sheet with discovery data
    const sheetName = workbook.SheetNames.find(name => 
      name.toLowerCase().includes('discovery') || 
      name.toLowerCase().includes('item') || 
      name.toLowerCase() === 'sheet1'
    ) || workbook.SheetNames[workbook.SheetNames.length > 1 ? 1 : 0];
    
    console.log(`Using sheet: ${sheetName}`);
    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json<any>(sheet);

    if (rows.length === 0) {
      console.log('No discovery items found in the Excel file. Make sure the file is properly formatted.');
      process.exit(0);
    }

    console.log(`Found ${rows.length} discovery items in the Excel file. Processing...`);

    // Group items by category/type for batch processing
    const itemsByCategory: Record<string, any[]> = {};
    
    // Process each row
    for (const row of rows) {
      // Skip empty rows or rows with no data
      if (!row || Object.keys(row).length === 0) {
        console.warn(`Skipping empty row`);
        continue;
      }

      // Log the row to help diagnose issues
      console.log(`Processing row: ${JSON.stringify(row)}`);

      // If name is missing but title exists, use title as name
      if (!row.name && row.title) {
        row.name = row.title;
      }

      // If type is missing but category exists, use category as type
      if (!row.type && row.category) {
        row.type = row.category;
      }

      // Check if essential fields are present
      if (!row.name) {
        console.warn(`Skipping row due to missing name field`);
        continue;
      }
      
      // Default type to 'essentials' if missing
      if (!row.type) {
        console.warn(`Row missing type, defaulting to 'essentials': ${row.name}`);
        row.type = 'essentials';
      }
      
      if (!validateType(row.type)) {
        console.warn(`Invalid type "${row.type}" for item "${row.name}". Using "essentials" instead.`);
        row.type = 'essentials';
      }
      
      console.log(`Processing discovery item: ${row.name}, Type: ${row.type}`);
      
      // Create slug ID if not provided
      const id = row.id || `${row.type}-${createSlug(row.name)}`;
      
      // Parse tags
      let tags: string[] = [];
      if (row.tags) {
        if (Array.isArray(row.tags)) {
          tags = row.tags;
        } else if (typeof row.tags === 'string') {
          tags = row.tags.split(',').map((tag: string) => tag.trim());
        }
      }
      
      // Handle image upload if a path is provided
      let imageUrl = row.imageUrl || '';
      if (row.imagePath) {
        const imagePath = row.imagePath;
        if (fs.existsSync(imagePath)) {
          console.log(`Uploading image from path: ${imagePath}`);
          imageUrl = await uploadImage(imagePath, id, row.type);
        } else {
          console.warn(`Image path not found: ${imagePath}`);
        }
      }
      
      // Format the item
      const formattedItem = {
        id,
        name: row.name,
        description: row.description || '',
        address: row.address || '',
        mapLink: row.mapLink || '',
        type: row.type.toLowerCase(),
        imageUrl: imageUrl,
        rating: typeof row.rating === 'number' ? row.rating : undefined,
        distance: row.distance || '',
        tags: tags,
        createdAt: Timestamp.now()
      };
      
      // Add to category group
      const category = row.type.toLowerCase();
      if (!itemsByCategory[category]) {
        itemsByCategory[category] = [];
      }
      
      itemsByCategory[category].push(formattedItem);
    }
    
    // Upload items by category
    for (const [category, items] of Object.entries(itemsByCategory)) {
      console.log(`Uploading ${items.length} items to category: ${category}`);
      
      // Check if category document exists, create if needed
      const categoryRef = db.collection('discovery').doc(category);
      const categoryDoc = await categoryRef.get();
      
      if (!categoryDoc.exists) {
        // Default icons for categories
        const iconMap: Record<string, string> = {
          'grocery': 'cart-outline',
          'restaurant': 'restaurant-outline',
          'essentials': 'basket-outline',
          'housing': 'home-outline',
          'bank': 'card-outline',
          'transportation': 'bus-outline',
          'sim-cards': 'phone-portrait-outline'
        };
        
        // Create category doc with metadata
        await categoryRef.set({
          title: category.charAt(0).toUpperCase() + category.slice(1), // Capitalize first letter
          icon: iconMap[category] || 'help-circle-outline',
          createdAt: Timestamp.now()
        });
        
        console.log(`Created category: ${category}`);
      }
      
      // Create a batch for efficient writing (limit 500 operations per batch)
      const batchSize = 400; // Firestore limit is 500 operations
      let batchCount = 0;
      let batch = db.batch();
      
      for (const item of items) {
        const itemRef = categoryRef.collection('items').doc(item.id);
        batch.set(itemRef, item);
        batchCount++;
        
        // Commit batch when reaching limit
        if (batchCount >= batchSize) {
          await batch.commit();
          console.log(`Batch of ${batchCount} items committed`);
          batch = db.batch();
          batchCount = 0;
        }
      }
      
      // Commit any remaining items
      if (batchCount > 0) {
        await batch.commit();
        console.log(`Final batch of ${batchCount} items committed`);
      }
    }
    
    console.log(`✅ Successfully uploaded discovery data to Firestore`);
  } catch (error) {
    console.error('Error uploading discovery data:', error);
    process.exit(1);
  }
}

// Run the upload function
uploadDiscoveryData(); 
 