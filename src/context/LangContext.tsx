import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "en" | "ru";

interface LangContextType {
  lang: Lang;
  toggleLang: () => void;
}

const LangContext = createContext<LangContextType | undefined>(undefined);

export const useLang = () => {
  const context = useContext(LangContext);
  if (!context) throw new Error("useLang must be used within a LangProvider");
  return context;
};

const initialLang = (): Lang =>
  new URLSearchParams(window.location.search).get("lang") === "ru" ? "ru" : "en";

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLang] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleLang = () => setLang(lang === "en" ? "ru" : "en");

  return <LangContext.Provider value={{ lang, toggleLang }}>{children}</LangContext.Provider>;
};
