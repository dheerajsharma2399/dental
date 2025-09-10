export const dynamic = 'force-dynamic'

// Your existing imports and code
import { headers } from "next/headers"
import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"
import { JwtPayload } from "jsonwebtoken"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = await verifyToken(token) as DecodedToken | null
    if (!decoded || decoded.role !== "patient") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    // Get submissions for the current patient
    const patientSubmissions = await submissions
      .find({
        $or: [{ patientId: decoded.patientId }, { patientEmail: decoded.email }],
      })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ submissions: patientSubmissions }, { status: 200 })
  } catch (error) {
    console.error("Patient submissions fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
