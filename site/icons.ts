/** Line icons drawn on a 20 by 20 grid. Used as <svg class="i"><use href="#i-name"/></svg>. */
const paths: Record<string, string> = {
  home: 'M3 9l7-6 7 6v8h-5v-5H8v5H3z',
  org: 'M4 17V4h7v13M11 8h5v9M2 17h16M6.5 7h2M6.5 10h2M6.5 13h2',
  projects: 'M3 6h5l2 2h7v9H3zM3 6V4h5l2 2',
  workspace: 'M3 4h14v10H3zM7 17h6M10 14v3',
  tracker: 'M4 5l1.5 1.5L8 4M4 10.5L5.500 12 8 9.500M4 16l1.500 1.500L8 15M11 5.500h6M11 11h6M11 16.500h6',
  notes: 'M5 3h10v14H5zM8 7h4M8 10h4M8 13h2',
  accountant: 'M4 3h12v14H4zM7 6h6M7 10h1M10 10h1M13 10h.5M7 13h1M10 13h1M13 13h.5',
  people: 'M7 10a3 3 0 100-6 3 3 0 000 6zM2 17c0-3 2-5 5-5s5 2 5 5M13 4.500a3 3 0 010 5M14.500 12.300c2 .5 3.500 2.200 3.500 4.700',
  doc: 'M5 3h7l3 3v11H5zM12 3v3h3M8 10h4M8 13h4',
  me: 'M10 10a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM3.500 17c.5-3.500 3-5 6.500-5s6 1.500 6.500 5',
  zi: 'M10 2.500l1.800 5.700 5.700 1.800-5.700 1.800L10 17.500l-1.800-5.700L2.500 10l5.700-1.800z',
  settings: 'M10 13a3 3 0 100-6 3 3 0 000 6zM10 2v2.500M10 15.500V18M2 10h2.500M15.500 10H18M4.300 4.300l1.800 1.800M13.900 13.900l1.800 1.800M4.300 15.700l1.800-1.800M13.900 6.100l1.800-1.800',
  search: 'M9 15A6 6 0 109 3a6 6 0 000 12zM13.500 13.500L17 17',
  bell: 'M5 14V9a5 5 0 0110 0v5l1.500 1.500h-13zM8.500 17.500h3',
  calendar: 'M3 5h14v12H3zM3 8.500h14M7 3v3.500M13 3v3.500',
  mail: 'M3 5h14v10H3zM3 5.500l7 5.500 7-5.500',
  chat: 'M3 4h14v10H9l-4 3v-3H3z',
  drive: 'M3 15l4-8 3 0 4 8zM7 7l3-3 3.500 0L17.500 12 14 15',
  folder: 'M3 5h5l2 2h7v9H3z',
  pod: 'M3 6h9v8H3zM12 9l5-2.500v7L12 11z',
  board: 'M3 4h14v10H3zM6 11l3-4 2 3 1.500-2L14 11M8 17l2-3 2 3',
  check: 'M4 10.500l4 4 8-9',
  plus: 'M10 4v12M4 10h12',
  minus: 'M4 10h12',
  close: 'M5 5l10 10M15 5L5 15',
  clock: 'M10 17.500a7.500 7.500 0 100-15 7.500 7.500 0 000 15zM10 5.500V10l3 2',
  link: 'M8.500 11.500l3-3M9 6l1.500-1.500a3.500 3.500 0 015 5L14 11M11 14l-1.500 1.500a3.500 3.500 0 01-5-5L6 9',
  phone: 'M5 3h3l1.500 4-2 1.500a9 9 0 004 4l1.500-2 4 1.500v3c0 1-1 2-2 2C8.500 17 3 11.500 3 5c0-1 1-2 2-2z',
  poll: 'M4 16V9M10 16V4M16 16v-5',
  flag: 'M5 18V3M5 4h10l-2 3.500 2 3.500H5',
  lock: 'M5 9h10v8H5zM7 9V6.500a3 3 0 016 0V9',
  stock: 'M3 6.500L10 3l7 3.500v7L10 17l-7-3.500zM3 6.500l7 3.500 7-3.500M10 10v7',
  bank: 'M3 8l7-4.500L17 8zM4.500 8v6M8 8v6M12 8v6M15.500 8v6M3 16.500h14',
  menu: 'M3 6h14M3 10h14M3 14h14',
}

export function sprite(): string {
  const symbols = Object.entries(paths)
    .map(([name, d]) => `<symbol id="i-${name}" viewBox="0 0 20 20"><path d="${d}"/></symbol>`)
    .join('')
  return `<svg width="0" height="0" class="sprite" aria-hidden="true" focusable="false">${symbols}</svg>`
}
