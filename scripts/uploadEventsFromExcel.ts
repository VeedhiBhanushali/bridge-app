import * as fs from 'fs';
import * as path from 'path';
import * as xlsx from 'xlsx';
import { initializeApp, cert, ServiceAccount } from 'firebase-admin/app';
import { getFirestore, Timestamp, CollectionReference, DocumentData } from 'firebase-admin/firestore';
import { v4 as uuidv4 } from 'uuid';
import * as child_process from 'child_process';

// Initialize Firebase Admin
// Use the existing firebase-key.json file in the root directory
try {
  const serviceAccount = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'firebase-key.json'), 'utf8')
  ) as ServiceAccount;
  
  initializeApp({
    credential: cert(serviceAccount)
  });
  
  console.log('Firebase Admin initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase Admin:', error);
  process.exit(1);
}

const db = getFirestore();

// Interface for event data
interface EventData {
  title: string;
  date: string | Date;
  type: 'Technical' | 'Social' | 'Cultural' | 'Fun';
  description?: string;
  location?: string;
  tags?: string[] | string;
  imageUrl?: string;
  imagePath?: string;
  externalLink?: string;
}

// Extract embedded images from Excel file
async function extractExcelImages(excelFilePath: string): Promise<Map<number, string>> {
  const extractDir = path.join(process.cwd(), 'temp_excel_extract');
  const mediaDir = path.join(extractDir, 'xl', 'media');
  const imageMap = new Map<number, string>();
  
  try {
    // Clean up any previous extraction
    if (fs.existsSync(extractDir)) {
      fs.rmSync(extractDir, { recursive: true, force: true });
    }
    
    // Create extraction directory
    fs.mkdirSync(extractDir, { recursive: true });
    
    // Extract Excel as zip
    console.log(`Extracting Excel file to find embedded images...`);
    const unzipCommand = `unzip -q "${excelFilePath}" -d "${extractDir}"`;
    child_process.execSync(unzipCommand);
    
    // Check if media directory exists
    if (!fs.existsSync(mediaDir)) {
      console.log('No embedded images found in Excel file');
      return imageMap;
    }
    
    // Get all image files in the media directory
    const imageFiles = fs.readdirSync(mediaDir)
      .filter(file => /\.(jpeg|jpg|png|gif)$/i.test(file))
      .map(file => path.join(mediaDir, file));
    
    console.log(`Found ${imageFiles.length} embedded images in Excel file`);
    
    // Associate each image with the row it appears in
    // This is a simplification - in a real implementation we'd parse the drawing XML
    // For now we'll use a heuristic where image1 goes with row 1, image2 with row 2, etc.
    imageFiles.forEach((imagePath, index) => {
      // Adjust for header row and zero-indexing
      const rowIndex = index + 2; // Assuming row 1 is headers, so data starts at row 2
      imageMap.set(rowIndex, imagePath);
      console.log(`Associating image ${imagePath} with row ${rowIndex}`);
    });
    
    return imageMap;
  } catch (error) {
    console.error('Error extracting Excel images:', error);
    return imageMap;
  }
}

// Create a directory for extracted images in the assets folder
const saveExtractedImage = (sourceImagePath: string, eventId: string, eventName: string): string => {
  try {
    // Create sanitized event name for filename
    const sanitizedName = eventName.toLowerCase().replace(/[^a-z0-9]/g, '-');
    
    // Create target directory if it doesn't exist
    const targetDir = path.join(process.cwd(), 'assets', 'images', 'events');
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    
    // Get file extension
    const extension = path.extname(sourceImagePath);
    
    // Create target filename
    const targetFilename = `event-${sanitizedName}-${eventId.substring(0, 8)}${extension}`;
    const targetPath = path.join(targetDir, targetFilename);
    
    // Copy the image file
    fs.copyFileSync(sourceImagePath, targetPath);
    
    // Return a standard path format for consistency
    return `/assets/images/events/${targetFilename}`;
  } catch (error) {
    console.error(`Error saving image: ${error}`);
    return '';
  }
};

