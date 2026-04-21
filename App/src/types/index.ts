export type BookStatus = 'available' | 'borrowed'

export interface Book {
  id: string
  title: string
  author: string
  genre: string
  summary: string
  coverUrl: string
  status: BookStatus
  borrowedBy: string | null
}

export interface BorrowRecord {
  id: string
  userId: string
  bookId: string
  bookTitle: string
  borrowDate: string
  dueDate: string
  returnDate: string | null
  status: 'borrowed' | 'returned'
}

export interface AppUser {
  uid: string
  email: string
}
