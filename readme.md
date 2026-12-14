# Ardhmëria Akademia

A starter React/Vite admin dashboard for a football academy.

## Run locally

1. Install Node.js (LTS).
2. Open this folder in Visual Studio Code.
3. Open Terminal > New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Current version

- Responsive Albanian admin dashboard.
- Player registration, editing and removal.
- Membership start/expiry dates and payment status.
- Expiry status calculated from the current date.
- Notification message preview and copy-to-clipboard.
- CSV export.
- Demo data is stored in this browser's localStorage.

## Important limitations

This is a front-end prototype, not yet a production system:
- Data is stored only in the browser where it was entered. It is not shared between director and coaches or devices.
- Demo records are fictional and must be replaced.
- Login, database, access roles, backups and server-side validation are not yet connected.
- Notifications are only prepared/copied. No email, SMS or WhatsApp message is sent automatically.
- Do not enter real children's personal information until authentication, database security, parental consent and privacy requirements have been implemented.

## Next production steps

1. Create a Supabase project.
2. Add authenticated users and roles (director/admin and coach).
3. Create protected tables for players, memberships, attendance and notification history.
4. Apply Row Level Security policies and server-side validation.
5. Configure a trusted email provider and keep API credentials only in server-side secrets.
6. Add a scheduled server-side job to check membership expiry dates, prevent duplicate reminders, and log delivery results.
7. Test with dummy records before importing real data.

WhatsApp/SMS can be added later after choosing a provider and confirming the academy's preferred communication channel.
