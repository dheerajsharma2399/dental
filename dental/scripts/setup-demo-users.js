const { MongoClient } = require("mongodb")
const bcrypt = require("bcryptjs")

async function setupDemoUsers() {
  const uri = process.env.MONGODB_URI || "mongodb://mongo:CkCwnlaVksjliLsMFgAxNwSbxVgggQSy@gondola.proxy.rlwy.net:12260"

  console.log("Connecting to MongoDB...")
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    bufferMaxEntries: 0,
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })

  try {
    await client.connect()
    console.log("Connected to MongoDB successfully!")

    const db = client.db("dental_screening")
    const users = db.collection("users")

    // Create indexes
    console.log("Creating indexes...")
    await users.createIndex({ email: 1 }, { unique: true })
    await users.createIndex({ patientId: 1 })
    await users.createIndex({ role: 1 })

    // Hash passwords
    const adminPassword = await bcrypt.hash("admin123", 12)
    const patientPassword = await bcrypt.hash("patient123", 12)

    // Demo users to create
    const demoUsers = [
      {
        name: "Admin User",
        email: "admin@oralvis.com",
        password: adminPassword,
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        name: "John Doe",
        email: "patient@oralvis.com",
        password: patientPassword,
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

    // Insert demo users (skip if already exists)
    for (const user of demoUsers) {
      try {
        const existing = await users.findOne({ email: user.email })
        if (!existing) {
          await users.insertOne(user)
          console.log(`✓ Created user: ${user.email} (${user.role})`)
        } else {
          console.log(`- User already exists: ${user.email}`)
        }
      } catch (error) {
        if (error.code === 11000) {
          console.log(`- User already exists: ${user.email}`)
        } else {
          console.error(`Error creating user ${user.email}:`, error.message)
        }
      }
    }

    console.log("\n🎉 Demo users setup complete!")
    console.log("\nTest Credentials:")
    console.log("Admin: admin@oralvis.com / admin123")
    console.log("Patient: patient@oralvis.com / patient123")
    console.log("Patient: drdashgaming@gmail.com / 123456")
  } catch (error) {
    console.error("Setup failed:", error)
  } finally {
    await client.close()
  }
}

setupDemoUsers()
