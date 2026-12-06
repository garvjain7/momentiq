import "server-only";

export const EXPERIENCE_TYPES = [
  "year-wrapped",
  "future-me",
  "birthday-times",
  "memory-escape",
  "roast-toast",
] as const;

export type ExperienceType = (typeof EXPERIENCE_TYPES)[number];
export type JsonObject = Record<string, unknown>;

export type NewExperience = {
  type: ExperienceType;
  slug: string;
  inputData: JsonObject;
  generatedData: JsonObject;
  expiresAt: string | null;
};

export class RequestValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RequestValidationError";
  }
}

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function boundedObject(value: unknown, field: string, maxBytes: number): JsonObject {
  if (!isJsonObject(value)) throw new RequestValidationError(`${field} must be a JSON object.`);
  let json: string;
  try {
    json = JSON.stringify(value);
  } catch {
    throw new RequestValidationError(`${field} must contain valid JSON data.`);
  }
  if (Buffer.byteLength(json, "utf8") > maxBytes) {
    throw new RequestValidationError(`${field} is too large.`);
  }
  return value;
}

export function parseNewExperience(value: unknown): NewExperience {
  if (!isJsonObject(value)) throw new RequestValidationError("Experience details are required.");
  const { type, slug, inputData, generatedData, expiresAt } = value;
  if (typeof type !== "string" || !EXPERIENCE_TYPES.includes(type as ExperienceType)) {
    throw new RequestValidationError("Choose a supported Momentiq experience.");
  }
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9-]{1,21}[a-z0-9]$/.test(slug)) {
    throw new RequestValidationError("Name must be 3–23 lowercase letters, numbers, or hyphens.");
  }
  const parsedInput = boundedObject(inputData ?? {}, "Input data", 100_000);
  const parsedGenerated = boundedObject(generatedData ?? {}, "Generated data", 250_000);
  if (type !== "roast-toast" && Object.keys(parsedGenerated).length === 0) {
    throw new RequestValidationError("Generate the experience before publishing its link.");
  }

  let parsedExpiry: string | null = null;
  if (expiresAt !== undefined && expiresAt !== null && expiresAt !== "") {
    if (typeof expiresAt !== "string" || !Number.isFinite(Date.parse(expiresAt))) {
      throw new RequestValidationError("Expiry date must be a valid date.");
    }
    parsedExpiry = new Date(expiresAt).toISOString();
    if (Date.parse(parsedExpiry) <= Date.now()) {
      throw new RequestValidationError("Expiry date must be in the future.");
    }
  }

  if (type === "future-me") {
    const unlockAt = parsedInput.unlockAt;
    if (typeof unlockAt !== "string" || !Number.isFinite(Date.parse(unlockAt))) {
      throw new RequestValidationError("Future Me needs a valid unlock date.");
    }
    if (Date.parse(unlockAt) <= Date.now()) {
      throw new RequestValidationError("Future Me’s unlock date must be in the future.");
    }
    parsedInput.unlockAt = new Date(unlockAt).toISOString();
  }
  if (type === "roast-toast") {
    delete parsedInput.contributions;
    parsedInput.acceptingContributions = true;
  }

  return {
    type: type as ExperienceType,
    slug,
    inputData: parsedInput,
    generatedData: parsedGenerated,
    expiresAt: parsedExpiry,
  };
}

export function normalizeCode(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidCode(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,21}[a-z0-9]$/.test(value);
}
