// Server-only game engine. The game tables are closed to the browser: every read and write goes
// through here, after checking the player's secret token, so answers stay hidden until the vote.
import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import { CURSOR_COLORS, MAX_PLAYERS, MIN_PLAYERS, TOTAL_ROUNDS, getCategory } from "./game-data";
import { agreedCategory, canVoteFor } from "./game-logic";
import type { RoomAction, RoomState } from "./game-types";

type RoomRow = Database["public"]["Tables"]["rooms"]["Row"];
type PlayerRow = Database["public"]["Tables"]["players"]["Row"];

const ONLINE_WINDOW_MS = 20_000;
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export type Failure = { ok: false; error: string };
export type StateResult = { ok: true; state: RoomState } | Failure;
export type EnterResult = { ok: true; code: string; playerId: string; token: string } | Failure;

function fail(error: string): Failure {
  return { ok: false, error };
}

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

function must<T>(value: T): NonNullable<T> {
  if (value === null || value === undefined) throw new Error("Expected a row");
  return value;
}

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = a;
  }
  return copy;
}

function itemOrder(room: RoomRow): string[] {
  return Array.isArray(room.item_order)
    ? room.item_order.filter((v): v is string => typeof v === "string")
    : [];
}

async function loadRoom(code: string): Promise<{ room: RoomRow; players: PlayerRow[] } | null> {
  const room = check(await db.from("rooms").select("*").eq("code", code).maybeSingle());
  if (!room) return null;
  const players = check(
    await db.from("players").select("*").eq("room_id", room.id).order("joined_at"),
  );
  return { room, players: players ?? [] };
}

/** Moves the room forward when the players' state allows it. Returns true when it changed. */
async function settle(room: RoomRow, all: PlayerRow[]): Promise<boolean> {
  const active = all.filter((p) => !p.left_at);
  const first = active[0];
  if (!first) return false;
  let changed = false;
  const now = new Date().toISOString();

  // The host left: the longest-standing player takes over.
  if (!active.some((p) => p.id === room.host_player_id)) {
    check(await db.from("rooms").update({ host_player_id: first.id }).eq("id", room.id));
    changed = true;
  }

  if (room.phase === "categories" || room.phase === "results") {
    const everyoneInRoom = room.phase === "categories" || active.every((p) => p.back);
    const picked = everyoneInRoom ? agreedCategory(active.map((p) => p.category_vote)) : null;
    const category = getCategory(picked);
    if (category) {
      // Clear the previous game before the new one opens, so stale answers never count.
      check(await db.from("votes").delete().eq("room_id", room.id));
      check(await db.from("answers").delete().eq("room_id", room.id));
      const order = shuffle(category.items.map((i) => i.id)).slice(0, TOTAL_ROUNDS);
      const won = check(
        await db
          .from("rooms")
          .update({
            phase: "playing",
            category: category.id,
            item_order: order,
            round: 0,
            reveal_round: 0,
            round_started_at: now,
            phase_started_at: now,
            updated_at: now,
          })
          .eq("id", room.id)
          .eq("phase", room.phase)
          .select("id"),
      );
      if (won && won.length > 0) {
        check(
          await db
            .from("players")
            .update({ category_vote: null, back: false, ready: false })
            .eq("room_id", room.id),
        );
      }
      changed = true;
    }
  } else if (room.phase === "playing") {
    const answers = check(
      await db.from("answers").select("player_id").eq("room_id", room.id).eq("round", room.round),
    );
    const answered = new Set((answers ?? []).map((a) => a.player_id));
    if (active.every((p) => answered.has(p.id))) {
      await advanceRound(room);
      changed = true;
    }
  }
  return changed;
}

/** Next photo, or the vote after the last one. Guarded so two callers cannot skip a round. */
async function advanceRound(room: RoomRow): Promise<void> {
  const now = new Date().toISOString();
  const last = room.round + 1 >= TOTAL_ROUNDS;
  check(
    await db
      .from("rooms")
      .update(
        last
          ? { phase: "voting", reveal_round: 0, phase_started_at: now, updated_at: now }
          : { round: room.round + 1, round_started_at: now, updated_at: now },
      )
      .eq("id", room.id)
      .eq("phase", "playing")
      .eq("round", room.round),
  );
}

function findMe(
  players: PlayerRow[],
  playerId: string | null,
  token: string | null,
): PlayerRow | undefined {
  if (!playerId || !token) return undefined;
  return players.find((p) => p.id === playerId && p.token === token && !p.left_at);
}

