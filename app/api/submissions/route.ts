import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"
import { mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"
import { storage } from "@/lib/storage"
import { JwtPayload } from "jsonwebtoken"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
}

export async function POST(request: NextRequest) {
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

    const formData = await request.formData()
    const patientName = formData.get("patientName") as string
    const patientId = formData.get("patientId") as string
    const patientEmail = formData.get("patientEmail") as string
    const note = formData.get("note") as string
    const imageFile = formData.get("image") as File

    if (!patientName || !patientId || !patientEmail || !imageFile) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), "public", "uploads")
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    const fileName = storage.generateFileName(imageFile.name, "submission-")
    const imageUrl = await storage.uploadFile(imageFile, fileName, "submissions")

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    const newSubmission: Omit<Submission, "_id"> = {
      patientId,
      patientName,
      patientEmail,
      note: note || "",
      originalImageUrl: imageUrl,
      status: "uploaded",
      uploadDate: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await submissions.insertOne(newSubmission)

    return NextResponse.json(
      {
        message: "Submission created successfully",
        submissionId: result.insertedId,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Submission creation error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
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

    let query = {}
    if (decoded.role === "patient") {
      // Patients can only see their own submissions
      query = { patientId: decoded.patientId || decoded.userId }
    }
    // Admins can see all submissions (no filter)

    const submissionsList = await submissions.find(query).sort({ createdAt: -1 }).toArray()

    return NextResponse.json({ submissions: submissionsList }, { status: 200 })
  } catch (error) {
    console.error("Submissions fetch error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
