// Day totals and bill changes returned by /api/summary and /api/fee-changes

export interface MoneyCount {
  count: number;
  amount: number;
}

/** A patient of the day with no bill yet. */
export interface NotBilled {
  visitId: string;
  patientName: string;
  patientId: string;
  token: string;
  status: string;
}

export interface DaySummary {
  date: string;
  patients: number;
  notBilled: number;
  notBilledList?: NotBilled[];
  /** Bills paid on this day for visits of an earlier day. */
  billedEarlier?: number;
  billedEarlierList?: PaidEarlierVisit[];
  split: number;
  feeChanges?: number;
  cash: MoneyCount;
  upi: MoneyCount;
  total: MoneyCount;
  services: Record<string, MoneyCount>;
}

export interface FeeChange {
  visitId: string;
  patientName: string;
  patientId: string;
  token: string;
  at: string;
  by: string;
  kind: string;
  beforeTotal: number;
  afterTotal: number;
  beforeFees: Record<string, number>;
  afterFees: Record<string, number>;
  beforeCash: number;
  beforeUpi: number;
  afterCash: number;
  afterUpi: number;
}

/** A patient of an earlier day who paid on this day. */
export interface PaidEarlierVisit {
  visitId: string;
  patientName: string;
  patientId: string;
  token: string;
  visitDay: string;
  amount: number;
}
