import type { CipherMethod } from '../../src/shared/types.js';

export function encodeCaesar(plaintext: string, shift: number): string {
  const normalizedShift = ((shift % 26) + 26) % 26;
  return plaintext
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 + normalizedShift) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

export function encodeAtbash(plaintext: string): string {
  return plaintext
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(90 - (code - 65));
      }
      return ch;
    })
    .join('');
}

export function encodeBinary(plaintext: string): string {
  return plaintext
    .toUpperCase()
    .split('')
    .map((ch) => ch.charCodeAt(0).toString(2).padStart(8, '0'))
    .join(' ');
}

const MORSE_TABLE: Record<string, string> = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
  '0': '-----',
  '1': '.----',
  '2': '..---',
  '3': '...--',
  '4': '....-',
  '5': '.....',
  '6': '-....',
  '7': '--...',
  '8': '---..',
  '9': '----.',
};

export function encodeMorse(plaintext: string): string {
  return plaintext
    .toUpperCase()
    .trim()
    .split(/\s+/)
    .map((word) =>
      word
        .split('')
        .map((ch) => MORSE_TABLE[ch] ?? '')
        .filter(Boolean)
        .join(' ')
    )
    .join(' / ');
}

export function buildKeyedAlphabet(keyword: string): string {
  const seen = new Set<string>();
  const cleanKey = keyword
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .split('')
    .filter((ch) => {
      if (seen.has(ch)) return false;
      seen.add(ch);
      return true;
    });

  const remainder: string[] = [];
  for (let i = 65; i <= 90; i++) {
    const ch = String.fromCharCode(i);
    if (!seen.has(ch)) {
      remainder.push(ch);
    }
  }
  return [...cleanKey, ...remainder].join('');
}

export function encodeSubstitution(plaintext: string, keyword: string): string {
  const cipherAlphabet = buildKeyedAlphabet(keyword);
  return plaintext
    .toUpperCase()
    .split('')
    .map((ch) => {
      const idx = ch.charCodeAt(0) - 65;
      if (idx >= 0 && idx < 26) {
        return cipherAlphabet[idx];
      }
      return ch;
    })
    .join('');
}

export function normalizeAnswer(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateCiphertext(
  method: CipherMethod,
  plaintext: string,
  param?: number | string
): string {
  switch (method) {
    case 'Caesar':
      return encodeCaesar(plaintext, typeof param === 'number' ? param : 3);
    case 'Atbash':
      return encodeAtbash(plaintext);
    case 'Binary':
      return encodeBinary(plaintext);
    case 'Morse':
      return encodeMorse(plaintext);
    case 'Substitution':
      return encodeSubstitution(
        plaintext,
        typeof param === 'string' ? param : 'CIPHER'
      );
  }
}
