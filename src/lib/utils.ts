import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// "+55 67996184308" -> "(67) 99618-4308"; formata enquanto a pessoa digita
export function formatPhone(value: string) {
  let d = value.replace(/\D/g, "")
  if (d.startsWith("55") && (value.trim().startsWith("+") || d.length === 13)) d = d.slice(2)
  d = d.slice(0, 11)
  if (d.length <= 2) return d
  const split = d.length === 11 ? 7 : 6
  const rest = d.slice(split)
  return `(${d.slice(0, 2)}) ${d.slice(2, split)}${rest && `-${rest}`}`
}
