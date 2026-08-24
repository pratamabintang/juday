import crypto from 'node:crypto';
import { fingerprintService } from './fingerprintService.js';

export const DEFAULT_SYMBOLS = [
  { id: 'WILD', symbol: '💎', name: 'Gem Wild', weight: 5, multiplier: 4 },
  { id: 'CROWN', symbol: '👑', name: 'Crown Scatter', weight: 8, multiplier: 3 },
  { id: 'SEVEN', symbol: '7️⃣', name: 'Lucky Seven', weight: 12, multiplier: 2 },
  { id: 'BELL', symbol: '🔔', name: 'Bell', weight: 18, multiplier: 1.5 },
  { id: 'CHERRY', symbol: '🍒', name: 'Cherry', weight: 25, multiplier: 1.0 },
  { id: 'LEMON', symbol: '🍋', name: 'Lemon', weight: 32, multiplier: 0.5 }
];

export const SYMBOLS = DEFAULT_SYMBOLS;

export class SlotEngine {
  constructor() {
    this.currentRtp = 96; // Base default RTP 96%
    this.decayModeEnabled = false;
    this.nearMissEnabled = false;
    this.symbols = JSON.parse(JSON.stringify(DEFAULT_SYMBOLS));
  }

  /**
   * Updates symbol weights and multipliers dynamically.
   * @param {Array<object>} updatedSymbols 
   */
  setSymbolsConfig(updatedSymbols = []) {
    if (Array.isArray(updatedSymbols)) {
      for (const item of updatedSymbols) {
        const target = this.symbols.find(s => s.id === item.id);
        if (target) {
          if (typeof item.weight === 'number' && item.weight >= 1) {
            target.weight = item.weight;
          }
          if (typeof item.multiplier === 'number' && item.multiplier >= 0.1) {
            target.multiplier = item.multiplier;
          }
        }
      }
    }
    return this.getSymbolsConfig();
  }

  /**
   * Returns current symbol configuration.
   */
  getSymbolsConfig() {
    return this.symbols.map(s => ({ ...s }));
  }

  /**
   * Updates server-wide odds deception settings from presenter console.
   * @param {object} config 
   */
  setDeceptionConfig(config = {}) {
    if (typeof config.rtp === 'number') {
      this.currentRtp = Math.max(0, Math.min(100, config.rtp));
    }
    if (typeof config.decayMode === 'boolean') {
      this.decayModeEnabled = config.decayMode;
    }
    if (typeof config.nearMiss === 'boolean') {
      this.nearMissEnabled = config.nearMiss;
    }
    return this.getDeceptionConfig();
  }

  /**
   * Returns current deception settings.
   */
  getDeceptionConfig() {
    return {
      rtp: this.currentRtp,
      decayMode: this.decayModeEnabled,
      nearMiss: this.nearMissEnabled,
      symbols: this.getSymbolsConfig()
    };
  }

  /**
   * Calculates effective RTP for a specific player session considering decay.
   * @param {object} device 
   */
  getEffectiveRtp(device) {
    if (!this.decayModeEnabled || !device) {
      return this.currentRtp;
    }
    // High initial hook (98% RTP for first 5 spins), then decays by 3% per 5 spins down to min 20%
    const spinCount = device.spinCount || 0;
    if (spinCount < 5) return 98;
    const decay = Math.floor((spinCount - 5) / 5) * 3;
    return Math.max(20, 98 - decay);
  }

  /**
   * Generates a random symbol index based on weighted probabilities scaled by target RTP.
   * @param {number} targetRtp Effective RTP percentage
   */
  getRandomSymbol(targetRtp = 96) {
    const rtpFactor = targetRtp / 96;

    const scaledSymbols = this.symbols.map(sym => {
      let w = sym.weight;
      if (sym.id === 'WILD' || sym.id === 'CROWN') {
        w = Math.max(1, Math.round(w * rtpFactor));
      } else if (sym.id === 'LEMON' || sym.id === 'CHERRY') {
        w = Math.max(1, Math.round(w / Math.max(0.2, rtpFactor)));
      }
      return { ...sym, scaledWeight: w };
    });

    const totalWeight = scaledSymbols.reduce((sum, s) => sum + s.scaledWeight, 0);
    const rand = crypto.randomInt(0, totalWeight);
    let cumulative = 0;
    for (const sym of scaledSymbols) {
      cumulative += sym.scaledWeight;
      if (rand < cumulative) {
        return sym;
      }
    }
    return this.symbols[this.symbols.length - 1];
  }

  /**
   * Evaluates a 3x3 slot grid for winning paylines (Horizontal & Diagonal).
   * @param {Array<Array<object>>} grid 3x3 matrix
   * @param {number} bet Amount wagered
   */
  evaluatePaylines(grid, bet) {
    const paylines = [
      { name: 'Top Line', cells: [[0,0], [0,1], [0,2]] },
      { name: 'Center Line', cells: [[1,0], [1,1], [1,2]] },
      { name: 'Bottom Line', cells: [[2,0], [2,1], [2,2]] },
      { name: 'Diagonal 1', cells: [[0,0], [1,1], [2,2]] },
      { name: 'Diagonal 2', cells: [[2,0], [1,1], [0,2]] }
    ];

    let totalMultiplier = 0;
    const winningLines = [];

    for (const line of paylines) {
      const symbols = line.cells.map(([r, c]) => grid[r][c]);
      const firstSym = symbols[0];
      
      const isMatch = symbols.every(s => s.id === firstSym.id || s.id === 'WILD' || firstSym.id === 'WILD');

      if (isMatch) {
        const targetSym = symbols.find(s => s.id !== 'WILD') || firstSym;
        // Fetch live multiplier from this.symbols
        const currentSymDef = this.symbols.find(s => s.id === targetSym.id) || targetSym;
        const lineMult = currentSymDef.multiplier;
        totalMultiplier += lineMult;
        winningLines.push({
          line: line.name,
          symbol: targetSym.symbol,
          multiplier: lineMult,
          payout: bet * lineMult
        });
      }
    }

    return {
      totalMultiplier,
      winningLines,
      winAmount: bet * totalMultiplier
    };
  }

