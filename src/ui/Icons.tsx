// Bộ icon 24×24 dùng chung. Mỗi nét là một path: tô bằng currentColor, `soft` là lớp phụ mờ,
// `line` là nét viền không tô. Vẽ tay, không dùng ảnh ngoài.

export interface IconPart {
  d: string;
  soft?: boolean;
  line?: number;
}

const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const fill = (d: string): IconPart => ({ d });
const soft = (d: string): IconPart => ({ d, soft: true });
const line = (d: string, width = 2): IconPart => ({ d, line: width });

export const ICONS = {
  coin: [fill(circle(12, 12, 10)), soft(circle(12, 12, 6.8)), fill('M12 6.500l1.700 3.800 3.800 1.700-3.800 1.700L12 17.500l-1.700-3.800L6.500 12l3.800-1.700Z')],
  key: [fill(`${circle(7.5, 12, 6)}${circle(6.5, 12, 2.2)}`), fill('M12.500 10h10v4h-1.500v3.500h-3V14h-1.500v2.500h-2.500V14h-1.500Z')],
  dust: [fill('M3 20c1-5 4-6 5-9 2 1 3 2 3.500 4 1-3 3-4 3-8 4 3 6 8 6.500 13Z'), soft(circle(6, 6, 2)), fill(circle(12, 3.500, 1.500)), fill(circle(19.500, 6.500, 1.300))],
  ticket: [fill('M2 6h20v4a2.200 2.200 0 0 0 0 4v4H2v-4a2.200 2.200 0 0 0 0-4ZM12 8.500l-1.200 2.300-2.600.4 1.900 1.800-.4 2.500 2.300-1.200 2.3 1.200-.4-2.500 1.9-1.800-2.600-.4Z')],
  power: [soft('M12 3l8 3v5c0 5-3 8.500-8 11-5-2.500-8-6-8-11V6Z'), line('M5 4l12 12M19 4L7 16', 2.6), line('M14 17.500l4-4M6 13.500l4 4M16.500 16.500l3 3M7.500 16.500l-3 3', 2.2)],
  helm: [fill('M4 14a8 8 0 0 1 16 0v6h-4v-4l-4-2-4 2v4H4Z'), fill('M12 6c-1-3 1-5 5-5 0 3-2 5-5 5Z'), soft('M12 6C11 3 9 2 7 3c0 2 2 3 5 3Z')],
  cloak: [fill('M8 3h8l1 3c2 5 3 10 5 14-3 2-5 1-5 1l-2-6-1 7h-4l-1-7-2 6s-2 1-5-1c2-4 3-9 5-14Z'), soft('M9 4l3 4 3-4Z'), fill(circle(12, 8.500, 1.700))],
  ring: [line(circle(12, 15, 6.500), 3), fill('M8 5.500L10 2h4l2 3.500-4 4.500Z')],
  boots: [fill('M6 2h7v11l6 3c2 1 2.500 2.500 2.500 4.500H6Z'), soft('M6 2h7v3.500H6Z'), fill('M6 21h15.500v2H6Z')],
  lantern: [line('M8 6a4 4 0 0 1 8 0', 1.8), fill('M6 7h12v2.500H6ZM6 19h12v3H6Z'), soft('M7.500 9.500h9V19h-9Z'), fill('M12 11c2 2.500 2.500 3.500 2.500 4.500a2.500 2.500 0 0 1-5 0c0-1 .500-2 2.500-4.500Z'), line('M7.500 9.500V19M16.500 9.500V19', 1.6)],
  chest: [fill('M3 10c0-5 4-6 9-6s9 1 9 6ZM3 11.500h8v4h2v-4h8V20H3Z'), soft('M6 5.500h2.500V20H6ZM15.500 5.500H18V20h-2.500Z')],
  calendar: [line('M4 5.500h16V21H4Z', 1.8), fill('M4 5.500h16V10H4Z'), line('M8 2.500v5M16 2.500v5', 2.2), fill('M10.500 12h5l-2.500 7.500h-2.200l2-5.500h-2.300Z')],
  quest: [soft('M5 4h14v18H5Z'), line('M5 4h14v18H5Z', 1.8), fill('M9 2h6v4H9Z'), line('M8 11l1.500 1.500L12 10M8 16.500L9.500 18l2.500-2.500M14 11.500h2.500M14 17h2.500', 1.6)],
  scroll: [soft('M6 4h12v15a2 2 0 0 0 2 2H9a3 3 0 0 1-3-3Z'), line('M6 4h11a2 2 0 0 1 2 2v12.5a2.5 2.5 0 0 0 2.500 2.500H9a3 3 0 0 1-3-3V6a2.5 2.5 0 0 0-3-2.400', 1.6), line('M9.500 9h6M9.500 12.500h6M9.500 16h4', 1.6)],
  fox: [fill('M2 2l7 5.500h6L22 2l-1 11-4.500 2L12 22.500 7.500 15 3 13Z'), soft('M3 13l5.500 1 3.500 8.500L7.500 15ZM21 13l-5.500 1-3.500 8.500L16.500 15Z'), line('M7.500 11.500l2 1.300M16.500 11.500l-2 1.300', 1.8), fill(circle(12, 20.500, 1.700))],
  bear: [fill(circle(6, 6.500, 3)), fill(circle(18, 6.500, 3)), fill(circle(12, 13, 8)), soft(circle(12, 16, 3.500))],
  rabbit: [fill('M7.500 2c2 0 3.500 4 3.500 8H8C6 7 5.500 2 7.500 2ZM16.500 2c-2 0-3.500 4-3.500 8h3c2-3 2.500-8 .5-8Z'), fill(circle(12, 15, 6.500)), soft(circle(12, 17, 2.500))],
  owl: [fill('M4 3l4.500 2.500h7L20 3v10a8 8 0 0 1-16 0Z'), soft(circle(8.800, 11, 3)), soft(circle(15.200, 11, 3)), line('M10.800 14.500L12 17l1.200-2.500', 1.6)],
  crown: [fill('M3 8l4.500 4L12 4.500 16.500 12 21 8l-1.600 10H4.600Z'), fill('M4.800 19.500h14.400V22H4.800Z')],
  spark: [fill('M12 1.500l2.600 7.900 7.900 2.600-7.900 2.600-2.600 7.900-2.600-7.900L1.500 12l7.900-2.600Z'), soft(circle(19, 5, 2)), soft(circle(5, 19, 1.500))],
  oak: [fill('M12 1.500a5 5 0 0 1 4.800 3.600A4.600 4.600 0 0 1 21 9.700a4.600 4.600 0 0 1-4.800 4.600c-.9 0-1.700-.2-2.400-.7L13.500 17l3.500 4.500-3.500-1L12 22.500l-1.500-2-3.500 1L10.500 17l-.3-3.400c-.7.5-1.500.7-2.400.7A4.600 4.600 0 0 1 3 9.700a4.600 4.600 0 0 1 4.200-4.600A5 5 0 0 1 12 1.500Z')],
  sun: [fill(circle(12, 12, 5)), line('M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M19.400 4.600l-2.100 2.100M6.700 17.300l-2.100 2.100', 2.2)],
  sunset: [fill('M6 16a6 6 0 0 1 12 0Z'), line('M2 16.500h20M5 20.500h14M12 3v4M4 8.500l2.500 2.500M20 8.500L17.500 11', 2.2)],
  moon: [fill('M14.500 2.500A9.800 9.800 0 1 0 21.800 15 8 8 0 0 1 14.500 2.500Z'), soft(circle(19, 6, 1.600))],
  sound: [fill('M3 9h4l6-5v16l-6-5H3Z'), line('M16 8.500a5 5 0 0 1 0 7M18.500 5.500a9.500 9.500 0 0 1 0 13')],
  mute: [fill('M3 9h4l6-5v16l-6-5H3Z'), line('M16 9l6 6M22 9l-6 6', 2.2)],
  gear: [fill(`M10 2h4l.5 3 1.800.8 2.500-1.800 2.800 2.800-1.800 2.500.8 1.800 3 .5v4l-3 .5-.8 1.800 1.800 2.500-2.800 2.800-2.500-1.800-1.800.8-.5 3h-4l-.5-3-1.800-.8-2.500 1.800-2.800-2.800 1.800-2.500-.8-1.800-3-.5v-4l3-.5.8-1.800L2.400 6.800 5.200 4l2.500 1.800L9.500 5ZM8.500 12a3.500 3.500 0 1 0 7 0a3.500 3.500 0 1 0-7 0Z`)],
  lock: [line('M7.500 11V7.500a4.500 4.500 0 0 1 9 0V11', 2.4), fill('M4.500 10.500h15V21a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 21ZM12 13.500a2 2 0 0 0-1 3.700V20h2v-2.800a2 2 0 0 0-1-3.700Z')],
  shield: [soft('M12 2l8.500 3v6c0 5.500-3.500 9.500-8.500 11.500C7 20.500 3.500 16.500 3.500 11V5Z'), line('M12 2l8.500 3v6c0 5.500-3.500 9.500-8.500 11.500C7 20.500 3.500 16.500 3.500 11V5Z', 1.8), fill('M12 6l4.500 5.500L12 18l-4.500-6.500Z')],
  tower: [fill('M5 3h3v2.500h2.500V3h3v2.500H16V3h3v6l-2 2v11H7V11L5 9ZM10.500 14v4h3v-4a1.500 1.500 0 0 0-3 0Z')],
  bow: [line('M6 3c9 1 14 6 15 15', 2.4), line('M6 3l15 15', 1.2), line('M3 21L17 7', 2), fill('M13 6.500l6-1.500-1.500 6Z'), line('M3 17.500V21h3.500', 2)],
  hammer: [fill('M11 3l3-1.500 8 8-1.500 3-2-.5-1.500 1.500-6.500-6.500L12 5.500Z'), line('M13.500 10.500L3.500 20.500', 3.2)],
  sword: [fill('M21.500 2.500L20 8.500 9.500 19 5 14.500 15.500 4Z'), line('M3.500 13l7.500 7.500M6.500 17.500L2.500 21.500', 2.4)],
  swords: [line('M4 4l13 13M20 4L7 17', 2.8), line('M14 20l6-6M4 14l6 6M19 19l2.500 2.500M5 19l-2.500 2.500', 2.4)],
  star: [fill('M12 1.800l3.100 6.500 7 .9-5.100 4.900 1.300 7L12 17.700l-6.300 3.400 1.300-7L1.900 9.200l7-.9Z')],
  map: [soft('M9 3.500l6 3v14l-6-3Z'), line('M3 6.500l6-3 6 3 6-3v14l-6 3-6-3-6 3ZM9 3.500v14M15 6.500v14', 1.8)],
  globe: [line(circle(12, 12, 9.500), 1.8), line('M2.500 12h19M12 2.500c-6 6-6 13 0 19 6-6 6-13 0-19', 1.5)],
  help: [line('M8 8.500a4 4 0 1 1 5.800 3.600c-1.300.7-1.800 1.400-1.800 3.200', 3), fill(circle(12, 20, 1.900))],
  close: [line('M5.500 5.500l13 13M18.500 5.500l-13 13', 3)],
  back: [line('M11 5l-7 7 7 7M4.500 12H20', 2.8)],
  play: [fill('M7 4l13 8-13 8Z')],
  undo: [line('M5 9h9.500a5.500 5.500 0 0 1 0 11H9', 2.6), fill('M9 3.500L2.500 9 9 14.500Z')],
  refresh: [line('M19.500 9A8 8 0 1 0 20 14', 2.6), fill('M22 3.500V11h-7.500Z')],
  pause: [fill('M6 4h4.200v16H6ZM13.800 4H18v16h-4.200Z')],
  link: [line('M10 14a4.500 4.500 0 0 0 6.400 0l3-3a4.500 4.500 0 0 0-6.400-6.400l-1 1M14 10a4.500 4.500 0 0 0-6.400 0l-3 3a4.500 4.500 0 0 0 6.400 6.400l1-1', 2.4)],
  radar: [line(circle(12, 12, 9.500), 1.6), line(circle(12, 12, 5), 1.4), soft('M12 12L12 2.500a9.500 9.500 0 0 1 9 6.500Z'), fill(circle(12, 12, 2)), fill(circle(17, 15.500, 1.600))],
  infinity: [line('M12 12c-2-3-3.500-4.500-6-4.500a4.500 4.500 0 0 0 0 9c2.500 0 4-1.500 6-4.500s3.500-4.500 6-4.500a4.500 4.500 0 0 1 0 9c-2.500 0-4-1.500-6-4.500Z', 2.6)],
  bloodmoon: [fill(`${circle(12, 12, 10)}${circle(8.500, 8.500, 2.200)}${circle(14.500, 15, 3)}${circle(16.500, 8, 1.500)}`), soft(circle(8.500, 8.500, 2.200))],
  berry: [fill('M12 22.500C7 20 3 15 3.500 10.500 4 7 8 6 12 8c4-2 8-1 8.500 2.500C21 15 17 20 12 22.500ZM7.800 11.500v2h1.600v-2ZM14.600 11.500v2h1.600v-2ZM11.200 15v2h1.600v-2Z'), soft('M6 6.500C8 3.500 10.500 4 12 6c1.500-2 4-2.500 6-.5-2 0-4 1-6 3.500-2-2.500-4-3-6-2.500Z'), line('M12 6.500C12 4 13 2.500 15 1.500', 1.8)],
  wood: [soft('M7 6h10a4 6 0 0 1 0 12H7Z'), line('M7 6h10a4 6 0 0 1 0 12H7', 1.8), line('M3 12a4 6 0 1 0 8 0a4 6 0 1 0-8 0', 1.8), line('M5.800 12a1.200 2.200 0 1 0 2.400 0a1.200 2.200 0 1 0-2.400 0', 1.3)],
  leaf: [fill('M21 3C9 3 3.500 9 4.500 17.500L3 21l2 1 1.800-3C16 20.500 21.500 14 21 3Z'), soft('M6.500 18C9 12 13 9 17 7c-3 3.500-6 6.500-9 12Z')],
  bell: [fill('M12 2.500a2 2 0 0 1 2 2c3 1 4 4 4 7.500 0 3 1 4.500 2.500 5.500v1h-17v-1C5 16.500 6 15 6 12c0-3.500 1-6.500 4-7.500a2 2 0 0 1 2-2Z'), fill('M9.500 20h5a2.500 2.500 0 0 1-5 0Z')],
  trap: [line('M4 20V10a8 8 0 0 1 16 0v10', 2), line('M9 20V4.500M15 20V4.500M4 12.500h16', 1.6), fill('M2.500 19.500h19V22h-19Z')],
  wolf: [fill('M4 2l5 5h6l5-5 .5 9 2 4-5 1.500L12 22l-5.500-5.500-5-1.500 2-4Z'), soft('M7.500 11l3.500 1.500-3 1Zm9 0L13 12.500l3 1Z'), soft(circle(12, 17.500, 1.600))],
  bat: [fill('M12 7l2-3 .5 4c2.500-3 6-4 9.500-2.500-2 1.500-2.500 4-2.500 7-2-1.500-3.500-1-4.500 1-1.500-1-3-.5-5 3.500-2-4-3.500-4.500-5-3.500-1-2-2.500-2.500-4.500-1 0-3-.5-5.500-2.500-7C3.500 4 7 5 9.500 8L10 4Z')],
  boar: [fill('M5 6l3 2h8l3-2v8l-3 6H8l-3-6Z'), soft('M9 14h6v4H9Z'), line('M7 17c-3 0-5-2-5-5M17 17c3 0 5-2 5-5', 2)],
  marten: [fill('M4 4l4 3c5-1 9 1 10 5l4 2-4 2c-1 4-6 6-10 4L2 22l3-5c-2-3-2-7 0-9Z'), soft(circle(14, 12, 1.600))],
  stag: [line('M9 11L6 8V3M6 6H2.500M15 11l3-3V3M18 6h3.500', 2.2), fill('M7.500 10h9l-2 8.500L12 22l-2.500-3.500Z')],
  crow: [fill('M14 4a5 5 0 0 1 5 5l4 2-5 1c-1 5-5 8-10 8l-6 2 3-5c1-6 5-8 4-13 2 0 3 1 5 0Z'), soft(circle(15.500, 8, 1.400))],
  eclipse: [fill(`${circle(12, 12, 7.500)}`), line('M12 1v2.500M12 20.500V23M1 12h2.500M20.500 12H23M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2', 1.8), soft(circle(14.500, 10, 5))],
  roar: [fill('M3 8l4 1 3-4v14l-3-4-4 1Z'), line('M13 9.500c1.500 1.500 1.500 3.500 0 5M16.500 7c3 3 3 7 0 10M20 4.500c4.500 4.500 4.500 10.500 0 15', 2)],
  burst: [fill('M12 1l2.500 6.500L21 4l-3 6.500 5 3-6.500 1.500 1 7-5.500-4.500L6.500 22l1-7L1 13.500l5-3L3 4l6.500 3.500Z')],
  castle: [fill('M3 4h3v3h2V4h3v3h2V4h3v3h2V4h3v7h-2v11H5V11H3ZM9.500 16v6h5v-6a2.500 2.500 0 0 0-5 0Z')],
  bombs: [fill(circle(8.500, 16, 5.500)), fill(circle(17, 13, 4.500)), line('M9 11c0-4 2-7 5-8M16.500 9C16 6 15 4 14 3', 1.8), soft('M14 3c2-2 5-1.500 6 0-2 1.500-4 2-6 0Z')],
  wing: [fill('M2 5c8-2 16 0 20 6-3 0-4 .5-5 1.500l3 2c-3 0-4 .5-5 1.500l2 2.500c-7 2-14-3-15-13.500Z')],
  drop: [fill('M12 2c3 5 7.500 8.500 7.500 13a7.500 7.500 0 0 1-15 0C4.500 10.500 9 7 12 2Z'), soft('M8.500 15a3.500 4 0 0 0 3.500 4v-2a2 2 0 0 1-1.800-2Z')],
  flame: [fill('M12 1.500c1 5 7 7 7 13a7 7.500 0 0 1-14 0c0-3 1.500-5 3-6 0 2 1 3 2 3.500-1-4 0-8 2-10.500Z'), soft('M12 12c2 2.500 3.500 3.500 3.500 6a3.500 3.500 0 0 1-7 0c0-2 2-3.500 3.500-6Z')],
  sprout: [line('M12 22v-9', 2.6), fill('M12 13C11 7 7 5 2 5.500 2.500 11 6 14 12 13ZM12 11c1-6 5-9 10-8.500C21.500 8 18 12 12 11Z')],
  dash: [line('M2 7h9M2 12h6M2 17h9', 2.4), fill('M11 4l11 8-11 8 3.500-8Z')],
  axe: [line('M16 4L4 21', 3), fill('M12 3c5-2 9 0 10 4-1 4-4 6-7 6l-2-3 2-3Z')],
  pouch: [fill('M9 3h6l-1.500 4c5 2 7.500 6 7.500 10 0 3-3 5-9 5s-9-2-9-5c0-4 2.500-8 7.500-10Z'), line('M8.500 8h7', 2)],
  honey: [fill('M6 7h12l2 4v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-7ZM6 2.500h12V5H6Z'), soft('M7 12h10v5H7Z')],
  horn: [fill('M2 10.500h4L19 4v16L6 13.500H2ZM6 15h3.500l1 6H7.500Z'), line('M21.500 9v6', 2)],
  meteor: [fill('M15.500 9l1.800 3.600 3.700.6-2.800 2.800.8 4-3.500-1.900L12 20l.7-4-2.800-2.800 3.900-.6Z'), line('M2 3l8 8M7 2l5.500 5.500M2 9l5 5', 1.8)],
  paw: [fill(circle(6, 9, 2.500)), fill(circle(11, 5.500, 2.700)), fill(circle(17, 7, 2.600)), fill(circle(20, 12.500, 2.200)), fill('M12 11c3 0 6 4 6 7s-2.500 3.500-6 2.500c-3.500 1-6 .5-6-2.500s3-7 6-7Z')],
  gem: [fill('M7 3h10l5 6-10 13L2 9Z'), soft('M7 3l2 6H2ZM9 9h6l-3 13Z')],
  book: [soft('M12 6c3-3 7-3 10-1.500V19c-3-1.500-7-1.500-10 1.500Z'), line('M12 6c-3-3-7-3-10-1.500V19c3-1.500 7-1.500 10 1.500 3-3 7-3 10-1.500V4.500C19 3 15 3 12 6v14', 1.8)],
  check: [line('M4 13l5 5L20 6', 3.2)],
  warn: [fill('M12 2.500L23 21.500H1ZM11 9v6h2V9Zm0 8v2.200h2V17Z')],
  clock: [line(circle(12, 13, 9), 2), line('M12 8v5l3.500 2.500M9 2h6', 2)],
  hand: [fill('M9 12V4a2 2 0 0 1 4 0v6l5.500 1.500a2.500 2.500 0 0 1 2 3L19 22h-9l-6-7.500c-1-1.500 1-3.5 2.500-2Z')],
  eye: [line('M1.500 12S5.500 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12Z', 1.8), fill(circle(12, 12, 3.500))],
  petal: [fill('M12 2c3 1 4 4 3 6 3-1 6 0 7 3-2 3-5 3-6 2 2 2 2 6-1 8-3-1-4-4-3-6-1 2-4 4-7 3-1-3 1-6 4-6-3 0-6-2-5-5 2-2 5-2 7 0-1-2-1-4 1-5Z')],
  mist: [line('M3 7h12a3 3 0 1 0-3-3M2 12h18a3 3 0 1 1-3 3M4 17h9a2.500 2.500 0 1 1-2.500 2.500', 2)],
  snow: [line('M12 2v20M3.300 7l17.400 10M3.300 17L20.700 7M9 3.500l3 2.500 3-2.500M9 20.500l3-2.500 3 2.500', 1.8)],
  note: [fill(circle(7, 18, 3.500)), fill(circle(18, 16, 3.500)), line('M10.500 18V5l11-2.500V16', 2)],
} satisfies Record<string, readonly IconPart[]>;

