import { ImageResponse } from "next/og";
import { ensureSeeded } from "@/server/repositories/ensure-seeded";
import { packagesRepo } from "@/server/repositories/packages.repo";
import { formatIdr, formatUsd } from "@/lib/money";

export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "";
  const locale = searchParams.get("locale") === "en" ? "en" : "id";

  const pkg = slug ? await packagesRepo.findBySlug(slug) : null;
  const title = pkg
    ? locale === "en"
      ? pkg.title.en
      : pkg.title.id
    : "TravelLab | Umroh, Haji & Tour Halal";
  const priceLabel = pkg
    ? pkg.baseCurrency === "USD"
      ? formatUsd(pkg.pricing.quad)
      : formatIdr(pkg.pricing.quad)
    : "PPIU & PIHK Resmi";

  return new ImageResponse(
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "60px",
        background: "linear-gradient(135deg, #121E32 0%, #1D2D4A 60%, #2E4A78 100%)",
        color: "#FFFFFF",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div
          style={{
            background: "#C8952A",
            color: "#FFFFFF",
            padding: "10px 22px",
            borderRadius: "999px",
            fontSize: "24px",
            fontWeight: 700,
          }}
        >
          TravelLab
        </div>
        <div style={{ fontSize: "22px", color: "#E8B44A" }}>Umrah · Hajj · Halal Tour</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ fontSize: "56px", fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ fontSize: "34px", color: "#E8B44A", fontWeight: 700 }}>
          {locale === "en" ? "Starting from " : "Mulai dari "}
          {priceLabel}
        </div>
      </div>

      <div style={{ fontSize: "20px", color: "#CBD5E1" }}>
        PT TravelLab Wisata Nusantara · PPIU U.241/2023 · PIHK HK.089/2024
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
