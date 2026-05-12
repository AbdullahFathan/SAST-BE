import { Injectable } from '@nestjs/common';
import { IReportService } from '../../domain/interfaces/report.service.interface';
import { Vulnerability } from '../../domain/entities/vulnerability.entity';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
const pdfmake = require('pdfmake');

@Injectable()
export class PdfMakeAdapter implements IReportService {
  async generatePdf(vulnerabilities: Vulnerability[], jobId: string): Promise<Buffer> {
    try {
      const fonts = {
        Helvetica: {
          normal: 'Helvetica',
          bold: 'Helvetica-Bold',
          italics: 'Helvetica-Oblique',
          bolditalics: 'Helvetica-BoldOblique'
        }
      };

      pdfmake.setFonts(fonts);

      const docDefinition: TDocumentDefinitions = {
        defaultStyle: {
          font: 'Helvetica'
        },
        content: [
          { text: 'Laporan Audit Keamanan Kode (SAST)', style: 'header' },
          { text: `Job ID: ${jobId}`, margin: [0, 0, 0, 5] as any },
          { text: `Tanggal: ${new Date().toISOString()}`, margin: [0, 0, 0, 20] as any },
          { text: 'Daftar Kerentanan yang Ditemukan:', style: 'subheader', margin: [0, 10, 0, 10] as any },
        ],
        styles: {
          header: { fontSize: 18, bold: true, margin: [0, 0, 0, 10] as any },
          subheader: { fontSize: 14, bold: true, margin: [0, 10, 0, 5] as any },
          vulnName: { fontSize: 12, bold: true, color: 'red', margin: [0, 10, 0, 2] as any },
          remediation: { font: 'Helvetica', fontSize: 10, margin: [0, 5, 0, 10] as any, background: '#f5f5f5' }
        }
      };

      vulnerabilities.forEach((vuln) => {
        (docDefinition.content as any[]).push(
          { text: vuln.vulnerabilityName, style: 'vulnName' },
          { text: `Severity: ${vuln.severity}`, bold: true, margin: [0, 0, 0, 2] as any },
          { text: `Deskripsi: ${vuln.description}`, margin: [0, 0, 0, 5] as any },
          { text: 'Saran Perbaikan:', bold: true },
          { text: vuln.remediationCode, style: 'remediation' }
        );
      });

      const pdfDoc = pdfmake.createPdf(docDefinition);
      return await pdfDoc.getBuffer();
    } catch (error) {
      throw error;
    }
  }
}
