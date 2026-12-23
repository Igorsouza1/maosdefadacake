"use client"

import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { useProducts } from "@/context/products-context"
import type { Product, ProductOption } from "@/data/products"
import { ADDRESS, DELIVERY_FEE, SITE_URL, STORE_NAME } from "@/data/store"

const money = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`

const optionsOf = (product: Product | undefined, type: string): ProductOption[] =>
  product?.customizationOptions?.find((o) => o.type === type)?.options ?? []

// Linhas de preço do produto: por tamanho, quantidade ou tipo; sem isso, o preço único
function priceRows(product: Product) {
  const rows = ["cakeSize", "quantidade", "cakeType"].map((t) => optionsOf(product, t)).find((o) => o.length > 0)
  return rows ?? [{ id: product.id, name: product.quantityConfig ? "Unidade" : "Preço", price: product.price }]
}

function PriceTable({ caption, rows, prefix = "" }: { caption: string; rows: { name: string; price: number }[]; prefix?: string }) {
  return (
    <table className="mt-3 w-full text-left">
      <caption className="sr-only">{caption}</caption>
      <tbody className="divide-y divide-gray-100">
        {rows.map((row) => (
          <tr key={row.name}>
            <th scope="row" className="py-2 pr-4 font-normal text-gray-700">{row.name}</th>
            <td className="whitespace-nowrap py-2 text-right font-semibold text-rose-700">
              {row.price > 0 ? `${prefix}${money(row.price)}` : "Incluso"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// Todos os valores vêm de useProducts(), ou seja, da aba "Precos" da planilha
export function PriceList() {
  const products = useProducts()
  const round = products.find((p) => p.id === "1")
  const smallest = optionsOf(round, "cakeSize")[0]
  const simple = optionsOf(round, "simpleFilling").map((o) => o.name)
  const flavors = optionsOf(products.find((p) => p.id === "11"), "flavors")

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Preços da ${STORE_NAME}`,
    itemListElement: products.map((p, i) => {
      const prices = priceRows(p).map((r) => r.price)
      return {
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: p.name,
          description: p.description,
          image: `${SITE_URL}${p.imageUrl}`,
          url: `${SITE_URL}/product/${p.id}`,
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "BRL",
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
          },
        },
      }
    }),
  }

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl px-4 pt-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-rose-600 hover:underline">
          <ArrowLeft className="h-4 w-4" /> Voltar para a loja
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-rose-800 lg:text-3xl">Quanto custa um bolo em Corumbá?</h1>
        {smallest && (
          <p className="mt-3 max-w-3xl text-gray-700">
            Na {STORE_NAME}, em Corumbá - MS, o bolo redondo de {smallest.name} custa a partir de{" "}
            <strong>{money(smallest.price)}</strong>, já com massa e um recheio simples. Veja abaixo o preço de cada
            tamanho, dos docinhos e dos cupcakes.
          </p>
        )}

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {products.map((p) => (
            <section key={p.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-lg font-bold text-rose-900">{p.name}</h2>
              <p className="mt-1 text-sm text-gray-500">{p.description}</p>
              <PriceTable caption={`Preços: ${p.name}`} rows={priceRows(p)} />
              {p.quantityConfig && (
                <p className="mt-2 text-sm text-gray-500">Preço por unidade. Mínimo de {p.quantityConfig.minQuantity} unidades.</p>
              )}
              {p.id === "11" && flavors.length > 0 && (
                <p className="mt-2 text-sm text-gray-500">
                  Sabores: {flavors.map((f) => (f.price > 0 ? `${f.name} (+${money(f.price)})` : f.name)).join(", ")}.
                </p>
              )}
              <Link href={`/product/${p.id}`} className="mt-auto pt-4 font-semibold text-cherry-600 hover:underline">
                Montar {p.name}
              </Link>
            </section>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-bold text-rose-800">Recheios e adicionais dos bolos</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3 lg:gap-6">
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="font-bold text-rose-900">Recheios simples</h3>
            <p className="mt-2 text-gray-700">Inclusos no preço: {simple.join(", ")}.</p>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="font-bold text-rose-900">Recheios gourmet</h3>
            <PriceTable caption="Recheios gourmet" rows={optionsOf(round, "gourmetFilling")} prefix="+" />
            <p className="mt-2 text-sm text-gray-500">Valor para o menor tamanho. Nos maiores, aumenta conforme o bolo.</p>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="font-bold text-rose-900">Topper e decoração</h3>
            <PriceTable
              caption="Topper e decoração"
              rows={[...optionsOf(round, "topper").filter((o) => o.id !== "none"), ...optionsOf(round, "additional")]}
              prefix="+"
            />
          </section>
        </div>

        <h2 className="mt-10 text-xl font-bold text-rose-800">Como encomendar</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-gray-700">
          <li>Encomendas com pelo menos 1 dia de antecedência, feitas pelo site e confirmadas no WhatsApp.</li>
          <li>Entrega por {money(DELIVERY_FEE)}. Grátis para o Bolo Aquário e o Bolo de Andar de 3 andares.</li>
          <li>Retirada grátis: {ADDRESS}.</li>
        </ul>
      </div>
    </main>
  )
}
