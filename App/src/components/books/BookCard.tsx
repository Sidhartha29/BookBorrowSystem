import {
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  Stack,
  Typography,
} from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import type { Book } from '../../types'

interface BookCardProps {
  book: Book
}

export function BookCard({ book }: BookCardProps) {
  const isAvailable = book.status === 'available'

  return (
    <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <CardMedia
        component="img"
        height="220"
        image={book.coverUrl}
        alt={book.title}
        sx={{ objectFit: 'cover' }}
      />

      <CardContent sx={{ flexGrow: 1 }}>
        <Stack direction="row" justifyContent="space-between" spacing={1} mb={1}>
          <Chip
            label={isAvailable ? 'Available' : 'Borrowed'}
            color={isAvailable ? 'success' : 'warning'}
            size="small"
          />
          <Chip label={book.genre} size="small" variant="outlined" />
        </Stack>

        <Typography variant="h6" gutterBottom>
          {book.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          by {book.author}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {book.summary}
        </Typography>
      </CardContent>

      <CardActions>
        <Button
          fullWidth
          component={RouterLink}
          to={`/books/${book.id}`}
          variant="contained"
        >
          View Details
        </Button>
      </CardActions>
    </Card>
  )
}
