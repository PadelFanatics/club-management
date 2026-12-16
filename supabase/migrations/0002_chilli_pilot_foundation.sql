-- Chilli pilot foundation; additive to the legacy app.
-- Apply to a test database first. No live provider, payment or watch connection.
-- A trusted server provisions staff memberships; clients cannot grant roles.
-- This namespace is not exposed by Supabase/PostgREST by this migration.

BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA IF NOT EXISTS padel_pilot;
REVOKE ALL ON SCHEMA padel_pilot FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA padel_pilot TO authenticated, service_role;

CREATE TABLE padel_pilot.staff_memberships (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  role text NOT NULL CHECK (role IN ('manager', 'reception', 'host', 'kitchen')),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (club_id, user_id, role)
);

CREATE FUNCTION padel_pilot.has_role(p_club_id uuid, p_roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM padel_pilot.staff_memberships AS s
    WHERE s.club_id = p_club_id AND s.user_id = auth.uid()
      AND s.active AND s.role = ANY(p_roles)
  );
$$;

CREATE TABLE padel_pilot.courts (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (club_id, id)
);

CREATE TABLE padel_pilot.players (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  global_user_id uuid REFERENCES auth.users(id),
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 100),
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, global_user_id)
);

CREATE TABLE padel_pilot.bookings (
  club_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  court_id uuid NOT NULL,
  player_id uuid NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('held', 'confirmed', 'cancelled')),
  hold_expires_at timestamptz,
  authority text NOT NULL DEFAULT 'pilot' CHECK (authority IN ('pilot', 'external_snapshot')),
  external_reference text,
  request_key uuid NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, request_key),
  FOREIGN KEY (club_id, court_id) REFERENCES padel_pilot.courts(club_id, id),
  FOREIGN KEY (club_id, player_id) REFERENCES padel_pilot.players(club_id, id),
  CHECK (end_at > start_at),
  CHECK (status <> 'held' OR hold_expires_at IS NOT NULL),
  CHECK (authority <> 'external_snapshot' OR (external_reference IS NOT NULL AND length(btrim(external_reference)) > 0)),
  EXCLUDE USING gist (
    club_id WITH =, court_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&
  ) WHERE (status IN ('held', 'confirmed'))
);

CREATE TABLE padel_pilot.menu_items (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  unit_price_minor bigint NOT NULL CHECK (unit_price_minor BETWEEN 0 AND 1000000000),
  currency text NOT NULL DEFAULT 'THB' CHECK (currency ~ '^[A-Z]{3}$'),
  available boolean NOT NULL DEFAULT true,
  PRIMARY KEY (club_id, id)
);

CREATE TABLE padel_pilot.orders (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  player_id uuid,
  pickup_reference text NOT NULL CHECK (length(btrim(pickup_reference)) BETWEEN 1 AND 80),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'accepted', 'preparing', 'ready', 'collected', 'cancelled')),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  total_minor bigint NOT NULL CHECK (total_minor >= 0),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  request_key uuid NOT NULL,
  request_payload jsonb NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, request_key),
  FOREIGN KEY (club_id, player_id) REFERENCES padel_pilot.players(club_id, id)
);

CREATE TABLE padel_pilot.order_items (
  club_id uuid NOT NULL,
  order_id uuid NOT NULL,
  product_id uuid NOT NULL,
  item_name text NOT NULL,
  unit_price_minor bigint NOT NULL CHECK (unit_price_minor BETWEEN 0 AND 1000000000),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 1000),
  line_total_minor bigint GENERATED ALWAYS AS (unit_price_minor * quantity) STORED,
  PRIMARY KEY (club_id, order_id, product_id),
  FOREIGN KEY (club_id, order_id) REFERENCES padel_pilot.orders(club_id, id),
  FOREIGN KEY (club_id, product_id) REFERENCES padel_pilot.menu_items(club_id, id)
);

CREATE TABLE padel_pilot.events (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  host_user_id uuid NOT NULL REFERENCES auth.users(id),
  format text NOT NULL DEFAULT 'americano_8' CHECK (format = 'americano_8'),
  points_per_match integer NOT NULL DEFAULT 24 CHECK (points_per_match BETWEEN 1 AND 1000),
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, id, points_per_match)
);

