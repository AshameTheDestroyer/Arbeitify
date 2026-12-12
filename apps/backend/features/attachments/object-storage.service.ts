import { Injectable } from "@nestjs/common";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

@Injectable()
export class ObjectStorageService {
    private client: S3Client | null = null;

    private getClient() {
        if (!this.client) {
            this.client = new S3Client({
                region: process.env.S3_REGION ?? "us-east-1",
                endpoint: process.env.S3_ENDPOINT,
                forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
                credentials: {
                    accessKeyId: process.env.S3_ACCESS_KEY ?? "arbeitify",
                    secretAccessKey: process.env.S3_SECRET_KEY ?? "arbeitifysecret",
                },
            });
        }
        return this.client;
    }

    bucket() {
        return process.env.S3_BUCKET ?? "arbeitify";
    }

    async putObject(key: string, body: Buffer, contentType: string) {
        await this.getClient().send(
            new PutObjectCommand({
                Bucket: this.bucket(),
                Key: key,
                Body: body,
                ContentType: contentType,
            }),
        );
    }

    async deleteObject(key: string) {
        await this.getClient().send(
            new DeleteObjectCommand({
                Bucket: this.bucket(),
                Key: key,
            }),
        );
    }

    async getObject(key: string) {
        const res = await this.getClient().send(
            new GetObjectCommand({
                Bucket: this.bucket(),
                Key: key,
            }),
        );
        const bytes = await res.Body?.transformToByteArray();
        return {
            body: bytes ? Buffer.from(bytes) : Buffer.alloc(0),
            contentType: res.ContentType ?? "application/octet-stream",
        };
    }

    async presignGet(key: string) {
        return getSignedUrl(
            this.getClient(),
            new GetObjectCommand({
                Bucket: this.bucket(),
                Key: key,
            }),
            { expiresIn: 60 * 10 },
        );
    }
}
