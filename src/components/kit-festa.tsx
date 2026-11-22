"use client"

import Image from "next/image"
import Link from "next/link"
import { ChevronRight, PartyPopper } from "lucide-react"
import type { Product } from "@/data/products"
import { cn } from "@/lib/utils"

// Kit Festa = passo a passo pelas páginas normais, com os preços normais do sistema
export const KIT_FESTA_STEPS = [
  { productId: "1", label: "Bolo" },
  { productId: "11", label: "Docinhos" },
  { productId: "8", label: "Cupcakes" },
]

export const kitStepUrl = (index: number) => `/product/${KIT_FESTA_STEPS[index].productId}?kit=1`

// Menor preço possível do produto, para o "a partir de"
function startingPrice(p: Product) {
  const min = (type: string) => {
    const prices = p.customizationOptions?.find((o) => o.type === type)?.options.map((o) => o.price)
    return prices?.length ? Math.min(...prices) : undefined
  }
  const unit = min("cakeSize") ?? min("quantidade") ?? min("cakeType") ?? p.price
  return unit * (p.quantityConfig?.minQuantity ?? 1)
}

// Cartão de destaque na página inicial
export function KitFestaCard({ products }: { products: Product[] }) {
  const kit = KIT_FESTA_STEPS.map((s) => products.find((p) => p.id === s.productId)).filter(
    (p): p is Product => !!p,
  )
  if (kit.length !== KIT_FESTA_STEPS.length) return null
  const from = kit.reduce((sum, p) => sum + startingPrice(p), 0)

  return (
    <Link
      href={kitStepUrl(0)}
      className="mx-4 mt-2 block rounded-2xl bg-gradient-to-br from-rose-800 to-rose-950 p-4 text-white shadow-lg ring-1 ring-white/10 transition-transform active:scale-[0.98]"
    >
      <div className="flex items-center gap-4">
        <div className="flex -space-x-4">
          {kit.map((p) => (
            <div key={p.id} className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-rose-200 bg-rose-100">
              <Image src={p.imageUrl} alt={p.name} fill sizes="56px" className="object-cover" />
            </div>
          ))}
        </div>
        <div className="flex-1">
          <p className="flex items-center gap-1.5 text-lg font-bold">
            <PartyPopper className="h-5 w-5 text-rose-300" /> Kit Festa
          </p>
          <p className="text-sm text-rose-100/90">Bolo + docinhos + cupcakes, tudo de uma vez</p>
        </div>
      </div>

      {/* Botão de verdade: deixa claro que o cartão é clicável */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-rose-100/90">
          a partir de <span className="text-base font-bold text-white">R$ {from.toFixed(2).replace(".", ",")}</span>
        </p>
        <span className="flex items-center gap-1 rounded-full bg-cherry-500 px-4 py-2 text-sm font-semibold shadow-md">
          Montar meu kit <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  )
}

// Barra de progresso no topo da página do produto durante o kit
export function KitFestaProgress({ step }: { step: number }) {
  return (
    <div className="bg-rose-50 px-4 py-3">
      <p className="text-sm font-semibold text-rose-800">
        Kit Festa · passo {step + 1} de {KIT_FESTA_STEPS.length}: {KIT_FESTA_STEPS[step].label}
      </p>
      <div className="mt-2 flex gap-1">
        {KIT_FESTA_STEPS.map((s, i) => (
          <div key={s.productId} className={cn("h-1.5 flex-1 rounded-full", i <= step ? "bg-cherry-500" : "bg-rose-200")} />
        ))}
      </div>
    </div>
  )
}
