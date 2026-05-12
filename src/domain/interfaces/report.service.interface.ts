import { Vulnerability } from '../entities/vulnerability.entity';

export const REPORT_SERVICE_TOKEN = Symbol('IReportService');

export interface IReportService {
  generatePdf(vulnerabilities: Vulnerability[], jobId: string): Promise<Buffer>;
}
