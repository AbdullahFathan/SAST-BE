import { Controller, Get, Post, Body, Inject, HttpCode, HttpStatus, HttpException } from '@nestjs/common';
import { AppService } from './app.service';
import { ClientProxy } from '@nestjs/microservices';
import type { IStorageService } from './domain/interfaces/storage.service.interface';
import { STORAGE_SERVICE_TOKEN } from './domain/interfaces/storage.service.interface';
import type { IScanJobRepository } from './domain/interfaces/scan-job.repository.interface';
import { SCAN_JOB_REPOSITORY_TOKEN } from './domain/interfaces/scan-job.repository.interface';
import * as crypto from 'crypto';

class SubmitCodeDto {
  code: string;
}

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject('RABBITMQ_SERVICE') private readonly rabbitClient: ClientProxy,
    @Inject(STORAGE_SERVICE_TOKEN) private readonly storageService: IStorageService,
    @Inject(SCAN_JOB_REPOSITORY_TOKEN) private readonly scanJobRepository: IScanJobRepository,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('api/scans')
  @HttpCode(HttpStatus.ACCEPTED)
  async submitScanJob(@Body() body: SubmitCodeDto) {
    if (!body || !body.code) {
      throw new HttpException('Kode tidak boleh kosong', HttpStatus.BAD_REQUEST);
    }

    // 1. Generate unique file name
    const randomId = crypto.randomUUID();
    const fileName = `snippets/snippet-${randomId}.txt`;
    
    // 2. Upload code snippet to MinIO as text file
    const buffer = Buffer.from(body.code, 'utf-8');
    const fileUrl = await this.storageService.uploadFile(buffer, fileName);
    
    // 3. Create ScanTask record in Database (PENDING)
    const scanJob = await this.scanJobRepository.createJob('DIRECT_SNIPPET', fileUrl);
    
    // 4. Emit message to RabbitMQ Queue
    this.rabbitClient.emit('SCAN_JOB', {
      jobId: scanJob.id,
      fileUrl: fileUrl,
    });
    
    // 5. Return fast response
    return {
      message: 'Kode berhasil diterima dan dimasukkan ke antrean pemindaian',
      jobId: scanJob.id,
      status: scanJob.status,
    };
  }
}
