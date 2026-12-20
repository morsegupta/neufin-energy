// In-page router used only for the artifact preview build. Mirrors the bits of
// next/navigation the app uses, backed by memory instead of the URL.
import { useMemo, useSyncExternalStore } from "react";

type Loc = { path: string; search: string };
let loc: Loc = { path: "/", search: "" };
const stack: Loc[] = [];
const listeners = new Set<() => void>();
let matcher: (path: string) => Record<string, string> = () => ({});

export function setMatcher(fn: (path: string) => Record<string, string>) { matcher = fn; }
function parse(url: string): Loc {
  const [p, q = ""] = url.split("?");
  return { path: (p.split("#")[0] || "/").replace(/\/$/, "") || "/", search: q };
}
export function navigate(url: string, replace = false, scroll = true) {
  const next = parse(url);
  if (!replace) stack.push(loc);
  loc = next;
  listeners.forEach((l) => l());
  if (scroll) window.scrollTo(0, 0);
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const get = () => loc;
export function useLocation() { return useSyncExternalStore(subscribe, get, get); }
export function useRouter() {
  return {
    push: (u: string, o?: { scroll?: boolean }) => navigate(u, false, o?.scroll !== false),
    replace: (u: string, o?: { scroll?: boolean }) => navigate(u, true, o?.scroll !== false),
    back: () => { const p = stack.pop(); if (p) { loc = p; listeners.forEach((l) => l()); } },
    forward: () => {}, refresh: () => {}, prefetch: () => {},
  };
}
export function usePathname() { return useLocation().path; }
export function useSearchParams() { const s = useLocation().search; return useMemo(() => new URLSearchParams(s), [s]); }
export function useParams<T = Record<string, string>>() { const p = useLocation().path; return useMemo(() => matcher(p), [p]) as T; }
export function redirect(u: string) { navigate(u, true); }
export function notFound() { navigate("/home", true); }
