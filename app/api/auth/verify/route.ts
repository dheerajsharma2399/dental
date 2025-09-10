import { type NextRequest, NextResponse } from "next/server"

export const dynamic = 'force-dynamic'
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { User } from "@/lib/User"
import { JwtPayload } from "jsonwebtoken"
import { ObjectId } from "mongodb"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "")

    if (!token) {
      return NextResponse.json({ error: "No token provided" }, { status: 401 })
    }

    const decoded = await verifyToken(token)
    if (!decoded) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const users = db.collection<User>("users")

    const user = await users.findOne({ _id: new ObjectId((decoded as DecodedToken).userId) })
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const userWithoutPassword = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      patientId: user.patientId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }

    return NextResponse.json({ user: userWithoutPassword }, { status: 200 })
  } catch (error) {
    console.error("Token verification error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
