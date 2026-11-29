/**
 * Eurobond class and helper functions for Turkish sovereign Eurobonds.
 */
import {
    getEurobondProvider,
    ZiraatEurobondProvider,
    EurobondData,
    EurobondHistoryEntry,
    EurobondHistoryOptions,
} from './providers/ziraat-eurobond.js';

export type { EurobondData, EurobondHistoryEntry, EurobondHistoryOptions };

export class Eurobond {
    private provider: ZiraatEurobondProvider;
    private readonly _isin?: string;

    constructor(isin?: string) {
        this.provider = getEurobondProvider();
        this._isin = isin?.toUpperCase();
    }

    get isin(): string | undefined {
        return this._isin;
    }

    /** Get all Turkish Eurobonds, optionally filtered by currency ('USD' or 'EUR'). */
    public async getList(currency?: string): Promise<EurobondData[]> {
        return this.provider.getEurobonds(currency);
    }

    /** Alias for getList() for convenience. */
    public async getBonds(currency?: string): Promise<EurobondData[]> {
        return this.getList(currency);
    }

    /** Get specific Eurobond by ISIN (uses constructor ISIN if omitted). */
    public async getByISIN(isin?: string): Promise<EurobondData | undefined> {
        const target = (isin ?? this._isin)?.toUpperCase();
        if (!target) throw new Error('ISIN is required');
        return this.provider.getEurobond(target);
    }

    /** Alias for getByISIN(). */
    public async getInfo(isin?: string): Promise<EurobondData | undefined> {
        return this.getByISIN(isin);
    }

    /** Get historical daily prices and yields for a Eurobond ISIN. */
    public async getHistory(
        optionsOrIsin?: EurobondHistoryOptions | string,
        options?: EurobondHistoryOptions
    ): Promise<EurobondHistoryEntry[]> {
        let targetIsin = this._isin;
        let opts: EurobondHistoryOptions = {};
        if (typeof optionsOrIsin === 'string') {
            targetIsin = optionsOrIsin.toUpperCase();
            opts = options ?? {};
        } else {
            opts = optionsOrIsin ?? {};
        }
        if (!targetIsin) throw new Error('ISIN is required for Eurobond history');
        return this.provider.getHistory(targetIsin, opts);
    }
}

/** Convenience function to list all Turkish Eurobonds. */
export async function eurobonds(currency?: string): Promise<EurobondData[]> {
    return getEurobondProvider().getEurobonds(currency);
}
