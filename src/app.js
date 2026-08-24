import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

export function createApp() {
  const app = express();

  app.use(express.json());

  // Serve static files for Player UI on /
  app.use('/', express.static(path.join(rootDir, 'public', 'player')));

  // Serve static files for Presenter Panel on /admin
  app.use('/admin', express.static(path.join(rootDir, 'public', 'admin')));

  // Healthcheck endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'online-slot-seminar-sim'
    });
  });

  // Export Session Telemetry JSON endpoint
  app.get('/api/export-telemetry', async (req, res) => {
    const { fingerprintService } = await import('./services/fingerprintService.js');
    const { slotEngine } = await import('./services/slotEngine.js');
    const { polaAuditorService } = await import('./services/polaAuditorService.js');

    const exportData = {
      exportedAt: new Date().toISOString(),
      activeDeceptionConfig: slotEngine.getDeceptionConfig(),
      devices: fingerprintService.getAllDevices(),
      auditLogs: polaAuditorService.getAuditLogs()
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=seminar-telemetry-${Date.now()}.json`);
    res.json(exportData);
  });

  return app;
}
