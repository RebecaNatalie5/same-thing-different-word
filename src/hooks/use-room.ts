import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { CursorBus, type CursorPos } from "@/components/game/cursors";
import { supabase } from "@/integrations/supabase/client";
import { getRoomStateFn, roomActionFn } from "@/lib/game.functions";
import type { RoomAction, RoomState } from "@/lib/game-types";

export type Creds = { id: string; token: string };

const credsKey = (code: string) => `pqd:sala:${code}`;

export function readCreds(code: string): Creds | null {
  try {
    const raw = window.localStorage.getItem(credsKey(code));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      "id" in parsed &&
      "token" in parsed &&
      typeof parsed.id === "string" &&
      typeof parsed.token === "string"
    ) {
      return { id: parsed.id, token: parsed.token };
    }
  } catch {
    // Unreadable storage: treat the visitor as new.
  }
  return null;
}

export function saveCreds(code: string, creds: Creds | null) {
  try {
    if (creds) window.localStorage.setItem(credsKey(code), JSON.stringify(creds));
    else window.localStorage.removeItem(credsKey(code));
  } catch {
    // Private mode: the seat only lasts for this page.
  }
}

type Loaded = { state: RoomState | null; offset: number; error: string | null };

const CURSOR_INTERVAL_MS = 100;

export function useRoom(code: string, screen: string) {
  const queryClient = useQueryClient();
  const [creds, setCredsState] = useState<Creds | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const bus = useMemo(() => new CursorBus(), []);

  useEffect(() => {
    setCredsState(readCreds(code));
    setHydrated(true);
  }, [code]);

  const setCreds = useCallback(
    (next: Creds | null) => {
      saveCreds(code, next);
      setCredsState(next);
    },
    [code],
  );

  const fetchState = useServerFn(getRoomStateFn);
  const sendAction = useServerFn(roomActionFn);
  const queryKey = useMemo(() => ["room", code, creds?.id ?? null] as const, [code, creds?.id]);

  const query = useQuery({
    queryKey,
    enabled: hydrated,
    refetchInterval: 3000,
    queryFn: async (): Promise<Loaded> => {
      const res = await fetchState({
        data: { code, playerId: creds?.id ?? null, token: creds?.token ?? null },
      });
      return res.ok
        ? { state: res.state, offset: res.state.serverNow - Date.now(), error: null }
        : { state: null, offset: 0, error: res.error };
    },
  });

  // Live channel: cursor positions, plus a data-free "sync" nudge so others refetch at once.
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const joinedRef = useRef(false);
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const meId = creds?.id ?? null;

  useEffect(() => {
    const channel = supabase.channel(`sala-${code}`, { config: { broadcast: { self: false } } });
    channel
      .on("broadcast", { event: "cursor" }, ({ payload }) => {
        const p = payload as Partial<CursorPos> & { id?: string };
        if (
          typeof p.id === "string" &&
          typeof p.x === "number" &&
          typeof p.y === "number" &&
          typeof p.s === "string"
        ) {
          bus.emit(p.id, { x: p.x, y: p.y, s: p.s });
        }
      })
      .on("broadcast", { event: "sync" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["room", code] });
      })
      .subscribe((status) => {
        joinedRef.current = status === "SUBSCRIBED";
      });
    channelRef.current = channel;
    return () => {
      joinedRef.current = false;
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [code, bus, queryClient]);

  useEffect(() => {
    if (!meId) return;
    let lastSent = 0;
    let pending: number | undefined;
    let latest: { x: number; y: number } | null = null;

    const flush = () => {
      pending = undefined;
      if (!latest || !joinedRef.current) return;
      lastSent = Date.now();
      void channelRef.current?.send({
        type: "broadcast",
        event: "cursor",
        payload: { id: meId, x: latest.x, y: latest.y, s: screenRef.current },
      });
    };

    const onPointer = (e: PointerEvent) => {
      latest = { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight };
      if (pending !== undefined) return;
      const wait = Math.max(0, CURSOR_INTERVAL_MS - (Date.now() - lastSent));
      pending = window.setTimeout(flush, wait);
    };

    window.addEventListener("pointermove", onPointer);
    window.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      if (pending !== undefined) window.clearTimeout(pending);
    };
  }, [meId]);

  const ping = useCallback(() => {
    if (!joinedRef.current) return;
    void channelRef.current?.send({ type: "broadcast", event: "sync", payload: {} });
  }, []);

  const mutation = useMutation({
    mutationFn: async (action: RoomAction) => {
      if (!creds) throw new Error("Sin sitio en la sala");
      return sendAction({ data: { code, playerId: creds.id, token: creds.token, action } });
    },
    onSuccess: (res) => {
      if (res.ok) {
        queryClient.setQueryData<Loaded>(queryKey, {
          state: res.state,
          offset: res.state.serverNow - Date.now(),
          error: null,
        });
        ping();
      } else {
        toast.error(res.error);
        void queryClient.invalidateQueries({ queryKey: ["room", code] });
      }
    },
    onError: () => {
      toast.error("No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.");
    },
  });

  const data = query.data;
  return {
    hydrated,
    loading: !hydrated || query.isPending,
    failed: query.isError,
    state: data?.state ?? null,
    offset: data?.offset ?? 0,
    error: data?.error ?? null,
    creds,
    setCreds,
    bus,
    ping,
    send: mutation.mutate,
    sendAsync: mutation.mutateAsync,
    pending: mutation.isPending,
    refetch: query.refetch,
  };
}
