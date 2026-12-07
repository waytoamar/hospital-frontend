// Today's collection returned by GET /api/reception/summary.

export interface Money {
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

export interface Summary {
  date: string;
  patients: number;
  notBilled: number;
  notBilledList?: NotBilled[];
  /** Bills paid today for visits of an earlier day. */
  billedEarlier?: number;
  billedEarlierList?: PaidEarlierVisit[];
  split: number;
  cash: Money;
  upi: Money;
  total: Money;
  services: Record<string, Money>;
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
