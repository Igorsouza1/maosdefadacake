"use client"

import { useParams, useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { KIT_FESTA_STEPS, KitFestaProgress, kitStepUrl } from "@/components/kit-festa"
import { useProducts } from "@/context/products-context"
import { useFavorites } from "@/hooks/use-favorites"
import { useCart } from "@/context/cart-context"
import { OrderFooter } from "@/components/order-footer"
import { ProductImage } from "@/components/product/product-image"
import { ProductHeader } from "@/components/product/product-header"
import { ProductQuantitySection } from "@/components/product/product-quantity-section"
import { ProductCustomization } from "@/components/product/product-customization"
import { ProductCustomMessage } from "@/components/product/product-custom-message"
import { useProductCustomization } from "@/hooks/use-product-customization"
import { addToCart } from "@/services/cart-service"
import { useMemo, useState } from "react"
import { CompletePartySheet } from "@/components/product/complete-party-sheet"

// Definir uma interface para o resultado do hook useProductCustomization
interface ProductCustomizationResult {
  customizations: Record<string, string | string[]>
  selectedFillings: {
    simple: string[]
    gourmet: string[]
  }
  customMessage: string
  quantity: number
  totalPrice: number
  fillingLayers: number
  totalSelectedFillings: number
  remainingFillings: number
  isFormValid: boolean
  missingStep: string | null
  hasFreeDelivery: boolean
  hasFreeTopper: boolean
  gourmetFillingMultiplier: number
  setCustomMessage: (message: string) => void
  setQuantity: (quantity: number) => void
  handleCustomizationChange: (type: string, value: string | string[]) => void
  handleFillingSelection: (fillingType: "simple" | "gourmet", fillingId: string, isSelected: boolean) => boolean
}

// Interface para o resultado parcial do hook
interface PartialProductCustomizationResult {
  customizations: Record<string, string | string[]>
  selectedFillings: {
    simple: string[]
    gourmet: string[]
  }
  customMessage: string
  quantity: number
  totalPrice: number
  fillingLayers: number
  totalSelectedFillings: number
  remainingFillings: number
  isFormValid: boolean
  missingStep: string | null
  hasFreeDelivery: boolean
  hasFreeTopper: boolean
  gourmetFillingMultiplier?: number
  setCustomMessage: (message: string) => void
  setQuantity: (quantity: number) => void
  handleCustomizationChange: (type: string, value: string | string[]) => void
  handleFillingSelection: (fillingType: "simple" | "gourmet", fillingId: string, isSelected: boolean) => boolean
}

// Assuntos da tela, na ordem em que a pessoa decide. Tipo não listado cai em "O bolo".
const OPTION_GROUPS = ["O bolo", "Recheio", "Finalização"]
const GROUP_BY_TYPE: Record<string, number> = {
  fillingLayers: 1,
  simpleFilling: 1,
  gourmetFilling: 1,
  filling: 1,
  topper: 2,
  additional: 2,
}
const groupOf = (type: string) => GROUP_BY_TYPE[type] ?? 0

export default function ProductPage() {
  const params = useParams()
  const router = useRouter()
  const { toggleFavorite, isFavorite } = useFavorites()
  const { addItem, items } = useCart()
  const [upsellOpen, setUpsellOpen] = useState(false)

  const productId = params.id as string
  const searchParams = useSearchParams()
  // Passo do Kit Festa (-1 = compra normal)
  const kitStep = searchParams.get("kit") ? KIT_FESTA_STEPS.findIndex((s) => s.productId === productId) : -1
  const products = useProducts()
  const product = products.find((p) => p.id === productId)

  // Bolo pede docinho/cupcake: sugere o que ainda não está na sacola
  const suggestions =
    product?.category === "Bolo"
      ? products.filter(
          (p) => (p.category === "Docinho" || p.category === "Cupcake") && !items.some((i) => i.product.id === p.id),
        )
      : []

  // Sempre chamar o hook, independente se o produto existe ou não
  // Isso garante que os hooks sejam chamados na mesma ordem
  const customizationHookResult = useProductCustomization(
    product || { id: "", name: "", price: 0, category: "", description: "", imageUrl: "" },
  )

  // Usar useMemo fora de qualquer condicional com anotação de tipo explícita
  const {
    customizations,
    selectedFillings,
    customMessage,
    quantity,
    totalPrice,
    fillingLayers,
    totalSelectedFillings,
    remainingFillings,
    missingStep,
    hasFreeDelivery,
    hasFreeTopper,
    gourmetFillingMultiplier,
    setCustomMessage,
    setQuantity,
    handleCustomizationChange,
    handleFillingSelection,
  } = useMemo<ProductCustomizationResult>(() => {
    const result = customizationHookResult as PartialProductCustomizationResult
    return {
      ...result,
      // Garantir que gourmetFillingMultiplier exista, mesmo que não seja retornado pelo hook
      gourmetFillingMultiplier: result.gourmetFillingMultiplier || 1,
    }
  }, [customizationHookResult])

  const handleAddToCart = () => {
    if (!product) return false

    const success = addToCart({
      product,
      customizations,
      selectedFillings,
      customMessage,
      quantity,
      totalPrice,
      hasFreeDelivery,
      hasFreeTopper,
      fillingLayers,
      totalSelectedFillings,
      addItem,
      gourmetFillingMultiplier,
    })

    if (success) {
      if (kitStep >= 0) {
        // Kit: segue para o próximo item; no último vai direto finalizar
        if (kitStep < KIT_FESTA_STEPS.length - 1) router.push(kitStepUrl(kitStep + 1))
        else {
          toast.success("Kit Festa completo!")
          router.push("/checkout")
        }
      } else if (suggestions.length > 0) setUpsellOpen(true)
      else router.push("/")
    }
  }

  // Títulos por assunto só nos bolos montáveis; produtos simples ficam numa lista direta
  const showGroups = !!product?.customizationOptions?.some((o) => o.type === "simpleFilling")

  // Renderizar mensagem de erro se o produto não existir
  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <h1 className="text-2xl font-bold mb-4">Produto não encontrado</h1>
        <button onClick={() => router.push("/")} className="px-4 py-2 bg-cherry-500 text-white rounded">
          Voltar para a loja
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-36 lg:pb-0">
      <div className="mx-auto lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-8 lg:px-6 lg:pt-8">
      {/* Computador: foto e descrição ficam paradas à esquerda, escolhas rolam à direita */}
      <div className="lg:sticky lg:top-8">
      {/* Imagem do produto */}
      <ProductImage
        imageUrl={product.imageUrl}
        name={product.name}
        hasFreeDelivery={hasFreeDelivery}
        hasFreeTopper={hasFreeTopper}
        onBack={() => router.push("/")}
      />

      {kitStep >= 0 && <KitFestaProgress step={kitStep} />}

      {/* Informações do produto */}
      <ProductHeader
        product={product}
        isFavorite={isFavorite(product.id)}
        onToggleFavorite={() => toggleFavorite(product.id)}
      />

      </div>

      <div>
      {/* Bloco de seleção de quantidade (apenas para produtos com quantityConfig) */}
      {product.quantityConfig && (
        <ProductQuantitySection
          quantityConfig={product.quantityConfig}
          setQuantity={setQuantity}
        />
      )}

      {/* Opções de personalização, agrupadas por assunto (na ordem do cadastro dentro de cada grupo) */}
      <div className="mx-auto w-full max-w-lg lg:max-w-none">
        {(showGroups ? OPTION_GROUPS : [""]).map((group, i) => {
          const visible = (product.customizationOptions ?? []).filter(
            (option) =>
              (!showGroups || groupOf(option.type) === i) &&
              (!option.dependsOn || customizations[option.dependsOn.type] === option.dependsOn.value),
          )
          const isLast = !showGroups || i === OPTION_GROUPS.length - 1
          if (visible.length === 0 && !isLast) return null

          return (
            <div key={group} className="mt-2 bg-white first:mt-0">
              {group && <h2 className="px-4 pt-5 text-xs font-bold uppercase tracking-wider text-rose-600">{group}</h2>}
              <div className="divide-y divide-gray-100">
                {visible.map((option) => (
                  <ProductCustomization
                    key={option.type}
                    option={option}
                    customizations={customizations}
                    selectedFillings={selectedFillings}
                    remainingFillings={remainingFillings}
                    totalSelectedFillings={totalSelectedFillings}
                    fillingLayers={fillingLayers}
                    hasFreeTopper={hasFreeTopper}
                    gourmetFillingMultiplier={gourmetFillingMultiplier}
                    handleCustomizationChange={handleCustomizationChange}
                    handleFillingSelection={handleFillingSelection}
                  />
                ))}
                {/* Observação sempre fecha a finalização */}
                {isLast && <ProductCustomMessage customMessage={customMessage} setCustomMessage={setCustomMessage} />}
              </div>
            </div>
          )
        })}
      </div>

      {/* Barra de rodapé com o total e botão de adicionar à sacola */}
      <OrderFooter totalPrice={totalPrice} onAddToCart={handleAddToCart} missingStep={missingStep} />
      </div>
      </div>

      <CompletePartySheet
        open={upsellOpen}
        suggestions={suggestions}
        onPick={(id) => router.push(`/product/${id}`)}
        onSkip={() => router.push("/")}
      />
    </div>
  )
}