CREATE TABLE padel_pilot.event_players (
  club_id uuid NOT NULL,
  event_id uuid NOT NULL,
  player_id uuid NOT NULL,
  PRIMARY KEY (club_id, event_id, player_id),
  FOREIGN KEY (club_id, event_id) REFERENCES padel_pilot.events(club_id, id),
  FOREIGN KEY (club_id, player_id) REFERENCES padel_pilot.players(club_id, id)
);

CREATE TABLE padel_pilot.event_matches (
  club_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL,
  round integer NOT NULL CHECK (round BETWEEN 1 AND 7),
  court_id uuid NOT NULL,
  team_a1 uuid NOT NULL, team_a2 uuid NOT NULL,
  team_b1 uuid NOT NULL, team_b2 uuid NOT NULL,
  points_per_match integer NOT NULL,
  score_a integer CHECK (score_a >= 0),
  score_b integer CHECK (score_b >= 0),
  result_status text NOT NULL DEFAULT 'provisional' CHECK (result_status IN ('provisional', 'confirmed', 'disputed')),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  confirmed_by uuid REFERENCES auth.users(id),
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, event_id, round, court_id),
  FOREIGN KEY (club_id, court_id) REFERENCES padel_pilot.courts(club_id, id),
  FOREIGN KEY (club_id, event_id, points_per_match) REFERENCES padel_pilot.events(club_id, id, points_per_match),
  FOREIGN KEY (club_id, event_id, team_a1) REFERENCES padel_pilot.event_players(club_id, event_id, player_id),
  FOREIGN KEY (club_id, event_id, team_a2) REFERENCES padel_pilot.event_players(club_id, event_id, player_id),
  FOREIGN KEY (club_id, event_id, team_b1) REFERENCES padel_pilot.event_players(club_id, event_id, player_id),
  FOREIGN KEY (club_id, event_id, team_b2) REFERENCES padel_pilot.event_players(club_id, event_id, player_id),
  CHECK (team_a1 <> team_a2 AND team_a1 <> team_b1 AND team_a1 <> team_b2 AND team_a2 <> team_b1 AND team_a2 <> team_b2 AND team_b1 <> team_b2),
  CHECK (result_status <> 'confirmed' OR (score_a IS NOT NULL AND score_b IS NOT NULL AND score_a + score_b = points_per_match AND confirmed_by IS NOT NULL))
);

CREATE TABLE padel_pilot.score_sessions (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  booking_id uuid,
  assigned_scorer_id uuid NOT NULL REFERENCES auth.users(id),
  device_id text NOT NULL CHECK (length(device_id) BETWEEN 1 AND 128),
  format text NOT NULL DEFAULT 'standard_padel' CHECK (format = 'standard_padel'),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  rally_log text NOT NULL DEFAULT '' CHECK (rally_log ~ '^[01]*$' AND length(rally_log) <= 10000),
  result_status text NOT NULL DEFAULT 'provisional' CHECK (result_status IN ('provisional', 'confirmed', 'disputed')),
  PRIMARY KEY (club_id, id),
  FOREIGN KEY (club_id, booking_id) REFERENCES padel_pilot.bookings(club_id, id)
);

CREATE TABLE padel_pilot.score_events (
  club_id uuid NOT NULL,
  session_id uuid NOT NULL,
  event_id text NOT NULL CHECK (length(event_id) BETWEEN 1 AND 400),
  revision integer NOT NULL CHECK (revision > 0),
  team text NOT NULL CHECK (team IN ('A', 'B')),
  device_id text NOT NULL,
  recorded_at timestamptz NOT NULL,
  actor_id uuid NOT NULL REFERENCES auth.users(id),
  PRIMARY KEY (club_id, session_id, event_id),
  UNIQUE (club_id, session_id, revision),
  FOREIGN KEY (club_id, session_id) REFERENCES padel_pilot.score_sessions(club_id, id)
);

