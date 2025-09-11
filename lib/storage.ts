import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

export interface StorageConfig {
  provider: "local" | "s3"
  s3?: {
    region: string
    bucket: string
    accessKeyId: string
    secretAccessKey: string
  }
}

export class FileStorage {
  private config: StorageConfig
  private s3Client?: S3Client

  constructor(config: StorageConfig) {
    this.config = config

    if (config.provider === "s3" && config.s3) {
      this.s3Client = new S3Client({
        region: config.s3.region,
        credentials: {
          accessKeyId: config.s3.accessKeyId,
          secretAccessKey: config.s3.secretAccessKey,
        },
      })
    }
  }

  async uploadFile(file: File | Buffer, fileName: string, folder = ""): Promise<string> {
    const fullFileName = folder ? `${folder}/${fileName}` : fileName

    if (this.config.provider === "s3" && this.s3Client && this.config.s3) {
      return await this.uploadToS3(file, fullFileName)
    } else {
      return await this.uploadToLocal(file, fullFileName)
    }
  }

  private async uploadToS3(file: File | Buffer, fileName: string): Promise<string> {
    if (!this.s3Client || !this.config.s3) {
      throw new Error("S3 client not configured")
    }

    const buffer = file instanceof File ? Buffer.from(await file.arrayBuffer()) : file

    const command = new PutObjectCommand({
      Bucket: this.config.s3.bucket,
      Key: fileName,
      Body: buffer,
      ContentType: file instanceof File ? file.type : "application/octet-stream",
    })

    await this.s3Client.send(command)
    return `https://${this.config.s3.bucket}.s3.${this.config.s3.region}.amazonaws.com/${fileName}`
  }

  private async uploadToLocal(file: File | Buffer, fileName: string): Promise<string> {
    const uploadsDir = join(process.cwd(), "public", "uploads")
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    const buffer = file instanceof File ? Buffer.from(await file.arrayBuffer()) : file
    const filePath = join(uploadsDir, fileName)
    await writeFile(filePath, buffer)

    return `/uploads/${fileName}`
  }

  async getSignedUrl(fileName: string, expiresIn = 3600): Promise<string> {
    if (this.config.provider === "s3" && this.s3Client && this.config.s3) {
      const command = new GetObjectCommand({
        Bucket: this.config.s3.bucket,
        Key: fileName,
      })

      return await getSignedUrl(this.s3Client, command, { expiresIn })
    } else {
      // For local storage, return the direct path
      return `/uploads/${fileName}`
    }
  }

  generateFileName(originalName: string, prefix = ""): string {
    const timestamp = Date.now()
    const randomString = Math.random().toString(36).substring(2, 15)
    const extension = originalName.split(".").pop()
    return `${prefix}${timestamp}-${randomString}.${extension}`
  }
}

// Create storage instance based on environment variables
export const createStorageInstance = (): FileStorage => {
  const useS3 = process.env.USE_S3 === "true"

  if (useS3) {
    const config: StorageConfig = {
      provider: "s3",
      s3: {
        region: process.env.AWS_REGION || "us-east-1",
        bucket: process.env.AWS_S3_BUCKET || "",
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
      },
    }

          if (!config.s3 || !config.s3.bucket || !config.s3.accessKeyId || !config.s3.secretAccessKey) {
      console.warn("S3 configuration incomplete, falling back to local storage")
      return new FileStorage({ provider: "local" })
    }

    return new FileStorage(config)
  }

  return new FileStorage({ provider: "local" })
}

export const storage = createStorageInstance()
