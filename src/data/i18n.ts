import type { Lang } from "../context/LangContext";
import * as base from "./profile";
import type { Project } from "./profile";
import enJson from "../i18n/en.json";
import ruJson from "../i18n/ru.json";
import koJson from "../i18n/ko.json";

type Dict = typeof enJson;
type ProjectText = Omit<Partial<Project>, "parts"> & { parts?: { label: string; highlights: string[] }[] };
const dicts: Record<Lang, Dict> = { en: enJson, ru: ruJson, ko: koJson };

const localize = (p: Project, d: Dict): Project => {
  const t = (d.projects as Record<string, ProjectText>)[p.id];
  if (!t) return p;
  const { parts, ...rest } = t;
  return { ...p, ...rest, parts: p.parts?.map((part, i) => ({ ...part, ...parts?.[i] })) };
};

export const ui = { en: enJson.ui, ru: ruJson.ui, ko: koJson.ui };

export const content = (lang: Lang) => {
  const d = dicts[lang];
  return {
    profile: base.profile,
    experience: base.experience.map((p) => localize(p, d)),
    openSource: base.openSource.map((p) => localize(p, d)),
    collaborations: base.collaborations.map((p) => localize(p, d)),
    article: { ...base.article, ...d.article },
    research: base.research.map((r, i) => ({ ...r, ...d.research[i] })),
    internships: base.internships.map((r, i) => ({ ...r, ...d.internships[i] })),
    education: {
      ...base.education,
      ...d.education,
      notes: base.education.notes.map((n, i) => ({ ...n, text: d.education.notes[i] })),
    },
    skills: d.skills,
    ui: d.ui,
  };
};
