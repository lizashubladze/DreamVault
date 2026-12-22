/**
 * DREAMVAULT PRESENTATION CONFIGURATION
 * -------------------------------------
 * Paste your deployed DreamVault website URL below so the Slide 4
 * "Go To Website" button opens it directly.
 *
 * Example:
 * export const WEBSITE_URL = "https://your-dreamvault-website.example.com";
 */
export const WEBSITE_URL = "PASTE_YOUR_ACTUAL_WEBSITE_URL_HERE";

export function hasExternalWebsiteUrl(url: string = WEBSITE_URL): boolean {
  const trimmed = url.trim();
  return (
    trimmed.length > 0 &&
    trimmed !== "PASTE_YOUR_ACTUAL_WEBSITE_URL_HERE" &&
    trimmed !== "PASTE_YOUR_DREAMVAULT_WEBSITE_URL_HERE" &&
    (trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("/"))
  );
}

export interface ResearchItem {
  id: string;
  label: string;
  value: string;
  hint: string;
}

export interface ToolItem {
  id: string;
  name: string;
  role: string;
  used: boolean;
}

export interface ImprovementItem {
  id: string;
  category?: string;
  before: string;
  after: string;
  isPlaceholder?: boolean;
}

export interface SlideMeta {
  index: number;
  number: number;
  label: string;
  durationSec: number;
  title: string;
}

export interface PresentationDraft {
  research: ResearchItem[];
  tools: ToolItem[];
  bestPrompt: string;
  improvements: ImprovementItem[];
  speakerNotes: string[];
}

export const SLIDES: SlideMeta[] = [
  {
    index: 0,
    number: 1,
    label: "Vision",
    durationSec: 8,
    title: "DREAMVAULT",
  },
  {
    index: 1,
    number: 2,
    label: "Problem",
    durationSec: 12,
    title: "Why DreamVault Matters",
  },
  {
    index: 2,
    number: 3,
    label: "Process",
    durationSec: 10,
    title: "From Imagination to Innovation",
  },
  {
    index: 3,
    number: 4,
    label: "Progress",
    durationSec: 10,
    title: "From Idea to Experience",
  },
];

export const TOTAL_PRESENTATION_SECONDS = SLIDES.reduce(
  (sum, s) => sum + s.durationSec,
  0
);

export const DEFAULT_DRAFT: PresentationDraft = {
  // STRICT RESEARCH INTEGRITY: No invented interviews, percentages, or quotes.
  // Replace these placeholders directly inside Slide 2 before presenting.
  research: [
    {
      id: "count",
      label: "Interviews",
      value: "[Number of interviews]",
      hint: "Minimum 3 customer interviews",
    },
    {
      id: "insight",
      label: "Key Insight",
      value: "[Main repeated insight]",
      hint: "Core pattern participants described",
    },
    {
      id: "quote",
      label: "Customer Quote",
      value: "[Customer quote]",
      hint: "One short authentic quote",
    },
  ],
  // Editable tools list: all 4 tools marked as used.
  tools: [
    {
      id: "ai_studio",
      name: "Google AI Studio",
      role: "App & game development",
      used: true,
    },
    {
      id: "image_gen",
      name: "Image generation tools",
      role: "Original visual assets",
      used: true,
    },
    {
      id: "design",
      name: "Stitch / Figma",
      role: "UI design concepts",
      used: true,
    },
    {
      id: "github",
      name: "GitHub",
      role: "Code storage & project management",
      used: true,
    },
  ],
  bestPrompt: "Transform a forgotten dream into a beautiful visual memory.",
  // Verified completed improvements from this project.
  improvements: [
    {
      id: "imp_1",
      category: "Website Development",
      before: "Only a startup concept.",
      after: "A complete website presenting the DreamVault vision, features and funding proposal.",
      isPlaceholder: false,
    },
    {
      id: "imp_2",
      category: "Game Integration",
      before: "Website and game existed separately.",
      after: "Connected experience: visitors can access the game directly from the website.",
      isPlaceholder: false,
    },
    {
      id: "imp_3",
      category: "Game Experience",
      before: "Basic game structure.",
      after: "Seven levels with scoring, progression and saved game progress.",
      isPlaceholder: false,
    },
  ],
  // Natural editable Georgian speaker notes paced to 8s / 12s / 10s / 10s (40s total).
  speakerNotes: [
    "გამარჯობა! ეს არის DreamVault — არასოდეს დაკარგოთ სიზმარი. ჩვენ ვეხმარებით კრეატიულ ადამიანებს, დავიწყებული სიზმრები ხელოვნური ინტელექტით ვიზუალურ მოგონებებად აქციონ.",
    "ჩვენი საწყისი ჰიპოთეზაა, რომ ადამიანებს სჭირდებათ უკეთესი გზა სიზმრების ჩასაწერად და ვიზუალიზაციისთვის — სიზმრები სწრაფად ქრება, იდეები იკარგება, ხოლო სიტყვები სურათებს სრულად ვერ გადმოსცემს. შემდეგი ეტაპი მომხმარებელთა ინტერვიუებია.",
    "იდეიდან პროტოტიპამდე Google AI Studio და ვიზუალური გენერაციის ინსტრუმენტები გამოვიყენეთ. ჩვენი მთავარი პრომპტია: „გარდაქმენი დავიწყებული სიზმარი ლამაზ ვიზუალურ მოგონებად“.",
    "საწყისი პროტოტიპიდან მივიღეთ გამართული გამოცდილება — ცალკე ვებგვერდი, უკეთ შესამჩნევი პორტალი და შვიდდონიანი თამაში. ახლა გადავიდეთ ვებგვერდზე და გამოვცადოთ!",
  ],
};

