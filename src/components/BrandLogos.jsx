import React, { useId } from 'react';

/**
 * Realistic MatchForge brand logo mark — precision forged "M" monogram
 * with subtle metallic shading and Swiss Red forge spark/diamond.
 */
export function MatchForgeLogo({ size = 28, className = '' }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role="img"
      aria-label="MatchForge logo"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#232327" />
          <stop offset="100%" stopColor="#0E0E10" />
        </linearGradient>
        <linearGradient id={`${uid}-forge`} x1="24" y1="10" x2="42" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF5F56" />
          <stop offset="100%" stopColor="#C92A2A" />
        </linearGradient>
        <linearGradient id={`${uid}-metal`} x1="14" y1="16" x2="50" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#ECEEF2" />
          <stop offset="100%" stopColor="#C7CBD4" />
        </linearGradient>
      </defs>
      {/* Precision machined plate */}
      <rect x="2" y="2" width="60" height="60" rx="8" fill={`url(#${uid}-bg)`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="7.25"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />
      {/* Forged architectural "M" */}
      <path
        d="M14 47.5V19H21.2L32 34.4L42.8 19H50V47.5H42.8V30.8L32 45.2L21.2 30.8V47.5H14Z"
        fill={`url(#${uid}-metal)`}
      />
      {/* Forge ignition spark (precision diamond) */}
      <path d="M27.4 17.5L32 23.6L36.6 17.5L32 11.4L27.4 17.5Z" fill={`url(#${uid}-forge)`} />
      {/* Calibrated Swiss baseline bar */}
      <rect x="14" y="51" width="36" height="2.6" rx="1" fill={`url(#${uid}-forge)`} />
    </svg>
  );
}

/**
 * Full-color authentic vector brand symbols for the 5 free-tier AI models.
 * `monochrome` toggles clean currentColor rendering (e.g., on inverted active tiles).
 */
export function ModelSymbol({ id, className = 'h-5 w-5', monochrome = false }) {
  const uid = useId().replace(/:/g, '');

  // Google Gemini — authentic 4-point star with blue -> violet -> rose gradient
  if (id === 'gemini') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        {!monochrome && (
          <defs>
            <linearGradient id={`${uid}-gem`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1C7DF7" />
              <stop offset="50%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#E15A6B" />
            </linearGradient>
          </defs>
        )}
        <path
          d="M12 1C12.7 7.2 16.8 11.3 23 12C16.8 12.7 12.7 16.8 12 23C11.3 16.8 7.2 12.7 1 12C7.2 11.3 11.3 7.2 12 1Z"
          fill={monochrome ? 'currentColor' : `url(#${uid}-gem)`}
        />
        {!monochrome && (
          <path
            d="M12 4.8C12.4 8.2 15.8 11.6 19.2 12C15.8 12.4 12.4 15.8 12 19.2C11.6 15.8 8.2 12.4 4.8 12C8.2 11.6 11.6 8.2 12 4.8Z"
            fill="#FFFFFF"
            fillOpacity="0.22"
          />
        )}
      </svg>
    );
  }

  // GPT-OSS (OpenAI blossom / knot on Groq)
  if (id === 'groq') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          fill={monochrome ? 'currentColor' : '#10A37F'}
          d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"
        />
      </svg>
    );
  }

  // Qwen 3.8 — faceted violet-indigo hexagonal ribbon star
  if (id === 'qwen') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        {!monochrome && (
          <defs>
            <linearGradient id={`${uid}-qwen`} x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6B5BFF" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#2A2691" />
            </linearGradient>
          </defs>
        )}
        <path
          d="M12 1.8L20.8 6.9V17.1L12 22.2L3.2 17.1V6.9L12 1.8Z"
          fill={monochrome ? 'currentColor' : `url(#${uid}-qwen)`}
          fillOpacity={monochrome ? '0.18' : '1'}
          stroke={monochrome ? 'currentColor' : 'none'}
          strokeWidth={monochrome ? '1.6' : '0'}
        />
        <path
          d="M12 5.4L17.6 8.7V15.3L12 18.6L6.4 15.3V8.7L12 5.4Z"
          stroke={monochrome ? 'currentColor' : '#FFFFFF'}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M12 8.2L15.1 13.7H8.9L12 8.2Z"
          fill={monochrome ? 'currentColor' : '#FFFFFF'}
        />
        <path
          d="M13.8 14L17.4 19.2"
          stroke={monochrome ? 'currentColor' : '#FFFFFF'}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // OpenRouter — crisp branching routing graph
  if (id === 'openrouter') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        {!monochrome && (
          <defs>
            <linearGradient id={`${uid}-or`} x1="2" y1="4" x2="22" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6366F1" />
              <stop offset="100%" stopColor="#0EA5E9" />
            </linearGradient>
          </defs>
        )}
        <path
          d="M3.5 12H9.2C10.9 12 12 10.7 13.1 9.1C14.1 7.6 15.2 6.5 17 6.5H20.5M9.2 12C10.9 12 12 13.3 13.1 14.9C14.1 16.4 15.2 17.5 17 17.5H20.5"
          stroke={monochrome ? 'currentColor' : `url(#${uid}-or)`}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M17.8 3.8L20.8 6.5L17.8 9.2M17.8 14.8L20.8 17.5L17.8 20.2"
          stroke={monochrome ? 'currentColor' : `url(#${uid}-or)`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="4" cy="12" r="2.2" fill={monochrome ? 'currentColor' : '#6366F1'} />
      </svg>
    );
  }

  // NVIDIA — authentic geometric eye / spiral emblem in #76B900
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      {!monochrome && (
        <rect x="1.5" y="3.5" width="21" height="17" rx="3" fill="#76B900" />
      )}
      <path
        d="M11.6 7.4V5.9C11.7 5.9 11.9 5.9 12 5.9C15.9 5.8 18.4 9.2 18.4 9.2C18.4 9.2 15.7 12.9 12.8 12.9C12.4 12.9 12 12.8 11.6 12.7V8.9C13.2 9.1 13.5 9.8 14.5 11.4L16.6 9.6C16.6 9.6 15 7.5 12.3 7.5C12.1 7.5 11.8 7.5 11.6 7.4ZM11.6 15.4V16.7C11.8 16.7 12 16.7 12.1 16.7C15.5 16.7 17.8 14.9 19.8 12.6C19.5 12.2 17.8 9.2 14.9 7.8C16.5 8.9 17.5 10.4 17.5 10.4C17.5 10.4 15.2 14.4 12 14.4C11.9 14.4 11.7 14.4 11.6 14.4ZM11.6 12.7V14.4C8.9 14 7.7 12 6.8 10.6C7.6 9.6 9.2 8.1 11.6 7.9V8.9C9.8 9.1 8.8 10.3 8.8 10.3C8.8 10.3 9.7 12.1 11.6 12.7ZM11.6 5.9V7.4C7.9 7.7 5 10.9 5 10.9C5 10.9 7 16.1 11.6 16.6V18.1C6.2 17.5 3.6 11.2 3.6 11.2C3.6 11.2 6.1 6.3 11.6 5.9Z"
        fill={monochrome ? 'currentColor' : '#FFFFFF'}
      />
    </svg>
  );
}
