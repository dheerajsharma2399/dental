import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import * as storage from "@/lib/storage"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"

// Define a type for the decoded token payload
interface DecodedToken {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
  iat: number;
  exp: number;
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

    console.log("Submission data:", { patientName, patientId, patientEmail, hasFile: !!imageFile })

    if (!patientName || !patientId || !patientEmail || !imageFile) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Generate unique filename and upload to S3
    const fileName = storage.generateFileName(imageFile.name, "submission-")
    console.log("Uploading to S3:", fileName)
    
    const imageUrl = await storage.uploadFile(imageFile, fileName, "submissions")
    console.log("Upload successful:", imageUrl)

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
    return NextResponse.json({ 
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}