# Events Feature Documentation

The Events feature in the Bridge app allows students to discover and participate in campus activities, academic events, cultural celebrations, and more. This document explains how to use the Events feature and how to manage events using the provided scripts.

## For Users

### Events Tab

The Events tab provides a Spotify-like experience for browsing upcoming events:

1. **Event Categories**: Events are organized into three main categories:
   - **This Week**: Events happening in the next 7 days
   - **Next Week**: Events happening 8-14 days from now
   - **Upcoming**: Events happening more than 14 days in the future

2. **Event Filtering**: Users can filter events by type:
   - All
   - Technical (workshops, tech talks, coding events)
   - Social (mixers, networking events)
   - Cultural (festivals, cultural celebrations)
   - Fun (trips, game nights, recreational activities)

3. **Event Cards**: Each event card displays:
   - Event image
   - Event type badge
   - Event title
   - Date and time
   - Location
   - "Learn More" button

4. **Event Details**: Tapping on an event card opens a modal with detailed information:
   - Larger event image
   - Full description
   - Date, time, and location
   - Event tags
   - Link to external event page (if available)

### Home Screen Integration

The home screen includes an Upcoming Events section that:
- Shows thumbnails of the next 4 upcoming events
- Provides a "View All" button to navigate to the full Events tab
- Displays event types with color-coded badges

## For Administrators

### Managing Events

Events are stored in the Firestore `events` collection. Each event document contains the following fields:

- `title`: Event title (string)
- `type`: Event type - Technical, Social, Cultural, or Fun (string)
- `date`: Event date and time (Timestamp)
- `location`: Event location (string)
- `description`: Detailed event description (string)
- `imageUrl`: URL to event image (string, optional)
- `externalLink`: Link to external event page (string, optional)
- `tags`: Array of keyword tags (string[], optional)
- `createdAt`: When the event was added to the system (Timestamp)

### Uploading Events from Excel

The `uploadEventsFromExcel.ts` script allows administrators to bulk upload events from an Excel file.

#### Prerequisites

1. Node.js installed
2. Firebase project configured
3. Excel file with events data

#### Excel File Format

Create an Excel file with the following columns:

| Column Name   | Description                              | Required |
|---------------|------------------------------------------|----------|
| title         | Event title                              | Yes      |
| type          | Event type (Technical/Social/Cultural/Fun)| Yes      |
| date          | Event date and time (ISO format)         | Yes      |
| location      | Event location                          | Yes      |
| description   | Event description                       | Yes      |
| tags          | Comma-separated tags                    | No       |
| imageUrl      | URL to event image                      | No       |
| externalLink  | External link for more information      | No       |

#### Running the Script

```bash
# Install dependencies
npm install xlsx firebase fs path

# Using default path (data/events.xlsx)
npm run upload-events

# Or specify a custom path
npm run upload-events -- /path/to/your/events.xlsx
```

### Sample Events Data

A sample `events-sample.json` file is included in the `data` directory for reference. This shows the expected format for events data.

## Implementation Details

- Events are fetched using the `useEvents` custom hook in `lib/hooks/useEvents.ts`
- The hook supports filtering by type, limiting results, and fetching only upcoming events
- The Events tab is accessible via the tab navigation in the studying section
- Events are displayed in horizontally scrolling lists organized by timeframe
- The Event detail modal provides comprehensive information about each event

## Future Enhancements

Planned improvements to the Events feature:

1. Event registration and RSVP functionality
2. Calendar integration
3. Event reminders and notifications
4. Event search capability
5. Past events archive
6. Event recommendations based on user interests 
 