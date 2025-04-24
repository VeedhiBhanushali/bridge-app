import * as fs from 'fs';
import * as path from 'path';
import * as xlsx from 'xlsx';

// Define the structure for discovery data
interface DiscoveryTemplate {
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

// Create an empty template
const createTemplate = () => {
  const template: DiscoveryTemplate[] = [{
    id: '',
    name: '',
    description: '',
    type: '',
    address: '',
    mapLink: '',
    imageUrl: '',
    imagePath: '',
    rating: 0,
    distance: '',
    tags: ''
  }];

  // Convert to worksheet
  const worksheet = xlsx.utils.json_to_sheet(template);
  
  // Set column widths
  const colWidths = [
    { wch: 15 }, // id
    { wch: 30 }, // name
    { wch: 50 }, // description
    { wch: 15 }, // type
    { wch: 40 }, // address
    { wch: 40 }, // mapLink
    { wch: 40 }, // imageUrl
    { wch: 40 }, // imagePath
    { wch: 10 }, // rating
    { wch: 10 }, // distance
    { wch: 30 }, // tags
  ];
  worksheet['!cols'] = colWidths;

  // Create instructions sheet
  const instructionsSheet = xlsx.utils.aoa_to_sheet([
    ['Discovery Data Upload Template'],
    [''],
    ['Instructions:'],
    ['1. Fill in the data for each discovery item.'],
    ['2. Required fields: name, type'],
    ['3. Valid types: grocery, restaurant, essentials, housing, bank, transportation, sim-cards'],
    ['4. For tags, enter comma-separated values (e.g., "indian, vegetarian, budget")'],
    ['5. Rating should be a number between 1 and 5'],
    ['6. For imagePath, provide the full path to a local image file (e.g., "/Users/name/images/photo.jpg")'],
    ['7. Save the file and run the upload script with: npm run upload-discovery'],
    [''],
    ['Field Descriptions:'],
    ['- id: Optional unique identifier. If not provided, will be auto-generated from type and name'],
    ['- name: Name of the place or establishment'],
    ['- description: Details about the place'],
    ['- type: Category type (must be one of the valid types listed above)'],
    ['- address: Physical address'],
    ['- mapLink: Google Maps or other mapping service URL'],
    ['- imageUrl: URL to an existing image (will be used if imagePath is not provided)'],
    ['- imagePath: Path to a local image file on your computer (will be uploaded to Firebase)'],
    ['- rating: Rating from 1-5 (can include decimal)'],
    ['- distance: Distance from campus (include unit, e.g., "1.2 mi")'],
    ['- tags: Comma-separated tags to help with filtering and recommendations'],
  ]);

  // Set instructions column width
  instructionsSheet['!cols'] = [
    { wch: 80 }
  ];

  // Create workbook and add the worksheet
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Discovery Template');

  // Create output directory if it doesn't exist
  const outputDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Write to file
  const outputPath = path.join(outputDir, 'discovery_template.xlsx');
  xlsx.writeFile(workbook, outputPath);
  
  console.log(`Template created at: ${outputPath}`);
  console.log('Fill in the template and use the upload-discovery script to import the data.');
};

// Run the template creation
createTemplate(); 
 