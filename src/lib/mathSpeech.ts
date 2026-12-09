// Rewrites math notation into natural spoken English before it's handed to
// any TTS engine — browser SpeechSynthesis reads symbols like "×", "÷", "/",
// "^" either silently, literally ("three slash four"), or not at all.

const DENOMINATOR_WORDS: Record<number, [string, string]> = {
  // denominator -> [singular, plural], e.g. "one half" / "two halves"
  2: ["half", "halves"],
  3: ["third", "thirds"],
  4: ["quarter", "quarters"],
  5: ["fifth", "fifths"],
  6: ["sixth", "sixths"],
  7: ["seventh", "sevenths"],
  8: ["eighth", "eighths"],
  9: ["ninth", "ninths"],
  10: ["tenth", "tenths"],
  100: ["hundredth", "hundredths"],
};

function spokenFraction(numerator: string, denominator: string): string {
  const num = parseInt(numerator, 10);
  const den = parseInt(denominator, 10);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return `${numerator} over ${denominator}`;
  const words = DENOMINATOR_WORDS[den];
  if (!words) return `${num} over ${den}`;
  const [singular, plural] = words;
  return `${num} ${num === 1 ? singular : plural}`;
}

export function toSpokenMath(text: string): string {
  let out = text;

  // Fractions like "3/4" or "-1/2" — must run before the generic "/" and "-"
  // handling below, or they'd get mangled first.
  out = out.replace(/(-?\d+)\/(\d+)(?!\d)/g, (_match, n: string, d: string) => {
    const negative = n.startsWith("-");
    const spoken = spokenFraction(negative ? n.slice(1) : n, d);
    return negative ? `minus ${spoken}` : spoken;
  });

  // Square roots: √16 or sqrt(16) -> "the square root of 16"
  out = out.replace(/√\s*\(?(\d+(\.\d+)?)\)?/g, "the square root of $1");
  out = out.replace(/sqrt\s*\(\s*([^)]+)\)/gi, "the square root of $1");

  // Exponents: x^2 -> "x squared", x^3 -> "x cubed", x^4 -> "x to the power of 4"
  out = out.replace(/([a-zA-Z0-9])\s*\^\s*2\b/g, "$1 squared");
  out = out.replace(/([a-zA-Z0-9])\s*\^\s*3\b/g, "$1 cubed");
  out = out.replace(/([a-zA-Z0-9])\s*\^\s*(\d+)/g, "$1 to the power of $2");

  // Unary minus directly on a number (the sign), vs. later binary minus.
  // Spoken as "minus five", not "negative five" — that's the convention Indian
  // classrooms use, and it matches how the authored narration reads it aloud.
  // Must stay byte-identical to backend/app/services/math_speech.py: the TTS
  // cache is keyed on the converted text, so any divergence silently splits
  // the cache and re-synthesizes every line.
  out = out.replace(/(^|[\s(])-(\d)/g, "$1minus $2");

  // Comparison / equality operators (order matters: check 2-char ones first).
  out = out.replace(/<=|≤/g, " is less than or equal to ");
  out = out.replace(/>=|≥/g, " is greater than or equal to ");
  out = out.replace(/</g, " is less than ");
  out = out.replace(/>/g, " is greater than ");
  out = out.replace(/=/g, " equals ");

  // Arithmetic operators and percent.
  out = out.replace(/×|\*/g, " times ");
  out = out.replace(/÷/g, " divided by ");
  out = out.replace(/\//g, " divided by ");
  out = out.replace(/%/g, " percent");
  out = out.replace(/\s-\s/g, " minus ");
  out = out.replace(/\+/g, " plus ");

  // Parentheses add no verbal value and can cause an awkward pause — drop them.
  out = out.replace(/[()]/g, "");

  return out.replace(/\s+/g, " ").trim();
}
