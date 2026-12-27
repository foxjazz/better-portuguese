export const DEFAULT_MAX_INPUT_LENGTH = 80;

// Allow Unicode letters (including accented Portuguese characters),
// combining diacritical marks (for dead-key/IME composition), spaces, and hyphens.
// Blocks slashes (/, \), quotes, angle brackets, braces, backticks, semicolons,
// dollar signs, digits, punctuation, and control characters.
const ALLOWED_INPUT_CHAR_REGEX = /^[\p{L}\p{M} -]+$/u;
const DISALLOWED_INPUT_CHARS_REGEX = /[^\p{L}\p{M} -]+/gu;
const SAFE_ASSET_FILENAME_REGEX = /^[A-Za-z0-9._-]+$/;

/**
 * Strips all characters outside the safe Portuguese text allowlist
 * (letters, combining marks, spaces, and hyphens) and enforces a max length.
 */
export function scrubUserInput(
  value: unknown,
  maxLength: number = DEFAULT_MAX_INPUT_LENGTH
): string {
  if (typeof value !== 'string') {
    return '';
  }
  const normalized = value.normalize('NFC');
  const cleaned = normalized.replace(DISALLOWED_INPUT_CHARS_REGEX, '');
  const limit = maxLength > 0 ? maxLength : DEFAULT_MAX_INPUT_LENGTH;
  return cleaned.length > limit ? cleaned.slice(0, limit) : cleaned;
}

/**
 * Returns true if every character in the string is allowed in text practice inputs.
 */
export function isAllowedInputText(text: string): boolean {
  if (!text) {
    return true;
  }
  return ALLOWED_INPUT_CHAR_REGEX.test(text);
}

/**
 * Validates that a route/query filename refers to a single local asset file
 * without path separators (/, \), parent traversal (..), or encoded tricks.
 */
export function isSafeAssetFilename(
  filename: string | null | undefined,
  allowedExtensions: readonly string[]
): boolean {
  if (typeof filename !== 'string' || !filename) {
    return false;
  }
  if (filename.includes('..') || !SAFE_ASSET_FILENAME_REGEX.test(filename)) {
    return false;
  }
  const lower = filename.toLowerCase();
  return allowedExtensions.some((ext) => lower.endsWith(ext.toLowerCase()));
}
