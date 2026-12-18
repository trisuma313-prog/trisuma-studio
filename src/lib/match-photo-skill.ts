import { EXTRA_100_PHOTO_SKILLS } from "./extra-photo-skills";

/**
 * Mencocokkan input user (kode skill tanpa '/', nama label Indonesia, atau kalimat santai)
 * dengan kamus 100 skill tambahan agar prompt Gemini API selalu tajam dan sinkron.
 */
export function enrichPromptWithSkills(userInput: string): string {
  const clean = userInput.replace(/\//g, " ").trim();
  if (!clean) return userInput;

  const lower = clean.toLowerCase();
  const matched = EXTRA_100_PHOTO_SKILLS.filter(
    (s) =>
      lower.includes(s.command.toLowerCase()) ||
      lower.includes(s.label.toLowerCase())
  );

  if (matched.length === 0) {
    return `${clean}. Enhance lighting, sharpness, color harmony, and photorealistic detail while preserving the original subject identity.`;
  }

  const skillInstructions = matched
    .slice(0, 3)
    .map((s) => `${s.label}: ${s.prompt}`)
    .join(" ");

  return `${clean}. ${skillInstructions}`;
}