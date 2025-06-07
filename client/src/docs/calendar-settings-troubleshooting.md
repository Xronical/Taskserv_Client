# Calendar Settings Troubleshooting Guide

## Common Issues and Solutions

### Settings Not Saving

**Symptoms:**
- Changes to settings don't persist after saving
- You get an error message when trying to save

**Potential Solutions:**
1. Check your network connection
2. Verify that you're logged in with an account that has permission to modify settings
3. Check the browser console for errors
4. Try refreshing the page and attempting again
5. If using a non-admin account, contact your administrator

### Calendar Visual Issues

**Symptoms:**
- Time slots not aligning correctly
- Business hours not reflecting your settings
- Colors not applying as expected

**Potential Solutions:**
1. Refresh the calendar page after saving settings
2. Clear your browser cache
3. Verify that the visible hour range is properly set
4. Check that you've saved your changes (look for the success message)
5. Try a different browser to rule out browser-specific issues

### Completed Jobs Still Showing

**Symptoms:**
- Completed jobs appear on the calendar despite turning off "Show completed jobs"

**Potential Solutions:**
1. Make sure you've saved your settings
2. Refresh the calendar page
3. Verify that the jobs are actually marked as "Completed" in the system
4. Check if there are any active filters applied to the calendar

### Schedule Format Template Not Working

**Symptoms:**
- Placeholders aren't being replaced with actual values
- Event titles don't match your template

**Potential Solutions:**
1. Verify that you're using the correct placeholder syntax (`{{placeholder}}`)
2. Make sure the data exists for the placeholders you're using
3. Try a simpler template to troubleshoot
4. Check that you've saved your settings

### Business Hours Not Applying

**Symptoms:**
- Calendar doesn't reflect your business hours settings

**Potential Solutions:**
1. Note that business hours are primarily for reference and scheduling
2. Make sure you've toggled the days properly (working vs. non-working)
3. If using "Always open", try disabling it and setting hours manually
4. Refresh the calendar after saving

## Technical Troubleshooting

If you're experiencing persistent issues with the Calendar Settings:

1. **Check the browser console for errors:**
   - Right-click on the page
   - Select "Inspect" or "Inspect Element"
   - Navigate to the "Console" tab
   - Look for any error messages

2. **Verify the database connection:**
   - Ensure your database service is running
   - Check that the migration for `CalendarSettings` has been applied

3. **Review API responses:**
   - Look at the Network tab in developer tools
   - Check requests to `/calendar-settings` endpoints
   - Verify the response status and data

4. **Reset to defaults:**
   - If all else fails, you can reset to default settings by:
     - Setting "Always open" to off
     - Configuring standard business hours (8am-5pm)
     - Setting visible hours to 7am-7pm
     - Enabling "Show completed jobs"
     - Setting color by "Status"
     - Using the default template `{{client_name}} - {{job_type}}`

5. **Check permissions:**
   - Verify that your user role has permission to manage calendar settings

## Getting Additional Help

If you continue to experience issues:
1. Take screenshots of the problem
2. Note any error messages
3. Document the steps to reproduce the issue
4. Contact system support or your administrator
