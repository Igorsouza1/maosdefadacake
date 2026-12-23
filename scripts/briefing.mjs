// Briefing semanal da boleira. Uso: npm run briefing            (semana que começa na próxima segunda)
//                                   npm run briefing 21/12/2026  (semana que contém essa data)
// Só lê a planilha e escreve a mensagem na tela; não envia nada.
import { google } from "googleapis"
import { pathToFileURL } from "node:url"

const REVIEW_LINK = "https://search.google.com/local/writereview?placeid=ChIJuQrOFAALh5MR9YI_beb46fE"
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]
const DAY = 86400000

// Datas em UTC à meia-noite: só o dia importa, sem fuso atrapalhando
const parseDate = (text) => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(text ?? "").trim())
  return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : null
}
const dayMonth = (t) => new Date(t).toISOString().slice(5, 10).split("-").reverse().join("/")
const mondayOf = (t) => t - ((new Date(t).getUTCDay() + 6) % 7) * DAY

function describeItem([, , , , , , product, quantity, customizations]) {
  const option = (label) => new RegExp(`${label}: ([^|(]+)`).exec(customizations ?? "")?.[1].trim()
  const size = option("Escolha o Tamanho")
  const candies = option("Quantidade")
  const flavor = option("Escolha os Sabores")
  if (candies) return `${Number(quantity) > 1 ? `${quantity}x ` : ""}${candies.toLowerCase()}${flavor ? ` de ${flavor}` : ""}`
  return `${Number(quantity) > 1 ? `${quantity}x ` : ""}${product}${size ? ` ${size}` : ""}`
}

// Linhas da aba de pedidos (sem cabeçalho) -> pedidos, juntando itens e envios repetidos
export function groupOrders(rows) {
  const byId = new Map()
  for (const row of rows) {
    if (!row[0]) continue
    if (!byId.has(row[0])) byId.set(row[0], [])
    byId.get(row[0]).push(row)
  }
  const orders = new Map()
  for (const items of byId.values()) {
    const first = items[0]
    const status = String(first[2] ?? "").trim().toLowerCase()
    if (status.startsWith("cancelad")) continue // funciona se ela marcar, mas não depende disso
    const phone = String(first[18] ?? "").replace(/\D/g, "")
    const name = String(first[17] ?? "").trim()
    // Mesmo cliente, dia e itens = mesmo pedido enviado de novo
    const key = JSON.stringify([phone, first[4], items.map((i) => [i[6], i[7], i[8], i[9]])])
    const previous = orders.get(key)
    orders.set(key, {
      date: parseDate(first[4]),
      time: String(first[5] ?? "").slice(0, 5),
      delivery: first[3] === "Entrega",
      neighborhood: String(first[14] ?? "").trim(),
      items: items.map(describeItem),
      name,
      phone: phone.length === 10 || phone.length === 11 ? phone : "",
      sent: (previous?.sent ?? 0) + 1,
    })
  }
  return [...orders.values()]
}

export function buildBriefing(rows, monday) {
  const orders = groupOrders(rows)
  const between = (from, to) =>
    orders
      .filter((o) => o.date !== null && o.date >= from && o.date <= to)
      .sort((a, b) => a.date - b.date || a.time.localeCompare(b.time))
  const week = between(monday, monday + 6 * DAY)
  const lines = [`*Sua semana (${dayMonth(monday)} a ${dayMonth(monday + 6 * DAY)})*`]

  if (week.length === 0) lines.push("Nenhum pedido pelo site até agora.")
  else lines.push(`${week.length} ${week.length === 1 ? "pedido" : "pedidos"} pelo site:`, "")

  for (const o of week) {
    const where = o.delivery ? `entrega${o.neighborhood ? `, ${o.neighborhood}` : ""}` : "retirada"
    lines.push(`*${WEEKDAYS[new Date(o.date).getUTCDay()]} ${dayMonth(o.date)}, ${o.time}*${o.name ? ` · ${o.name}` : ""}`)
    lines.push(`${o.items.join(" + ")} (${where})`)
    if (o.phone) lines.push(`https://wa.me/55${o.phone}`)
    if (o.sent > 1) lines.push(`_Enviado ${o.sent} vezes pelo site, parece ser o mesmo pedido._`)
    lines.push("")
  }
  if (week.length > 0) lines.push("Se algum não chegou no seu WhatsApp, confirme com o cliente antes de preparar.")

  const unreadable = orders.filter((o) => o.date === null).length
  if (unreadable > 0) lines.push(`Atenção: ${unreadable} pedido(s) com data que não consegui ler. Confira na planilha.`)

  // Quem recebeu na semana que está terminando; uma vez por telefone
  const customers = new Map()
  for (const o of between(monday - 7 * DAY, monday - DAY)) if (o.phone) customers.set(o.phone, o)
  if (customers.size > 0) {
    lines.push("", "*Pedir avaliação no Google*", "Toque no link e envie (pule se o pedido foi cancelado):")
    for (const { name, phone } of customers.values()) {
      const text =
        `Oi${name ? `, ${name.split(/\s+/)[0]}` : ""}! Obrigada por comprar com a Mãos de Fada 💛 ` +
        `O que você achou do pedido? Se puder, conta pra gente no Google, ajuda muito: ${REVIEW_LINK}`
      lines.push("", `${name || phone}: https://wa.me/55${phone}?text=${encodeURIComponent(text)}`)
    }
  }
  return lines.join("\n")
}

async function main() {
  try {
    process.loadEnvFile()
  } catch {}
  const today = parseDate(new Date().toLocaleDateString("pt-BR", { timeZone: "America/Campo_Grande" }))
  const wanted = process.argv[2] ? parseDate(process.argv[2]) : today + 7 * DAY
  if (wanted === null) throw new Error("Data inválida. Use dd/mm/aaaa.")

  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  })
  const res = await google.sheets({ version: "v4", auth }).spreadsheets.values.get(
    { spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID, range: "A2:S" }, // 1ª aba
    { timeout: 15000 },
  )
  console.log(buildBriefing(res.data.values ?? [], mondayOf(wanted)))
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main()
