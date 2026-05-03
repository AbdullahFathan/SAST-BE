import { Controller, Get, Inject } from '@nestjs/common';
import { AppService } from './app.service';
import { ClientProxy, EventPattern, Payload } from '@nestjs/microservices';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject('RABBITMQ_SERVICE') private readonly rabbitClient: ClientProxy,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('test-queue')
  async testQueue() {
    const dummyPayload = {
      scanId: 'scan-123',
      repoUrl: 'https://github.com/dummy/repo',
      timestamp: new Date().toISOString(),
    };
    
    // Publish message to 'scan_job' pattern
    this.rabbitClient.emit('scan_job', dummyPayload);
    
    return {
      message: 'Dummy message published to RabbitMQ!',
      payload: dummyPayload,
    };
  }

  @EventPattern('scan_job')
  async handleScanJob(@Payload() data: any) {
    console.log('====================================');
    console.log('👷‍♂️ WORKER MENERIMA PESAN DARI RABBITMQ');
    console.log('Payload:', data);
    console.log('Memproses pemindaian... (Dummy)');
    // Di sini nantinya logika AI dan MinIO berjalan
    console.log('====================================');
  }
}
