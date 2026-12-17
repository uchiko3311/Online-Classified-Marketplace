import React from "react";

const paths = {
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  account: <><circle cx="12" cy="8" r="3.4" /><path d="M5 20c.6-3.1 3.1-5 7-5s6.4 1.9 7 5" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4.3 4.3" /></>,
  camera: <><path d="M4 8.5h3l1.5-2h7l1.5 2h3a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-16A1.5 1.5 0 0 1 3 18v-8a1.5 1.5 0 0 1 1-1.5Z" /><circle cx="12" cy="13.5" r="3.3" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M6 11.5a6 6 0 0 0 12 0M12 18v3m-4 0h8" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  chevron: <><path d="m9 18 6-6-6-6" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3.5 12h17M12 3a14 14 0 0 1 0 18m0-18a14 14 0 0 0 0 18" /></>,
  moon: <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></>,
};

export default function SwapIcon({ name, size = 20, strokeWidth = 1.7, className = "" }) {
  return (
    <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
