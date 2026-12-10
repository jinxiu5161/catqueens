import type { CellState, LevelDefinition } from '../puzzle/PuzzleTypes';
import { colOf, rowOf } from '../puzzle/PuzzleTypes';
import { neighborIndexes } from '../puzzle/PuzzleRules';
import { puzzleSolver } from '../puzzle/PuzzleSolver';
import { firstForcedPlacement } from '../level/LevelDifficulty';
import type { HintResult } from './HintTypes';

/** Match T3 copy「周围八格」— one hint should clear a satisfying cascade band. */
const MAX_CASCADE_HINT_TARGETS = 8;

/**
 * Deterministic hints:
 * 1) If placed cats already force EMPTY cells via row/col/region/adj, suggest × (BULK_EXCLUDE).
 * 2) Else highlight a forced EMPTY cell that must be CAT.
 */
export class HintService {
  getHint(level: LevelDefinition, board: CellState[]): HintResult {
    // Ignore EXCLUDED notes — player may still flip them to cats.
    // Only CAT placements constrain solvability for hints / wrong-place.
    const solve = puzzleSolver.solveFromCatsOnly(level, board, {
      maxSolutions: 2,
      timeoutMs: 2500,
    });

    if (solve.status === 'ZERO') {
      return {
        level: 1,
        status: 'CURRENT_STATE_UNSOLVABLE',
        targetCells: [],
        explanationKey: 'hint.unsolvable',
      };
    }

    if (solve.status === 'TIMEOUT' || solve.status === 'MANY') {
      return {
        level: 2,
        status: 'NO_DETERMINISTIC_HINT',
        targetCells: [],
        explanationKey: 'hint.no_deterministic',
      };
    }

    const cascade = pickCascadeExcludes(level, board, MAX_CASCADE_HINT_TARGETS);
    if (cascade.length > 0) {
      return {
        level: 1,
        status: 'AVAILABLE',
        targetCells: cascade,
        explanationKey: 'hint.cascade_exclude',
        explanationArgs: { n: cascade.length },
        suggestedAction: {
          type: 'BULK_EXCLUDE',
          before: cascade.map((index) => ({ index, state: 'EMPTY' as const })),
          after: cascade.map((index) => ({ index, state: 'EXCLUDED' as const })),
          timestamp: Date.now(),
        },
      };
    }

    const solution = solve.solutions[0] ?? [];
    const forcedEmpty = new Set(solution.filter((idx) => board[idx] === 'EMPTY'));
    if (forcedEmpty.size === 0) {
      return {
        level: 1,
        status: 'NO_DETERMINISTIC_HINT',
        targetCells: [],
        explanationKey: 'hint.no_deterministic',
      };
    }

    // Prefer singleton-forced cats so T3 cascade payoff shows up on the next hint.
    const singleton = firstForcedPlacement(level);
    const target =
      singleton != null && forcedEmpty.has(singleton) && board[singleton] === 'EMPTY'
        ? singleton
        : [...forcedEmpty].sort((a, b) => a - b)[0]!;
    return {
      level: 1,
      status: 'AVAILABLE',
      targetCells: [target],
      explanationKey: 'hint.forced_cell',
      explanationArgs: { cell: target + 1 },
      suggestedAction: {
        type: 'PLACE_CAT',
        before: [{ index: target, state: 'EMPTY' }],
        after: [{ index: target, state: 'CAT' }],
        timestamp: Date.now(),
      },
    };
  }
}

/**
 * EMPTY cells that are immediately ruled out by current CAT placements
 * (same row / col / region / 8-adj). Neighbors first so the tip feels like「周围八格」.
 */
export function pickCascadeExcludes(
  level: LevelDefinition,
  board: CellState[],
  maxTargets: number,
): number[] {
  const size = level.size;
  const neighbors: number[] = [];
  const sameRegion: number[] = [];
  const sameLine: number[] = [];
  const seen = new Set<number>();

  const push = (bucket: number[], index: number): void => {
    if (board[index] !== 'EMPTY' || seen.has(index)) return;
    seen.add(index);
    bucket.push(index);
  };

  for (let cat = 0; cat < board.length; cat++) {
    if (board[cat] !== 'CAT') continue;
    const r = rowOf(cat, size);
    const c = colOf(cat, size);
    const region = level.regions[cat]!;

    for (const n of neighborIndexes(cat, size)) push(neighbors, n);

    for (let i = 0; i < size * size; i++) {
      if (i === cat) continue;
      if (level.regions[i] === region) {
        push(sameRegion, i);
        continue;
      }
      if (rowOf(i, size) === r || colOf(i, size) === c) {
        push(sameLine, i);
      }
    }
  }

  const ordered = [...neighbors, ...sameRegion, ...sameLine];
  return ordered.slice(0, Math.max(0, maxTargets));
}

export const hintService = new HintService();
