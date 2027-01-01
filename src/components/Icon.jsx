const paths = {
  pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  moon: 'M21 14A9.3 9.3 0 0 1 10 3a9.4 9.4 0 1 0 11 11Z',
  menu: 'M3 7h18M3 16h18', close: 'M5 5l14 14M5 19 19 5',
  left: 'M20 12H4m7-7-7 7 7 7', down:'M12 3v18m-7-7 7 7 7-7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  film: 'M3 10h18v11H3zM3 10 2 5l18-3 1 5zM7 5l3 4m4-5 3 4',
  event: 'M3 5h18v16H3zM8 3v4m8-4v4M3 10h18M8 15l3 3 5-5',
  pen: 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4M13 21h8',
  mail:'M2 5h20v14H2zM2 6l10 8L22 6',
  linkedin:'M4 3h.1M4 9v12m6-12v12m0-7a5 5 0 0 1 10 0v7',
  whatsapp:'M3 21l1.5-5A9.5 9.5 0 1 1 8 20zM8 7c-3 3 6 12 9 9l.5-2-3-1-1 1a9 9 0 0 1-4-4l1-1-1-2z',
  play:'M7 4l12 8-12 8z', pause:'M9 5v14M15 5v14'
}
export default function Icon({ name }) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'linkedin' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
