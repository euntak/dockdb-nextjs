import {
  S3Client,
  ListObjectsV2Command,
  PutObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { NodeHttpHandler } from '@smithy/node-http-handler';
import https from 'https';

// Lazy initialization to ensure env vars are loaded
let r2Client: S3Client | null = null;

function getR2Client(): S3Client {
  if (!r2Client) {
    const httpsAgent = new https.Agent({
      rejectUnauthorized: true,
      minVersion: 'TLSv1.2',
    });

    r2Client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
      requestHandler: new NodeHttpHandler({
        httpsAgent,
      }),
    });
  }
  return r2Client;
}

function getBucketName(): string {
  return process.env.R2_BUCKET_NAME || 'duckdb-csv';
}

function getPublicUrl(): string {
  return process.env.R2_PUBLIC_URL || '';
}

const CSV_PREFIX = 'csv/';

export type R2File = {
  key: string;
  size: number;
  lastModified: Date;
  url: string;
};

/**
 * List all CSV files in the R2 bucket (from csv/ folder)
 */
export async function listFiles(): Promise<R2File[]> {
  const client = getR2Client();
  const command = new ListObjectsV2Command({
    Bucket: getBucketName(),
    Prefix: CSV_PREFIX,
  });

  const response = await client.send(command);

  if (!response.Contents) {
    return [];
  }

  return response.Contents.filter((obj) => obj.Key?.endsWith('.csv')).map(
    (obj) => {
      const displayKey = obj.Key?.replace(CSV_PREFIX, '') || '';
      return {
        key: displayKey,
        size: obj.Size || 0,
        lastModified: obj.LastModified || new Date(),
        url: `${getPublicUrl()}/${obj.Key}`,
      };
    }
  );
}

/**
 * Upload a CSV file to R2 (to csv/ folder)
 */
export async function uploadFile(
  key: string,
  content: Buffer | Uint8Array,
  contentType: string = 'text/csv'
): Promise<R2File> {
  const client = getR2Client();
  const fullKey = `${CSV_PREFIX}${key}`;
  const command = new PutObjectCommand({
    Bucket: getBucketName(),
    Key: fullKey,
    Body: content,
    ContentType: contentType,
  });

  await client.send(command);

  return {
    key,
    size: content.length,
    lastModified: new Date(),
    url: `${getPublicUrl()}/${fullKey}`,
  };
}

/**
 * Delete a file from R2 (from csv/ folder)
 */
export async function deleteFile(key: string): Promise<void> {
  const client = getR2Client();
  const fullKey = `${CSV_PREFIX}${key}`;
  const command = new DeleteObjectCommand({
    Bucket: getBucketName(),
    Key: fullKey,
  });

  await client.send(command);
}
