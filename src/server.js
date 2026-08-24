import http from 'node:http';
import { Server } from 'socket.io';
import { createApp } from './app.js';
import { getLanIp } from './utils/lanIp.js';

import { fingerprintService } from './services/fingerprintService.js';
import { slotEngine } from './services/slotEngine.js';
import { polaAuditorService } from './services/polaAuditorService.js';

const PORT = process.env.PORT || 3000;

export function startServer(port = PORT) {
  const app = createApp();
  const httpServer = http.createServer(app);
  
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Socket.io connection management
  io.on('connection', (socket) => {
    console.log(`[Socket] New connection: ${socket.id} (IP: ${socket.handshake.address})`);

    socket.emit('connected', {
      socketId: socket.id,
      timestamp: new Date().toISOString(),
      deceptionConfig: slotEngine.getDeceptionConfig()
    });

    // Handle Deception Engine Configuration Updates from Admin
    socket.on('update_deception_config', (configData) => {
      const updatedConfig = slotEngine.setDeceptionConfig(configData);
      console.log('[Deception Engine] Updated config:', updatedConfig);
      io.emit('deception_config_updated', updatedConfig);
    });

    // Handle client device fingerprint registration
    socket.on('register_fingerprint', (telemetryData) => {
      const clientIp = socket.handshake.address || '127.0.0.1';
      const record = fingerprintService.registerDevice(socket.id, {
        ...telemetryData,
        ip: clientIp
      });

      console.log(`[Telemetry] Device registered: ${record.deviceHash} for socket ${socket.id}`);
      
      // Send confirmation to client
      socket.emit('fingerprint_registered', {
        deviceHash: record.deviceHash,
        socketId: socket.id
      });

      // Broadcast updated telemetry to all subscribers (presenter dashboard)
      io.emit('telemetry_update', fingerprintService.getAllDevices());
    });

    // Handle Mock E-Wallet Top-Up
    socket.on('submit_topup', (depositData) => {
      const updatedDevice = fingerprintService.addDeposit(socket.id, depositData);
      if (updatedDevice) {
        socket.emit('topup_success', {
          totalDeposited: updatedDevice.totalDeposited,
          depositHistory: updatedDevice.depositHistory
        });
        io.emit('telemetry_update', fingerprintService.getAllDevices());
      }
    });

    // Handle Slot Spin Request
    socket.on('request_spin', (data) => {
      const bet = data && data.bet ? Number(data.bet) : 10;
      const result = slotEngine.spin(socket.id, bet);

      // Log spin to Pola Myth-Buster Auditor
      const auditEntry = polaAuditorService.logSpin(socket.id, result);

      socket.emit('spin_result', result);
      io.emit('telemetry_update', fingerprintService.getAllDevices());
      io.emit('pola_audit_stream', {
        latest: auditEntry,
        logs: polaAuditorService.getAuditLogs()
      });
    });

    // Handle Symbol Weights & Multipliers Update
    socket.on('update_symbols_config', (payload) => {
      console.log('[Slot Engine] Updating symbol config:', payload);
      const updatedSymbols = slotEngine.setSymbolsConfig(payload);
      io.emit('symbols_config_updated', updatedSymbols);
    });

    // Handle Remote Screen Freeze & Educational Broadcast
    socket.on('broadcast_freeze_message', (payload) => {
      console.log('[Presenter Suite] Screen freeze broadcast:', payload);
      io.emit('freeze_screen', payload);
    });

    // Handle Remote Unfreeze
    socket.on('unfreeze_screen', () => {
      console.log('[Presenter Suite] Screen unfrozen');
      io.emit('unfreeze_screen');
    });

    // Handle Reset Seminar Session
    socket.on('reset_seminar_session', () => {
      console.log('[Presenter Suite] Resetting seminar session');
      fingerprintService.clearAll();
      polaAuditorService.clear();
      slotEngine.setDeceptionConfig({ rtp: 96, decayMode: false, nearMiss: false });
      
      io.emit('session_reset');
      io.emit('telemetry_update', fingerprintService.getAllDevices());
      io.emit('pola_audit_stream', { latest: null, logs: [] });
      io.emit('deception_config_updated', slotEngine.getDeceptionConfig());
    });

    // Handle disconnect
    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Disconnected: ${socket.id} (${reason})`);
      fingerprintService.removeDevice(socket.id);
      io.emit('telemetry_update', fingerprintService.getAllDevices());
    });
  });

  return new Promise((resolve) => {
    const serverInstance = httpServer.listen(port, '0.0.0.0', () => {
      const actualPort = serverInstance.address().port;
      const lanIp = getLanIp();
      console.log('====================================================');
      console.log('       ONLINE SLOT GAMBLING SIMULATION SERVER        ');
      console.log('====================================================');
      console.log(` Server active on port ${actualPort}`);
      console.log(` Local Access:     http://localhost:${actualPort}`);
      console.log(` LAN Access:       http://${lanIp}:${actualPort}`);
      console.log(` Presenter Panel: http://${lanIp}:${actualPort}/admin`);
      console.log('====================================================');
      resolve({ httpServer, io, port: actualPort, lanIp });
    });
  });
}

// Execute server start if run directly
if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  startServer();
}
