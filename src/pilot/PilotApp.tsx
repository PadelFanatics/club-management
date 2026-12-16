import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight,
  HelpCircle, ClipboardList, Clock3, Coffee, Download, ExternalLink,
  LayoutDashboard, Link2, Menu, Plus, Radio, RefreshCw, Settings2,
  ShieldCheck, Trophy, Users, Watch, X,
} from 'lucide-react';
import {
  americanoStandings, applyReferralEvent, checkBooking, generateAmericano, importWatchLog,
  orderTotal, transitionOrder, transitionResult,
  type AmericanoResult,
} from './domain';
import {
  courts, courtName, DEMO_CLUB_ID, DEMO_DATE, DEMO_NOW, initialState, localTime,
  menu, money, playerName, players, type DemoOrder, type DemoState,
} from './demo';

type Section = 'overview' | 'bookings' | 'orders' | 'americano' | 'players' | 'referrals' | 'connections';
const STORE_KEY = 'padel-fanatics:chilli-review:2026-12-16:v1';
const sections: { id: Section; label: string; icon: typeof Users }[] = [
  { id: 'overview', label: 'Club overview', icon: LayoutDashboard },
  { id: 'bookings', label: 'Court bookings', icon: CalendarDays },
  { id: 'orders', label: 'Food & drinks', icon: Coffee },
  { id: 'americano', label: 'Americano', icon: Trophy },
  { id: 'players', label: 'Players & scores', icon: Users },
  { id: 'referrals', label: 'Referrals', icon: Link2 },
  { id: 'connections', label: 'Connections', icon: Settings2 },
];
const orderFlow: DemoOrder['status'][] = ['new', 'accepted', 'preparing', 'ready', 'collected'];

function loadReview(): DemoState {
  try {
    const stored = localStorage.getItem(STORE_KEY);
    if (stored) {
      const candidate = JSON.parse(stored) as DemoState;
      if (candidate.version === 1 && Array.isArray(candidate.bookings) && Array.isArray(candidate.orders) && Array.isArray(candidate.results) && candidate.settings && Array.isArray(candidate.ledger?.entries) && Array.isArray(candidate.ledger?.receipts) && candidate.score?.rallyLog !== undefined && Array.isArray(candidate.activity)) return candidate;
    }
  } catch { /* Storage may be unavailable in a file preview. */ }
  return initialState();
}
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const statusName = (status: string) => status.replace(/_/g, ' ').replace(/^./, char => char.toUpperCase());

function Badge({ children, tone = 'quiet' }: { children: ReactNode; tone?: 'quiet' | 'green' | 'amber' | 'red' }) {
  return <span className={`pf-badge ${tone}`}>{children}</span>;
}
function Toggle({ checked, onChange, label, detail }: { checked: boolean; onChange: (value: boolean) => void; label: string; detail: string }) {
  return <div className="pf-toggle-row"><div><strong>{label}</strong><p>{detail}</p></div><button type="button" className={`pf-toggle ${checked ? 'on' : ''}`} role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button></div>;
}
function Empty({ children }: { children: ReactNode }) { return <div className="pf-empty"><HelpCircle size={20} /><p>{children}</p></div>; }

