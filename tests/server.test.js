import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { io as Client } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { startServer } from '../src/server.js';
import { getLanIp } from '../src/utils/lanIp.js';

describe('Ticket 01: Server & LAN Infrastructure', () => {
  describe('LAN IP Utility', () => {
    it('should return a non-empty IPv4 string', () => {
      const ip = getLanIp();
      expect(typeof ip).toBe('string');
      expect(ip).toMatch(/^(\d{1,3}\.){3}\d{1,3}$/);
    });
  });

  describe('HTTP Endpoints & Static Files', () => {
    let app;

    beforeAll(() => {
      app = createApp();
    });

    it('GET /api/health should return status ok', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('online-slot-seminar-sim');
    });

    it('GET / should serve Player UI static HTML', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Online Slot Simulation');
    });

    it('GET /admin should serve Presenter Panel static HTML', async () => {
      const res = await request(app).get('/admin/');
      expect(res.status).toBe(200);
      expect(res.text).toContain('Presenter Surveillance Matrix');
    });
  });

  describe('Socket.io Connection', () => {
    let serverObj;
    let clientSocket;

    beforeAll(async () => {
      serverObj = await startServer(0); // Random free port
    });

    afterAll(async () => {
      if (clientSocket && clientSocket.connected) {
        clientSocket.disconnect();
      }
      await new Promise((resolve) => serverObj.httpServer.close(resolve));
    });

    it('should establish Socket.io connection and receive welcome message', async () => {
      const port = serverObj.port;
      clientSocket = Client(`http://localhost:${port}`);

      const welcomeMessage = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Socket timeout')), 3000);
        clientSocket.on('connected', (data) => {
          clearTimeout(timeout);
          resolve(data);
        });
      });

      expect(welcomeMessage).toHaveProperty('socketId');
      expect(welcomeMessage).toHaveProperty('timestamp');
    });
  });
});
