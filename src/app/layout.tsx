import type { Metadata } from "next";
import "./globals.css";

const SITE_TITLE = "LocalAI Match — Find the Best Local AI for Your PC";
const SOCIAL_DESCRIPTION =
  "Pick your GPU specs to find the smartest local GGUF & Ollama models your PC can run.";

export const metadata: Metadata = {
  metadataBase: new URL("https://localai-match.vercel.app"),
  title: SITE_TITLE,
  description:
    "Match your GPU VRAM and RAM to the best local GGUF and Ollama models with real-time speed estimates, quantization picks, and one-click commands.",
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
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
    type: "website",
    siteName: "LocalAI Match",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SOCIAL_DESCRIPTION,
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
