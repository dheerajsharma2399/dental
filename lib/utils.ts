import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const convertS3UriToHttps = (s3Uri: string) => {
  if (!s3Uri || !s3Uri.startsWith('s3://')) {
    return s3Uri;
  }
  const bucketAndKey = s3Uri.substring(5);
  const bucket = bucketAndKey.split('/')[0];
  const key = bucketAndKey.substring(bucket.length + 1);
  const region = process.env.NEXT_PUBLIC_AWS_REGION || 'ap-south-1';
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
};