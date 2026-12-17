# JCMA - Jeypore Cashew Manufacturers Association Directory

Web application for the Jeypore Cashew Manufacturers Association (JCMA) featuring an association overview, Local (Jeypore & Koraput) and All India Cashew Directories, public change/addition request submissions, and a hidden `/admin` management console.

## Features

- **Welcome & Contribution Notice**: Displays the association directory note and contribution guidelines with leadership and developer credits on open.
- **Home Overview**: Association profile, regional cluster highlights in Koraput district, live member preview, and links to regional cashew bodies across India.
- **Local Directory**: Searchable directory of JCMA member units across Jeypore, Borigumma, Ambaguda, Rondapalli, Kotpad, Boipariguda, and nearby clusters. Supports filtering by area, sorting, card and table views, and Call/WhatsApp/Copy phone actions.
- **All India Directory**: Searchable national directory of cashew processors, exporters, traders, importers, brokers, and agents from the AICA Directory 2025, with State, Association, and individual Activity filters plus paginated card and table views.
- **Contact & Change Requests**: Public tab allowing visitors to request new member additions, corrections, or removals, queued for administrator review.
- **Hidden Admin Console (`/admin`)**:
  - Accessible directly at `/admin` (never linked on the public site), protected by Admin ID and scrypt-hashed password authentication with signed HttpOnly session cookies.
  - Export filtered or full Local and All India directories as styled **Excel (.xlsx)**, **CSV (.csv)**, and landscape **PDF (.pdf)** documents with structured columns, headers, margins, and page numbers.
  - Add, modify, and delete existing or new directory records in both Local and All India directories.
  - Review public change/add requests and approve/apply or reject them in one click.
  - Manage administrator accounts (create admins, remove admins with safety checks, and update password).

## Tech Stack

- **Frontend**: React 19, Vite 6, Lucide React
- **Exports**: `exceljs`, `jspdf`, `jspdf-autotable` (lazy-loaded on `/admin` export)
- **Backend / API**: Vercel Serverless Functions (`api/members.js`, `api/requests.js`, `api/auth.js`, `api/admins.js`)
- **Database**: Neon Serverless Postgres (`@neondatabase/serverless`) + browser IndexedDB cache

## Project Structure

```text
.
├── api/
│   ├── _lib/
│   │   ├── auth.js                   # Scrypt password hashing & HMAC cookie session guard
│   │   ├── db.js                     # Neon query helper and table bootstrap
│   │   ├── http.js                   # Shared HttpError and API controller wrapper
│   │   └── memberRepository.js       # Repository encapsulating local/national SQL queries
│   ├── admins.js                     # Authenticated admin user management API
│   ├── auth.js                       # Login, logout, first-time bootstrap, password API
│   ├── members.js                    # Public GET + admin-only POST/PUT/DELETE for members
│   └── requests.js                   # Public POST + admin-only review/apply for requests
├── public/
│   └── jcma-logo.png                 # Official JCMA circular emblem
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminDirectoryPanel.jsx
│   │   │   ├── AdminLogin.jsx
│   │   │   ├── AdminPortal.jsx
│   │   │   ├── AdminRequestsPanel.jsx
│   │   │   ├── AdminUsersPanel.jsx
│   │   │   └── MemberEditorModal.jsx
│   │   ├── ConfirmModal.jsx          # Accessible destructive-action confirmation modal
│   │   ├── ContactTab.jsx            # Public Contact & Change/Add Request form
│   │   ├── DirectoryView.jsx         # Shared search, filter, sort, and pagination shell
│   │   ├── HighlightText.jsx         # Search term highlighter
│   │   ├── HomeTab.jsx               # Home view and association overview
│   │   ├── MemberCard.jsx            # Reusable directory member card
│   │   ├── MemberFormFields.jsx      # Shared local/national member input fields
│   │   ├── MemberTable.jsx           # Reusable compact directory table
│   │   ├── NoticeModal.jsx           # Initial directory contribution notice modal
│   │   ├── PaginationBar.jsx         # Shared pagination navigation bar
│   │   └── PhoneActions.jsx          # Call, WhatsApp, and copy-to-clipboard actions
│   ├── db/
│   │   ├── adminApi.js               # Client helpers for /api/auth, /api/admins, /api/requests
│   │   └── directoryDb.js            # Directory API client & IndexedDB cache store
│   ├── hooks/
│   │   └── useDirectoryFilter.js     # Shared filtering, sorting, and pagination hook
│   ├── utils/
│   │   ├── directory.js              # Search matching, phone extraction, and lookup constants
│   │   └── exportDirectory.js        # Excel (.xlsx), CSV, and PDF exporters
│   ├── App.jsx                       # Routing (/ and /admin), navigation, and footer
│   ├── main.jsx                      # React entrypoint
│   └── styles.css                    # Design tokens and component styles
├── index.html
├── package.json
├── vercel.json                       # Vercel build and SPA routing rules
└── vite.config.js                    # Vite config and local /api/* dev middleware
```

## Local Development

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment variables**:

   Copy `.env.example` to `.env.local` and set your Neon Postgres connection string and session secret:

   ```bash
   cp .env.example .env.local
   ```

3. **Start the development server**:

   ```bash
   npm run dev
   ```

4. **Build for production**:

   ```bash
   npm run build
   ```

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import or deploy the project in Vercel.
3. Configure `DATABASE_URL` and `ADMIN_SESSION_SECRET` (plus optional `ADMIN_SETUP_KEY`) in Vercel Project Settings -> Environment Variables.
4. Visit `/admin` after deploying to create the first administrator account (once the first admin exists, initial setup is locked).

## Developer

Developed by **Sana Sreeraj**
- LinkedIn: https://www.linkedin.com/in/sana-sreeraj/
- Instagram: https://www.instagram.com/iamsanasreeraj/
