"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { format, addDays } from "date-fns"
import { ptBR } from "date-fns/locale"
import { ArrowLeft, CalendarIcon, MapPin, Plus, Store, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useCart } from "@/context/cart-context"
import { toast } from "sonner"
import { cn, formatPhone } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { AddressDialog, type Address } from "@/components/address-dialog"

// ========================= CONSTANTES =========================
const DELIVERY_FEE = 20.0
const WHATSAPP_NUMBER = "5567996184308" // Apenas dígitos

// Horários disponíveis para entrega
const DELIVERY_HOURS = ["13:30", "17:30", "18:00", "19:00"]

// Horários disponíveis para retirada na loja
const PICKUP_HOURS = ["11:00", "12:00", "15:00", "18:00", "19:00"]

const ADDRESS_STORAGE_KEY = "user-delivery-address"
const DELIVERY_TYPE_STORAGE_KEY = "user-delivery-type"
const CUSTOMER_STORAGE_KEY = "user-customer"

// whatsapp:// abre o app direto (sem a página "Continuar para a conversa" do wa.me).
// Se o app não existir (ex.: PC sem WhatsApp), nada acontece e a tela de "Falta só enviar!"
// oferece o link https, que funciona em qualquer lugar.
function buildWhatsAppUrl(phone: string, text: string, web = false) {
  const query = `phone=${phone.replace(/\D/g, "")}&text=${encodeURIComponent(text)}`
  return web ? `https://api.whatsapp.com/send?${query}` : `whatsapp://send?${query}`
}

