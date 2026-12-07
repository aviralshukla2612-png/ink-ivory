export declare const BUILTIN_JOINER_SPLIT_REGEX: RegExp;
export declare const BUILTIN_JOINER_CAPTURE_REGEX: RegExp;

export interface ParseCoupleNamesOptions {
  firstName?: string | null;
  secondName?: string | null;
  nameJoiner?: string | null;
  fallbackFirst?: string;
  fallbackSecond?: string;
  defaultJoiner?: string;
}

export interface ParsedCoupleNames {
  first: string;
  second: string;
  joiner: string;
}

export declare function parseCoupleNames(
  rawNames?: string | null,
  options?: ParseCoupleNamesOptions
): ParsedCoupleNames;

export declare function splitNamesPair(
  rawNames?: string | null,
  fallbackFirst?: string,
  fallbackSecond?: string,
  explicitJoiner?: string
): [string, string];

export declare function formatCoupleDisplay(
  first?: string | null,
  second?: string | null,
  joiner?: string | null
): string;
