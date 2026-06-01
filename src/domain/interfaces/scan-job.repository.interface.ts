import { ScanJob } from '../entities/scan-job.entity';
import { Vulnerability } from '../entities/vulnerability.entity';

export const SCAN_JOB_REPOSITORY_TOKEN = Symbol('IScanJobRepository');

export interface IScanJobRepository {
  createJob(sourceType: 'DIRECT_SNIPPET' | 'CI_CD_WEBHOOK', sourceReference: string): Promise<ScanJob>;
  findById(id: string): Promise<ScanJob | null>;
  updateStatus(id: string, status: string, reportUrl?: string | null, errorMessage?: string | null): Promise<void>;
  saveVulnerabilities(jobId: string, vulnerabilities: Vulnerability[]): Promise<void>;
}
