"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Loader2, LocateFixed, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { toast } from "sonner"

export interface Address {
  street: string
  number: string
  complement?: string
  neighborhood: string
  // Ponto exato do GPS, vira link do mapa na mensagem para quem entrega
  location?: { lat: number; lng: number }
}

interface AddressDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialAddress?: Address
  onSave: (address: Address) => void
}

const EMPTY: Address = { street: "", number: "", complement: "", neighborhood: "" }

// ponytail: Nominatim (OpenStreetMap) é grátis e sem chave, mas limitado a ~1 req/s; trocar por Google Geocoding se o volume crescer
async function reverseGeocode(lat: number, lng: number) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=pt-BR`,
  )
  if (!res.ok) throw new Error("reverse geocode falhou")
  const { address: a = {} } = await res.json()
  return {
    street: a.road || a.pedestrian || "",
    number: a.house_number || "",
    // Em Corumbá o bairro costuma vir em "residential"; city_district traz só "Corumbá"
    neighborhood: a.suburb || a.neighbourhood || a.residential || a.quarter || "",
  }
}

export function AddressDialog({ open, onOpenChange, initialAddress, onSave }: AddressDialogProps) {
  const [address, setAddress] = useState<Address>(initialAddress || EMPTY)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (initialAddress) setAddress(initialAddress)
  }, [initialAddress])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    // Trocou a rua na mão: o ponto do GPS deixa de valer
    setAddress((prev) => ({ ...prev, [name]: value, ...(name === "street" && { location: undefined }) }))
  }

  const locate = () => {
    if (!navigator.geolocation) {
      toast.error("Seu navegador não permite localização. Digite o endereço.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const location = { lat: coords.latitude, lng: coords.longitude }
        try {
          const found = await reverseGeocode(location.lat, location.lng)
          setAddress((prev) => ({
            ...prev,
            street: found.street || prev.street,
            number: found.number || prev.number,
            neighborhood: found.neighborhood || prev.neighborhood,
            location,
          }))
          toast.success(found.number ? "Endereço encontrado! Confira os dados." : "Encontramos sua rua. Falta o número.")
        } catch {
          // Mesmo sem nome da rua, o ponto no mapa ajuda a entrega
          setAddress((prev) => ({ ...prev, location }))
          toast("Localização marcada. Digite a rua e o número.")
        } finally {
          setLocating(false)
        }
      },
      () => {
        setLocating(false)
        toast.error("Não conseguimos sua localização. Digite o endereço.")
      },
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!address.street || !address.number || !address.neighborhood) {
      toast.error("Preencha rua, número e bairro")
      return
    }
    onSave(address)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Onde vamos entregar?</DialogTitle>
          <DialogDescription>Use sua localização ou digite o endereço.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Button
            type="button"
            variant="outline"
            onClick={locate}
            disabled={locating}
            className="w-full h-12 rounded-xl border-rose-300 text-rose-700"
          >
            {locating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LocateFixed className="mr-2 h-4 w-4" />}
            {locating ? "Localizando..." : "Usar minha localização"}
          </Button>

          {address.location && (
            <p className="flex items-center gap-1 text-xs text-green-700">
              <MapPin className="h-3 w-3" /> Localização marcada no mapa
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="street" className="text-sm font-medium">
                Rua
              </label>
              <Input
                id="street"
                name="street"
                value={address.street}
                onChange={handleChange}
                placeholder="Nome da rua"
                autoComplete="address-line1"
                required
              />
            </div>
            <div>
              <label htmlFor="number" className="text-sm font-medium">
                Número
              </label>
              <Input
                id="number"
                name="number"
                value={address.number}
                onChange={handleChange}
                placeholder="Nº"
                inputMode="numeric"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="neighborhood" className="text-sm font-medium">
              Bairro
            </label>
            <Input
              id="neighborhood"
              name="neighborhood"
              value={address.neighborhood}
              onChange={handleChange}
              placeholder="Bairro"
              autoComplete="address-level3"
              required
            />
          </div>

          <div>
            <label htmlFor="complement" className="text-sm font-medium">
              Complemento <span className="text-gray-400 font-normal">(opcional)</span>
            </label>
            <Input
              id="complement"
              name="complement"
              value={address.complement}
              onChange={handleChange}
              placeholder="Apto, bloco, ponto de referência..."
              autoComplete="address-line2"
            />
          </div>

          <Button type="submit" className="w-full h-12 rounded-xl bg-cherry-600 hover:bg-cherry-700 text-base">
            Salvar endereço
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
