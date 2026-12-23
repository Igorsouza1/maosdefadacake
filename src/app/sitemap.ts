import type { MetadataRoute } from "next"
import { products } from "@/data/products"
import { SITE_URL } from "@/data/store"

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, priority: 1 },
    { url: `${SITE_URL}/precos`, priority: 0.9 },
    ...products.map((p) => ({ url: `${SITE_URL}/product/${p.id}`, priority: 0.8 })),
  ]
}
