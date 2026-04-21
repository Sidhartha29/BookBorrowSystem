import {
  Alert,
  Box,
  Grid,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useEffect, useMemo, useState } from 'react'
import { BookCard } from '../components/books/BookCard'
import { getBooks } from '../services/libraryService'
import type { Book } from '../types'

export function CatalogPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'borrowed'>(
    'all',
  )
  const [genreFilter, setGenreFilter] = useState('all')

  useEffect(() => {
    const loadBooks = async () => {
      setLoading(true)
      setError('')
      try {
        const result = await getBooks()
        setBooks(result)
      } catch (loadError) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'Failed to load catalog.'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    void loadBooks()
  }, [])

  const genres = useMemo(
    () => ['all', ...new Set(books.map((book) => book.genre))],
    [books],
  )

  const filteredBooks = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    return books.filter((book) => {
      const matchesSearch =
        book.title.toLowerCase().includes(normalizedSearch) ||
        book.author.toLowerCase().includes(normalizedSearch)
      const matchesStatus =
        statusFilter === 'all' ? true : book.status === statusFilter
      const matchesGenre = genreFilter === 'all' ? true : book.genre === genreFilter

      return matchesSearch && matchesStatus && matchesGenre
    })
  }, [books, searchTerm, statusFilter, genreFilter])

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Book Catalog</Typography>
        <Typography variant="body1" color="text.secondary" mt={1}>
          Search, filter, and browse books available in the borrowing system.
        </Typography>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            label="Search by title or author"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            fullWidth
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <TextField
            select
            label="Status"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as 'all' | 'available' | 'borrowed',
              )
            }
            fullWidth
          >
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="available">Available</MenuItem>
            <MenuItem value="borrowed">Borrowed</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <TextField
            select
            label="Genre"
            value={genreFilter}
            onChange={(event) => setGenreFilter(event.target.value)}
            fullWidth
          >
            {genres.map((genre) => (
              <MenuItem value={genre} key={genre}>
                {genre === 'all' ? 'All Genres' : genre}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
      </Grid>

      {loading ? (
        <Typography color="text.secondary">Loading books...</Typography>
      ) : filteredBooks.length === 0 ? (
        <Alert severity="info">No books matched your current filters.</Alert>
      ) : (
        <Grid container spacing={2.5}>
          {filteredBooks.map((book) => (
            <Grid key={book.id} size={{ xs: 12, sm: 6, md: 4 }}>
              <BookCard book={book} />
            </Grid>
          ))}
        </Grid>
      )}
    </Stack>
  )
}
