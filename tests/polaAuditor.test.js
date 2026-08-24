import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { PolaAuditorService } from '../src/services/polaAuditorService.js';
import { startServer } from '../src/server.js';

describe('Ticket 07: Pola Myth-Buster Ticker & Server Entropy Auditor', () => {
  describe('PolaAuditorService Unit Tests', () => {
    let service;

    beforeEach(() => {
      service = new PolaAuditorService();
    });

    it('should create audit log with entropy seed and 0.00% correlation metric', () => {
      const entry = service.logSpin('sock-pola-1', {
        wager: 10,
        winAmount: 0,
        isWin: false,
        isNearMissApplied: true
      });

      expect(entry).toHaveProperty('spinId');
      expect(entry.socketId).toBe('sock-pola-1');
      expect(entry.rawEntropySeed).toHaveLength(32); // 16 bytes hex = 32 chars
      expect(entry.polaCorrelation).toContain('0.00%');
      expect(service.getAuditLogs()).toHaveLength(1);
    });
  });

  describe('Socket.io pola_audit_stream Integration', () => {
    let serverObj;
    let clientAdmin;
    let clientPlayer;

    beforeAll(async () => {
      serverObj = await startServer(0);
    });

    afterAll(async () => {
      if (clientAdmin) clientAdmin.disconnect();
      if (clientPlayer) clientPlayer.disconnect();
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should stream pola_audit_stream events to admin when spin occurs', async () => {
      const port = serverObj.port;
      clientAdmin = Client(`http://localhost:${port}`);
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientAdmin.on('connect', resolve));
      await new Promise((resolve) => clientPlayer.on('connect', resolve));

      clientPlayer.emit('register_fingerprint', { canvasHash: 'pola-test-canvas' });
      await new Promise((resolve) => clientPlayer.on('fingerprint_registered', resolve));

      const auditPromise = new Promise((resolve) => {
        clientAdmin.on('pola_audit_stream', (data) => {
          if (data.latest && data.latest.socketId === clientPlayer.id) {
            resolve(data);
          }
        });
      });

      clientPlayer.emit('request_spin', { bet: 10 });

      const streamData = await auditPromise;
      expect(streamData).toHaveProperty('latest');
      expect(streamData.latest.rawEntropySeed).toBeDefined();
      expect(streamData.logs.length).toBeGreaterThanOrEqual(1);
    });
  });
});
