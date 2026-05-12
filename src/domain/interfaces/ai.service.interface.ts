import { Vulnerability } from '../entities/vulnerability.entity';

export const AI_SERVICE_TOKEN = Symbol('IAiService');

export interface IAiService {
  analyzeCode(code: string): Promise<Vulnerability[]>;
}
