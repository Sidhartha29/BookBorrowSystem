import {
  AppBar,
  Box,
  Button,
  Container,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material'
import { Link as RouterLink, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const linkStyles = {
  color: 'rgba(255,255,255,0.85)',
  textDecoration: 'none',
  px: 1,
  py: 0.5,
  borderRadius: 1,
  '&.active': {
    color: '#fff',
    bgcolor: 'rgba(255,255,255,0.2)',
  },
}

export function AppShell() {
  const { logout, user } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <Box minHeight="100vh">
      <AppBar
        position="static"
        sx={{
          background:
            'linear-gradient(100deg, #0f4ea8 0%, #1666d8 45%, #0f766e 100%)',
        }}
      >
        <Toolbar>
          <Typography
            variant="h6"
            component={RouterLink}
            to="/catalog"
            sx={{ color: '#fff', textDecoration: 'none', fontWeight: 700 }}
          >
            BookBorrow Web
          </Typography>

          <Stack direction="row" spacing={1.5} ml={4} sx={{ flexGrow: 1 }}>
            <Box component={NavLink} to="/catalog" sx={linkStyles}>
              Catalog
            </Box>
            <Box component={NavLink} to="/account" sx={linkStyles}>
              Account
            </Box>
          </Stack>

          <Stack direction="row" spacing={2} alignItems="center">
            <Typography variant="body2" color="rgba(255,255,255,0.92)">
              {user?.email}
            </Typography>
            <Button variant="outlined" color="inherit" onClick={handleLogout}>
              Logout
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  )
}