export async function getState(
  code: string,
  playerId: string | null,
  token: string | null,
): Promise<StateResult> {
  let loaded = await loadRoom(code);
  if (!loaded) return fail("Esta sala no existe. Revisa el enlace.");

  const seen = findMe(loaded.players, playerId, token);
  if (seen && Date.now() - new Date(seen.last_seen).getTime() > 6000) {
    const stamp = new Date().toISOString();
    check(await db.from("players").update({ last_seen: stamp }).eq("id", seen.id));
    seen.last_seen = stamp;
  }

  for (let i = 0; i < 3; i++) {
    if (!(await settle(loaded.room, loaded.players))) break;
    const again = await loadRoom(code);
    if (!again) return fail("Esta sala no existe. Revisa el enlace.");
    loaded = again;
  }

  const { room, players } = loaded;
  const me = findMe(players, playerId, token);
  const active = players.filter((p) => !p.left_at);
  const order = itemOrder(room);
  const nowMs = Date.now();

  const state: RoomState = {
    serverNow: nowMs,
    code: room.code,
    phase: room.phase as RoomState["phase"],
    category: room.category,
    round: room.round,
    revealRound: room.reveal_round,
    totalRounds: TOTAL_ROUNDS,
    phaseStartedAt: new Date(room.phase_started_at).getTime(),
    hostId: room.host_player_id,
    meId: me?.id ?? null,
    itemId: null,
    players: active.map((p) => ({
      id: p.id,
      name: p.name,
      country: p.country,
      color: p.color,
      ready: p.ready,
      categoryVote: p.category_vote,
      back: p.back,
      online: nowMs - new Date(p.last_seen).getTime() < ONLINE_WINDOW_MS,
    })),
    answeredIds: [],
    myAnswer: null,
    reveal: null,
    results: null,
  };

  if (room.phase === "playing") {
    state.itemId = order[room.round] ?? null;
    const answers = check(
      await db
        .from("answers")
        .select("player_id, text")
        .eq("room_id", room.id)
        .eq("round", room.round),
    );
    state.answeredIds = (answers ?? []).map((a) => a.player_id);
    state.myAnswer = (answers ?? []).find((a) => a.player_id === me?.id)?.text ?? null;
  } else if (room.phase === "voting") {
    state.itemId = order[room.reveal_round] ?? null;
    const [answers, votes] = await Promise.all([
      db
        .from("answers")
        .select("player_id, text, created_at")
        .eq("room_id", room.id)
        .eq("round", room.reveal_round)
        .order("created_at"),
      db
        .from("votes")
        .select("voter_id, target_id")
        .eq("room_id", room.id)
        .eq("round", room.reveal_round),
    ]);
    const people = new Map(players.map((p) => [p.id, p]));
    state.reveal = {
      answers: (check(answers) ?? []).flatMap((a) => {
        const p = people.get(a.player_id);
        return p
          ? [{ playerId: p.id, name: p.name, country: p.country, color: p.color, text: a.text }]
          : [];
      }),
      votedIds: (check(votes) ?? []).map((v) => v.voter_id),
      myVote: (votes.data ?? []).find((v) => v.voter_id === me?.id)?.target_id ?? null,
    };
  } else if (room.phase === "results") {
    const [answers, votes] = await Promise.all([
      db.from("answers").select("round, player_id, text, time_ms").eq("room_id", room.id),
      db.from("votes").select("round, voter_id, target_id").eq("room_id", room.id),
    ]);
    state.results = {
      itemOrder: order,
      people: players.map((p) => ({ id: p.id, name: p.name, country: p.country, color: p.color })),
      answers: (check(answers) ?? []).map((a) => ({
        round: a.round,
        playerId: a.player_id,
        text: a.text,
        timeMs: a.time_ms,
      })),
      votes: (check(votes) ?? []).map((v) => ({
        round: v.round,
        voterId: v.voter_id,
        targetId: v.target_id,
      })),
    };
  }

  return { ok: true, state };
}

