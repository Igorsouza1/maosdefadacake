import type { Metadata } from "next"
import { products } from "@/data/products"
import { STORE_NAME } from "@/data/store"

// A página é "use client" e não pode exportar metadata; por isso fica neste layout
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const product = products.find((p) => p.id === id)
  if (!product) return { title: "Produto não encontrado", robots: { index: false } }

  const title = `${product.name} em Corumbá - MS`
  const description = `${product.description} Monte o seu e encomende pelo WhatsApp, com entrega ou retirada em Corumbá.`
  const url = `/product/${id}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: STORE_NAME, locale: "pt_BR", type: "website", images: [product.imageUrl] },
  }
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children
}
