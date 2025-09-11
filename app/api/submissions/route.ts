import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "@/lib/auth"
import { storage } from "@/lib/storage"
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

export async function GET(request: NextRequest) {
  try {
    // Verify admin credentials
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const adminDecoded = await verifyToken(token) as DecodedToken | null
    if (!adminDecoded || adminDecoded.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const decoded = await verifyToken(token) as DecodedToken | null
    if (!decoded || decoded.role !== "admin") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const submissions = db.collection<Submission>("submissions")

    const submissionsList = await submissions.find()
      .sort({ uploadDate: -1 })
      .toArray()

    return NextResponse.json(submissionsList, {
      headers: {
        'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
        'Access-Control-Expose-Headers': 'Content-Range',
        'Content-Range': `submissions 0-${submissionsList.length}/${submissionsList.length}`
      }
    })
  } catch (error) {
    console.error("Failed to fetch submissions:", error)
    return NextResponse.json({
      error: "Internal server error",
      details: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 })
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': process.env.FRONTEND_URL || '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    }
  })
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
    // Validate and sanitize inputs
    // Sanitize inputs
    const rawPatientName = (formData.get("patientName") as string).trim();
    const rawPatientId = (formData.get("patientId") as string).trim();
    const rawPatientEmail = (formData.get("patientEmail") as string).toLowerCase().trim();
    const note = (formData.get("note") as string || '').trim();
    const imageFile = formData.get("image") as File;

    // Validate required fields with specific errors
    const missingFields = []
    if (!rawPatientName) missingFields.push("patientName")
    if (!rawPatientId) missingFields.push("patientId")
    if (!rawPatientEmail) missingFields.push("patientEmail")
    if (!imageFile) missingFields.push("image")
    
    if (missingFields.length > 0) {
      return NextResponse.json({
        error: "Missing required fields",
        missingFields,
        exampleRequest: {
          patientName: "John Doe",
          patientId: "123-456",
          patientEmail: "john@example.com",
          image: "<FILE>"
        }
      }, { status: 400 })
    }

    // Validate email format
    // Validate fields with detailed errors
    const validationErrors = [];
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(rawPatientEmail)) {
      validationErrors.push({
        field: "patientEmail",
        error: "Invalid email format",
        example: "user@example.com"
      });
    }

    // Patient ID validation
    const patientIdRegex = /^[a-zA-Z0-9-]{6,20}$/;
    if (!patientIdRegex.test(rawPatientId)) {
      validationErrors.push({
        field: "patientId",
        error: "Must be 6-20 alphanumeric characters with optional dashes",
        example: "123-456-789"
      });
    }

    // Image validation
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(imageFile.type)) {
      validationErrors.push({
        field: "image",
        error: "Unsupported file type",
        allowedTypes: allowedTypes
      });
    }

    if (validationErrors.length > 0) {
      return NextResponse.json({
        error: "Validation failed",
        details: validationErrors,
        exampleRequest: {
          patientName: "John Doe",
          patientId: "123-456",
          patientEmail: "john@example.com",
          image: {
            type: "image/jpeg",
            size: "1-5MB"
          }
        }
      }, { status: 400 });
    }

    // Assign validated values after all checks
    const patientName = rawPatientName;
    const patientId = rawPatientId;
    const patientEmail = rawPatientEmail;

    // Validate image file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(imageFile.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 })
    }
    

    console.log("Validated submission data:", {
      patientName,
      patientId,
      patientEmail,
      fileType: imageFile.type,
      fileSize: imageFile.size
    });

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