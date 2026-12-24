'use client';

import React from 'react';
import { Camera, Film, Sparkles } from 'lucide-react';

export type WorkspaceMode = 'photo' | 'video' | 'editor';

interface WorkspacePillDockProps {
  active: WorkspaceMode;
  isLight: boolean;
  onChange: (mode: WorkspaceMode) => void;
}

export default function WorkspacePillDock({
  active,
  isLight,
  onChange,
}: WorkspacePillDockProps) {
  const items: { id: WorkspaceMode; label: string; icon: React.ReactNode }[] = [
    { id: 'photo', label: 'Foto', icon: <Camera className="w-4 h-4" /> },
    { id: 'video', label: 'Video', icon: <Film className="w-4 h-4" /> },
    { id: 'editor', label: 'Editor Pro', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div
        className={`flex items-center gap-1 p-1.5 rounded-full border shadow-2xl backdrop-blur-md ${
          isLight
            ? 'bg-white/90 border-slate-200 text-slate-700'
            : 'bg-neutral-900/90 border-slate-700 text-slate-300'
        }`}
      >
        {items.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                isActive
                  ? isLight
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-blue-600 text-white shadow'
                  : isLight
                  ? 'hover:bg-slate-100 text-slate-600'
                  : 'hover:bg-white/10 text-slate-300'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}