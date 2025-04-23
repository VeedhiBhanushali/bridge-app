import * as xlsx from 'xlsx';
import * as fs from 'fs';
import * as path from 'path';

// Function to create the Excel template
function createTemplate(): void {
  try {
    // Create a new workbook
    const workbook = xlsx.utils.book_new();
    
    // Sample data with example values and headers
    const sampleData = [
      {
        title: "Google Tech Talk",
        date: new Date("2025-05-15"),
        type: "Technical",
        description: "Join us for a tech talk from Google engineers about cloud computing.",
        location: "Engineering Building, Room 189",
        tags: "google,tech talk,cloud computing",
        imageUrl: "https://example.com/images/google-event.jpg",
        imagePath: "/path/to/local/image.jpg",
        externalLink: "https://google.com/events"
      },
      {
        title: "International Student Mixer",
        date: new Date("2025-05-20"),
        type: "Social",
        description: "Meet other international students and make new friends!",
        location: "Student Union, Ballroom B",
        tags: "social,networking,international",
        imageUrl: "",
        imagePath: "",
        externalLink: ""
      }
    ];
    
    // Create a worksheet with the sample data
    const worksheet = xlsx.utils.json_to_sheet(sampleData);
    
    // Add some basic styling and column widths
    const columnWidths = [
      { wch: 30 }, // title
      { wch: 15 }, // date
      { wch: 15 }, // type
      { wch: 50 }, // description
      { wch: 30 }, // location
      { wch: 30 }, // tags
      { wch: 40 }, // imageUrl
      { wch: 40 }, // imagePath
      { wch: 40 }  // externalLink
    ];
    worksheet['!cols'] = columnWidths;
    
    // Add instructions to the file
    const instructionsSheet = xlsx.utils.aoa_to_sheet([
      ["Bridge Event Upload Template - Instructions"],
      [""],
      ["Fill out the Events sheet with your event information. The following fields are required:"],
      ["- title: The name of the event"],
      ["- date: The date and time of the event (format: YYYY-MM-DD or MM/DD/YYYY)"],
      ["- type: Must be one of: Technical, Social, Cultural, Fun"],
      [""],
      ["Optional fields:"],
      ["- description: Details about the event"],
      ["- location: Where the event will be held"],
      ["- tags: Comma-separated list of tags (e.g., 'tech,networking,career')"],
      ["- imageUrl: URL to an existing image for the event (used if imagePath is not provided)"],
      ["- imagePath: Full path to a local image file on your computer (e.g., '/Users/name/photos/event.jpg')"],
      ["- externalLink: URL for more information about the event"],
      [""],
      ["Image Notes:"],
      ["1. If both imageUrl and imagePath are provided, imagePath will be used."],
      ["2. Local images (specified in imagePath) will be uploaded to Firebase Storage automatically."],
      ["3. Supported image formats are: .jpg, .jpeg, .png, .gif, .webp"],
      [""],
      ["Once you've filled out the template, run: npm run upload-events"],
    ]);
    
    // Set column width for instructions
    instructionsSheet['!cols'] = [{ wch: 100 }];
    
    // Add the sheets to the workbook (instructions first, then data)
    xlsx.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");
    xlsx.utils.book_append_sheet(workbook, worksheet, "Events");
    
    // Create output directory if it doesn't exist
    const outputDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    
    // Write the workbook to a file
    const outputPath = path.join(outputDir, 'events_template.xlsx');
    xlsx.writeFile(workbook, outputPath);
    
    console.log(`✅ Events template created successfully at ${outputPath}`);
    console.log('Fill in the template and use the upload-events script to import the data.');
  } catch (error) {
    console.error('Error creating template:', error);
    process.exit(1);
  }
}

// Run the function
createTemplate(); 