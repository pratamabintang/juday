import os from 'node:os';

/**
 * Retrieves the non-internal IPv4 address of the host machine for local network (LAN) access.
 * Returns '127.0.0.1' if no network interface is found.
 * @returns {string} Local IPv4 address
 */
export function getLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      // Skip internal (loopback) and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}
