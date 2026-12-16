/** Pure pilot rules. Authentication and persistence belong to the server. */

export type BookingStatus = 'held' | 'confirmed' | 'cancelled';
export interface Booking {
  id: string;
  clubId: string;
  courtId: string;
  playerId: string;
  startAt: string;
  endAt: string;
  status: BookingStatus;
  holdExpiresAt?: string;
}

export interface BookingCheck {
  ok: boolean;
  conflicts: string[];
  error?: string;
}

function required(value: string, label: string): void {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} is required.`);
}

function integer(value: number, label: string, minimum = 0): void {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${label} must be a safe integer of at least ${minimum}.`);
  }
}

/** Reject local dates and invalid calendar values; every instant has an offset. */
export function instant(value: string): number {
  const parts = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!parts) throw new Error('Use an ISO timestamp with Z or a numeric time-zone offset.');
  const [, year, month, day, hour, minute, second = '0', , zone, , zoneHour = '0', zoneMinute = '0'] = parts;
  const y = Number(year), m = Number(month), d = Number(day);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (y < 1000 || m < 1 || m > 12 || d < 1 || d > days || Number(hour) > 23 ||
      Number(minute) > 59 || Number(second) > 59 || Number(zoneHour) > 14 ||
      Number(zoneMinute) > 59 || (Number(zoneHour) === 14 && Number(zoneMinute) !== 0)) {
    throw new Error('The timestamp is not a valid calendar instant.');
  }
  const parsed = Date.parse(value.length === 17 && zone === 'Z' ? value.replace('Z', ':00Z') : value);
  if (!Number.isFinite(parsed)) throw new Error('The timestamp is invalid.');
  return parsed;
}

function bookingTimes(booking: Booking): [number, number] {
  required(booking.id, 'Booking ID');
  required(booking.clubId, 'Club ID');
  required(booking.courtId, 'Court ID');
  required(booking.playerId, 'Player ID');
  if (!['held', 'confirmed', 'cancelled'].includes(booking.status)) throw new Error('Booking status is invalid.');
  const start = instant(booking.startAt), end = instant(booking.endAt);
  if (end <= start) throw new Error('A booking must end after it starts.');
  return [start, end];
}

/** Check a proposal against a snapshot. The SQL exclusion constraint handles races. */
export function checkBooking(candidate: Booking, existing: readonly Booking[], nowIso: string): BookingCheck {
  try {
    const now = instant(nowIso);
    const [start, end] = bookingTimes(candidate);
    if (candidate.status === 'cancelled') return { ok: true, conflicts: [] };
    if (candidate.status === 'held' && (!candidate.holdExpiresAt || instant(candidate.holdExpiresAt) <= now)) {
      throw new Error('A new hold needs an expiry in the future.');
    }
    const conflicts: string[] = [];
    for (const item of existing) {
      if (item.id === candidate.id || item.clubId !== candidate.clubId || item.courtId !== candidate.courtId || item.status === 'cancelled') continue;
      const [otherStart, otherEnd] = bookingTimes(item);
      if (item.status === 'held') {
        if (!item.holdExpiresAt) throw new Error('An existing hold has no expiry; ask reception to review it.');
        if (instant(item.holdExpiresAt) <= now) continue;
      }
      if (start < otherEnd && end > otherStart) conflicts.push(item.id);
    }
    return { ok: conflicts.length === 0, conflicts, ...(conflicts.length ? { error: 'This court is already reserved for part of that time.' } : {}) };
  } catch (error) {
    return { ok: false, conflicts: [], error: error instanceof Error ? error.message : 'Invalid booking.' };
  }
}

export interface OrderLine {
  productId: string;
  name: string;
  unitPriceMinor: number;
  quantity: number;
}
export type OrderStatus = 'new' | 'accepted' | 'preparing' | 'ready' | 'collected' | 'cancelled';

