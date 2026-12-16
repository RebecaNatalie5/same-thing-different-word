import { createFileRoute, Link } from "@tanstack/react-router";

import mascot from "@/assets/mascota.png.asset.json";
import { Wordmark } from "@/components/game/ui";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "¡Pero qué dices! · El juego de las palabras que cambian de país" },
      {
        name: "description",
        content:
          "Reúne a tu gente, mirad la misma foto y escribid cómo la llamáis. Palomitas, pipoca, pochoclo… luego votáis la más graciosa.",
      },
      { property: "og:title", content: "¡Pero qué dices!" },
      {
        property: "og:description",
        content:
          "Misma foto, distinto nombre. Un juego en grupo para España, Latinoamérica, Brasil y Portugal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const WORDS: { text: string; className: string }[] = [
  { text: "palomitas", className: "left-[4%] top-[6%] -rotate-6" },
  { text: "pipoca", className: "right-[30%] top-[2%] rotate-3" },
  { text: "pochoclo", className: "right-[4%] top-[52%] rotate-6" },
  { text: "cotufas", className: "left-[38%] bottom-[4%] -rotate-3" },
];

const STEPS = [
  {
    n: "01",
    title: "Crea la sala",
    text: "Pon tu nombre, comparte el enlace y mira cómo van llegando los cursores de tu gente.",
    surface: "bg-bone text-ink",
  },
  {
    n: "02",
    title: "10 fotos, 10 palabras",
    text: "Elegid categoría entre todos y escribid cómo llamáis a cada cosa. Nadie ve nada hasta el final.",
    surface: "bg-lilac text-bone",
  },
  {
    n: "03",
    title: "Votad y reíd",
    text: "Las respuestas salen una a una. Votad la mejor, o la más rara, y descubrid quién gana.",
    surface: "bg-pink text-ink",
  },
];

function Index() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <header className="flex justify-center px-4 py-[17px]">
        <Wordmark />
      </header>

      <main className="flex flex-1 flex-col">
        <section className="relative isolate flex flex-1 flex-col justify-center px-4 pt-6 pb-16 sm:px-10">
          <div
            className="pointer-events-none absolute inset-0 -z-10 hidden md:block"
            aria-hidden="true"
          >
            {WORDS.map((w) => (
              <span
                key={w.text}
                className={`mono-label absolute rounded-full border border-bone px-3 py-2 text-bone ${w.className}`}
              >
                {w.text}
              </span>
            ))}
          </div>

          <div className="relative mx-auto w-full max-w-[1500px]">
            <h1 className="display text-[clamp(64px,17.5vw,300px)]">
              <span className="block text-hi-vis">¡Pero</span>
              <span className="block text-butter">qué</span>
              <span className="block text-hi-vis">dices!</span>
            </h1>
            <img
              src={mascot.url}
              alt="Un bocadillo de cómic con cara de no entender nada"
              width={900}
              height={810}
              fetchPriority="high"
              className="animate-wobble absolute top-[30%] right-0 w-[46%] max-w-[620px] origin-bottom sm:top-[12%] sm:right-[2%] sm:w-[40%]"
            />
          </div>

          <div className="mx-auto mt-10 flex w-full max-w-[1500px] flex-col items-start gap-5">
            <p className="max-w-xl text-[20px] leading-snug text-bone sm:text-[24px]">
              Misma foto, distinto nombre. Juega con tu gente y descubre cómo se dice en España,
              Latinoamérica, Brasil y Portugal.
            </p>
            <Link to="/nueva" className="btn-outline">
              Empezar a jugar
            </Link>
            <p className="mono-label text-bone">
              ¿Te han pasado un enlace? Ábrelo y entras directo a la sala.
            </p>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-10" aria-labelledby="como-se-juega">
          <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-10">
            <h2 id="como-se-juega" className="display text-[clamp(32px,6vw,100px)] text-butter">
              Cómo se juega
            </h2>
            <ol className="grid gap-10 md:grid-cols-3">
              {STEPS.map((s) => (
                <li key={s.n} className={`flex flex-col gap-4 rounded-md p-[17px] ${s.surface}`}>
                  <span className="mono-label">{s.n}</span>
                  <span className="display text-[26px] leading-[0.95]">{s.title}</span>
                  <span className="text-[17px] leading-snug">{s.text}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="bg-forest px-4 py-6 sm:px-10">
        <p className="mono-label text-bone">De 2 a 8 jugadores · 10 turnos · sin registro</p>
      </footer>
    </div>
  );
}
