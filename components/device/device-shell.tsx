"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { FRAME_BREAKPOINT } from "./frame-guard";

const W = 390;
const H = 844;
const BEZEL = 13;
const STORAGE_KEY = "neufin-ies-demo";

function safeScreen(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

function useClock() {
  const [t, setT] = useState("9:41");
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setT(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`);
    };
    tick();
    const id = setInterval(tick, 30_000);
    return () => clearInterval(id);
  }, []);
  return t;
}

function useScale() {
  const [s, setS] = useState(1);
  useEffect(() => {
    const fit = () => setS(Math.min(1, (window.innerHeight - 24) / (H + 2 * BEZEL + 110), (window.innerWidth - 24) / (W + 2 * BEZEL + 40)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return s;
}

/** The demo shown inside an iPhone frame, with a Reset demo control outside the phone. */
export function DeviceShell({ initialScreen }: { initialScreen: string | null }) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const [src] = useState(() => safeScreen(initialScreen));
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const clock = useClock();
  const scale = useScale();

  useEffect(() => {
    // Keep the address bar clean once the frame has loaded its screen.
    if (initialScreen) window.history.replaceState(null, "", "/");
  }, [initialScreen]);

  function reset() {
    const win = iframe.current?.contentWindow as (Window & { __neufinResetDemo?: () => void }) | null | undefined;
    try {
      win?.__neufinResetDemo?.();
    } catch {
      /* frame not ready */
    }
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage unavailable */
    }
    if (iframe.current) iframe.current.src = "/welcome";
    setConfirming(false);
    setDone(true);
    setTimeout(() => setDone(false), 2500);
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center overflow-hidden bg-[radial-gradient(1200px_700px_at_50%_0%,#eaf2ff_0%,#f1f3f7_55%,#e6e9ef_100%)]">
      <div className="flex flex-col items-center" style={{ transform: `scale(${scale})`, transformOrigin: "center center" }}>
        <div
          role="group"
          aria-label="iPhone preview of the Neufin Energy app"
          className="relative rounded-[68px] bg-[#0d0f14]"
          style={{
            width: W + 2 * BEZEL,
            height: H + 2 * BEZEL,
            padding: BEZEL,
            boxShadow: "0 0 0 2px #3a3f4a, 0 0 0 5px #1a1d24, 0 40px 80px -20px rgba(23,32,51,.45), 0 18px 36px -18px rgba(23,32,51,.35)",
          }}
        >
          {[
            { side: "left", top: 150, h: 34 },
            { side: "left", top: 210, h: 64 },
            { side: "left", top: 286, h: 64 },
            { side: "right", top: 236, h: 100 },
          ].map((b, i) => (
            <span key={i} aria-hidden className="absolute w-[5px] rounded-[3px] bg-[#2a2e37]" style={{ [b.side]: -7, top: b.top, height: b.h }} />
          ))}
          <div className="relative h-full w-full overflow-hidden rounded-[55px] bg-canvas">
            <div aria-hidden className="absolute inset-x-0 top-0 z-[2] flex h-[54px] items-center justify-between bg-canvas pl-10 pr-[30px] pt-1.5 text-[16px] font-semibold text-ink">
              <span className="tabular">{clock}</span>
              <span className="flex items-center gap-1.5">
                <svg width="18" height="12" viewBox="0 0 18 12">
                  <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" />
                  <rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" />
                  <rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" />
                  <rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" />
                </svg>
                <svg width="16" height="12" viewBox="0 0 16 12">
                  <path d="M8 11.5 10.6 8.6a3.7 3.7 0 0 0-5.2 0L8 11.5Zm-4.4-4.8a6.3 6.3 0 0 1 8.8 0l1.7-1.8a8.8 8.8 0 0 0-12.2 0l1.7 1.8ZM.2 3.2a11.3 11.3 0 0 1 15.6 0L16 3 14.3 1.2a13.8 13.8 0 0 0-12.6 0L0 3l.2.2Z" fill="currentColor" />
                </svg>
                <svg width="27" height="13" viewBox="0 0 27 13">
                  <rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="currentColor" opacity=".4" />
                  <rect x="2" y="2" width="18" height="9" rx="2" fill="currentColor" />
                  <rect x="25" y="4.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".45" />
                </svg>
              </span>
            </div>
            <span aria-hidden className="absolute left-1/2 top-[11px] z-[3] h-9 w-[124px] -translate-x-1/2 rounded-[20px] bg-black" />
            <iframe
              ref={iframe}
              src={src}
              title="Neufin Energy Intelligence app (demo)"
              className="absolute left-0 top-[54px] w-full border-0 bg-canvas"
              style={{ height: "calc(100% - 54px)" }}
            />
            <span aria-hidden className="pointer-events-none absolute bottom-2 left-1/2 z-[3] h-[5px] w-[134px] -translate-x-1/2 rounded-[3px] bg-ink/85" />
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <p className="text-[13px] leading-relaxed text-ink-2">
            <span className="font-semibold text-ink">Neufin Energy Intelligence</span> · interactive demo
            <br />
            Simulated IES exchange · illustrative data
          </p>
          {confirming ? (
            <div role="alertdialog" aria-label="Reset the demo?" className="flex items-center gap-2 rounded-full bg-card px-2 py-1.5 shadow-[var(--shadow-card)]">
              <span className="pl-2 text-[13px] text-ink">Clear all demo data?</span>
              <button type="button" onClick={() => setConfirming(false)} className="h-9 rounded-full px-3 text-[13px] font-medium text-ink-2 hover:bg-surface">
                Cancel
              </button>
              <button type="button" onClick={reset} className="h-9 rounded-full bg-danger-soft px-3.5 text-[13px] font-medium text-danger-ink hover:bg-[#fbdfe1]">
                Reset
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-[13px] font-medium text-ink shadow-[var(--shadow-card)] hover:bg-surface"
            >
              <RotateCcw className="size-4 text-danger-ink" aria-hidden />
              Reset demo
            </button>
          )}
          <p aria-live="polite" className="h-4 text-[12px] text-success-ink">
            {done ? "Demo reset — starting fresh." : ""}
          </p>
        </div>
      </div>
    </div>
  );
}

export function shouldShowFrame(): boolean {
  if (window.self !== window.top) return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("frame") === "1") return true;
  if (navigator.webdriver) return false;
  return window.innerWidth > FRAME_BREAKPOINT;
}
