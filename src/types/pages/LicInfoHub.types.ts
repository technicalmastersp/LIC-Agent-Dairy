import type { HubSourceId } from "@/config/infoHubSources";

export type AbbreviationItem = {
  abbreviation: string;
  full_form: string;
  description: string;
  /** Anchor id for deep links; defaults to a slug of `abbreviation`. */
  id?: string;
  /** Documents the entry was checked against (see config/infoHubSources.ts). Absent = quick-reference note, not individually verified. */
  sources?: HubSourceId[];
  /** ISO date (YYYY-MM-DD) the entry was last checked against its sources. */
  reviewed?: string;
  /** Anchor ids of related glossary entries. */
  related?: string[];
};
export type InsuranceAbbreviationsData = {
  Insurance_Abbreviations: AbbreviationItem[];
  Insurance_Internal_Codes: AbbreviationItem[];
  Private_Insurers: AbbreviationItem[];
  Common_Policy_Terms: AbbreviationItem[];
  Insurer_Terms: AbbreviationItem[];
  Product_Terms: AbbreviationItem[];
  Health_Terms: AbbreviationItem[];
  Motor_Terms: AbbreviationItem[];
  Claim_Terms: AbbreviationItem[];
};

export type HubArticleBlock =
  | { kind: "h"; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ex"; title: string; paras: string[] };

export type HubArticle = {
  id: string;
  title: string;
  summary: string;
  /** ISO date (YYYY-MM-DD) of the last review against `sources`. */
  reviewed: string;
  sources: HubSourceId[];
  /** Anchor ids of related glossary entries. */
  related: string[];
  blocks: HubArticleBlock[];
};
