import { randomBytes, randomInt } from "node:crypto";
import { GROUP_CODE_LENGTH, MATCH_CODE_ALPHABET, MATCH_CODE_LENGTH } from "./codes-shared";

export { GROUP_CODE_LENGTH, MATCH_CODE_ALPHABET, MATCH_CODE_LENGTH, normalizeGroupCode, normalizeMatchCode } from "./codes-shared";

function randomCode(length: number): string {
  let code = "";
  for (let i = 0; i < length; i++) code += MATCH_CODE_ALPHABET[randomInt(MATCH_CODE_ALPHABET.length)];
  return code;
}

export const newMatchCode = () => randomCode(MATCH_CODE_LENGTH);
export const newGroupCode = () => randomCode(GROUP_CODE_LENGTH);

/** Invitasjonskode for en gruppe: lang nok til at den ikke kan gjettes. */
export function newInviteCode(): string {
  return randomBytes(12).toString("base64url");
}

/** Godtar både koder fra appen og fra migrasjonen (hex). */
export function isInviteCodeShape(code: string): boolean {
  return /^[A-Za-z0-9_-]{8,40}$/.test(code);
}
