"use client"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AnnotationCanvas } from "@/components/annotation-canvas"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, FileText } from "lucide-react"
import type { Submission } from "@/lib/Submission"
import { convertS3UriToHttps } from "@/lib/utils"
import Link from "next/link"

// A basic interface for Konva annotation objects
interface Annotation {
  attrs: Record<string, any>;
  className: string;
}

export default function AnnotatePage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const submissionId = params.id as string

  useEffect(() => {
    const fetchSubmission = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch(`/api/submissions/${submissionId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          const data = await response.json()
          setSubmission(data.submission)
        } else {
          toast({
            title: "Error",
            description: "Failed to fetch submission details",
            variant: "destructive",
          })
          router.push("/admin/dashboard")
        }
      } catch (error) {
        console.error("Error fetching submission:", error);
        toast({
          title: "Error",
          description: "An error occurred while fetching submission",
          variant: "destructive",
        })
        router.push("/admin/dashboard")
      } finally {
        setIsLoading(false)
      }
    }

    if (submissionId) {
      fetchSubmission()
    }
  }, [submissionId, router, toast])

  const handleSaveAnnotations = async (annotations: any[], imageDataUrl: string) => {
    try {
      const token = localStorage.getItem("token")

      // Convert image data URL to blob
      const response = await fetch(imageDataUrl)
      const blob = await response.blob()

      const formData = new FormData()
      formData.append("annotationData", JSON.stringify(annotations))
      formData.append("annotatedImage", blob, "annotated-image.png")

      const saveResponse = await fetch(`/api/submissions/${submissionId}/annotate`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (saveResponse.ok) {
        toast({
          title: "Success",
          description: "Annotations saved successfully",
        })
        // Refresh submission data
        const updatedResponse = await fetch(`/api/submissions/${submissionId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (updatedResponse.ok) {
          const updatedData = await updatedResponse.json()
          setSubmission(updatedData.submission)
        }
      } else {
        throw new Error("Failed to save annotations")
      }
    } catch (error) {
      console.error("Save error:", error)
      throw error
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div>Loading annotation interface...</div>
      </div>
    )
  }

  if (!submission) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div>Submission not found</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link href={`/admin/submissions/${submissionId}`}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Submission
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Image Annotation</h1>
                <p className="text-sm text-gray-500">Analyze and annotate dental image</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900">{submission.patientName}</p>
              <p className="text-xs text-gray-500">Patient ID: {submission.patientId}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Patient Info Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Patient Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-medium text-muted-foreground">Patient Name</p>
                <p>{submission.patientName}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground">Patient ID</p>
                <p>{submission.patientId}</p>
              </div>
              <div>
                <p className="font-medium text-muted-foreground">Upload Date</p>
                <p>{new Date(submission.uploadDate).toLocaleDateString()}</p>
              </div>
            </div>
            {submission.note && (
              <div className="mt-4">
                <p className="font-medium text-muted-foreground mb-1">Patient Notes</p>
                <p className="bg-gray-50 p-3 rounded-lg text-sm">{submission.note}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Annotation Interface */}
        <AnnotationCanvas
          imageUrl={convertS3UriToHttps(submission.originalImageUrl)}
          existingAnnotations={submission.annotationData || []}
          onSave={handleSaveAnnotations}
        />
      </main>
    </div>
  )
}
