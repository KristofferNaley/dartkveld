import type { ReactNode } from "react";
import { Card, PageTitle } from "@/components/ui";

export const metadata = { title: "Hjelp" };

function Q({ q, children }: { q: string; children: ReactNode }) {
  return (
    <details className="group border-b border-line last:border-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 font-medium">
        {q}
        <span className="text-muted transition group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <div className="space-y-2 pb-4 text-muted [&_strong]:text-white">{children}</div>
    </details>
  );
}

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <PageTitle sub="Spørsmål og svar om Dartkveld">Hjelp</PageTitle>

      <Card className="py-1 sm:py-1">
        <Q q="Hvordan spilles Mickey Mouse?">
          <p>
            Feltene er <strong>20, 19, 18, 17, 16, 15, Dobbel, Trippel og Bull</strong>, og de kan lukkes i valgfri rekkefølge.
            <strong> Tre treff lukker et felt.</strong>
          </p>
          <p>
            Treff på et felt som laget ditt allerede har lukket, teller ikke. Et felt er stengt for alle når alle lagene har
            lukket det. Det er ingen poeng: <strong>laget som først lukker alle feltene, vinner</strong>.
          </p>
          <p>Hver spiller kaster tre piler per runde, og rekkefølgen innen laget roterer automatisk.</p>
        </Q>
        <Q q="Hva teller dobbel, trippel og Bull?">
          <p>
            Du fører pila slik den landet: velg <strong>Single</strong>, <strong>Dobbel</strong> eller <strong>Trippel</strong>, og trykk så tallet.
            Valget går tilbake til Single etter hvert kast.
          </p>
          <p>
            Etter en dobbel eller trippel på 15–20 velger du hva pila gir. <strong>Trippel 19</strong> kan være <strong>3 treff på 19</strong>,
            <strong> 2 treff på 19 og 1 på Trippel</strong> (når du bare trenger to på 19), eller <strong>bare 1 på Trippel</strong>. En
            <strong> dobbel 19</strong> kan være 2 på 19, 1 på 19 og 1 på Dobbel, eller bare 1 på Dobbel. Treff utover tre på et felt forsvinner.
          </p>
          <p>
            Dobbel og trippel på tallene 1–14 teller bare på Dobbel/Trippel. Trykk <strong>Annet tall</strong> etter at du har valgt
            Dobbel eller Trippel. En vanlig single på 1–14 er bom.
          </p>
          <p>
            <strong>Bull</strong> (grønn, ytre ring) gir 1 treff, og <strong>Bullseye</strong> (rød, midten) gir 2 treff på Bull.
            Bullseye teller ikke som Dobbel.
          </p>
        </Q>
        <Q q="Hvordan spilles 501 og 301?">
          <p>
            Hvert lag starter på <strong>501</strong> eller <strong>301</strong> og teller ned til 0. Alle treff teller fra første pil. På et
            lag bytter spillerne på, runde for runde.
          </p>
          <p>
            Under <strong>Ny kamp</strong> velger dere utsjekk. Med <strong>Dobbel ut</strong> (offisiell regel) må siste pil være en dobbel
            som gir nøyaktig 0. Bullseye (50) teller som dobbel 25, grønn Bull gjør ikke det.
          </p>
          <p>
            <strong>Bust:</strong> får du mer poeng enn du har igjen, strykes hele runden. Du går tilbake til det du hadde før runden, og turen
            går videre med en gang. Med dobbel ut er det også bust hvis du står igjen med 1, eller kommer til 0 uten dobbel.
          </p>
          <p>
            Med <strong>Rett ut</strong> kan hvilken som helst pil ta deg til 0, og det er lov å stå igjen med 1.
          </p>
          <p>
            Pil som spretter ut eller faller ned før den er hentet, teller ikke og kastes ikke på nytt. Før den som <strong>Bom</strong>.
          </p>
          <p>
            Kast om bull hvem som starter, og sett vinneren på <strong>Lag 1</strong>. Under Ny kamp flytter du et lag med <strong>Flytt opp</strong>.
          </p>
          <p>
            Kan runden avslutte kampen, foreslår appen en <strong>utsjekk</strong> ved siden av navnet på den som kaster. Forslaget oppdateres etter hver pil.
          </p>
          <p>
            Dobbel ut følger regelverkene til DRA (2026) og World Darts Federation. På tastaturet velger du <strong>Single</strong>,{" "}
            <strong>Dobbel</strong> eller <strong>Trippel</strong> og så tallet, på samme måte som i Mickey Mouse.
          </p>
        </Q>
        <Q q="Hvordan spiller vi omkamp eller best av 3?">
          <p>
            Når en kamp er ferdig, starter <strong>Omkamp</strong> en ny med de samme lagene, og neste lag begynner. En TV som viser kampen, følger med
            over til den nye.
          </p>
          <p>
            Under <strong>Ny kamp</strong> kan dere velge <strong>Best av 3</strong> eller <strong>Best av 5</strong>. Med tre lag eller flere heter det
            «Først til 2» og «Først til 3». Hvert leg er en egen kamp i historikken og statistikken, og stillingen i leg vises på mobilen og TV-en.
          </p>
          <p>Når neste kamp er startet, kan den forrige ikke angres. Slett den nye først hvis dere må rette noe.</p>
        </Q>
        <Q q="Hva gjør vi med en kamp vi ikke blir ferdige med?">
          <p>
            Trykk <strong>Avslutt uten vinner</strong> nederst på kampsiden. Kampen teller ikke som spilt, men kastene er med i statistikken. Du kan åpne
            den igjen senere.
          </p>
        </Q>
        <Q q="Hvordan fører jeg poeng?">
          <p>
            Trykk på tallet pila traff. Bom registrerer du med <strong>Bom</strong>, og <strong>Bom resten</strong> avslutter
            runden når resten av pilene bommet.
          </p>
          <p>
            Tok du feil? <strong>Angre</strong> tar bort siste kast, så mange ganger du vil. Hele kampen lagres kast for kast,
            så du kan lukke appen og fortsette senere.
          </p>
          <p>Bare deltakerne og den som opprettet kampen kan føre poeng. Alle andre kan se på.</p>
        </Q>
        <Q q="Hvordan fungerer grupper og invitasjoner?">
          <p>
            Kamper, spillere og statistikk hører til en <strong>gruppe</strong>, for eksempel vennegjengen eller jobben. Du kan være med i flere grupper og
            bytter mellom dem øverst i menyen (trykk ☰ på iPad og mobil). Historikk, ny kamp og Gjengen gjelder alltid den aktive gruppa.
          </p>
          <p>
            Alle kan lage en gruppe og blir admin i den. Under <strong>Grupper</strong> finner du en <strong>invitasjonslenke</strong> du kan sende
            til vennene dine. Man kan bare lage konto med en invitasjonslenke. Admin kan lage ny lenke (den gamle slutter å virke), fjerne medlemmer
            og gjøre andre til admin.
          </p>
          <p>Egen statistikk kan vises for den aktive gruppa eller for alle gruppene dine.</p>
        </Q>
        <Q q="Hva betyr kampnummeret?">
          <p>
            Hver kamp har et nummer, for eksempel <strong>#42</strong>. Du ser det i historikken, på kampsiden, i
            visningsmodus og på delingssiden, sammen med hvem som opprettet kampen.
          </p>
        </Q>
        <Q q="Hvordan viser jeg kampen på TV?">
          <p>
            Åpne kampen og trykk <strong>Visningsmodus</strong>. Der er tavla stor og lett å lese på avstand, den viser hvem
            som kaster nå, og skjermen holdes våken. Den oppdateres hvert andre sekund.
          </p>
          <p>
            TV-en trenger ikke konto. Åpne <strong>/tv</strong> i nettleseren på TV-en (eller på en PC koblet til TV-en) og skriv inn
            <strong> TV-koden</strong> på seks tegn, som står øverst på kampsiden og under <strong>Grupper</strong>. Den er fast for gruppa, og TV-en bytter
            selv til den nyeste kampen. Koden gir bare visning: du kan ikke føre poeng med den.
          </p>
          <p>
            På iPhone kan du speile skjermen til en Apple TV med <strong>AirPlay</strong>, eller koble telefonen til TV-en med
            HDMI-adapter. På Android bruker du «Cast» eller en USB-C-til-HDMI-kabel.
          </p>
        </Q>
        <Q q="Hvordan deler jeg et resultat?">
          <p>
            Når en kamp er ferdig, dukker det opp en delingsboks på kampsiden. Lenken åpner en side med resultatet og runde-for-runde-oversikt som
            hvem som helst kan se, uten å logge inn. Lenken gir også et fint forhåndsbilde i Messenger og iMessage.
          </p>
          <p>Den som opprettet kampen kan når som helst trekke tilbake delingen.</p>
        </Q>
        <Q q="Hvordan legger jeg appen på hjemskjermen?">
          <p>
            <strong>iPhone (Safari):</strong> trykk på Del-ikonet (firkant med pil opp), velg «Legg til på Hjem-skjerm» og
            trykk «Legg til».
          </p>
          <p>
            <strong>Android (Chrome):</strong> trykk på menyen med de tre prikkene og velg «Installer app» eller «Legg til på
            startskjermen».
          </p>
          <p>Appen åpnes da i fullskjerm, uten adresselinje. Mister du nettet midt i en kamp, kan du føre videre. Kastene sendes når nettet er tilbake.</p>
        </Q>
        <Q q="Hva betyr tallene i statistikken?">
          <p>Velg Mickey Mouse, 501 eller 301 øverst på statistikksiden. Kamper og seire på forsiden teller alle spill.</p>
          <p>
            <strong>Merker per runde</strong> er snittet av treff per tre piler, der en dobbel gir 2, en trippel 3 og Bullseye 2, også når pila telte på
            Dobbel eller Trippel.
            <strong> Treffprosent</strong> er andelen piler som ga minst ett treff. <strong>Seiersandel</strong> er andelen
            ferdige kamper laget ditt har vunnet.
          </p>
          <p>
            <strong>Favorittfelt</strong> er feltet du treffer oftest, regnet på tallet pila faktisk traff. <strong>Gjengen</strong> viser tabell, innbyrdes
            oppgjør, «Kveldens beste» og titler for alle som har spilt. De fleste titlene regnes i andel og krever minst 10 runder.
          </p>
          <p>
            I <strong>501 og 301</strong> er <strong>snittet</strong> poeng per tre piler, og en bust teller som tre piler uten poeng.{" "}
            <strong>Første 9 piler</strong> er snittet i de tre første rundene. <strong>Høyeste utsjekk</strong> er den beste runden som vant en kamp.
          </p>
        </Q>
        <Q q="Jeg har glemt passordet">
          <p>
            Be en venn med administrator-tilgang om å sette et midlertidig passord til deg. Du kan bytte til et eget
            passord under <strong>Profil</strong> etterpå.
          </p>
        </Q>
      </Card>
    </div>
  );
}
