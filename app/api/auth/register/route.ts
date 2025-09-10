import { type NextRequest, NextResponse } from "next/server"
import getMongoClient from "@/lib/mongodb"
import { hashPassword } from "@/lib/server-auth"
import type { User } from "@/lib/User"

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, role, patientId } = await request.json()

    console.log("[v0] Registration attempt:", { name, email, role, patientId })

    if (!name || !email || !password || !role) {
      console.log("[v0] Missing required fields")
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!["patient", "admin"].includes(role)) {
      console.log("[v0] Invalid role:", role)
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    if (role === "patient" && !patientId) {
      console.log("[v0] Missing patient ID for patient role")
      return NextResponse.json({ error: "Patient ID is required for patient role" }, { status: 400 })
    }

    const client = await getMongoClient()
    const db = client.db("dental_screening")
    const users = db.collection<User>("users")

    // Check if user already exists
    const existingUser = await users.findOne({ email })
    if (existingUser) {
      console.log("[v0] User already exists:", email)
      return NextResponse.json({ error: "User already exists" }, { status: 409 })
    }

    if (role === "patient") {
      const existingPatientId = await users.findOne({ patientId, role: "patient" })
      if (existingPatientId) {
        console.log("[v0] Patient ID already exists:", patientId)
        return NextResponse.json({ error: "Patient ID already exists" }, { status: 409 })
      }
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Create user
    const newUser: Omit<User, "_id"> = {
      name,
      email,
      password: hashedPassword,
      role,
      patientId: role === "patient" ? patientId : undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const result = await users.insertOne(newUser)
    console.log("[v0] User created successfully:", result.insertedId)

    return NextResponse.json(
      {
        message: "User created successfully",
        userId: result.insertedId,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("[v0] Registration error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
