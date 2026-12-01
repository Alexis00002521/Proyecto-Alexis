import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { randomUUID } from "crypto";
import { s3 } from "~/server/s3";
import { env } from "~/env";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

export async function POST(req: Request) {
  try {
    // 1. Verifica sesión y rol ADMINISTRADOR aquí antes de procesar el archivo
    // const session = await auth();
    // if (!session?.user || session.user.role !== "ADMIN") {
    //   return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    // }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No se envió ningún archivo válido" },
        { status: 400 },
      );
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Formato no permitido. Usa JPG, PNG o WEBP" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "La imagen supera el límite de 3 MB" },
        { status: 400 },
      );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());

    // 2. Optimiza a WebP para reducir peso en disco y acelerar carga en caja
    const webpBuffer = await sharp(inputBuffer)
      .rotate()
      .resize(800, 800, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();

    const imageKey = `productos/${Date.now()}-${randomUUID()}.webp`;

    // 3. Sube a RustFS mediante API S3
    await s3.send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: imageKey,
        Body: webpBuffer,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    const imageUrl = `${env.S3_PUBLIC_URL.replace(/\/$/, "")}/${imageKey}`;

    return NextResponse.json({
      imageKey,
      imageUrl,
    });
  } catch (error) {
    console.error("Error subiendo imagen a S3/RustFS:", error);
    return NextResponse.json(
      { error: "Error interno al procesar o subir la imagen" },
      { status: 500 },
    );
  }
}