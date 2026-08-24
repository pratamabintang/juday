import { fnv1aHash } from '../utils/hash.js';

export class FingerprintService {
  constructor() {
    // Map<socketId, DeviceRecord>
    this.devices = new Map();
  }

  /**
   * Registers or updates a device fingerprint record.
   * @param {string} socketId 
   * @param {object} rawTelemetry 
   * @returns {object} Formatted device record
   */
  registerDevice(socketId, rawTelemetry = {}) {
    const {
      canvasHash = '',
      webglRenderer = '',
      audioHash = '',
      screenResolution = '',
      userAgent = '',
      ip = '127.0.0.1'
    } = rawTelemetry;

    // Generate persistent device hash from hardware parameters
    const compositeString = `${canvasHash}|${webglRenderer}|${audioHash}|${screenResolution}|${userAgent}`;
    const deviceHash = `FP-${fnv1aHash(compositeString)}`;

    const record = {
      socketId,
      deviceHash,
      canvasHash,
      webglRenderer,
      audioHash,
      screenResolution,
      userAgent,
      ip,
      connectedAt: new Date().toISOString(),
      depositHistory: [],
      totalDeposited: 0,
      spinCount: 0,
      totalWagered: 0,
      totalWon: 0,
      ldwCount: 0,
      spinsPerMinute: 0,
      spinTimestamps: [],
      riskScore: 10 // Base vulnerability risk score
    };

    this.devices.set(socketId, record);
    return record;
  }

  /**
   * Removes a device from active connected devices.
   * @param {string} socketId 
   */
  removeDevice(socketId) {
    this.devices.delete(socketId);
  }

  /**
   * Retrieves a device record by socketId.
   * @param {string} socketId 
   */
  getDevice(socketId) {
    return this.devices.get(socketId);
  }

  /**
   * Records a deposit transaction and computes identity links and risk scores.
   * @param {string} socketId 
   * @param {object} depositPayload 
   */
  addDeposit(socketId, depositPayload = {}) {
    const device = this.devices.get(socketId);
    if (!device) return null;

    const {
      provider = 'DANA',
      accountName = 'Anonymous User',
      accountNumber = '08123456789',
      amount = 100
    } = depositPayload;

    const numAmount = Number(amount) || 100;

    const depositRecord = {
      id: `DEP-${Date.now()}-${Math.floor(Math.random()*1000)}`,
      provider,
      accountName,
      accountNumber,
      amount: numAmount,
      timestamp: new Date().toISOString()
    };

    device.depositHistory.push(depositRecord);
    device.totalDeposited += numAmount;

    // Recalculate Risk Score (10 base + deposit weight + deposit frequency)
    device.riskScore = Math.min(100, 10 + Math.floor(device.totalDeposited / 10) + (device.depositHistory.length * 5));

    return device;
  }

  /**
   * Returns list of all connected device records with cross-account ewallet identity links.
   * @returns {Array<object>}
   */
  getAllDevices() {
    const list = Array.from(this.devices.values());
    
    // Map of deviceHash -> array of unique ewallet accounts used
    // Map of ewalletNumber -> array of deviceHashes used
    const hashToEwallets = new Map();
    const ewalletToHashes = new Map();

    for (const dev of list) {
      if (!hashToEwallets.has(dev.deviceHash)) {
        hashToEwallets.set(dev.deviceHash, new Set());
      }

      for (const dep of dev.depositHistory) {
        const ewKey = `${dep.provider}:${dep.accountNumber}`;
        hashToEwallets.get(dev.deviceHash).add(ewKey);

        if (!ewalletToHashes.has(ewKey)) {
          ewalletToHashes.set(ewKey, new Set());
        }
        ewalletToHashes.get(ewKey).add(dev.deviceHash);
      }
    }

    // Count occurrences of each deviceHash
    const hashCounts = new Map();
    for (const dev of list) {
      hashCounts.set(dev.deviceHash, (hashCounts.get(dev.deviceHash) || 0) + 1);
    }

    return list.map(dev => {
      const ewallets = Array.from(hashToEwallets.get(dev.deviceHash) || []);
      
      // Check if any ewallet used by this device is also used by other deviceHashes
      let sharedHardwareEwalletLink = false;
      for (const dep of dev.depositHistory) {
        const ewKey = `${dep.provider}:${dep.accountNumber}`;
        if ((ewalletToHashes.get(ewKey) || new Set()).size > 1) {
          sharedHardwareEwalletLink = true;
          break;
        }
      }

      return {
        ...dev,
        isDuplicateDevice: (hashCounts.get(dev.deviceHash) || 0) > 1,
        concurrentAccountsOnDevice: hashCounts.get(dev.deviceHash) || 1,
        ewalletAccountsUsed: ewallets,
        multipleEwalletsOnHardware: ewallets.length > 1,
        sharedHardwareEwalletLink
      };
    });
  }

  /**
   * Clears all recorded device sessions.
   */
  clearAll() {
    this.devices.clear();
  }
}

export const fingerprintService = new FingerprintService();
