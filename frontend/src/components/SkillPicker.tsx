'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ALL_SKILLS, SKILL_GROUPS, TOTAL_SKILL_ENTRIES, MAX_STACK } from '@/lib/skill-registry';
import { hasOfflineRecipe } from '@/lib/offline-photo-engine';

export interface SkillPickerProps {
  selectedCodes: string[];
  onToggle: (code: string) => void;
  /** Batasi grup skill yang boleh muncul sesuai room editing aktif */
  allowedGroups?: string[];
  /** Grup default yang langsung aktif saat room dibuka */
  defaultGroup?: string;
  /** Tampilkan chip 'Semua' hanya jika memang diinginkan di room tersebut */
  showAllTab?: boolean;
}

export default function SkillPicker({
  selectedCodes,
  onToggle,
  allowedGroups,
  defaultGroup,
  showAllTab = true,
}: SkillPickerProps) {
  const visibleGroups = useMemo(() => {
    if (allowedGroups && allowedGroups.length > 0) {
      return SKILL_GROUPS.filter((g) => allowedGroups.includes(g));
    }
    return SKILL_GROUPS;
  }, [allowedGroups]);

  const initialGroup = useMemo(() => {
    if (defaultGroup && visibleGroups.includes(defaultGroup)) return defaultGroup;
    if (!showAllTab && visibleGroups.length > 0) return visibleGroups[0];
    return 'Semua';
  }, [defaultGroup, visibleGroups, showAllTab]);

  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string>(initialGroup);

  // Otomatis reset grup aktif ketika user berpindah room
  useEffect(() => {
    setGroup(initialGroup);
  }, [initialGroup]);

  const selectedSet = useMemo(
    () => new Set(selectedCodes.map((c) => c.toLowerCase())),
    [selectedCodes]
  );

  const scopedSkills = useMemo(() => {
    if (allowedGroups && allowedGroups.length > 0) {
      return ALL_SKILLS.filter((s) => visibleGroups.includes(s.group));
    }
    return ALL_SKILLS;
  }, [allowedGroups, visibleGroups]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedSkills.filter((s) => {
      if (group !== 'Semua' && s.group !== group) return false;
      if (!q) return true;
      return (
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.source !== 'extra' && s.description.toLowerCase().includes(q))
      );
    });
  }, [scopedSkills, query, group]);

  const selectedSkills = ALL_SKILLS.filter((s) => selectedSet.has(s.code.toLowerCase()));
  const tabs = showAllTab ? ['Semua', ...visibleGroups] : visibleGroups;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari skill, misal: background, golden, anime"
          className="w-full rounded-xl border border-line bg-raised py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </div>

      {tabs.length > 1 && (
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {tabs.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition ${
                group === g
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-line text-muted hover:text-ink'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      )}

      {selectedSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedSkills.map((s) => (
            <button
              key={s.code}
              type="button"
              onClick={() => onToggle(s.code)}
              className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs text-accent"
            >
              {s.name}
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>
      )}

      <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">Tidak ada skill yang cocok.</p>
        )}
        {filtered.map((s) => {
          const active = selectedSet.has(s.code.toLowerCase());
          const offline = hasOfflineRecipe(s.code);
          return (
            <button
              key={s.code}
              type="button"
              onClick={() => onToggle(s.code)}
              title={s.description}
              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition ${
                active ? 'border-accent bg-accent/10' : 'border-transparent hover:bg-raised'
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm text-ink">{s.name}</span>
                <span className="block truncate font-mono text-[11px] text-muted">/{s.code}</span>
              </span>
              {offline && (
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted">
                  offline
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-[11px] leading-relaxed text-muted">
        {scopedSkills.length} skill tersedia di ruang ini (total {TOTAL_SKILL_ENTRIES} entri / {ALL_SKILLS.length} unik).
        Maksimal {MAX_STACK} skill dipakai bersamaan. Tanda &quot;offline&quot; berarti bisa diterapkan tanpa AI online.
      </p>
    </div>
  );
}