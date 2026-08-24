/**
 * Browser Fingerprint Collector for Seminar Simulation
 */
(function(window) {
  function fnv1a(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  }

  function getCanvasFingerprint() {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 200;
      canvas.height = 50;
      const ctx = canvas.getContext('2d');
      if (!ctx) return 'canvas_no_context';

      ctx.textBaseline = 'top';
      ctx.font = "14px 'Arial'";
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#f60';
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = '#069';
      ctx.fillText('SeminarSlotSim 🎲 100$', 2, 15);
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('SeminarSlotSim 🎲 100$', 4, 17);

      return fnv1a(canvas.toDataURL());
    } catch (e) {
      return 'canvas_error';
    }
  }

  function getWebGLRenderer() {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) return 'webgl_not_supported';

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        return gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || 'webgl_unknown_renderer';
      }
      return 'webgl_no_debug_info';
    } catch (e) {
      return 'webgl_error';
    }
  }

  function getAudioFingerprint() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return 'audio_not_supported';
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const comp = ctx.createDynamicsCompressor();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(10000, ctx.currentTime);
      comp.threshold.setValueAtTime(-50, ctx.currentTime);
      comp.knee.setValueAtTime(40, ctx.currentTime);

      osc.connect(comp);
      comp.connect(ctx.destination);
      const hash = fnv1a(`${ctx.sampleRate}_${comp.threshold.value}`);
      ctx.close();
      return hash;
    } catch (e) {
      return 'audio_error';
    }
  }

  window.collectDeviceFingerprint = function() {
    return {
      canvasHash: getCanvasFingerprint(),
      webglRenderer: getWebGLRenderer(),
      audioHash: getAudioFingerprint(),
      screenResolution: `${window.screen.width}x${window.screen.height} @ ${window.devicePixelRatio || 1}x`,
      userAgent: navigator.userAgent
    };
  };
})(window);