const DRAFT_STORAGE_KEY = "dreamvault_presentation_draft_v3";
const LEGACY_V2_KEY = "dreamvault_presentation_draft_v2";
const LEGACY_V1_KEY = "dreamvault_presentation_draft_v1";

export function loadPresentationDraft(): PresentationDraft {
  if (typeof window === "undefined" || !window.localStorage) {
    return DEFAULT_DRAFT;
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    const legacyRaw =
      !raw
        ? window.localStorage.getItem(LEGACY_V2_KEY) ??
          window.localStorage.getItem(LEGACY_V1_KEY)
        : null;
    if (!raw && !legacyRaw) return DEFAULT_DRAFT;
    const parsed = JSON.parse((raw ?? legacyRaw)!) as Partial<PresentationDraft>;
    const migratedTools =
      Array.isArray(parsed.tools) && parsed.tools.length > 0 && window.localStorage.getItem(LEGACY_V2_KEY)
        ? parsed.tools
        : raw && Array.isArray(parsed.tools) && parsed.tools.length > 0
        ? parsed.tools
        : DEFAULT_DRAFT.tools;
    const migratedImprovements =
      raw && Array.isArray(parsed.improvements) && parsed.improvements.length >= 3
        ? parsed.improvements
        : DEFAULT_DRAFT.improvements;
    return {
      research:
        Array.isArray(parsed.research) && parsed.research.length === 3
          ? parsed.research
          : DEFAULT_DRAFT.research,
      tools: migratedTools,
      bestPrompt:
        typeof parsed.bestPrompt === "string" && parsed.bestPrompt.trim()
          ? parsed.bestPrompt
          : DEFAULT_DRAFT.bestPrompt,
      improvements: migratedImprovements,
      speakerNotes:
        Array.isArray(parsed.speakerNotes) && parsed.speakerNotes.length === 4
          ? parsed.speakerNotes.map((note, idx) =>
              idx === 1 && note.startsWith("ჩავატარეთ მინიმუმ სამი")
                ? DEFAULT_DRAFT.speakerNotes[1]
                : note
            )
          : DEFAULT_DRAFT.speakerNotes,
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

export function savePresentationDraft(draft: PresentationDraft): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage errors gracefully
  }
}

export function resetPresentationDraft(): PresentationDraft {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
  }
  return DEFAULT_DRAFT;
}
