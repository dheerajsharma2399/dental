"use client"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, Clock, CheckCircle, AlertCircle } from "lucide-react"

interface StatsData {
  total: number
  uploaded: number
  annotated: number
  reported: number
}

export function StatsCards() {
  const [stats, setStats] = useState<StatsData>({
    total: 0,
    uploaded: 0,
    annotated: 0,
    reported: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem("token")
        const response = await fetch("/api/submissions", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          const data = await response.json()
          const submissions = data.submissions

          const statsData = {
            total: submissions.length,
            uploaded: submissions.filter((s: any) => s.status === "uploaded").length,
            annotated: submissions.filter((s: any) => s.status === "annotated").length,
            reported: submissions.filter((s: any) => s.status === "reported").length,
          }

          setStats(statsData)
        }
      } catch (error) {
        console.error("Failed to fetch stats:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
  }, [])

  const cards = [
    {
      title: "Total Submissions",
      value: stats.total,
      description: "All patient submissions",
      icon: FileText,
      color: "text-blue-600",
    },
    {
      title: "Pending Review",
      value: stats.uploaded,
      description: "Awaiting analysis",
      icon: Clock,
      color: "text-orange-600",
    },
    {
      title: "Analysis Complete",
      value: stats.annotated,
      description: "Ready for reporting",
      icon: AlertCircle,
      color: "text-yellow-600",
    },
    {
      title: "Reports Generated",
      value: stats.reported,
      description: "Completed cases",
      icon: CheckCircle,
      color: "text-green-600",
    },
  ]

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => {
        const Icon = card.icon
        return (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <Icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.description}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
