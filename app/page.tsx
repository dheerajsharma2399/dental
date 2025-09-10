"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

export default function HomePage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  const [isInitializing, setIsInitializing] = useState(false)

  useEffect(() => {
    if (!loading && user) {
      if (user.role === "admin") {
        router.push("/admin/dashboard")
      } else if (user.role === "patient") {
        router.push("/patient/dashboard")
      }
    }
  }, [user, loading, router])

  const initializeDatabase = async () => {
    setIsInitializing(true)
    try {
      const response = await fetch("/api/init-db", {
        method: "POST",
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: "Database Initialized",
          description: "Demo users have been created successfully",
        })
      } else {
        toast({
          title: "Initialization Failed",
          description: data.error || "Failed to initialize database",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Database initialization error:", error);
      toast({
        title: "Error",
        description: "Failed to initialize database",
        variant: "destructive",
      })
    } finally {
      setIsInitializing(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-blue-900">OralVis Healthcare</CardTitle>
          <CardDescription className="text-lg">Dental Screening Platform</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground">
            Welcome to our dental screening platform. Please login or register to continue.
          </p>
          <div className="space-y-2">
            <Button asChild className="w-full">
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild variant="outline" className="w-full bg-transparent">
              <Link href="/register">Register</Link>
            </Button>
          </div>

          <div className="border-t pt-4 mt-6">
            <p className="text-sm text-center text-gray-600 mb-3">
              First time setup? Initialize the database with demo users:
            </p>
            <Button onClick={initializeDatabase} disabled={isInitializing} variant="secondary" className="w-full">
              {isInitializing ? "Initializing..." : "Setup Demo Users"}
            </Button>
          </div>

          <div className="bg-gray-50 p-3 rounded-lg text-sm">
            <p className="font-medium text-gray-700 mb-2 text-center">Demo Credentials:</p>
            <div className="space-y-1 text-gray-600 text-xs">
              <p>
                <strong>Admin:</strong> admin@oralvis.com / admin123
              </p>
              <p>
                <strong>Patient:</strong> patient@oralvis.com / patient123
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
