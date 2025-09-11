"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 text-gray-800">
      <main className="flex flex-col items-center justify-center text-center px-4 py-8">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 text-gray-900">
          Welcome to <span className="text-blue-600">DentalCare</span>
        </h1>
        <p className="text-lg md:text-xl mb-8 max-w-2xl">
          Your comprehensive solution for streamlined dental screening and efficient management of patient submissions and reports.
          Leverage our platform to simplify your workflow, enhance diagnostic accuracy, and improve patient care.
        </p>
        <Link href="/login" passHref>
          <Button size="lg" className="px-8 py-3 text-lg">
            Get Started
          </Button>
        </Link>
      </main>

      <footer className="absolute bottom-0 w-full py-4 text-center text-gray-600 text-sm">
        © {new Date().getFullYear()} DentalCare. All rights reserved.
      </footer>
    </div>
  )
}
