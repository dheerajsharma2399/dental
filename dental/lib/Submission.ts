import type { ObjectId } from "mongodb"

export interface Submission {
  _id?: ObjectId
  patientId: string
  patientName: string
  patientEmail: string
  note: string
  originalImageUrl: string
  annotatedImageUrl?: string
  annotationData?: any
  reportUrl?: string
  status: "uploaded" | "annotated" | "reported"
  uploadDate: Date
  createdAt: Date
  updatedAt: Date
}
