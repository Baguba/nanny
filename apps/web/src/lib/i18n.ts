const en = {
  "nav.findCaregiver": "Find a caregiver",
  "nav.become": "Become a caregiver",
  "nav.howItWorks": "How it works",
  "nav.safety": "Safety",
  "nav.login": "Log in",
  "nav.join": "Join free",
  "hero.title": "Care you'd trust with your own family.",
  "hero.subtitle":
    "Verified nannies and housemaids across Addis Ababa. ID-checked, community-reviewed, paid securely in birr.",
  "hero.find": "Find a caregiver",
  "hero.work": "Find work as a caregiver",
  "search.cta": "Search",
  "search.anyType": "Any service",
  "trust.verified": "Every caregiver ID-verified by our team",
  "trust.secure": "Money held safely until your booking is done",
  "trust.support": "Real humans on our safety team, every day",
};

type Dict = typeof en;

const am: Partial<Dict> = {
  "nav.findCaregiver": "እንክብኋላ ያግኙ",
  "nav.become": "እንክብኋላ ይሁኑ",
  "nav.login": "ይግቡ",
  "nav.join": "ይቀላቀሉ",
  "hero.title": "ለቤተሰብዎ እንደሚመኙት እንክብካቤ።",
  "hero.subtitle": "በአዲስ አበባ የተረጋገጡ የልጆች አያያዝ እና የቤት አገልግሎት ሠሪዎች።",
};

export type Locale = "en" | "am";
export const LOCALES: Locale[] = ["en", "am"];

export function getDict(locale: Locale | undefined): Dict {
  return locale === "am" ? ({ ...en, ...am } as Dict) : en;
}

export type Translator = (key: keyof Dict) => string;

export function tFor(locale: Locale | undefined): Translator {
  const dict = getDict(locale);
  return (key) => dict[key];
}
