import React from 'react';
import { useMotion } from './MotionProvider';

function ToggleRow({ label, hint, checked, onChange, disabled = false }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-swiss-graphite dark:text-swiss-darkInk">
          {label}
        </p>
        {hint && (
          <p className="text-[10px] leading-snug text-swiss-grey dark:text-swiss-darkGrey">
            {hint}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 shrink-0 rounded-[2px] border transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
          checked
            ? 'border-swiss-graphite bg-swiss-graphite dark:border-swiss-red dark:bg-swiss-red'
            : 'border-swiss-grid bg-swiss-tint dark:border-swiss-darkGrid dark:bg-swiss-darkTint'
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-[1px] bg-swiss-white transition-transform duration-200 ${
            checked ? 'translate-x-4' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export default function MotionSettings({ compact = false }) {
  const { prefs, updatePrefs, prefersReduced } = useMotion();

  return (
    <div className={`divide-y divide-swiss-grid/70 dark:divide-swiss-darkGrid ${compact ? 'text-xs' : ''}`}>
      <ToggleRow
        label="Motion"
        hint={prefersReduced ? 'OS reduced motion active' : 'Interface transitions'}
        checked={prefs.enabled && !prefersReduced}
        disabled={prefersReduced}
        onChange={(val) => updatePrefs({ enabled: val })}
      />
      <ToggleRow
        label="ForgeCat"
        hint="Show animated cat"
        checked={prefs.companionVisible}
        onChange={(val) => updatePrefs({ companionVisible: val })}
      />
      <ToggleRow
        label="Cat Tips"
        hint="Contextual messages"
        checked={!prefs.companionMuted}
        disabled={!prefs.companionVisible}
        onChange={(val) => updatePrefs({ companionMuted: !val })}
      />
    </div>
  );
}
