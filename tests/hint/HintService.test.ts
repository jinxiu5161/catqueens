import { describe, expect, it } from 'vitest';
import { STARTER_LEVELS } from '../../assets/scripts/data/StarterLevels';
import {
  hintService,
  pickCascadeExcludes,
} from '../../assets/scripts/core/hint/HintService';
import { emptyBoard } from '../../assets/scripts/core/puzzle/PuzzleTypes';
import { firstForcedPlacement } from '../../assets/scripts/core/level/LevelDifficulty';

describe('HintService cascade exclude', () => {
  const level26 = STARTER_LEVELS.levels.find((l) => l.id === 26)!;

  it('L26 empty board hints a forced cat placement', () => {
    const board = emptyBoard(level26.size);
    const hint = hintService.getHint(level26, board);
    expect(hint.status).toBe('AVAILABLE');
    expect(hint.suggestedAction?.type).toBe('PLACE_CAT');
    expect(hint.targetCells).toEqual([firstForcedPlacement(level26)]);
  });

  it('L26 after forced cat hints up to 8 cascade × cells', () => {
    const board = emptyBoard(level26.size);
    const cat = firstForcedPlacement(level26)!;
    board[cat] = 'CAT';

    const all = pickCascadeExcludes(level26, board, 99);
    expect(all.length).toBeGreaterThanOrEqual(8);

    const hint = hintService.getHint(level26, board);
    expect(hint.status).toBe('AVAILABLE');
    expect(hint.suggestedAction?.type).toBe('BULK_EXCLUDE');
    expect(hint.explanationKey).toBe('hint.cascade_exclude');
    expect(hint.targetCells).toHaveLength(8);
    expect(hint.suggestedAction?.after).toHaveLength(8);
    expect(hint.suggestedAction?.after.every((c) => c.state === 'EXCLUDED')).toBe(true);
    for (const i of hint.targetCells) {
      expect(board[i]).toBe('EMPTY');
      expect(all).toContain(i);
    }
  });
});
