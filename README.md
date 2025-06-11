# TaskServ

This project is a task management system similar to TaskServ, built using React for the frontend and Prisma with PostgreSQL for the backend.

## Features

- User authentication and authorization
- Scheduling and management of appointments
- Notifications and reminders
- Client management system
- Job tracking and management
- Estimates creation and conversion
- **Invoicing system with templates and PDF generation**
- **Address Autocomplete using Geoapify API**
- Payment processing
- Inventory management
- **Calendar Settings with customizable business hours and scheduling preferences**
- **GPS Location Tracking for field technicians**

## Location Tracking System

The GPS location tracking system allows businesses to track their technicians in the field:

### Features
- Real-time location tracking of technicians on a map
- Individual opt-in/out through user settings
- Battery-efficient tracking (only when app is open)
- Location history recording
- Privacy-focused design

### Components
- **Technician Map**: Interactive map showing all technicians with location tracking enabled
- **LocationTracker**: Background component that handles sending location updates
- **User Settings**: Toggle to enable/disable location tracking

### Technical Details
- Uses the browser's Geolocation API
- Stores location data with timestamp and accuracy information
- Includes data retention policy (configurable cleanup script)
- Respects user privacy by requiring explicit opt-in

## Invoicing System

The invoicing system provides a comprehensive solution for creating, managing, and processing invoices:

### Features
- Create invoices directly from jobs with a single click
- Customizable invoice templates
- PDF generation for invoices
- Email invoices to clients
- Track payment status (Draft, Sent, Viewed, Paid, Partially Paid, Overdue, Cancelled)
- Record payments against invoices
- View payment history

### Components
- **Invoice Editor**: Create and edit invoices with line items, taxes, and discounts
- **Invoice View**: View complete invoice details and payment history
- **Invoice List**: Browse, filter, and search all invoices
- **Invoice Template Editor**: Create and manage custom invoice templates
- **Email Interface**: Send invoices to clients with custom messages

The invoicing system integrates seamlessly with the job management system, allowing for efficient workflow from job completion to payment collection.

## Address Autocomplete Feature

The system now includes address autocomplete functionality powered by Google Places API:

### Features
- Suggest addresses as users type
- Auto-fill city, state, postal code, and country fields
- Improve data accuracy with standardized addresses
- Reduce typos in address information
- Speed up data entry for address fields

### Implementation
- Address autocomplete in the New Job form
- Address autocomplete in the Job Details form
- Demo page to showcase the functionality

The system uses your existing Google Maps API key (VITE_GOOGLE_MAPS_API_KEY) for address autocomplete functionality.

## Calendar Settings

The Calendar Settings feature allows users to customize their calendar experience:

- **Business Hours Configuration**: Set working days and hours for your business
- **Visible Hour Range**: Control which hours are displayed in the calendar view
- **Completed Jobs Display**: Option to show or hide completed jobs
- **Color Coding**: Color appointments by Technician, Job Type, or Status
- **Schedule Format Templates**: Customize how job titles appear in the calendar

To access Calendar Settings, navigate to the Calendar view and click the Settings button in the top-right corner.

For more information, see the [Calendar Settings Documentation](./client/src/docs/CalendarSettings.md).

## Technologies Used

- **Frontend**: React, TypeScript
- **Backend**: Node.js, Express, Prisma, PostgreSQL

## Getting Started

### Prerequisites

- Node.js
- PostgreSQL

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/taskserv.git
   cd taskserv
   ```

2. Install dependencies for the client:
   ```bash
   cd client
   npm install
   ```

3. Install dependencies for the server:
   ```bash
   cd ../server
   npm install
   ```

### Running the Application

1. Start the PostgreSQL server.
2. Run the server:
   ```bash
   cd server
   npm run dev
   ```

3. In a new terminal, run the client:
   ```bash
   cd client
   npm start
   ```

### Database Setup

- Update the `DATABASE_URL` in `server/prisma/schema.prisma` with your PostgreSQL connection string.
- Run the following command to create the database schema:
   ```bash
   npx prisma migrate dev --name init
   ```

## Contributing

Feel free to submit issues or pull requests for improvements and features.

## License

This project is licensed under the MIT License.