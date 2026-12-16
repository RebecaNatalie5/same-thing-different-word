// Pure game rules: no I/O, shared by the server and the results screen.

export type Person = { id: string; name: string; country: string; color: string };
export type ResultAnswer = { round: number; playerId: string; text: string; timeMs: number };
export type ResultVote = { round: number; voterId: string; targetId: string };

/** Compares answers ignoring case, accents, punctuation and extra spaces. */
export function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    .replace(/#/g, " ")
    .replace(/ñ/g, "#")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/#/g, "ñ")
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The category everyone picked, or null while someone has not voted or votes differ. */
export function agreedCategory(votes: (string | null)[]): string | null {
  const first = votes[0];
  if (!first) return null;
  return votes.every((v) => v === first) ? first : null;
}

/** A player may vote any answer except their own. */
export function canVoteFor(voterId: string, targetId: string): boolean {
  return voterId !== targetId;
}

export type Award = {
  id: string;
  title: string;
  description: string;
  people: Person[];
  detail: string;
};

export type RankingRow = { person: Person; votes: number };

export type GameResults = {
  ranking: RankingRow[];
  awards: Award[];
};

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace(".", ",")} s`;
}

export function computeResults(
  people: Person[],
  answers: ResultAnswer[],
  rawVotes: ResultVote[],
): GameResults {
  const byId = new Map(people.map((p) => [p.id, p]));
  const votes = rawVotes.filter((v) => canVoteFor(v.voterId, v.targetId) && byId.has(v.targetId));
  const players = people.filter((p) => answers.some((a) => a.playerId === p.id));

  const received = new Map<string, number>();
  for (const v of votes) received.set(v.targetId, (received.get(v.targetId) ?? 0) + 1);
  const ranking: RankingRow[] = players
    .map((person) => ({ person, votes: received.get(person.id) ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.person.name.localeCompare(b.person.name));

  const awards: Award[] = [];
  const mine = (id: string) => answers.filter((a) => a.playerId === id);

  // Time spent writing.
  const totals = players.map((p) => ({
    person: p,
    total: mine(p.id).reduce((sum, a) => sum + a.timeMs, 0),
  }));
  if (totals.length >= 2) {
    const slowest = totals.reduce((a, b) => (b.total > a.total ? b : a));
    const fastest = totals.reduce((a, b) => (b.total < a.total ? b : a));
    awards.push({
      id: "slowest",
      title: "La tortuga",
      description: "A quien más le costó escribir",
      people: [slowest.person],
      detail: `${seconds(slowest.total)} pensando en total`,
    });
    if (fastest.person.id !== slowest.person.id) {
      awards.push({
        id: "fastest",
        title: "El rayo",
        description: "Lo tenía clarísimo",
        people: [fastest.person],
        detail: `${seconds(fastest.total)} en total`,
      });
    }
  }

  // The single most voted answer.
  const perAnswer = new Map<string, number>();
  for (const v of votes) {
    const key = `${v.round}:${v.targetId}`;
    perAnswer.set(key, (perAnswer.get(key) ?? 0) + 1);
  }
  let best: { answer: ResultAnswer; count: number } | null = null;
  for (const a of answers) {
    const count = perAnswer.get(`${a.round}:${a.playerId}`) ?? 0;
    if (count > 0 && (!best || count > best.count)) best = { answer: a, count };
  }
  const bestPerson = best ? byId.get(best.answer.playerId) : undefined;
  if (best && bestPerson) {
    awards.push({
      id: "best-answer",
      title: "La palabra de la partida",
      description: "La respuesta más votada",
      people: [bestPerson],
      detail: `«${best.answer.text}» · ${best.count} ${best.count === 1 ? "voto" : "votos"}`,
    });
  }

  // Answers nobody else wrote.
  const groups = new Map<string, Set<string>>();
  for (const a of answers) {
    const key = `${a.round}:${normalizeAnswer(a.text)}`;
    const set = groups.get(key) ?? new Set<string>();
    set.add(a.playerId);
    groups.set(key, set);
  }
  if (players.length >= 2) {
    const unique = players.map((p) => ({
      person: p,
      count: mine(p.id).filter(
        (a) => (groups.get(`${a.round}:${normalizeAnswer(a.text)}`)?.size ?? 0) === 1,
      ).length,
    }));
    const top = unique.reduce((a, b) => (b.count > a.count ? b : a));
    if (top.count > 0) {
      awards.push({
        id: "unique",
        title: "El bicho raro",
        description: "Palabras que nadie más usó",
        people: [top.person],
        detail: `${top.count} ${top.count === 1 ? "respuesta única" : "respuestas únicas"}`,
      });
    }
  }

  // The pair that agreed the most.
  let pair: { a: Person; b: Person; count: number } | null = null;
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      if (!a || !b) continue;
      let count = 0;
      for (const set of groups.values()) if (set.has(a.id) && set.has(b.id)) count++;
      if (count > 0 && (!pair || count > pair.count)) pair = { a, b, count };
    }
  }
  if (pair) {
    awards.push({
      id: "twins",
      title: "Almas gemelas",
      description: "Los que más coincidieron",
      people: [pair.a, pair.b],
      detail: `${pair.count} ${pair.count === 1 ? "respuesta igual" : "respuestas iguales"}`,
    });
  }

  // Longest answers on average.
  if (players.length >= 2) {
    const lengths = players.map((p) => {
      const list = mine(p.id);
      const avg = list.reduce((sum, a) => sum + a.text.trim().length, 0) / Math.max(1, list.length);
      return { person: p, avg };
    });
    const top = lengths.reduce((a, b) => (b.avg > a.avg ? b : a));
    awards.push({
      id: "novelist",
      title: "El novelista",
      description: "Las respuestas más largas",
      people: [top.person],
      detail: `${Math.round(top.avg)} letras de media`,
    });
  }

  // Who kept voting for the same person.
  const fans = new Map<string, number>();
  for (const v of votes) {
    const key = `${v.voterId}>${v.targetId}`;
    fans.set(key, (fans.get(key) ?? 0) + 1);
  }
  let fan: { voter: Person; target: Person; count: number } | null = null;
  for (const [key, count] of fans) {
    const [voterId, targetId] = key.split(">");
    const voter = voterId ? byId.get(voterId) : undefined;
    const target = targetId ? byId.get(targetId) : undefined;
    if (voter && target && count >= 2 && (!fan || count > fan.count))
      fan = { voter, target, count };
  }
  if (fan) {
    awards.push({
      id: "fan",
      title: "Fan número uno",
      description: "No paró de votar a la misma persona",
      people: [fan.voter],
      detail: `${fan.count} votos para ${fan.target.name}`,
    });
  }

  return { ranking, awards };
}
