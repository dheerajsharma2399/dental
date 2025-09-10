import { type NextRequest, NextResponse } from "next/server"
import { verifyToken } from "./lib/auth"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  console.log("[v0] Middleware processing:", pathname)

  // Public routes that don't require authentication
  const publicRoutes = ["/login", "/register", "/"]

  if (publicRoutes.includes(pathname)) {
    console.log("[v0] Public route, allowing access")
    return NextResponse.next()
  }

  // Check for JWT token in Authorization header or cookies
  const authHeader = request.headers.get("authorization")
  const token = authHeader?.replace("Bearer ", "") || request.cookies.get("token")?.value

  if (!token) {
    console.log("[v0] No token found, redirecting to login")
    return NextResponse.redirect(new URL("/login", request.url))
  }

  const decoded = await verifyToken(token)
  if (!decoded) {
    console.log("[v0] Invalid token, redirecting to login")
    return NextResponse.redirect(new URL("/login", request.url))
  }

  console.log("[v0] Valid token for user:", (decoded as any).email, "role:", (decoded as any).role)

  // Role-based access control
  if (pathname.startsWith("/admin") && (decoded as any).role !== "admin") {
    console.log("[v0] Non-admin trying to access admin route, redirecting")
    return NextResponse.redirect(new URL("/patient/dashboard", request.url))
  }

  if (pathname.startsWith("/patient") && (decoded as any).role !== "patient") {
    console.log("[v0] Non-patient trying to access patient route, redirecting")
    return NextResponse.redirect(new URL("/admin/dashboard", request.url))
  }

  if (pathname === "/dashboard") {
    if ((decoded as any).role === "patient") {
      console.log("[v0] Redirecting patient to patient dashboard")
      return NextResponse.redirect(new URL("/patient/dashboard", request.url))
    } else if ((decoded as any).role === "admin") {
      console.log("[v0] Redirecting admin to admin dashboard")
      return NextResponse.redirect(new URL("/admin/dashboard", request.url))
    }
  }

  console.log("[v0] Access granted to:", pathname)
  return NextResponse.next()
}

export const config = {
  matcher: ["/admin/:path*", "/patient/:path*", "/dashboard"],
}
