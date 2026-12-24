import type { MetadataRoute } from "next";
import { buildPublicSitemap } from "../lib/publicSitemap";

export default function sitemap(): MetadataRoute.Sitemap {
  return buildPublicSitemap();
}
