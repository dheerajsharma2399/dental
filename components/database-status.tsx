"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Database, CheckCircle, AlertCircle, Loader2 } from "lucide-react"

export function DatabaseStatus() {
  const [isInitializing, setIsInitializing] = useState(false)
  const [initStatus, setInitStatus] = useState<"idle" | "success" | "error">("idle")

  const initializeDatabase = async () => {
    setIsInitializing(true)
    setInitStatus("idle")

    try {
      const response = await fetch("/api/init-db", {
        method: "POST",
      })

      if (response.ok) {
        setInitStatus("success")
      } else {
        setInitStatus("error")
      }
    } catch (error) {
      setInitStatus("error")
    } finally {
      setIsInitializing(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Database Setup
        </CardTitle>
        <CardDescription>Initialize the database with indexes and default users</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span>Database Status</span>
          {initStatus === "success" && (
            <Badge variant="default" className="bg-green-100 text-green-800">
              <CheckCircle className="h-3 w-3 mr-1" />
              Initialized
            </Badge>
          )}
          {initStatus === "error" && (
            <Badge variant="destructive">
              <AlertCircle className="h-3 w-3 mr-1" />
              Error
            </Badge>
          )}
          {initStatus === "idle" && <Badge variant="secondary">Not Initialized</Badge>}
        </div>

        <Button onClick={initializeDatabase} disabled={isInitializing} className="w-full">
          {isInitializing && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          Initialize Database
        </Button>

        {initStatus === "success" && (
          <div className="text-sm text-green-600 bg-green-50 p-3 rounded-md">
            <p className="font-medium">Database initialized successfully!</p>
            <p className="mt-1">Default credentials:</p>
            <p>Admin: admin@oralvis.com / admin123</p>
            <p>Patient: patient@example.com / patient123</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
