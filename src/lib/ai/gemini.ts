import "server-only";
import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | undefined;

export function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to the local environment.");
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

// Keep the model fixed to a model with a documented Gemini API free tier.
// Do not allow environment overrides to route requests to a paid model.
export const GEMINI_TEXT_MODEL = "gemini-4-hydrogen";
