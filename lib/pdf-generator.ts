// Alternative Solution: Replace PDFKit with jsPDF for better Vercel compatibility
// First install: npm install jspdf html2canvas

// lib/pdf-generator-jspdf.ts
import { jsPDF } from 'jspdf'
import type { Submission } from "./Submission"

// Helper to convert image URL to base64
async function getImageAsBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Failed to fetch: ${response.statusText}`)
    
    const arrayBuffer = await response.arrayBuffer()
    const base64 = Buffer.from(arrayBuffer).toString('base64')
    const mimeType = response.headers.get('content-type') || 'image/jpeg'
    
    return `data:${mimeType};base64,${base64}`
  } catch (error) {
    console.warn(`Could not fetch image from ${url}:`, error)
    throw error
  }
}

export async function generateDentalReport(submission: Submission, outputPath: string): Promise<void> {
  try {
    // Create new PDF document
    const pdf = new jsPDF()
    let currentY = 20

    // Helper function to add text and update Y position
    const addText = (text: string, x: number, fontSize: number = 12, style: 'normal' | 'bold' = 'normal') => {
      pdf.setFontSize(fontSize)
      pdf.setFont('helvetica', style)
      pdf.text(text, x, currentY)
      currentY += fontSize * 0.4 + 2
    }

    // Helper function to add line
    const addLine = (x1: number, y1: number, x2: number, y2: number) => {
      pdf.line(x1, y1, x2, y2)
      currentY += 5
    }

    // Header
    pdf.setTextColor(30, 64, 175) // Blue color
    addText('Oral Health Screening Report', 20, 24, 'bold')
    pdf.setTextColor(0, 0, 0) // Reset to black
    currentY += 10

    // Patient Information
    addText('Patient Information:', 20, 16, 'bold')
    addLine(20, currentY - 2, 120, currentY - 2)
    
    addText(`Name: ${submission.patientName}`, 20, 12)
    addText(`Patient ID: ${submission.patientId}`, 20, 12)
    addText(`Email: ${submission.patientEmail}`, 20, 12)
    addText(`Date: ${new Date(submission.uploadDate).toLocaleDateString()}`, 20, 12)
    currentY += 10

    // Images Section
    addText('Dental Images:', 20, 16, 'bold')
    addLine(20, currentY - 2, 100, currentY - 2)
    
    try {
      // Original Image
      if (submission.originalImageUrl) {
        try {
          const originalImageBase64 = await getImageAsBase64(submission.originalImageUrl)
          addText('Original Image:', 20, 12)
          pdf.addImage(originalImageBase64, 'JPEG', 20, currentY, 80, 60)
          currentY += 70
        } catch (error) {
          addText('Original Image: Could not be loaded', 20, 12)
        }
      }

      // Annotated Image
      if (submission.annotatedImageUrl) {
        try {
          const annotatedImageBase64 = await getImageAsBase64(submission.annotatedImageUrl)
          addText('Annotated Image:', 20, 12)
          pdf.addImage(annotatedImageBase64, 'JPEG', 20, currentY, 80, 60)
          currentY += 70
        } catch (error) {
          addText('Annotated Image: Could not be loaded', 20, 12)
        }
      }
    } catch (error) {
      addText('Images could not be loaded in this report.', 20, 12)
    }

    // Add new page if needed
    if (currentY > 250) {
      pdf.addPage()
      currentY = 20
    }

    // Analysis Section
    addText('SCREENING REPORT:', 20, 16, 'bold')
    addLine(20, currentY - 2, 130, currentY - 2)

    const findings = analyzeAnnotations(submission.annotationData || [])
    if (findings.length > 0) {
      findings.forEach((finding) => {
        addText(`• ${finding.label} (${finding.count} occurrence${finding.count > 1 ? 's' : ''})`, 25, 12)
      })
    } else {
      addText('No specific findings annotated in the images.', 20, 12)
    }

    currentY += 10

    // Treatment Recommendations
    addText('TREATMENT RECOMMENDATIONS:', 20, 16, 'bold')
    addLine(20, currentY - 2, 160, currentY - 2)

    const recommendations = getRecommendations(findings)
    if (recommendations.length > 0) {
      recommendations.forEach((rec, index) => {
        addText(`${index + 1}. ${rec.condition}:`, 20, 12, 'bold')
        // Split long treatment text
        const treatmentLines = pdf.splitTextToSize(rec.treatment, 160)
        treatmentLines.forEach((line: string) => {
          addText(`   ${line}`, 25, 11)
        })
        currentY += 5
      })
    } else {
      addText('General recommendations:', 20, 12, 'bold')
      addText('• Maintain regular oral hygiene routine', 25, 11)
      addText('• Schedule regular dental check-ups every 6 months', 25, 11)
      addText('• Consult with a dental professional for comprehensive evaluation', 25, 11)
    }

    // Patient Notes
    if (submission.note && submission.note.trim()) {
      currentY += 10
      addText('PATIENT NOTES:', 20, 16, 'bold')
      addLine(20, currentY - 2, 100, currentY - 2)
      
      const noteLines = pdf.splitTextToSize(submission.note, 160)
      noteLines.forEach((line: string) => {
        addText(line, 20, 11)
      })
    }

    // Footer
    currentY = pdf.internal.pageSize.height - 30
    pdf.setFontSize(8)
    pdf.setTextColor(100, 100, 100)
    pdf.text('This report is generated by OralVis Healthcare AI system.', 20, currentY)
    pdf.text('Please consult with a dental professional for proper diagnosis and treatment.', 20, currentY + 8)
    pdf.text(`Report generated on: ${new Date().toLocaleString()}`, 20, currentY + 16)

    // Save the PDF
    const pdfBuffer = Buffer.from(pdf.output('arraybuffer'))
    await require('fs/promises').writeFile(outputPath, pdfBuffer)

  } catch (error) {
    console.error('PDF generation error:', error)
    throw error
  }
}

function analyzeAnnotations(annotations: any[]): Array<{ label: string; color: string; count: number }> {
  const findings: { [key: string]: { label: string; color: string; count: number } } = {}

  if (!annotations || annotations.length === 0) {
    return []
  }

  annotations.forEach((annotation) => {
    const key = annotation.label || annotation.type || annotation.className || 'Unknown Finding'
    const color = annotation.color || annotation.attrs?.stroke || annotation.attrs?.fill || "#000000"
    
    if (findings[key]) {
      findings[key].count++
    } else {
      findings[key] = {
        label: key,
        color: color,
        count: 1,
      }
    }
  })

  return Object.values(findings)
}

function getRecommendations(findings: Array<{ label: string; color: string; count: number }>) {
  const recommendationMap: { [key: string]: string } = {
    "Inflamed/Red gums": "Scaling and professional cleaning. Improve oral hygiene routine.",
    "Malaligned teeth": "Orthodontic consultation for braces or clear aligners.",
    "Receded gums": "Gum surgery consultation. Use soft-bristled toothbrush.",
    "Stains": "Professional teeth cleaning and polishing. Consider whitening treatment.",
    "Attrition/Wear": "Dental filling or night guard to prevent further wear.",
    "Crown issues": "Crown inspection and possible replacement. Teeth-colored caps recommended.",
    "Cavity": "Dental filling required. Schedule appointment with dentist.",
    "Plaque buildup": "Professional cleaning and improved oral hygiene routine.",
    "Gingivitis": "Professional cleaning and better oral care regimen.",
    "Tooth wear": "Evaluation for bruxism, possible night guard recommendation.",
  }

  return findings.map((finding) => ({
    condition: finding.label,
    treatment: recommendationMap[finding.label] || "Consult with dental professional for proper evaluation and treatment plan.",
  }))
}