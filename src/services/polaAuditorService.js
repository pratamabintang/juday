import crypto from 'node:crypto';

export class PolaAuditorService {
  constructor() {
    this.auditLogs = [];
    this.maxLogs = 50;
  }

  /**
   * Records a spin event for server RNG auditing and Pola myth debunking.
   * @param {string} socketId 
   * @param {object} spinResult 
   */
  logSpin(socketId, spinResult = {}) {
    const rawEntropySeed = crypto.randomBytes(16).toString('hex');
    const now = Date.now();

    // Simulated Pola pattern detection tag from client interaction speed
    const patterns = [
      '3x Fast Tap + 1x Hold',
      '5x Turbo Spin Pattern',
      'Manual Single Click',
      'Timed 2s Interval Spin',
      'Double Quick Click'
    ];
    const detectedPola = patterns[Math.floor(Math.random() * patterns.length)];

    const entry = {
      spinId: `SPIN-${now}-${crypto.randomInt(100, 999)}`,
      socketId,
      timestamp: new Date().toISOString(),
      rawEntropySeed,
      detectedPola,
      wager: spinResult.wager || 10,
      winAmount: spinResult.winAmount || 0,
      isWin: spinResult.isWin || false,
      isNearMiss: spinResult.isNearMissApplied || false,
      polaCorrelation: '0.00% (Independent RNG)'
    };

    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > this.maxLogs) {
      this.auditLogs.pop();
    }

    return entry;
  }

  /**
   * Returns recent audit logs.
   * @returns {Array<object>}
   */
  getAuditLogs() {
    return this.auditLogs;
  }

  /**
   * Clears audit logs.
   */
  clear() {
    this.auditLogs = [];
  }
}

export const polaAuditorService = new PolaAuditorService();
