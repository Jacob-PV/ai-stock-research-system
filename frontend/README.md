# AI Stock Research System - Frontend

Next.js 14 frontend for AI-powered stock research with multi-agent analysis.

## Quick Start

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Visit http://localhost:3000

## Features

- Dashboard with top trade candidates
- Candidates list with filtering/sorting
- Stock detail with 6-tab agent analysis  
- Paper trading portfolio tracker
- Responsive mobile-first design
- WCAG 2.1 AA accessible

## Tech Stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- TanStack React Query + Axios
- Recharts for visualizations
- Custom fonts: Merriweather, Source Sans 3, JetBrains Mono

## Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Pages

- `/` - Dashboard
- `/candidates` - Trade candidates list
- `/stock/[ticker]` - Stock detail + AI analysis
- `/trades` - Paper trading portfolio

## Build

```bash
npm run build
npm run start
```

For full documentation, see main project README.