/** Prices are server-sourced menu snapshots in the live service. */
export function orderTotal(lines: readonly OrderLine[]): number {
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 50) throw new Error('An order needs 1–50 lines.');
  let total = 0;
  for (const line of lines) {
    required(line.productId, 'Product ID');
    required(line.name, 'Item name');
    integer(line.unitPriceMinor, 'Item price');
    integer(line.quantity, 'Quantity', 1);
    if (line.quantity > 1000) throw new Error('Quantity exceeds the pilot limit.');
    const lineTotal = line.unitPriceMinor * line.quantity;
    integer(lineTotal, 'Line total');
    total += lineTotal;
    integer(total, 'Order total');
  }
  return total;
}

export function transitionOrder(current: OrderStatus, next: OrderStatus): OrderStatus {
  const allowed: Record<OrderStatus, OrderStatus[]> = {
    new: ['accepted', 'cancelled'],
    accepted: ['preparing', 'cancelled'],
    preparing: ['ready', 'cancelled'],
    ready: ['collected', 'cancelled'],
    collected: [],
    cancelled: [],
  };
  if (!Object.prototype.hasOwnProperty.call(allowed, current) || !Object.prototype.hasOwnProperty.call(allowed, next)) throw new Error('Order status is invalid.');
  if (current === next) return current;
  if (!allowed[current].includes(next)) throw new Error(`An order cannot move from ${current} to ${next}.`);
  return next;
}

export interface AmericanoMatch {
  id: string;
  round: number;
  courtId: string;
  teamA: [string, string];
  teamB: [string, string];
}

/** An eight-player whist design: each partner once, each opponent twice. */
export function generateAmericano(playerIds: readonly string[], courtIds: readonly string[], eventId = 'pilot'): AmericanoMatch[] {
  if (playerIds.length !== 8 || new Set(playerIds).size !== 8) throw new Error('This pilot format requires 8 different players.');
  if (courtIds.length !== 2 || new Set(courtIds).size !== 2) throw new Error('This pilot format requires 2 different courts.');
  [...playerIds, ...courtIds, eventId].forEach(value => required(value, 'Schedule identifier'));
  const matches: AmericanoMatch[] = [];
  for (let round = 0; round < 7; round++) {
    const p = (offset: number) => playerIds[(round + offset) % 7];
    const courtOrder = round % 2 ? [courtIds[1], courtIds[0]] : courtIds;
    matches.push(
      { id: `${eventId}-r${round + 1}-m1`, round: round + 1, courtId: courtOrder[0], teamA: [playerIds[7], p(0)], teamB: [p(1), p(3)] },
      { id: `${eventId}-r${round + 1}-m2`, round: round + 1, courtId: courtOrder[1], teamA: [p(2), p(6)], teamB: [p(4), p(5)] },
    );
  }
  return matches;
}

export type ResultStatus = 'provisional' | 'confirmed' | 'disputed';
export interface AmericanoResult {
  matchId: string;
  scoreA: number;
  scoreB: number;
  status: ResultStatus;
}
export interface Standing {
  playerId: string;
  played: number;
  pointsFor: number;
  pointsAgainst: number;
  wins: number;
  rank: number;
}

export function validateAmericanoResult(result: AmericanoResult, pointsPerMatch = 24): void {
  required(result.matchId, 'Match ID');
  integer(pointsPerMatch, 'Points per match', 1);
  integer(result.scoreA, 'Team A points');
  integer(result.scoreB, 'Team B points');
  if (!['provisional', 'confirmed', 'disputed'].includes(result.status)) throw new Error('Result status is invalid.');
  if (result.scoreA + result.scoreB !== pointsPerMatch) throw new Error(`The two scores must total ${pointsPerMatch}.`);
}

export function transitionResult(result: AmericanoResult, status: ResultStatus, pointsPerMatch = 24): AmericanoResult {
  validateAmericanoResult(result, pointsPerMatch);
  const allowed: Record<ResultStatus, ResultStatus[]> = {
    provisional: ['confirmed', 'disputed'],
    confirmed: ['disputed'],
    disputed: ['provisional'],
  };
  if (result.status !== status && !allowed[result.status].includes(status)) {
    throw new Error('A disputed result must return to provisional review before confirmation.');
  }
  return { ...result, status };
}

