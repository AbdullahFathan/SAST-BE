import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { IStorageService } from '../../domain/interfaces/storage.service.interface';
import { Client } from 'minio';

import { ENV } from '../../config/env.config';

@Injectable()
export class MinioAdapter implements IStorageService, OnModuleInit {
  private readonly logger = new Logger(MinioAdapter.name);
  private minioClient: Client;
  private bucketName = ENV.MINIO_BUCKET_NAME;

  constructor() {
    this.minioClient = new Client({
      endPoint: ENV.MINIO_ENDPOINT,
      port: ENV.MINIO_PORT,
      useSSL: ENV.MINIO_USE_SSL,
      accessKey: ENV.MINIO_ACCESS_KEY,
      secretKey: ENV.MINIO_SECRET_KEY,
    });
  }

  async onModuleInit() {
    try {
      const exists = await this.minioClient.bucketExists(this.bucketName);
      if (!exists) {
        await this.minioClient.makeBucket(this.bucketName, 'us-east-1');
        this.logger.log(`Bucket '${this.bucketName}' created successfully.`);
      } else {
        this.logger.log(`Bucket '${this.bucketName}' already exists.`);
      }
    } catch (err) {
      this.logger.error(`Error checking/creating bucket: ${(err as Error).message}`);
    }
  }

  async downloadFile(fileUrl: string): Promise<string> {
    let objectName = fileUrl;
    try {
      const parsedUrl = new URL(fileUrl);
      const prefix = `/${this.bucketName}/`;
      if (parsedUrl.pathname.startsWith(prefix)) {
        objectName = parsedUrl.pathname.substring(prefix.length);
      } else if (parsedUrl.pathname.startsWith('/')) {
        objectName = parsedUrl.pathname.substring(1);
      }
    } catch (e) {
      // fileUrl is not a valid URL, assume it's already an objectName
    }
    
    return new Promise(async (resolve, reject) => {
      let data = '';
      try {
        const dataStream = await this.minioClient.getObject(this.bucketName, objectName);
        dataStream.on('data', (chunk) => {
          data += chunk.toString();
        });
        dataStream.on('end', () => {
          resolve(data);
        });
        dataStream.on('error', (err) => {
          reject(err);
        });
      } catch (err) {
        this.logger.error(`Error getObject from MinIO: ${(err as Error).message}`);
        reject(err);
      }
    });
  }

  async uploadFile(buffer: Buffer, fileName: string): Promise<string> {
    try {
      await this.minioClient.putObject(this.bucketName, fileName, buffer);
      const protocol = ENV.MINIO_USE_SSL ? 'https' : 'http';
      const url = `${protocol}://${ENV.MINIO_ENDPOINT}:${ENV.MINIO_PORT}/${this.bucketName}/${fileName}`;
      return url;
    } catch (err) {
      this.logger.error(`Error putObject to MinIO: ${(err as Error).message}`);
      throw err;
    }
  }
}
