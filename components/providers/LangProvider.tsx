"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { isLang, translate, type Lang } from "@/lib/i18n";

type LangCtx = { lang: Lang; setLang: (l: Lang) => void; t: (en: string, hi: string) => string };

const Ctx = createContext<LangCtx>({ lang: "en", setLang: () => {}, t: (en) => en });

const KEY = "backtrack.lang";
const EVENT = "backtrack:lang";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
function getSnapshot(): Lang {
  const v = localStorage.getItem(KEY);
  return isLang(v) ? v : "en";
}
function getServerSnapshot(): Lang {
  return "en";
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(KEY, l);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const t = useCallback((en: string, hi: string) => translate(lang, en, hi), [lang]);

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
