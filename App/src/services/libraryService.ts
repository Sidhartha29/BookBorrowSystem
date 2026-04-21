import {
  collection,
  doc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  query,
  runTransaction,
  setDoc,
  where,
} from 'firebase/firestore'
import { db, hasFirebaseConfig } from '../firebase/config'
import { seedBooks } from './demoData'
import type { Book, BorrowRecord } from '../types'

const DEMO_BOOKS_KEY = 'bookborrow_demo_books'
const DEMO_RECORDS_KEY = 'bookborrow_demo_records'
const FIREBASE_BOOKS_TIMEOUT_MS = 2500

let firebaseSeedChecked = false

function randomId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function readDemoBooks(): Book[] {
  const raw = localStorage.getItem(DEMO_BOOKS_KEY)
  if (!raw) {
    localStorage.setItem(DEMO_BOOKS_KEY, JSON.stringify(seedBooks))
    return structuredClone(seedBooks)
  }

  const books = JSON.parse(raw) as Book[]
  const existingIds = new Set(books.map((book) => book.id))
  const missingBooks = seedBooks.filter((book) => !existingIds.has(book.id))

  if (missingBooks.length > 0) {
    const merged = [...books, ...missingBooks]
    localStorage.setItem(DEMO_BOOKS_KEY, JSON.stringify(merged))
    return merged
  }

  return books
}

function writeDemoBooks(data: Book[]) {
  localStorage.setItem(DEMO_BOOKS_KEY, JSON.stringify(data))
}

function readDemoRecords(): BorrowRecord[] {
  const raw = localStorage.getItem(DEMO_RECORDS_KEY)
  if (!raw) {
    localStorage.setItem(DEMO_RECORDS_KEY, JSON.stringify([]))
    return []
  }

  return JSON.parse(raw) as BorrowRecord[]
}

function writeDemoRecords(data: BorrowRecord[]) {
  localStorage.setItem(DEMO_RECORDS_KEY, JSON.stringify(data))
}

function parseDateField(value: unknown): string {
  if (!value) {
    return ''
  }

  if (typeof value === 'string') {
    return value
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate().toISOString()
  }

  return String(value)
}

async function ensureFirebaseSeedData() {
  if (firebaseSeedChecked) {
    return
  }

  if (!db) {
    return
  }

  const firestore = db

  const booksRef = collection(firestore, 'Books')
  const snapshot = await getDocsFromServer(booksRef)
  const existingIds = new Set(snapshot.docs.map((bookDoc) => bookDoc.id))
  const missingBooks = seedBooks.filter((book) => !existingIds.has(book.id))

  if (missingBooks.length === 0) {
    firebaseSeedChecked = true
    return
  }

  await Promise.all(
    missingBooks.map((book) =>
      setDoc(doc(firestore, 'Books', book.id), {
        title: book.title,
        author: book.author,
        genre: book.genre,
        summary: book.summary,
        coverUrl: book.coverUrl,
        status: book.status,
        borrowedBy: book.borrowedBy,
      }),
    ),
  )

  firebaseSeedChecked = true
}

function mapAndSortFirebaseBooks(snapshot: Awaited<ReturnType<typeof getDocsFromServer>>) {
  return snapshot.docs
    .map((bookDoc) => {
      const data = bookDoc.data() as Record<string, unknown>
      return {
        id: bookDoc.id,
        title: String(data.title ?? ''),
        author: String(data.author ?? ''),
        genre: String(data.genre ?? ''),
        summary: String(data.summary ?? ''),
        coverUrl: String(data.coverUrl ?? ''),
        status: data.status === 'borrowed' ? 'borrowed' : 'available',
        borrowedBy: typeof data.borrowedBy === 'string' ? data.borrowedBy : null,
      } as Book
    })
    .sort((a, b) => a.title.localeCompare(b.title))
}

function getDemoUserBorrowRecords(userId: string): BorrowRecord[] {
  return readDemoRecords()
    .filter((record) => record.userId === userId)
    .sort(
      (a, b) =>
        new Date(b.borrowDate).getTime() - new Date(a.borrowDate).getTime(),
    )
}

function borrowBookInDemo(book: Book, userId: string, nowIso: string, dueIso: string) {
  const books = readDemoBooks()
  const target = books.find((item) => item.id === book.id)
  if (!target || target.status === 'borrowed') {
    throw new Error('This book is already borrowed.')
  }

  target.status = 'borrowed'
  target.borrowedBy = userId
  writeDemoBooks(books)

  const records = readDemoRecords()
  records.push({
    id: randomId(),
    userId,
    bookId: book.id,
    bookTitle: book.title,
    borrowDate: nowIso,
    dueDate: dueIso,
    returnDate: null,
    status: 'borrowed',
  })
  writeDemoRecords(records)
}

function returnBookInDemo(bookId: string, userId: string, returnIso: string) {
  const books = readDemoBooks()
  const target = books.find((book) => book.id === bookId)
  if (!target) {
    throw new Error('Book not found.')
  }

  target.status = 'available'
  target.borrowedBy = null
  writeDemoBooks(books)

  const records = readDemoRecords()
  const active = records.find(
    (record) =>
      record.bookId === bookId &&
      record.userId === userId &&
      record.status === 'borrowed',
  )

  if (!active) {
    throw new Error('No active borrow record was found for this user.')
  }

  active.status = 'returned'
  active.returnDate = returnIso
  writeDemoRecords(records)
}

