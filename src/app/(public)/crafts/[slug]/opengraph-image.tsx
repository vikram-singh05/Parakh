import { ImageResponse } from "next/og";
import { listPublicCrafts } from "@/features/crafts/queries";

export const alt = "Parakh craft register";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const craft = (await listPublicCrafts()).find((item) => item.slug === slug);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#EEF0EB",
        color: "#17202A",
        padding: 64,
        fontFamily: "serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
        <div style={{ fontSize: 40, fontWeight: 600 }}>Parakh</div>
        <div style={{ width: 120, height: 2, background: "#2B4A6B" }} />
        <div style={{ fontSize: 22, color: "#2B4A6B", fontFamily: "sans-serif" }}>
          Craft register
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 68, lineHeight: 1.05, maxWidth: 980 }}>
          {craft?.name ?? "Craft register"}
        </div>
        <div
          style={{
            fontSize: 28,
            lineHeight: 1.4,
            color: "#46505A",
            fontFamily: "sans-serif",
            maxWidth: 900,
          }}
        >
          {craft?.summary ?? "Visible features, GI records and verified reference pieces."}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          borderTop: "2px solid #17202A",
          paddingTop: 18,
          fontSize: 20,
          color: "#46505A",
          fontFamily: "sans-serif",
        }}
      >
        <div>{craft?.category ?? "Indian handicrafts"}</div>
        <div>Inspection notes</div>
      </div>
    </div>,
    size,
  );
}
