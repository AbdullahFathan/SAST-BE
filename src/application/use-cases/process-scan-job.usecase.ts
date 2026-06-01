import { Injectable, Inject, Logger } from '@nestjs/common';
import type { IAiService } from '../../domain/interfaces/ai.service.interface';
import { AI_SERVICE_TOKEN } from '../../domain/interfaces/ai.service.interface';
import type { IReportService } from '../../domain/interfaces/report.service.interface';
import { REPORT_SERVICE_TOKEN } from '../../domain/interfaces/report.service.interface';
import type { IStorageService } from '../../domain/interfaces/storage.service.interface';
import { STORAGE_SERVICE_TOKEN } from '../../domain/interfaces/storage.service.interface';
import type { IScanJobRepository } from '../../domain/interfaces/scan-job.repository.interface';
import { SCAN_JOB_REPOSITORY_TOKEN } from '../../domain/interfaces/scan-job.repository.interface';

@Injectable()
export class ProcessScanJobUseCase {
  private readonly logger = new Logger(ProcessScanJobUseCase.name);

  constructor(
    @Inject(AI_SERVICE_TOKEN) private readonly aiService: IAiService,
    @Inject(REPORT_SERVICE_TOKEN) private readonly reportService: IReportService,
    @Inject(STORAGE_SERVICE_TOKEN) private readonly storageService: IStorageService,
    @Inject(SCAN_JOB_REPOSITORY_TOKEN) private readonly scanJobRepository: IScanJobRepository,
  ) {}

  async execute(jobId: string, fileUrl: string): Promise<void> {
    this.logger.log(`[Job: ${jobId}] Mulai memproses scan job...`);
    
    try {
      // 1. Download source code from MinIO
      this.logger.log(`[Job: ${jobId}] Mengunduh kode sumber dari ${fileUrl}...`);
      const codeSnippet = await this.storageService.downloadFile(fileUrl);
      
      // 2. Scan code using AI
      this.logger.log(`[Job: ${jobId}] Menganalisis kode menggunakan AI...`);
      const vulnerabilities = await this.aiService.analyzeCode(codeSnippet);
      
      // 3. Save vulnerabilities to Database
      this.logger.log(`[Job: ${jobId}] Menyimpan ${vulnerabilities.length} temuan kerentanan ke database...`);
      await this.scanJobRepository.saveVulnerabilities(jobId, vulnerabilities);

      let reportUrl: string | null = null;
      if (vulnerabilities.length > 0) {
        // 4. Generate PDF Report
        this.logger.log(`[Job: ${jobId}] Membuat laporan PDF...`);
        const pdfBuffer = await this.reportService.generatePdf(vulnerabilities, jobId);
        
        // 5. Upload PDF to MinIO
        const reportFileName = `reports/sast-report-${jobId}.pdf`;
        this.logger.log(`[Job: ${jobId}] Mengunggah PDF ke MinIO (${reportFileName})...`);
        reportUrl = await this.storageService.uploadFile(pdfBuffer, reportFileName);
      } else {
        this.logger.log(`[Job: ${jobId}] Tidak ada kerentanan yang ditemukan. Melewati pembuatan PDF.`);
      }

      // 6. Mark Job as COMPLETED
      this.logger.log(`[Job: ${jobId}] Menyelesaikan job...`);
      await this.scanJobRepository.updateStatus(jobId, 'COMPLETED', reportUrl, null);
      
      this.logger.log(`[Job: ${jobId}] Proses scan selesai dengan sukses.`);
    } catch (error: any) {
      this.logger.error(`[Job: ${jobId}] Terjadi kesalahan: ${error.message}`, error.stack);
      // Mark Job as FAILED
      await this.scanJobRepository.updateStatus(jobId, 'FAILED', null, error.message);
    }
  }
}
