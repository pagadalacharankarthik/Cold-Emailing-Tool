import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#FAF7F2",
          color: "#14161F",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              backgroundColor: "#0F7B6C",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            FR
          </div>
          <span style={{ fontSize: "24px", fontWeight: 600 }}>
            FounderReach India
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: "60px",
              fontWeight: 700,
              lineHeight: 1.1,
            }}
          >
            <span>Reach Indian startup founders with&nbsp;</span>
            <span style={{ color: "#0F7B6C" }}>real overlaps.</span>
          </div>
          <div style={{ fontSize: "26px", color: "#5B6070", maxWidth: "880px" }}>
            Parse your CV in your browser, rank founders by verified facts,
            write concise outreach, and track every reply.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: "24px",
            fontSize: "18px",
            color: "#5B6070",
          }}
        >
          <span>Fact-Locked Matching</span>
          <span>·</span>
          <span>Client-Side PDF Parsing</span>
          <span>·</span>
          <span>Send From Your Own Mail</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
