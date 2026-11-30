import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column",
        justifyContent: "center", padding: "76px 88px", position: "relative",
        overflow: "hidden", background: "#111518", color: "#f1f0e9",
        fontFamily: "Arial, sans-serif",
      }}>
        <div style={{
          position: "absolute", right: -120, top: -190, width: 560, height: 560,
          borderRadius: 280, border: "1px solid rgba(102,198,167,.16)",
        }} />
        <div style={{
          position: "absolute", right: 12, bottom: -240, width: 520, height: 520,
          borderRadius: 260, background: "rgba(102,198,167,.08)",
        }} />
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{
            width: 76, height: 76, display: "flex", alignItems: "center",
            justifyContent: "center", borderRadius: 18, border: "2px solid #66c6a7",
            color: "#66c6a7", fontSize: 50, fontWeight: 800,
          }}>A</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: 1 }}>AiAN Studio</div>
        </div>
        <div style={{
          display: "flex", flexDirection: "column", marginTop: 54,
          fontSize: 72, lineHeight: 1.05, fontWeight: 750, maxWidth: 920,
          letterSpacing: -2,
        }}>
          A workspace for every chapter.
        </div>
        <div style={{
          display: "flex", marginTop: 28, fontSize: 26, lineHeight: 1.45,
          color: "#a4b0ae", maxWidth: 860,
        }}>
          Korean OCR, translation, artwork cleanup and typesetting — in one focused desktop studio.
        </div>
        <div style={{
          display: "flex", gap: 18, alignItems: "center", marginTop: 38,
          fontSize: 18, color: "#66c6a7", letterSpacing: 2,
        }}>
          <span>LOCAL-FIRST</span><span style={{color:"#53605d"}}>·</span>
          <span>MANHWA</span><span style={{color:"#53605d"}}>·</span>
          <span>OPEN SOURCE</span>
        </div>
      </div>
    ),
    size,
  );
}
