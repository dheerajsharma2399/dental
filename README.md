# Dental Screening Platform

## System Architecture
![Architecture Diagram](https://mermaid.ink/svg/eyJJRCI6ImRpYWdyYW0tMjAyNDA2MTgxMjM0MjMiLCJsaW5rIjp7InN0cm9rZSI6IiMwMDAiLCJzdHJva2Utd2lkdGgiOjJ9LCJ0aGVtZSI6ImJhc2UiLCJmbG93Y2hhcnQiOnsidHlwZSI6ImdyYXBoIHRkIiwibm9kZXMiOltbIk5leHQuanMgRnJvbnRlbmQiXSxbIk5vZGUuanMgQVBJIFJvdXRlcyJdLFsiTW9uZ29EQiJdLFsiQVdTIFMzIl0sWyJKV1QgQXV0aGVudGljYXRpb24iXSxbIlBhdGllbnQgU3VibWlzc2lvbnMiXSxbIlVzZXIgQWNjb3VudHMiXSxbIk1lZGljYWwgSW1hZ2VzIl0sWyJSb2xlLWJhc2VkIEFjY2VzcyJdXX19)

```mermaid
graph TD
    A[Next.js Frontend] --> B[Node.js API Routes]
    B --> C[MongoDB]
    B --> D[AWS S3]
    B --> E[JWT Authentication]
    C --> F[Patient Submissions]
    C --> G[User Accounts]
    D --> H[Medical Images]
    E --> I[Role-based Access]
```

## Core Components

| Component          | Technology          | Description                              |
|--------------------|---------------------|------------------------------------------|
| Frontend           | Next.js 14          | App Router, Server Components, Shadcn UI |
| Authentication     | JWT                 | Role-based access control                |
| Database           | MongoDB Atlas       | Patient records, user accounts           |
| File Storage       | AWS S3              | X-ray images and PDF reports             |
| API Layer          | Next.js API Routes  | REST endpoints with TypeScript           |

## Common Errors & Solutions

### 1. 405 Method Not Allowed in Admin Dashboard
**Symptoms:**  
- Failed to fetch submissions  
- Vercel logs show 405 status

**Resolution:**  
```typescript
// app/api/submissions/route.ts
export async function GET(request: NextRequest) {
  // Add admin role verification
  const decoded = await verifyToken(token);
  if (!decoded || decoded.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

### 2. S3 Upload Failures
**Troubleshooting Steps:**  
1. Verify AWS credentials in `.env`
2. Check S3 bucket permissions
3. Test with curl:
```bash
curl -X POST -F "image=@test.jpg" -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/submissions
```

### 3. MongoDB Connection Issues
**Diagnosis:**  
```bash
mongo "mongodb+srv://user:pass@cluster0.a6zf1ni.mongodb.net/test" --eval "db.runCommand({ping:1})"
```

**Common Fixes:**  
- Update connection string in `.env`
- Whitelist IP in Atlas dashboard
- Check cluster tier limits

## Development Setup

```bash
git clone https://github.com/yourrepo/dental-screening.git
cd dental-screening
npm install
cp .env.example .env.local
npm run dev
```

## Deployment Guide

1. Vercel Configuration:
```yaml
# vercel.json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/app" }],
  "env": {
    "MONGODB_URI": "@mongodb_uri",
    "AWS_ACCESS_KEY_ID": "@aws_key",
    "AWS_SECRET_ACCESS_KEY": "@aws_secret"
  }
}
```

2. Required Environment Variables:
```ini
# .env.local
MONGODB_URI="mongodb+srv://user:pass@cluster.mongodb.net/dental"
AWS_S3_BUCKET="your-bucket-name"
JWT_SECRET="your-jwt-secret-key"
