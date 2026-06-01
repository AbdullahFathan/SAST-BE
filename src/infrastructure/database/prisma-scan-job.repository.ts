import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient, ScanStatus, SeverityLevel } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { IScanJobRepository } from '../../domain/interfaces/scan-job.repository.interface';
import { ScanJob } from '../../domain/entities/scan-job.entity';
import { Vulnerability } from '../../domain/entities/vulnerability.entity';
import { ENV } from '../../config/env.config';

@Injectable()
export class PrismaScanJobRepository extends PrismaClient implements IScanJobRepository, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaScanJobRepository.name);

  constructor() {
    const connectionString = ENV.DATABASE_URL;
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async createJob(sourceType: 'DIRECT_SNIPPET' | 'CI_CD_WEBHOOK', sourceReference: string): Promise<ScanJob> {
    const task = await this.scanTask.create({
      data: {
        sourceType: sourceType as any,
        sourceReference,
        status: 'PENDING',
      },
    });
    
    return new ScanJob(
      task.id,
      task.sourceReference,
      task.status as 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED',
      task.pdfReportUrl,
      task.errorMessage,
      task.createdAt,
      task.completedAt || undefined
    );
  }

  async findById(id: string): Promise<ScanJob | null> {
    const task = await this.scanTask.findUnique({
      where: { id },
    });
    if (!task) return null;
    
    return new ScanJob(
      task.id,
      task.sourceReference,
      task.status as 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED',
      task.pdfReportUrl,
      task.errorMessage,
      task.createdAt,
      task.completedAt || undefined
    );
  }

  async updateStatus(id: string, status: string, reportUrl?: string | null, errorMessage?: string | null): Promise<void> {
    const completedAt = status === 'COMPLETED' ? new Date() : undefined;
    await this.scanTask.update({
      where: { id },
      data: {
        status: status as ScanStatus,
        pdfReportUrl: reportUrl,
        errorMessage,
        completedAt,
      },
    });
  }

  async saveVulnerabilities(jobId: string, vulnerabilities: Vulnerability[]): Promise<void> {
    if (vulnerabilities.length === 0) return;
    
    await this.vulnerability.createMany({
      data: vulnerabilities.map((v) => ({
        scanTaskId: jobId,
        vulnerabilityType: v.vulnerabilityName,
        severity: v.severity.toUpperCase() as SeverityLevel,
        description: v.description,
        remediationCode: v.remediationCode,
      })),
    });
  }
}
