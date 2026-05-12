import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { ProcessScanJobUseCase } from '../../application/use-cases/process-scan-job.usecase';

@Controller()
export class ScanJobConsumer {
  private readonly logger = new Logger(ScanJobConsumer.name);

  constructor(private readonly processScanJobUseCase: ProcessScanJobUseCase) {}

  @EventPattern('SCAN_JOB')
  async handleScanJob(@Payload() data: any, @Ctx() context: RmqContext) {
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    
    const { jobId, fileUrl } = data;

    if (!jobId || !fileUrl) {
      this.logger.error(`Pesan tidak valid. Kehilangan jobId atau fileUrl. Body: ${JSON.stringify(data)}`);
      channel.nack(originalMsg, false, false);
      return;
    }

    try {
      this.logger.log(`Menerima pesan SCAN_JOB untuk jobId: ${jobId}`);
      await this.processScanJobUseCase.execute(jobId, fileUrl);
      
      channel.ack(originalMsg);
      this.logger.log(`Pesan SCAN_JOB untuk jobId ${jobId} berhasil diproses.`);
    } catch (error) {
      this.logger.error(`Terjadi kesalahan saat memproses SCAN_JOB ${jobId}. Melempar ke DLQ...`, error);
      channel.nack(originalMsg, false, false);
    }
  }
}
