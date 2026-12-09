"use client";

import type { Brand, SourceSignals } from "./types";

/* Browser-side calls to the toolkit API routes. */

const PASS_KEY = "sicklab.toolkit.pass";
export const getPass = () => {
  try {
    return sessionStorage.getItem(PASS_KEY) ?? "";
  } catch {
    return "";
  }
};
export const setPass = (v: string) => {
  try {
    if (v) sessionStorage.setItem(PASS_KEY, v);
    else sessionStorage.removeItem(PASS_KEY);
  } catch {}
};

export class ApiError extends Error {
  constructor(
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "content-type": "application/json", "x-toolkit-key": getPass(), ...init?.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, data.code);
  return data as T;
}

export type AiStatus = { enabled: boolean; model: string | null; locked: boolean; ok: boolean };
export const aiStatus = () => call<AiStatus>("/api/toolkit/ai");

/** Strip images before sending a brand to the server — the copywriter doesn't need them. */
export const textBrand = (b: Brand) => ({ ...b, logo: null, image: null });

export const ai = <T>(body: Record<string, unknown>) => call<T>("/api/toolkit/ai", { method: "POST", body: JSON.stringify(body) });

export const readSite = (url: string) => call<SourceSignals>(`/api/toolkit/site?url=${encodeURIComponent(url)}`);
