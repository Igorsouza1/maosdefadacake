import type React from "react"
import { SonnerProvider } from "@/components/sonner-provider"
import { CartProvider } from "@/context/cart-context"
import { ProductsProvider } from "@/context/products-context"
import type { Metadata } from "next"
import { Inter } from 'next/font/google'
import "./globals.css"
import { SITE_URL, STORE_NAME } from "@/data/store"
import { Analytics } from "@vercel/analytics/next"
import { google } from "googleapis"
import { unstable_cache } from "next/cache"

const inter = Inter({ subsets: ["latin"] })

const title = `Bolos personalizados em Corumbá - MS | ${STORE_NAME}`
const description =
  "Bolos de aniversário e casamento, docinhos e cupcakes por encomenda em Corumbá - MS. Monte o seu bolo, veja o preço na hora e peça pelo WhatsApp, com entrega ou retirada."

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${STORE_NAME}` },
  description,
  alternates: { canonical: "/" },
  // Prévia ao compartilhar o link no WhatsApp, Instagram etc.
  openGraph: { title, description, url: "/", siteName: STORE_NAME, locale: "pt_BR", type: "website", images: ["/bolo-andar-1.jpeg"] },
}

// Páginas estáticas são regeradas a cada 5 min pra pegar preço novo
export const revalidate = 300

// Leitura da planilha (somente leitura), usada para preços e histórico
function readSheet(params: { range: string; valueRenderOption?: string }) {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  })
  return google.sheets({ version: "v4", auth }).spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
    ...params,
  })
}

// Erro dentro do unstable_cache NÃO é guardado; por isso o catch fica fora: falha cai no fallback e tenta de novo na próxima visita
function orEmpty(load: () => Promise<Record<string, number>>, what: string) {
  return () =>
    load().catch((error) => {
      console.error(`Erro ao ler ${what} da planilha:`, error)
      return {} as Record<string, number>
    })
}

// Aba "Precos" (colunas: grupo | item | preço | chave oculta). Linha ausente ou inválida = preço do código.
// Cache de 5 min: a planilha é lida no máximo uma vez a cada 5 min, em qualquer rota.
const fetchPrices = orEmpty(
  unstable_cache(
    async () => {
      const res = await readSheet({ range: "Precos!A2:D", valueRenderOption: "UNFORMATTED_VALUE" })
      const prices: Record<string, number> = {}
      for (const [, , value, key] of res.data.values ?? []) {
        const n = typeof value === "number" ? value : Number(String(value).replace(",", "."))
        if (key && Number.isFinite(n) && n >= 0) prices[String(key).trim()] = n
      }
      return prices
    },
    ["precos"],
    { revalidate: 300 },
  ),
  "preços",
)

// Quantas vezes cada produto aparece na aba de pedidos (1ª aba, coluna G = nome do produto).
// Só as contagens chegam ao navegador; nada de cliente sai do servidor. Atualiza 1x por mês.
const fetchPopularity = orEmpty(
  unstable_cache(
    async () => {
      const res = await readSheet({ range: "G2:G" }) // sem nome de aba = primeira aba (onde o pedido é gravado)
      const counts: Record<string, number> = {}
      for (const [name] of res.data.values ?? []) {
        if (name) counts[String(name).trim()] = (counts[String(name).trim()] ?? 0) + 1
      }
      return counts
    },
    ["popularidade-v2"],
    { revalidate: 60 * 60 * 24 * 30 },
  ),
  "histórico de pedidos",
)

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [prices, popularity] = await Promise.all([fetchPrices(), fetchPopularity()])
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <ProductsProvider prices={prices} popularity={popularity}>
          <CartProvider>
            {children}
            <SonnerProvider />
            <Analytics />
          </CartProvider>
        </ProductsProvider>
      </body>
    </html>
  )
}
