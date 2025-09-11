// app/api/annotate/[id]/route.ts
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

// === CORS helpers ===
const ALLOWED_ORIGINS = new Set([
  "http://localhost:3000",
  "https://dental-ashen.vercel.app",
  "https://dental-git-working-branch-drdashgaming-4838s-projects.vercel.app",
  "https://dental-ilyn7dfwu-drdashgaming-4838s-projects.vercel.app",
  "https://your-production-domain.com",
])

function corsHeaders(req: NextRequest) {
  const origin = req.headers.get("origin") ?? ""
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : ""
  const h: Record<string, string> = {
    // If you use cookies or Authorization, do NOT use "*"
    ...(allowOrigin ? { "Access-Control-Allow-Origin": allowOrigin } : {}),
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,PUT,POST,DELETE,HEAD,OPTIONS",
    "Access-Control-Allow-Headers":
      "Authorization, Content-Type, X-Requested-With, Accept, Origin",
    // Expose only what you need (wildcards are not allowed for Expose-Headers on S3 or browsers)
    "Access-Control-Expose-Headers": "ETag,x-amz-request-id",
    "Vary": "Origin",
  }
  return h
}

function withCors(req: NextRequest, body: any, init?: ResponseInit) {
  return new NextResponse(JSON.stringify(body), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(req),
      ...(init?.headers || {}),
    },
  })
}

// Preflight
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) })
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = request.headers.get("authorization")
    const token =
      authHeader?.replace("Bearer ", "") ||
      request.cookies.get("token")?.value

    if (!token) {
      return withCors(request, { error: "Unauthorized" }, { status: 401 })
    }

    const decoded = (await verifyToken(token)) as DecodedToken | null
    if (!decoded || decoded.role !== "admin") {
      return withCors(request, { error: "Unauthorized" }, { status: 401 })
    }

    const submissionId = params.id
    if (!ObjectId.isValid(submissionId)) {
      return withCors(request, { error: "Invalid submission ID" }, { status: 400 })
    }

    const formData = await request.formData()
    const annotationData = formData.get("annotationData") as string
    const annotatedImageFile = formData.get("annotatedImage") as File

    if (!annotationData || !annotatedImageFile) {
      return withCors(request, { error: "Missing annotation data or image" }, { status: 400 })
    }

    const fileName = storage.generateFileName(`${submissionId}.png`, "annotated-")
    const annotatedImageUrl = await storage.uploadFile(annotatedImageFile, fileName, "annotated")

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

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
      return withCors(request, { error: "Submission not found" }, { status: 404 })
    }

    return withCors(
      request,
      { message: "Annotations saved successfully", annotatedImageUrl },
      { status: 200 },
    )
  } catch (error) {
    console.error("Annotation save error:", error)
    return withCors(request, { error: "Internal server error" }, { status: 500 })
  }
}
