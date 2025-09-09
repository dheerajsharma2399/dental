"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Cloud, HardDrive, Settings, CheckCircle, AlertCircle } from "lucide-react"

export function StorageSettings() {
  const [useS3, setUseS3] = useState(process.env.NEXT_PUBLIC_USE_S3 === "true")
  const [s3Config, setS3Config] = useState({
    region: process.env.NEXT_PUBLIC_AWS_REGION || "",
    bucket: process.env.NEXT_PUBLIC_AWS_S3_BUCKET || "",
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Storage Configuration
        </CardTitle>
        <CardDescription>Configure file storage for images and PDF reports</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-base">Storage Provider</Label>
            <p className="text-sm text-muted-foreground">Choose between local storage or AWS S3</p>
          </div>
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4" />
            <Switch checked={useS3} onCheckedChange={setUseS3} />
            <Cloud className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span>Current Provider</span>
          <Badge variant={useS3 ? "default" : "secondary"}>
            {useS3 ? (
              <>
                <Cloud className="h-3 w-3 mr-1" />
                AWS S3
              </>
            ) : (
              <>
                <HardDrive className="h-3 w-3 mr-1" />
                Local Storage
              </>
            )}
          </Badge>
        </div>

        {useS3 && (
          <div className="space-y-4 p-4 border rounded-lg">
            <h4 className="font-medium">S3 Configuration</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="region">AWS Region</Label>
                <Input
                  id="region"
                  value={s3Config.region}
                  onChange={(e) => setS3Config((prev) => ({ ...prev, region: e.target.value }))}
                  placeholder="us-east-1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bucket">S3 Bucket</Label>
                <Input
                  id="bucket"
                  value={s3Config.bucket}
                  onChange={(e) => setS3Config((prev) => ({ ...prev, bucket: e.target.value }))}
                  placeholder="dental-screening-files"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm">
              {s3Config.region && s3Config.bucket ? (
                <>
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-green-600">Configuration looks good</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-amber-600">Please configure AWS credentials in environment variables</span>
                </>
              )}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <h4 className="font-medium">Storage Features</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>Image uploads</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>Annotated images</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>PDF reports</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span>Secure file access</span>
            </div>
          </div>
        </div>

        {useS3 && (
          <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-md">
            <p className="font-medium text-blue-900">S3 Benefits:</p>
            <ul className="mt-1 space-y-1 text-blue-800">
              <li>• Scalable cloud storage</li>
              <li>• Automatic backups and redundancy</li>
              <li>• Global content delivery</li>
              <li>• Cost-effective for large files</li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
