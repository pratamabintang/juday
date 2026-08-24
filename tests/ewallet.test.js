import { describe, it, expect, beforeEach, beforeAll, afterAll } from 'vitest';
import { io as Client } from 'socket.io-client';
import { FingerprintService } from '../src/services/fingerprintService.js';
import { startServer } from '../src/server.js';

describe('Ticket 03: Mock E-Wallet Top-Up & Identity Linking Matrix', () => {
  describe('FingerprintService E-Wallet & Risk Scoring Unit Tests', () => {
    let service;

    beforeEach(() => {
      service = new FingerprintService();
    });

    it('should add deposits and update totalDeposited and riskScore', () => {
      service.registerDevice('sock-1', { canvasHash: 'canvas-1' });
      
      service.addDeposit('sock-1', {
        provider: 'DANA',
        accountName: 'Alice',
        accountNumber: '08111111111',
        amount: 100
      });

      const dev = service.getDevice('sock-1');
      expect(dev.totalDeposited).toBe(100);
      expect(dev.depositHistory).toHaveLength(1);
      expect(dev.riskScore).toBeGreaterThan(10);
    });

    it('should detect multiple e-wallet accounts associated with a single hardware fingerprint', () => {
      const telemetry = { canvasHash: 'canvas-hardware-A', webglRenderer: 'GPU-A' };
      service.registerDevice('sock-1', telemetry);

      service.addDeposit('sock-1', { provider: 'DANA', accountNumber: '08111' });
      service.addDeposit('sock-1', { provider: 'OVO', accountNumber: '08222' });

      const all = service.getAllDevices();
      expect(all[0].multipleEwalletsOnHardware).toBe(true);
      expect(all[0].ewalletAccountsUsed).toContain('DANA:08111');
      expect(all[0].ewalletAccountsUsed).toContain('OVO:08222');
    });

    it('should detect a single e-wallet account shared across different hardware fingerprints', () => {
      service.registerDevice('sock-1', { canvasHash: 'hardware-1' });
      service.registerDevice('sock-2', { canvasHash: 'hardware-2' });

      service.addDeposit('sock-1', { provider: 'GoPay', accountNumber: '08999' });
      service.addDeposit('sock-2', { provider: 'GoPay', accountNumber: '08999' });

      const all = service.getAllDevices();
      expect(all[0].sharedHardwareEwalletLink).toBe(true);
      expect(all[1].sharedHardwareEwalletLink).toBe(true);
    });
  });

  describe('Socket.io submit_topup Integration', () => {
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

    it('should process submit_topup and broadcast updated telemetry to admin', async () => {
      const port = serverObj.port;
      clientAdmin = Client(`http://localhost:${port}`);
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientAdmin.on('connect', resolve));
      await new Promise((resolve) => clientPlayer.on('connect', resolve));

      clientPlayer.emit('register_fingerprint', { canvasHash: 'integration-canvas' });
      await new Promise((resolve) => clientPlayer.on('fingerprint_registered', resolve));

      const telemetryPromise = new Promise((resolve) => {
        clientAdmin.on('telemetry_update', (devices) => {
          const dev = devices.find(d => d.socketId === clientPlayer.id);
          if (dev && dev.totalDeposited > 0) {
            resolve(dev);
          }
        });
      });

      clientPlayer.emit('submit_topup', {
        provider: 'DANA',
        accountName: 'Bob',
        accountNumber: '08555555',
        amount: 250
      });

      const updatedDev = await telemetryPromise;
      expect(updatedDev.totalDeposited).toBe(250);
      expect(updatedDev.ewalletAccountsUsed).toContain('DANA:08555555');
    });
  });
});
