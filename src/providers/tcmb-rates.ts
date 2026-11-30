/**
 * TCMB Interest Rates Provider
 * Fetches policy rate, overnight rates, and late liquidity window rates from tcmb.gov.tr
 */
import * as cheerio from 'cheerio';
import { BaseProvider } from './base.js';
import { TTL } from '../cache.js';

export interface TCMBRateEntry {
    date: string;
    borrowing: number | null;
    lending: number | null;
}

export interface TCMBPolicyRate {
    date: string | null;
    lending: number | null;
}

export interface TCMBCorridorRate {
    date: string | null;
    borrowing: number | null;
    lending: number | null;
}

export interface TCMBAllRateEntry {
    rateType: 'policy' | 'overnight' | 'late_liquidity';
    date: string | null;
    borrowing: number | null;
    lending: number | null;
}

export type TCMBRateType = 'policy' | 'overnight' | 'late_liquidity';

export class TCMBRatesProvider extends BaseProvider {
    private static readonly URLS: Record<TCMBRateType, string> = {
        policy: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/Merkez+Bankasi+Faiz+Oranlari/1+Hafta+Repo',
        overnight: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/Merkez+Bankasi+Faiz+Oranlari/faiz-oranlari',
        late_liquidity: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/Merkez+Bankasi+Faiz+Oranlari/Gec+Likidite+Penceresi+%28LON%29',
    };

    constructor() {
        super();
    }

    public parseTurkishNumber(text: string): number | null {
        const cleaned = text.trim();
        if (!cleaned || cleaned === '-') return null;
        const val = parseFloat(cleaned.replace(',', '.'));
        return Number.isNaN(val) ? null : val;
    }

    public parseDate(text: string): string | null {
        const cleaned = text.trim();
        if (!cleaned) return null;
        const parts = cleaned.split('.');
        if (parts.length === 3) {
            let year = parts[2];
            if (year.length === 2) year = '20' + year;
            return `${year}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        return null;
    }

    private async _fetchAndParseTable(url: string): Promise<TCMBRateEntry[]> {
        const cacheKey = `tcmb_rates:${url}`;
        const cached = this.cacheGet<TCMBRateEntry[]>(cacheKey);
        if (cached) return cached;

        const response = await this.get<string>(url);
        const $ = cheerio.load(response.data);

        const table = $('table').first();
        if (!table.length) return [];

        const rows = table.find('tr');
        if (!rows.length) return [];

        const results: TCMBRateEntry[] = [];
        rows.each((i, row) => {
            if (i === 0) return;

            const cols = $(row).find('td');
            if (cols.length < 3) return;

            const date = this.parseDate($(cols[0]).text());
            const borrowing = this.parseTurkishNumber($(cols[1]).text());
            const lending = this.parseTurkishNumber($(cols[2]).text());

            if (date) {
                results.push({ date, borrowing, lending });
            }
        });

        // Sort descending by date so index 0 is always the most recent rate
        results.sort((a, b) => b.date.localeCompare(a.date));

        this.cacheSet(cacheKey, results, TTL.FX_RATES);
        return results;
    }

    public async getPolicyRate(): Promise<TCMBPolicyRate> {
        const data = await this._fetchAndParseTable(TCMBRatesProvider.URLS.policy);
        if (!data.length) return { date: null, lending: null };
        const latest = data[0];
        return { date: latest.date, lending: latest.lending };
    }

    public async getOvernightRates(): Promise<TCMBCorridorRate> {
        const data = await this._fetchAndParseTable(TCMBRatesProvider.URLS.overnight);
        if (!data.length) return { date: null, borrowing: null, lending: null };
        const latest = data[0];
        return { date: latest.date, borrowing: latest.borrowing, lending: latest.lending };
    }

    public async getLateLiquidityRates(): Promise<TCMBCorridorRate> {
        const data = await this._fetchAndParseTable(TCMBRatesProvider.URLS.late_liquidity);
        if (!data.length) return { date: null, borrowing: null, lending: null };
        const latest = data[0];
        return { date: latest.date, borrowing: latest.borrowing, lending: latest.lending };
    }

    public async getAllRates(): Promise<TCMBAllRateEntry[]> {
        const [policy, overnight, lateLiquidity] = await Promise.all([
            this.getPolicyRate(),
            this.getOvernightRates(),
            this.getLateLiquidityRates(),
        ]);

        return [
            { rateType: 'policy', ...policy, borrowing: null },
            { rateType: 'overnight', ...overnight },
            { rateType: 'late_liquidity', ...lateLiquidity },
        ];
    }

    public async getRateHistory(rateType: TCMBRateType = 'policy'): Promise<TCMBRateEntry[]> {
        const url = TCMBRatesProvider.URLS[rateType];
        if (!url) {
            throw new Error(`Invalid rateType: ${rateType}. Must be one of: policy, overnight, late_liquidity`);
        }
        return this._fetchAndParseTable(url);
    }
}

let _provider: TCMBRatesProvider | null = null;
export function getTCMBRatesProvider(): TCMBRatesProvider {
    if (!_provider) {
        _provider = new TCMBRatesProvider();
    }
    return _provider;
}
