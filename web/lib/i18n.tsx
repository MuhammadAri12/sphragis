"use client";

import { useSyncExternalStore, type HTMLAttributes, type ReactNode } from "react";
import { translate, type Lang } from "./i18n-core";

const KEY = "sphragis:lang";
const listeners = new Set<() => void>();

function current(): Lang {
  const saved = localStorage.getItem(KEY);
  if (saved === "id" || saved === "en") return saved;
  return navigator.language?.toLowerCase().startsWith("id") ? "id" : "en";
}

export function setLang(l: Lang) {
  localStorage.setItem(KEY, l);
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn());
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
};

/** Server selalu merender bahasa Inggris; di browser langsung diganti ke bahasa pilihan. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, current, () => "en");
}

export function useT() {
  const lang = useLang();
  return (s: string, vars?: Record<string, string | number>) => translate(lang, s, vars);
}

/** Untuk server component: <T>Record a work</T> atau <T vars={{ n: 2 }}>{"Up to {n} works"}</T>. */
export function T({ children, vars }: { children: string; vars?: Record<string, string | number> }): ReactNode {
  return useT()(children, vars);
}

/** Elemen dengan aria-label yang ikut diterjemahkan, untuk server component. */
export function Labeled({
  as: Tag,
  label,
  vars,
  ...rest
}: { as: "section" | "figure" | "ol" | "span"; label: string; vars?: Record<string, string | number> } & HTMLAttributes<HTMLElement>) {
  return <Tag aria-label={useT()(label, vars)} {...rest} />;
}
