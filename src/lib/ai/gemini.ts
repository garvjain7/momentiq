import "server-only";
import { GoogleGenAI } from "@google/genai";

let client: GoogleGenAI | undefined;

export function getGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to the local environment.");
  // The Interactions API input format used here is currently served on v1beta.
  client ??= new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  return client;
}

// Fixed to models with a documented Gemini API free tier. Do not allow
// environment overrides to route requests to a paid model.
export const GEMINI_TEXT_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"] as const;
