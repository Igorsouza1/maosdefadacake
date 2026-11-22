import { Textarea } from "@/components/ui/textarea"

interface ProductCustomMessageProps {
  customMessage: string
  setCustomMessage: (message: string) => void
}

export function ProductCustomMessage({ customMessage, setCustomMessage }: ProductCustomMessageProps) {
  return (
    <section className="px-4 py-5">
      <label htmlFor="custom-message" className="mb-3 flex items-center justify-between">
        <span className="font-semibold text-gray-900">Observação</span>
        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700">Opcional</span>
      </label>
      <Textarea
        id="custom-message"
        value={customMessage}
        onChange={(e) => setCustomMessage(e.target.value)}
        placeholder="Ex.: escrever Parabéns, Ana! no bolo"
        className="resize-none rounded-xl border-2 border-gray-200 bg-white"
      />
    </section>
  )
}
