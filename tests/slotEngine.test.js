import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { SlotEngine, SYMBOLS } from '../src/services/slotEngine.js';
import { FingerprintService } from '../src/services/fingerprintService.js';
import { startServer } from '../src/server.js';

describe('Ticket 04: Cascading Slot Machine UI & Core Server RNG', () => {
  describe('SlotEngine Unit Tests', () => {
    let engine;
    let fpService;

    beforeEach(() => {
      engine = new SlotEngine();
      fpService = new FingerprintService();
    });

    it('should select random weighted symbols', () => {
      const sym = engine.getRandomSymbol();
      expect(sym).toHaveProperty('id');
      expect(sym).toHaveProperty('symbol');
      expect(sym).toHaveProperty('multiplier');
    });

    it('should accurately evaluate 3-of-a-kind paylines', () => {
      const wild = SYMBOLS.find(s => s.id === 'WILD');
      const crown = SYMBOLS.find(s => s.id === 'CROWN');
      const cherry = SYMBOLS.find(s => s.id === 'CHERRY');

      // Grid with top row matching CROWN
      const grid = [
        [crown, crown, crown],
        [cherry, wild, cherry],
        [cherry, cherry, cherry]
      ];

      const res = engine.evaluatePaylines(grid, 10);
      expect(res.winningLines.length).toBeGreaterThanOrEqual(2); // Top line & Bottom line
      expect(res.winAmount).toBeGreaterThan(0);
    });
  });

  describe('Socket.io request_spin Integration', () => {
    let serverObj;
    let clientPlayer;

    beforeAll(async () => {
      serverObj = await startServer(0);
    });

    afterAll(async () => {
      if (clientPlayer) clientPlayer.disconnect();
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should process request_spin and return spin_result with 3x3 grid', async () => {
      const port = serverObj.port;
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientPlayer.on('connect', resolve));

      clientPlayer.emit('register_fingerprint', { canvasHash: 'slot-test-canvas' });
      await new Promise((resolve) => clientPlayer.on('fingerprint_registered', resolve));

      const resultPromise = new Promise((resolve) => {
        clientPlayer.on('spin_result', resolve);
      });

      clientPlayer.emit('request_spin', { bet: 25 });

      const res = await resultPromise;
      expect(res).toHaveProperty('grid');
      expect(res.grid).toHaveLength(3);
      expect(res.grid[0]).toHaveLength(3);
      expect(res.wager).toBe(25);
      expect(res).toHaveProperty('isWin');
      expect(res).toHaveProperty('totalWagered', 25);
    });
  });
});
