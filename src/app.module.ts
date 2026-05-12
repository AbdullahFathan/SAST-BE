import 'dotenv/config';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ClientsModule, Transport } from '@nestjs/microservices';

import { ProcessScanJobUseCase } from './application/use-cases/process-scan-job.usecase';
import { AI_SERVICE_TOKEN } from './domain/interfaces/ai.service.interface';
import { GeminiAdapter } from './infrastructure/ai/gemini.adapter';
import { REPORT_SERVICE_TOKEN } from './domain/interfaces/report.service.interface';
import { PdfMakeAdapter } from './infrastructure/report/pdfmake.adapter';
import { STORAGE_SERVICE_TOKEN } from './domain/interfaces/storage.service.interface';
import { MinioAdapter } from './infrastructure/storage/minio.adapter';
import { SCAN_JOB_REPOSITORY_TOKEN } from './domain/interfaces/scan-job.repository.interface';
import { PrismaScanJobRepository } from './infrastructure/database/prisma-scan-job.repository';
import { ScanJobConsumer } from './delivery/worker/scan-job.consumer';

import { ENV } from './config/env.config';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'RABBITMQ_SERVICE',
        transport: Transport.RMQ,
        options: {
          urls: [ENV.RABBITMQ_URL],
          queue: 'scan_queue',
          queueOptions: {
            durable: true,
          },
        },
      },
    ]),
  ],
  controllers: [AppController, ScanJobConsumer],
  providers: [
    AppService,
    ProcessScanJobUseCase,
    {
      provide: AI_SERVICE_TOKEN,
      useClass: GeminiAdapter,
    },
    {
      provide: REPORT_SERVICE_TOKEN,
      useClass: PdfMakeAdapter,
    },
    {
      provide: STORAGE_SERVICE_TOKEN,
      useClass: MinioAdapter,
    },
    {
      provide: SCAN_JOB_REPOSITORY_TOKEN,
      useClass: PrismaScanJobRepository,
    },
  ],
})
export class AppModule {}
