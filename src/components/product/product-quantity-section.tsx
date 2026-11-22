import { QuantitySelector } from "@/components/quantity-selector"
import { QuantityConfig } from "@/data/products"

interface ProductQuantitySectionProps {
  quantityConfig: QuantityConfig
  setQuantity: (quantity: number) => void
}

export function ProductQuantitySection({ 
  quantityConfig, 
  setQuantity 
}: ProductQuantitySectionProps) {
  return (
    <section className="px-4 py-5">
      <div className="flex items-center justify-between rounded-xl border-2 border-gray-200 bg-white px-4 py-3">
        <div>
          <h3 className="font-semibold text-gray-900">Quantidade</h3>
          <p className="text-sm text-gray-500">Mínimo {quantityConfig.minQuantity} unidades</p>
        </div>
        <QuantitySelector
          minQuantity={quantityConfig.minQuantity}
          maxQuantity={quantityConfig.maxQuantity}
          defaultQuantity={quantityConfig.defaultQuantity || quantityConfig.minQuantity}
          onChange={setQuantity}
        />
      </div>
    </section>
  )
}
