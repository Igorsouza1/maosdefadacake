"use client"

import Image from "next/image"
import { ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { Product } from "@/data/products"

interface CompletePartySheetProps {
  open: boolean
  suggestions: Product[]
  onPick: (productId: string) => void
  onSkip: () => void
}

// Depois de adicionar um bolo: oferece docinhos/cupcakes para completar a festa
export function CompletePartySheet({ open, suggestions, onPick, onSkip }: CompletePartySheetProps) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onSkip()}>
      <SheetContent side="bottom" className="rounded-t-2xl p-4">
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="text-xl text-rose-800">Bolo na sacola!</SheetTitle>
          <SheetDescription>Quer completar a festa?</SheetDescription>
        </SheetHeader>

        <div className="mx-auto w-full max-w-lg space-y-2 pt-2">
          {suggestions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(p.id)}
              className="flex w-full items-center gap-3 rounded-xl border-2 border-gray-200 bg-white p-2 text-left hover:border-rose-300"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-rose-50">
                <Image src={p.imageUrl} alt={p.name} fill sizes="64px" className="object-cover" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{p.name}</p>
                <p className="text-sm text-rose-600">R$ {p.price.toFixed(2).replace(".", ",")}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-400" />
            </button>
          ))}

          <Button variant="ghost" className="h-12 w-full text-gray-600" onClick={onSkip}>
            Não, obrigado
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