/** Event points only. No external rating or global player rating is changed. */
export function americanoStandings(playerIds: readonly string[], matches: readonly AmericanoMatch[], results: readonly AmericanoResult[], pointsPerMatch = 24): Standing[] {
  if (new Set(playerIds).size !== playerIds.length) throw new Error('The roster contains duplicate players.');
  const rows = new Map(playerIds.map(playerId => [playerId, { playerId, played: 0, pointsFor: 0, pointsAgainst: 0, wins: 0, rank: 0 }]));
  const byId = new Map(matches.map(match => [match.id, match]));
  if (byId.size !== matches.length) throw new Error('The schedule contains duplicate matches.');
  const seen = new Set<string>();
  for (const result of results) {
    if (seen.has(result.matchId)) throw new Error('A match can have only one current result.');
    seen.add(result.matchId);
    const match = byId.get(result.matchId);
    if (!match) throw new Error('The result does not belong to this event.');
    if (result.status !== 'confirmed') continue;
    validateAmericanoResult(result, pointsPerMatch);
    if (new Set([...match.teamA, ...match.teamB]).size !== 4) throw new Error('A match needs four different players.');
    for (const [team, pointsFor, pointsAgainst] of [[match.teamA, result.scoreA, result.scoreB], [match.teamB, result.scoreB, result.scoreA]] as const) {
      for (const playerId of team) {
        const row = rows.get(playerId);
        if (!row) throw new Error('A match includes a player outside this event.');
        row.played += 1;
        row.pointsFor += pointsFor;
        row.pointsAgainst += pointsAgainst;
        row.wins += pointsFor > pointsAgainst ? 1 : 0;
      }
    }
  }
  const sorted = [...rows.values()].sort((a, b) => b.pointsFor - a.pointsFor || a.playerId.localeCompare(b.playerId));
  sorted.forEach((row, index) => { row.rank = index > 0 && row.pointsFor === sorted[index - 1].pointsFor ? sorted[index - 1].rank : index + 1; });
  return sorted;
}

export interface ScoreEvent {
  id: string;
  clubId: string;
  matchId: string;
  deviceId: string;
  revision: number;
  team: 'A' | 'B';
  recordedAt: string;
}
export interface ScoreState {
  clubId: string;
  matchId: string;
  revision: number;
  rallyLog: string;
  events: ScoreEvent[];
  status: ResultStatus;
}

export function createScoreState(clubId: string, matchId: string): ScoreState {
  required(clubId, 'Club ID');
  required(matchId, 'Match ID');
  return { clubId, matchId, revision: 0, rallyLog: '', events: [], status: 'provisional' };
}

function eventIdentity(event: ScoreEvent): string {
  return JSON.stringify([event.id, event.clubId, event.matchId, event.deviceId, event.revision, event.team, event.recordedAt]);
}

/** A staff-reviewed bridge contract. The current watch APK cannot send this yet. */
export function appendScoreEvent(state: ScoreState, event: ScoreEvent): { state: ScoreState; duplicate: boolean } {
  [event.id, event.clubId, event.matchId, event.deviceId].forEach(value => required(value, 'Score identifier'));
  integer(event.revision, 'Score revision', 1);
  instant(event.recordedAt);
  if (!['A', 'B'].includes(event.team)) throw new Error('A score event must name team A or B.');
  if (event.clubId !== state.clubId || event.matchId !== state.matchId) throw new Error('Score event belongs to a different club or match.');
  const previous = state.events.find(item => item.id === event.id);
  if (previous) {
    if (eventIdentity(previous) !== eventIdentity(event)) throw new Error('This score event ID was already used for different data.');
    return { state, duplicate: true };
  }
  if (state.status !== 'provisional') throw new Error('Reopen this result for review before adding scores.');
  if (event.revision !== state.revision + 1) throw new Error(`Score conflict: expected revision ${state.revision + 1}.`);
  return { state: { ...state, revision: event.revision, rallyLog: state.rallyLog + (event.team === 'A' ? '0' : '1'), events: [...state.events, { ...event }] }, duplicate: false };
}

export interface WatchLogImport {
  deviceId: string;
  sessionId: string;
  rallyLog: string;
  recordedAt: string;
}

