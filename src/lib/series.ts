// Kamper over flere leg. Hvert leg er en egen kamp, og legene henger sammen i en serie. Ren logikk, delt av klient og server.

/** Hvor mange leg et lag må vinne: 1 er en enkeltkamp, 2 er best av 3 og 3 er best av 5. */
export const LEGS_TO_WIN = [1, 2, 3] as const;

export interface Series {
  legsToWin: number;
  /** Hvilket leg dette er (1, 2, 3 ...) */
  leg: number;
  /** Vunne leg per lag, i lagrekkefølge. Et ferdig leg er regnet med. */
  wins: number[];
}

/** «Best av 3» gir bare mening med to lag. Med flere kan det trengs flere leg før noen har vunnet nok. */
export function formatName(legsToWin: number, teams: number): string {
  if (legsToWin <= 1) return "Enkeltkamp";
  return teams === 2 ? `Best av ${legsToWin * 2 - 1}` : `Først til ${legsToWin}`;
}

/** Laget som har vunnet serien, eller null når den ikke er avgjort. */
export function seriesWinner(series: Series): number | null {
  const i = series.wins.findIndex((w) => w >= series.legsToWin);
  return i < 0 ? null : i;
}

/** Neste leg og omkamp: laget etter det som startet sist, begynner. */
export function nextStarter(startTeam: number, teams: number): number {
  return (startTeam + 1) % teams;
}
