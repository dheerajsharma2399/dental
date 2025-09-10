import { type NextRequest, NextResponse } from "next/server"
import { database } from "@/lib/database"

export async function POST(_request: NextRequest) {
  try {
    // Initialize database with indexes and default users
    await database.initializeDatabase()

    return NextResponse.json({
      success: true,
      message: "Database initialized successfully",
    })
  } catch (error) {
    console.error("Database initialization error:", error)
    return NextResponse.json({ success: false, error: "Failed to initialize database" }, { status: 500 })
  }
}
