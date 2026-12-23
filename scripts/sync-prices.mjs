// Roda antes de cada build: copia a aba "Precos" da planilha para src/data/fallback-prices.json,
// que o site usa quando não consegue ler a planilha. Se falhar, mantém a última cópia e o build segue.
import { readFileSync, writeFileSync } from "node:fs"
import { google } from "googleapis"

const FILE = new URL("../src/data/fallback-prices.json", import.meta.url)

try {
  process.loadEnvFile() // .env local; na Vercel as variáveis já existem
} catch {}

try {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  })
  const res = await google.sheets({ version: "v4", auth }).spreadsheets.values.get(
    {
      spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID,
      range: "Precos!A2:D",
      valueRenderOption: "UNFORMATTED_VALUE",
    },
    { timeout: 15000 },
  )
  const prices = JSON.parse(readFileSync(FILE, "utf8"))
  let count = 0
  for (const [, , value, key] of res.data.values ?? []) {
    // Célula vazia ou texto: mantém o último preço bom
    if (!key || typeof value !== "number" || value < 0) continue
    prices[String(key).trim()] = value
    count++
  }
  writeFileSync(FILE, JSON.stringify(prices, null, 2) + "\n")
  console.log(`Preços de reserva: ${count} copiados da planilha.`)
} catch (error) {
  console.warn("Preços de reserva: planilha indisponível, mantendo a última cópia.", error.message)
}
