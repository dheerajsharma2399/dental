require('dotenv').config()
const { MongoClient } = require("mongodb")
const bcrypt = require("bcryptjs")
const fs = require('fs')
const path = require('path')

async function initializeDatabase() {
  let mongoUri = process.env.MONGODB_URI

  // Fallback to reading from .env.local directly if process.env.MONGODB_URI is problematic
  if (!mongoUri || mongoUri.startsWith('ongodb')) {
    try {
      const envPath = path.resolve(process.cwd(), '.env.local')
      const envContent = fs.readFileSync(envPath, 'utf8')
      const match = envContent.match(/^MONGODB_URI=(.*)$/m)
      if (match && match[1]) {
        mongoUri = match[1].replace(/^"|"$/g, '') // Remove quotes if present
        console.log("MONGODB_URI read directly from .env.local:", mongoUri)
      } else {
        console.error("MONGODB_URI not found in .env.local")
        process.exit(1)
      }
    } catch (error) {
      console.error("Error reading .env.local:", error)
      process.exit(1)
    }
  }

  if (!mongoUri) {
    console.error("MONGODB_URI environment variable is required")
    process.exit(1)
  }

  const client = new MongoClient(mongoUri)

  try {
    await client.connect()
    console.log("Connected to MongoDB")

    const db = client.db("dental_screening")

    // Create collections if they don't exist
    const collections = await db.listCollections().toArray()
    const collectionNames = collections.map((c) => c.name)

    if (!collectionNames.includes("users")) {
      await db.createCollection("users")
      console.log("Created users collection")
    }

    if (!collectionNames.includes("submissions")) {
      await db.createCollection("submissions")
      console.log("Created submissions collection")
    }

    // Create indexes
    console.log("Creating indexes...")

    // User indexes
    await db.collection("users").createIndex({ email: 1 }, { unique: true })
    await db.collection("users").createIndex({ patientId: 1 })
    await db.collection("users").createIndex({ role: 1 })

    // Submission indexes
    await db.collection("submissions").createIndex({ patientId: 1 })
    await db.collection("submissions").createIndex({ status: 1 })
    await db.collection("submissions").createIndex({ createdAt: -1 })
    await db.collection("submissions").createIndex({ "patient.email": 1 })

    console.log("Indexes created successfully")

    // Create default admin user
    const adminExists = await db.collection("users").findOne({ role: "admin" })

    if (!adminExists) {
      const hashedPassword = await bcrypt.hash("admin123", 12)

      await db.collection("users").insertOne({
        name: "Admin User",
        email: "admin@oralvis.com",
        password: hashedPassword,
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      console.log("✅ Default admin user created:")
      console.log("   Email: admin@oralvis.com")
      console.log("   Password: admin123")
    } else {
      console.log("Admin user already exists")
    }

    // Create sample patient user
    const patientExists = await db.collection("users").findOne({ email: "patient@example.com" })

    if (!patientExists) {
      const hashedPassword = await bcrypt.hash("patient123", 12)

      await db.collection("users").insertOne({
        name: "John Doe",
        email: "patient@example.com",
        password: hashedPassword,
        role: "patient",
        patientId: "P001",
        createdAt: new Date(),
        updatedAt: new Date(),
      })

      console.log("✅ Sample patient user created:")
      console.log("   Email: patient@example.com")
      console.log("   Password: patient123")
    } else {
      console.log("Sample patient user already exists")
    }

    console.log("\n🎉 Database initialization completed successfully!")
    console.log("\nTest Credentials:")
    console.log("Admin: admin@oralvis.com / admin123")
    console.log("Patient: patient@example.com / patient123")
  } catch (error) {
    console.error("Database initialization failed:", error)
    process.exit(1)
  } finally {
    await client.close()
  }
}

initializeDatabase()
