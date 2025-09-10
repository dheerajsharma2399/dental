import { jwtVerify, SignJWT } from "jose"
import bcrypt from "bcryptjs"
import type { UserWithoutPassword } from "./User"

// Function to lazily get JWT_SECRET as Uint8Array
function getJWTSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret) {
    throw new Error('Invalid/Missing environment variable: "JWT_SECRET"')
  }
  return new TextEncoder().encode(secret)
}

export async function generateToken(user: UserWithoutPassword): Promise<string> {
  const JWT_SECRET = getJWTSecret()
  const payload = {
    userId: user._id?.toString(),
    email: user.email,
    role: user.role,
    patientId: user.patientId,
  }
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime("7d")
    .sign(JWT_SECRET)
}

export async function verifyToken(token: string): Promise<any | null> {
  try {
    const JWT_SECRET = getJWTSecret()
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload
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
