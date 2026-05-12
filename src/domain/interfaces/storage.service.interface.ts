export const STORAGE_SERVICE_TOKEN = Symbol('IStorageService');

export interface IStorageService {
  downloadFile(fileUrl: string): Promise<string>;
  uploadFile(buffer: Buffer, fileName: string): Promise<string>;
}
