// lib/pdf-generator.ts - Fixed version for Vercel
import PDFDocument from "pdfkit"
import { createWriteStream } from "fs"
import { writeFile } from "fs/promises"
import type { Submission } from "./Submission"

// Helper to fetch an image from a URL and return as a Buffer
async function fetchImage(url: string): Promise<Buffer> {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.statusText}`)
    }
    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  } catch (error) {
    console.warn(`Could not fetch image from ${url}:`, error)
    throw error
  }
}

export async function generateDentalReport(submission: Submission, outputPath: string): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      // Create PDF with minimal font configuration for Vercel compatibility
      const doc = new PDFDocument({ 
        margin: 50, 
        size: "A4",
        // Don't specify fonts - use built-in ones
        info: {
          Title: `Dental Report - ${submission.patientName}`,
          Author: 'OralVis Healthcare',
          Subject: 'Dental Screening Report'
        }
      })

      // For Vercel, we need to write directly to a buffer or file
      const chunks: Buffer[] = []
      
      doc.on('data', (chunk) => chunks.push(chunk))
      doc.on('end', async () => {
        try {
          const pdfBuffer = Buffer.concat(chunks)
          await writeFile(outputPath, pdfBuffer)
          resolve()
        } catch (writeError) {
          reject(writeError)
        }
      })
      
      doc.on('error', (error) => reject(error))

      // Header - Use built-in fonts only
      doc.fontSize(24).fillColor("#1e40af").text("Oral Health Screening", { align: "center" })
      doc.fontSize(20).fillColor("#1e40af").text("Report", { align: "center" })
      doc.moveDown(1)

      // Patient Information Section
      doc.fontSize(16).fillColor("#000000").text("Patient Information:")
      doc.moveTo(doc.x, doc.y).lineTo(doc.x + 200, doc.y).stroke() // Underline
      doc.moveDown(0.5)

      doc.fontSize(12)
      doc.text(`Name: ${submission.patientName}`)
      doc.text(`Patient ID: ${submission.patientId}`)
      doc.text(`Email: ${submission.patientEmail}`)
      doc.text(`Date: ${new Date(submission.uploadDate).toLocaleDateString()}`)
      doc.moveDown(1)

      // Images Section
      doc.fontSize(16).text("Dental Images:")
      doc.moveTo(doc.x, doc.y).lineTo(doc.x + 150, doc.y).stroke() // Underline
      doc.moveDown(0.5)

      let imagesAdded = false

      try {
        // Original Image
        if (submission.originalImageUrl) {
          try {
            const imageBuffer = await fetchImage(submission.originalImageUrl)
            doc.fontSize(12).text("Original Image:")
            doc.moveDown(0.3)
            doc.image(imageBuffer, {
              fit: [200, 150],
              align: 'left'
            })
            doc.moveDown(1)
            imagesAdded = true
          } catch (imgError) {
            console.warn("Could not load original image:", imgError)
            doc.fontSize(12).text("Original Image: Could not be loaded")
            doc.moveDown(1)
          }
        }

        // Annotated Image
        if (submission.annotatedImageUrl) {
          try {
            const annotatedImageBuffer = await fetchImage(submission.annotatedImageUrl)
            doc.fontSize(12).text("Annotated Image:")
            doc.moveDown(0.3)
            doc.image(annotatedImageBuffer, {
              fit: [200, 150],
              align: 'left'
            })
            doc.moveDown(1)
            imagesAdded = true
          } catch (imgError) {
            console.warn("Could not load annotated image:", imgError)
            doc.fontSize(12).text("Annotated Image: Could not be loaded")
            doc.moveDown(1)
          }
        }

        if (!imagesAdded) {
          doc.text("Images could not be loaded in this report.")
          doc.moveDown(1)
        }
      } catch (imageError) {
        console.warn("Error processing images:", imageError)
        doc.text("Images could not be loaded in this report.")
        doc.moveDown(1)
      }

      // Add new page for analysis if we have content
      if (doc.y > doc.page.height - 200) {
        doc.addPage()
      }

      // Screening Report Section
      doc.fontSize(16).text("SCREENING REPORT:")
      doc.moveTo(doc.x, doc.y).lineTo(doc.x + 180, doc.y).stroke() // Underline
      doc.moveDown(0.5)

      // Analysis based on annotations
      const findings = analyzeAnnotations(submission.annotationData || [])

      if (findings.length > 0) {
        doc.fontSize(12)
        findings.forEach((finding) => {
          // Create colored bullet point
          doc.fillColor(finding.color || "#000000")
          doc.circle(doc.x, doc.y + 6, 3).fill()
          
          doc.fillColor("#000000")
          doc.text(`  ${finding.label} (${finding.count} occurrence${finding.count > 1 ? 's' : ''})`, doc.x + 10, doc.y)
          doc.moveDown(0.5)
        })
      } else {
        doc.fontSize(12).text("No specific findings annotated in the images.")
      }

      doc.moveDown(1)

      // Treatment Recommendations
      doc.fontSize(16).text("TREATMENT RECOMMENDATIONS:")
      doc.moveTo(doc.x, doc.y).lineTo(doc.x + 250, doc.y).stroke() // Underline
      doc.moveDown(0.5)

      const recommendations = getRecommendations(findings)
      doc.fontSize(12)
      
      if (recommendations.length > 0) {
        recommendations.forEach((rec, index) => {
          doc.text(`${index + 1}. ${rec.condition}:`, { continued: false })
          doc.text(`   ${rec.treatment}`, { indent: 20 })
          doc.moveDown(0.5)
        })
      } else {
        doc.text("General recommendations:")
        doc.text("• Maintain regular oral hygiene routine")
        doc.text("• Schedule regular dental check-ups every 6 months")
        doc.text("• Consult with a dental professional for comprehensive evaluation")
      }

      // Patient Notes
      if (submission.note && submission.note.trim()) {
        doc.moveDown(1)
        doc.fontSize(16).text("PATIENT NOTES:")
        doc.moveTo(doc.x, doc.y).lineTo(doc.x + 150, doc.y).stroke() // Underline
        doc.moveDown(0.5)
        doc.fontSize(12).text(submission.note)
      }

      // Footer
      doc.moveDown(2)
      doc.fontSize(10).fillColor("#666666")
      doc.text("This report is generated by OralVis Healthcare AI system.", { align: "center" })
      doc.text("Please consult with a dental professional for proper diagnosis and treatment.", { align: "center" })
      doc.text(`Report generated on: ${new Date().toLocaleString()}`, { align: "center" })

      // End the document
      doc.end()

    } catch (error) {
      console.error("PDF generation error:", error)
      reject(error)
    }
  })
}

function analyzeAnnotations(annotations: any[]): Array<{ label: string; color: string; count: number }> {
  const findings: { [key: string]: { label: string; color: string; count: number } } = {}

  if (!annotations || annotations.length === 0) {
    return []
  }

  annotations.forEach((annotation) => {
    // Handle different annotation formats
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