export type IconName = keyof typeof ICONS;

/** emoji còn nằm trong dữ liệu game (catalog, rune, tướng…) → icon tương ứng lúc hiển thị */
const FROM_EMOJI: Record<string, IconName> = {
  '🍓': 'berry', '🪵': 'wood', '🌿': 'leaf', '🦉': 'owl', '🐻': 'bear', '🔔': 'bell', '🐇': 'trap', '🦊': 'fox', '🐰': 'rabbit',
  '🏹': 'bow', '🛡️': 'shield', '🔥': 'flame', '🩸': 'drop', '📜': 'scroll', '🌱': 'sprout', '💥': 'burst', '🏰': 'castle', '🍒': 'bombs',
  '🌕': 'bloodmoon', '🪽': 'wing', '🐺': 'wolf', '🦇': 'bat', '🐗': 'boar', '🦨': 'marten', '🦌': 'stag', '🪓': 'axe', '🎒': 'pouch',
  '🍯': 'honey', '💨': 'dash', '✨': 'spark', '📣': 'horn', '🌠': 'meteor', '👑': 'crown', '🐦‍⬛': 'crow', '🌘': 'eclipse', '🌑': 'eclipse',
};

export const iconFor = (emoji: string): IconName => FROM_EMOJI[emoji] ?? 'paw';

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {(ICONS[name] as readonly IconPart[]).map((p, i) =>
        p.line ? (
          <path key={i} d={p.d} fill="none" stroke="currentColor" strokeWidth={p.line} strokeLinecap="round" strokeLinejoin="round" opacity={p.soft ? 0.5 : 1} />
        ) : (
          <path key={i} d={p.d} fill="currentColor" fillRule="evenodd" opacity={p.soft ? 0.5 : 1} />
        ),
      )}
    </svg>
  );
}

export const Glyph = ({ emoji, className }: { emoji: string; className?: string }) => <Icon name={iconFor(emoji)} className={className} />;

/** vẽ icon lên canvas 2D (huy hiệu và hạt trong cảnh 3D) */
export function drawIcon(g: CanvasRenderingContext2D, name: IconName, cx: number, cy: number, size: number, color: string): void {
  g.save();
  g.translate(cx - size / 2, cy - size / 2);
  g.scale(size / 24, size / 24);
  g.fillStyle = g.strokeStyle = color;
  g.lineCap = g.lineJoin = 'round';
  for (const p of ICONS[name] as readonly IconPart[]) {
    g.globalAlpha = p.soft ? 0.5 : 1;
    if (p.line) {
      g.lineWidth = p.line;
      g.stroke(new Path2D(p.d));
    } else g.fill(new Path2D(p.d), 'evenodd');
  }
  g.restore();
}
