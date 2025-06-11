# Calendar Settings Documentation

## Overview

The Calendar Settings functionality allows you to customize how the calendar appears and behaves in the CRM system. You can configure business hours, visible hour range, appointment colors, and more.

## Accessing Calendar Settings

To access the Calendar Settings:

1. Navigate to the Calendar view in the CRM system
2. Look for the "Settings" button in the top-right corner of the calendar
3. Click the Settings button to open the settings drawer

## Features

### Business Hours

Configure your company's working hours for each day of the week. This helps the system understand your availability when scheduling appointments.

- **Always open (24/7)**: Toggle this option to set all days to 24-hour operation
- **Per-day settings**: For each day, you can:
  - Enable/disable the working day
  - Set start and end times for the business day

### Visible Hour Range

Control which hours are visible by default in the calendar day and week views.

- **From**: The earliest hour visible in the calendar
- **To**: The latest hour visible in the calendar

This allows you to focus the calendar view on your actual working hours, rather than showing the entire 24-hour period.

### Show Completed Jobs

Toggle whether completed jobs and tasks should appear on the calendar. 

- When enabled, completed jobs will be visible, allowing you to see your full schedule history
- When disabled, only active jobs will be displayed, providing a cleaner view focused on upcoming work

### Appointment Colors

Choose how appointments are colored on the calendar for easier visual organization.

Options include:
- **Technician**: Color-code appointments based on the assigned technician
- **Job Type**: Color-code appointments based on the type of job
- **Status**: Color-code appointments based on the job status (e.g., Pending, In Progress, Completed)

### Schedule Template

Customize how job titles appear on the calendar using placeholders. This allows you to standardize the information displayed for each appointment.

Available placeholders:
- {{job_id}} - The unique job identifier
- {{client_name}} - The client's full name
- {{first_name}} - Client's first name
- {{last_name}} - Client's last name
- {{company_name}} - Client's company name
- {{job_type}} - Type of job
- {{job_status}} - Current status of the job
- {{job_address}} - Location of the job
- {{tech_name}} - Name of the assigned technician

## Saving Changes

After making your desired changes:
1. Click the "Save Changes" button at the bottom of the settings drawer
2. Your settings will be applied immediately to the calendar view

## Tips

- Use color coding strategically to make it easier to identify different types of appointments
- Keep schedule template titles concise to avoid cluttering the calendar view
- Set your visible hours to match your typical workday for the best viewing experience
