# Workiz Clone

This project is a clone of the Workiz system, built using React for the frontend and Prisma with PostgreSQL for the backend.

## Features

- User authentication and authorization
- Scheduling and management of appointments
- Notifications and reminders
- Client management system
- Job tracking and management
- Estimates creation and conversion
- **Invoicing system with templates and PDF generation**
- Payment processing
- Inventory management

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
- Dashboard for analytics and reporting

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
   git clone https://github.com/yourusername/workiz-clone.git
   cd workiz-clone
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