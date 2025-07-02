import React, { createContext, useContext, useEffect, useState } from "react";

export const langs = ["en", "ru", "ko"] as const;
export type Lang = (typeof langs)[number];

interface LangContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

const LangContext = createContext<LangContextType | undefined>(undefined);

export const useLang = () => {
  const context = useContext(LangContext);
  if (!context) throw new Error("useLang must be used within a LangProvider");
  return context;
};

const initialLang = (): Lang => {
  const q = new URLSearchParams(window.location.search).get("lang");
  return langs.find((l) => l === q) ?? "en";
};

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
};
