import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://localai-match.vercel.app"),
  title: "LocalAI Match — Hardware-Aware Local LLM Finder & Comparator",
  description:
    "Find the smartest open-weight local AI model your PC or Mac can run. Calculates exact VRAM, quantization (Q8_0 to IQ3_XS), KV cache headroom, MoE decode speeds, and syncs live Hugging Face GGUF releases.",
  keywords: [
    "Local LLM",
    "VRAM Calculator",
    "Ollama",
    "llama.cpp",
    "LM Studio",
    "GGUF",
    "Qwen",
    "DeepSeek",
    "Gemma",
    "Open-Weight AI",
    "Model Comparator",
  ],
  openGraph: {
    title: "LocalAI Match — Hardware-Aware Local LLM Finder & Comparator",
    description:
      "Compare top open-weight local AI models with real-time Hugging Face GGUF updates, exact VRAM & KV cache fit math, and one-click Ollama / llama.cpp commands.",
    type: "website",
    siteName: "LocalAI Match",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "LocalAI Match — Hardware-Aware Local LLM Finder & Comparator",
    description:
      "Pick your GPU/Mac hardware and workload to find the fastest, smartest local LLM your rig can run.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-zinc-50 font-sans text-zinc-900 antialiased transition-colors duration-200 selection:bg-indigo-500/25 selection:text-indigo-900 dark:bg-[#09090b] dark:text-zinc-100 dark:selection:bg-indigo-500/30 dark:selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
