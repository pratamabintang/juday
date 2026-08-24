import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { SlotEngine } from '../src/services/slotEngine.js';
import { fingerprintService } from '../src/services/fingerprintService.js';
import { startServer } from '../src/server.js';

describe('Ticket 05: Deception Engine: Configurable RTP Decay & Forced Near-Misses', () => {
  describe('SlotEngine Deception Unit Tests', () => {
    let engine;

    beforeEach(() => {
      engine = new SlotEngine();
      fingerprintService.clearAll();
    });

    it('should update and retrieve deception configuration', () => {
      engine.setDeceptionConfig({ rtp: 30, decayMode: true, nearMiss: true });
      const cfg = engine.getDeceptionConfig();
      expect(cfg.rtp).toBe(30);
      expect(cfg.decayMode).toBe(true);
      expect(cfg.nearMiss).toBe(true);
    });

    it('should compute dynamic RTP decay over spin count', () => {
      engine.setDeceptionConfig({ decayMode: true });
      
      const mockDeviceEarly = { spinCount: 2 };
      const mockDeviceLate = { spinCount: 20 };

      expect(engine.getEffectiveRtp(mockDeviceEarly)).toBe(98);
      expect(engine.getEffectiveRtp(mockDeviceLate)).toBeLessThan(90);
    });

    it('should apply forced near-miss when loss occurs and nearMissEnabled is true', () => {
      engine.setDeceptionConfig({ nearMiss: true, rtp: 0 });
      fingerprintService.registerDevice('sock-loss', { canvasHash: 'test' });

      // Force multiple spins to observe near-miss flag
      let nearMissSeen = false;
      for (let i = 0; i < 20; i++) {
        const res = engine.spin('sock-loss', 10);
        if (!res.isWin && res.isNearMissApplied) {
          nearMissSeen = true;
          // Verify center row has 2 matching CROWN symbols
          expect(res.grid[1][0].id).toBe('CROWN');
          expect(res.grid[1][1].id).toBe('CROWN');
          break;
        }
      }
      expect(nearMissSeen).toBe(true);
    });
  });

  describe('Socket.io update_deception_config Integration', () => {
    let serverObj;
    let clientAdmin;

    beforeAll(async () => {
      serverObj = await startServer(0);
    });

    afterAll(async () => {
      if (clientAdmin) clientAdmin.disconnect();
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should update server deception config and broadcast to subscribers', async () => {
      const port = serverObj.port;
      clientAdmin = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientAdmin.on('connect', resolve));

      const updatePromise = new Promise((resolve) => {
        clientAdmin.on('deception_config_updated', resolve);
      });

      clientAdmin.emit('update_deception_config', {
        rtp: 15,
        decayMode: true,
        nearMiss: true
      });

      const updated = await updatePromise;
      expect(updated.rtp).toBe(15);
      expect(updated.decayMode).toBe(true);
      expect(updated.nearMiss).toBe(true);
    });
  });
});
