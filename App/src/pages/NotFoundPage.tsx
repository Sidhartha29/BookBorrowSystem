import { Box, Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <Box minHeight="100vh" display="grid" sx={{ placeItems: 'center', px: 2 }}>
      <Stack spacing={2} alignItems="center" textAlign="center">
        <Typography variant="h3">Page Not Found</Typography>
        <Typography variant="body1" color="text.secondary">
          The page you requested does not exist or was moved.
        </Typography>
        <Button variant="contained" component={RouterLink} to="/catalog">
          Go to Catalog
        </Button>
      </Stack>
    </Box>
  )
}
