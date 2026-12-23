// node --test scripts/briefing.test.mjs
import test from "node:test"
import assert from "node:assert/strict"
import { buildBriefing } from "./briefing.mjs"

const row = (id, date, { status = "Novo", name = "", phone = "", type = "Retirada", product = "Bolo Redondo" } = {}) => [
  id, "", status, type, date, "15:00", product, "1", "Escolha o Tamanho: 17cm (13 a 15 Fatias) | Topper: Sem Topper",
  "", "120", "120", "", "", type === "Entrega" ? "Centro" : "", "", "120", name, phone,
]
const monday = Date.UTC(2026, 11, 21)

test("semana, nome, repetidos, cancelados e avaliação", () => {
  const ana = { name: "Ana Souza", phone: "(67) 99999-0000" }
  const out = buildBriefing(
    [
      row("A", "27/12/2026", { ...ana, type: "Entrega" }),
      row("B", "27/12/2026", { ...ana, type: "Entrega" }),
      row("C", "21/12/2026"),
      row("D", "28/12/2026", { name: "Fora" }),
      row("E", "22/12/2026", { name: "Cancelou", status: "Cancelado" }),
      row("F", "20/12/2026", { name: "Bia Lima", phone: "(67) 98888-0000" }),
      row("G", "19/12/2026", { name: "Sem Telefone" }),
      row("H", "13/12/2026", { name: "Antiga", phone: "(67) 97777-0000" }),
    ],
    monday,
  )
  assert.match(out, /2 pedidos pelo site/)
  assert.ok(out.indexOf("Seg 21/12") < out.indexOf("Dom 27/12"))
  assert.match(out, /Dom 27\/12, 15:00\* · Ana Souza\nBolo Redondo 17cm \(entrega, Centro\)/)
  assert.match(out, /Enviado 2 vezes/)
  assert.match(out, /Bia Lima: https:\/\/wa\.me\/5567988880000\?text=Oi%2C%20Bia!/)
  assert.doesNotMatch(out, /Fora|Cancelou|Sem Telefone|Antiga/)
})

test("semana vazia e data ilegível", () => {
  assert.match(buildBriefing([], monday), /Nenhum pedido/)
  assert.match(buildBriefing([row("A", "amanhã")], monday), /1 pedido\(s\) com data/)
})
