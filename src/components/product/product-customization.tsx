"use client"

import type { ReactNode } from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ProductCustomizationOption } from "@/data/products"
import { getSizeMultiplier } from "@/data/products"

interface ProductCustomizationProps {
  option: ProductCustomizationOption
  customizations: Record<string, string | string[]>
  selectedFillings: {
    simple: string[]
    gourmet: string[]
  }
  remainingFillings: number
  totalSelectedFillings: number
  fillingLayers: number
  hasFreeTopper: boolean
  gourmetFillingMultiplier?: number
  handleCustomizationChange: (type: string, value: string | string[]) => void
  handleFillingSelection?: (fillingType: "simple" | "gourmet", fillingId: string, isSelected: boolean) => boolean
}

const money = (v: number) => `R$ ${Math.abs(v).toFixed(2).replace(".", ",")}`

function priceTag(price: number) {
  if (price > 0) return <span className="text-sm text-gray-500">+{money(price)}</span>
  if (price < 0) return <span className="text-sm text-green-600">-{money(price)}</span>
  return null
}

// Linha inteira clicável: borda + fundo + check deixam óbvio o que está escolhido
function OptionRow({
  name,
  price,
  selected,
  multiple,
  onClick,
}: {
  name: string
  price: ReactNode
  selected: boolean
  multiple?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role={multiple ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors",
        selected ? "border-cherry-500 bg-cherry-50" : "border-gray-200 bg-white",
      )}
    >
      <span
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center border-2",
          multiple ? "rounded-md" : "rounded-full",
          selected ? "border-cherry-500 bg-cherry-500 text-white" : "border-gray-300",
        )}
      >
        {selected && <Check className="h-4 w-4" strokeWidth={3} />}
      </span>
      <span className={cn("flex-1", selected ? "font-semibold text-rose-900" : "text-gray-800")}>{name}</span>
      {price}
    </button>
  )
}

function SectionHeader({ title, status, done }: { title: string; status?: string; done?: boolean }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      {status && (
        <span
          className={cn(
            "flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
            done ? "bg-green-100 text-green-700" : "bg-rose-100 text-rose-700",
          )}
        >
          {done && <Check className="h-3 w-3" strokeWidth={3} />}
          {status}
        </span>
      )}
    </div>
  )
}

export function ProductCustomization({
  option,
  customizations,
  selectedFillings,
  totalSelectedFillings,
  fillingLayers,
  hasFreeTopper,
  handleCustomizationChange,
  handleFillingSelection,
}: ProductCustomizationProps) {
  const sizeMultiplier = getSizeMultiplier((customizations["cakeSize"] as string) || "") || 1
  const title = option.label.replace(/\s*\((Opcional|Gratuito)\)/i, "")

  // Recheios: simples e gourmet dividem o mesmo limite de camadas
  if (option.type === "simpleFilling" || option.type === "gourmetFilling") {
    const isSimple = option.type === "simpleFilling"
    const fillingType = isSimple ? "simple" : "gourmet"
    const selectedIds = selectedFillings[fillingType]
    const done = totalSelectedFillings >= fillingLayers

    return (
      <section className="px-4 py-5">
        <SectionHeader
          title={isSimple || sizeMultiplier <= 1 ? title : `${title} (x${sizeMultiplier})`}
          // O contador aparece só nos simples, para não repetir nas duas seções
          status={isSimple ? `${totalSelectedFillings} de ${fillingLayers}` : undefined}
          done={isSimple && done}
        />
        {isSimple && (
          <p className="-mt-2 mb-3 text-sm text-gray-500">
            {fillingLayers > 1
              ? `Escolha ${fillingLayers} recheios, entre simples e gourmet.`
              : "Escolha 1 recheio, simples ou gourmet."}
          </p>
        )}
        <div className={cn("grid gap-2", isSimple && "lg:grid-cols-2")}>
          {option.options.map((item) => {
            const selected = selectedIds.includes(item.id)
            return (
              <OptionRow
                key={item.id}
                name={item.name}
                price={priceTag(isSimple ? item.price : item.price * sizeMultiplier)}
                selected={selected}
                multiple={fillingLayers > 1}
                onClick={() => handleFillingSelection?.(fillingType, item.id, !selected)}
              />
            )
          })}
        </div>
      </section>
    )
  }

  const value = customizations[option.type]
  const selectedList = Array.isArray(value) ? value : value ? [value] : []
  const done = selectedList.length > 0
  const isFreeTopper = option.type === "topper" && hasFreeTopper

  const toggle = (id: string) => {
    if (!option.multiple) {
      return handleCustomizationChange(option.type, !option.required && value === id ? "" : id)
    }
    handleCustomizationChange(
      option.type,
      selectedList.includes(id) ? selectedList.filter((v) => v !== id) : [...selectedList, id],
    )
  }

  const displayPrice = (item: { id: string; price: number }) => {
    if (isFreeTopper) return <span className="text-sm text-green-600">Grátis</span>
    // Tamanho/quantidade/tipo definem o preço do item (não são acréscimo): sem "+"
    if (option.type === "cakeSize" || option.type === "quantidade") {
      return <span className="text-sm font-medium text-gray-700">{money(item.price)}</span>
    }
    if (option.type === "cakeType") {
      return <span className="text-sm font-medium text-gray-700">{money(item.price)} / un.</span>
    }
    // Camadas: o +R$ só vale para 2 camadas no bolo de 17cm
    if (option.type === "fillingLayers") {
      return customizations["cakeSize"] === "17" && item.id === "two" ? priceTag(item.price) : null
    }
    return priceTag(item.price)
  }

  return (
    <section className="px-4 py-5">
      <SectionHeader
        title={title}
        status={option.required ? (done ? "Escolhido" : "Obrigatório") : "Opcional"}
        done={option.required && done}
      />
      <div className="grid gap-2 lg:grid-cols-2">
        {option.options.map((item) => (
          <OptionRow
            key={item.id}
            name={item.name}
            price={displayPrice(item)}
            selected={selectedList.includes(item.id)}
            multiple={option.multiple}
            onClick={() => toggle(item.id)}
          />
        ))}
      </div>
    </section>
  )
}
