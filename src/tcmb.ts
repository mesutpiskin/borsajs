/**
 * TCMB (Central Bank of the Republic of Turkey) interest rates interface.
 */
import {
    getTCMBRatesProvider,
    TCMBRatesProvider,
    TCMBPolicyRate,
    TCMBCorridorRate,
    TCMBAllRateEntry,
    TCMBRateEntry,
    TCMBRateType,
} from './providers/tcmb-rates.js';

export type { TCMBPolicyRate, TCMBCorridorRate, TCMBAllRateEntry, TCMBRateEntry, TCMBRateType };

export class TCMB {
    private ratesProvider: TCMBRatesProvider;

    constructor() {
        this.ratesProvider = getTCMBRatesProvider();
    }

    /** Get current 1-week repo rate (policy rate). */
    public async getPolicyRate(): Promise<TCMBPolicyRate> {
        return this.ratesProvider.getPolicyRate();
    }

    /** Get overnight (O/N) corridor rates. */
    public async getOvernightRates(): Promise<TCMBCorridorRate> {
        return this.ratesProvider.getOvernightRates();
    }

    /** Get late liquidity window (LON) rates. */
    public async getLateLiquidityRates(): Promise<TCMBCorridorRate> {
        return this.ratesProvider.getLateLiquidityRates();
    }

    /** Get all current TCMB interest rates. */
    public async getAllRates(): Promise<TCMBAllRateEntry[]> {
        return this.ratesProvider.getAllRates();
    }

    /** Get historical interest rates for a given rate type (descending by date). */
    public async getRateHistory(rateType: TCMBRateType = 'policy'): Promise<TCMBRateEntry[]> {
        return this.ratesProvider.getRateHistory(rateType);
    }
}

/** Convenience function to get the current TCMB 1-week repo policy rate (%). */
export async function policyRate(): Promise<number | null> {
    const res = await getTCMBRatesProvider().getPolicyRate();
    return res.lending;
}
