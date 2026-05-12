export class ScanJob {
  constructor(
    public id: string,
    public fileUrl: string,
    public status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED',
    public reportUrl?: string | null,
    public errorMessage?: string | null,
    public createdAt?: Date,
    public updatedAt?: Date,
  ) {}
}
