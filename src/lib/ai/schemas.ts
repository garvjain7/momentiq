import "server-only";
import { z } from "zod";
import { EXPERIENCE_TYPES } from "@/lib/experiences/contracts";
import { stripMarkdown } from "@/lib/ai/prompt";

const text = z.string().trim().min(1).max(4000).transform(stripMarkdown);
const shortText = z.string().trim().min(1).max(240).transform(stripMarkdown);
const object = (properties: Record<string, unknown>, required: string[]) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});
const stringField = { type: "string" };
const stringArray = { type: "array", items: stringField };
const sectionArray = (item: Record<string, unknown>) => ({ type: "array", items: item });

const yearWrapped = z.object({
  title: shortText,
  subtitle: shortText,
  slides: z.array(z.object({ eyebrow: shortText, heading: shortText, body: text, photoAlt: shortText.optional() }).strict()).min(3).max(8),
  closingLine: shortText,
}).strict();

const futureMe = z.object({
  title: shortText,
  subtitle: shortText,
  letter: text,
  closingLine: shortText,
}).strict();

const birthdayTimes = z.object({
  masthead: shortText,
  headline: shortText,
  subheadline: shortText,
  stories: z.array(z.object({ headline: shortText, body: text }).strict()).min(2).max(4),
  birthdayQuote: shortText,
  signoff: shortText,
}).strict();

const memoryEscape = z.object({
  title: shortText,
  intro: text,
  clues: z.array(z.object({
    scene: text,
    question: shortText,
    acceptedAnswers: z.array(shortText).min(1).max(5),
    hint: shortText,
    successText: shortText,
  }).strict()).min(3).max(6),
  ending: text,
}).strict();

const roastToast = z.object({
  title: shortText,
  intro: shortText,
  verses: z.array(z.object({ section: shortText, lines: z.array(shortText).min(2).max(8) }).strict()).min(2).max(5),
  toast: text,
}).strict();

export const outputSchemas = {
  "year-wrapped": {
    zod: yearWrapped,
    json: object({
      title: stringField, subtitle: stringField,
      slides: sectionArray(object({ eyebrow: stringField, heading: stringField, body: stringField, photoAlt: stringField }, ["eyebrow", "heading", "body"])),
      closingLine: stringField,
    }, ["title", "subtitle", "slides", "closingLine"]),
  },
  "future-me": {
    zod: futureMe,
    json: object({ title: stringField, subtitle: stringField, letter: stringField, closingLine: stringField }, ["title", "subtitle", "letter", "closingLine"]),
  },
  "birthday-times": {
    zod: birthdayTimes,
    json: object({
      masthead: stringField, headline: stringField, subheadline: stringField,
      stories: sectionArray(object({ headline: stringField, body: stringField }, ["headline", "body"])),
      birthdayQuote: stringField, signoff: stringField,
    }, ["masthead", "headline", "subheadline", "stories", "birthdayQuote", "signoff"]),
  },
  "memory-escape": {
    zod: memoryEscape,
    json: object({
      title: stringField, intro: stringField,
      clues: sectionArray(object({
        scene: stringField, question: stringField, acceptedAnswers: stringArray,
        hint: stringField, successText: stringField,
      }, ["scene", "question", "acceptedAnswers", "hint", "successText"])),
      ending: stringField,
    }, ["title", "intro", "clues", "ending"]),
  },
  "roast-toast": {
    zod: roastToast,
    json: object({
      title: stringField, intro: stringField,
      verses: sectionArray(object({ section: stringField, lines: stringArray }, ["section", "lines"])),
      toast: stringField,
    }, ["title", "intro", "verses", "toast"]),
  },
} as const;

export type AIExperienceType = (typeof EXPERIENCE_TYPES)[number];

export function validateExperienceOutput(type: AIExperienceType, value: unknown) {
  return outputSchemas[type].zod.parse(value);
}
