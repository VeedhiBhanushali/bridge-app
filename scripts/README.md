# Bridge App Event Uploader

This tool allows you to upload events to the Bridge app's Firestore database using an Excel spreadsheet.

## Pre-requisites

1. Node.js and npm installed on your computer
2. Access to the Bridge app Firebase project
3. Service account key for Firebase Admin SDK

## Setup

1. **Get Firebase Admin SDK Service Account Key**
   - Go to [Firebase Console](https://console.firebase.google.com/) > Project Settings > Service Accounts
   - Click "Generate New Private Key"
   - Save the JSON file as `firebase-key.json` in the root directory of this project

2. **Install Dependencies**
   - The required dependencies are already included in the main package.json, but if you need to install them separately:
   ```
   npm install firebase-admin xlsx
   ```

## Creating the Template

1. Run the template creator:
   ```
   npx ts-node scripts/create-template.ts
   ```

2. This will generate a `Bridge_Event_Upload_Template.xlsx` file in the root directory
   - The template includes example events and instructions
   - The "Events" sheet contains sample data that you can replace with your events

## Filling Out the Template

1. Open the Excel template in your preferred spreadsheet application
2. Replace the sample data with your actual events
3. Required fields:
   - `title`: Name of the event
   - `date`: Date of the event (YYYY-MM-DD format works best)
   - `type`: Must be one of: "Technical", "Social", "Cultural", "Fun"
4. Optional fields:
   - `description`: Details about the event
   - `location`: Where the event will be held
   - `tags`: Comma-separated list of tags (e.g., "tech,networking,career")
   - `imageUrl`: URL to an image for the event
   - `externalLink`: URL for more information about the event

## Uploading Events

1. Make sure the filled Excel file is named `Bridge_Event_Upload_Template.xlsx` and is in the root directory
2. Run the upload script:
   ```
   npm run upload-events
   ```
   or directly with:
   ```
   npx ts-node scripts/uploadEventsFromExcel.ts
   ```
3. The script will:
   - Read the Excel file
   - Validate the data
   - Upload valid events to Firestore
   - Show a summary of the upload process

## Troubleshooting

- **File Not Found Error**: Make sure the Excel file is in the root directory and named correctly
- **Invalid Date Error**: Ensure dates are in a recognized format (YYYY-MM-DD recommended)
- **Authentication Error**: Check that your `firebase-key.json` is valid and has sufficient permissions
- **Type Error**: The event type must be one of: "Technical", "Social", "Cultural", "Fun"

## Need Help?

If you encounter any issues or need assistance, please contact the development team. 
 