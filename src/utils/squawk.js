const EMERGENCY_SQUAWKS = {
  '7500': 'HIJACK',
  '7600': 'RADIO FAILURE',
  '7700': 'EMERGENCY',
}

/**
 * Returns true if the squawk code is an emergency code.
 * @param {string|number} squawk
 */
export function isEmergency(squawk) {
  return squawk != null && String(squawk) in EMERGENCY_SQUAWKS
}

/**
 * Returns the emergency label for a squawk code, or null if not an emergency.
 * @param {string|number} squawk
 * @returns {string|null}
 */
export function getSquawkLabel(squawk) {
  return EMERGENCY_SQUAWKS[String(squawk)] ?? null
}
