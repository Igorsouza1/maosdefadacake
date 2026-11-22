import Image from "next/image"
import { CalendarClock, MapPin, Paintbrush, Truck } from "lucide-react"

const ADDRESS = "R. Barão de Melgaço, 773 - Universitário, Corumbá - MS"

// Borda "escorrendo" (cobertura pingando). viewBox 400x40: [centro x, comprimento da gota]
const DRIPS = [
  [28, 18],
  [78, 32],
  [140, 20],
  [200, 36],
  [262, 22],
  [322, 30],
  [376, 16],
]
const R = 7 // raio da ponta da gota
const BASE = 10 // altura da faixa contínua antes das gotas

const dripPath =
  "M0,0 H400 V" +
  BASE +
  DRIPS.slice()
    .reverse()
    .map(
      ([cx, len]) =>
        ` L${cx + R + 8},${BASE} Q${cx + R},${BASE} ${cx + R},${BASE + 6} V${len - R}` +
        ` A${R},${R} 0 0 1 ${cx - R},${len - R} V${BASE + 6} Q${cx - R},${BASE} ${cx - R - 8},${BASE}`,
    )
    .join("") +
  ` L0,${BASE} Z`

// Fundo = cor do fundo do logo (#FAEEE4), assim o logo "some" no header; marrom = cor do letreiro
export function ShopHeader() {
  return (
    <header className="text-[#682310]">
      <div className="bg-[#FAEEE4]">
        <div className="mx-auto max-w-lg px-4 pb-4 pt-4 text-center">
          <h1 className="sr-only">Mãos de Fada Cake</h1>
          <Image
            src="/logo-retro.png"
            alt="Mãos de Fada Cake"
            width={378}
            height={327}
            priority
            className="mx-auto mb-4 mt-2 h-auto w-52"
          />

          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(ADDRESS)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline"
          >
            <MapPin className="h-4 w-4 shrink-0" />
            {ADDRESS}
          </a>

          <ul className="mt-4 flex flex-wrap justify-center gap-2 text-xs font-medium">
            {[
              { icon: Truck, text: "Entrega ou retirada" },
              { icon: Paintbrush, text: "Bolos personalizados" },
              { icon: CalendarClock, text: "Encomende com 1 dia de antecedência" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5">
                <Icon className="h-3.5 w-3.5" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <svg
        aria-hidden
        viewBox="0 0 400 40"
        preserveAspectRatio="none"
        className="-mt-px block h-9 w-full drop-shadow-[0_2px_1.5px_rgb(107_42_15/0.15)]"
      >
        <path d={dripPath} fill="#FAEEE4" />
      </svg>
    </header>
  )
}