/** Manual import supplies the club/match/session mapping absent from the APK. */
export function importWatchLog(state: ScoreState, input: WatchLogImport): { state: ScoreState; added: number; duplicates: number } {
  required(input.deviceId, 'Device ID');
  required(input.sessionId, 'Session ID');
  instant(input.recordedAt);
  if (!/^[01]*$/.test(input.rallyLog) || input.rallyLog.length > 10000) throw new Error('Use a rally log of at most 10,000 zeroes and ones.');
  if (input.rallyLog.length < state.rallyLog.length || !input.rallyLog.startsWith(state.rallyLog)) {
    throw new Error('The imported log changes earlier rallies. Review the correction as a new result revision.');
  }
  let next = state, added = 0, duplicates = 0;
  for (let index = 0; index < input.rallyLog.length; index++) {
    const id = `${input.deviceId}:${input.sessionId}:${index + 1}`;
    const previous = next.events.find(item => item.id === id);
    const result = appendScoreEvent(next, {
      id,
      clubId: state.clubId, matchId: state.matchId, deviceId: input.deviceId,
      revision: index + 1, team: input.rallyLog[index] === '0' ? 'A' : 'B', recordedAt: previous?.recordedAt ?? input.recordedAt,
    });
    next = result.state;
    if (result.duplicate) duplicates++; else added++;
  }
  return { state: next, added, duplicates };
}

export interface RankingSnapshot {
  playerId: string;
  source: string;
  rawValue: string;
  scaleLabel: string;
  capturedAt: string;
  verification: 'self_reported' | 'staff_checked' | 'provider_verified';
  sourceReference?: string;
}

export function recordExternalRanking(snapshot: RankingSnapshot): RankingSnapshot {
  required(snapshot.playerId, 'Player ID');
  required(snapshot.source, 'Ranking source');
  required(snapshot.rawValue, 'Source rating');
  required(snapshot.scaleLabel, 'Source scale');
  instant(snapshot.capturedAt);
  if (!['self_reported', 'staff_checked', 'provider_verified'].includes(snapshot.verification)) throw new Error('Ranking verification is invalid.');
  if (snapshot.verification !== 'self_reported' && !snapshot.sourceReference?.trim()) throw new Error('Checked rankings need a source reference.');
  return { ...snapshot };
}

export interface ReferralSettings {
  playerClubEnabled: boolean;
  playerRateBps: number;
  clubMemberEnabled: boolean;
  clubRateBps: number;
}

export const defaultReferralSettings: Readonly<ReferralSettings> = Object.freeze({
  playerClubEnabled: false, playerRateBps: 0, clubMemberEnabled: false, clubRateBps: 0,
});

export interface ReferralEvent {
  id: string;
  kind: 'club_subscription' | 'member_earning' | 'signup';
  status: 'pending' | 'settled' | 'refunded';
  eligibleNetMinor: number;
  currency: string;
  playerId: string;
  payerId: string;
  referredClubId?: string;
  sponsorClubId?: string;
}
export interface ReferralEntry {
  id: string;
  sourceEventId: string;
  beneficiaryType: 'player' | 'club';
  beneficiaryId: string;
  amountMinor: number;
  currency: string;
  basisMinor: number;
  basis: 'subscription_net' | 'member_earnings';
  entryType: 'accrual' | 'reversal';
  status: 'pending_review';
  reversesEntryId?: string;
}
export interface ReferralLedger {
  entries: ReferralEntry[];
  receipts: { event: ReferralEvent; settings: ReferralSettings }[];
}

function validateReferral(event: ReferralEvent, settings: ReferralSettings): void {
  [event.id, event.playerId, event.payerId].forEach(value => required(value, 'Referral identifier'));
  if (!['club_subscription', 'member_earning', 'signup'].includes(event.kind)) throw new Error('Referral event kind is invalid.');
  if (!['pending', 'settled', 'refunded'].includes(event.status)) throw new Error('Referral event status is invalid.');
  if (event.kind === 'club_subscription') required(event.referredClubId ?? '', 'Referred club ID');
  if (event.sponsorClubId !== undefined) required(event.sponsorClubId, 'Sponsor club ID');
  integer(event.eligibleNetMinor, 'Eligible net amount');
  if (!/^[A-Z]{3}$/.test(event.currency)) throw new Error('Use a three-letter currency code.');
  integer(settings.playerRateBps, 'Player rate');
  integer(settings.clubRateBps, 'Club rate');
  if (settings.playerRateBps > 10000 || settings.clubRateBps > 10000) throw new Error('A commission rate cannot exceed 100%.');
  if (typeof settings.playerClubEnabled !== 'boolean' || typeof settings.clubMemberEnabled !== 'boolean') throw new Error('Referral switches must be true or false.');
}

