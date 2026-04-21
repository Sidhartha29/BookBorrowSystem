import { Alert, Box, Button, Card, Stack, TextField, Typography } from '@mui/material'
import { useState } from 'react'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function RegisterPage() {
  const { register, user } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/catalog" replace />
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must have at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)

    try {
      await register(email, password)
      navigate('/catalog', { replace: true })
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : 'Registration failed.'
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
            <Typography variant="h4">Create Account</Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>
              Register to start borrowing books from the digital catalog.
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
          <TextField
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            fullWidth
          />

          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Register'}
          </Button>

          <Typography variant="body2" textAlign="center">
            Already have an account?{' '}
            <Box component={RouterLink} to="/login" sx={{ color: 'primary.main' }}>
              Login
            </Box>
          </Typography>
        </Stack>
      </Card>
    </Box>
  )
}
