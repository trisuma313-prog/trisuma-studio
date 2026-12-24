'use client';

import React from 'react';

export interface DockTabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface StudioDockShellProps {
  isLight?: boolean;
  topBar?: React.ReactNode;
  canvas: React.ReactNode;
  contextualStrip: React.ReactNode;
  tabs: DockTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
}

export default function StudioDockShell({
  isLight = false,
  topBar,
  canvas,
  contextualStrip,
  tabs,
  activeTab,
  onTabChange,
}: StudioDockShellProps) {
  return (
    <div
      className={`w-full max-w-4xl mx-auto rounded-3xl border overflow-hidden flex flex-col shadow-xl ${
        isLight
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-black border-slate-800 text-white'
      }`}
    >
      {/* Bar Atas Tipis (Opsional: Ganti Foto / Rasio / Export) */}
      {topBar && (
        <div
          className={`flex items-center justify-between gap-2 px-4 py-2.5 border-b ${
            isLight ? 'border-slate-100 bg-slate-50/80' : 'border-slate-900 bg-slate-950/90'
          }`}
        >
          {topBar}
        </div>
      )}

      {/* Kanvas Preview Utama (Fokus Penuh di Tengah) */}
      <div
        className={`relative flex items-center justify-center min-h-[340px] sm:min-h-[400px] p-4 ${
          isLight ? 'bg-slate-100/70' : 'bg-black'
        }`}
      >
        {canvas}
      </div>

      {/* Contextual Strip (Hanya 1 panel/baris aktif di bawah kanvas) */}
      <div
        className={`px-4 py-3 border-t ${
          isLight ? 'border-slate-200 bg-white' : 'border-slate-900 bg-neutral-950'
        }`}
      >
        {contextualStrip}
      </div>

      {/* Bottom Dock Toolbar (1 baris menu tipis ala Google Photos / CapCut Pro) */}
      <div
        className={`flex items-center justify-around sm:justify-center gap-1.5 sm:gap-3 px-3 py-2.5 border-t overflow-x-auto ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-900 bg-black'
        }`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`shrink-0 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition ${
                isActive
                  ? isLight
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'border border-white/80 bg-white/10 text-white'
                  : isLight
                  ? 'text-slate-600 hover:bg-slate-200/70'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}