import type { Metadata } from "next"
import { PriceList } from "@/components/price-list"
import { STORE_NAME } from "@/data/store"

const title = "Preços de bolos e docinhos em Corumbá - MS"
const description =
  "Tabela de preços de bolos de aniversário, bolos de andar, docinhos e cupcakes em Corumbá - MS, com tamanho e número de fatias. Encomende pelo WhatsApp."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/precos" },
  openGraph: { title, description, url: "/precos", siteName: STORE_NAME, locale: "pt_BR", type: "website", images: ["/bolo-andar-1.jpeg"] },
}

export default function PricesPage() {
  return <PriceList />
}
