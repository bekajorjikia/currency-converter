/**
 * Internal rate format after processing Monobank API response
 */
export interface Rate {
  ccy1: string; // Currency code 1 (ISO 4217)
  ccy2: string; // Currency code 2 (ISO 4217)
  rateBuy?: number;
  rateSell?: number;
  rateCross?: number;
  midRate: number; // Calculated mid rate
}

