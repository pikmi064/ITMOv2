import { createTheme } from '@mui/material/styles';

export const colors = {
  hero: '#281a40',
  heroText: '#eee4ff',
  border: '#e3daed',
  soft: '#f5effb',
  softBorder: '#bcabcf',
  focus: '#7040b8',
};

export const theme = createTheme({
  spacing: 8,
  shape: { borderRadius: 12 },
  palette: {
    primary: { main: '#572a9e' },
    text: { primary: '#241b35', secondary: '#594d69' },
    background: { default: '#f8f6fb', paper: '#fff' },
    divider: colors.border,
  },
  typography: {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    h1: { fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 750, letterSpacing: '-0.045em' },
    h2: { fontSize: '1.375rem', fontWeight: 750, letterSpacing: '-0.025em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        '.MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 2 },
        '.MuiOutlinedInput-root:has(input:focus-visible)': { outline: `2px solid ${colors.focus}`, outlineOffset: 2 },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          minHeight: 44,
          '&.Mui-focusVisible': { outline: `2px solid ${colors.focus}`, outlineOffset: 3 },
        },
      },
    },
    MuiCard: { defaultProps: { variant: 'outlined' } },
  },
});
