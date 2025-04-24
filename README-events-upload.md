# Bridge App - Excel to Firestore Event Uploader

This guide will help you set up and use the Excel-to-Firestore event uploader for the Bridge app. This tool allows you to bulk upload events from an Excel spreadsheet directly to your Firebase Firestore database.

## Quick Start Guide

### Step 1: Set Up Firebase Admin SDK

1. Go to [Firebase Console](https://console.firebase.google.com/) > Project Settings > Service Accounts
2. Click "Generate New Private Key"
3. Save the JSON file as `firebase-key.json` in the root directory of this project

### Step 2: Create a Template Excel File

Run the following command to generate a template Excel file:

```bash
npm run create-template
```

This will create a file named `Bridge_Event_Upload_Template.xlsx` in the root directory with example events and instructions.

### Step 3: Fill Out the Template

1. Open the Excel template in your preferred spreadsheet application
2. Replace the sample data with your actual events
3. Save the file (keep the same name and location)

**Required Fields:**
- `title`: Name of the event
- `date`: Date of the event (YYYY-MM-DD format works best)
- `type`: Must be one of: "Technical", "Social", "Cultural", "Fun"

**Optional Fields:**
- `description`: Details about the event
- `location`: Where the event will be held
- `tags`: Comma-separated list of tags (e.g., "tech,networking,career")
- `imageUrl`: URL to an image for the event
- `externalLink`: URL for more information about the event

### Step 4: Upload Events to Firestore

Run the following command to upload your events:

```bash
npm run upload-events
```

The script will:
- Read the Excel file
- Validate the data
- Upload valid events to Firestore
- Show a summary of the upload process

## Advanced Configuration

### Customizing Event Types

The default event types are:
- Technical
- Social
- Cultural
- Fun

If you need to add or modify these types, you'll need to update:
1. The `EventData` interface in `scripts/uploadEventsFromExcel.ts`
2. The validation logic in the same file

### Handling Images

For optimal performance:
- Host event images on a CDN or Firebase Storage
- Use the `imageUrl` field to reference the URL
- Keep image sizes reasonable (recommended under 500KB)

## Troubleshooting

- **File Not Found Error**: Make sure the Excel file is in the root directory and named `Bridge_Event_Upload_Template.xlsx`
- **Invalid Date Error**: Ensure dates are in a recognized format (YYYY-MM-DD recommended)
- **Authentication Error**: Check that your `firebase-key.json` is valid and has sufficient permissions
- **Type Error**: The event type must be one of: "Technical", "Social", "Cultural", "Fun"

## For Developers

If you need to modify the scripts:
- The main upload logic is in `scripts/uploadEventsFromExcel.ts`
- The template generator is in `scripts/create-template.ts`
- TypeScript types and interfaces ensure data integrity

For more detailed information, see the README in the `scripts/` directory.

## Need Help?

If you encounter any issues or need assistance, please contact the development team. 
 