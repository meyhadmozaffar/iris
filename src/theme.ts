import { Platform } from 'react-native';

// Palette drawn from the iris flower: deep violet falls, lavender standards,
// the golden "beard" at the throat, and the green of the stem.
export const colors = {
  iris950: '#1E1036',
  iris900: '#2A1650',
  iris800: '#3A1F6E',
  iris700: '#4B2A8C',
  iris600: '#6342B5',
  iris500: '#7B5CD6',
  iris400: '#9C84E6',
  iris300: '#B9A6F0',
  iris200: '#D8CCF7',
  iris100: '#EEE8FB',
  iris50: '#F8F5FE',
  beard: '#F4C430',
  beardSoft: '#FBE7A1',
  // Closing-soon highlight: a deeper metallic gold than the beard accent.
  gold: '#D4A22C',
  goldLight: '#F7D774',
  goldInk: '#4A3300',
  stem: '#4F7A5A',
  ink: '#1E1433',
  muted: '#6E6487',
  line: '#E2DAF5',
  white: '#FFFFFF',
  wall: '#F3EEF9',
};

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' }),
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };

export const shadow = Platform.select({
  web: { boxShadow: '0 6px 20px rgba(42, 22, 80, 0.12)' } as object,
  default: {
    shadowColor: colors.iris900,
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
});

/** Removes the browser's focus outline on web text inputs; the field's own border shows focus. */
export const noWebOutline = Platform.select({ web: { outlineStyle: 'none' } as object, default: {} });
