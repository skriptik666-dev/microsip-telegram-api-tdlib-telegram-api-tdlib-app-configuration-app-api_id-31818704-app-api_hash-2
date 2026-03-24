# Active Context: TeleVoice — Telegram Softphone (MicroSIP Clone)

## Current State

**App Status**: ✅ Built and production-ready

TeleVoice is a MicroSIP-style VoIP softphone that uses Telegram TDLib (via `tdl` + `prebuilt-tdlib`) to make and receive calls over the internet using Telegram's infrastructure. API credentials: App ID `31818704`, hash `2e12474990ebaa58d90323e14a403c8f`.

## Recently Completed

- [x] Base Next.js 16 setup with App Router
- [x] TypeScript configuration with strict mode
- [x] Tailwind CSS 4 integration
- [x] ESLint configuration
- [x] Installed `tdl` and `prebuilt-tdlib` for TDLib integration
- [x] Built `src/lib/telegram-client.ts` — TDLib singleton with auth, contacts, call functions
- [x] Built API routes: `/api/telegram/auth`, `/api/telegram/contacts`, `/api/telegram/call`
- [x] Built UI components: StatusBar, MenuBar, DialPad, ActiveCallView, ContactsList, CallHistory, AuthPanel, AddContactModal
- [x] Built main page `src/app/page.tsx` — full MicroSIP-style softphone UI
- [x] Configured `next.config.ts` with `serverExternalPackages` for native addons
- [x] Production build passes ✅

## Current Structure

| File/Directory | Purpose | Status |
|----------------|---------|--------|
| `src/app/page.tsx` | Main softphone UI (client component) | ✅ |
| `src/app/layout.tsx` | Root layout | ✅ |
| `src/app/globals.css` | Dark MicroSIP-style CSS | ✅ |
| `src/lib/telegram-client.ts` | TDLib client singleton (server-only) | ✅ |
| `src/app/api/telegram/auth/` | Auth flow (phone→code→password→ready) | ✅ |
| `src/app/api/telegram/contacts/` | Get/search/import contacts | ✅ |
| `src/app/api/telegram/call/` | Dial/accept/hangup + call state polling | ✅ |
| `src/components/ui/StatusBar.tsx` | Online/Offline indicator + current user | ✅ |
| `src/components/ui/MenuBar.tsx` | Windows-style menu bar | ✅ |
| `src/components/ui/DialPad.tsx` | 12-key dialpad + number input | ✅ |
| `src/components/ui/ActiveCallView.tsx` | In-call UI with timer, mute, hangup | ✅ |
| `src/components/ui/ContactsList.tsx` | Contacts list with call button | ✅ |
| `src/components/ui/CallHistory.tsx` | Recent/missed call log | ✅ |
| `src/components/ui/AuthPanel.tsx` | Phone→code→password login flow | ✅ |
| `src/components/ui/AddContactModal.tsx` | Import contact by phone number | ✅ |
| `.kilocode/` | AI context & recipes | ✅ |

## Architecture

- **Frontend**: React client components, polling `/api/telegram/call` every 1.5s for live call state
- **Backend**: Next.js API routes using TDLib via `tdl` (Node native addon). TDLib client is a server-side singleton
- **Calls**: `createCall` → poll `updateCall` via TDLib events → `acceptCall` / `discardCall`
- **Auth**: Manual TDLib auth flow (no `client.login()`) — `setAuthenticationPhoneNumber` → `checkAuthenticationCode` → optional `checkAuthenticationPassword`
- **Contacts**: `getContacts` + `searchContacts` + `importContacts` for phone-based lookup

## Current Focus

App is fully built. To use: authenticate with Telegram phone number, then dial any phone number registered on Telegram.

## Quick Start Guide

### To add a new page:

Create a file at `src/app/[route]/page.tsx`:
```tsx
export default function NewPage() {
  return <div>New page content</div>;
}
```

### To add components:

Create `src/components/` directory and add components:
```tsx
// src/components/ui/Button.tsx
export function Button({ children }: { children: React.ReactNode }) {
  return <button className="px-4 py-2 bg-blue-600 text-white rounded">{children}</button>;
}
```

### To add a database:

Follow `.kilocode/recipes/add-database.md`

### To add API routes:

Create `src/app/api/[route]/route.ts`:
```tsx
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Hello" });
}
```

## Available Recipes

| Recipe | File | Use Case |
|--------|------|----------|
| Add Database | `.kilocode/recipes/add-database.md` | Data persistence with Drizzle + SQLite |

## Pending Improvements

- [ ] Add more recipes (auth, email, etc.)
- [ ] Add example components
- [ ] Add testing setup recipe

## Session History

| Date | Changes |
|------|---------|
| Initial | Template created with base setup |
