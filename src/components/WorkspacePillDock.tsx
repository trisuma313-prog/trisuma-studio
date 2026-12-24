'use client';

import React from 'react';
import { Camera, Film } from 'lucide-react';

export type WorkspaceMode = 'photo' | 'video';

interface WorkspacePillDockProps {
  active: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}

const ITEMS: { id: WorkspaceMode; label: string; icon: React.ReactNode }[] = [
  { id: 'photo', label: 'Foto', icon: <Camera className="h-4 w-4" /> },
  { id: 'video', label: 'Video', icon: <Film className="h-4 w-4" /> },
];

export default function WorkspacePillDock({ active, onChange }: WorkspacePillDockProps) {
  return (
    <nav
      aria-label="Ruang kerja"
      className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2"
    >
      <div className="flex items-center gap-1 rounded-full border border-line bg-surface/90 p-1 shadow-xl backdrop-blur">
        {ITEMS.map((item) => {
          const isActive = item.id === active;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium transition ${
                isActive ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}