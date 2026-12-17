import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GameSession } from '../../assets/scripts/app/GameSession';
import type { LevelsFile } from '../../assets/scripts/core/level/LevelDefinition';
import { LevelRepository } from '../../assets/scripts/core/level/LevelRepository';
import { GameConfig } from '../../assets/scripts/core/meta/GameConfig';
import { MemoryStorageAdapter } from '../../assets/scripts/core/save/StorageAdapter';
import { saveService } from '../../assets/scripts/core/save/SaveService';
import { createDefaultSave } from '../../assets/scripts/core/save/SaveTypes';

const pack = JSON.parse(
  readFileSync(join(process.cwd(), 'assets/resources/data/levels.json'), 'utf8'),
) as LevelsFile;

const LEVEL = pack.levels[0]!;
const SOLUTION = LEVEL.solution!;
const WRONG_CELL = 0;

function fresh(stamina = GameConfig.staminaMax): GameSession {
  saveService.setStorage(new MemoryStorageAdapter());
  const save = createDefaultSave();
  save.settings.softMode = false;
  save.economy.stamina = stamina;
  save.economy.staminaRegenAt = Date.now();
  saveService.save(save);
  const repo = new LevelRepository();
  repo.load({ schemaVersion: 1, levels: [{ ...LEVEL }] }, { requireUnique: true });
  const session = new GameSession(repo);
  session.start(LEVEL.id, save);
  return session;
}

function clearLevel(session: GameSession): ReturnType<GameSession['getSnapshot']> {
  let snap = session.getSnapshot();
  for (const idx of SOLUTION) snap = session.applyDoubleTap(idx);
  return snap;
}

describe('level clear stars and stamina reward', () => {
  it('awards 3 stars and +1 stamina when the clear is perfect and stamina is below cap', () => {
    const session = fresh(5);
    const snap = clearLevel(session);
    expect(snap.won).toBe(true);
    expect(snap.clearStars).toBe(3);
    expect(snap.staminaReward).toBe(1);
    // Started at 5, spent 1, reward +1.
    expect(snap.stamina).toBe(5);
  });

  it('does not award stamina when a perfect clear happens at the cap', () => {
    const session = fresh(5);
    session.grantStaminaPack();
    expect(session.getSnapshot().stamina).toBe(5);
    const snap = clearLevel(session);
    expect(snap.clearStars).toBe(3);
    expect(snap.staminaReward).toBe(0);
    expect(snap.stamina).toBe(5);
  });

  it('drops one star per heart used and skips the perfect reward', () => {
    const session = fresh(5);
    let snap = session.applyDoubleTap(WRONG_CELL);
    expect(snap.heartsUsed).toBe(1);
    expect(snap.hearts).toBe(GameConfig.heartsPerLevel - 1);
    snap = clearLevel(session);
    expect(snap.won).toBe(true);
    expect(snap.heartsUsed).toBe(1);
    expect(snap.clearStars).toBe(2);
    expect(snap.staminaReward).toBe(0);
  });

  it('a failed attempt does not reduce stars if the retry uses no hearts', () => {
    const session = fresh(5);
    session.applyDoubleTap(WRONG_CELL);
    session.applyDoubleTap(WRONG_CELL);
    session.giveUp();
    const retry = session.retryLevel();
    expect(retry.levelFails).toBe(1);
    expect(retry.heartsUsed).toBe(0);
    const snap = clearLevel(session);
    expect(snap.won).toBe(true);
    expect(snap.clearStars).toBe(3);
    expect(snap.staminaReward).toBe(1);
  });

  it('counts hearts used before a revive, so a revived clear cannot be 3 stars', async () => {
    const session = fresh(5);
    session.applyDoubleTap(WRONG_CELL);
    session.applyDoubleTap(WRONG_CELL);
    const pending = session.getSnapshot();
    expect(pending.needsRevive).toBe(true);
    expect(pending.heartsUsed).toBe(2);
    await session.reviveWithAd();
    const snap = clearLevel(session);
    expect(snap.won).toBe(true);
    expect(snap.heartsUsed).toBe(2);
    expect(snap.clearStars).toBe(1);
    expect(snap.staminaReward).toBe(0);
  });

  it('clamps a stamina pack to the max', () => {
    const session = fresh(3);
    const snap = session.grantStaminaPack();
    expect(snap.stamina).toBe(GameConfig.staminaMax);
  });
});