export function PilotApp() {
  const [section, setSection] = useState<Section>('overview');
  const [state, setState] = useState<DemoState>(loadReview);
  const [notice, setNotice] = useState<{ message: string; error: boolean } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [storageReady, setStorageReady] = useState(true);
  const [round, setRound] = useState(1);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<Record<string, number>>({});
  const [pickup, setPickup] = useState('Test court 1');
  const [saleId, setSaleId] = useState('TEST-SALE-001');
  const [testSale, setTestSale] = useState('2000');
  const [watchLog, setWatchLog] = useState('00110100');
  const [testKind, setTestKind] = useState<'club_subscription' | 'member_earning'>('club_subscription');
  const [resetOpen, setResetOpen] = useState(false);
  const schedule = useMemo(() => generateAmericano(players.map(p => p.id), courts.map(c => c.id), 'chilli-demo'), []);
  const standings = useMemo(() => americanoStandings(players.map(p => p.id), schedule, state.results, 24), [schedule, state.results]);
  const activeBookings = state.bookings.filter(b => b.status !== 'cancelled');
  const activeOrders = state.orders.filter(o => !['collected', 'cancelled'].includes(o.status));
  const confirmed = state.results.filter(r => r.status === 'confirmed').length;
  const selected = sections.find(s => s.id === section)!;

  useEffect(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); setStorageReady(true); }
    catch { setStorageReady(false); }
  }, [state]);

  function report(message: string, error = false) { setNotice({ message, error }); }
  function record(title: string, detail: string, update: (current: DemoState) => DemoState) {
    setState(current => {
      const updated = update(current);
      return { ...updated, activity: [{ id: uid(), title, detail }, ...updated.activity].slice(0, 30) };
    });
  }
  function go(next: Section) { setSection(next); setMenuOpen(false); setNotice(null); }
  function downloadReview() {
    const blob = new Blob([JSON.stringify({ ...state, notice: 'Fictional review data. No live payments, bookings, ratings or account changes.' }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'Chilli-Pilot-Test-Data.json'; anchor.click(); URL.revokeObjectURL(url);
    report('The sample records have been exported.');
  }
  function createBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const startAt = `${data.get('date')}T${data.get('time')}:00+07:00`;
    const startTime = new Date(startAt).getTime();
    const duration = Number(data.get('duration'));
    if (!Number.isFinite(startTime) || ![60, 90, 120].includes(duration)) return report('Choose a valid date, time and duration.', true);
    const endAt = new Date(startTime + duration * 60_000).toISOString();
    const playerId = String(data.get('player'));
    const booking = { id: uid(), clubId: DEMO_CLUB_ID, courtId: String(data.get('court')), playerId, startAt, endAt, status: 'confirmed' as const, label: `${playerName(playerId)} · test booking`, checkedIn: false, origin: 'pilot' as const };
    const result = checkBooking(booking, state.bookings, DEMO_NOW);
    if (!result.ok) return report(result.error ?? 'This court is already booked during that time. Choose another time or court.', true);
    record('Test booking added', `${courtName(booking.courtId)} · ${localTime(startAt)}–${localTime(endAt)}`, current => ({ ...current, bookings: [...current.bookings, booking] }));
    report(`Test booking added for ${playerName(playerId)}. The live club calendar has no change.`);
  }
  function orderAction(id: string, next: DemoOrder['status']) {
    const order = state.orders.find(o => o.id === id); if (!order) return;
    try { transitionOrder(order.status, next); }
    catch (error) { return report(error instanceof Error ? error.message : 'That order step is not available.', true); }
    record(`Order ${statusName(next).toLowerCase()}`, id, current => ({ ...current, orders: current.orders.map(o => o.id === id ? { ...o, status: next } : o) }));
    report(`${id}: ${statusName(next)}.`);
  }
  function placeOrder() {
    const lines = menu.filter(item => cart[item.id] > 0).map(item => ({ productId: item.id, name: item.name, unitPriceMinor: item.unitPriceMinor, quantity: cart[item.id] }));
    if (!lines.length) return report('Add at least one item to the order.', true);
    if (!pickup.trim()) return report('Add a collection point or court.', true);
    const order: DemoOrder = { id: `TEST-${uid().toUpperCase()}`, pickup: pickup.trim(), createdAt: new Date().toISOString(), status: 'new', lines };
    record('Test order placed', `${lines.reduce((sum, l) => sum + l.quantity, 0)} items · ${money(orderTotal(lines))}`, current => ({ ...current, orders: [...current.orders, order] }));
    setCart({}); report('Test order is in the preparation queue. No payment was taken.');
  }
  function saveScore(matchId: string) {
    const scoreA = Number(scores[matchId] ?? 12);
    if (!Number.isInteger(scoreA) || scoreA < 0 || scoreA > 24) return report('Team A points must be a whole number from 0 to 24.', true);
    const existing = state.results.find(result => result.matchId === matchId);
    if (existing?.status === 'confirmed') return report('Dispute the confirmed result before changing its score.', true);
    const result: AmericanoResult = existing
      ? transitionResult({ ...existing, scoreA, scoreB: 24 - scoreA }, 'provisional', 24)
      : { matchId, scoreA, scoreB: 24 - scoreA, status: 'provisional' };
    record('Result awaiting confirmation', `${scoreA}–${24 - scoreA}`, current => ({ ...current, results: [...current.results.filter(r => r.matchId !== matchId), result] }));
    report('Result saved for review. The table changes after confirmation.');
  }
  function confirmScore(matchId: string, status: 'confirmed' | 'disputed') {
    const existing = state.results.find(r => r.matchId === matchId);
    if (!existing) return;
    let changed: AmericanoResult;
    try { changed = transitionResult(existing, status, 24); }
    catch (error) { return report(error instanceof Error ? error.message : 'Review this result before confirmation.', true); }
    record(status === 'confirmed' ? 'Result confirmed in test' : 'Result marked disputed', matchId, current => ({ ...current, results: current.results.map(r => r.matchId === matchId ? changed : r) }));
    report(status === 'confirmed' ? 'The confirmed test result now counts in this event table.' : 'The disputed result is excluded from the event table.');
  }
  function previewCommission() {
    const gross = Math.round(Number(testSale) * 100);
    if (!saleId.trim() || !Number.isSafeInteger(gross) || gross <= 0) return report('Enter a sale reference and a positive amount.', true);
    try {
      const result = applyReferralEvent(state.ledger, { id: saleId.trim(), kind: testKind, status: 'settled', eligibleNetMinor: gross, currency: 'THB', playerId: 'example-player', payerId: 'example-buyer', referredClubId: 'example-new-club', sponsorClubId: DEMO_CLUB_ID }, state.settings);
      if (result.duplicate) return report('This test event is already recorded. It cannot create another commission.', true);
      record('Commission example evaluated', `${saleId} · ${result.added.length} example entries`, current => ({ ...current, ledger: result.ledger }));
      report(result.added.length ? 'Example entries recorded. No real entitlement or payout was created.' : 'No commission is due under these test settings. The event is recorded to prevent a later duplicate.');
    } catch (error) { report(error instanceof Error ? error.message : 'Check the example commission inputs.', true); }
  }
  function reverseCommission() {
    const receipt = state.ledger.receipts.find(r => r.event.id === saleId.trim() && r.event.status === 'settled');
    if (!receipt) return report('Record this test event before reversing it.', true);
    try {
      const result = applyReferralEvent(state.ledger, { ...receipt.event, status: 'refunded' }, receipt.settings);
      if (result.duplicate) return report('This refund is already recorded. No second reversal was added.');
      record('Test refund reversal recorded', saleId.trim(), current => ({ ...current, ledger: result.ledger }));
      report('The example entries have matching reversals. The original history remains visible.');
    } catch (error) { report(error instanceof Error ? error.message : 'Check this test refund.', true); }
  }
  function previewWatchImport() {
    if (!/^[01]+$/.test(watchLog)) return report('Use a non-empty rally log containing only 0 and 1.', true);
    try {
      const result = importWatchLog(state.score, { deviceId: 'test-watch', sessionId: 'practice-session', rallyLog: watchLog, recordedAt: new Date().toISOString() });
      if (!result.added) return report(`All ${result.duplicates} rally events are already loaded. Nothing was counted twice.`);
      record('Example watch log imported', `${result.added} new rallies · revision ${result.state.revision}`, current => ({ ...current, score: result.state }));
      report(`${result.added} example rallies loaded, ${result.duplicates} duplicates skipped. This remains a provisional score.`);
    } catch (error) { report(error instanceof Error ? error.message : 'Review this log before import.', true); }
  }

  return <div className="pf-app">
    <aside className={`pf-sidebar ${menuOpen ? 'is-open' : ''}`}>
      <a className="pf-brand" href="#overview" onClick={event => { event.preventDefault(); go('overview'); }}><span className="pf-mark">PF<span /></span><span>PADEL FANATICS<small>CLUB OPERATIONS</small></span></a>
      <div className="pf-club"><span className="pf-club-icon">C</span><div><strong>Chilli pilot</strong><small>Planned for Rob Agency</small></div><span className="pf-dot" /></div>
      <p className="pf-nav-label">WORKSPACE</p>
      <nav aria-label="Club sections">{sections.map(item => <button key={item.id} className={section === item.id ? 'active' : ''} onClick={() => go(item.id)} aria-current={section === item.id ? 'page' : undefined}><item.icon size={18} /><span>{item.label}</span>{item.id === 'orders' && <b>{activeOrders.length}</b>}</button>)}</nav>
      <div className="pf-sidebar-note"><ShieldCheck size={21} /><strong>One club. One operating view.</strong><p>Bookings, players, service and results, connected step by step.</p><span>WEEK ONE · 16–22 DEC</span></div>
      <div className="pf-profile"><span>R</span><div><strong>Rob</strong><small>Pilot review</small></div><Badge>Owner view</Badge></div>
    </aside>
    {menuOpen && <button className="pf-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <main className="pf-main">
      <header className="pf-topbar"><div className="pf-breadcrumb"><button className="pf-mobile-menu pf-icon-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={22} /></button><span>Chilli pilot</span><ChevronRight size={14} /><strong>{selected.label}</strong></div><div className="pf-top-actions"><span><Clock3 size={14} /> Bangkok · UTC+7</span><button className="pf-button ghost" onClick={downloadReview}><Download size={15} />Export test data</button></div></header>
      <div className="pf-review-strip"><span><span className="pf-pulse" />PILOT REVIEW</span><p>Fictional records. {storageReady ? 'Changes save on this device.' : 'This browser cannot save changes.'} Live connections are pending.</p><button onClick={() => go('connections')}>Connection status <ArrowRight size={14} /></button></div>
      <div className="pf-content">
        <div className="pf-heading"><div><div className="pf-eyebrow">CHILLI PADEL · FIRST CLUB PILOT</div><h1>{section === 'overview' ? 'A good day at the club.' : selected.label}</h1><p>{({ overview: 'The desk, the courts, and the next game. All in one place.', bookings: 'Try the booking flow on a separate test calendar.', orders: 'From an order at the court to collection at the counter.', americano: 'Eight players. Two courts. Seven rounds. Every partner once.', players: 'One player identity, with each score and rating kept in context.', referrals: 'Reward a club introduction. Let clubs choose their own member share.', connections: 'A clear record of what is ready and what still needs connection.' })[section]}</p></div><Badge tone="amber">Build 01 · test data</Badge></div>
        {notice && <div role={notice.error ? 'alert' : 'status'} className={`pf-notice ${notice.error ? 'error' : ''}`}><span>{notice.error ? <HelpCircle size={18} /> : <CheckCircle2 size={18} />}{notice.message}</span><button aria-label="Dismiss notice" onClick={() => setNotice(null)}><X size={16} /></button></div>}

        {section === 'overview' && <>
          <div className="pf-stats">
            {[{ label: 'Test bookings', value: activeBookings.length, note: `${state.bookings.filter(b => b.checkedIn && b.status !== 'cancelled').length} checked in`, icon: CalendarDays }, { label: 'In the service queue', value: activeOrders.length, note: `${state.orders.filter(o => o.status === 'ready').length} ready to collect`, icon: Coffee }, { label: 'Americano roster', value: players.length, note: '2 test courts · 7 rounds', icon: Users }, { label: 'Confirmed results', value: `${confirmed}/14`, note: 'Only confirmed scores count', icon: Trophy }].map(card => <div className="pf-stat" key={card.label}><div><span>{card.label}</span><card.icon size={18} /></div><strong>{card.value}</strong><small>{card.note}</small></div>)}
          </div>
          <div className="pf-overview-grid"><section className="pf-card"><div className="pf-card-heading"><div><h2>The court desk</h2><p>Sample day · Wednesday, 16 December</p></div><button className="pf-link" onClick={() => go('bookings')}>View bookings <ArrowRight size={15} /></button></div><div className="pf-timeline-header"><span>COURT</span><span>16:00</span><span>17:00</span><span>18:00</span><span>19:00</span></div>{courts.map(court => <div className="pf-court-line" key={court.id}><strong>{court.name}</strong><div className="pf-track">{activeBookings.filter(b => b.courtId === court.id && b.startAt.startsWith(DEMO_DATE)).map(booking => { const start = new Date(booking.startAt); const minutes = start.getUTCHours() * 60 + start.getUTCMinutes() + 420 - 960; const length = (new Date(booking.endAt).getTime() - start.getTime()) / 60000; if (minutes < 0 || minutes >= 240) return null; return <button key={booking.id} className="pf-court-block" onClick={() => go('bookings')} style={{ left: `${minutes / 2.4}%`, width: `${Math.min(length, 240 - minutes) / 2.4}%` }} title={`${booking.label} · ${localTime(booking.startAt)}`}><b>{playerName(booking.playerId)}</b><small>{localTime(booking.startAt)}</small></button>; })}</div></div>)}<div className="pf-card-foot"><span className="pf-legend-dot" />Confirmed test reservation<span>Existing club bookings stay with the club provider</span></div></section>
            <section className="pf-event-card"><div className="pf-eyebrow">ON COURT</div><Trophy className="pf-event-trophy" size={60} /><h2>The first<br />Americano.</h2><p>A complete rotation for the pilot group, with review before results count.</p><div className="pf-event-counts"><span><b>8</b> players</span><span><b>7</b> rounds</span><span><b>24</b> points</span></div><button className="pf-button light" onClick={() => go('americano')}>Open event desk <ArrowRight size={16} /></button></section>
          </div>
          <div className="pf-two-col"><section className="pf-card"><div className="pf-card-heading"><div><h2>Service queue</h2><p>Keep the next handoff visible.</p></div><Coffee size={20} /></div>{activeOrders.length ? activeOrders.slice(0, 4).map(order => <button className="pf-list-row pf-row-button" key={order.id} onClick={() => go('orders')}><span className="pf-square-icon"><Coffee size={18} /></span><span><strong>{order.pickup}</strong><small>{order.lines.map(l => `${l.quantity} × ${l.name}`).join(' · ')}</small></span><Badge tone={order.status === 'ready' ? 'green' : 'amber'}>{statusName(order.status)}</Badge></button>) : <Empty>The test service queue is clear.</Empty>}</section><section className="pf-card"><div className="pf-card-heading"><div><h2>Recent activity</h2><p>A trace of changes in this review.</p></div><ClipboardList size={20} /></div><div className="pf-activity">{state.activity.slice(0, 5).map(item => <div key={item.id}><span /><p><strong>{item.title}</strong><small>{item.detail}</small></p></div>)}</div></section></div>
          <div className="pf-next"><div><span className="pf-eyebrow">NEXT TO CONNECT</span><h3>Rob’s ScaleGG account → one private club workspace.</h3><p>AppBuilder for custom operations. ScalePay, MailBaser and Courses.gg for the shared services.</p></div><button className="pf-button" onClick={() => go('connections')}>See the setup <ArrowRight size={16} /></button></div>
        </>}

        {section === 'bookings' && <>
          <div className="pf-callout"><ShieldCheck size={20} /><p><strong>One official booking calendar.</strong> Chilli’s live app and Playtomic remain the booking routes during this review. These reservations are sample records.</p><a href="https://chillipadelthailand.com/book" target="_blank" rel="noreferrer">Club booking page <ExternalLink size={14} /></a></div>
          <section className="pf-card"><div className="pf-card-heading"><div><h2>Add a test reservation</h2><p>Overlapping reservations on the same court are rejected.</p></div><CalendarDays size={20} /></div><form className="pf-booking-form" onSubmit={createBooking}><label>Player<select name="player">{players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Court<select name="court">{courts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Date<input type="date" name="date" defaultValue={DEMO_DATE} required /></label><label>Start · Bangkok<input type="time" name="time" defaultValue="17:00" required /></label><label>Duration<select name="duration"><option value="60">60 minutes</option><option value="90">90 minutes</option><option value="120">120 minutes</option></select></label><button className="pf-button" type="submit"><Plus size={17} />Add test booking</button></form></section>
          <section className="pf-card"><div className="pf-card-heading"><div><h2>Desk roster</h2><p>Check-in, court and booking state at a glance.</p></div><Badge>{activeBookings.length} active</Badge></div><div className="pf-table-scroll"><table><thead><tr><th>PLAYER / GROUP</th><th>COURT</th><th>DATE · BANGKOK</th><th>TIME</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{[...state.bookings].sort((a, b) => a.startAt.localeCompare(b.startAt)).map(booking => <tr key={booking.id}><td><strong>{booking.label}</strong><small>{booking.origin === 'sample' ? 'Seed example' : 'Added in review'}</small></td><td>{courtName(booking.courtId)}</td><td>{new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short' }).format(new Date(booking.startAt))}</td><td>{localTime(booking.startAt)}–{localTime(booking.endAt)}</td><td><Badge tone={booking.status === 'cancelled' ? 'quiet' : 'green'}>{booking.status === 'cancelled' ? 'Cancelled' : booking.checkedIn ? 'Checked in' : 'Confirmed'}</Badge></td><td>{booking.status !== 'cancelled' && <div className="pf-row-actions">{!booking.checkedIn && <button className="pf-button small secondary" onClick={() => record('Player checked in', booking.label, current => ({ ...current, bookings: current.bookings.map(b => b.id === booking.id ? { ...b, checkedIn: true } : b) }))}>Check in</button>}<button className="pf-text-button" onClick={() => record('Test booking cancelled', booking.label, current => ({ ...current, bookings: current.bookings.map(b => b.id === booking.id ? { ...b, status: 'cancelled' } : b) }))}>Cancel test</button></div>}</td></tr>)}</tbody></table></div></section>
        </>}

        {section === 'orders' && <div className="pf-order-layout"><section className="pf-card"><div className="pf-card-heading"><div><h2>A small first menu</h2><p>Example items and prices, awaiting the club’s menu.</p></div><Badge>THB</Badge></div><div className="pf-menu-items">{menu.map(item => <div className="pf-menu-item" key={item.id}><span className="pf-square-icon"><Coffee size={19} /></span><div><strong>{item.name}</strong><small>{money(item.unitPriceMinor)} · sample price</small></div><div className="pf-quantity"><button aria-label={`Remove ${item.name}`} disabled={!cart[item.id]} onClick={() => setCart(current => ({ ...current, [item.id]: Math.max(0, (current[item.id] ?? 0) - 1) }))}>−</button><span>{cart[item.id] ?? 0}</span><button aria-label={`Add ${item.name}`} onClick={() => setCart(current => ({ ...current, [item.id]: Math.min(20, (current[item.id] ?? 0) + 1) }))}>+</button></div></div>)}</div><div className="pf-order-bottom"><label>Collection point / court<input value={pickup} maxLength={80} onChange={event => setPickup(event.target.value)} /></label><div className="pf-order-total"><span>Example total</span><strong>{money(menu.reduce((sum, item) => sum + item.unitPriceMinor * (cart[item.id] ?? 0), 0))}</strong></div><button className="pf-button full" onClick={placeOrder}>Place test order <ArrowRight size={16} /></button><small>No checkout or payment is connected.</small></div></section><div><div className="pf-queue-heading"><h2>Preparation queue</h2><Badge tone="amber">{activeOrders.length} open</Badge></div><div className="pf-order-cards">{[...state.orders].reverse().map(order => <article className={`pf-order-card ${order.status === 'collected' || order.status === 'cancelled' ? 'closed' : ''}`} key={order.id}><header><div><small>{order.id}</small><h3>{order.pickup}</h3></div><Badge tone={order.status === 'ready' || order.status === 'collected' ? 'green' : 'quiet'}>{statusName(order.status)}</Badge></header><ul>{order.lines.map(line => <li key={line.productId}><b>{line.quantity} × {line.name}</b><span>{money(line.unitPriceMinor * line.quantity)}</span></li>)}</ul><footer><strong>{money(orderTotal(order.lines))}</strong><div>{orderFlow.includes(order.status) && orderFlow.indexOf(order.status) < orderFlow.length - 1 && <button className="pf-button small" onClick={() => orderAction(order.id, orderFlow[orderFlow.indexOf(order.status) + 1])}>{({ new: 'Accept', accepted: 'Start prep', preparing: 'Mark ready', ready: 'Collected', collected: '', cancelled: '' })[order.status]}<ArrowRight size={14} /></button>}{['new', 'accepted'].includes(order.status) && <button className="pf-text-button" onClick={() => orderAction(order.id, 'cancelled')}>Cancel test</button>}</div></footer></article>)}</div></div></div>}

        {section === 'americano' && <>
          <div className="pf-event-summary"><div><Badge tone="green">Full test roster</Badge><h2>Chilli social Americano</h2><p>Fixed total: 24 points per match. Event standings stay separate from player ratings.</p></div><div className="pf-player-chips">{players.map(p => <span key={p.id}><b>{p.name[0]}</b>{p.name}</span>)}</div></div>
          <div className="pf-competition-layout"><div><div className="pf-round-control"><div><span className="pf-eyebrow">ROTATION</span><h2>Round {round} <small>of 7</small></h2></div><div><button className="pf-icon-button" disabled={round === 1} aria-label="Previous round" onClick={() => setRound(r => r - 1)}><ChevronLeft size={20} /></button><button className="pf-icon-button" disabled={round === 7} aria-label="Next round" onClick={() => setRound(r => r + 1)}><ChevronRight size={20} /></button></div></div>{schedule.filter(match => match.round === round).map(match => { const result = state.results.find(r => r.matchId === match.id); return <section className="pf-match-card" key={match.id}><header><strong>{courtName(match.courtId)}</strong><Badge tone={result?.status === 'confirmed' ? 'green' : result?.status === 'disputed' ? 'red' : 'quiet'}>{result ? statusName(result.status) : 'Ready to play'}</Badge></header><div className="pf-match-teams"><div><small>TEAM A</small><strong>{match.teamA.map(playerName).join(' + ')}</strong><b>{result?.scoreA ?? '—'}</b></div><span>vs</span><div><small>TEAM B</small><strong>{match.teamB.map(playerName).join(' + ')}</strong><b>{result?.scoreB ?? '—'}</b></div></div><div className="pf-score-edit"><label>Team A points<input aria-label={`${courtName(match.courtId)} Team A points`} type="number" min="0" max="24" step="1" value={scores[match.id] ?? String(result?.scoreA ?? 12)} onChange={event => setScores(current => ({ ...current, [match.id]: event.target.value }))} /></label><p>Team B = 24 − Team A</p><button className="pf-button secondary small" disabled={result?.status === 'confirmed'} onClick={() => saveScore(match.id)}>Save for review</button></div>{result && <footer><span>{result.status === 'confirmed' ? 'Counts in the event table.' : result.status === 'disputed' ? 'Excluded until resolved.' : 'Waiting for the opposing side or event host.'}</span><div>{result.status === 'provisional' && <button className="pf-button small" onClick={() => confirmScore(match.id, 'confirmed')}><Check size={14} />Confirm test</button>}{result.status !== 'disputed' && <button className="pf-text-button" onClick={() => confirmScore(match.id, 'disputed')}>Dispute</button>}</div></footer>}</section>; })}<p className="pf-footnote">The review simulates the event host. Real confirmation will require a signed-in assigned official or opposing participant.</p></div><section className="pf-card pf-standings"><div className="pf-card-heading"><div><h2>Event table</h2><p>{confirmed} confirmed matches</p></div><Trophy size={21} /></div><table><thead><tr><th>#</th><th>PLAYER</th><th>PLAYED</th><th>PTS</th></tr></thead><tbody>{standings.map(row => <tr key={row.playerId}><td>{row.rank}</td><td><strong>{playerName(row.playerId)}</strong></td><td>{row.played}</td><td><b>{row.pointsFor}</b></td></tr>)}</tbody></table><div className="pf-card-foot">Tied players share a place. Disputed results do not count.</div></section></div>
        </>}

        {section === 'players' && <>
          <div className="pf-two-col"><section className="pf-card"><div className="pf-card-heading"><div><h2>The free player app</h2><p>A player can join more than one club.</p></div><Users size={22} /></div><div className="pf-feature-list">{['One player profile and match history', 'Phone and supported watch scoring', 'Club discovery, invitations and matching', 'Bookings, events and order status', 'Player referral links and earnings'].map(text => <div key={text}><CheckCircle2 size={17} /><span>{text}</span></div>)}</div><div className="pf-card-foot">This is the connection plan. The player app remains a separate product.</div></section><section className="pf-card"><div className="pf-card-heading"><div><h2>Watch bridge preview</h2><p>Current watch build: local scoring only.</p></div><Watch size={22} /></div><div className="pf-watch-body"><label>Example rally log · 0 = A, 1 = B<input value={watchLog} maxLength={200} onChange={event => setWatchLog(event.target.value)} /></label><button className="pf-button secondary" onClick={previewWatchImport}>Read sample log <ArrowRight size={16} /></button>{state.score.rallyLog && <div className="pf-watch-count"><span><b>{state.score.rallyLog.length}</b> rally events</span><span><b>{state.score.rallyLog.split('0').length - 1}</b> Team A</span><span><b>{state.score.rallyLog.split('1').length - 1}</b> Team B</span></div>}<p>Device identity, signed-in access, retries and result confirmation are needed for live sync. Rally counts are not the tennis score.</p></div></section></div>
          <section className="pf-card"><div className="pf-card-heading"><div><h2>Pilot player register</h2><p>External levels retain their original source and scale.</p></div><Badge>{players.length} fictional players</Badge></div><div className="pf-table-scroll"><table><thead><tr><th>PLAYER</th><th>EVENT BAND</th><th>EXTERNAL VALUE</th><th>SOURCE</th><th>PADEL FANATICS RATING</th></tr></thead><tbody>{players.map(p => <tr key={p.id}><td><strong>{p.name}</strong><small>{p.id}</small></td><td>{p.band}</td><td>{p.external}</td><td>{p.source}<small>Sample date · 16 Dec 2026</small></td><td><Badge>Not established</Badge><small>Needs confirmed rated matches</small></td></tr>)}</tbody></table></div><div className="pf-card-foot">No external rating service is connected. Self-reported levels are not verified ratings.</div></section>
        </>}

        {section === 'referrals' && <>
          <div className="pf-callout"><Link2 size={20} /><p><strong>Two earning routes, two separate choices.</strong> Turning off the club’s share leaves the player’s own commission intact. Amounts on this screen are examples.</p></div>
          <div className="pf-two-col"><section className="pf-card"><div className="pf-card-heading"><div><h2>Player → club</h2><p>A free player introduces a club that becomes a paying customer.</p></div><Users size={21} /></div><div className="pf-settings-body"><Toggle checked={state.settings.playerClubEnabled} onChange={enabled => record(enabled ? 'Player referral example enabled' : 'Player referral example disabled', 'Test setting only', current => ({ ...current, settings: { ...current.settings, playerClubEnabled: enabled } }))} label="Player club-referral commission" detail="Earn from an eligible paid club subscription." /><label>Example rate · %<input type="number" min="0" max="100" step="0.01" value={state.settings.playerRateBps / 100} onChange={event => setState(current => ({ ...current, settings: { ...current.settings, playerRateBps: Math.max(0, Math.min(10000, Math.round(Number(event.target.value) * 100))) } }))} /></label><p className="pf-footnote">A download, invitation or free signup creates no commission.</p></div></section><section className="pf-card"><div className="pf-card-heading"><div><h2>Club → members</h2><p>A club introduces members who earn eligible referral commissions.</p></div><Link2 size={21} /></div><div className="pf-settings-body"><Toggle checked={state.settings.clubMemberEnabled} onChange={enabled => record(enabled ? 'Club member-share example enabled' : 'Club member-share example disabled', 'Player earnings retained', current => ({ ...current, settings: { ...current.settings, clubMemberEnabled: enabled } }))} label="Earn a share from member referrals" detail="The club can switch its own share off." /><label>Example share of member earnings · %<input type="number" min="0" max="100" step="0.01" value={state.settings.clubRateBps / 100} onChange={event => setState(current => ({ ...current, settings: { ...current.settings, clubRateBps: Math.max(0, Math.min(10000, Math.round(Number(event.target.value) * 100))) } }))} /></label><p className="pf-footnote">Proposed funding: a platform-funded bonus, with no deduction from the member’s direct commission. Terms still need agreement.</p></div></section></div>
          <section className="pf-card"><div className="pf-card-heading"><div><h2>Try the settings</h2><p>Both routes start off. No rates or payouts are active.</p></div><Badge tone="amber">Calculation preview</Badge></div><div className="pf-referral-test"><label>Example event<select value={testKind} onChange={event => setTestKind(event.target.value as typeof testKind)}><option value="club_subscription">Club subscription</option><option value="member_earning">Existing member earnings</option></select></label><label>Test event reference<input value={saleId} onChange={event => setSaleId(event.target.value)} maxLength={80} /></label><label>{testKind === 'club_subscription' ? 'Eligible net subscription · THB' : 'Member earnings already earned · THB'}<input type="number" min="1" step="0.01" value={testSale} onChange={event => setTestSale(event.target.value)} /></label><button className="pf-button" onClick={previewCommission}>Record example <ArrowRight size={16} /></button><button className="pf-button secondary" onClick={reverseCommission}>Reverse as refund</button></div><p className="pf-inset-note">The player rate uses the eligible net club subscription. The club bonus uses the member’s earned commission and is funded separately. Existing member earnings can be tested with the player route off. Real records need payment evidence, refund checks, attribution and agreed rates.</p><div className="pf-table-scroll"><table><thead><tr><th>ROUTE</th><th>BENEFICIARY</th><th>SALE</th><th>AMOUNT</th><th>STATUS</th></tr></thead><tbody>{state.ledger.entries.map(entry => <tr key={entry.id}><td>{entry.beneficiaryType === 'player' ? 'Player referral' : 'Club override'}</td><td>{entry.beneficiaryType === 'player' ? 'Example player' : 'Example referring club'}</td><td>{entry.sourceEventId}</td><td><strong>{money(entry.amountMinor)}</strong></td><td><Badge>{entry.entryType === 'reversal' ? 'Test reversal' : 'Test only'}</Badge></td></tr>)}</tbody></table></div>{!state.ledger.entries.length && <Empty>No example commission entries yet.</Empty>}</section>
        </>}

        {section === 'connections' && <>
          <div className="pf-two-col"><section className="pf-card"><div className="pf-card-heading"><div><h2>The club platform</h2><p>Planned for Rob’s agency, with club records kept separate.</p></div><ShieldCheck size={22} /></div><div className="pf-connections">{[{ name: 'ScaleGG AppBuilder', purpose: 'Custom club screens, sign-in and database', state: 'Rob account access pending', tone: 'amber' }, { name: 'PageBuilder', purpose: 'Club pages, signup and event discovery', state: 'Planned', tone: 'quiet' }, { name: 'ScalePay', purpose: 'Club subscriptions and affiliate accounting', state: 'Configuration pending', tone: 'amber' }, { name: 'MailBaser + PipeLeads', purpose: 'Approved contacts, tags and follow-up', state: 'Not connected', tone: 'quiet' }, { name: 'Courses.gg', purpose: 'Club community and player training', state: 'Not connected', tone: 'quiet' }, { name: 'White label', purpose: 'Future branded rollout to more clubs', state: 'Provider rollout pending', tone: 'quiet' }].map(item => <div key={item.name}><span><strong>{item.name}</strong><small>{item.purpose}</small></span><Badge tone={item.tone as 'quiet' | 'amber'}>{item.state}</Badge></div>)}</div></section><section className="pf-card"><div className="pf-card-heading"><div><h2>The court connections</h2><p>Each connection needs a verified source and a test.</p></div><Radio size={22} /></div><div className="pf-connections">{[{ name: 'Chilli app / Playtomic', purpose: 'Existing authoritative booking routes', state: 'Links verified' }, { name: 'Food menu & stock', purpose: 'Club-approved items, prices and availability', state: 'Sample data' }, { name: 'PF Score watch', purpose: 'Local scoring engine with tested rules', state: 'Cloud sync pending' }, { name: 'External rankings', purpose: 'Source, player mapping and refresh date', state: 'No live feed' }, { name: 'TV scoreboard', purpose: 'Publication-approved names and results', state: 'Next phase' }, { name: 'WhatsApp / LINE', purpose: 'Confirmed-player reminders and updates', state: 'No messages enabled' }].map(item => <div key={item.name}><span><strong>{item.name}</strong><small>{item.purpose}</small></span><Badge>{item.state}</Badge></div>)}</div></section></div>
          <section className="pf-card"><div className="pf-card-heading"><div><h2>One-week test sequence</h2><p>16–22 December 2026 · Bangkok. Progress depends on account and club access.</p></div><CalendarDays size={21} /></div><div className="pf-week-grid">{[['16', 'Foundation', 'Source audit, isolated build and data contracts'], ['17', 'Court desk', 'Real court setup, roster and booking checks'], ['18', 'Service', 'Approved menu and staff preparation flow'], ['19', 'Americano', 'Run one complete eight-player event'], ['20', 'Score bridge', 'Device IDs, retry tests and result review'], ['21', 'Referrals', 'Test subscriptions, attribution and opt-out'], ['22', 'Club trial', 'Staff acceptance, fixes and go-live decision']].map(day => <div key={day[0]}><span>{day[0]}<small>DEC</small></span><strong>{day[1]}</strong><p>{day[2]}</p></div>)}</div></section>
          <section className="pf-card pf-review-tools"><div><h2>Review controls</h2><p>Export or reset only the fictional records on this device.</p></div><button className="pf-button secondary" onClick={downloadReview}><Download size={16} />Export test data</button><button className="pf-button ghost" onClick={() => setResetOpen(true)}><RefreshCw size={16} />Reset examples</button></section>
        </>}
        <footer className="pf-page-footer"><span>Padel Fanatics · Chilli pilot</span><span>Free player app · paid club operations · optional referrals</span><span>Review build · 16 Dec 2026</span></footer>
      </div>
    </main>
    {resetOpen && <div className="pf-modal-backdrop"><section className="pf-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><h2 id="reset-title">Reset the test records?</h2><p>This clears the examples you changed on this device and restores the starting sample. Export first if you want to keep them.</p><div><button className="pf-button secondary" onClick={() => setResetOpen(false)}>Keep my changes</button><button className="pf-button" onClick={() => { setState(initialState()); setResetOpen(false); report('The starting examples have been restored.'); }}>Reset examples</button></div></section></div>}
  </div>;
}
