import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { FingerprintService } from '../src/services/fingerprintService.js';
import { startServer } from '../src/server.js';
import { fnv1aHash } from '../src/utils/hash.js';

describe('Ticket 02: Device Fingerprint & Telemetry Collector', () => {
  describe('FNV-1a Hash Utility', () => {
    it('should compute consistent hex hashes', () => {
      const h1 = fnv1aHash('test-string');
      const h2 = fnv1aHash('test-string');
      const h3 = fnv1aHash('different-string');
      expect(h1).toBe(h2);
      expect(h1).not.toBe(h3);
      expect(h1).toHaveLength(8);
    });
  });

  describe('FingerprintService Unit Tests', () => {
    let service;

    beforeEach(() => {
      service = new FingerprintService();
    });

    it('should register device and generate persistent deviceHash', () => {
      const record = service.registerDevice('sock-1', {
        canvasHash: 'abc12345',
        webglRenderer: 'NVIDIA RTX 4080',
        audioHash: 'aud99',
        screenResolution: '1920x1080 @ 1x',
        userAgent: 'Mozilla/5.0'
      });

      expect(record.socketId).toBe('sock-1');
      expect(record.deviceHash).toMatch(/^FP-[a-f0-9]{8}$/);
    });

    it('should identify duplicate hardware fingerprints across multiple sockets', () => {
      const telemetry = {
        canvasHash: 'canvas-1',
        webglRenderer: 'Apple M2',
        audioHash: 'aud-1',
        screenResolution: '2560x1600 @ 2x',
        userAgent: 'Safari/17.0'
      };

      service.registerDevice('sock-1', telemetry);
      service.registerDevice('sock-2', telemetry);

      const all = service.getAllDevices();
      expect(all).toHaveLength(2);
      expect(all[0].deviceHash).toBe(all[1].deviceHash);
      expect(all[0].isDuplicateDevice).toBe(true);
      expect(all[1].isDuplicateDevice).toBe(true);
      expect(all[0].concurrentAccountsOnDevice).toBe(2);
    });
  });

  describe('Socket.io Fingerprint Registration & Telemetry Broadcast', () => {
    let serverObj;
    let clientPlayer;
    let clientAdmin;

    beforeAll(async () => {
      serverObj = await startServer(0);
    });

    afterAll(async () => {
      if (clientPlayer) clientPlayer.disconnect();
      if (clientAdmin) clientAdmin.disconnect();
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should register fingerprint and broadcast telemetry to admin', async () => {
      const port = serverObj.port;
      clientAdmin = Client(`http://localhost:${port}`);
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientAdmin.on('connect', resolve));
      await new Promise((resolve) => clientPlayer.on('connect', resolve));

      const telemetryPromise = new Promise((resolve) => {
        clientAdmin.on('telemetry_update', (devices) => {
          if (devices.some(d => d.socketId === clientPlayer.id)) {
            resolve(devices);
          }
        });
      });

      const ackPromise = new Promise((resolve) => {
        clientPlayer.on('fingerprint_registered', resolve);
      });

      clientPlayer.emit('register_fingerprint', {
        canvasHash: 'testcanvas',
        webglRenderer: 'Intel UHD 620',
        audioHash: 'aud1',
        screenResolution: '1366x768 @ 1x',
        userAgent: 'Chrome Test'
      });

      const ack = await ackPromise;
      expect(ack).toHaveProperty('deviceHash');
      expect(ack.socketId).toBe(clientPlayer.id);

      const devices = await telemetryPromise;
      expect(devices.length).toBeGreaterThanOrEqual(1);
      const playerRecord = devices.find(d => d.socketId === clientPlayer.id);
      expect(playerRecord).toBeDefined();
      expect(playerRecord.screenResolution).toBe('1366x768 @ 1x');
    });
  });
});
