import {
  Alert,
  Card,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getUserBorrowRecords } from '../services/libraryService'
import type { BorrowRecord } from '../types'

function formatDate(dateIso: string | null) {
  if (!dateIso) {
    return 'Not returned'
  }

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
  }).format(new Date(dateIso))
}

function isOverdue(record: BorrowRecord) {
  if (record.status !== 'borrowed') {
    return false
  }

  return new Date(record.dueDate).getTime() < Date.now()
}

export function DashboardPage() {
  const { user } = useAuth()
  const [records, setRecords] = useState<BorrowRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadRecords = async () => {
      if (!user) {
        return
      }

      setLoading(true)
      setError('')

      try {
        const result = await getUserBorrowRecords(user.uid)
        setRecords(result)
      } catch (loadError) {
        const message =
          loadError instanceof Error
            ? loadError.message
            : 'Failed to load borrowing history.'
        setError(message)
      } finally {
        setLoading(false)
      }
    }

    void loadRecords()
  }, [user])

  const overdueRecords = useMemo(
    () => records.filter((record) => isOverdue(record)),
    [records],
  )

  const activeCount = useMemo(
    () => records.filter((record) => record.status === 'borrowed').length,
    [records],
  )

  return (
    <Stack spacing={3}>
      <Typography variant="h4">Account Dashboard</Typography>
      <Typography variant="body1" color="text.secondary">
        Manage your borrowing activity and monitor due dates.
      </Typography>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Logged In As
            </Typography>
            <Typography variant="h6">{user?.email}</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Active Borrowed Books
            </Typography>
            <Typography variant="h6">{activeCount}</Typography>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2.5 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Overdue Books
            </Typography>
            <Typography variant="h6" color={overdueRecords.length ? 'error.main' : 'success.main'}>
              {overdueRecords.length}
            </Typography>
          </Card>
        </Grid>
      </Grid>

      {overdueRecords.length > 0 && (
        <Alert severity="warning">
          You have {overdueRecords.length} overdue book
          {overdueRecords.length > 1 ? 's' : ''}. Please return them as soon as possible.
        </Alert>
      )}

      <Card sx={{ p: 2 }}>
        <Typography variant="h6" mb={2}>
          Borrowing History
        </Typography>

        {loading ? (
          <Typography color="text.secondary">Loading history...</Typography>
        ) : records.length === 0 ? (
          <Alert severity="info">
            No borrowing records found. Start from the catalog to borrow your first book.
          </Alert>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Book</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Borrow Date</TableCell>
                  <TableCell>Due Date</TableCell>
                  <TableCell>Return Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {records.map((record) => (
                  <TableRow key={record.id} hover>
                    <TableCell>
                      <Typography
                        component={RouterLink}
                        to={`/books/${record.bookId}`}
                        sx={{ color: 'primary.main', textDecoration: 'none' }}
                      >
                        {record.bookTitle}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={isOverdue(record) ? 'Overdue' : record.status}
                        color={
                          isOverdue(record)
                            ? 'error'
                            : record.status === 'returned'
                              ? 'success'
                              : 'warning'
                        }
                      />
                    </TableCell>
                    <TableCell>{formatDate(record.borrowDate)}</TableCell>
                    <TableCell>{formatDate(record.dueDate)}</TableCell>
                    <TableCell>{formatDate(record.returnDate)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Stack>
  )
}
