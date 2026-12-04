// Treaties between players: truces that hold for some turns and alliances that last until broken.
// A computer player answers an offer at once; an offer to a human waits until that human answers it
// (or the turn ends). Players under a treaty cannot attack each other or take each other's cities;
// allies share their sight with the viewer.
import type { GameEvent } from './events';
import { hexDistance } from './hex';
import { nextFloat } from './random';
import { runScenarioRound } from './scenario';
import { DIPLOMACY, PERSONALITIES } from './rules';
import { isHuman, maxHp, personalityOf, refreshVisibility, sharesVision, stats, treatyBetween } from './queries';
import type { GameState, PlayerIndex, Proposal, TreatyKind } from './types';

/** Why an offer cannot be made, or null when it can. */
export type ProposalProblem = 'self' | 'gone' | 'lastTwo' | 'already' | 'asked' | 'needsTruce';

const aliveCount = (s: GameState) => s.players.filter((p) => p.alive).length;

export function proposalProblem(s: GameState, from: PlayerIndex, to: PlayerIndex, kind: TreatyKind): ProposalProblem | null {
  if (from === to || from < 0 || to < 0) return 'self';
  if (!s.players[from]?.alive || !s.players[to]?.alive) return 'gone';
  // The last two players fight it out.
  if (aliveCount(s) <= 2) return 'lastTwo';
  const treaty = treatyBetween(s, from, to);
  if (treaty && (treaty.kind === 'alliance' || kind === 'truce')) return 'already';
  // One offer a turn between the same two players, whoever made it.
  if (s.diplomacy.proposals.some((x) => x.turn === s.turn && ((x.from === from && x.to === to) || (x.from === to && x.to === from)))) return 'asked';
  if (kind === 'alliance' && treaty?.kind !== 'truce') return 'needsTruce';
  return null;
}

/** Fighting strength: each unit's attack and defence, by its health. */
export function militaryStrength(s: GameState, p: PlayerIndex): number {
  let sum = 0;
  for (const u of s.units) {
    if (u.owner !== p) continue;
    const T = stats(s, u);
    sum += ((T.attack + T.defense) * u.hp) / maxHp(u);
  }
  return sum;
}

const cityCount = (s: GameState, p: PlayerIndex) => s.cities.filter((c) => c.owner === p).length;

/** The player far ahead of everyone else in cities, or -1. No one makes peace with the leader. */
export function leader(s: GameState): PlayerIndex {
  const counts = s.players.map((p, k) => (p.alive ? cityCount(s, k) : 0));
  const order = counts.map((n, k) => [n, k]).sort((a, b) => b[0] - a[0]);
  if (order.length < 2 || order[0][0] < 3) return -1;
  return order[0][0] >= order[1][0] * DIPLOMACY.leaderShare ? order[0][1] : -1;
}

/** Fewest tiles between a city of one player and a city of the other. */
function frontDistance(s: GameState, a: PlayerIndex, b: PlayerIndex): number {
  let best = Infinity;
  for (const x of s.cities) {
    if (x.owner !== a) continue;
    for (const y of s.cities) if (y.owner === b) best = Math.min(best, hexDistance(s, x.tile, y.tile));
  }
  return best;
}

/**
 * How much a computer player wants a treaty with another player; it accepts at 0 or more. A truce
 * appeals to the weaker side and to peaceful leaders; an alliance needs a truce that has held, and a
 * shared stronger rival. Nobody deals with a player that broke a treaty lately, or with the leader.
 */
export function treatyAppeal(s: GameState, ai: PlayerIndex, other: PlayerIndex, kind: TreatyKind): number {
  let score = PERSONALITIES[personalityOf(s, ai)].peace;
  const mine = militaryStrength(s, ai) + 1;
  const theirs = militaryStrength(s, other) + 1;
  const ratio = theirs / mine;
  // Afraid of a stronger neighbour, keen to fight a weaker one.
  score += ratio > 1.3 ? 0.4 : ratio < 0.7 ? -0.4 : 0;
  // A distant player is no threat; peace with it costs little either way.
  if (frontDistance(s, ai, other) > 8) score += 0.1;
  for (const b of s.diplomacy.betrayals) {
    if (b.by === other && s.turn - b.turn <= DIPLOMACY.trustTurns) score -= b.against === ai ? 2 : 0.5;
  }
  if (leader(s) === other) score -= 1;
  if (kind === 'alliance') {
    const truce = treatyBetween(s, ai, other);
    if (truce?.kind !== 'truce' || s.turn - truce.since < DIPLOMACY.allianceAfter) return -1;
    // Worth it against a common rival stronger than this player.
    const rival = s.players.some((p, q) => p.alive && q !== ai && q !== other && !treatyBetween(s, ai, q) && !treatyBetween(s, other, q) && militaryStrength(s, q) > mine);
    score += rival ? 0.3 : -0.4;
    score -= 0.3;
  }
  return score;
}

