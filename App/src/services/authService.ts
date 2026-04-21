import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { auth, db, hasFirebaseConfig } from '../firebase/config'
import type { AppUser } from '../types'

const DEMO_USERS_KEY = 'bookborrow_demo_users'
const DEMO_CURRENT_USER_KEY = 'bookborrow_demo_current_user'

type DemoUserMap = Record<string, { uid: string; password: string }>

function randomId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function mapDemoCurrentUser(): AppUser | null {
  const raw = localStorage.getItem(DEMO_CURRENT_USER_KEY)
  if (!raw) {
    return null
  }

  return JSON.parse(raw) as AppUser
}

function setDemoCurrentUser(user: AppUser | null) {
  if (!user) {
    localStorage.removeItem(DEMO_CURRENT_USER_KEY)
    return
  }

  localStorage.setItem(DEMO_CURRENT_USER_KEY, JSON.stringify(user))
}

function getDemoUsers(): DemoUserMap {
  const raw = localStorage.getItem(DEMO_USERS_KEY)
  if (!raw) {
    return {}
  }

  return JSON.parse(raw) as DemoUserMap
}

function setDemoUsers(data: DemoUserMap) {
  localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(data))
}

function mapFirebaseUser(uid: string, email: string | null): AppUser {
  return {
    uid,
    email: email ?? 'unknown@example.com',
  }
}

export async function registerUser(email: string, password: string): Promise<void> {
  if (hasFirebaseConfig && auth && db) {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    await setDoc(doc(db, 'Users', credential.user.uid), {
      email,
      createdAt: new Date().toISOString(),
    })
    return
  }

  const users = getDemoUsers()
  if (users[email]) {
    throw new Error('This email is already registered.')
  }

  const uid = randomId()
  users[email] = { uid, password }
  setDemoUsers(users)
  setDemoCurrentUser({ uid, email })
}

export async function loginUser(email: string, password: string): Promise<void> {
  if (hasFirebaseConfig && auth) {
    await signInWithEmailAndPassword(auth, email, password)
    return
  }

  const users = getDemoUsers()
  const user = users[email]
  if (!user || user.password !== password) {
    throw new Error('Invalid email or password.')
  }

  setDemoCurrentUser({ uid: user.uid, email })
}

export async function logoutUser(): Promise<void> {
  if (hasFirebaseConfig && auth) {
    await signOut(auth)
    return
  }

  setDemoCurrentUser(null)
}

export function subscribeToAuthState(
  callback: (user: AppUser | null) => void,
): () => void {
  if (hasFirebaseConfig && auth) {
    return onAuthStateChanged(auth, (user) => {
      if (!user) {
        callback(null)
        return
      }

      callback(mapFirebaseUser(user.uid, user.email))
    })
  }

  callback(mapDemoCurrentUser())

  const listener = (event: StorageEvent) => {
    if (event.key === DEMO_CURRENT_USER_KEY) {
      callback(mapDemoCurrentUser())
    }
  }

  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
