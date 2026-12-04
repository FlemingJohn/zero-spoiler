export async function loadOverlayFont(): Promise<void> {
  const fontUrl = chrome.runtime.getURL('fonts/Geist-Variable.woff2');
  const response = await fetch(fontUrl);
  const fontData = await response.arrayBuffer();
  const font = new FontFace('Zero Spoiler Geist', fontData, { weight: '100 900' });
  await font.load();
  document.fonts.add(font);
}
