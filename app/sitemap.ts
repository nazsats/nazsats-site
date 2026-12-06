import type { MetadataRoute } from "next";
import { company } from "../lib/company";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/services", "/work", "/about", "/contact", "/careers"].map((path) => ({
    url: new URL(path, company.url).toString(),
  }));
}
