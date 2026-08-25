import "server-only";

import {
  PutObjectCommand,
  S3Client,
  HeadBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";

const endpoint = process.env.MINIO_ENDPOINT;
const port = process.env.MINIO_PORT ?? "9000";
const useSSL = process.env.MINIO_USE_SSL === "true";
const bucket = process.env.MINIO_BUCKET;

if (!endpoint) {
  throw new Error("MINIO_ENDPOINT is not configured.");
}

if (!process.env.MINIO_ACCESS_KEY) {
  throw new Error("MINIO_ACCESS_KEY is not configured.");
}

if (!process.env.MINIO_SECRET_KEY) {
  throw new Error("MINIO_SECRET_KEY is not configured.");
}

if (!process.env.MINIO_BUCKET) {
  throw new Error("MINIO_BUCKET is not configured.");
}

const protocol = useSSL ? "https" : "http";

export const minioBucket = process.env.MINIO_BUCKET;

export const s3 = new S3Client({
  endpoint: `${protocol}://${endpoint}:${port}`,
  region: "us-east-1",
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY,
    secretAccessKey: process.env.MINIO_SECRET_KEY,
  },
});

export async function checkMinioConnection() {
  await s3.send(
    new HeadBucketCommand({
      Bucket: minioBucket,
    }),
  );
}

export async function uploadToMinio(
  objectKey: string,
  body: Buffer,
  contentType: string,
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: minioBucket,
      Key: objectKey,
      Body: body,
      ContentType: contentType,
    }),
  );

  return objectKey;
}

export async function deleteFromMinio(objectKey: string) {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: minioBucket,
      Key: objectKey,
    }),
  );
}

export async function uploadReceipt(
  objectKey: string,
  buffer: Buffer,
  contentType: string,
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
    }),
  );

  return {
    objectKey,
    bucket,
  };
}

export async function getReceipt(objectKey: string) {
  return s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
    }),
  );
}

