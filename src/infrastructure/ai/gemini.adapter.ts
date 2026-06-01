import { Injectable, Logger } from '@nestjs/common';
import { IAiService } from '../../domain/interfaces/ai.service.interface';
import { Vulnerability } from '../../domain/entities/vulnerability.entity';
import { GoogleGenerativeAI } from '@google/generative-ai';

import { ENV } from '../../config/env.config';

@Injectable()
export class GeminiAdapter implements IAiService {
  private readonly logger = new Logger(GeminiAdapter.name);
  private genAI: GoogleGenerativeAI;

  constructor() {
    this.genAI = new GoogleGenerativeAI(ENV.GEMINI_API_KEY);
  }

  async analyzeCode(code: string): Promise<Vulnerability[]> {
    const model = this.genAI.getGenerativeModel({
      model: 'gemini-3-flash-preview',
    });

    const prompt = `
You are an expert Application Security Auditor. Analyze the following source code for vulnerabilities (OWASP Top 10 like SQL Injection, XSS, Hardcoded Secrets, etc).
Respond ONLY with a valid JSON array. Do not include markdown formatting like \`\`\`json.
Format requirements:
[
  {
    "vulnerabilityName": "string",
    "severity": "Critical" | "High" | "Medium" | "Low",
    "description": "string",
    "remediationCode": "string"
  }
]

Source code to analyze:
${code}
`;

    try {
      this.logger.log('Mengirim prompt ke Gemini API...');
      const result = await model.generateContent(prompt);
      const response = await result.response;
      let text = response.text();

      // Clean up markdown block if Gemini still returns it
      text = text
        .replace(/```json\n?/gi, '')
        .replace(/```\n?/g, '')
        .trim();

      const vulnerabilities: Vulnerability[] = JSON.parse(text);
      return vulnerabilities;
    } catch (error) {
      this.logger.error('Gagal menganalisis kode dengan Gemini API', error);
      throw error;
    }
  }
}
