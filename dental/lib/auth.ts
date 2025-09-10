import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import type { UserWithoutPassword } from "./models/User"

// Function to lazily get JWT_SECRET
function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('Invalid/Missing environment variable: "JWT_SECRET"')
  }
  return secret
}

export function generateToken(user: UserWithoutPassword): string {
  const JWT_SECRET = getJWTSecret()
  return jwt.sign(
    {
      userId: user._id,
      email: user.email,
      role: user.role,
      patientId: user.patientId,
    },
    JWT_SECRET,
    { expiresIn: "7d" },
  )
}

export function verifyToken(token: string) {
  try {
    const JWT_SECRET = getJWTSecret()
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function comparePassword(password: string, hashedPassword: string): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword)
}
