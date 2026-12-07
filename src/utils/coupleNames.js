/**
 * Multilingual couple / recipient name parsing & formatting utilities.
 * Supports English, Hindi, Marathi, Gujarati, Bengali, Tamil joiners plus custom joiners.
 */

export const BUILTIN_JOINER_SPLIT_REGEX =
  /(?:\s*(?:&|\+|♡|❤)\s*|\s+(?:and|weds|with|संग|और|आणि|संगे|અને|સંગ|ও|এবং|மற்றும்)\s+)/i;

export const BUILTIN_JOINER_CAPTURE_REGEX =
  /(?:\s*(&|\+|♡|❤)\s*|\s+(and|weds|with|संग|और|आणि|संगे|અને|સંગ|ও|এবং|மற்றும்)\s+)/i;

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitByCustomJoiner(rawNames, joiner) {
  const j = String(joiner || '').trim();
  if (!j) return null;
  const escaped = escapeRegExp(j);
  const pattern = /^[^a-zA-Z0-9\u0900-\u0D7F]+$/.test(j)
    ? new RegExp(`\\s*${escaped}\\s*`)
    : new RegExp(`\\s+${escaped}\\s+`, 'i');
  const parts = String(rawNames)
    .split(pattern)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length >= 2 ? [parts[0], parts.slice(1).join(` ${j} `)] : null;
}

/**
 * Resolve { first, second, joiner } from explicit fields and/or combined `names` string.
 * Never appends a phantom second fallback name (e.g. "Riya") when user-provided `names` is single-part.
 */
export function parseCoupleNames(rawNames, options = {}) {
  const {
    firstName,
    secondName,
    nameJoiner,
    fallbackFirst = 'Aarav',
    fallbackSecond = 'Riya',
    defaultJoiner = '&',
  } = options;

  const hasExplicitFirst = firstName !== undefined && firstName !== null;
  const hasExplicitSecond = secondName !== undefined && secondName !== null;
  const explicitJoiner =
    nameJoiner !== undefined && nameJoiner !== null ? String(nameJoiner).trim() : '';

  if (hasExplicitFirst || hasExplicitSecond) {
    const rawStr = String(rawNames || '').trim();
    const parsedFromRaw = !hasExplicitFirst || !hasExplicitSecond
      ? parseCoupleNames(rawStr, {
          nameJoiner: explicitJoiner || undefined,
          fallbackFirst: '',
          fallbackSecond: '',
          defaultJoiner,
        })
      : { first: '', second: '', joiner: defaultJoiner };

    const first = hasExplicitFirst ? String(firstName).trim() : parsedFromRaw.first || fallbackFirst;
    const second = hasExplicitSecond ? String(secondName).trim() : parsedFromRaw.second || '';
    const joiner = explicitJoiner || parsedFromRaw.joiner || defaultJoiner;
    return { first, second, joiner };
  }

  const trimmed = String(rawNames || '').trim();
  if (!trimmed) {
    return {
      first: fallbackFirst,
      second: fallbackSecond,
      joiner: explicitJoiner || defaultJoiner,
    };
  }

  if (explicitJoiner) {
    const customSplit = splitByCustomJoiner(trimmed, explicitJoiner);
    if (customSplit) {
      return {
        first: customSplit[0],
        second: customSplit[1],
        joiner: explicitJoiner,
      };
    }
  }

  const joinerMatch = trimmed.match(BUILTIN_JOINER_CAPTURE_REGEX);
  const parts = trimmed
    .split(BUILTIN_JOINER_SPLIT_REGEX)
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length >= 2) {
    const capturedJoiner = (joinerMatch?.[1] || joinerMatch?.[2] || '').trim();
    return {
      first: parts[0],
      second: parts[1],
      joiner: explicitJoiner || capturedJoiner || defaultJoiner,
    };
  }

  return {
    first: parts[0] || fallbackFirst,
    second: '',
    joiner: explicitJoiner || defaultJoiner,
  };
}

/**
 * Convenience pair splitter returning [first, second].
 */
export function splitNamesPair(
  rawNames,
  fallbackFirst = 'Aarav',
  fallbackSecond = 'Riya',
  explicitJoiner = ''
) {
  const { first, second } = parseCoupleNames(rawNames, {
    nameJoiner: explicitJoiner || undefined,
    fallbackFirst,
    fallbackSecond,
  });
  return [first, second];
}

/**
 * Format display string cleanly without dangling joiner when second name is empty.
 */
export function formatCoupleDisplay(first, second, joiner = '&') {
  const a = String(first || '').trim();
  const b = String(second || '').trim();
  const j = String(joiner || '&').trim() || '&';
  if (a && b) return `${a} ${j} ${b}`;
  return a || b;
}
