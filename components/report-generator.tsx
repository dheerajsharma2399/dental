"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { FileText, Download, Loader2 } from "lucide-react"
import type { Submission } from "@/lib/Submission"

interface ReportGeneratorProps {
  submission: Submission
  onReportGenerated: (reportUrl: string) => void
}

export function ReportGenerator({ submission, onReportGenerated }: ReportGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const { toast } = useToast()

  const handleGenerateReport = async () => {
    setIsGenerating(true)
    try {
      const token = localStorage.getItem("token")
      const response = await fetch(`/api/submissions/${submission._id}/generate-report`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        toast({
          title: "Report Generated",
          description: "PDF report has been created successfully",
        })
        onReportGenerated(data.reportUrl)
      } else {
        const error = await response.json()
        toast({
          title: "Generation Failed",
          description: error.error || "Failed to generate report",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An error occurred while generating the report",
        variant: "destructive",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownloadReport = () => {
    if (submission.reportUrl) {
      const link = document.createElement("a")
      link.href = submission.reportUrl
      link.download = `dental-report-${submission.patientName}-${submission.patientId}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          PDF Report Generation
        </CardTitle>
        <CardDescription>Generate a comprehensive dental screening report based on the analysis</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {submission.status === "annotated" && !submission.reportUrl && (
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">Ready for Report Generation</h4>
              <p className="text-sm text-blue-700">
                The image has been analyzed and annotated. You can now generate a comprehensive PDF report for the
                patient.
              </p>
            </div>
            <Button onClick={handleGenerateReport} disabled={isGenerating} className="w-full">
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Generating Report...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Generate PDF Report
                </>
              )}
            </Button>
          </div>
        )}

        {submission.status === "reported" && submission.reportUrl && (
          <div className="space-y-4">
            <div className="bg-green-50 p-4 rounded-lg">
              <h4 className="font-medium text-green-900 mb-2">Report Available</h4>
              <p className="text-sm text-green-700">
                The PDF report has been generated and is ready for download. The patient can also access this report
                from their dashboard.
              </p>
            </div>
            <Button onClick={handleDownloadReport} className="w-full">
              <Download className="h-4 w-4 mr-2" />
              Download PDF Report
            </Button>
          </div>
        )}

        {submission.status === "uploaded" && (
          <div className="bg-yellow-50 p-4 rounded-lg">
            <h4 className="font-medium text-yellow-900 mb-2">Analysis Required</h4>
            <p className="text-sm text-yellow-700">
              Please complete the image annotation before generating a report. The analysis provides the foundation for
              the recommendations in the report.
            </p>
          </div>
        )}

        {/* Report Preview Info */}
        <div className="border-t pt-4">
          <h4 className="font-medium mb-2">Report Contents</h4>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Patient information and contact details</li>
            <li>• Original and annotated dental images</li>
            <li>• Detailed analysis of identified issues</li>
            <li>• Professional treatment recommendations</li>
            <li>• Patient notes and observations</li>
            <li>• Generated timestamp and disclaimer</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
