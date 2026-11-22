"use client"

import { createContext, useContext, useMemo, type ReactNode } from "react"
import { products, withPrices, type Product } from "@/data/products"

const ProductsContext = createContext<Product[]>(products)

export function ProductsProvider({
  prices,
  popularity,
  children,
}: {
  prices: Record<string, number>
  // nome do produto -> nº de vezes pedido (histórico da planilha)
  popularity: Record<string, number>
  children: ReactNode
}) {
  const value = useMemo(
    () => withPrices(prices).map((p) => ({ ...p, orderCount: popularity[p.name] ?? 0 })),
    [prices, popularity],
  )
  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

export const useProducts = () => useContext(ProductsContext)
