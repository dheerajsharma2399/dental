const { MongoClient } = require("mongodb")
const bcrypt = require("bcryptjs")

async function initializeDatabase() {
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI environment variable is required")
    process.exit(1)
  }

  const client = new MongoClient(process.env.MONGODB_URI)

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
