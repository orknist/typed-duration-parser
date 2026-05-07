/**
 * Duration Parser
 *
 * Parses human-readable duration strings to milliseconds.
 * Inspired by parse-duration (MIT), rewritten in TypeScript for CJS/ESM compatibility.
 *
 * Supported formats:
 * - Single unit: "15m", "1h", "7d"
 * - Multiple units: "1h30m", "1d12h", "2h30m15s"
 * - Long names: "1 hour", "2 days", "30 minutes"
 * - Negative: "-1h", "-30m"
 * - Decimal: "1.5h", "0.5d"
 */

// =============================================================================
// UNIT DEFINITIONS (milliseconds)
// =============================================================================

const MS = 1;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30.44 * DAY; // Average month
const YEAR = 365.25 * DAY; // Average year

/**
 * Unit lookup table - maps unit aliases to milliseconds
 */
const UNITS: Record<string, number> = {
  // Years
  year: YEAR,
  yr: YEAR,
  y: YEAR,
  // Months
  month: MONTH,
  mo: MONTH,
  mth: MONTH,
  // Weeks
  week: WEEK,
  wk: WEEK,
  w: WEEK,
  // Days
  day: DAY,
  d: DAY,
  // Hours
  hour: HOUR,
  hr: HOUR,
  h: HOUR,
  // Minutes
  minute: MINUTE,
  min: MINUTE,
  m: MINUTE,
  // Seconds
  second: SECOND,
  sec: SECOND,
  s: SECOND,
  // Milliseconds
  millisecond: MS,
  millisec: MS,
  ms: MS,
};

// =============================================================================
// PARSER
// =============================================================================

/**
 * Regex to match duration segments: number + optional unit
 * Supports integers, decimals, and scientific notation
 */
const DURATION_RE = /(-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)\s*([a-zA-Z]*)/g;

/**
 * Parse a duration string to milliseconds.
 *
 * @param input - Duration string (e.g., "15m", "1h30m", "2 days")
 * @returns Duration in milliseconds, or null if invalid
 *
 * @example
 * parseDuration("15m")     // 900000
 * parseDuration("1h30m")   // 5400000
 * parseDuration("2 days")  // 172800000
 * parseDuration("1.5h")    // 5400000
 * parseDuration("-30m")    // -1800000
 * parseDuration("invalid") // null
 */
export function parseDuration(input: string): number | null {
  if (!input || typeof input !== 'string') {
    return null;
  }

  const str = input.trim();
  if (!str) return null;

  const isNegative = str.startsWith('-');
  let result: number | null = null;
  let prevUnitMs: number | undefined;
  let match: RegExpExecArray | null;

  // Reset regex state
  DURATION_RE.lastIndex = 0;

  while ((match = DURATION_RE.exec(str)) !== null) {
    const value = parseFloat(match[1]);
    let unitStr = match[2]?.toLowerCase() || '';

    if (isNaN(value)) continue;

    // If no unit specified, infer next smaller unit
    if (!unitStr) {
      if (prevUnitMs) {
        // Find next smaller unit
        const sortedUnits = ['y', 'mo', 'w', 'd', 'h', 'm', 's', 'ms'];
        const sortedMs = [YEAR, MONTH, WEEK, DAY, HOUR, MINUTE, SECOND, MS];
        for (let i = 0; i < sortedMs.length; i++) {
          if (sortedMs[i] < prevUnitMs) {
            unitStr = sortedUnits[i];
            break;
          }
        }
      }
      if (!unitStr) unitStr = 'ms';
    }

    // Strip trailing 's' for plural (e.g., "hours" -> "hour")
    const unitMs = UNITS[unitStr] ?? UNITS[unitStr.replace(/s$/, '')];

    if (unitMs !== undefined) {
      result = (result ?? 0) + value * unitMs;
      prevUnitMs = unitMs;
    }
  }

  if (result === null) return null;

  return isNegative ? -Math.abs(result) : result;
}

// =============================================================================
// CONVENIENCE FUNCTIONS
// =============================================================================

/**
 * Parse duration string to seconds.
 *
 * @param input - Duration string
 * @returns Duration in seconds
 * @throws Error if format is invalid
 */
export function parseDurationToSeconds(input: string): number {
  const ms = parseDuration(input);
  if (ms === null) {
    throw new Error(`Invalid duration format: "${input}"`);
  }
  return Math.floor(ms / 1000);
}

/**
 * Parse duration string to milliseconds (strict).
 *
 * @param input - Duration string
 * @returns Duration in milliseconds
 * @throws Error if format is invalid
 */
export function parseDurationMs(input: string): number {
  const ms = parseDuration(input);
  if (ms === null) {
    throw new Error(`Invalid duration format: "${input}"`);
  }
  return ms;
}

// =============================================================================
// VALIDATION
// =============================================================================

/**
 * Validate if a string is a valid duration format.
 *
 * @param input - String to validate
 * @returns true if valid duration format
 */
export function isValidDuration(input: string): boolean {
  return parseDuration(input) !== null;
}

// =============================================================================
// FORMATTING
// =============================================================================

/**
 * Format milliseconds to a human-readable duration string.
 *
 * @param ms - Duration in milliseconds
 * @returns Formatted duration string (e.g., "1h30m", "2d", "45s")
 */
export function formatDuration(ms: number): string {
  if (ms === 0) return '0ms';

  const isNegative = ms < 0;
  let remaining = Math.abs(ms);
  const parts: string[] = [];

  const units: [string, number][] = [
    ['d', DAY],
    ['h', HOUR],
    ['m', MINUTE],
    ['s', SECOND],
    ['ms', MS],
  ];

  for (const [unit, unitMs] of units) {
    if (remaining >= unitMs) {
      const value = Math.floor(remaining / unitMs);
      remaining -= value * unitMs;
      parts.push(`${value}${unit}`);
    }
  }

  return (isNegative ? '-' : '') + parts.join('');
}

// =============================================================================
// EXPORTS
// =============================================================================

export { UNITS as durationUnits };
