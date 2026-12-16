/** Local PostgreSQL integration checks; no network or live database is used.
 * Install @electric-sql/pglite@0.6.3 in a scratch folder, then set
 * PADEL_PGLITE_ROOT to that package directory to run this optional suite.
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = process.env.PADEL_PGLITE_ROOT;
const { PGlite } = await import(root ? pathToFileURL(path.join(root, 'dist/index.js')).href : '@electric-sql/pglite');
const { btree_gist } = await import(root ? pathToFileURL(path.join(root, 'dist/contrib/btree_gist.js')).href : '@electric-sql/pglite/contrib/btree_gist');
const db = new PGlite({ extensions: { btree_gist } });
after(async () => db.close());

const id = number => `00000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const clubA = id(1), clubB = id(2), manager = id(11), kitchen = id(12), host = id(13), stranger = id(14), scorer = id(15), otherHost = id(16);
const courtA = id(21), courtB = id(22), menuA = id(31), menuB = id(32), eventA = id(41), fixture = id(42), session = id(51);
const people = Array.from({ length: 8 }, (_, index) => id(100 + index));

await db.exec(`
  CREATE ROLE authenticated NOLOGIN;
  CREATE ROLE anon NOLOGIN;
  CREATE ROLE service_role NOLOGIN BYPASSRLS;
  CREATE SCHEMA auth;
  CREATE TABLE auth.users(id uuid PRIMARY KEY);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO authenticated, anon, service_role;
`);
await db.exec(await readFile(new URL('../supabase/migrations/0001_rough_hill.sql', import.meta.url), 'utf8'));
await db.exec(await readFile(new URL('../supabase/migrations/0002_chilli_pilot_foundation.sql', import.meta.url), 'utf8'));
await db.exec(`
  INSERT INTO auth.users(id) VALUES ${[manager, kitchen, host, stranger, scorer, otherHost].map(value => `('${value}')`).join(',')};
  INSERT INTO public.clubs(id,name,slug) VALUES ('${clubA}','Club A test','a-test'),('${clubB}','Club B test','b-test');
  INSERT INTO padel_pilot.staff_memberships(club_id,user_id,role) VALUES
    ('${clubA}','${manager}','manager'),('${clubA}','${kitchen}','kitchen'),('${clubA}','${host}','host'),('${clubB}','${stranger}','manager'),('${clubA}','${otherHost}','host');
  INSERT INTO padel_pilot.courts(club_id,id,name) VALUES ('${clubA}','${courtA}','A'),('${clubB}','${courtB}','B');
  INSERT INTO padel_pilot.players(club_id,id,display_name) VALUES ${people.map((value, index) => `('${clubA}','${value}','Player ${index + 1}')`).join(',')},('${clubB}','${id(200)}','Other player');
  INSERT INTO padel_pilot.menu_items(club_id,id,name,unit_price_minor) VALUES ('${clubA}','${menuA}','Water',5000),('${clubB}','${menuB}','Other menu',6000);
  INSERT INTO padel_pilot.events(club_id,id,name,host_user_id) VALUES ('${clubA}','${eventA}','Americano test','${host}');
  INSERT INTO padel_pilot.event_players(club_id,event_id,player_id) VALUES ${people.map(value => `('${clubA}','${eventA}','${value}')`).join(',')};
  INSERT INTO padel_pilot.event_matches(club_id,id,event_id,round,court_id,team_a1,team_a2,team_b1,team_b2,points_per_match)
    VALUES('${clubA}','${fixture}','${eventA}',1,'${courtA}','${people[0]}','${people[1]}','${people[2]}','${people[3]}',24);
  INSERT INTO padel_pilot.score_sessions(club_id,id,assigned_scorer_id,device_id) VALUES ('${clubA}','${session}','${scorer}','manual-watch');
  INSERT INTO padel_pilot.referral_settings(club_id,player_club_enabled,player_rate_bps,club_member_enabled,club_rate_bps) VALUES ('${clubA}',true,2000,true,1000);
`);

async function actAs(user, role = 'authenticated') {
  await db.exec('RESET ROLE');
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [user ?? '']);
  await db.exec(`SET ROLE ${role}`);
}
async function admin() { await db.exec('RESET ROLE'); }
async function query(sql, params = []) { return (await db.query(sql, params)).rows; }
async function reserve(key, start = '2030-01-01T10:00:00Z', end = '2030-01-01T11:00:00Z') {
  return (await query('SELECT padel_pilot.reserve_court($1,$2,$3,$4,$5,$6) AS id', [clubA, courtA, people[0], start, end, key]))[0].id;
}
async function newOrder(key = id(400)) {
  return (await query('SELECT padel_pilot.create_order($1,$2,$3,$4,$5) AS id', [clubA, 'PICKUP-7', JSON.stringify([{ product_id: menuA, quantity: 2, unit_price_minor: 1 }]), key, people[0]]))[0].id;
}

test('new tables reject anonymous reads and direct role or booking writes', async () => {
  await actAs(null, 'anon');
  await assert.rejects(query('SELECT * FROM padel_pilot.courts'), error => error.code === '42501');
  await actAs(manager);
  await assert.rejects(query('INSERT INTO padel_pilot.staff_memberships(club_id,user_id,role) VALUES($1,$2,$3)', [clubB, manager, 'manager']), error => error.code === '42501');
  await assert.rejects(query('DELETE FROM padel_pilot.bookings'), error => error.code === '42501');
});

test('RLS separates club staff, player data and event host assignment', async () => {
  await actAs(manager);
  assert.equal((await query('SELECT * FROM padel_pilot.players')).length, 8);
  assert.equal((await query('SELECT * FROM padel_pilot.courts WHERE club_id=$1', [clubB])).length, 0);
  await actAs(stranger);
  assert.equal((await query('SELECT * FROM padel_pilot.players')).length, 1);
  assert.equal((await query('SELECT * FROM padel_pilot.events')).length, 0);
  await actAs(otherHost);
  assert.equal((await query('SELECT * FROM padel_pilot.event_matches')).length, 0);
  assert.equal((await query('SELECT * FROM padel_pilot.event_roster_names')).length, 0);
  await actAs(host);
  const roster = await query('SELECT * FROM padel_pilot.event_roster_names');
  assert.equal(roster.length, 8); assert.equal(roster[0].display_name, 'Player 1');
  assert.equal((await query('SELECT * FROM padel_pilot.players')).length, 0);
});

test('booking RPC is idempotent and the database blocks intersecting time ranges', async () => {
  await actAs(manager);
  const first = await reserve(id(300));
  assert.equal(await reserve(id(300)), first);
  await assert.rejects(reserve(id(301), '2030-01-01T10:30:00Z', '2030-01-01T11:30:00Z'), error => error.code === '23P01');
  assert.ok(await reserve(id(302), '2030-01-01T11:00:00Z', '2030-01-01T12:00:00Z'));
  await assert.rejects(reserve(id(300), '2030-01-01T13:00:00Z', '2030-01-01T14:00:00Z'), /Idempotency key conflict/);
  await actAs(stranger);
  await assert.rejects(reserve(id(303)), error => error.code === '42501');
});

test('composite foreign keys reject cross-club court and player references', async () => {
  await admin();
  await assert.rejects(query(`INSERT INTO padel_pilot.bookings(club_id,court_id,player_id,start_at,end_at,status,request_key,created_by) VALUES($1,$2,$3,'2030-01-02T10:00Z','2030-01-02T11:00Z','confirmed',$4,$5)`, [clubA, courtB, people[0], id(304), manager]), error => error.code === '23503');
  await assert.rejects(query(`INSERT INTO padel_pilot.bookings(club_id,court_id,player_id,start_at,end_at,status,request_key,created_by) VALUES($1,$2,$3,'2030-01-02T10:00Z','2030-01-02T11:00Z','confirmed',$4,$5)`, [clubA, courtA, id(200), id(305), manager]), error => error.code === '23503');
  await assert.rejects(query(`INSERT INTO padel_pilot.bookings(club_id,court_id,player_id,start_at,end_at,status,authority,request_key,created_by) VALUES($1,$2,$3,'2030-01-02T10:00Z','2030-01-02T11:00Z','confirmed','external_snapshot',$4,$5)`, [clubA, courtA, people[0], id(308), manager]), error => error.code === '23514');
});

test('expired holds are released inside the booking transaction', async () => {
  await admin();
  await query(`INSERT INTO padel_pilot.bookings(club_id,court_id,player_id,start_at,end_at,status,hold_expires_at,request_key,created_by) VALUES($1,$2,$3,'2030-01-03T10:00Z','2030-01-03T11:00Z','held',now()-interval '1 minute',$4,$5)`, [clubA, courtA, people[0], id(306), manager]);
  await actAs(manager);
  assert.ok(await reserve(id(307), '2030-01-03T10:00Z', '2030-01-03T11:00Z'));
  assert.equal((await query('SELECT status FROM padel_pilot.bookings WHERE request_key=$1', [id(306)]))[0].status, 'cancelled');
});

let orderId;
test('orders take prices from the club menu and dedupe requests', async () => {
  await actAs(manager);
  orderId = await newOrder();
  assert.equal(await newOrder(), orderId);
  assert.equal(Number((await query('SELECT total_minor FROM padel_pilot.orders WHERE id=$1', [orderId]))[0].total_minor), 10000);
  await assert.rejects(query('SELECT padel_pilot.create_order($1,$2,$3,$4)', [clubA, 'P7', JSON.stringify([{ product_id: menuB, quantity: 1 }]), id(401)]), /unavailable/);
  await assert.rejects(query('SELECT padel_pilot.create_order($1,$2,$3,$4)', [clubA, 'P7', JSON.stringify([{ product_id: menuA, quantity: 0 }]), id(402)]), /Invalid item quantity/);
});

test('kitchen reads prep-only fields and can advance only valid prep stages', async () => {
  await actAs(kitchen);
  assert.equal((await query('SELECT * FROM padel_pilot.orders')).length, 0);
  const prep = (await query('SELECT * FROM padel_pilot.kitchen_queue WHERE id=$1', [orderId]))[0];
  assert.ok(prep); assert.equal('player_id' in prep, false); assert.equal('total_minor' in prep, false); assert.equal('request_payload' in prep, false);
  assert.equal((await query('SELECT padel_pilot.advance_order($1,$2,0,$3) AS revision', [clubA, orderId, 'accepted']))[0].revision, 1);
  await assert.rejects(query('SELECT padel_pilot.advance_order($1,$2,1,$3)', [clubA, orderId, 'collected']), error => error.code === '42501');
  await assert.rejects(query('SELECT padel_pilot.advance_order($1,$2,0,$3)', [clubA, orderId, 'preparing']), /revision conflict/);
  await assert.rejects(query('UPDATE padel_pilot.orders SET status=$1 WHERE id=$2', ['collected', orderId]), error => error.code === '42501');
  await actAs(stranger);
  assert.equal((await query('SELECT * FROM padel_pilot.kitchen_queue')).length, 0);
});

test('only the event host or manager can confirm an exact fixed-point result', async () => {
  await actAs(otherHost);
  await assert.rejects(query('SELECT padel_pilot.submit_event_result($1,$2,0,15,9,$3)', [clubA, fixture, 'confirmed']), error => error.code === '42501');
  await actAs(host);
  await assert.rejects(query('SELECT padel_pilot.submit_event_result($1,$2,0,15,8,$3)', [clubA, fixture, 'confirmed']), /Invalid fixed-point result/);
  assert.equal((await query('SELECT padel_pilot.submit_event_result($1,$2,0,15,9,$3) AS revision', [clubA, fixture, 'confirmed']))[0].revision, 1);
  await assert.rejects(query('SELECT padel_pilot.submit_event_result($1,$2,1,14,10,$3)', [clubA, fixture, 'confirmed']), /Dispute a confirmed/);
  assert.equal((await query('SELECT padel_pilot.submit_event_result($1,$2,1,15,9,$3) AS revision', [clubA, fixture, 'disputed']))[0].revision, 2);
  await assert.rejects(query('SELECT padel_pilot.submit_event_result($1,$2,2,14,10,$3)', [clubA, fixture, 'confirmed']), /Return disputed/);
});

test('score RPC enforces assigned scorer, device, event identity and next revision', async () => {
  const args = [clubA, session, 'watch-session:1', 1, 'A', 'manual-watch', '2030-01-01T10:00Z'];
  const sql = 'SELECT padel_pilot.append_score_event($1,$2,$3,$4,$5,$6,$7) AS revision';
  await actAs(manager);
  await assert.rejects(query(sql, args), error => error.code === '42501');
  await actAs(scorer);
  assert.equal((await query(sql, args))[0].revision, 1);
  assert.equal((await query(sql, args))[0].revision, 1);
  await assert.rejects(query(sql, args.map((value, index) => index === 4 ? 'B' : value)), /Idempotency key conflict/);
  await assert.rejects(query(sql, [clubA, session, 'watch-session:3', 3, 'B', 'manual-watch', '2030-01-01T10:01Z']), /Score revision conflict/);
  await assert.rejects(query(sql, [clubA, session, 'watch-session:2', 2, 'B', 'different-watch', '2030-01-01T10:01Z']), /Invalid score event/);
  const state = (await query('SELECT revision,rally_log FROM padel_pilot.score_sessions'))[0];
  assert.equal(state.revision, 1); assert.equal(state.rally_log, '0');
});

test('club opt-out changes only the club switch; ledger and audit writes stay server-only', async () => {
  await actAs(manager);
  assert.equal((await query('SELECT padel_pilot.set_club_member_commission($1,false) AS enabled', [clubA]))[0].enabled, false);
  const settings = (await query('SELECT * FROM padel_pilot.referral_settings WHERE club_id=$1', [clubA]))[0];
  assert.equal(settings.player_club_enabled, true); assert.equal(settings.player_rate_bps, 2000); assert.equal(settings.club_rate_bps, 1000); assert.equal(settings.club_member_enabled, false);
  await assert.rejects(query('UPDATE padel_pilot.referral_settings SET player_rate_bps=9999'), error => error.code === '42501');
  await assert.rejects(query('DELETE FROM padel_pilot.referral_ledger'), error => error.code === '42501');
  await assert.rejects(query('DELETE FROM padel_pilot.audit_log'), error => error.code === '42501');
  await actAs(kitchen);
  await assert.rejects(query('SELECT padel_pilot.set_club_member_commission($1,true)', [clubA]), error => error.code === '42501');
});