CREATE TABLE padel_pilot.ranking_snapshots (
  club_id uuid NOT NULL,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL,
  source text NOT NULL CHECK (length(btrim(source)) > 0),
  raw_value text NOT NULL CHECK (length(btrim(raw_value)) > 0),
  scale_label text NOT NULL CHECK (length(btrim(scale_label)) > 0),
  captured_at timestamptz NOT NULL,
  verification text NOT NULL DEFAULT 'self_reported' CHECK (verification IN ('self_reported', 'staff_checked', 'provider_verified')),
  source_reference text,
  PRIMARY KEY (club_id, id),
  FOREIGN KEY (club_id, player_id) REFERENCES padel_pilot.players(club_id, id),
  CHECK (verification = 'self_reported' OR (source_reference IS NOT NULL AND length(btrim(source_reference)) > 0))
);

CREATE TABLE padel_pilot.referral_settings (
  club_id uuid PRIMARY KEY REFERENCES public.clubs(id),
  player_club_enabled boolean NOT NULL DEFAULT false,
  player_rate_bps integer NOT NULL DEFAULT 0 CHECK (player_rate_bps BETWEEN 0 AND 10000),
  club_member_enabled boolean NOT NULL DEFAULT false,
  club_rate_bps integer NOT NULL DEFAULT 0 CHECK (club_rate_bps BETWEEN 0 AND 10000),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE padel_pilot.referral_receipts (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  source_event_id text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'settled', 'refunded')),
  immutable_payload jsonb NOT NULL,
  settings_snapshot jsonb NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, source_event_id, status)
);

CREATE TABLE padel_pilot.referral_ledger (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  source_event_id text NOT NULL,
  beneficiary_type text NOT NULL CHECK (beneficiary_type IN ('player', 'club')),
  beneficiary_id text NOT NULL,
  amount_minor bigint NOT NULL,
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  entry_type text NOT NULL CHECK (entry_type IN ('accrual', 'reversal')),
  status text NOT NULL DEFAULT 'pending_review' CHECK (status = 'pending_review'),
  reverses_entry_id uuid,
  PRIMARY KEY (club_id, id),
  UNIQUE (club_id, source_event_id, beneficiary_type, beneficiary_id, entry_type),
  FOREIGN KEY (club_id, reverses_entry_id) REFERENCES padel_pilot.referral_ledger(club_id, id),
  CHECK ((entry_type = 'accrual' AND amount_minor > 0 AND reverses_entry_id IS NULL) OR (entry_type = 'reversal' AND amount_minor < 0 AND reverses_entry_id IS NOT NULL))
);

CREATE TABLE padel_pilot.audit_log (
  club_id uuid NOT NULL REFERENCES public.clubs(id),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES auth.users(id),
  action text NOT NULL,
  resource_id uuid NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (club_id, id)
);

-- Read access is granted per role. All table writes remain server-only.
DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['staff_memberships','courts','players','bookings','menu_items','orders','order_items','events','event_players','event_matches','score_sessions','score_events','ranking_snapshots','referral_settings','referral_receipts','referral_ledger','audit_log']
  LOOP
    EXECUTE format('ALTER TABLE padel_pilot.%I ENABLE ROW LEVEL SECURITY', name);
  END LOOP;
END;
$$;

