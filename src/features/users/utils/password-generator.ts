const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghijkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#$!&*";
const ALL_CHARS = `${UPPER}${LOWER}${DIGITS}${SYMBOLS}`;

function randomChar(charset: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return charset[buf[0] % charset.length];
  }
  return charset[Math.floor(Math.random() * charset.length)];
}

/**
 * Generates a randomized password containing uppercase, lowercase, numeric,
 * and symbol characters for initial user registration and password resets.
 */
export function generateStrongPassword(length = 12): string {
  const safeLength = Math.max(8, length);
  const chars = [
    randomChar(UPPER),
    randomChar(LOWER),
    randomChar(DIGITS),
    randomChar(SYMBOLS),
  ];

  while (chars.length < safeLength) {
    chars.push(randomChar(ALL_CHARS));
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j =
      typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function"
        ? crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
        : Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}
