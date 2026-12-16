import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '../../assets/scripts/core/save/StorageAdapter';
import { saveService } from '../../assets/scripts/core/save/SaveService';
import { createDefaultSave } from '../../assets/scripts/core/save/SaveTypes';
import { grantStamina } from '../../assets/scripts/core/meta/StaminaClock';
import { GameConfig } from '../../assets/scripts/core/meta/GameConfig';

describe('settings persistence', () => {
  it('keeps audio, haptic, language, and cloud preference across reload', () => {
    saveService.setStorage(new MemoryStorageAdapter());
    const save = createDefaultSave();
    save.settings.sfx = false;
    save.settings.bgm = false;
    save.settings.haptic = false;
    save.settings.language = 'en';
    save.settings.cloudSync = true;
    saveService.save(save);

    const loaded = saveService.load();
    expect(loaded.settings.sfx).toBe(false);
    expect(loaded.settings.bgm).toBe(false);
    expect(loaded.settings.haptic).toBe(false);
    expect(loaded.settings.language).toBe('en');
    expect(loaded.settings.cloudSync).toBe(true);
  });

  it('menu stamina purchase still clamps to the max', () => {
    expect(grantStamina(4, GameConfig.staminaMax, GameConfig.staminaPackAmount)).toBe(5);
  });
});