CREATE POLICY own_staff_role ON padel_pilot.staff_memberships FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY staff_courts ON padel_pilot.courts FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception','host']));
CREATE POLICY player_directory ON padel_pilot.players FOR SELECT TO authenticated USING (global_user_id = auth.uid() OR padel_pilot.has_role(club_id, ARRAY['manager','reception']));
CREATE POLICY desk_bookings ON padel_pilot.bookings FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception']));
CREATE POLICY staff_menu ON padel_pilot.menu_items FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception','kitchen']));
CREATE POLICY desk_orders ON padel_pilot.orders FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception']));
CREATE POLICY desk_order_items ON padel_pilot.order_items FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception']));
CREATE POLICY event_staff ON padel_pilot.events FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception']) OR (host_user_id = auth.uid() AND padel_pilot.has_role(club_id, ARRAY['host'])));
CREATE POLICY event_roster ON padel_pilot.event_players FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM padel_pilot.events e WHERE e.club_id = event_players.club_id AND e.id = event_players.event_id));
CREATE POLICY event_fixtures ON padel_pilot.event_matches FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM padel_pilot.events e WHERE e.club_id = event_matches.club_id AND e.id = event_matches.event_id));
CREATE POLICY assigned_score_session ON padel_pilot.score_sessions FOR SELECT TO authenticated USING (assigned_scorer_id = auth.uid() OR padel_pilot.has_role(club_id, ARRAY['manager']));
CREATE POLICY assigned_score_events ON padel_pilot.score_events FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM padel_pilot.score_sessions s WHERE s.club_id = score_events.club_id AND s.id = score_events.session_id));
CREATE POLICY own_ranking ON padel_pilot.ranking_snapshots FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager','reception']) OR EXISTS (SELECT 1 FROM padel_pilot.players p WHERE p.club_id = ranking_snapshots.club_id AND p.id = ranking_snapshots.player_id AND p.global_user_id = auth.uid()));
CREATE POLICY owner_referral_settings ON padel_pilot.referral_settings FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager']));
CREATE POLICY owner_referral_receipts ON padel_pilot.referral_receipts FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager']));
CREATE POLICY owner_referral_ledger ON padel_pilot.referral_ledger FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager']));
CREATE POLICY owner_audit ON padel_pilot.audit_log FOR SELECT TO authenticated USING (padel_pilot.has_role(club_id, ARRAY['manager']));

-- The owner-executed view returns only prep data after checking this caller's role.
CREATE VIEW padel_pilot.kitchen_queue WITH (security_barrier = true) AS
SELECT o.club_id, o.id, o.pickup_reference, o.status, o.revision, o.created_at,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('name', i.item_name, 'quantity', i.quantity) ORDER BY i.item_name)
            FROM padel_pilot.order_items i WHERE i.club_id = o.club_id AND i.order_id = o.id), '[]'::jsonb) AS items
FROM padel_pilot.orders o
WHERE padel_pilot.has_role(o.club_id, ARRAY['manager','reception','kitchen']);

CREATE VIEW padel_pilot.event_roster_names WITH (security_barrier = true) AS
SELECT ep.club_id, ep.event_id, ep.player_id, p.display_name
FROM padel_pilot.event_players ep
JOIN padel_pilot.events e ON e.club_id = ep.club_id AND e.id = ep.event_id
JOIN padel_pilot.players p ON p.club_id = ep.club_id AND p.id = ep.player_id
WHERE padel_pilot.has_role(ep.club_id, ARRAY['manager','reception'])
   OR (e.host_user_id = auth.uid() AND padel_pilot.has_role(ep.club_id, ARRAY['host']));

CREATE FUNCTION padel_pilot.reserve_court(
  p_club_id uuid, p_court_id uuid, p_player_id uuid, p_start_at timestamptz,
  p_end_at timestamptz, p_request_key uuid, p_status text DEFAULT 'confirmed', p_hold_expires_at timestamptz DEFAULT NULL
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE prior padel_pilot.bookings; booking_id uuid;
BEGIN
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager','reception']) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF p_request_key IS NULL OR p_status NOT IN ('held','confirmed') OR p_start_at IS NULL OR p_end_at IS NULL OR p_end_at <= p_start_at THEN RAISE EXCEPTION 'Invalid booking'; END IF;
  IF p_status = 'held' AND (p_hold_expires_at IS NULL OR p_hold_expires_at <= now()) THEN RAISE EXCEPTION 'A hold needs a future expiry'; END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_club_id::text || ':booking:' || p_request_key::text, 0));
  SELECT * INTO prior FROM padel_pilot.bookings WHERE club_id = p_club_id AND request_key = p_request_key;
  IF FOUND THEN
    IF prior.court_id IS DISTINCT FROM p_court_id OR prior.player_id IS DISTINCT FROM p_player_id OR prior.start_at IS DISTINCT FROM p_start_at OR prior.end_at IS DISTINCT FROM p_end_at OR prior.status IS DISTINCT FROM p_status OR prior.hold_expires_at IS DISTINCT FROM p_hold_expires_at THEN RAISE EXCEPTION 'Idempotency key conflict'; END IF;
    RETURN prior.id;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM padel_pilot.courts WHERE club_id = p_club_id AND id = p_court_id AND active) THEN RAISE EXCEPTION 'Court is not available'; END IF;
  UPDATE padel_pilot.bookings SET status = 'cancelled' WHERE club_id = p_club_id AND court_id = p_court_id AND status = 'held' AND hold_expires_at <= now();
  INSERT INTO padel_pilot.bookings(club_id,court_id,player_id,start_at,end_at,status,hold_expires_at,request_key,created_by)
  VALUES(p_club_id,p_court_id,p_player_id,p_start_at,p_end_at,p_status,p_hold_expires_at,p_request_key,auth.uid()) RETURNING id INTO booking_id;
  INSERT INTO padel_pilot.audit_log(club_id,actor_id,action,resource_id) VALUES(p_club_id,auth.uid(),'booking.created',booking_id);
  RETURN booking_id;
