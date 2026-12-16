CREATE TABLE public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  host_player_id uuid,
  phase text NOT NULL DEFAULT 'lobby',
  category text,
  item_order jsonb NOT NULL DEFAULT '[]'::jsonb,
  round integer NOT NULL DEFAULT 0,
  round_started_at timestamptz,
  reveal_round integer NOT NULL DEFAULT 0,
  phase_started_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  token text NOT NULL,
  name text NOT NULL,
  country text NOT NULL,
  color text NOT NULL,
  ready boolean NOT NULL DEFAULT false,
  category_vote text,
  back boolean NOT NULL DEFAULT false,
  left_at timestamptz,
  last_seen timestamptz NOT NULL DEFAULT now(),
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX players_room_id_idx ON public.players (room_id, joined_at);

CREATE TABLE public.answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round integer NOT NULL,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  text text NOT NULL,
  time_ms integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, round, player_id)
);
CREATE INDEX answers_player_id_idx ON public.answers (player_id);

CREATE TABLE public.votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  round integer NOT NULL,
  voter_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  target_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, round, voter_id)
);
CREATE INDEX votes_voter_id_idx ON public.votes (voter_id);
CREATE INDEX votes_target_id_idx ON public.votes (target_id);

GRANT ALL ON public.rooms, public.players, public.answers, public.votes TO service_role;

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;