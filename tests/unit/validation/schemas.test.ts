import { describe, it, expect } from 'vitest';
import { 
  ObjectiveSchema, 
  MissionSchema, 
  EnemySchema, 
  WeaponSchema, 
  BossSchema, 
  PickupSchema, 
  UpgradeSchema,
  EnemiesDataSchema,
  WeaponsDataSchema,
  BossesDataSchema,
  PickupsDataSchema,
  UpgradesDataSchema
} from '../../../src/game/validation/schemas';
import * as fs from 'fs';
import * as path from 'path';

describe('Zod Schemas Validation', () => {
  describe('ObjectiveSchema', () => {
    it('should validate valid objectives', () => {
      const validObjective = {
        id: 'test_obj',
        type: 'kill_group',
        target: 'enemy_1',
        count: 10
      };
      expect(ObjectiveSchema.parse(validObjective)).toEqual(validObjective);
    });

    it('should fail on invalid objective type', () => {
      const invalidObjective = {
        id: 'test_obj',
        type: 'invalid_type'
      };
      expect(() => ObjectiveSchema.parse(invalidObjective)).toThrow();
    });

    it('should handle optional fields', () => {
      const minimalObjective = {
        id: 'test_obj',
        type: 'survive'
      };
      expect(ObjectiveSchema.parse(minimalObjective)).toEqual(minimalObjective);
    });
  });

  describe('MissionSchema', () => {
    it('should validate a valid mission structure', () => {
      const validMission = {
        id: 'test_mission',
        displayName: 'Test Mission',
        tilemap: 'test_map',
        playerSpawn: 'spawn_1',
        objectives: [
          { id: 'obj_1', type: 'survive', durationMs: 60000 }
        ],
        waves: [
          { 
            id: 'wave_1', 
            trigger: 'time', 
            timeMs: 0, 
            spawns: [{ enemyId: 'enemy_1', count: 5, spawnPointIds: ['sp_1'] }] 
          }
        ]
      };
      expect(MissionSchema.parse(validMission)).toEqual(validMission);
    });
  });

  describe('EnemySchema', () => {
    it('should validate a valid enemy', () => {
      const validEnemy = {
        id: 'drone',
        type: 'fighter',
        hull: 10,
        shield: 5,
        armor: 2,
        speed: 100,
        score: 50,
        ai: 'basic'
      };
      expect(EnemySchema.parse(validEnemy)).toEqual(validEnemy);
    });
  });

  describe('WeaponSchema', () => {
    it('should validate weapons with fireIntervalMs', () => {
      const weapon = { id: 'blaster', fireIntervalMs: 100 };
      expect(WeaponSchema.parse(weapon)).toEqual(weapon);
    });

    it('should validate weapons with chargeTimeMs', () => {
      const weapon = { id: 'laser', chargeTimeMs: 500 };
      expect(WeaponSchema.parse(weapon)).toEqual(weapon);
    });
  });

  describe('Actual Data Validation', () => {
    const dataDir = path.resolve(__dirname, '../../../src/data');

    it('should validate enemies.json', () => {
      const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'enemies.json'), 'utf-8'));
      expect(() => EnemiesDataSchema.parse(data)).not.toThrow();
    });

    it('should validate weapons.json', () => {
      const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'weapons.json'), 'utf-8'));
      expect(() => WeaponsDataSchema.parse(data)).not.toThrow();
    });

    it('should validate bosses.json', () => {
      const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'bosses.json'), 'utf-8'));
      expect(() => BossesDataSchema.parse(data)).not.toThrow();
    });

    it('should validate pickups.json', () => {
      const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'pickups.json'), 'utf-8'));
      expect(() => PickupsDataSchema.parse(data)).not.toThrow();
    });

    it('should validate upgrades.json', () => {
      const data = JSON.parse(fs.readFileSync(path.join(dataDir, 'upgrades.json'), 'utf-8'));
      expect(() => UpgradesDataSchema.parse(data)).not.toThrow();
    });

    it('should validate all mission files', () => {
      const missionsDir = path.join(dataDir, 'missions');
      const files = fs.readdirSync(missionsDir);
      files.forEach(file => {
        if (file.endsWith('.json')) {
          const data = JSON.parse(fs.readFileSync(path.join(missionsDir, file), 'utf-8'));
          try {
            MissionSchema.parse(data);
          } catch (error) {
            console.error(`Validation failed for ${file}:`, error);
            throw error;
          }
        }
      });
    });
  });
});
