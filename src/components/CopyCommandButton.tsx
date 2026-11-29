"use client";

import { useEffect, useState } from "react";
import { Check, Copy, HelpCircle, Terminal, X } from "lucide-react";
import { BackendType, ModelRunCommands } from "@/types/models";

interface CopyCommandButtonProps {
  label: string;
  command: string;
  highlight?: boolean;
}

export function CopyCommandButton({
  label,
  command,
  highlight = false,
}: CopyCommandButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = command;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div
      className={`group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 font-mono text-xs transition-colors ${
        highlight
          ? "border-indigo-500/40 bg-indigo-50 text-zinc-900 dark:bg-indigo-950/20 dark:text-zinc-200"
          : "border-zinc-200 bg-zinc-50 text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950/80 dark:text-zinc-300 dark:hover:border-zinc-700"
      }`}
    >
      <div className="flex min-w-0 items-center gap-2">
        <Terminal className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
        <span className="shrink-0 rounded bg-zinc-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-700 dark:bg-zinc-800/90 dark:text-zinc-400">
          {label}
        </span>
        <code
          className="truncate text-[11px] text-zinc-900 dark:text-zinc-200"
          title={command}
        >
          {command}
        </code>
      </div>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy ${label} command`}
        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-zinc-300 bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-white"
      >
        {copied ? (
          <>
            <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
            <span className="text-emerald-600 dark:text-emerald-400">
              Copied
            </span>
          </>
        ) : (
          <>
            <Copy className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

type CommandTab = "ollama" | "llamaCpp" | "lmStudio";

interface UnifiedRunCommandBoxProps {
  runCommands: ModelRunCommands;
  preferredBackend: BackendType;
}

export function UnifiedRunCommandBox({
  runCommands,
  preferredBackend,
}: UnifiedRunCommandBoxProps) {
  const initialTab: CommandTab =
    preferredBackend === "llama_cpp"
      ? "llamaCpp"
      : preferredBackend === "lm_studio"
        ? "lmStudio"
        : "ollama";

  const [tab, setTab] = useState<CommandTab>(initialTab);
  const [copied, setCopied] = useState(false);
  const [showQuickstart, setShowQuickstart] = useState(false);

  useEffect(() => {
    setTab(
      preferredBackend === "llama_cpp"
        ? "llamaCpp"
        : preferredBackend === "lm_studio"
          ? "lmStudio"
          : "ollama"
    );
  }, [preferredBackend]);

  const activeCommand =
    tab === "ollama"
      ? runCommands.ollama
      : tab === "llamaCpp"
        ? runCommands.llamaCpp
        : runCommands.lmStudio;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = activeCommand;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <>
      <div
        data-testid="unified-command-box"
        className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 transition-colors sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/90 dark:bg-zinc-950/90"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {/* Compact Tab Switcher */}
          <div
            role="tablist"
            aria-label="Run command runtime"
            className="flex shrink-0 items-center gap-0.5 rounded-md border border-zinc-200 bg-white p-0.5 font-sans text-[11px] dark:border-zinc-800 dark:bg-zinc-900"
          >
            {(
              [
                { id: "ollama", label: "Ollama" },
                { id: "llamaCpp", label: "llama.cpp" },
                { id: "lmStudio", label: "LM Studio" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  tab === t.id
                    ? "bg-zinc-900 text-white shadow-sm dark:bg-zinc-800"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Terminal className="hidden h-3.5 w-3.5 shrink-0 text-zinc-400 sm:block dark:text-zinc-500" />
          <code
            data-testid="active-run-command"
            className="truncate font-mono text-[11px] text-zinc-900 dark:text-zinc-200"
            title={activeCommand}
          >
            {activeCommand}
          </code>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
          <button
            type="button"
            data-testid="how-to-run-btn"
            onClick={() => setShowQuickstart(true)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 transition hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            <HelpCircle className="h-3 w-3" />
            <span>How do I run this?</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy run command"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700/80 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  Copied
                </span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-zinc-500 dark:text-zinc-400" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quickstart Modal */}
      {showQuickstart && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How to run local AI models"
          data-testid="quickstart-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setShowQuickstart(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-[#111114]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-zinc-200 pb-3.5 dark:border-zinc-800">
              <div>
                <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                  How to Run This Model Locally
                </h3>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  3 easy steps—works offline with zero cloud API fees.
                </p>
              </div>
              <button
                type="button"
                data-testid="close-quickstart-btn"
                onClick={() => setShowQuickstart(false)}
                aria-label="Close modal"
                className="rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-xs text-zinc-700 dark:text-zinc-300">
              <li className="flex gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                  1
                </span>
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-white">
                    Install Ollama or LM Studio (free)
                  </div>
                  <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                    For easiest CLI chat, download{" "}
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      Ollama
                    </strong>{" "}
                    (ollama.com). Prefer a desktop GUI? Install{" "}
                    <strong className="text-zinc-800 dark:text-zinc-200">
                      LM Studio
                    </strong>{" "}
                    (lmstudio.ai).
                  </p>
                </div>
              </li>

              <li className="flex gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                  2
                </span>
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-white">
                    Open your Terminal / PowerShell and paste the command
                  </div>
                  <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                    Click <strong>Copy</strong> below, paste it into Terminal
                    (Mac/Linux) or PowerShell (Windows), and press Enter.
                  </p>
                </div>
              </li>

              <li className="flex gap-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950/70">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-mono text-[11px] font-bold text-white">
                  3
                </span>
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-white">
                    Wait for the first download, then chat offline
                  </div>
                  <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">
                    The quantized GGUF weights download once and run locally on
                    your GPU/RAM from then on.
                  </p>
                </div>
              </li>
            </ol>

            <div className="mt-4 space-y-2">
              <CopyCommandButton
                label={
                  tab === "ollama"
                    ? "Ollama"
                    : tab === "llamaCpp"
                      ? "llama.cpp"
                      : "LM Studio"
                }
                command={activeCommand}
                highlight
              />
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowQuickstart(false)}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white transition hover:bg-indigo-500"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