END;
$$;

CREATE FUNCTION padel_pilot.create_order(p_club_id uuid, p_pickup_reference text, p_items jsonb, p_request_key uuid, p_player_id uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE prior padel_pilot.orders; order_id uuid; item_count integer; valid_count integer; total bigint; code text; payload jsonb;
BEGIN
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager','reception']) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF p_request_key IS NULL OR jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid order'; END IF;
  item_count := jsonb_array_length(p_items);
  IF item_count < 1 OR item_count > 50 OR length(btrim(p_pickup_reference)) NOT BETWEEN 1 AND 80 OR p_pickup_reference IS NULL THEN RAISE EXCEPTION 'Invalid order'; END IF;
  payload := jsonb_build_object('items',p_items,'pickup',p_pickup_reference,'player',p_player_id);
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_club_id::text || ':order:' || p_request_key::text, 0));
  SELECT * INTO prior FROM padel_pilot.orders WHERE club_id = p_club_id AND request_key = p_request_key;
  IF FOUND THEN
    IF prior.request_payload IS DISTINCT FROM payload THEN RAISE EXCEPTION 'Idempotency key conflict'; END IF;
    RETURN prior.id;
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer) WHERE quantity IS NULL OR quantity NOT BETWEEN 1 AND 1000 OR product_id IS NULL) THEN RAISE EXCEPTION 'Invalid item quantity'; END IF;
  IF (SELECT count(DISTINCT product_id) FROM jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer)) <> item_count THEN RAISE EXCEPTION 'Duplicate menu item'; END IF;
  PERFORM 1 FROM padel_pilot.menu_items m JOIN jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer) ON m.id = q.product_id WHERE m.club_id = p_club_id FOR SHARE OF m;
  SELECT count(*),sum(m.unit_price_minor * q.quantity),min(m.currency) INTO valid_count,total,code
    FROM jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer)
    JOIN padel_pilot.menu_items m ON m.club_id = p_club_id AND m.id = q.product_id AND m.available;
  IF valid_count <> item_count OR (SELECT count(DISTINCT m.currency) FROM jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer) JOIN padel_pilot.menu_items m ON m.club_id = p_club_id AND m.id = q.product_id) <> 1 THEN RAISE EXCEPTION 'Menu item is unavailable or uses a different currency'; END IF;
  INSERT INTO padel_pilot.orders(club_id,player_id,pickup_reference,currency,total_minor,request_key,request_payload,created_by)
    VALUES(p_club_id,p_player_id,p_pickup_reference,code,total,p_request_key,payload,auth.uid()) RETURNING id INTO order_id;
  INSERT INTO padel_pilot.order_items(club_id,order_id,product_id,item_name,unit_price_minor,quantity)
    SELECT p_club_id,order_id,m.id,m.name,m.unit_price_minor,q.quantity FROM jsonb_to_recordset(p_items) AS q(product_id uuid,quantity integer)
    JOIN padel_pilot.menu_items m ON m.club_id = p_club_id AND m.id = q.product_id;
  INSERT INTO padel_pilot.audit_log(club_id,actor_id,action,resource_id) VALUES(p_club_id,auth.uid(),'order.created',order_id);
  RETURN order_id;
