// Dados da loja usados no site e no que o Google lê. Trocou de endereço ou domínio? Mude só aqui.
export const SITE_URL = "https://maosdefadacake.vercel.app"
export const STORE_NAME = "Mãos de Fada Cakes"
export const DELIVERY_FEE = 20
export const STREET = "R. Barão de Melgaço, 773 - Universitário"
export const ADDRESS = `${STREET}, Corumbá - MS`

// Dados estruturados (schema.org) para o Google entender que é uma confeitaria local
export const STORE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Bakery",
  name: STORE_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/bolo-andar-1.jpeg`,
  logo: `${SITE_URL}/logo-retro.png`,
  telephone: "+55 67 99618-4308",
  priceRange: "$$",
  address: {
    "@type": "PostalAddress",
    streetAddress: STREET,
    addressLocality: "Corumbá",
    addressRegion: "MS",
    addressCountry: "BR",
  },
  areaServed: "Corumbá - MS",
  sameAs: ["https://www.instagram.com/maosdefadacakes/", "https://www.tiktok.com/@maosdefadacakes"],
}
