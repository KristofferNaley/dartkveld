/** Kampkode: 5 tegn uten tegn som kan forveksles (ingen 0/O, 1/I). Ren logikk som også brukes i nettleseren. */
export const MATCH_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const MATCH_CODE_LENGTH = 5;

/** Gruppas faste TV-kode har ett tegn mer enn kampkoden, så lengden skiller dem. */
export const GROUP_CODE_LENGTH = 6;

function normalize(input: string, length: number): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== length) return null;
  for (const ch of code) if (!MATCH_CODE_ALPHABET.includes(ch)) return null;
  return code;
}

/**
 * Gjør det brukeren skrev om til en kampkode: store bokstaver, uten mellomrom og bindestrek.
 * Returnerer null hvis resultatet ikke kan være en kode.
 */
export const normalizeMatchCode = (input: string) => normalize(input, MATCH_CODE_LENGTH);

/** Samme for gruppas TV-kode. */
export const normalizeGroupCode = (input: string) => normalize(input, GROUP_CODE_LENGTH);
