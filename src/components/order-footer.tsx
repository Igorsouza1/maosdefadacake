"use client"

import { ShoppingBag } from "lucide-react"
import { Button } from "@/components/ui/button"

interface OrderFooterProps {
  totalPrice: number
  onAddToCart: () => void
  // O que ainda falta escolher; null = pronto para adicionar
  missingStep?: string | null
}

export function OrderFooter({ totalPrice, onAddToCart, missingStep = null }: OrderFooterProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-10 lg:sticky border-t bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      <div className="mx-auto max-w-lg space-y-3 lg:max-w-none p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm text-gray-500">Total</span>
          <span className="text-xl font-bold text-rose-700">R$ {totalPrice.toFixed(2).replace(".", ",")}</span>
        </div>
        <Button
          onClick={onAddToCart}
          disabled={!!missingStep}
          className="h-12 w-full rounded-xl bg-cherry-600 text-base hover:bg-cherry-700 disabled:bg-rose-100 disabled:text-rose-800 disabled:opacity-100"
        >
          {missingStep ?? (
            <>
              <ShoppingBag className="mr-2 h-5 w-5" />
              Adicionar à sacola
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