function sign(s: GameState, a: PlayerIndex, b: PlayerIndex, kind: TreatyKind): GameEvent[] {
  s.diplomacy.treaties = s.diplomacy.treaties.filter((t) => !((t.a === a && t.b === b) || (t.a === b && t.b === a)));
  s.diplomacy.treaties.push({ a, b, kind, since: s.turn, until: kind === 'truce' ? s.turn + DIPLOMACY.truceTurns - 1 : null });
  // An ally's sight joins the viewer's.
  if (sharesVision(s, a) || sharesVision(s, b)) refreshVisibility(s);
  return [{ type: 'treatySigned', a, b, kind }];
}

/**
 * Offers a treaty. A computer player answers at once (signed or refused); an offer to a human waits
 * for answerProposal.
 */
export function proposeTreaty(s: GameState, from: PlayerIndex, to: PlayerIndex, kind: TreatyKind): GameEvent[] {
  if (proposalProblem(s, from, to, kind)) return [];
  const proposal: Proposal = { from, to, kind, turn: s.turn, answer: 'pending' };
  s.diplomacy.proposals.push(proposal);
  if (isHuman(s, to)) return [{ type: 'proposalMade', from, to, kind }];
  if (treatyAppeal(s, to, from, kind) >= 0) {
    proposal.answer = 'accepted';
    return sign(s, from, to, kind);
  }
  proposal.answer = 'refused';
  return [{ type: 'proposalRefused', from, to, kind }];
}

/** Offers still waiting for this human's answer. */
export const pendingProposals = (s: GameState, to: PlayerIndex) => s.diplomacy.proposals.filter((x) => x.to === to && x.answer === 'pending');

/** A human answers an offer made to them this turn or the last. */
export function answerProposal(s: GameState, to: PlayerIndex, from: PlayerIndex, accept: boolean): GameEvent[] {
  const proposal = pendingProposals(s, to).find((x) => x.from === from);
  if (!proposal || !s.players[from].alive) return [];
  proposal.answer = accept ? 'accepted' : 'refused';
  if (!accept) return [{ type: 'proposalRefused', from, to: proposal.to, kind: proposal.kind }];
  return sign(s, from, to, proposal.kind);
}

/** Breaks a treaty. Every computer player remembers it for DIPLOMACY.trustTurns turns. */
export function declareWar(s: GameState, by: PlayerIndex, against: PlayerIndex): GameEvent[] {
  const treaty = treatyBetween(s, by, against);
  if (!treaty) return [];
  s.diplomacy.treaties = s.diplomacy.treaties.filter((t) => t !== treaty);
  s.diplomacy.betrayals.push({ by, against, turn: s.turn });
  if (sharesVision(s, by) || sharesVision(s, against)) refreshVisibility(s);
  return [{ type: 'treatyEnded', a: by, b: against, kind: treaty.kind, reason: 'broken' }];
}

/**
 * The start of a round: truces that have run out end, and every treaty ends once only two players
 * are left. Offers older than the last turn are forgotten, answered or not.
 */
export function startRound(s: GameState): GameEvent[] {
  const events: GameEvent[] = [];
  const lastTwo = aliveCount(s) <= 2;
  s.diplomacy.treaties = s.diplomacy.treaties.filter((t) => {
    if (!lastTwo && (t.until === null || t.until >= s.turn)) return true;
    events.push({ type: 'treatyEnded', a: t.a, b: t.b, kind: t.kind, reason: 'expired' });
    return false;
  });
  s.diplomacy.proposals = s.diplomacy.proposals.filter((x) => x.turn >= s.turn - 1);
  s.diplomacy.betrayals = s.diplomacy.betrayals.filter((b) => s.turn - b.turn <= DIPLOMACY.trustTurns);
  if (events.length) refreshVisibility(s);
  return events.concat(runScenarioRound(s));
}

/**
 * A computer player's diplomacy for its turn. It leaves an alliance with a player that has become the
 * leader; then makes offers, now and then, to each living player it wants a treaty with: a truce
 * first, an alliance once a truce has held.
 */
export function aiDiplomacy(s: GameState, p: PlayerIndex): GameEvent[] {
  const events: GameEvent[] = [];
  const top = leader(s);
  if (top >= 0 && top !== p && treatyBetween(s, p, top)?.kind === 'alliance') events.push(...declareWar(s, p, top));
  s.players.forEach((other, q) => {
    if (q === p || !other.alive) return;
    const kind: TreatyKind = treatyBetween(s, p, q) ? 'alliance' : 'truce';
    if (proposalProblem(s, p, q, kind)) return;
    // It offers only what it clearly wants, and not every turn.
    if (treatyAppeal(s, p, q, kind) < 0.2 || nextFloat(s) >= DIPLOMACY.offerChance) return;
    events.push(...proposeTreaty(s, p, q, kind));
  });
  return events;
}
