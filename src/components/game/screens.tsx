import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Check, Copy, X } from "lucide-react";
import { toast } from "sonner";

import {
  CATEGORIES,
  MAX_ANSWER_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  getCategory,
  getItem,
} from "@/lib/game-data";
import { agreedCategory, canVoteFor, computeResults } from "@/lib/game-logic";
import type { RoomAction, RoomPlayer, RoomState } from "@/lib/game-types";
import { cn } from "@/lib/utils";

import { Flag, Headline, ItemPhoto, NameTag, useServerNow } from "./ui";

export type ScreenProps = {
  state: RoomState;
  me: RoomPlayer;
  isHost: boolean;
  offset: number;
  pending: boolean;
  send: (action: RoomAction) => void;
};

function hostName(state: RoomState): string {
  return state.players.find((p) => p.id === state.hostId)?.name ?? "quien creó la sala";
}

function names(players: RoomPlayer[]): string {
  return players.map((p) => p.name).join(", ");
}

// ---------------------------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------------------------

export function Lobby({ state, me, isHost, pending, send }: ScreenProps) {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setLink(`${window.location.origin}/sala/${state.code}`), [state.code]);

  const others = state.players.filter((p) => p.id !== state.hostId);
  const waiting = others.filter((p) => !p.ready);
  const canStart = state.players.length >= MIN_PLAYERS && waiting.length === 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
    }
  };

  return (
    <div className="flex w-full max-w-5xl flex-col items-start gap-10">
      <Headline>{isHost ? "Invita a tu gente" : "Ya estás dentro"}</Headline>

      {isHost ? (
        <div className="flex w-full max-w-2xl flex-col gap-3">
          <p className="mono-label text-bone">Comparte este enlace para que entren a la sala</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-lilac p-[17px]">
            <span className="truncate font-mono text-[14px] text-bone" data-testid="share-link">
              {link}
            </span>
            <button
              type="button"
              className="btn-outline min-h-10 shrink-0 px-5 text-[14px]"
              onClick={copy}
            >
              {copied ? (
                <Check className="size-4" aria-hidden="true" />
              ) : (
                <Copy className="size-4" aria-hidden="true" />
              )}
              {copied ? "Copiado" : "Copiar"}
            </button>
          </div>
        </div>
      ) : (
        <p className="max-w-xl text-[20px] leading-snug text-bone">
          Mueve el cursor: el resto ya te ve. Cuando quieras empezar, dale a «Listo».
        </p>
      )}

      <div className="flex w-full flex-col gap-4">
        <p className="mono-label text-bone">
          En la sala · {state.players.length}/{MAX_PLAYERS}
        </p>
        <ul className="flex flex-wrap gap-3">
          {state.players.map((p) => (
            <motion.li
              key={p.id}
              initial={{ opacity: 0, scale: 0.6, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
            >
              <NameTag
                name={p.name}
                color={p.color}
                country={p.country}
                className="px-4 py-2 text-[16px]"
              >
                <span className="mono-label ml-1 text-[10px]">
                  {p.id === state.hostId ? "· anfitrión" : p.ready ? "· listo" : "· pensando"}
                </span>
              </NameTag>
            </motion.li>
          ))}
        </ul>
      </div>

      {isHost ? (
        <div className="flex flex-col items-start gap-3">
          <button
            type="button"
            className="btn-pill"
            disabled={!canStart || pending}
            onClick={() => send({ type: "start" })}
          >
            Siguiente
          </button>
          <p className="mono-label text-bone" role="status">
            {state.players.length < MIN_PLAYERS
              ? "Esperando a que entre alguien más…"
              : waiting.length > 0
                ? `Faltan por estar listos: ${names(waiting)}`
                : "Todo el mundo está listo"}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <button
            type="button"
            className={me.ready ? "btn-outline" : "btn-pill"}
            disabled={pending}
            aria-pressed={me.ready}
            onClick={() => send({ type: "ready", ready: !me.ready })}
          >
            {me.ready ? "Listo ✓" : "Listo"}
          </button>
          <p className="mono-label text-bone" role="status">
            {me.ready
              ? `Esperando a que ${hostName(state)} pulse «Siguiente»…`
              : "Pulsa cuando estés"}
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------------------------

export function Categories({ state, me, pending, send }: ScreenProps) {
  const inRoom = state.players.filter((p) => state.phase === "categories" || p.back);
  const away = state.players.filter((p) => state.phase === "results" && !p.back);
  const undecided = inRoom.filter((p) => !p.categoryVote);
  const agreed = agreedCategory(inRoom.map((p) => p.categoryVote));

  let status: string;
  if (away.length > 0) status = `Siguen en los resultados: ${names(away)}`;
  else if (undecided.length > 0) status = `Faltan por elegir: ${names(undecided)}`;
  else if (!agreed) status = "No hay acuerdo: alguien tiene que cambiar de categoría";
  else status = "¡Acuerdo! Empezamos…";

  return (
    <div className="flex w-full max-w-6xl flex-col gap-8">
      <div className="flex flex-col gap-4">
        <Headline>¿De qué hablamos?</Headline>
        <p className="max-w-2xl text-[18px] leading-snug text-bone">
          Pulsa una categoría. La partida empieza cuando todo el mundo elige la misma.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-5">
        {CATEGORIES.map((c) => {
          const voters = inRoom.filter((p) => p.categoryVote === c.id);
          const mine = me.categoryVote === c.id;
          return (
            <li key={c.id} className="flex flex-col gap-3">
              <button
                type="button"
                aria-pressed={mine}
                disabled={pending}
                onClick={() => send({ type: "category", categoryId: mine ? null : c.id })}
                className={cn(
                  "group flex flex-col gap-3 rounded-md border-[3px] bg-lilac p-3 text-left transition-transform hover:-translate-y-1 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-bone",
                  mine ? "border-hi-vis" : "border-transparent",
                )}
              >
                <ItemPhoto itemId={c.items[0]?.id} className="w-full border-0" eager />
                <span className="display text-[15px] leading-[0.95] text-hi-vis sm:text-[17px]">
                  {c.label}
                </span>
                <span className="mono-label text-[11px] text-bone normal-case">{c.blurb}</span>
              </button>
              <ul className="flex min-h-8 flex-wrap gap-1.5" aria-label={`Han elegido ${c.label}`}>
                {voters.map((p) => (
                  <motion.li
                    key={p.id}
                    layoutId={`vote-${p.id}`}
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <NameTag name={p.name} color={p.color} className="text-[12px]" />
                  </motion.li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>

      <p className="mono-label text-bone" role="status">
        {status}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Playing
// ---------------------------------------------------------------------------------------------

export function Playing({ state, me, isHost, pending, send }: ScreenProps) {
  const [text, setText] = useState("");
  useEffect(() => setText(""), [state.round]);

  const answered = state.myAnswer !== null;
  const missing = state.players.filter((p) => !state.answeredIds.includes(p.id));
  const clean = text.trim();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!clean || answered) return;
    send({ type: "answer", round: state.round, text: clean });
  };

  return (
    <div className="grid w-full max-w-6xl items-center gap-8 md:grid-cols-2 md:gap-14">
      <motion.div
        key={state.round}
        initial={{ opacity: 0, rotate: -4, scale: 0.92 }}
        animate={{ opacity: 1, rotate: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
        className="mx-auto w-full max-w-[520px]"
      >
        <ItemPhoto itemId={state.itemId} eager />
      </motion.div>

      <div className="flex flex-col items-start gap-6">
        <p className="mono-label text-bone">
          Turno {state.round + 1} de {state.totalRounds} · {getCategory(state.category)?.label}
        </p>
        <h1 className="display text-[clamp(34px,5.4vw,84px)] text-hi-vis">
          ¿Y esto cómo lo llamas?
        </h1>

        {answered ? (
          <div className="flex w-full flex-col gap-4" role="status">
            <div className="rounded-md bg-hi-vis p-[17px] text-ink">
              <p className="mono-label">Tu respuesta, guardada bajo llave</p>
              <p className="display mt-2 text-[28px] normal-case">{state.myAnswer}</p>
            </div>
            <p className="mono-label text-bone">
              {missing.length > 0 ? `Esperando a: ${names(missing)}` : "Siguiente foto…"}
            </p>
          </div>
        ) : (
          <form onSubmit={submit} className="flex w-full flex-col items-start gap-4">
            <label htmlFor="answer" className="mono-label text-bone">
              Escribe cómo lo dices tú. Nadie lo verá hasta el final.
            </label>
            <input
              id="answer"
              autoFocus
              autoComplete="off"
              value={text}
              maxLength={MAX_ANSWER_LENGTH}
              onChange={(e) => setText(e.target.value)}
              placeholder="Yo lo llamo…"
              className="h-16 w-full rounded-md border-2 border-ink bg-bone px-5 text-[22px] font-bold text-ink placeholder:font-normal placeholder:text-ink/50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-hi-vis"
            />
            <button type="submit" className="btn-pill" disabled={!clean || pending}>
              Confirmar
            </button>
          </form>
        )}

        {isHost && answered && missing.length > 0 ? (
          <button
            type="button"
            className="link-mono"
            disabled={pending}
            onClick={() => send({ type: "skip", round: state.round })}
          >
            Saltar turno sin esperar
          </button>
        ) : null}
        <p className="sr-only">{me.name}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Voting
// ---------------------------------------------------------------------------------------------

const INTRO_MS = 3500;
const REVEAL_EVERY_MS = 1100;

export function Voting({ state, me, isHost, offset, pending, send }: ScreenProps) {
  const now = useServerNow(offset);
  const intro = state.revealRound === 0 && now - state.phaseStartedAt < INTRO_MS;
  const answers = state.reveal?.answers ?? [];
  const [shown, setShown] = useState(0);

  useEffect(() => setShown(0), [state.revealRound]);
  useEffect(() => {
    if (intro || shown >= answers.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), shown === 0 ? 600 : REVEAL_EVERY_MS);
    return () => window.clearTimeout(id);
  }, [intro, shown, answers.length]);

  if (intro) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex max-w-5xl flex-col items-center gap-6 text-center"
        role="status"
      >
        <Headline>¡A votar!</Headline>
        <p className="max-w-xl text-[22px] leading-snug text-bone">
          Preparaos: toca elegir el mejor nombre de cada foto. O el más gracioso.
        </p>
      </motion.div>
    );
  }

  const voters = state.players.filter((p) => answers.some((a) => canVoteFor(p.id, a.playerId)));
  const voted = voters.filter((p) => state.reveal?.votedIds.includes(p.id));
  const last = state.revealRound + 1 >= state.totalRounds;
  const allShown = shown >= answers.length;

  return (
    <div className="grid w-full max-w-6xl items-start gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-14">
      <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 md:sticky md:top-6">
        <p className="mono-label text-bone">
          Foto {state.revealRound + 1} de {state.totalRounds}
        </p>
        <ItemPhoto itemId={state.itemId} eager />
      </div>

      <div className="flex flex-col items-start gap-6">
        <h1 className="display text-[clamp(30px,4.6vw,68px)] text-hi-vis">¿Quién lo dijo mejor?</h1>

        {answers.length === 0 ? (
          <p className="text-[18px] text-bone">Nadie escribió nada para esta foto.</p>
        ) : (
          <ul className="flex w-full flex-col gap-3">
            {answers.slice(0, shown).map((a) => {
              const own = !canVoteFor(me.id, a.playerId);
              const chosen = state.reveal?.myVote === a.playerId;
              return (
                <motion.li
                  key={a.playerId}
                  initial={{ opacity: 0, x: 40, rotate: 2 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                >
                  <button
                    type="button"
                    disabled={own || pending}
                    aria-pressed={chosen}
                    onClick={() =>
                      send({ type: "vote", round: state.revealRound, targetId: a.playerId })
                    }
                    className={cn(
                      "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-md border-[3px] p-[17px] text-left text-ink transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-bone",
                      chosen ? "border-ink bg-hi-vis" : "border-transparent bg-bone",
                      own ? "opacity-70" : "hover:-translate-y-0.5",
                    )}
                  >
                    <span className="flex min-w-0 flex-col gap-2">
                      <span className="mono-label flex items-center gap-2">
                        <Flag country={a.country} />
                        <span className="truncate">{a.name}</span>
                      </span>
                      <span className="display text-[clamp(20px,2.6vw,34px)] leading-[0.95] break-words normal-case">
                        {a.text}
                      </span>
                    </span>
                    <span className="mono-label shrink-0">
                      {own ? "La tuya" : chosen ? "Tu voto ✓" : "Votar"}
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </ul>
        )}

        <p className="mono-label text-bone" role="status">
          Han votado {voted.length} de {voters.length}
        </p>

        {isHost ? (
          <button
            type="button"
            className="btn-pill"
            disabled={!allShown || pending}
            onClick={() => send({ type: "next", round: state.revealRound })}
          >
            {last ? "Ver resultados" : "Siguiente foto"}
          </button>
        ) : (
          <p className="mono-label text-bone">
            {hostName(state)} pasa a la siguiente foto cuando hayáis votado
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------------------------

const AWARD_SURFACES = [
  "bg-pink text-ink",
  "bg-lilac text-bone",
  "bg-sage text-ink",
  "bg-bone text-ink",
  "bg-magenta text-bone",
  "bg-lilac text-bone",
  "bg-butter text-ink",
];

export function Results({ state, pending, send, onLeave }: ScreenProps & { onLeave: () => void }) {
  const data = state.results;
  const results = useMemo(
    () => (data ? computeResults(data.people, data.answers, data.votes) : null),
    [data],
  );
  if (!data || !results) return null;

  const people = new Map(data.people.map((p) => [p.id, p]));
  const winner = results.ranking[0];
  const tied = winner ? results.ranking.filter((r) => r.votes === winner.votes) : [];

  return (
    <div className="flex w-full max-w-6xl flex-col gap-12">
      <div className="flex flex-col gap-6">
        <Headline>Resultados</Headline>
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            className="btn-pill"
            disabled={pending}
            onClick={() => send({ type: "back" })}
          >
            Volver a las categorías
          </button>
          <button type="button" className="link-mono" onClick={onLeave}>
            Salir del juego
          </button>
        </div>
      </div>

      {winner && winner.votes > 0 ? (
        <section
          className="rounded-md bg-hi-vis p-[17px] text-ink sm:p-8"
          aria-labelledby="winner-title"
        >
          <p id="winner-title" className="mono-label">
            La lengua de oro · quien más votos se llevó
          </p>
          <p className="display mt-4 text-[clamp(36px,7vw,110px)] break-words normal-case">
            {tied.map((t) => t.person.name).join(" & ")}
          </p>
          <p className="mono-label mt-4">
            {winner.votes} {winner.votes === 1 ? "voto" : "votos"}
            {tied.length > 1 ? " cada uno · empate" : ""}
          </p>
        </section>
      ) : (
        <section className="rounded-md bg-lilac p-[17px] text-bone sm:p-8">
          <p className="display text-[28px]">Nadie votó a nadie. Qué exigentes.</p>
        </section>
      )}

      <section className="flex flex-col gap-4" aria-labelledby="ranking-title">
        <h2 id="ranking-title" className="mono-label text-bone">
          Clasificación por votos
        </h2>
        <ol className="flex flex-col gap-2">
          {results.ranking.map((row, i) => (
            <li
              key={row.person.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-md bg-lilac p-[17px]"
            >
              <span className="display w-10 text-[24px] text-hi-vis">{i + 1}</span>
              <NameTag
                name={row.person.name}
                color={row.person.color}
                country={row.person.country}
                className="justify-self-start"
              />
              <span className="mono-label text-bone">
                {row.votes} {row.votes === 1 ? "voto" : "votos"}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {results.awards.length > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby="awards-title">
          <h2 id="awards-title" className="mono-label text-bone">
            Premios que nadie pidió
          </h2>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {results.awards.map((a, i) => (
              <li
                key={a.id}
                className={cn(
                  "flex flex-col gap-3 rounded-md p-[17px]",
                  AWARD_SURFACES[i % AWARD_SURFACES.length],
                )}
              >
                <p className="mono-label">{a.description}</p>
                <p className="display text-[26px] leading-[0.95]">{a.title}</p>
                <p className="text-[20px] leading-tight font-bold">
                  {a.people.map((p) => p.name).join(" y ")}
                </p>
                <p className="mono-label normal-case">{a.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-4" aria-labelledby="recap-title">
        <h2 id="recap-title" className="mono-label text-bone">
          Todo lo que se dijo
        </h2>
        <ul className="grid gap-5 md:grid-cols-2">
          {data.itemOrder.map((itemId, round) => {
            const answers = data.answers.filter((a) => a.round === round);
            const item = getItem(itemId);
            return (
              <li
                key={itemId}
                className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 rounded-md bg-bone p-[17px] text-ink sm:grid-cols-[120px_minmax(0,1fr)]"
              >
                <ItemPhoto itemId={itemId} className="self-start" />
                <div className="flex min-w-0 flex-col gap-3">
                  <ul className="flex flex-col gap-1.5">
                    {answers.length === 0 ? <li className="mono-label">Sin respuestas</li> : null}
                    {answers.map((a) => {
                      const person = people.get(a.playerId);
                      const count = data.votes.filter(
                        (v) =>
                          v.round === round &&
                          v.targetId === a.playerId &&
                          canVoteFor(v.voterId, v.targetId),
                      ).length;
                      return (
                        <li
                          key={a.playerId}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2"
                        >
                          <span className="min-w-0 break-words">
                            <span className="text-[17px] font-bold">{a.text}</span>{" "}
                            <span className="mono-label text-[11px] normal-case">
                              {person ? <Flag country={person.country} /> : null} {person?.name}
                            </span>
                          </span>
                          {count > 0 ? (
                            <span className="mono-label rounded-full bg-hi-vis px-2 py-1">
                              +{count}
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                  {item ? (
                    <p className="mono-label border-t border-ink/20 pt-3 text-[11px] leading-snug normal-case">
                      También se dice: {item.names}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Players bar (every screen)
// ---------------------------------------------------------------------------------------------

export function PlayersBar({
  state,
  meId,
  isHost,
  onKick,
}: {
  state: RoomState;
  meId: string;
  isHost: boolean;
  onKick: (player: RoomPlayer) => void;
}) {
  const done = (p: RoomPlayer): boolean => {
    switch (state.phase) {
      case "lobby":
        return p.ready || p.id === state.hostId;
      case "categories":
        return p.categoryVote !== null;
      case "playing":
        return state.answeredIds.includes(p.id);
      case "voting":
        return state.reveal?.votedIds.includes(p.id) ?? false;
      case "results":
        return p.back;
    }
  };

  return (
    <footer className="border-t-2 border-lilac px-4 py-4 sm:px-8">
      <ul className="flex flex-wrap items-center gap-2" aria-label="Jugadores en la sala">
        {state.players.map((p) => (
          <li key={p.id} className={cn("flex items-center", !p.online && "opacity-50")}>
            <NameTag
              name={p.id === meId ? `${p.name} (tú)` : p.name}
              color={p.color}
              country={p.country}
              className="text-[12px]"
            >
              {done(p) ? <Check className="size-3.5 shrink-0" aria-label="hecho" /> : null}
              {!p.online ? <span className="mono-label text-[9px]">sin conexión</span> : null}
              {isHost && p.id !== meId ? (
                <button
                  type="button"
                  aria-label={`Expulsar a ${p.name}`}
                  onClick={() => onKick(p)}
                  className="-mr-1 rounded-full p-0.5 hover:bg-ink hover:text-bone focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </NameTag>
          </li>
        ))}
      </ul>
    </footer>
  );
}
