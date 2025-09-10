// Fix 1: Update app/admin/submissions/[id]/page.tsx
// Replace the Image components with better error handling

"use client"
import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ReportGenerator } from "@/components/report-generator"
import { useToast } from "@/hooks/use-toast"
import { ArrowLeft, Calendar, User, Mail, FileText, Edit, Download } from "lucide-react"
import type { Submission } from "@/lib/Submission"
import Link from "next/link"

// Custom Image Component with fallback
const SafeImage = ({ 
  src, 
  alt, 
  className = "rounded-lg border",
  fallbackText = "Image unavailable"
}: {
  src: string | undefined;
  alt: string;
  className?: string;
  fallbackText?: string;
}) => {
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(true)

  if (error || !src) {
    return (
      <div className={`w-full h-64 bg-gray-100 flex items-center justify-center ${className}`}>
        <span className="text-gray-500">{fallbackText}</span>
      </div>
    )
  }

  return (
    <div className="relative w-full h-64">
      <Image
        src={src}
        alt={alt}
        fill
        style={{ objectFit: 'cover' }}
        className={className}
        onError={() => setError(true)}
        onLoad={() => setLoading(false)}
        unoptimized={src.includes('s3.amazonaws.com')} // Disable optimization for S3 images
      />
      {loading && (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center">
          <span className="text-gray-500">Loading...</span>
        </div>
      )}
    </div>
  )
}

export default function SubmissionDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const submissionId = params.id as string

  const fetchSubmission = useCallback(async () => {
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
      console.error("Error fetching submission:", error)
      toast({
        title: "Error",
        description: "An error occurred while fetching submission",
        variant: "destructive",
      })
      router.push("/admin/dashboard")
    } finally {
      setIsLoading(false)
    }
  }, [submissionId, router, toast])

  useEffect(() => {
    if (submissionId) {
      fetchSubmission()
    }
  }, [submissionId, fetchSubmission])

  const handleReportGenerated = () => {
    fetchSubmission()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "uploaded":
        return "bg-blue-100 text-blue-800"
      case "annotated":
        return "bg-yellow-100 text-yellow-800"
      case "reported":
        return "bg-green-100 text-green-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "uploaded":
        return "Pending Review"
      case "annotated":
        return "Analysis Complete"
      case "reported":
        return "Report Generated"
      default:
        return status
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div>Loading submission details...</div>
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
              <Link href="/admin/dashboard">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Submission Details</h1>
                <p className="text-sm text-gray-500">Review and analyze patient submission</p>
              </div>
            </div>
            <Badge className={getStatusColor(submission.status)}>{getStatusText(submission.status)}</Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Patient Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Patient Name</p>
                  <p className="text-lg font-semibold">{submission.patientName}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Patient ID</p>
                  <p className="text-lg font-semibold">{submission.patientId}</p>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Mail className="h-4 w-4" />
                  Email Address
                </p>
                <p>{submission.patientEmail}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Upload Date
                </p>
                <p>{new Date(submission.uploadDate).toLocaleString()}</p>
              </div>

              {submission.note && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    Patient Notes
                  </p>
                  <p className="bg-gray-50 p-3 rounded-lg text-sm">{submission.note}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Image Analysis - Updated with SafeImage component */}
          <Card>
            <CardHeader>
              <CardTitle>Dental Image Analysis</CardTitle>
              <CardDescription>Original image and annotation tools</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">Original Image</p>
                <SafeImage
                  src={submission.originalImageUrl}
                  alt="Patient dental image"
                  fallbackText="Original image unavailable"
                />
              </div>

              {submission.annotatedImageUrl && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Annotated Image</p>
                  <SafeImage
                    src={submission.annotatedImageUrl}
                    alt="Annotated dental image"
                    fallbackText="Annotated image unavailable"
                  />
                </div>
              )}

              <Separator />

              <div className="flex gap-2">
                <Link href={`/admin/submissions/${submissionId}/annotate`} className="flex-1">
                  <Button className="w-full">
                    <Edit className="h-4 w-4 mr-2" />
                    {submission.status === "uploaded" ? "Start Annotation" : "Edit Annotation"}
                  </Button>
                </Link>
                {submission.status === "reported" && submission.reportUrl && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      const link = document.createElement("a")
                      link.href = submission.reportUrl!
                      link.download = `dental-report-${submission.patientName}-${submission.patientId}.pdf`
                      document.body.appendChild(link)
                      link.click()
                      document.body.removeChild(link)
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Report
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Report Generation */}
        <div className="mt-8">
          <ReportGenerator submission={submission} onReportGenerated={handleReportGenerated} />
        </div>

        {/* Analysis History */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Analysis History</CardTitle>
            <CardDescription>Timeline of actions performed on this submission</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <div>
                  <p className="font-medium">Submission Uploaded</p>
                  <p className="text-sm text-muted-foreground">{new Date(submission.uploadDate).toLocaleString()}</p>
                </div>
              </div>

              {(submission.status === "annotated" || submission.status === "reported") && (
                <div className="flex items-center gap-3 p-3 bg-yellow-50 rounded-lg">
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">Analysis Completed</p>
                    <p className="text-sm text-muted-foreground">Image annotation and analysis finished</p>
                  </div>
                </div>
              )}

              {submission.status === "reported" && (
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">Report Generated</p>
                    <p className="text-sm text-muted-foreground">PDF report created and ready for download</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}