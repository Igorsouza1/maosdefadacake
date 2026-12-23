import type { Metadata } from "next"

// Tela de finalizar pedido não deve aparecer na busca
export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false } }

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children
}