END;
$$;

CREATE FUNCTION padel_pilot.advance_order(p_club_id uuid, p_order_id uuid, p_expected_revision integer, p_next_status text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE current_order padel_pilot.orders; new_revision integer;
BEGIN
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager','reception','kitchen']) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager','reception']) AND p_next_status NOT IN ('accepted','preparing','ready') THEN RAISE EXCEPTION 'Kitchen can change prep status only' USING ERRCODE = '42501'; END IF;
  SELECT * INTO current_order FROM padel_pilot.orders WHERE club_id = p_club_id AND id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF current_order.revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'Order revision conflict'; END IF;
  IF current_order.status = p_next_status THEN RETURN current_order.revision; END IF;
  IF NOT ((current_order.status = 'new' AND p_next_status IN ('accepted','cancelled')) OR (current_order.status = 'accepted' AND p_next_status IN ('preparing','cancelled')) OR (current_order.status = 'preparing' AND p_next_status IN ('ready','cancelled')) OR (current_order.status = 'ready' AND p_next_status IN ('collected','cancelled'))) THEN RAISE EXCEPTION 'Invalid order transition'; END IF;
  UPDATE padel_pilot.orders SET status = p_next_status, revision = revision + 1 WHERE club_id = p_club_id AND id = p_order_id RETURNING revision INTO new_revision;
  INSERT INTO padel_pilot.audit_log(club_id,actor_id,action,resource_id,detail) VALUES(p_club_id,auth.uid(),'order.status',p_order_id,jsonb_build_object('from',current_order.status,'to',p_next_status));
  RETURN new_revision;
END;
$$;

