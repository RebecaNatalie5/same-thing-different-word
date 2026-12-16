import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { act, createRoom, getState, joinRoom } from "./game.server";
import { actionSchema, codeSchema, profileSchema } from "./game-types";

// These are open to anyone with the link by design: the game has no accounts. A player is
// recognised by the secret token issued when they enter, checked on every action.

export const createRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => profileSchema.parse(d))
  .handler(async ({ data }) => createRoom(data.name, data.country));

export const joinRoomFn = createServerFn({ method: "POST" })
  .inputValidator((d) => profileSchema.extend({ code: codeSchema }).parse(d))
  .handler(async ({ data }) => joinRoom(data.code, data.name, data.country));

export const getRoomStateFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        code: codeSchema,
        playerId: z.uuid().nullable(),
        token: z.string().max(100).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => getState(data.code, data.playerId, data.token));

export const roomActionFn = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        code: codeSchema,
        playerId: z.uuid(),
        token: z.string().max(100),
        action: actionSchema,
      })
      .parse(d),
  )
  .handler(async ({ data }) => act(data.code, data.playerId, data.token, data.action));