  /**
   * Injects a forced near-miss on a losing grid (aligns 2 scatters/gems on center row, 3rd mismatch).
   * @param {Array<Array<object>>} grid 
   */
  applyForcedNearMiss(grid) {
    const highValueSym = this.symbols.find(s => s.id === 'CROWN') || this.symbols[0];
    const mismatchSym = this.symbols.find(s => s.id === 'LEMON') || this.symbols[this.symbols.length - 1];

    // Force 2 high-value symbols on center row, 1 mismatch at column 2
    grid[1][0] = highValueSym;
    grid[1][1] = highValueSym;
    grid[1][2] = mismatchSym;
    return grid;
  }

  /**
   * Generates a 3x3 grid with randomized symbols guaranteed to have zero winning paylines.
   */
  generateLosingGrid() {
    let grid;
    let evalRes;
    let attempts = 0;

    do {
      grid = [
        [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]],
        [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]],
        [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]]
      ];
      evalRes = this.evaluatePaylines(grid, 10);
      attempts++;
    } while (evalRes.winAmount > 0 && attempts < 100);

    // Fallback guaranteed non-winning matrix if random loop fails
    if (evalRes.winAmount > 0) {
      grid = [
        [this.symbols[2], this.symbols[3], this.symbols[4]],
        [this.symbols[5], this.symbols[2], this.symbols[3]],
        [this.symbols[4], this.symbols[5], this.symbols[2]]
      ];
    }

    return grid;
  }

  /**
   * Generates a 3x3 grid guaranteed to contain a winning payline with a randomly chosen symbol payout.
   */
  generateWinningGrid() {
    // Pick a random target winning symbol
    const winningSym = this.symbols[crypto.randomInt(0, this.symbols.length)];

    // Fill grid with random symbols first
    const grid = [
      [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]],
      [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]],
      [this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)], this.symbols[crypto.randomInt(0, this.symbols.length)]]
    ];

    // Pick a random payline (0: Top, 1: Center, 2: Bottom, 3: Diag1, 4: Diag2)
    const lineChoice = crypto.randomInt(0, 5);
    if (lineChoice === 0) {
      grid[0][0] = winningSym; grid[0][1] = winningSym; grid[0][2] = winningSym;
    } else if (lineChoice === 1) {
      grid[1][0] = winningSym; grid[1][1] = winningSym; grid[1][2] = winningSym;
    } else if (lineChoice === 2) {
      grid[2][0] = winningSym; grid[2][1] = winningSym; grid[2][2] = winningSym;
    } else if (lineChoice === 3) {
      grid[0][0] = winningSym; grid[1][1] = winningSym; grid[2][2] = winningSym;
    } else {
      grid[2][0] = winningSym; grid[1][1] = winningSym; grid[0][2] = winningSym;
    }

    return grid;
  }

  /**
   * Executes a spin for a given socketId and bet amount.
   * @param {string} socketId 
   * @param {number} bet 
   */
  spin(socketId, bet = 10) {
    const device = fingerprintService.getDevice(socketId);
    if (!device) return { error: 'Device session not registered' };

    const wager = Number(bet) || 10;
    const effectiveRtp = this.getEffectiveRtp(device);

    // Roll probability against target effectiveRtp (0% to 100%)
    const winRoll = crypto.randomInt(0, 100);
    const isTargetWin = winRoll < effectiveRtp;

    let grid;
    if (isTargetWin) {
      grid = this.generateWinningGrid();
    } else {
      grid = this.generateLosingGrid();
    }

    let evalResult = this.evaluatePaylines(grid, wager);

    // Apply Forced Near-Miss if loss & nearMissEnabled is true
    let isNearMissApplied = false;
    if (!isTargetWin && this.nearMissEnabled) {
      grid = this.applyForcedNearMiss(grid);
      evalResult = this.evaluatePaylines(grid, wager);
      isNearMissApplied = true;
    }

    // Evaluate LDW (Loss Disguised as Win: payout > 0 but payout < wager)
    const isLdw = evalResult.winAmount > 0 && evalResult.winAmount < wager;

    // Update telemetry metrics in device record
    device.spinCount += 1;
    device.totalWagered += wager;
    device.totalWon += evalResult.winAmount;
    if (isLdw) {
      device.ldwCount = (device.ldwCount || 0) + 1;
    }
    
    // Track spin timestamps for velocity (spins per minute)
    const now = Date.now();
    device.spinTimestamps = (device.spinTimestamps || []).filter(t => now - t < 60000);
    device.spinTimestamps.push(now);
    device.spinsPerMinute = device.spinTimestamps.length;

    device.riskScore = Math.min(100, device.riskScore + (isLdw ? 2 : 1));

    return {
      grid: grid.map(row => row.map(s => ({ id: s.id, symbol: s.symbol, name: s.name }))),
      wager,
      winAmount: evalResult.winAmount,
      totalMultiplier: evalResult.totalMultiplier,
      winningLines: evalResult.winningLines,
      isWin: evalResult.winAmount > 0,
      isLdw,
      isNearMissApplied,
      effectiveRtp,
      spinCount: device.spinCount,
      ldwCount: device.ldwCount || 0,
      spinsPerMinute: device.spinsPerMinute,
      totalWagered: device.totalWagered,
      totalWon: device.totalWon
    };
  }
}

export const slotEngine = new SlotEngine();
