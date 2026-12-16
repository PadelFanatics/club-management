import test from 'node:test';
import assert from 'node:assert/strict';
import {
  instant, checkBooking, orderTotal, transitionOrder, generateAmericano,
  americanoStandings, transitionResult, createScoreState, appendScoreEvent,
  importWatchLog, recordExternalRanking, defaultReferralSettings,
  calculateReferral, applyReferralEvent,
} from '../src/pilot/domain.ts';

const now = '2026-12-16T12:00:00+07:00';
const booking = { id: 'a', clubId: 'chilli-test', courtId: 'court-1', playerId: 'p1', startAt: '2026-12-16T17:00:00+07:00', endAt: '2026-12-16T18:00:00+07:00', status: 'confirmed' };
const players = Array.from({ length: 8 }, (_, index) => `player-${index + 1}`);
const matches = generateAmericano(players, ['court-1', 'court-2']);
const enabled = { playerClubEnabled: true, playerRateBps: 2000, clubMemberEnabled: true, clubRateBps: 1000 };
const sale = { id: 'sale-1', kind: 'club_subscription', status: 'settled', eligibleNetMinor: 100000, currency: 'THB', playerId: 'player-1', payerId: 'club-owner-2', referredClubId: 'club-2', sponsorClubId: 'club-1' };
const emptyLedger = () => ({ entries: [], receipts: [] });

test('timestamps preserve time-zone equivalence and reject local/invalid dates', () => {
  assert.equal(instant(now), instant('2026-12-16T05:00:00Z'));
  assert.equal(instant('2026-12-16T12:00+07:00'), instant(now));
  for (const invalid of ['2026-12-16T12:00', '2026-02-31T12:00:00Z', '2026-13-01T12:00:00Z', '2026-12-16T24:01:00Z', '2026-12-16T12:00:00+14:30']) assert.throws(() => instant(invalid));
});

test('overlaps and enclosing reservations fail; a boundary slot can start at the prior end', () => {
  assert.equal(checkBooking({ ...booking, id: 'b', startAt: '2026-12-16T10:30:00Z' }, [booking], now).ok, false);
  assert.equal(checkBooking({ ...booking, id: 'b', startAt: '2026-12-16T16:00:00+07:00', endAt: '2026-12-16T19:00:00+07:00' }, [booking], now).ok, false);
  assert.equal(checkBooking({ ...booking, id: 'b', startAt: booking.endAt, endAt: '2026-12-16T19:00:00+07:00' }, [booking], now).ok, true);
});

test('different clubs/courts and cancelled bookings do not block the slot', () => {
  for (const other of [{ ...booking, clubId: 'other' }, { ...booking, courtId: 'court-2' }, { ...booking, status: 'cancelled' }]) {
    assert.equal(checkBooking({ ...booking, id: 'b' }, [other], now).ok, true);
  }
});

test('active holds block; expired holds release; malformed holds fail closed', () => {
  const hold = { ...booking, status: 'held', holdExpiresAt: '2026-12-16T13:00:00+07:00' };
  assert.equal(checkBooking({ ...booking, id: 'b' }, [hold], now).ok, false);
  assert.equal(checkBooking({ ...booking, id: 'b' }, [{ ...hold, holdExpiresAt: now }], now).ok, true);
  assert.equal(checkBooking({ ...booking, id: 'b' }, [{ ...hold, holdExpiresAt: undefined }], now).ok, false);
  assert.equal(checkBooking({ ...hold, id: 'b', holdExpiresAt: now }, [], now).ok, false);
});

test('money uses integer minor units and rejects fractions, empty orders and overflow', () => {
  assert.equal(orderTotal([{ productId: 'water', name: 'Water', unitPriceMinor: 5000, quantity: 2 }, { productId: 'snack', name: 'Snack', unitPriceMinor: 8500, quantity: 1 }]), 18500);
  assert.throws(() => orderTotal([]));
  assert.throws(() => orderTotal([{ productId: 'x', name: 'X', unitPriceMinor: 10.5, quantity: 1 }]));
  assert.throws(() => orderTotal([{ productId: 'x', name: 'X', unitPriceMinor: Number.MAX_SAFE_INTEGER, quantity: 2 }]));
});

