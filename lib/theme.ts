// Applies the saved font and colour to <html> as data attributes; the CSS
// tokens switch on them.
import { COLORS, FONTS, STORAGE_KEY, type Settings } from './settings';

export function applyTheme({ font, color }: Pick<Settings, 'font' | 'color'>): void {
  document.documentElement.dataset.font = font;
  document.documentElement.dataset.color = color;
}

// Runs inline in <head> before first paint, so a saved theme never flashes
// the default red. Kept tiny and defensive: anything unexpected is ignored
// and React applies the parsed settings once it loads.
export const themeScript = `try{var s=JSON.parse(localStorage.getItem('${STORAGE_KEY}'));if(s){var d=document.documentElement;if(/^(${FONTS.join('|')})$/.test(s.font))d.dataset.font=s.font;if(/^(${COLORS.join('|')})$/.test(s.color))d.dataset.color=s.color}}catch(e){}`;
