import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { io as Client } from 'socket.io-client';
import { startServer } from '../src/server.js';
import { fingerprintService } from '../src/services/fingerprintService.js';
import { polaAuditorService } from '../src/services/polaAuditorService.js';

describe('Ticket 08: Seminar Presenter Suite: Remote Freeze, Broadcast, & Telemetry Export', () => {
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

  describe('WebSocket Remote Control Events', () => {
    it('should broadcast freeze_screen message to player when admin emits broadcast_freeze_message', async () => {
      const port = serverObj.port;
      clientAdmin = Client(`http://localhost:${port}`);
      clientPlayer = Client(`http://localhost:${port}`);

      await new Promise((resolve) => clientAdmin.on('connect', resolve));
      await new Promise((resolve) => clientPlayer.on('connect', resolve));

      const freezePromise = new Promise((resolve) => {
        clientPlayer.on('freeze_screen', resolve);
      });

      clientAdmin.emit('broadcast_freeze_message', {
        title: 'TEST FREEZE',
        message: 'Educational Warning'
      });

      const payload = await freezePromise;
      expect(payload.title).toBe('TEST FREEZE');
      expect(payload.message).toBe('Educational Warning');
    });

    it('should reset all session state when admin emits reset_seminar_session', async () => {
      fingerprintService.registerDevice('dummy-sock', { canvasHash: 'dummy' });
      polaAuditorService.logSpin('dummy-sock', { winAmount: 10 });

      expect(fingerprintService.getAllDevices().length).toBeGreaterThan(0);

      const resetPromise = new Promise((resolve) => {
        clientPlayer.on('session_reset', resolve);
      });

      clientAdmin.emit('reset_seminar_session');
      await resetPromise;

      expect(fingerprintService.getAllDevices()).toHaveLength(0);
      expect(polaAuditorService.getAuditLogs()).toHaveLength(0);
    });
  });

  describe('HTTP Telemetry Export API', () => {
    it('GET /api/export-telemetry should return JSON session report attachment', async () => {
      const res = await request(serverObj.httpServer).get('/api/export-telemetry');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('application/json');
      expect(res.headers['content-disposition']).toContain('attachment; filename=seminar-telemetry');
      expect(res.body).toHaveProperty('exportedAt');
      expect(res.body).toHaveProperty('devices');
      expect(res.body).toHaveProperty('auditLogs');
      expect(res.body).toHaveProperty('activeDeceptionConfig');
    });
  });
});
