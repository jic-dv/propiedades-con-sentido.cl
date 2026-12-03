import "server-only";
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { serverEnv } from "@/lib/env/server";
import { UPLOAD_HEADERS } from "./keys";

// Compatible con Cloudflare R2 (produccion) y con el S3 de Supabase Storage (local).
const client = new S3Client({
  endpoint: serverEnv.STORAGE_ENDPOINT,
  region: serverEnv.STORAGE_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: serverEnv.STORAGE_ACCESS_KEY_ID,
    secretAccessKey: serverEnv.STORAGE_SECRET_ACCESS_KEY,
  },
  // Sin checksums automaticos: romperian el PUT directo desde el navegador.
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

const Bucket = serverEnv.STORAGE_BUCKET;

// URL firmada para que el navegador suba un unico objeto. El tamano y el tipo quedan firmados:
// si el navegador envia otra cosa, el almacenamiento rechaza la peticion.
export async function presignPut(key: string, contentLength: number): Promise<string> {
  const command = new PutObjectCommand({
    Bucket,
    Key: key,
    ContentType: UPLOAD_HEADERS["Content-Type"],
    ContentLength: contentLength,
    CacheControl: UPLOAD_HEADERS["Cache-Control"],
  });
  return getSignedUrl(client, command, {
    expiresIn: 300,
    signableHeaders: new Set(["content-type", "content-length", "cache-control"]),
  });
}

export async function headObject(
  key: string,
): Promise<{ size: number; contentType?: string } | null> {
  try {
    const out = await client.send(new HeadObjectCommand({ Bucket, Key: key }));
    return { size: out.ContentLength ?? 0, contentType: out.ContentType };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw error;
  }
}

export async function readFirstBytes(key: string, count = 12): Promise<Uint8Array> {
  const out = await client.send(
    new GetObjectCommand({ Bucket, Key: key, Range: `bytes=0-${count - 1}` }),
  );
  return (await out.Body?.transformToByteArray()) ?? new Uint8Array();
}

export async function deleteObjects(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  for (let i = 0; i < keys.length; i += 1000) {
    await client.send(
      new DeleteObjectsCommand({
        Bucket,
        Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true },
      }),
    );
  }
}

/** Sube un objeto desde el servidor (avatares: archivos chicos ya validados). */
export async function putObject(key: string, body: Uint8Array, contentType: string): Promise<void> {
  await client.send(
    new PutObjectCommand({
      Bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: UPLOAD_HEADERS["Cache-Control"],
    }),
  );
}
