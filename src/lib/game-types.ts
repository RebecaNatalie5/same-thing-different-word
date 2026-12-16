// Shapes shared by the server functions and the room screens.
import { z } from "zod";

import { COUNTRIES, MAX_ANSWER_LENGTH, MAX_NAME_LENGTH } from "./game-data";
import type { Person, ResultAnswer, ResultVote } from "./game-logic";

export const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/);

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  country: z.string().refine((c) => COUNTRIES.some((k) => k.code === c)),
});

export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ready"), ready: z.boolean() }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("category"), categoryId: z.string().max(40).nullable() }),
  z.object({
    type: z.literal("answer"),
    round: z.number().int().min(0),
    text: z.string().trim().min(1).max(MAX_ANSWER_LENGTH),
  }),
  z.object({ type: z.literal("skip"), round: z.number().int().min(0) }),
  z.object({ type: z.literal("vote"), round: z.number().int().min(0), targetId: z.uuid() }),
  z.object({ type: z.literal("next"), round: z.number().int().min(0) }),
  z.object({ type: z.literal("back") }),
  z.object({ type: z.literal("leave") }),
  z.object({ type: z.literal("kick"), playerId: z.uuid() }),
]);

export type RoomAction = z.infer<typeof actionSchema>;

export type RoomPlayer = {
  id: string;
  name: string;
  country: string;
  color: string;
  ready: boolean;
  categoryVote: string | null;
  /** In the results phase: already back in the categories room. */
  back: boolean;
  online: boolean;
};

export type RoomState = {
  serverNow: number;
  code: string;
  phase: "lobby" | "categories" | "playing" | "voting" | "results";
  category: string | null;
  round: number;
  revealRound: number;
  totalRounds: number;
  phaseStartedAt: number;
  hostId: string | null;
  /** null when the visitor has not joined this room (or left it). */
  meId: string | null;
  /** The photo on screen: the current round while playing, the revealed one while voting. */
  itemId: string | null;
  players: RoomPlayer[];
  answeredIds: string[];
  myAnswer: string | null;
  reveal: {
    answers: { playerId: string; name: string; country: string; color: string; text: string }[];
    votedIds: string[];
    myVote: string | null;
  } | null;
  results: {
    itemOrder: string[];
    people: Person[];
    answers: ResultAnswer[];
    votes: ResultVote[];
  } | null;
};
