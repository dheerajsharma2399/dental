import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = verifyToken(token)
    if (!decoded || (decoded as any).role !== "patient") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    // Get submissions for the current patient
    const patientSubmissions = await submissions
      .find({
        $or: [{ patientId: (decoded as any).patientId }, { patientEmail: (decoded as any).email }],
      })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json({ submissions: patientSubmissions }, { status: 200 })
  } catch (error) {
    console.error("Patient submissions fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