function newToken(): string {
  return `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
}

export async function createRoom(name: string, country: string): Promise<EnterResult> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    const created = await db.from("rooms").insert({ code }).select("id").maybeSingle();
    if (created.error || !created.data) continue; // code already taken: try another
    const token = newToken();
    const color = CURSOR_COLORS[0]?.id ?? "bone";
    const player = must(
      check(
        await db
          .from("players")
          .insert({ room_id: created.data.id, token, name, country, color, ready: true })
          .select("id")
          .single(),
      ),
    );
    check(await db.from("rooms").update({ host_player_id: player.id }).eq("id", created.data.id));
    return { ok: true, code, playerId: player.id, token };
  }
  return fail("No se pudo crear la sala. Inténtalo de nuevo.");
}

export async function joinRoom(code: string, name: string, country: string): Promise<EnterResult> {
  const loaded = await loadRoom(code);
  if (!loaded) return fail("Esta sala no existe. Revisa el enlace.");
  const { room, players } = loaded;
  if (room.phase === "playing" || room.phase === "voting") {
    return fail("La partida ya ha empezado. Podrás entrar cuando vuelvan a las categorías.");
  }
  const active = players.filter((p) => !p.left_at);
  if (active.length >= MAX_PLAYERS) return fail(`La sala está llena (máximo ${MAX_PLAYERS}).`);

  const used = new Set(active.map((p) => p.color));
  const color = CURSOR_COLORS.find((c) => !used.has(c.id))?.id ?? "bone";
  const token = newToken();
  const player = must(
    check(
      await db
        .from("players")
        .insert({ room_id: room.id, token, name, country, color, back: room.phase === "results" })
        .select("id")
        .single(),
    ),
  );
  return { ok: true, code: room.code, playerId: player.id, token };
}

export async function act(
  code: string,
  playerId: string,
  token: string,
  action: RoomAction,
): Promise<StateResult> {
  const loaded = await loadRoom(code);
  if (!loaded) return fail("Esta sala no existe. Revisa el enlace.");
  const { room, players } = loaded;
  const me = findMe(players, playerId, token);
  if (!me) return fail("Ya no estás en esta sala.");
  const active = players.filter((p) => !p.left_at);
  const isHost = room.host_player_id === me.id;
  const now = new Date().toISOString();

  switch (action.type) {
    case "ready": {
      if (room.phase !== "lobby") break;
      check(await db.from("players").update({ ready: action.ready }).eq("id", me.id));
      break;
    }
    case "start": {
      if (room.phase !== "lobby") break;
      if (!isHost) return fail("Solo quien creó la sala puede continuar.");
      if (active.length < MIN_PLAYERS) return fail("Hace falta al menos otra persona para jugar.");
      if (!active.every((p) => p.ready || p.id === me.id)) {
        return fail("Todavía hay gente que no está lista.");
      }
      check(
        await db
          .from("rooms")
          .update({ phase: "categories", phase_started_at: now, updated_at: now })
          .eq("id", room.id)
          .eq("phase", "lobby"),
      );
      break;
    }
    case "category": {
      const inCategories = room.phase === "categories" || (room.phase === "results" && me.back);
      if (!inCategories) break;
      if (action.categoryId !== null && !getCategory(action.categoryId)) {
        return fail("Esa categoría no existe.");
      }
      check(await db.from("players").update({ category_vote: action.categoryId }).eq("id", me.id));
      break;
    }
    case "answer": {
      if (room.phase !== "playing" || action.round !== room.round) break;
      const started = room.round_started_at
        ? new Date(room.round_started_at).getTime()
        : Date.now();
      check(
        await db.from("answers").upsert(
          {
            room_id: room.id,
            round: room.round,
            player_id: me.id,
            text: action.text,
            time_ms: Math.max(0, Date.now() - started),
          },
          { onConflict: "room_id,round,player_id", ignoreDuplicates: true },
        ),
      );
      break;
    }
    case "skip": {
      if (room.phase !== "playing" || action.round !== room.round) break;
      if (!isHost) return fail("Solo quien creó la sala puede saltar el turno.");
      await advanceRound(room);
      break;
    }
    case "vote": {
      if (room.phase !== "voting" || action.round !== room.reveal_round) break;
      if (!canVoteFor(me.id, action.targetId)) return fail("No puedes votar tu propia respuesta.");
      const target = check(
        await db
          .from("answers")
          .select("id")
          .eq("room_id", room.id)
          .eq("round", room.reveal_round)
          .eq("player_id", action.targetId)
          .maybeSingle(),
      );
      if (!target) return fail("Esa respuesta no existe.");
      check(
        await db.from("votes").upsert(
          {
            room_id: room.id,
            round: room.reveal_round,
            voter_id: me.id,
            target_id: action.targetId,
          },
          { onConflict: "room_id,round,voter_id" },
        ),
      );
      break;
    }
    case "next": {
      if (room.phase !== "voting" || action.round !== room.reveal_round) break;
      if (!isHost) return fail("Solo quien creó la sala puede pasar a la siguiente foto.");
      const last = room.reveal_round + 1 >= TOTAL_ROUNDS;
      check(
        await db
          .from("rooms")
          .update(
            last
              ? { phase: "results", phase_started_at: now, updated_at: now }
              : { reveal_round: room.reveal_round + 1, updated_at: now },
          )
          .eq("id", room.id)
          .eq("phase", "voting")
          .eq("reveal_round", room.reveal_round),
      );
      break;
    }
    case "back": {
      if (room.phase !== "results") break;
      check(await db.from("players").update({ back: true, category_vote: null }).eq("id", me.id));
      break;
    }
    case "leave": {
      check(await db.from("players").update({ left_at: now }).eq("id", me.id));
      break;
    }
    case "kick": {
      if (!isHost) return fail("Solo quien creó la sala puede expulsar a alguien.");
      if (action.playerId === me.id) break;
      check(
        await db
          .from("players")
          .update({ left_at: now })
          .eq("id", action.playerId)
          .eq("room_id", room.id),
      );
      break;
    }
  }

  return getState(code, playerId, token);
}
