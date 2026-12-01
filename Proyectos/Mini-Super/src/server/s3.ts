import { S3Client } from "@aws-sdk/client-s3";
import { env } from "~/env";

const globalForS3 = globalThis as unknown as {
  s3Client: S3Client | undefined;
};

export const s3 =
  globalForS3.s3Client ??
  new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY,
      secretAccessKey: env.S3_SECRET_KEY,
    },
    forcePathStyle: true,
  });

if (env.NODE_ENV !== "production") {
  globalForS3.s3Client = s3;
}