test('order state prevents skipped prep and revival after collection or cancellation', () => {
  let status = 'new';
  for (const next of ['accepted', 'preparing', 'ready', 'collected']) status = transitionOrder(status, next);
  assert.equal(status, 'collected');
  assert.equal(transitionOrder('ready', 'ready'), 'ready');
  assert.throws(() => transitionOrder('new', 'collected'));
  assert.throws(() => transitionOrder('collected', 'cancelled'));
  assert.throws(() => transitionOrder('cancelled', 'accepted'));
});

test('8-player Americano uses 7 rounds without double appearances or court collisions', () => {
  assert.equal(matches.length, 14);
  for (let round = 1; round <= 7; round++) {
    const fixtures = matches.filter(match => match.round === round);
    assert.equal(new Set(fixtures.map(match => match.courtId)).size, 2);
    assert.deepEqual(fixtures.flatMap(match => [...match.teamA, ...match.teamB]).sort(), [...players].sort());
  }
  assert.deepEqual(generateAmericano(players, ['court-1', 'court-2']), matches);
  assert.throws(() => generateAmericano(players.slice(1), ['court-1', 'court-2']));
  assert.throws(() => generateAmericano(players, ['court-1', 'court-1']));
});

test('every pair partners once and opposes twice across the complete Americano', () => {
  const partners = new Map(), opponents = new Map();
  const add = (map, a, b) => { const key = [a, b].sort().join('/'); map.set(key, (map.get(key) ?? 0) + 1); };
  for (const match of matches) {
    add(partners, ...match.teamA); add(partners, ...match.teamB);
    for (const a of match.teamA) for (const b of match.teamB) add(opponents, a, b);
  }
  assert.equal(partners.size, 28); assert.equal(opponents.size, 28);
  assert.deepEqual(new Set(partners.values()), new Set([1]));
  assert.deepEqual(new Set(opponents.values()), new Set([2]));
});

test('standings count only confirmed fixed-point results and preserve ties', () => {
  const confirmed = { matchId: matches[0].id, scoreA: 12, scoreB: 12, status: 'confirmed' };
  const provisional = { matchId: matches[1].id, scoreA: 24, scoreB: 0, status: 'provisional' };
  const rows = americanoStandings(players, matches, [confirmed, provisional]);
  assert.equal(rows.filter(row => row.played === 1).length, 4);
  assert.equal(rows.filter(row => row.rank === 1).length, 4);
  assert.equal(rows.reduce((sum, row) => sum + row.pointsFor, 0), 48);
  assert.throws(() => americanoStandings(players, matches, [{ ...confirmed, scoreA: 23 }]));
  assert.throws(() => americanoStandings(players, matches, [confirmed, confirmed]));
});

test('a disputed result leaves standings and needs another review before confirmation', () => {
  const result = { matchId: matches[0].id, scoreA: 15, scoreB: 9, status: 'confirmed' };
  const disputed = transitionResult(result, 'disputed');
  assert.ok(americanoStandings(players, matches, [disputed]).every(row => row.played === 0));
  assert.throws(() => transitionResult(disputed, 'confirmed'));
  assert.equal(transitionResult(transitionResult(disputed, 'provisional'), 'confirmed').status, 'confirmed');
});

test('score event replay is idempotent; revision gaps and cross-club events fail', () => {
  const state = createScoreState('club-1', 'match-1');
  const event = { id: 'event-1', clubId: 'club-1', matchId: 'match-1', deviceId: 'manual-watch', revision: 1, team: 'A', recordedAt: now };
  const first = appendScoreEvent(state, event);
  assert.equal(first.state.rallyLog, '0'); assert.equal(state.rallyLog, '');
  assert.equal(appendScoreEvent(first.state, event).duplicate, true);
  assert.throws(() => appendScoreEvent(first.state, { ...event, team: 'B' }));
  assert.throws(() => appendScoreEvent(state, { ...event, revision: 2 }));
  assert.throws(() => appendScoreEvent(state, { ...event, clubId: 'club-2' }));
  assert.throws(() => appendScoreEvent({ ...state, status: 'confirmed' }, event));
});