export async function getBooks(): Promise<Book[]> {
  if (hasFirebaseConfig && db) {
    const firestore = db
    try {
      const firebaseBooks = await Promise.race([
        (async () => {
          await ensureFirebaseSeedData()
          const snapshot = await getDocsFromServer(collection(firestore, 'Books'))
          return mapAndSortFirebaseBooks(snapshot)
        })(),
        new Promise<Book[]>((resolve) => {
          setTimeout(() => resolve([]), FIREBASE_BOOKS_TIMEOUT_MS)
        }),
      ])

      if (firebaseBooks.length > 0) {
        return firebaseBooks
      }
    } catch {
      // Fall through to local seeded data for testability when Firebase read/write is blocked.
    }
  }

  return readDemoBooks().sort((a, b) => a.title.localeCompare(b.title))
}

export async function getBookById(bookId: string): Promise<Book | null> {
  if (hasFirebaseConfig && db) {
    const firestore = db
    try {
      const snapshot = await Promise.race([
        getDocFromServer(doc(firestore, 'Books', bookId)),
        new Promise<null>((resolve) => {
          setTimeout(() => resolve(null), FIREBASE_BOOKS_TIMEOUT_MS)
        }),
      ])

      if (snapshot?.exists()) {
        const data = snapshot.data() as Record<string, unknown>
        return {
          id: snapshot.id,
          title: String(data.title ?? ''),
          author: String(data.author ?? ''),
          genre: String(data.genre ?? ''),
          summary: String(data.summary ?? ''),
          coverUrl: String(data.coverUrl ?? ''),
          status: data.status === 'borrowed' ? 'borrowed' : 'available',
          borrowedBy:
            typeof data.borrowedBy === 'string' ? data.borrowedBy : null,
        }
      }
    } catch {
      // Fall through to demo fallback.
    }
  }

  return readDemoBooks().find((book) => book.id === bookId) ?? null
}

export async function borrowBook(book: Book, userId: string, dueDate: Date) {
  const nowIso = new Date().toISOString()
  const dueIso = dueDate.toISOString()

  if (hasFirebaseConfig && db) {
    const firestore = db
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookRef = doc(firestore, 'Books', book.id)
        const freshBook = await transaction.get(bookRef)

        if (!freshBook.exists()) {
          throw new Error('Book not found.')
        }

        const data = freshBook.data()
        if (data.status === 'borrowed') {
          throw new Error('This book is already borrowed.')
        }

        transaction.update(bookRef, {
          status: 'borrowed',
          borrowedBy: userId,
        })

        const recordRef = doc(collection(firestore, 'BorrowRecords'))
        transaction.set(recordRef, {
          userId,
          bookId: book.id,
          bookTitle: book.title,
          borrowDate: nowIso,
          dueDate: dueIso,
          returnDate: null,
          status: 'borrowed',
        })
      })
      return
    } catch {
      // Fall through to demo fallback.
    }
  }

  borrowBookInDemo(book, userId, nowIso, dueIso)
}

export async function returnBook(bookId: string, userId: string) {
  const returnIso = new Date().toISOString()

  if (hasFirebaseConfig && db) {
    const firestore = db
    try {
      await runTransaction(firestore, async (transaction) => {
        const bookRef = doc(firestore, 'Books', bookId)
        const bookSnapshot = await transaction.get(bookRef)
        if (!bookSnapshot.exists()) {
          throw new Error('Book not found.')
        }

        const recordQuery = query(
          collection(firestore, 'BorrowRecords'),
          where('bookId', '==', bookId),
          where('userId', '==', userId),
          where('status', '==', 'borrowed'),
          limit(1),
        )

        const recordSnapshot = await getDocs(recordQuery)
        if (recordSnapshot.empty) {
          throw new Error('No active borrow record was found for this user.')
        }

        const recordRef = recordSnapshot.docs[0].ref
        transaction.update(bookRef, {
          status: 'available',
          borrowedBy: null,
        })
        transaction.update(recordRef, {
          status: 'returned',
          returnDate: returnIso,
        })
      })
      return
    } catch {
      // Fall through to demo fallback.
    }
  }

  returnBookInDemo(bookId, userId, returnIso)
}

export async function getUserBorrowRecords(
  userId: string,
): Promise<BorrowRecord[]> {
  if (hasFirebaseConfig && db) {
    const firestore = db
    try {
      const snapshot = await getDocs(
        query(collection(firestore, 'BorrowRecords'), where('userId', '==', userId)),
      )

      const firebaseRecords = snapshot.docs
        .map((recordDoc) => {
          const data = recordDoc.data() as Record<string, unknown>
          return {
            id: recordDoc.id,
            userId: String(data.userId ?? ''),
            bookId: String(data.bookId ?? ''),
            bookTitle: String(data.bookTitle ?? ''),
            borrowDate: parseDateField(data.borrowDate),
            dueDate: parseDateField(data.dueDate),
            returnDate: data.returnDate ? parseDateField(data.returnDate) : null,
            status: data.status === 'returned' ? 'returned' : 'borrowed',
          } as BorrowRecord
        })
        .sort(
          (a, b) =>
            new Date(b.borrowDate).getTime() - new Date(a.borrowDate).getTime(),
        )

      if (firebaseRecords.length > 0) {
        return firebaseRecords
      }
    } catch {
      // Fall through to demo fallback.
    }
  }

  return getDemoUserBorrowRecords(userId)
}
