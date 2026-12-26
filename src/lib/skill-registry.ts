import { PHOTO_STUDIO_SKILLS } from './photo-skills';
import { EXTRA_100_PHOTO_SKILLS, type ExtraPhotoSkill } from './extra-photo-skills';
import {
  EDIT_CATEGORIES,
  CATEGORY_LABEL_BY_ID,
  resolveEditType,
  VIDEO_SKILL_GROUPS,
  type EditCategoryId,
  type EditCategoryMeta,
  type VideoSkillCategoryId,
  type VideoSkillGroup,
  type VideoSkillItem,
} from './skill-classification';

export {
  EDIT_CATEGORIES,
  VIDEO_SKILL_GROUPS,
  type EditCategoryId,
  type EditCategoryMeta,
  type VideoSkillCategoryId,
  type VideoSkillGroup,
  type VideoSkillItem,
};

export type AgentCode = 'AGENT_01' | 'AGENT_02' | 'AGENT_03' | 'AGENT_05_06';

export interface StudioSkill {
  code: string;
  name: string;
  group: string;
  editType: EditCategoryId;
  agent: AgentCode;
  description: string;
  modifier: string;
  source: 'core' | 'extra' | 'both';
}

const EXTRA_GROUP: Record<ExtraPhotoSkill['category'], string> = {
  'Basic & Edit': 'Manipulasi & Komposisi',
  'Art & Style': 'Seni, Sketsa & 3D/Anime',
  'Light & Color': 'Cahaya, Warna & Atmosfer',
  'Portrait & Beauty': 'Potret & Retouch Wajah',
  'Commercial & Utility': 'Produk, UMKM & Konten',
};

const EXTRA_AGENT: Record<ExtraPhotoSkill['category'], AgentCode> = {
  'Basic & Edit': 'AGENT_02',
  'Art & Style': 'AGENT_03',
  'Light & Color': 'AGENT_02',
  'Portrait & Beauty': 'AGENT_02',
  'Commercial & Utility': 'AGENT_05_06',
};

/** Gabungkan dua sumber skill & klasifikasikan seluruhnya ke 9 Jenis Editing yang rapi. */
function build(): StudioSkill[] {
  const map = new Map<string, StudioSkill>();

  for (const s of PHOTO_STUDIO_SKILLS) {
    const editType = resolveEditType(s.code, s.category);
    map.set(s.code.toLowerCase(), {
      code: s.code,
      name: s.name,
      group: CATEGORY_LABEL_BY_ID[editType],
      editType,
      agent: s.agent,
      description: s.description,
      modifier: s.modifier,
      source: 'core',
    });
  }

  for (const e of EXTRA_100_PHOTO_SKILLS) {
    const key = e.command.toLowerCase();
    const existing = map.get(key);
    if (existing) {
      existing.modifier = `${existing.modifier}; ${e.prompt}`;
      existing.source = 'both';
    } else {
      const editType = resolveEditType(e.command, EXTRA_GROUP[e.category]);
      map.set(key, {
        code: e.command,
        name: e.label,
        group: CATEGORY_LABEL_BY_ID[editType],
        editType,
        agent: EXTRA_AGENT[e.category],
        description: e.prompt,
        modifier: e.prompt,
        source: 'extra',
      });
    }
  }

  return Array.from(map.values());
}

export const ALL_SKILLS: StudioSkill[] = build();
export const SKILL_GROUPS: string[] = EDIT_CATEGORIES.map((c) => c.label);
export const TOTAL_SKILL_ENTRIES = PHOTO_STUDIO_SKILLS.length + EXTRA_100_PHOTO_SKILLS.length;

const BY_CODE = new Map(ALL_SKILLS.map((s) => [s.code.toLowerCase(), s]));

// Label bahasa Indonesia dari skill tambahan, untuk pencocokan kalimat biasa
// (misalnya "tolong hapus background" otomatis mengaktifkan /removebackground).
const NATURAL: { label: string; skill: StudioSkill }[] = EXTRA_100_PHOTO_SKILLS.flatMap((e) => {
  const skill = BY_CODE.get(e.command.toLowerCase());
  const label = e.label.toLowerCase();
  return skill && label.length >= 6 ? [{ label, skill }] : [];
});

export const MAX_STACK = 6;
const TOKEN = /(^|[\s,])\/([a-z0-9_]+)(?=$|[\s,])/gi;

export interface ResolvedSkills {
  matchedSkills: StudioSkill[];
  droppedSkills: StudioSkill[];
  cleanSubjectPrompt: string;
  combinedModifier: string;
  assignedAgents: string[];
}

export function resolveStackedSkills(userInput: string): ResolvedSkills {
  const text = (userInput || '').trim();
  const matchedSkills: StudioSkill[] = [];
  const droppedSkills: StudioSkill[] = [];

  const push = (s: StudioSkill) => {
    if (matchedSkills.some((m) => m.code === s.code) || droppedSkills.some((m) => m.code === s.code)) return;
    (matchedSkills.length < MAX_STACK ? matchedSkills : droppedSkills).push(s);
  };

  // 1. Kode eksplisit: /goldenhour /removebackground
  const remaining = text.replace(TOKEN, (full: string, lead: string, code: string) => {
    const skill = BY_CODE.get(code.toLowerCase());
    if (!skill) return full;
    push(skill);
    return lead;
  });

  // 2. Kalimat biasa yang memuat nama skill berbahasa Indonesia
  const lower = remaining.toLowerCase();
  for (const n of NATURAL) {
    if (lower.includes(n.label)) push(n.skill);
  }

  const cleanSubjectPrompt = remaining
    .replace(/\s+/g, ' ')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim();

  return {
    matchedSkills,
    droppedSkills,
    cleanSubjectPrompt,
    combinedModifier: matchedSkills.map((s) => s.modifier).join(', '),
    assignedAgents: Array.from(new Set(['AGENT_01', ...matchedSkills.map((s) => s.agent)])),
  };
}

/** Tambah atau hapus token /kode pada prompt. */
export function togglePromptSkill(prompt: string, code: string): string {
  const has = new RegExp(`(^|[\\s,])\\/${code}(?=$|[\\s,])`, 'i');
  if (has.test(prompt)) {
    return prompt
      .replace(new RegExp(`(^|[\\s,])\\/${code}(?=$|[\\s,])`, 'gi'), '$1')
      .replace(/\s+/g, ' ')
      .trimStart();
  }
  return `/${code} ${prompt}`.replace(/\s+/g, ' ').trimStart();
}

/** Kode skill yang aktif pada prompt (huruf kecil). */
export function activeSkillCodes(prompt: string): string[] {
  return resolveStackedSkills(prompt).matchedSkills.map((s) => s.code);
}
