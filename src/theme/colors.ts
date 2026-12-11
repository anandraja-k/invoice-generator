/**
 * Colour tokens.
 *
 * A deep navy primary with a brighter blue accent on a cool grey canvas: the palette
 * of a serious business tool rather than a consumer app. Both schemes define the same
 * token names so no component ever branches on the current mode.
 */

export interface Palette {
  primary: string;
  primaryDark: string;
  primarySoft: string;
  onPrimary: string;

  accent: string;
  accentSoft: string;

  background: string;
  surface: string;
  surfaceAlt: string;
  surfaceSunken: string;

  text: string;
  textMuted: string;
  textSubtle: string;
  onAccent: string;

  border: string;
  borderStrong: string;

  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  neutral: string;
  neutralSoft: string;

  shadow: string;
  overlay: string;
}

export const lightPalette: Palette = {
  primary: '#0F2B5B',
  primaryDark: '#091C3D',
  primarySoft: '#E7EDF8',
  onPrimary: '#FFFFFF',

  accent: '#1E6BE6',
  accentSoft: '#E4EEFD',

  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceAlt: '#FAFBFD',
  surfaceSunken: '#EEF1F6',

  text: '#111A2B',
  textMuted: '#5A6780',
  textSubtle: '#8A94A6',
  onAccent: '#FFFFFF',

  border: '#E2E7EF',
  borderStrong: '#CBD3E0',

  success: '#0F7B43',
  successSoft: '#E3F5EB',
  warning: '#9A6100',
  warningSoft: '#FDF0DB',
  danger: '#B3261E',
  dangerSoft: '#FBE7E6',
  info: '#1E6BE6',
  infoSoft: '#E4EEFD',
  neutral: '#5A6780',
  neutralSoft: '#EDF0F5',

  shadow: '#0F2B5B',
  overlay: 'rgba(9, 28, 61, 0.45)',
};

export const darkPalette: Palette = {
  primary: '#4E8BF0',
  primaryDark: '#3B72CC',
  primarySoft: '#16233A',
  onPrimary: '#0A1120',

  accent: '#5C9BFF',
  accentSoft: '#152540',

  background: '#0B1220',
  surface: '#141D2E',
  surfaceAlt: '#18233A',
  surfaceSunken: '#0F1827',

  text: '#EAEFF7',
  textMuted: '#9AA7BD',
  textSubtle: '#6F7C93',
  onAccent: '#0A1120',

  border: '#243047',
  borderStrong: '#31405C',

  success: '#4ED08A',
  successSoft: '#12291F',
  warning: '#E0A44A',
  warningSoft: '#2A2113',
  danger: '#F2837C',
  dangerSoft: '#2E1917',
  info: '#5C9BFF',
  infoSoft: '#152540',
  neutral: '#9AA7BD',
  neutralSoft: '#1C2637',

  shadow: '#000000',
  overlay: 'rgba(0, 0, 0, 0.6)',
};
