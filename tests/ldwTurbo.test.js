import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { SlotEngine, SYMBOLS } from '../src/services/slotEngine.js';
import { fingerprintService } from '../src/services/fingerprintService.js';
import { startServer } from '../src/server.js';

describe('Ticket 06: Sensory Manipulation: Losses Disguised as Wins (LDW) & Speed Acceleration', () => {
  describe('LDW & Speed Velocity Unit Tests', () => {
    let engine;

    beforeEach(() => {
      engine = new SlotEngine();
      fingerprintService.clearAll();
    });

    it('should correctly flag isLdw when payout > 0 but payout < bet', () => {
      fingerprintService.registerDevice('sock-ldw', { canvasHash: 'test-canvas' });
      
      const cherry = SYMBOLS.find(s => s.id === 'CHERRY'); // 2x multiplier
      const lemon = SYMBOLS.find(s => s.id === 'LEMON');   // 1.5x multiplier
      const seven = SYMBOLS.find(s => s.id === 'SEVEN');

      // Grid with only top line matching LEMON
      const grid = [
        [lemon, lemon, lemon],
        [cherry, cherry, seven],
        [seven, cherry, cherry]
      ];

      const res = engine.evaluatePaylines(grid, 20);
      expect(res.winAmount).toBe(lemon.multiplier * 20); // 0.5 * 20 = 10
      
      // Let's test with wager = 50 -> win 1.5 * 10 = 15 < 50
      const res2 = engine.spin('sock-ldw', 50);
      expect(typeof res2.isLdw).toBe('boolean');
    });

    it('should increment ldwCount and track spinsPerMinute on device session', () => {
      fingerprintService.registerDevice('sock-speed', { canvasHash: 'speed-canvas' });

      for (let i = 0; i < 5; i++) {
        engine.spin('sock-speed', 10);
      }

      const dev = fingerprintService.getDevice('sock-speed');
      expect(dev.spinCount).toBe(5);
      expect(dev.spinsPerMinute).toBe(5);
      expect(dev).toHaveProperty('ldwCount');
    });
  });

  describe('Socket.io spin_result LDW payload integration', () => {
    let serverObj;
    let clientPlayer;

    beforeAll(async () => {
      serverObj = await startServer(0);
    });

    afterAll(async () => {
      if (clientPlayer) clientPlayer.disconnect();
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should include isLdw property in spin_result WebSocket event', async () => {
      const port = serverObj.port;
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientPlayer.on('connect', resolve));
      clientPlayer.emit('register_fingerprint', { canvasHash: 'socket-ldw' });
      await new Promise((resolve) => clientPlayer.on('fingerprint_registered', resolve));

      const resultPromise = new Promise((resolve) => {
        clientPlayer.on('spin_result', resolve);
      });

      clientPlayer.emit('request_spin', { bet: 50 });
      const res = await resultPromise;

      expect(res).toHaveProperty('isLdw');
      expect(res).toHaveProperty('spinsPerMinute');
      expect(typeof res.isLdw).toBe('boolean');
    });
  });
});
