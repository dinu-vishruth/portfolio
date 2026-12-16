export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    moon: <path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z" />,
    book: <><path d="M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1Z" /><path d="M12 5v15" /></>,
    chip: <><rect x="6" y="6" width="12" height="12" rx="2" /><path d="M9 1v5m6-5v5M9 18v5m6-5v5M1 9h5m-5 6h5m12-6h5m-5 6h5" /></>,
    layers: <><path d="m12 3 10 5-10 5L2 8l10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5" /></>,
    mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 5 10 8L22 5" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    download: <><path d="M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6" /></>,
    github: <><path d="M9 19c-4 1-4-2-6-2m12 4v-4c0-1-.5-2-1-2 4-.4 7-2 7-6 0-2-1-3-2-4 0-1 0-2-.2-3-2 0-3 1-4 2a14 14 0 0 0-6 0C8 3 7 2 5 2c-.4 1-.4 2 0 3-1 1-2 2-2 4 0 4 3 6 7 6-.5 0-1 1-1 2v4" /></>,
    linkedin: <><rect x="2" y="2" width="20" height="20" rx="2" /><path d="M7 10v8m0-12v.1M11 18v-8m0 4c0-5 6-5 6 0v4" /></>,
    compass: <><circle cx="12" cy="12" r="10" /><path d="m16 8-2 6-6 2 2-6 6-2Z" /></>,
    settings: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="3" /><circle cx="15" cy="17" r="3" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" /></>,
    eye: <><path d="M1 12c6-10 16-10 22 0-6 10-16 10-22 0Z" /><circle cx="12" cy="12" r="3" /></>,
    database: <><ellipse cx="12" cy="5" rx="9" ry="3" /><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0" /></>,
    code: <><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.book}</svg>;
}
