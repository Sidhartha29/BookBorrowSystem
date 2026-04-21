import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Divider,
  Grid,
  Stack,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/common/ConfirmDialog'
import { useAuth } from '../context/AuthContext'
import { borrowBook, getBookById, returnBook } from '../services/libraryService'
import type { Book } from '../types'

function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
  }).format(new Date(isoDate))
}

export function BookDetailsPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const { user } = useAuth()

  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [borrowModalOpen, setBorrowModalOpen] = useState(false)
  const [returnModalOpen, setReturnModalOpen] = useState(false)
  const [feedback, setFeedback] = useState('')

  const reloadBook = async () => {
    if (!bookId) {
      setBook(null)
      return
    }

    const result = await getBookById(bookId)
    setBook(result)
  }

  useEffect(() => {
    const loadBook = async () => {
      setLoading(true)
      setError('')

      try {
        await reloadBook()
      } catch (loadError) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'Unable to load book details.'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    void loadBook()
  }, [bookId])

  const canBorrow = useMemo(
    () => Boolean(user && book && book.status === 'available'),
    [user, book],
  )
  const canReturn = useMemo(
    () => Boolean(user && book && book.status === 'borrowed' && book.borrowedBy === user.uid),
    [user, book],
  )

  const handleBorrow = async () => {
    if (!book || !user) {
      return
    }

    setError('')
    setFeedback('')

    try {
      // Borrow period is set to 14 days from today.
      const dueDate = new Date()
      dueDate.setDate(dueDate.getDate() + 14)

      await borrowBook(book, user.uid, dueDate)
      setFeedback(`Book borrowed successfully. Due on ${formatDate(dueDate.toISOString())}.`)
      await reloadBook()
    } catch (borrowError) {
      const message =
        borrowError instanceof Error
          ? borrowError.message
          : 'Unable to borrow this book right now.'
      setError(message)
    } finally {
      setBorrowModalOpen(false)
    }
  }

  const handleReturn = async () => {
    if (!book || !user) {
      return
    }

    setError('')
    setFeedback('')

    try {
      await returnBook(book.id, user.uid)
      setFeedback('Book returned successfully and status set to available.')
      await reloadBook()
    } catch (returnError) {
      const message =
        returnError instanceof Error
          ? returnError.message
          : 'Unable to return this book right now.'
      setError(message)
    } finally {
      setReturnModalOpen(false)
    }
  }

  if (loading) {
    return <Typography color="text.secondary">Loading details...</Typography>
  }

  if (!book) {
    return (
      <Stack spacing={2}>
        <Alert severity="warning">Book not found.</Alert>
        <Button component={RouterLink} to="/catalog" variant="contained">
          Back to Catalog
        </Button>
      </Stack>
    )
  }

  const isAvailable = book.status === 'available'

  return (
    <Stack spacing={3}>
      <Button component={RouterLink} to="/catalog" variant="text" sx={{ width: 'fit-content' }}>
        Back to Catalog
      </Button>

      {error && <Alert severity="error">{error}</Alert>}
      {feedback && <Alert severity="success">{feedback}</Alert>}

      <Card sx={{ p: { xs: 2, md: 3 } }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Box
              component="img"
              src={book.coverUrl}
              alt={book.title}
              sx={{
                width: '100%',
                maxHeight: 420,
                objectFit: 'cover',
                borderRadius: 2,
                border: '1px solid rgba(22, 102, 216, 0.12)',
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 8 }}>
            <Stack spacing={2}>
              <Stack direction="row" spacing={1}>
                <Chip
                  label={isAvailable ? 'Available' : 'Borrowed'}
                  color={isAvailable ? 'success' : 'warning'}
                />
                <Chip label={book.genre} variant="outlined" />
              </Stack>

              <Typography variant="h4">{book.title}</Typography>
              <Typography variant="h6" color="text.secondary">
                by {book.author}
              </Typography>

              <Divider />

              <Typography variant="body1" color="text.secondary">
                {book.summary}
              </Typography>

              <Stack direction="row" spacing={1.5} pt={1}>
                <Button
                  variant="contained"
                  color="primary"
                  disabled={!canBorrow}
                  onClick={() => setBorrowModalOpen(true)}
                >
                  Borrow Book
                </Button>
                <Button
                  variant="outlined"
                  color="warning"
                  disabled={!canReturn}
                  onClick={() => setReturnModalOpen(true)}
                >
                  Return Book
                </Button>
              </Stack>

              {!isAvailable && !canReturn && (
                <Alert severity="info">
                  This book is currently borrowed by another user.
                </Alert>
              )}
            </Stack>
          </Grid>
        </Grid>
      </Card>

      <ConfirmDialog
        open={borrowModalOpen}
        onCancel={() => setBorrowModalOpen(false)}
        onConfirm={handleBorrow}
        title="Confirm Borrow"
        message="Do you want to borrow this book? It will be due in 14 days."
        confirmLabel="Borrow"
        confirmColor="primary"
      />

      <ConfirmDialog
        open={returnModalOpen}
        onCancel={() => setReturnModalOpen(false)}
        onConfirm={handleReturn}
        title="Confirm Return"
        message="Do you want to return this book and make it available to others?"
        confirmLabel="Return"
        confirmColor="warning"
      />
    </Stack>
  )
}
