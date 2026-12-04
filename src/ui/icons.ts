export interface IconShape {
  tag: 'path' | 'rect' | 'circle';
  attributes: Record<string, string | number>;
  isFillLayer: boolean;
}

function outline(tag: IconShape['tag'], attributes: Record<string, string | number>): IconShape {
  return { tag, attributes, isFillLayer: false };
}

function fillLayer(tag: IconShape['tag'], attributes: Record<string, string | number>): IconShape {
  return { tag, attributes, isFillLayer: true };
}

const SHIELD_PATH = 'M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6l7-3z';
const EYE_PATH = 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z';
const SPEECH_BUBBLE_PATH = 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z';
const TRIANGLE_PATH = 'M10.3 4.2a2 2 0 0 1 3.4 0l7.6 13.3a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3z';
const SPARKLE_PATH = 'M10 4l1.6 4.4a3 3 0 0 0 1.8 1.8L17.8 11.8l-4.4 1.6a3 3 0 0 0-1.8 1.8L10 19.6l-1.6-4.4a3 3 0 0 0-1.8-1.8L2.2 11.8l4.4-1.6a3 3 0 0 0 1.8-1.8z';
const TRASH_PATH = 'M6 7h12l-1 12.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19.5z';
const TICKET_PATH = 'M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z';
const SMALL_EYE_PATH = 'M6.5 12s2-3.5 5.5-3.5 5.5 3.5 5.5 3.5-2 3.5-5.5 3.5S6.5 12 6.5 12z';

export const ICON_SHAPES = {
  'shield-check': [fillLayer('path', { d: SHIELD_PATH }), outline('path', { d: SHIELD_PATH }), outline('path', { d: 'M9 12l2.2 2.2L15.5 10' })],
  'shield-off': [fillLayer('path', { d: SHIELD_PATH }), outline('path', { d: SHIELD_PATH }), outline('path', { d: 'M5 5l14 14' })],
  'film-alert': [
    fillLayer('rect', { x: 7, y: 4, width: 10, height: 16 }),
    outline('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }),
    outline('path', { d: 'M7 4v16M17 4v16M3 8.5h4M3 15.5h4M17 8.5h4M17 15.5h4' }),
    outline('path', { d: 'M12 8.5v4M12 15.5v.01' }),
  ],
  'download-alert': [
    fillLayer('rect', { x: 4, y: 15, width: 16, height: 5, rx: 2 }),
    outline('path', { d: 'M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3' }),
    outline('path', { d: 'M12 3.5v10M8 9.5l4 4 4-4' }),
  ],
  'speech-alert': [fillLayer('path', { d: SPEECH_BUBBLE_PATH }), outline('path', { d: SPEECH_BUBBLE_PATH }), outline('path', { d: 'M12 7.5v4M12 14v.01' })],
  'eye-off': [
    fillLayer('path', { d: EYE_PATH }),
    outline('path', { d: EYE_PATH }),
    outline('circle', { cx: 12, cy: 12, r: 2.8 }),
    outline('path', { d: 'M4 4l16 16' }),
  ],
  'triangle-alert': [fillLayer('path', { d: TRIANGLE_PATH }), outline('path', { d: TRIANGLE_PATH }), outline('path', { d: 'M12 9.5v4M12 16.8v.01' })],
  'scan-eye': [
    outline('path', { d: 'M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2' }),
    fillLayer('path', { d: SMALL_EYE_PATH }),
    outline('path', { d: SMALL_EYE_PATH }),
    outline('circle', { cx: 12, cy: 12, r: 1.5 }),
  ],
  sparkle: [fillLayer('path', { d: SPARKLE_PATH }), outline('path', { d: SPARKLE_PATH }), outline('path', { d: 'M18.5 2.5v4M16.5 4.5h4' })],
  key: [
    fillLayer('circle', { cx: 8, cy: 15, r: 4.5 }),
    outline('circle', { cx: 8, cy: 15, r: 4.5 }),
    outline('circle', { cx: 8, cy: 15, r: 1.2 }),
    outline('path', { d: 'M11.3 11.7L19.5 3.5M16 7l2.5 2.5M13.8 9.2l2 2' }),
  ],
  gauge: [fillLayer('path', { d: 'M3.5 16a8.5 8.5 0 0 1 17 0z' }), outline('path', { d: 'M3.5 16a8.5 8.5 0 0 1 17 0M3.5 16h17M12 16l3.5-5' })],
  clapper: [
    fillLayer('rect', { x: 3, y: 9, width: 18, height: 11, rx: 2 }),
    outline('rect', { x: 3, y: 9, width: 18, height: 11, rx: 2 }),
    outline('rect', { x: 3, y: 4, width: 18, height: 5, rx: 1.5 }),
    outline('path', { d: 'M9 4L7 9M14 4l-2 5M19 4l-2 5' }),
  ],
  pause: [
    fillLayer('rect', { x: 6, y: 5, width: 4, height: 14, rx: 1.5 }),
    fillLayer('rect', { x: 14, y: 5, width: 4, height: 14, rx: 1.5 }),
    outline('rect', { x: 6, y: 5, width: 4, height: 14, rx: 1.5 }),
    outline('rect', { x: 14, y: 5, width: 4, height: 14, rx: 1.5 }),
  ],
  play: [fillLayer('path', { d: 'M8 5.5v13l10-6.5z' }), outline('path', { d: 'M8 5.5v13l10-6.5z' })],
  image: [
    fillLayer('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }),
    outline('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }),
    outline('circle', { cx: 8.5, cy: 9.5, r: 1.5 }),
    outline('path', { d: 'M21 16l-5-5-9 9' }),
  ],
  ticket: [fillLayer('path', { d: TICKET_PATH }), outline('path', { d: TICKET_PATH }), outline('path', { d: 'M14 7v2M14 11v2M14 15v2' })],
  people: [
    fillLayer('circle', { cx: 9, cy: 8, r: 3.5 }),
    outline('circle', { cx: 9, cy: 8, r: 3.5 }),
    outline('path', { d: 'M3 20a6 6 0 0 1 12 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6 6 0 0 1 3 5.8' }),
  ],
  hashtag: [outline('path', { d: 'M5 9h15M4 15h15M10 4L8 20M16 4l-2 16' })],
  sliders: [
    outline('path', { d: 'M4 7h10M18 7h2M4 17h4M12 17h8' }),
    fillLayer('circle', { cx: 16, cy: 7, r: 2 }),
    outline('circle', { cx: 16, cy: 7, r: 2 }),
    fillLayer('circle', { cx: 10, cy: 17, r: 2 }),
    outline('circle', { cx: 10, cy: 17, r: 2 }),
  ],
  lock: [
    fillLayer('rect', { x: 5, y: 10, width: 14, height: 11, rx: 2.5 }),
    outline('rect', { x: 5, y: 10, width: 14, height: 11, rx: 2.5 }),
    outline('path', { d: 'M8 10V7.5a4 4 0 0 1 8 0V10M12 14v3' }),
  ],
  trash: [fillLayer('path', { d: TRASH_PATH }), outline('path', { d: TRASH_PATH }), outline('path', { d: 'M4 7h16M9 7V4.5h6V7M10 11v6M14 11v6' })],
  plus: [outline('path', { d: 'M12 5v14M5 12h14' })],
  check: [outline('path', { d: 'M5 12l5 5L20 7' })],
  'chevron-left': [outline('path', { d: 'M15 5l-7 7 7 7' })],
  'chevron-right': [outline('path', { d: 'M9 5l7 7-7 7' })],
  'external-link': [outline('path', { d: 'M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4' })],
};

export type IconName = keyof typeof ICON_SHAPES;
