import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { RemoteCursors, SelfCursor } from "@/components/game/cursors";
import { ProfileForm } from "@/components/game/ProfileForm";
import {
  Categories,
  Lobby,
  Playing,
  PlayersBar,
  Results,
  Voting,
  type ScreenProps,
} from "@/components/game/screens";
import { Headline, Wordmark } from "@/components/game/ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRoom } from "@/hooks/use-room";
import { getCursorColor } from "@/lib/game-data";
import { joinRoomFn } from "@/lib/game.functions";
import type { RoomPlayer, RoomState } from "@/lib/game-types";

export const Route = createFileRoute("/sala/$code")({
  head: () => ({
    meta: [
      { title: "Sala de juego · ¡Pero qué dices!" },
      {
        name: "description",
        content: "Te han invitado a jugar a ¡Pero qué dices! Entra, pon tu nombre y a jugar.",
      },
      { property: "og:title", content: "Te invitan a jugar · ¡Pero qué dices!" },
      {
        property: "og:description",
        content: "Entra a la sala, pon tu nombre y descubre cómo llama cada uno a las cosas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Room,
});

/** Which screen a player is on; cursors are only shared between people on the same one. */
function screenOf(state: RoomState | null, me: RoomPlayer | undefined): string {
  if (!state || !me) return "door";
  if (state.phase === "results") return me.back ? "categories" : "results";
  return state.phase;
}

function Shell({ code, children }: { code?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-[17px] sm:px-8">
        <span className="mono-label text-bone">{code ? `Sala ${code}` : ""}</span>
        <Wordmark />
        <span />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-4 py-10 sm:px-10">
        {children}
      </main>
    </div>
  );
}

function Room() {
  const { code: rawCode } = Route.useParams();
  const code = rawCode.toUpperCase();
  const navigate = useNavigate();
  const [screen, setScreen] = useState("door");
  const room = useRoom(code, screen);
  const [kicking, setKicking] = useState<RoomPlayer | null>(null);
  const [leaving, setLeaving] = useState(false);

  const join = useServerFn(joinRoomFn);
  const joinMutation = useMutation({
    mutationFn: (profile: { name: string; country: string }) =>
      join({ data: { ...profile, code } }),
    onSuccess: (res) => {
      if (!res.ok) {
        toast.error(res.error);
        void room.refetch();
        return;
      }
      room.setCreds({ id: res.playerId, token: res.token });
      room.ping();
    },
    onError: () => toast.error("No se pudo entrar. Inténtalo de nuevo."),
  });

  const { state } = room;
  const seated = Boolean(state?.meId);
  // The named cursor replaces the system one everywhere, dialogs included.
  useEffect(() => {
    if (!seated) return;
    document.body.classList.add("cursor-stage");
    return () => document.body.classList.remove("cursor-stage");
  }, [seated]);
  const me = state?.players.find((p) => p.id === state.meId);
  const current = screenOf(state, me);
  if (current !== screen) setScreen(current);

  if (room.error) {
    return (
      <Shell>
        <Headline>Aquí no hay nadie</Headline>
        <p className="max-w-xl text-[20px] leading-snug text-bone">{room.error}</p>
        <Link to="/nueva" className="btn-pill self-start">
          Crear una sala nueva
        </Link>
      </Shell>
    );
  }

  if (!state) {
    return (
      <Shell code={code}>
        {room.failed ? (
          <>
            <Headline>Sin conexión</Headline>
            <p className="max-w-xl text-[20px] leading-snug text-bone">
              No hemos podido cargar la sala. Revisa tu conexión.
            </p>
            <button
              type="button"
              className="btn-pill self-start"
              onClick={() => void room.refetch()}
            >
              Reintentar
            </button>
          </>
        ) : (
          <p className="mono-label text-bone" role="status">
            Abriendo la sala…
          </p>
        )}
      </Shell>
    );
  }

  if (!me) {
    const busyRoom = state.phase === "playing" || state.phase === "voting";
    return (
      <Shell code={code}>
        {busyRoom ? (
          <>
            <Headline>Partida en marcha</Headline>
            <p className="max-w-xl text-[20px] leading-snug text-bone" role="status">
              Ahora mismo están jugando. Deja esta página abierta: podrás entrar en cuanto vuelvan a
              elegir categoría.
            </p>
          </>
        ) : (
          <>
            <Headline>Te esperan</Headline>
            <p className="max-w-xl text-[20px] leading-snug text-bone">
              {state.players.length > 0
                ? `Ya están dentro: ${state.players.map((p) => p.name).join(", ")}. Pon tu nombre y entra.`
                : "Pon tu nombre y entra a la sala."}
            </p>
            <ProfileForm
              submitLabel="Entrar a la sala"
              busy={joinMutation.isPending}
              onSubmit={(p) => joinMutation.mutate(p)}
            />
          </>
        )}
      </Shell>
    );
  }

  const isHost = state.hostId === me.id;
  const look = getCursorColor(me.color);
  const hideLabel = (p: RoomPlayer) => current === "categories" && p.categoryVote !== null;

  const leave = async () => {
    setLeaving(false);
    try {
      await room.sendAsync({ type: "leave" });
    } catch {
      // Leaving anyway: the seat is dropped on this device.
    }
    room.setCreds(null);
    await navigate({ to: "/" });
  };

  const props: ScreenProps = {
    state,
    me,
    isHost,
    offset: room.offset,
    pending: room.pending,
    send: room.send,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-[17px] sm:px-8">
        <span className="mono-label text-bone">Sala {state.code}</span>
        <Wordmark />
        <button
          type="button"
          className="link-mono justify-self-end"
          onClick={() => setLeaving(true)}
        >
          Salir
        </button>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-10">
        {current === "lobby" ? <Lobby {...props} /> : null}
        {current === "categories" ? <Categories {...props} /> : null}
        {current === "playing" ? <Playing {...props} /> : null}
        {current === "voting" ? <Voting {...props} /> : null}
        {current === "results" ? <Results {...props} onLeave={() => setLeaving(true)} /> : null}
      </main>

      <PlayersBar state={state} meId={me.id} isHost={isHost} onKick={setKicking} />

      <RemoteCursors
        bus={room.bus}
        screen={current}
        players={state.players
          .filter((p) => p.id !== me.id && p.online)
          .map((p) => {
            const c = getCursorColor(p.color);
            return {
              id: p.id,
              name: p.name,
              color: c.bg,
              textColor: c.fg,
              showLabel: !hideLabel(p),
            };
          })}
      />
      <SelfCursor name={me.name} color={look.bg} textColor={look.fg} showLabel={!hideLabel(me)} />

      <AlertDialog open={leaving} onOpenChange={setLeaving}>
        <AlertDialogContent className="rounded-md border-2 border-ink bg-lilac text-bone shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Salir de la sala?</AlertDialogTitle>
            <AlertDialogDescription>
              Dejarás la partida y el resto seguirá sin ti. Podrás volver a entrar con el enlace.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full border-2 border-bone bg-transparent text-bone shadow-none">
              Me quedo
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full font-bold shadow-none"
              onClick={() => void leave()}
            >
              Salir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={kicking !== null} onOpenChange={(open) => !open && setKicking(null)}>
        <AlertDialogContent className="rounded-md border-2 border-ink bg-lilac text-bone shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Expulsar a {kicking?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Saldrá de la sala y la partida seguirá sin esperarle.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full border-2 border-bone bg-transparent text-bone shadow-none">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full font-bold shadow-none"
              onClick={() => {
                if (kicking) room.send({ type: "kick", playerId: kicking.id });
                setKicking(null);
              }}
            >
              Expulsar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
