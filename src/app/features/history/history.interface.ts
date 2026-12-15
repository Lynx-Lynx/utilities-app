export interface MeterMetric {
  consumption: number;
  registered: number;
  paid: number;
}

export interface Tariffs {
  water: number;
  electricity: number;
  security: number;
  service: number;
}

export interface HistoryRecord {
  /** Absent from GET /api/utilities/latest, which projects it out. */
  _id?: string;
  billingPeriod: string;
  metrics: {
    water: MeterMetric;
    electricity: MeterMetric;
    heating: { paid: number };
    security: { paid: number };
    service: { paid: number };
  };
  tariffs: Tariffs;
  totalPaid: number;
  status: 'paid' | 'pending';
  metadata: {
    createdAt: string;
    updatedAt: string;
  };
}

export interface TableData {
  electricity: MeterMetric;
  heating: number;
  id: string;
  month: string;
  security: number;
  service: number;
  total: number;
  water: MeterMetric;
  year: string;
}

/** Body of PUT /api/utilities/:id. The server recalculates consumption, payments and totals. */
export interface RecordUpdate {
  water: number;
  electricity: number;
  heating: number;
  tariffs: Tariffs;
}
