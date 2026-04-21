import { Alert, Box, Button, Card, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectPath = (location.state as { from?: string } | undefined)?.from

  if (user) {
    return <Navigate to={redirectPath ?? '/catalog'} replace />
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      await login(email, password)
      navigate(redirectPath ?? '/catalog', { replace: true })
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : 'Login failed.'
      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Box
      minHeight="100vh"
      display="grid"
      sx={{ placeItems: 'center', px: 2 }}
    >
      <Card sx={{ width: '100%', maxWidth: 460, p: 4 }}>
        <Stack spacing={2.5} component="form" onSubmit={handleSubmit}>
          <Box>
            <Typography variant="h4">Welcome Back</Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>
              Login to borrow and track books from your personal dashboard.
            </Typography>
          </Box>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            fullWidth
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            fullWidth
          />

          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Login'}
          </Button>

          <Typography variant="body2" textAlign="center">
            Need an account?{' '}
            <Box component={RouterLink} to="/register" sx={{ color: 'primary.main' }}>
              Register
            </Box>
          </Typography>
        </Stack>
      </Card>
    </Box>
  )
}
