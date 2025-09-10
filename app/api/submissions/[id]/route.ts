import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"
import { ObjectId } from "mongodb"
import { JwtPayload } from "jsonwebtoken"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = await verifyToken(token) as DecodedToken | null
    if (!decoded) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    const submissionId = params.id
    if (!ObjectId.isValid(submissionId)) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 })
    }

    const submission = await submissions.findOne({ _id: new ObjectId(submissionId) })

    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Check permissions
    if (decoded.role === "patient") {
      // Patients can only view their own submissions
      if (submission.patientId !== decoded.patientId && submission.patientEmail !== decoded.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
      }
    }
    // Admins can view all submissions

    return NextResponse.json({ submission }, { status: 200 })
  } catch (error) {
    console.error("Submission fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
