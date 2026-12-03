export interface BaseRecord {
  id: number;
  rowversion: number;
  status: string | null;
}
