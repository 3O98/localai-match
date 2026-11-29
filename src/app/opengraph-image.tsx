import { ImageResponse } from "next/og";

export const alt = "LocalAI Match — Hardware-Aware Local LLM Finder & Comparator";
export const size = {
  width: 1200,
  height: 630,
};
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
          backgroundColor: "#09090b",
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(79, 70, 229, 0.28) 0%, rgba(9, 9, 11, 0) 55%), radial-gradient(circle at 85% 80%, rgba(6, 182, 212, 0.18) 0%, rgba(9, 9, 11, 0) 50%)",
          padding: "56px",
          fontFamily: "sans-serif",
          color: "#f4f4f5",
        }}
      >
        {/* Outer framed card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            borderRadius: "28px",
            border: "1.5px solid rgba(99, 102, 241, 0.35)",
            backgroundColor: "rgba(17, 17, 20, 0.88)",
            padding: "52px 56px",
          }}
        >
          {/* Top badge row */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "18px",
              }}
            >
              {/* Stylized AI Chip Badge */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "68px",
                  height: "68px",
                  borderRadius: "18px",
                  backgroundColor: "rgba(79, 70, 229, 0.16)",
                  border: "1.5px solid rgba(99, 102, 241, 0.5)",
                }}
              >
                <svg
                  width="40"
                  height="40"
                  viewBox="0 0 64 64"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect
                    x="20"
                    y="20"
                    width="24"
                    height="24"
                    rx="5"
                    stroke="#818cf8"
                    strokeWidth="3.5"
                    fill="#111114"
                  />
                  <rect
                    x="27"
                    y="27"
                    width="10"
                    height="10"
                    rx="2"
                    fill="#22d3ee"
                  />
                  <path
                    d="M24 12v8M32 12v8M40 12v8M24 44v8M32 44v8M40 44v8M12 24h8M12 32h8M12 40h8M44 24h8M44 32h8M44 40h8"
                    stroke="#818cf8"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 18px",
                  borderRadius: "9999px",
                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  color: "#6ee7b7",
                  fontSize: "20px",
                  fontWeight: 600,
                }}
              >
                Open-Weight Model Fit Engine
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "20px",
                color: "#71717a",
                fontWeight: 500,
              }}
            >
              localai-match.vercel.app
            </div>
          </div>

          {/* Main Title & Subtitle */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "76px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#ffffff",
                lineHeight: 1.05,
              }}
            >
              LocalAI Match
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "32px",
                fontWeight: 500,
                color: "#a1a1aa",
                lineHeight: 1.3,
              }}
            >
              Hardware-Aware Local LLM Finder &amp; Comparator
            </div>
          </div>

          {/* 3 Feature Pill Tags */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 22px",
                borderRadius: "12px",
                backgroundColor: "rgba(79, 70, 229, 0.16)",
                border: "1px solid rgba(129, 140, 248, 0.4)",
                color: "#c7d2fe",
                fontSize: "21px",
                fontWeight: 600,
              }}
            >
              Real-Time VRAM &amp; KV Math
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 22px",
                borderRadius: "12px",
                backgroundColor: "rgba(217, 70, 239, 0.14)",
                border: "1px solid rgba(232, 121, 249, 0.4)",
                color: "#f5d0fe",
                fontSize: "21px",
                fontWeight: 600,
              }}
            >
              GGUF &amp; Uncensored Sync
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 22px",
                borderRadius: "12px",
                backgroundColor: "rgba(6, 182, 212, 0.14)",
                border: "1px solid rgba(34, 211, 238, 0.4)",
                color: "#a5f3fc",
                fontSize: "21px",
                fontWeight: 600,
              }}
            >
              Ollama · llama.cpp · LM Studio
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