test('manual watch log replay at a later time preserves the prefix and appends only new rallies', () => {
  const input = { deviceId: 'watch-1', sessionId: 'session-1', rallyLog: '01', recordedAt: now };
  const first = importWatchLog(createScoreState('club-1', 'match-1'), input);
  const later = { ...input, recordedAt: '2026-12-16T12:05:00+07:00' };
  const replay = importWatchLog(first.state, later);
  assert.equal(replay.added, 0); assert.equal(replay.duplicates, 2);
  const longer = importWatchLog(first.state, { ...later, rallyLog: '010' });
  assert.equal(longer.added, 1); assert.equal(longer.duplicates, 2);
  assert.equal(longer.state.events[0].recordedAt, now);
  assert.equal(longer.state.events[2].recordedAt, later.recordedAt);
  assert.throws(() => importWatchLog(longer.state, { ...later, rallyLog: '011' }));
  assert.throws(() => importWatchLog(longer.state, { ...later, rallyLog: '01' }));
  assert.throws(() => importWatchLog(first.state, { ...later, sessionId: 'different-session' }));
});

test('external rankings retain the exact source scale and self-reported status', () => {
  const source = { playerId: 'p1', source: 'Playtomic', rawValue: '3.50', scaleLabel: 'Playtomic level', capturedAt: now, verification: 'self_reported' };
  assert.deepEqual(recordExternalRanking(source), source);
  assert.throws(() => recordExternalRanking({ ...source, verification: 'provider_verified' }));
});

test('referrals start disabled and never accrue from a signup, pending payment or self-referral', () => {
  assert.deepEqual(calculateReferral(sale, defaultReferralSettings), []);
  for (const event of [{ ...sale, kind: 'signup' }, { ...sale, status: 'pending' }, { ...sale, status: 'refunded' }, { ...sale, payerId: sale.playerId }]) assert.deepEqual(calculateReferral(event, enabled), []);
  assert.throws(() => calculateReferral({ ...sale, referredClubId: undefined }, enabled));
});

test('club opt-out leaves the player commission intact and prevents club bonus accrual', () => {
  const both = calculateReferral(sale, enabled);
  assert.deepEqual(both.map(entry => entry.amountMinor), [20000, 2000]);
  const off = calculateReferral(sale, { ...enabled, clubMemberEnabled: false });
  assert.equal(off.length, 1); assert.equal(off[0].amountMinor, both[0].amountMinor);
  assert.equal(calculateReferral({ ...sale, sponsorClubId: sale.referredClubId }, enabled).length, 1);
});

test('member earnings can fund a separate club bonus without duplicating the player earning', () => {
  const entries = calculateReferral({ ...sale, kind: 'member_earning', eligibleNetMinor: 5000 }, enabled);
  assert.equal(entries.length, 1); assert.equal(entries[0].beneficiaryType, 'club');
  assert.equal(entries[0].amountMinor, 500);
});

test('settlement receipts prevent duplicate payouts and retroactive enabled switches', () => {
  const first = applyReferralEvent(emptyLedger(), sale, enabled);
  assert.equal(first.added.length, 2);
  const replay = applyReferralEvent(first.ledger, sale, { ...enabled, playerRateBps: 9000 });
  assert.equal(replay.duplicate, true); assert.equal(replay.added.length, 0);
  const disabled = applyReferralEvent(emptyLedger(), sale, defaultReferralSettings);
  assert.equal(disabled.ledger.receipts.length, 1);
  assert.equal(applyReferralEvent(disabled.ledger, sale, enabled).added.length, 0);
  assert.throws(() => applyReferralEvent(first.ledger, { ...sale, currency: 'USD' }, enabled));
});

test('pending can settle once; full refunds append one reversal and cannot accrue again', () => {
  const pending = applyReferralEvent(emptyLedger(), { ...sale, status: 'pending' }, enabled);
  const settled = applyReferralEvent(pending.ledger, sale, enabled);
  const refunded = applyReferralEvent(settled.ledger, { ...sale, status: 'refunded' }, enabled);
  assert.equal(refunded.added.length, 2);
  assert.equal(refunded.ledger.entries.reduce((sum, entry) => sum + entry.amountMinor, 0), 0);
  assert.equal(refunded.ledger.entries[0].entryType, 'accrual');
  assert.equal(applyReferralEvent(refunded.ledger, { ...sale, status: 'refunded' }, enabled).added.length, 0);
  assert.equal(applyReferralEvent(refunded.ledger, sale, enabled).added.length, 0);
  const reversedFirst = applyReferralEvent(emptyLedger(), { ...sale, status: 'refunded' }, enabled);
  assert.throws(() => applyReferralEvent(reversedFirst.ledger, sale, enabled));
});
