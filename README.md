# JCMA - Jeypore Cashew Manufacturers Association Directory

Web application for the Jeypore Cashew Manufacturers Association (JCMA) featuring an association overview alongside searchable Local (Jeypore & Koraput) and All India Cashew Directories.

## Features

- **Home Overview**: Association profile, regional cluster highlights in Koraput district, live member preview, and links to regional cashew bodies across India.
- **Local Directory**: Searchable directory of JCMA member units across Jeypore, Borigumma, Ambaguda, Rondapalli, Kotpad, Boipariguda, and nearby clusters. Supports filtering by area, sorting, card and table views, direct Call/WhatsApp/Copy phone actions, and adding new members.
- **All India Directory**: Searchable national directory of cashew processors, exporters, traders, importers, brokers, and agents from the AICA Directory 2025, with State, Association, and individual Activity filters plus paginated card and table views.
- **Instant Keyword & Phone Search**: Token-aware matching across company names, proprietors, addresses, PIN codes, activities, and normalized phone digits, with keyboard shortcut (`/`) focus.
- **Cloud Database with Offline Cache**: Backed by Neon Serverless Postgres via a Vercel serverless API (`/api/members`), with browser IndexedDB caching for offline resilience.

## Tech Stack

- **Frontend**: React 19, Vite 6, Lucide React
- **Backend / API**: Vercel Serverless Function (`/api/members.js`)
- **Database**: Neon Serverless Postgres (`@neondatabase/serverless`) + browser IndexedDB cache

## Project Structure

```text
.
├── api/
│   └── members.js              # Vercel serverless API reading/writing Neon Postgres
├── public/
│   └── jcma-logo.png           # Official JCMA circular emblem
├── src/
│   ├── components/
│   │   ├── AddMemberModal.jsx  # Modal form to add a new JCMA member
│   │   ├── DirectoryView.jsx   # Shared search, filter, sort, and pagination shell
│   │   ├── HighlightText.jsx   # Search term highlighter
│   │   ├── HomeTab.jsx         # Home view and association overview
│   │   ├── MemberCard.jsx      # Reusable directory member card
│   │   ├── MemberTable.jsx     # Reusable compact directory table
│   │   └── PhoneActions.jsx    # Call, WhatsApp, and copy-to-clipboard actions
│   ├── db/
│   │   └── directoryDb.js      # /api/members client with browser IndexedDB caching
│   ├── utils/
│   │   └── directory.js        # Search matching, phone extraction, and lookup constants
│   ├── App.jsx                 # Application layout, navigation, and footer
│   ├── main.jsx                # React entrypoint
│   └── styles.css              # Design tokens and component styles
├── index.html
├── package.json
├── vercel.json                 # Vercel build and SPA routing rules
└── vite.config.js              # Vite configuration and local /api/members dev middleware
```

## Local Development

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure environment variables**:

   Copy `.env.example` to `.env.local` and set your Neon Postgres connection string:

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
2. Import the repository in Vercel.
3. Add `DATABASE_URL` in Vercel Project Settings under Environment Variables.
4. Deploy. Vercel runs `npm run build`, serves `dist/`, and routes `/api/*` requests to `api/members.js`.

## Developer

Developed by **Sana Sreeraj**
- LinkedIn: https://www.linkedin.com/in/sana-sreeraj/
- Instagram: https://www.instagram.com/iamsanasreeraj/
