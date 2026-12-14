"use client";

import { Languages } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type Language = "en" | "hi";

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement?: new (
          options: Record<string, unknown>,
          elementId: string,
        ) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
    __vvTranslatorBootstrapped?: boolean;
  }
}

const SCRIPT_ID = "vv-google-translate-script";
const ELEMENT_ID = "google_translate_element";
const CHANGE_EVENT = "vvps-language-change";
// Preserve a deliberate selection during client-side navigation only.
let selected: Language = "en";
let retry: number | undefined;

function clearTranslationCookie() {
  const host = location.hostname;
  for (const scope of ["", ";domain=" + host, ";domain=" + host.replace(/^www[.]/, "")]) {
    document.cookie = "googtrans=;path=/;max-age=0;SameSite=Lax" + scope;
  }
}

function syncDocument() {
  document.documentElement.lang = selected;
  document.documentElement.dataset.vvLanguage = selected;
}

function ensureTranslateMount() {
  let mount = document.getElementById(ELEMENT_ID);
  if (!mount) {
    mount = document.createElement("div");
    mount.id = ELEMENT_ID;
    mount.setAttribute("aria-hidden", "true");
    mount.style.display = "none";
    document.body.appendChild(mount);
  }
  return mount;
}

function initialiseGoogleTranslator() {
  const TranslateElement = window.google?.translate?.TranslateElement;
  if (!TranslateElement) return false;

  const mount = ensureTranslateMount();

  if (mount.dataset.ready !== "true") {
    new TranslateElement(
      {
        pageLanguage: "en",
        includedLanguages: "en,hi",
        autoDisplay: false,
      },
      ELEMENT_ID,
    );
    mount.dataset.ready = "true";
  }

  window.__vvTranslatorBootstrapped = true;
  return true;
}

function requestHindi() {
  window.clearTimeout(retry);
  let attempts = 0;
  const apply = () => {
    if (selected !== "hi") return;
    initialiseGoogleTranslator();
    const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
    if (select && Array.from(select.options).some(option => option.value === "hi")) {
      select.value = "hi";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
    if (++attempts < 60) retry = window.setTimeout(apply, 150);
    else {
      document.getElementById(SCRIPT_ID)?.remove();
      selected = "en";
      clearTranslationCookie();
      syncDocument();
      window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: selected }));
      window.alert("Hindi translation could not load. Please try again.");
    }
  };
  window.googleTranslateElementInit = initialiseGoogleTranslator;
  if (!window.google?.translate?.TranslateElement && !document.getElementById(SCRIPT_ID)) {
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
    script.async = true;
    document.head.appendChild(script);
  }
  apply();
}

export function LanguageToggle({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    const sync = () => setLanguage(selected);
    window.addEventListener(CHANGE_EVENT, sync);
    syncDocument();
    if (selected === "en") clearTranslationCookie();
    const id = window.requestAnimationFrame(sync);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener(CHANGE_EVENT, sync);
    };
  }, [pathname]);

  const switchLanguage = useCallback((next: Language) => {
    selected = next;
    window.clearTimeout(retry);
    clearTranslationCookie();
    syncDocument();
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: next }));
    if (next === "hi") requestHindi();
    else {
      const select = document.querySelector<HTMLSelectElement>(".goog-te-combo");
      if (select && Array.from(select.options).some(option => option.value === "en")) {
        select.value = "en";
        select.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (document.querySelector(".translated-ltr, .translated-rtl, main font")) {
        window.location.reload();
      }
    }
  }, []);

  const nextLanguage: Language = language === "en" ? "hi" : "en";
  const label = language === "en" ? "हिंदी" : "English";

  return (
    <button
      aria-label={
        language === "en"
          ? "Translate website to Hindi"
          : "Translate website to English"
      }
      className={
        mobile
          ? "inline-flex h-11 items-center gap-1.5 rounded-full border border-brand-indigo/15 px-3 text-[0.61rem] font-bold uppercase tracking-[0.06em] text-primary transition-colors hover:border-brand-red hover:text-brand-red"
          : "inline-flex h-10 items-center gap-2 rounded-full border border-brand-indigo/15 px-3.5 text-[0.63rem] font-bold uppercase tracking-[0.08em] text-primary transition-colors hover:border-brand-red hover:text-brand-red"
      }
      data-vv-language-toggle="true"
      onClick={() => switchLanguage(nextLanguage)}
      translate="no"
      type="button"
    >
      <Languages aria-hidden="true" size={16} strokeWidth={1.8} />
      <span translate="no">{label}</span>
    </button>
  );
}
