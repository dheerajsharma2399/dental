import getMongoClient from "./mongodb"

export class Database {
  private static instance: Database
  private client: any

  private constructor() {}

  public static getInstance(): Database {
    if (!Database.instance) {
      Database.instance = new Database()
    }
    return Database.instance
  }

  async connect() {
    if (!this.client) {
      this.client = await getMongoClient()
    }
    return this.client
  }

  async initializeDatabase() {
    console.log("[v0] Starting database initialization...")
    const client = await this.connect()
    const db = client.db("dental_screening")

    // Create indexes for better performance
    await this.createIndexes(db)

    // Create default users
    await this.createDefaultUsers(db)

    console.log("[v0] Database initialization completed")
    return db
  }

  private async createIndexes(db: any) {
    console.log("[v0] Creating database indexes...")
    try {
      // User collection indexes
      await db.collection("users").createIndex({ email: 1 }, { unique: true })
      await db.collection("users").createIndex({ patientId: 1 })
      await db.collection("users").createIndex({ role: 1 })

      // Submission collection indexes
      await db.collection("submissions").createIndex({ patientId: 1 })
      await db.collection("submissions").createIndex({ status: 1 })
      await db.collection("submissions").createIndex({ createdAt: -1 })
      await db.collection("submissions").createIndex({ "patient.email": 1 })

      console.log("[v0] Database indexes created successfully")
    } catch (error) {
      console.error("[v0] Error creating indexes:", error)
    }
  }

  private async createDefaultUsers(db: any) {
    console.log("[v0] Creating default users...")
    const bcrypt = require("bcryptjs")

    const defaultUsers = [
      {
        name: "Admin User",
        email: "admin@oralvis.com",
        password: await bcrypt.hash("admin123", 12),
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "John Doe",
        email: "patient@oralvis.com",
        password: await bcrypt.hash("patient123", 12),
        role: "patient",
        patientId: "P001",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "Dheeraj Sharma",
        email: "drdashgaming@gmail.com",
        password: await bcrypt.hash("123456", 12),
        role: "patient",
        patientId: "P002",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]

    for (const user of defaultUsers) {
      try {
        const existingUser = await db.collection("users").findOne({ email: user.email })
        if (!existingUser) {
          await db.collection("users").insertOne(user)
          console.log(`[v0] Created user: ${user.email} (${user.role})`)
        } else {
          console.log(`[v0] User already exists: ${user.email}`)
        }
      } catch (error) {
        if ((error as any).code === 11000) {
          console.log(`[v0] User already exists: ${user.email}`)
        } else {
          console.error(`[v0] Error creating user ${user.email}:`, error)
        }
      }
    }
  }

  async getDatabase() {
    const client = await this.connect()
    return client.db("dental_screening")
  }

  async getUsersCollection() {
    const db = await this.getDatabase()
    return db.collection("users")
  }

  async getSubmissionsCollection() {
    const db = await this.getDatabase()
    return db.collection("submissions")
  }
}

export const database = Database.getInstance()
