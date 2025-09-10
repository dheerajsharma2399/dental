import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
import type { Submission } from "@/lib/Submission"
import { ObjectId } from "mongodb"
import { storage } from "@/lib/storage"
import { JwtPayload } from "jsonwebtoken"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = await verifyToken(token) as DecodedToken | null
    if (!decoded || decoded.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const submissionId = params.id
    if (!ObjectId.isValid(submissionId)) {
      return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 })
    }

    const formData = await request.formData()
    const annotationData = formData.get("annotationData") as string
    const annotatedImageFile = formData.get("annotatedImage") as File

    if (!annotationData || !annotatedImageFile) {
      return NextResponse.json({ error: "Missing annotation data or image" }, { status: 400 })
    }

    const fileName = storage.generateFileName(`${submissionId}.png`, "annotated-")
    const annotatedImageUrl = await storage.uploadFile(annotatedImageFile, fileName, "annotated")

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    // Update submission with annotation data
    const updateResult = await submissions.updateOne(
      { _id: new ObjectId(submissionId) },
      {
        $set: {
          annotationData: JSON.parse(annotationData),
          annotatedImageUrl,
          status: "annotated",
          updatedAt: new Date(),
        },
      },
    )

    if (updateResult.matchedCount === 0) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        message: "Annotations saved successfully",
        annotatedImageUrl,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Annotation save error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
