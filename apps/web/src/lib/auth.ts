import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { getDb, operators } from '@chatkit/db'
import { z } from 'zod'

declare module 'next-auth' {
  interface User {
    workspaceId: string
  }
  interface Session {
    user: {
      id: string
      email: string
      name: string
      workspaceId: string
    }
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
})

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) return null

        const db = getDb()
        const [operator] = await db
          .select()
          .from(operators)
          .where(eq(operators.email, parsed.data.email))
          .limit(1)

        if (!operator) return null

        const valid = await bcrypt.compare(parsed.data.password, operator.passwordHash)
        if (!valid) return null

        // Set online status
        await db
          .update(operators)
          .set({ status: 'online', lastSeenAt: new Date() })
          .where(eq(operators.id, operator.id))

        return {
          id: operator.id,
          email: operator.email,
          name: operator.name,
          workspaceId: operator.workspaceId,
        }
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.workspaceId = user.workspaceId
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.workspaceId = token.workspaceId as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
})