// ========================= COMPONENTE =========================
export default function CheckoutPage() {
  const router = useRouter()
  const { items, totalPrice, clearCart, loaded } = useCart()
  const [deliveryType, setDeliveryType] = useState<"delivery" | "pickup">("delivery")
  const [date, setDate] = useState<Date | undefined>(undefined)
  const [time, setTime] = useState<string | undefined>(undefined)
  const [dateOpen, setDateOpen] = useState(false)
  const [address, setAddress] = useState<Address | null>(null)
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false)
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Pedido finalizado: guarda a mensagem para reenviar/copiar se o WhatsApp não abrir
  const [sentMessage, setSentMessage] = useState<string | null>(null)

  // Verificar se algum produto tem entrega gratuita
  const hasFreeDelivery = useMemo(() => {
    return items.some((item) => item.hasFreeDelivery)
  }, [items])

  // Horários disponíveis com base no tipo de entrega
  const availableHours = useMemo(() => {
    return deliveryType === "delivery" ? DELIVERY_HOURS : PICKUP_HOURS
  }, [deliveryType])

  // Resetar o horário quando o tipo de entrega mudar
  useEffect(() => {
    setTime(undefined)
  }, [deliveryType])

  // Carrinho vazio (e pedido não enviado): volta para a loja. Navegar só em efeito, nunca no render
  const cartEmpty = loaded && items.length === 0 && !sentMessage
  useEffect(() => {
    if (cartEmpty) router.replace("/")
  }, [cartEmpty, router])

  // Carrega o que a pessoa usou da última vez (endereço, forma de receber, nome e telefone)
  useEffect(() => {
    try {
      const storedAddress = localStorage.getItem(ADDRESS_STORAGE_KEY)
      if (storedAddress) setAddress(JSON.parse(storedAddress))
      const storedType = localStorage.getItem(DELIVERY_TYPE_STORAGE_KEY)
      if (storedType === "delivery" || storedType === "pickup") setDeliveryType(storedType)
      const storedCustomer = JSON.parse(localStorage.getItem(CUSTOMER_STORAGE_KEY) ?? "{}")
      setName(storedCustomer.name ?? "")
      setPhone(storedCustomer.phone ?? "")
    } catch (error) {
      console.error("Erro ao carregar dados salvos:", error)
    }
  }, [])

  const chooseDeliveryType = (type: "delivery" | "pickup") => {
    setDeliveryType(type)
    try {
      localStorage.setItem(DELIVERY_TYPE_STORAGE_KEY, type)
    } catch {}
  }

  // Data mínima é amanhã (não permitir pedidos para o mesmo dia)
  const minDate = addDays(new Date(), 1)

  const handleSaveAddress = (newAddress: Address) => {
    setAddress(newAddress)
    localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(newAddress))
    toast.success("Endereço salvo com sucesso!")
  }

  // Calcular a taxa de entrega (0 se tiver entrega gratuita)
  const deliveryFee = useMemo(() => {
    if (deliveryType === "pickup" || hasFreeDelivery) {
      return 0
    }
    return DELIVERY_FEE
  }, [deliveryType, hasFreeDelivery])

  // >>> ALTERADO: não faz encodeURIComponent aqui; retorna texto puro com \n
  const formatWhatsAppMessage = () => {
    if (!date || !time) return ""

    const formattedDate = format(date, "dd/MM/yyyy", { locale: ptBR })

    let message = `*NOVO PEDIDO - MÃOS DE FADA CAKE*\n\n`
    message += `*Nome:* ${name.trim()}\n`
    message += `*Telefone:* ${phone}\n`
    message += `*Tipo de Entrega:* ${deliveryType === "delivery" ? "Entrega" : "Retirada na Loja"}\n`
    message += `*Data:* ${formattedDate}\n`
    message += `*Horário:* ${time}\n\n`

    if (deliveryType === "delivery" && address) {
      message += `*Endereço de Entrega:*\n`
      message += `${address.street}, ${address.number}\n`
      if (address.complement) {
        message += `${address.complement}\n`
      }
      message += `${address.neighborhood}\n`
      if (address.location) {
        message += `Mapa: https://maps.google.com/?q=${address.location.lat},${address.location.lng}\n`
      }
      message += `\n`
    }

    message += `*ITENS DO PEDIDO:*\n\n`

    items.forEach((item, index) => {
      message += `*${index + 1}. ${item.product.name}*\n`
      message += `Quantidade: ${item.quantity}\n`
      message += `Valor unitário: R$ ${item.totalPrice.toFixed(2).replace(".", ",")}\n`

      if (item.customizations && item.customizations.length > 0) {
        message += `*Customizações:*\n`
        const customizationsByType: Record<string, string[]> = {}
        item.customizations.forEach((customization) => {
          if (!customizationsByType[customization.label]) {
            customizationsByType[customization.label] = []
          }
          customizationsByType[customization.label].push(customization.value)
        })
        Object.entries(customizationsByType).forEach(([label, values]) => {
          message += `- ${label}: ${values.join(", ")}\n`
        })
      }

      if (item.customMessage) {
        message += `*Mensagem:* "${item.customMessage}"\n`
      }
      if (item.hasFreeDelivery) {
        message += `*Entrega:* Grátis\n`
      }
      if (item.hasFreeTopper) {
        message += `*Topper:* Grátis\n`
      }
      message += `\n`
    })

    message += `*RESUMO DE VALORES:*\n`
    message += `Subtotal: R$ ${totalPrice.toFixed(2).replace(".", ",")}\n`
    message += `Taxa de entrega: ${
      deliveryFee === 0 ? "Grátis" : `R$ ${deliveryFee.toFixed(2).replace(".", ",")}`
    }\n`
    message += `*Total: R$ ${(totalPrice + deliveryFee).toFixed(2).replace(".", ",")}`

    return message
  }

  // DDD + 8 ou 9 dígitos
  const phoneValid = phone.replace(/\D/g, "").length >= 10

  const handleFinishOrder = () => {
    if (!date) {
      toast.error("Por favor, selecione uma data para o pedido")
      return
    }
    if (!time) {
      toast.error("Por favor, selecione um horário para o pedido")
      return
    }
    if (deliveryType === "delivery" && !address) {
      toast.error("Por favor, adicione um endereço de entrega")
      return
    }
    if (!name.trim()) {
      toast.error("Por favor, informe seu nome")
      return
    }
    if (!phoneValid) {
      toast.error("Por favor, informe seu WhatsApp com DDD")
      return
    }
    try {
      localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify({ name: name.trim(), phone }))
    } catch {}

    setIsSubmitting(true)
    const message = formatWhatsAppMessage()

    // Registra na planilha sem bloquear; keepalive mantém o envio mesmo saindo da página
    fetch("/api/submit-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deliveryType,
        date: format(date, "dd/MM/yyyy"),
        time,
        address,
        customer: { name: name.trim(), phone },
        items,
        totalPrice,
        deliveryFee,
      }),
      keepalive: true,
    }).catch((error) => console.error("Erro ao registrar pedido:", error))

    setSentMessage(message)
    clearCart()
    // Mesma aba, sem pop-up: funciona em Safari, Chrome e navegadores do Instagram/Facebook
    window.location.href = buildWhatsAppUrl(WHATSAPP_NUMBER, message)
  }

  const copyOrder = async () => {
    try {
      await navigator.clipboard.writeText(sentMessage ?? "")
      toast.success("Pedido copiado! Cole na conversa do WhatsApp.")
    } catch {
      toast.error("Não foi possível copiar. Selecione o texto abaixo e copie.")
    }
  }

  if (sentMessage) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-10">
        <div className="max-w-lg mx-auto text-center space-y-4">
          <h1 className="text-2xl font-bold text-rose-800">Falta só enviar!</h1>
          <p className="text-gray-600">
            Seu pedido só é confirmado depois que a mensagem for enviada no WhatsApp. Se o WhatsApp não abriu, toque no
            botão abaixo.
          </p>
          <a
            href={buildWhatsAppUrl(WHATSAPP_NUMBER, sentMessage, true)}
            className="block w-full rounded-lg bg-green-600 py-4 text-lg font-semibold text-white hover:bg-green-700"
          >
            Enviar pedido no WhatsApp
          </a>
          <Button variant="outline" className="w-full h-12 border-rose-200 text-rose-700" onClick={copyOrder}>
            Copiar pedido
          </Button>
          <p className="text-xs text-gray-500">
            Não abriu? Copie o pedido e mande para (67) 99618-4308.
          </p>
          <pre className="whitespace-pre-wrap text-left text-sm bg-white border rounded-lg p-3 select-all">
            {sentMessage}
          </pre>
          <Button variant="ghost" className="text-rose-600" onClick={() => router.push("/")}>
            Voltar para a loja
          </Button>
        </div>
      </div>
    )
  }

  if (!loaded || items.length === 0) return null

  const money = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`
  const total = totalPrice + deliveryFee

  // O botão diz o que falta, assim ninguém precisa adivinhar
  const missing =
    deliveryType === "delivery" && !address
      ? "Adicione o endereço"
      : !date
        ? "Escolha o dia"
        : !time
          ? "Escolha o horário"
          : !name.trim()
            ? "Informe seu nome"
            : !phoneValid
              ? "Informe seu WhatsApp"
              : null

  return (
    <div className="min-h-screen bg-gray-50 pb-36 lg:pb-10">
      {/* Topo com voltar */}
      <header className="sticky top-0 z-10 bg-white border-b">
        <div className="max-w-lg lg:max-w-5xl mx-auto flex items-center gap-2 px-2 h-14">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))}
            aria-label="Voltar"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold text-rose-800">Finalizar pedido</h1>
        </div>
      </header>

      <div className="lg:mx-auto lg:grid lg:max-w-5xl lg:grid-cols-[1fr_24rem] lg:items-start lg:gap-8 lg:px-4 lg:pt-8">
      <div className="max-w-lg mx-auto px-4 pt-6 space-y-8 lg:mx-0 lg:max-w-none lg:rounded-2xl lg:bg-white lg:p-6 lg:shadow-sm">
        {/* 1. Como receber */}
        <section>
          <h2 className="font-semibold text-gray-900 mb-3">Como você quer receber?</h2>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { value: "delivery", label: "Entrega", icon: Truck, note: hasFreeDelivery ? "Grátis" : money(DELIVERY_FEE) },
                { value: "pickup", label: "Retirar na loja", icon: Store, note: "Grátis" },
              ] as const
            ).map(({ value, label, icon: Icon, note }) => (
              <button
                key={value}
                type="button"
                onClick={() => chooseDeliveryType(value)}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl border-2 bg-white p-4 transition-colors",
                  deliveryType === value ? "border-cherry-500 bg-cherry-50" : "border-gray-200",
                )}
              >
                <Icon className={cn("h-6 w-6", deliveryType === value ? "text-rose-600" : "text-gray-400")} />
                <span className="font-medium">{label}</span>
                <span className="text-xs text-gray-500">{note}</span>
              </button>
            ))}
          </div>

          {/* Endereço logo abaixo da escolha */}
          <div className="mt-3">
            {deliveryType === "pickup" ? (
              <p className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-rose-500" />
                R. Barão de Melgaço, 773 - Universitário, Corumbá - MS
              </p>
            ) : address ? (
              <button
                type="button"
                onClick={() => setIsAddressDialogOpen(true)}
                className="flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left"
              >
                <MapPin className="h-5 w-5 shrink-0 text-rose-500" />
                <span className="flex-1">
                  <span className="block font-medium">
                    {address.street}, {address.number}
                  </span>
                  <span className="block text-sm text-gray-500">
                    {address.complement ? `${address.complement}, ` : ""}
                    {address.neighborhood}
                  </span>
                </span>
                <span className="text-sm text-rose-600">Trocar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddressDialogOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-rose-300 bg-white p-4 font-medium text-rose-600"
              >
                <Plus className="h-5 w-5" />
                Adicionar endereço
              </button>
            )}
          </div>
        </section>

        {/* 2. Quando */}
        <section>
          <h2 className="font-semibold text-gray-900 mb-3">Para quando?</h2>
          <Popover open={dateOpen} onOpenChange={setDateOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("w-full justify-start h-12 rounded-xl bg-white capitalize", !date && "text-gray-400 normal-case")}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "EEEE, d 'de' MMMM", { locale: ptBR }) : "Escolha o dia"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={(d) => {
                  setDate(d)
                  setDateOpen(false)
                }}
                fromDate={minDate}
                locale={ptBR}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {availableHours.map((hour) => (
              <button
                key={hour}
                type="button"
                onClick={() => setTime(hour)}
                className={cn(
                  "rounded-xl border-2 bg-white py-3 font-medium",
                  time === hour ? "border-cherry-500 bg-cherry-50 text-rose-700" : "border-gray-200 text-gray-700",
                )}
              >
                {hour}
              </button>
            ))}
          </div>
        </section>

        {/* 3. Quem */}
        <section>
          <h2 className="font-semibold text-gray-900 mb-3">Quem está pedindo?</h2>
          <div className="space-y-3">
            <div>
              <label htmlFor="customer-name" className="mb-1 block text-sm text-gray-600">
                Nome
              </label>
              <Input
                id="customer-name"
                autoComplete="name"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 rounded-xl bg-white"
              />
            </div>
            <div>
              <label htmlFor="customer-phone" className="mb-1 block text-sm text-gray-600">
                WhatsApp com DDD
              </label>
              <Input
                id="customer-phone"
                type="tel"
                autoComplete="tel-national"
                placeholder="(67) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                className="h-12 rounded-xl bg-white"
              />
            </div>
          </div>
        </section>
      </div>

      {/* Celular: rodapé fixo com total + ação. Computador: cartão ao lado, com os itens */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.05)] lg:sticky lg:top-22 lg:bottom-auto lg:rounded-2xl lg:border-0 lg:shadow-sm">
        <div className="max-w-lg mx-auto p-4 space-y-3 lg:p-6">
          <div className="hidden lg:block">
            <h2 className="font-semibold text-gray-900">Seu pedido</h2>
            <ul className="mt-3 max-h-[45vh] divide-y divide-gray-100 overflow-auto border-b border-gray-100">
              {items.map((item, i) => (
                <li key={i} className="flex justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium">
                      {item.quantity}x {item.product.name}
                    </p>
                    <p className="text-gray-500">{item.customizations?.map((c) => c.value).join(", ")}</p>
                  </div>
                  <span className="shrink-0">{money(item.totalPrice * item.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-gray-500">
              Total{" "}
              {deliveryType === "delivery" &&
                (deliveryFee === 0 ? "· entrega grátis" : `· inclui entrega ${money(deliveryFee)}`)}
            </span>
            <span className="text-xl font-bold text-rose-700">{money(total)}</span>
          </div>
          <Button
            className="w-full h-12 rounded-xl bg-cherry-600 hover:bg-cherry-700 text-base"
            onClick={handleFinishOrder}
            disabled={isSubmitting}
          >
            {missing ?? "Enviar pedido pelo WhatsApp"}
          </Button>
        </div>
      </div>
      </div>

      <AddressDialog
        open={isAddressDialogOpen}
        onOpenChange={setIsAddressDialogOpen}
        initialAddress={address || undefined}
        onSave={handleSaveAddress}
      />
    </div>
  )
}
