import type { MetadataRoute } from "next";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { opsRepo } from "@/server/repositories/ops.repo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureSeeded();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [packages, articles] = await Promise.all([
    packagesRepo.listAll({ activeOnly: true }),
    opsRepo.getArticles(),
  ]);

  const staticPairs: Array<[string, string]> = [
    ["/id", "/en"],
    ["/id/paket", "/en/packages"],
    ["/id/paket/umroh", "/en/packages/umrah"],
    ["/id/paket/haji", "/en/packages/hajj"],
    ["/id/paket/tour-halal", "/en/packages/halal-tour"],
    ["/id/bandingkan", "/en/compare"],
    ["/id/jadwal-keberangkatan", "/en/departures"],
    ["/id/tabungan-umroh", "/en/umrah-savings"],
    ["/id/manasik", "/en/manasik"],
    ["/id/tentang", "/en/about"],
    ["/id/testimoni", "/en/testimonials"],
    ["/id/galeri", "/en/gallery"],
    ["/id/artikel", "/en/articles"],
    ["/id/faq", "/en/faq"],
    ["/id/kontak", "/en/contact"],
    ["/id/cek-booking", "/en/check-booking"],
    ["/id/kebijakan-privasi", "/en/privacy"],
    ["/id/syarat-ketentuan", "/en/terms"],
    ["/id/kebijakan-pembatalan", "/en/cancellation-policy"],
  ];

  const entries: MetadataRoute.Sitemap = [];
  const now = new Date();

  for (const [idPath, enPath] of staticPairs) {
    entries.push({
      url: `${siteUrl}${idPath}`,
      lastModified: now,
      alternates: { languages: { "id-ID": `${siteUrl}${idPath}`, en: `${siteUrl}${enPath}` } },
    });
    entries.push({
      url: `${siteUrl}${enPath}`,
      lastModified: now,
      alternates: { languages: { "id-ID": `${siteUrl}${idPath}`, en: `${siteUrl}${enPath}` } },
    });
  }

  for (const pkg of packages) {
    const idUrl = `${siteUrl}/id/paket/${pkg.slug}`;
    const enUrl = `${siteUrl}/en/packages/${pkg.slug}`;
    entries.push({
      url: idUrl,
      lastModified: new Date(pkg.updatedAt),
      alternates: { languages: { "id-ID": idUrl, en: enUrl } },
    });
    entries.push({
      url: enUrl,
      lastModified: new Date(pkg.updatedAt),
      alternates: { languages: { "id-ID": idUrl, en: enUrl } },
    });
  }

  for (const art of articles) {
    const idUrl = `${siteUrl}/id/artikel/${art.slug}`;
    const enUrl = `${siteUrl}/en/articles/${art.slug}`;
    entries.push({
      url: idUrl,
      lastModified: new Date(art.publishedAt),
      alternates: { languages: { "id-ID": idUrl, en: enUrl } },
    });
    entries.push({
      url: enUrl,
      lastModified: new Date(art.publishedAt),
      alternates: { languages: { "id-ID": idUrl, en: enUrl } },
    });
  }

  return entries;
}