async function uploadEvents(): Promise<void> {
  try {
    // Check for the Excel file in root directory first, then in data directory
    let excelPath = path.join(process.cwd(), 'Bridge_Event_Upload_Template.xlsx');
    if (!fs.existsSync(excelPath)) {
      // Try the data directory as fallback
      excelPath = path.join(process.cwd(), 'data', 'events_template.xlsx');
      if (!fs.existsSync(excelPath)) {
        console.error(`Excel file not found at either:\n- ${path.join(process.cwd(), 'Bridge_Event_Upload_Template.xlsx')}\n- ${path.join(process.cwd(), 'data', 'events_template.xlsx')}`);
        console.log('Please run npm run create-events-template to create the template file first.');
        process.exit(1);
      }
    }

    console.log(`Using Excel file from: ${excelPath}`);
    
    // Extract embedded images from the Excel file
    const imageMap = await extractExcelImages(excelPath);
    console.log(`Extracted ${imageMap.size} images from Excel file`);

    // Load Excel file
    const workbook = xlsx.readFile(excelPath);
    // Find the sheet with events data
    const sheetName = workbook.SheetNames.find(name => 
      name.toLowerCase() === 'events' || name.toLowerCase() === 'event' || name.toLowerCase() === 'sheet1'
    ) || workbook.SheetNames[0];
    
    console.log(`Using sheet: ${sheetName}`);
    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json<any>(sheet);

    if (rows.length === 0) {
      console.log('No events found in the Excel file. Make sure the file is properly formatted.');
      process.exit(0);
    }

    console.log(`Found ${rows.length} events in the Excel file. Processing...`);

    // Create a batch for efficient writing
    const batch = db.batch();
    const eventsRef = db.collection('events');

    // Check for existing events to avoid duplicates
    console.log("Checking for existing events to avoid duplicates...");
    const existingEvents = new Map<string, string>(); // Map of title -> id
    
    // Get all existing events
    const existingSnapshot = await eventsRef.get();
    
    existingSnapshot.forEach((doc) => {
      const eventData = doc.data() as { title?: string };
      if (eventData.title) {
        existingEvents.set(eventData.title.toLowerCase(), doc.id);
      }
    });
    
    console.log(`Found ${existingEvents.size} existing events in Firestore`);

    // Process each row
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows[rowIndex];
      
      if (!row.title || !row.date || !row.type) {
        console.warn(`Skipping row due to missing required fields`);
        continue;
      }

      // Check if this event already exists
      const eventTitleLower = row.title.toLowerCase();
      if (existingEvents.has(eventTitleLower)) {
        console.log(`Skipping duplicate event: "${row.title}" - already exists with ID ${existingEvents.get(eventTitleLower)}`);
        continue;
      }

      console.log(`Processing event: ${row.title}`);
      
      // Generate a unique ID for the event
      const eventId = uuidv4();
      const eventRef = eventsRef.doc(eventId);
      
      // Parse date correctly
      let eventDate: Date;
      try {
        if (typeof row.date === 'string') {
          // Handle string date by ensuring UTC interpretation
          eventDate = new Date(row.date);
          // Adjust for timezone offset to preserve the intended date
          eventDate = new Date(Date.UTC(
            eventDate.getFullYear(),
            eventDate.getMonth(),
            eventDate.getDate(),
            eventDate.getHours(),
            eventDate.getMinutes(),
            eventDate.getSeconds()
          ));
        } else if (row.date instanceof Date) {
          // Handle JavaScript Date object by converting to UTC
          eventDate = new Date(Date.UTC(
            row.date.getFullYear(), 
            row.date.getMonth(), 
            row.date.getDate(),
            row.date.getHours(),
            row.date.getMinutes(),
            row.date.getSeconds()
          ));
        } else if (typeof row.date === 'number') {
          // Handle Excel numeric date (days since 1900-01-01)
          // Excel dates are already in UTC so no need for timezone adjustment
          eventDate = new Date(Math.round((row.date as number - 25569) * 86400 * 1000));
        } else {
          console.warn(`Skipping event "${row.title}" due to unknown date format: ${row.date}`);
          continue;
        }

        // Check if date is valid
        if (isNaN(eventDate.getTime())) {
          console.warn(`Skipping event "${row.title}" due to invalid date: ${row.date}`);
          continue;
        }
        
        // Log the adjusted date for verification
        console.log(`Event "${row.title}" date: ${eventDate.toISOString()} (originally: ${row.date})`);
      } catch (error) {
        console.warn(`Skipping event "${row.title}" due to date parsing error: ${error}`);
        continue;
      }

      // Parse tags
      let tags: string[] = [];
      if (row.tags) {
        if (Array.isArray(row.tags)) {
          tags = row.tags;
        } else if (typeof row.tags === 'string') {
          tags = row.tags.split(',').map((tag: string) => tag.trim());
        }
      }
      
      // Handle embedded image from Excel by saving to assets folder
      let imageUrl = '';
      
      // Excel rows are 1-indexed and our first row is usually headers, so add 2
      const excelRowIndex = rowIndex + 2;
      
      // Check if we have an embedded image for this row
      if (imageMap.has(excelRowIndex)) {
        const imagePath = imageMap.get(excelRowIndex)!;
        console.log(`Found embedded image for event "${row.title}": ${imagePath}`);
        
        // Save the image to assets folder and get its path
        imageUrl = saveExtractedImage(imagePath, eventId, row.title);
        if (imageUrl) {
          console.log(`✅ Successfully saved embedded image to: ${imageUrl}`);
        } else {
          console.warn(`Failed to save embedded image for ${row.title}`);
        }
      }
      
      // If we couldn't save the embedded image, try the imagePath if provided
      if (!imageUrl && row.imagePath && typeof row.imagePath === 'string' && row.imagePath.trim()) {
        try {
          if (fs.existsSync(row.imagePath)) {
            imageUrl = saveExtractedImage(row.imagePath, eventId, row.title);
            console.log(`✅ Successfully saved image from path to: ${imageUrl}`);
          } else {
            console.warn(`Image path does not exist: ${row.imagePath}`);
          }
        } catch (error) {
          console.warn(`Error reading imagePath: ${error}`);
        }
      }
      
      // Last resort: use provided imageUrl if available
      if (!imageUrl && row.imageUrl && typeof row.imageUrl === 'string' && row.imageUrl.trim()) {
        imageUrl = row.imageUrl;
        console.log(`Using provided imageUrl for ${row.title}: ${imageUrl}`);
      }
      
      // Create event object with image URL
      const data = {
        id: eventId,
        title: row.title,
        date: Timestamp.fromDate(eventDate),
        type: row.type,
        description: row.description || '',
        location: row.location || 'TBD',
        tags: tags,
        imageUrl: imageUrl,
        externalLink: row.externalLink || '',
        createdAt: Timestamp.now()
      };

      // Add to batch
      batch.set(eventRef, data);
      console.log(`Processed event: ${row.title}`);
    }

    // Commit the batch
    await batch.commit();
    
    // Clean up temporary files
    const extractDir = path.join(process.cwd(), 'temp_excel_extract');
    if (fs.existsSync(extractDir)) {
      fs.rmSync(extractDir, { recursive: true, force: true });
    }
    
    console.log(`✅ Successfully uploaded events to Firestore`);
  } catch (error) {
    console.error('Error uploading events:', error);
    process.exit(1);
  }
}

// Run the upload function
uploadEvents(); 
uploadEvents(); uploadEvents(); 
