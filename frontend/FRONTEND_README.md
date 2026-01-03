# AI Stock Research System - Frontend

A professional Next.js 14 frontend for the AI-powered stock research platform with multi-agent analysis.

## Features

### 4 Main Pages

1. **Dashboard** (`/`)
   - Summary metrics (total candidates, average score, buy recommendations)
   - Top 6 trade candidates in grid layout
   - Quick overview of AI analysis

2. **Candidates List** (`/candidates`)
   - Sortable, filterable table of all analyzed stocks
   - Search by ticker or company name
   - Filter by decision type (Buy/Watchlist/Pass)
   - Responsive: Table on desktop, cards on mobile

3. **Stock Detail** (`/stock/[ticker]`)
   - Comprehensive 6-tab AI analysis
   - Price history chart (1 year)
   - Agent outputs: Overview, Valuation, Sentiment, Red Team, Fact Check, Trade Score
   - Sidebar with quick stats and CTA
   - Veto warning banner for rejected candidates

4. **Paper Trades** (`/trades`)
   - Performance metrics dashboard
   - Portfolio vs SPY comparison
   - Trades table with returns
   - Filter by status (All/Open/Closed)

### Design System

**Typography:**
- Display: Merriweather (headings) - Editorial authority
- Body: Source Sans 3 (text) - Clean readability
- Mono: JetBrains Mono (data/numbers) - Algorithmic precision

**Colors:**
- Primary: Cobalt Blue (#2563eb) - Trust and intelligence
- Success: Emerald Green (#059669) - Positive returns
- Warning: Amber (#d97706) - Caution
- Danger: Rose Red (#e11d48) - Negative returns

**Components:**
- Score Badges: 0-100 scale with color coding (70+ green, 50-69 yellow, <50 gray)
- Decision Badges: Buy/Watchlist/Pass indicators
- Agent Output Panels: Structured layouts for AI analysis
- Charts: Recharts for price history and radar charts

### Accessibility (WCAG 2.1 AA)

- Keyboard navigation support
- Screen reader optimized
- Focus indicators (2px blue ring)
- Color contrast: 4.5:1 minimum for text
- Semantic HTML structure
- ARIA labels on interactive elements
- Touch targets: 48x48px minimum on mobile

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** shadcn/ui (Radix UI primitives)
- **State Management:** TanStack React Query
- **Charts:** Recharts
- **Icons:** Lucide React
- **HTTP Client:** Axios
- **Date Formatting:** date-fns

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Backend API running at `http://localhost:8000`

### Installation

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Configure environment:
```bash
# Copy example env file
cp .env.local.example .env.local

# Edit .env.local if needed
NEXT_PUBLIC_API_URL=http://localhost:8000
```

3. Run development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm run start
```

## Project Structure

```
frontend/
├── app/                      # Next.js 14 App Router
│   ├── layout.tsx           # Root layout with fonts & providers
│   ├── page.tsx             # Dashboard page
│   ├── globals.css          # Global styles & CSS variables
│   ├── providers.tsx        # React Query provider
│   ├── candidates/
│   │   └── page.tsx         # Candidates list page
│   ├── stock/
│   │   └── [ticker]/
│   │       └── page.tsx     # Stock detail page (6 tabs)
│   └── trades/
│       └── page.tsx         # Paper trades page
│
├── components/              # React components
│   ├── ui/                  # shadcn/ui primitives
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   └── toast.tsx
│   │
│   ├── AddTradeModal.tsx    # Paper trade creation modal
│   ├── AgentOutputPanel.tsx # Wrapper for agent analysis
│   ├── CandidateCard.tsx    # Stock candidate card
│   ├── DecisionBadge.tsx    # Buy/Watchlist/Pass badge
│   ├── EmptyState.tsx       # Empty state messages
│   ├── ErrorBanner.tsx      # Error display
│   ├── Header.tsx           # Navigation header
│   ├── LoadingSkeleton.tsx  # Loading states
│   ├── ScoreBadge.tsx       # Trade score 0-100 badge
│   ├── StockPriceChart.tsx  # 1-year price history
│   └── TradeScoreChart.tsx  # Radar chart for agent scores
│
├── lib/
│   ├── api-client.ts        # API client (axios)
│   └── utils.ts             # Utility functions
│
├── types/
│   └── index.ts             # TypeScript type definitions
│
└── hooks/
    └── use-toast.ts         # Toast notification hook
```

## API Integration

The frontend connects to the FastAPI backend at `http://localhost:8000`:

**Endpoints:**
- `GET /api/candidates` - List trade candidates (with filters)
- `GET /api/candidates/{ticker}` - Get candidate detail with all agent outputs
- `GET /api/trades/paper` - List paper trades
- `POST /api/trades/paper` - Create paper trade
- `GET /api/trades/performance` - Get portfolio performance metrics

**API Client:** `lib/api-client.ts`

All API calls use TanStack React Query for:
- Automatic caching
- Background refetching
- Loading states
- Error handling

## Key Features

### Responsive Design

- **Mobile (<640px):** Stacked cards, hamburger menu, 48px touch targets
- **Tablet (640-1024px):** Hybrid layouts, collapsible sidebar
- **Desktop (1024px+):** Full tables, sticky sidebar, all features

### Real-time Updates

- React Query auto-refetches on window focus
- Optimistic updates for paper trades
- Loading skeletons during data fetch

### Error Handling

- Graceful API error messages
- Retry functionality
- Empty states with guidance
- Fact-checker veto warnings

### Performance

- Next.js 14 App Router for optimal performance
- Static generation where possible
- Code splitting by route
- Optimized bundle sizes:
  - Dashboard: 144 KB
  - Candidates: 149 KB
  - Stock Detail: 266 KB (includes charts)
  - Trades: 147 KB

## Development

### Adding a New Page

1. Create `app/your-page/page.tsx`
2. Add navigation link in `components/Header.tsx`
3. Define TypeScript types in `types/index.ts`
4. Create API client functions in `lib/api-client.ts`

### Adding a New Component

1. Create component in `components/YourComponent.tsx`
2. Use shadcn/ui primitives from `components/ui/`
3. Follow naming: PascalCase for components
4. Export as named export

### Code Style

- TypeScript strict mode enabled
- ESLint configured with Next.js rules
- Tailwind CSS for styling
- No `any` types (use `unknown` or proper types)
- Escape special characters in JSX (`&apos;` for apostrophes)

## Accessibility Checklist

- [x] Keyboard navigation (Tab, Arrow keys, Enter)
- [x] Focus indicators (2px blue ring)
- [x] Screen reader labels (ARIA)
- [x] Color contrast (4.5:1 for text, 3:1 for UI)
- [x] Semantic HTML (header, main, nav)
- [x] Touch targets (48x48px mobile)
- [x] Form validation with inline errors
- [x] Skip to main content link
- [x] Charts with text alternatives

## Browser Support

- Chrome/Edge (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Mobile browsers (iOS Safari, Chrome Android)

## Troubleshooting

**Build errors:**
- Check TypeScript types match backend responses
- Verify all imports are correct
- Run `npm run lint` to catch issues

**API connection fails:**
- Verify backend is running at `http://localhost:8000`
- Check `.env.local` has correct `NEXT_PUBLIC_API_URL`
- Check browser console for CORS errors

**Charts not rendering:**
- Recharts requires client-side rendering
- Ensure `'use client'` directive at top of file
- Check data format matches chart expectations

## License

Part of the AI Stock Research System project.
