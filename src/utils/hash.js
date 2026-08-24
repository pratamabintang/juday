/**
 * Computes a fast 32-bit FNV-1a hash for a given string.
 * Returns a hex string formatted hash representation.
 * @param {string} str Input string to hash
 * @returns {string} Hex hash string (e.g. "a1b2c3d4")
 */
export function fnv1aHash(str) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