CREATE FUNCTION padel_pilot.submit_event_result(p_club_id uuid, p_match_id uuid, p_expected_revision integer, p_score_a integer, p_score_b integer, p_status text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE fixture padel_pilot.event_matches; host_id uuid; new_revision integer;
BEGIN
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager','host']) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  SELECT * INTO fixture FROM padel_pilot.event_matches WHERE club_id = p_club_id AND id = p_match_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
  SELECT host_user_id INTO host_id FROM padel_pilot.events WHERE club_id = p_club_id AND id = fixture.event_id;
  IF NOT (padel_pilot.has_role(p_club_id, ARRAY['manager']) OR (host_id = auth.uid() AND padel_pilot.has_role(p_club_id, ARRAY['host']))) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF fixture.revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'Result revision conflict'; END IF;
  IF p_status IS NULL OR p_status NOT IN ('provisional','confirmed','disputed') OR p_score_a IS NULL OR p_score_b IS NULL OR p_score_a < 0 OR p_score_b < 0 OR p_score_a + p_score_b <> fixture.points_per_match THEN RAISE EXCEPTION 'Invalid fixed-point result'; END IF;
  IF fixture.result_status = 'disputed' AND p_status <> 'provisional' THEN RAISE EXCEPTION 'Return disputed result to review first'; END IF;
  IF fixture.result_status = 'confirmed' AND p_status <> 'disputed' THEN RAISE EXCEPTION 'Dispute a confirmed result before changing it'; END IF;
  UPDATE padel_pilot.event_matches SET score_a = p_score_a, score_b = p_score_b, result_status = p_status, revision = revision + 1, confirmed_by = CASE WHEN p_status = 'confirmed' THEN auth.uid() ELSE NULL END
  WHERE club_id = p_club_id AND id = p_match_id RETURNING revision INTO new_revision;
  INSERT INTO padel_pilot.audit_log(club_id,actor_id,action,resource_id,detail) VALUES(p_club_id,auth.uid(),'event.result',p_match_id,jsonb_build_object('previous_status',fixture.result_status,'previous_score_a',fixture.score_a,'previous_score_b',fixture.score_b,'status',p_status,'score_a',p_score_a,'score_b',p_score_b,'revision',new_revision));
  RETURN new_revision;
END;
$$;

CREATE FUNCTION padel_pilot.append_score_event(p_club_id uuid, p_session_id uuid, p_event_id text, p_revision integer, p_team text, p_device_id text, p_recorded_at timestamptz)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE session padel_pilot.score_sessions; prior padel_pilot.score_events;
BEGIN
  SELECT * INTO session FROM padel_pilot.score_sessions WHERE club_id = p_club_id AND id = p_session_id AND assigned_scorer_id = auth.uid() FOR UPDATE;
  IF NOT FOUND OR session.assigned_scorer_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF p_event_id IS NULL OR p_revision IS NULL OR p_recorded_at IS NULL OR p_team IS NULL OR p_team NOT IN ('A','B') OR p_device_id IS DISTINCT FROM session.device_id THEN RAISE EXCEPTION 'Invalid score event'; END IF;
  SELECT * INTO prior FROM padel_pilot.score_events WHERE club_id = p_club_id AND session_id = p_session_id AND event_id = p_event_id;
  IF FOUND THEN
    IF prior.revision IS DISTINCT FROM p_revision OR prior.team IS DISTINCT FROM p_team OR prior.device_id IS DISTINCT FROM p_device_id OR prior.recorded_at IS DISTINCT FROM p_recorded_at THEN RAISE EXCEPTION 'Idempotency key conflict'; END IF;
    RETURN session.revision;
  END IF;
  IF session.result_status <> 'provisional' OR p_revision <> session.revision + 1 THEN RAISE EXCEPTION 'Score revision conflict'; END IF;
  INSERT INTO padel_pilot.score_events(club_id,session_id,event_id,revision,team,device_id,recorded_at,actor_id) VALUES(p_club_id,p_session_id,p_event_id,p_revision,p_team,p_device_id,p_recorded_at,auth.uid());
  UPDATE padel_pilot.score_sessions SET revision = p_revision, rally_log = rally_log || CASE WHEN p_team = 'A' THEN '0' ELSE '1' END WHERE club_id = p_club_id AND id = p_session_id;
  RETURN p_revision;
END;
$$;

-- Only the club-member bonus switch is club-controlled. Rates and player terms
-- remain server-managed; a club cannot disable its members' player commissions.
CREATE FUNCTION padel_pilot.set_club_member_commission(p_club_id uuid, p_enabled boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NOT padel_pilot.has_role(p_club_id, ARRAY['manager']) THEN RAISE EXCEPTION 'Not permitted' USING ERRCODE = '42501'; END IF;
  IF p_enabled IS NULL THEN RAISE EXCEPTION 'Choose on or off'; END IF;
  INSERT INTO padel_pilot.referral_settings(club_id,club_member_enabled) VALUES(p_club_id,p_enabled)
    ON CONFLICT(club_id) DO UPDATE SET club_member_enabled = excluded.club_member_enabled, updated_at = now();
  INSERT INTO padel_pilot.audit_log(club_id,actor_id,action,resource_id,detail) VALUES(p_club_id,auth.uid(),'referral.club_switch',p_club_id,jsonb_build_object('enabled',p_enabled));
  RETURN p_enabled;
END;
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA padel_pilot FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA padel_pilot FROM PUBLIC, anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA padel_pilot TO service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA padel_pilot TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.has_role(uuid,text[]) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION padel_pilot.reserve_court(uuid,uuid,uuid,timestamptz,timestamptz,uuid,text,timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.create_order(uuid,text,jsonb,uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.advance_order(uuid,uuid,integer,text) TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.submit_event_result(uuid,uuid,integer,integer,integer,text) TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.append_score_event(uuid,uuid,text,integer,text,text,timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION padel_pilot.set_club_member_commission(uuid,boolean) TO authenticated;

COMMENT ON SCHEMA padel_pilot IS 'Test-first club foundation; current booking provider remains authoritative until a verified cutover.';
COMMENT ON TABLE padel_pilot.referral_ledger IS 'Review ledger only. No payout connector. Trusted server must validate settled source events, attribution, refunds and receipts in one transaction.';
COMMENT ON TABLE padel_pilot.score_sessions IS 'Manual standard-padel bridge. Native watch transport, pairing and result confirmation are separate work.';
COMMIT;
