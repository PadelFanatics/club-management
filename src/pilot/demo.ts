import { createScoreState, type Booking, type AmericanoResult, type ReferralSettings, type ScoreState, type ReferralLedger } from './domain';

export const DEMO_CLUB_ID = 'chilli-pilot';
export const DEMO_DATE = '2026-12-16';
export const DEMO_NOW = '2026-12-16T09:00:00+07:00';
export const players = [
  { id: 'p1', name: 'Alex', band: 'Improving', external: '2.8', source: 'Example self-report' },
  { id: 'p2', name: 'Sam', band: 'Improving', external: '3.1', source: 'Example self-report' },
  { id: 'p3', name: 'Kim', band: 'Improving', external: '2.9', source: 'Example self-report' },
  { id: 'p4', name: 'Noor', band: 'Improving', external: '3.0', source: 'Example self-report' },
  { id: 'p5', name: 'Jamie', band: 'Improving', external: '3.2', source: 'Example self-report' },
  { id: 'p6', name: 'Maya', band: 'Improving', external: '2.7', source: 'Example self-report' },
  { id: 'p7', name: 'Lee', band: 'Improving', external: '3.0', source: 'Example self-report' },
  { id: 'p8', name: 'Taylor', band: 'Improving', external: '3.1', source: 'Example self-report' },
];
export const courts = [{ id: 'c1', name: 'Test court 1' }, { id: 'c2', name: 'Test court 2' }];
export const menu = [
  { id: 'water', name: 'Water', unitPriceMinor: 3000, category: 'Drinks' },
  { id: 'coffee', name: 'Iced coffee', unitPriceMinor: 7000, category: 'Drinks' },
  { id: 'juice', name: 'Fruit juice', unitPriceMinor: 6000, category: 'Drinks' },
  { id: 'toast', name: 'Toastie', unitPriceMinor: 12000, category: 'Food' },
];
export type DemoBooking = Booking & { label: string; checkedIn: boolean; origin: 'sample' | 'pilot' };
export type DemoOrder = {
  id: string;
  pickup: string;
  createdAt: string;
  status: 'new' | 'accepted' | 'preparing' | 'ready' | 'collected' | 'cancelled';
  lines: { productId: string; name: string; unitPriceMinor: number; quantity: number }[];
};
export type DemoState = {
  version: 1;
  bookings: DemoBooking[];
  orders: DemoOrder[];
  results: AmericanoResult[];
  settings: ReferralSettings;
  ledger: ReferralLedger;
  score: ScoreState;
  activity: { id: string; title: string; detail: string }[];
};

export const playerName = (id: string) => players.find(p => p.id === id)?.name ?? id;
export const courtName = (id: string) => courts.find(c => c.id === id)?.name ?? id;
export const money = (minor: number) => new Intl.NumberFormat('en-TH', { style: 'currency', currency: 'THB', maximumFractionDigits: 2 }).format(minor / 100);
export const localTime = (iso: string) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

// Fictional examples stay in a versioned review namespace, separate from live records.
export function initialState(): DemoState {
  return {
    version: 1,
    bookings: [
      { id: 'sample-b1', clubId: DEMO_CLUB_ID, courtId: 'c1', playerId: 'p1', startAt: `${DEMO_DATE}T16:00:00+07:00`, endAt: `${DEMO_DATE}T17:00:00+07:00`, status: 'confirmed', label: 'Alex · social four', checkedIn: false, origin: 'sample' },
      { id: 'sample-b2', clubId: DEMO_CLUB_ID, courtId: 'c2', playerId: 'p3', startAt: `${DEMO_DATE}T17:00:00+07:00`, endAt: `${DEMO_DATE}T18:00:00+07:00`, status: 'confirmed', label: 'Kim · evening game', checkedIn: true, origin: 'sample' },
      { id: 'sample-b3', clubId: DEMO_CLUB_ID, courtId: 'c1', playerId: 'p5', startAt: `${DEMO_DATE}T18:00:00+07:00`, endAt: `${DEMO_DATE}T19:30:00+07:00`, status: 'confirmed', label: 'Jamie · practice', checkedIn: false, origin: 'sample' },
    ],
    orders: [
      { id: 'TEST-101', pickup: 'Test court 2', createdAt: `${DEMO_DATE}T16:45:00+07:00`, status: 'new', lines: [{ productId: 'water', name: 'Water', unitPriceMinor: 3000, quantity: 4 }] },
      { id: 'TEST-102', pickup: 'Reception · Alex', createdAt: `${DEMO_DATE}T16:40:00+07:00`, status: 'preparing', lines: [{ productId: 'toast', name: 'Toastie', unitPriceMinor: 12000, quantity: 2 }] },
    ],
    results: [],
    settings: { playerClubEnabled: false, playerRateBps: 0, clubMemberEnabled: false, clubRateBps: 0 },
    ledger: { entries: [], receipts: [] },
    score: createScoreState(DEMO_CLUB_ID, 'practice-match'),
    activity: [{ id: 'created', title: 'Pilot workspace prepared', detail: 'Fictional records · 16 December 2026 · Asia/Bangkok' }],
  };
}