function commission(base: number, rateBps: number): number {
  const product = base * rateBps;
  if (!Number.isSafeInteger(product)) throw new Error('Commission calculation exceeds the safe money limit.');
  return Math.floor(product / 10000);
}

/** Preview only. Persist through applyReferralEvent so zero-value events dedupe too. */
export function calculateReferral(event: ReferralEvent, settings: ReferralSettings): ReferralEntry[] {
  validateReferral(event, settings);
  if (event.status !== 'settled' || event.kind === 'signup' || event.playerId === event.payerId) return [];
  const entries: ReferralEntry[] = [];
  const playerEarning = event.kind === 'member_earning' ? event.eligibleNetMinor :
    settings.playerClubEnabled ? commission(event.eligibleNetMinor, settings.playerRateBps) : 0;
  if (event.kind === 'club_subscription' && playerEarning > 0) {
    entries.push({ id: `${event.id}:player:${event.playerId}`, sourceEventId: event.id, beneficiaryType: 'player', beneficiaryId: event.playerId,
      amountMinor: playerEarning, currency: event.currency, basisMinor: event.eligibleNetMinor, basis: 'subscription_net', entryType: 'accrual', status: 'pending_review' });
  }
  const clubBonus = settings.clubMemberEnabled && event.sponsorClubId && event.sponsorClubId !== event.referredClubId ?
    commission(playerEarning, settings.clubRateBps) : 0;
  if (clubBonus > 0 && event.sponsorClubId) {
    // The club bonus is funded separately; the player's earned amount stays intact.
    entries.push({ id: `${event.id}:club:${event.sponsorClubId}`, sourceEventId: event.id, beneficiaryType: 'club', beneficiaryId: event.sponsorClubId,
      amountMinor: clubBonus, currency: event.currency, basisMinor: playerEarning, basis: 'member_earnings', entryType: 'accrual', status: 'pending_review' });
  }
  return entries;
}

function referralIdentity(event: ReferralEvent): string {
  return JSON.stringify([event.id, event.kind, event.eligibleNetMinor, event.currency, event.playerId, event.payerId, event.referredClubId ?? null, event.sponsorClubId ?? null]);
}

/** Immutable receipts prevent replay, retroactive switches and refund re-accrual. */
export function applyReferralEvent(ledger: ReferralLedger, event: ReferralEvent, settings: ReferralSettings): { ledger: ReferralLedger; added: ReferralEntry[]; duplicate: boolean } {
  validateReferral(event, settings);
  const receipts = ledger.receipts.filter(receipt => receipt.event.id === event.id);
  if (receipts.some(receipt => referralIdentity(receipt.event) !== referralIdentity(event))) throw new Error('This referral event ID was already used for different data.');
  if (receipts.some(receipt => receipt.event.status === event.status)) return { ledger, added: [], duplicate: true };
  if (receipts.some(receipt => receipt.event.status === 'refunded')) throw new Error('A refunded event cannot earn again.');
  if (event.status === 'pending' && receipts.some(receipt => receipt.event.status === 'settled')) throw new Error('A settled event cannot return to pending.');
  const added = event.status === 'refunded' ? ledger.entries
    .filter(entry => entry.sourceEventId === event.id && entry.entryType === 'accrual')
    .map(entry => ({ ...entry, id: `${entry.id}:reversal`, amountMinor: -entry.amountMinor, entryType: 'reversal' as const, reversesEntryId: entry.id })) : calculateReferral(event, settings);
  return { ledger: { entries: [...ledger.entries, ...added], receipts: [...ledger.receipts, { event: { ...event }, settings: { ...settings } }] }, added, duplicate: false };
}
