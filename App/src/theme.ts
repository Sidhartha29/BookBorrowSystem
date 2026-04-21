import { createTheme } from '@mui/material/styles'

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1666d8',
    },
    secondary: {
      main: '#0f766e',
    },
    success: {
      main: '#2e7d32',
    },
    warning: {
      main: '#b26a00',
    },
    background: {
      default: '#f4f6fb',
      paper: '#ffffff',
    },
  },
  shape: {
    borderRadius: 14,
  },
  typography: {
    fontFamily: "'Poppins', 'Trebuchet MS', 'Segoe UI', sans-serif",
    h4: {
      fontWeight: 700,
      letterSpacing: '0.2px',
    },
    h5: {
      fontWeight: 700,
    },
    h6: {
      fontWeight: 700,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
    },
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          boxShadow: '0 12px 24px rgba(33, 60, 103, 0.08)',
          border: '1px solid rgba(22, 102, 216, 0.08)',
        },
      },
    },
  },
})
