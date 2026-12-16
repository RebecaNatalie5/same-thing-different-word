import { describe, expect, it } from "vitest";

import { CATEGORIES, CURSOR_COLORS, MAX_PLAYERS, TOTAL_ROUNDS } from "@/lib/game-data";
import {
  agreedCategory,
  canVoteFor,
  computeResults,
  normalizeAnswer,
  type Person,
} from "@/lib/game-logic";

const ana: Person = { id: "a", name: "Ana", country: "ES", color: "pink" };
const beto: Person = { id: "b", name: "Beto", country: "BR", color: "sage" };
const caro: Person = { id: "c", name: "Caro", country: "AR", color: "bone" };

describe("game rules", () => {
  it("plays 10 rounds and every category has enough things to name", () => {
    expect(TOTAL_ROUNDS).toBe(10);
    for (const c of CATEGORIES) expect(c.items.length).toBeGreaterThanOrEqual(TOTAL_ROUNDS);
  });

  it("allows up to 8 players, each with their own cursor colour", () => {
    expect(MAX_PLAYERS).toBe(8);
    expect(new Set(CURSOR_COLORS.map((c) => c.id)).size).toBeGreaterThanOrEqual(MAX_PLAYERS);
  });

  it("starts only when every player picked the same category", () => {
    expect(agreedCategory(["ropa", "ropa", "ropa"])).toBe("ropa");
    expect(agreedCategory(["ropa", "dulces", "ropa"])).toBeNull();
    expect(agreedCategory(["ropa", null, "ropa"])).toBeNull();
    expect(agreedCategory([])).toBeNull();
  });

  it("never lets a player vote their own answer", () => {
    expect(canVoteFor("a", "a")).toBe(false);
    expect(canVoteFor("a", "b")).toBe(true);
  });

  it("treats answers as equal regardless of case and accents", () => {
    expect(normalizeAnswer("  Melocotón! ")).toBe(normalizeAnswer("melocoton"));
    expect(normalizeAnswer("piña")).not.toBe(normalizeAnswer("pina"));
  });
});

describe("results", () => {
  const answers = [
    { round: 0, playerId: "a", text: "Palomitas", timeMs: 2000 },
    { round: 0, playerId: "b", text: "Pipoca", timeMs: 9000 },
    { round: 0, playerId: "c", text: "palomitas", timeMs: 4000 },
    { round: 1, playerId: "a", text: "Fresa", timeMs: 1000 },
    { round: 1, playerId: "b", text: "Morango", timeMs: 8000 },
    { round: 1, playerId: "c", text: "Frutilla", timeMs: 3000 },
  ];
  const votes = [
    { round: 0, voterId: "a", targetId: "b" },
    { round: 0, voterId: "c", targetId: "b" },
    { round: 0, voterId: "b", targetId: "b" }, // own answer: must not count
    { round: 1, voterId: "a", targetId: "b" },
    { round: 1, voterId: "b", targetId: "c" },
  ];
  const results = computeResults([ana, beto, caro], answers, votes);
  const award = (id: string) => results.awards.find((a) => a.id === id);

  it("ranks players by votes received, ignoring votes for oneself", () => {
    expect(results.ranking.map((r) => [r.person.name, r.votes])).toEqual([
      ["Beto", 3],
      ["Caro", 1],
      ["Ana", 0],
    ]);
  });

  it("names who took longest and who was fastest", () => {
    expect(award("slowest")?.people[0]?.name).toBe("Beto");
    expect(award("fastest")?.people[0]?.name).toBe("Ana");
  });

  it("finds the most voted answer, the twins and the repeat voter", () => {
    expect(award("best-answer")?.detail).toContain("Pipoca");
    expect(award("twins")?.people.map((p) => p.name)).toEqual(["Ana", "Caro"]);
    expect(award("unique")?.people[0]?.name).toBe("Beto");
    expect(award("fan")?.people[0]?.name).toBe("Ana");
  });
});
