import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import getMongoClient from "@/lib/mongodb"
// In app/api/submissions/[id]/generate-report/route.ts
import { generateDentalReport } from "@/lib/pdf-generator-jspdf" // Use the jsPDF version
import type { Submission } from "@/lib/Submission"
import { ObjectId } from "mongodb"
import { storage } from "@/lib/storage"
import { readFile } from "fs/promises"
import { join } from "path"
import { tmpdir } from "os"
import { JwtPayload } from "jsonwebtoken"

interface DecodedToken extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  patientId?: string;
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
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

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    // Get submission data
    const submission = await submissions.findOne({ _id: new ObjectId(submissionId) })
    if (!submission) {
      return NextResponse.json({ error: "Submission not found" }, { status: 404 })
    }

    // Check if submission has been annotated
    if (submission.status !== "annotated") {
      return NextResponse.json({ error: "Submission must be annotated before generating report" }, { status: 400 })
    }

    const tempFileName = `temp-report-${submissionId}-${Date.now()}.pdf`
    const tempFilePath = join(tmpdir(), tempFileName)

    await generateDentalReport(submission, tempFilePath)

    // Read the generated PDF and upload via storage service
    const pdfBuffer = await readFile(tempFilePath)
    const fileName = storage.generateFileName(`report-${submissionId}.pdf`, "report-")
    const reportUrl = await storage.uploadFile(pdfBuffer, fileName, "reports")

    // Update submission with report URL and status
    await submissions.updateOne(
      { _id: new ObjectId(submissionId) },
      {
        $set: {
          reportUrl,
          status: "reported",
          updatedAt: new Date(),
        },
      },
    )

    return NextResponse.json(
      {
        message: "Report generated successfully",
        reportUrl,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Report generation error:", error)
    return NextResponse.json({ error: "Failed to generate report" }, { status: 500 })
  }
}
