import { ImageResponse } from "next/og";

export const alt = "Parakh — inspection notes for Indian handicrafts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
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
        <div style={{ fontSize: 42, fontWeight: 600 }}>Parakh</div>
        <div style={{ width: 120, height: 2, background: "#2B4A6B" }} />
        <div style={{ fontSize: 22, color: "#2B4A6B", fontFamily: "sans-serif" }}>
          Inspection notes
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div style={{ fontSize: 70, lineHeight: 1.05, maxWidth: 900 }}>
          Photograph the details a mill can copy.
        </div>
        <div
          style={{
            fontSize: 28,
            lineHeight: 1.4,
            color: "#46505A",
            fontFamily: "sans-serif",
            maxWidth: 800,
          }}
        >
          Visible evidence, verified reference pieces, and a written limit.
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
        <div>Indian handicrafts</div>
        <div>GI records · reference pieces · inspection notes</div>
      </div>
    </div>,
    size,
  );
}
