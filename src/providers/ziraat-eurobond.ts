/**
 * Ziraat Bank Eurobond API provider.
 * Fetches Turkish sovereign Eurobond data including historical daily prices.
 */
import * as cheerio from 'cheerio';
import { BaseProvider } from './base.js';
import { TTL } from '../cache.js';

export interface EurobondData {
    isin: string;
    maturity: string | null;
    daysToMaturity: number;
    currency: string;
    bidPrice: number | null;
    bidYield: number | null;
    askPrice: number | null;
    askYield: number | null;
}

export interface EurobondHistoryEntry extends EurobondData {
    date: string;
}

export interface EurobondHistoryOptions {
    period?: string;
    start?: Date | string;
    end?: Date | string;
    skipWeekends?: boolean;
    concurrency?: number;
}

const PERIOD_DAYS: Record<string, number> = {
    '5d': 5,
    '1w': 7,
    '1mo': 30,
    '3mo': 90,
    '6mo': 180,
    '1y': 365,
};

export class ZiraatEurobondProvider extends BaseProvider {
    private static readonly ZIRAAT_URL =
        'https://www.ziraatbank.com.tr/tr/_layouts/15/Ziraat/FaizOranlari/Ajax.aspx/GetZBBonoTahvilOran';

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
            return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
        }
        return null;
    }

    private _formatISODate(d: Date): string {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    private _hasValidYields(bonds: EurobondData[]): boolean {
        return bonds.some(
            (b) => (b.bidYield !== null && b.bidYield > 0) || (b.askYield !== null && b.askYield > 0)
        );
    }

    private async _fetchBondsForDate(dateStr: string): Promise<EurobondData[]> {
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Origin': 'https://www.ziraatbank.com.tr',
            'Referer': 'https://www.ziraatbank.com.tr/tr/bireysel/yatirim/eurobond',
        };

        const payload = {
            kiymetTipi: 'EURO',
            date: dateStr,
            hideIfStartWith: '',
        };

        const response = await this.post<any>(ZiraatEurobondProvider.ZIRAAT_URL, payload, { headers });
        const html = response.data?.d?.Data || '';
        if (!html) return [];

        const $ = cheerio.load(html);
        const table = $('table').first();
        if (!table.length) return [];

        const bonds: EurobondData[] = [];
        table.find('tr').each((i, row) => {
            if (i === 0) return;
            const cols = $(row).find('td');
            if (cols.length < 8) return;

            bonds.push({
                isin: $(cols[0]).text().trim(),
                maturity: this.parseDate($(cols[1]).text()),
                daysToMaturity: parseInt($(cols[2]).text().trim(), 10) || 0,
                currency: $(cols[3]).text().trim(),
                bidPrice: this.parseTurkishNumber($(cols[4]).text()),
                bidYield: this.parseTurkishNumber($(cols[5]).text()),
                askPrice: this.parseTurkishNumber($(cols[6]).text()),
                askYield: this.parseTurkishNumber($(cols[7]).text()),
            });
        });

        return bonds;
    }

    private async _fetchBondsForDateCached(dateStr: string): Promise<EurobondData[]> {
        const cacheKey = `ziraat_eurobonds:${dateStr}`;
        const cached = this.cacheGet<EurobondData[]>(cacheKey);
        if (cached) return cached;

        const bonds = await this._fetchBondsForDate(dateStr);
        this.cacheSet(cacheKey, bonds, TTL.OHLCV_HISTORY);
        return bonds;
    }

    public async getEurobonds(currency?: string): Promise<EurobondData[]> {
        const cacheKey = 'ziraat_eurobonds';
        let bonds = this.cacheGet<EurobondData[]>(cacheKey);

        if (!bonds) {
            bonds = [];
            // Try today first, then look back up to 7 days for non-zero yields (weekends/holidays)
            for (let daysBack = 0; daysBack < 8; daysBack++) {
                const d = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);
                const dateStr = this._formatISODate(d);
                const candidate = await this._fetchBondsForDate(dateStr);
                if (candidate.length > 0 && this._hasValidYields(candidate)) {
                    bonds = candidate;
                    break;
                }
                if (bonds.length === 0 && candidate.length > 0) {
                    bonds = candidate;
                }
            }
            this.cacheSet(cacheKey, bonds, TTL.FX_RATES);
        }

        if (currency) {
            const upCurrency = currency.toUpperCase();
            return bonds.filter((b) => b.currency === upCurrency);
        }
        return bonds;
    }

    public async getEurobond(isin: string): Promise<EurobondData | undefined> {
        const bonds = await this.getEurobonds();
        return bonds.find((b) => b.isin === isin.toUpperCase());
    }

    public async getHistory(
        isin: string,
        options: EurobondHistoryOptions = {}
    ): Promise<EurobondHistoryEntry[]> {
        const upperIsin = isin.toUpperCase();
        const { period = '1mo', skipWeekends = true, concurrency = 5 } = options;

        const endDate = options.end
            ? typeof options.end === 'string'
                ? new Date(options.end)
                : options.end
            : new Date();
        const startDate = options.start
            ? typeof options.start === 'string'
                ? new Date(options.start)
                : options.start
            : new Date(endDate.getTime() - (PERIOD_DAYS[period] ?? 30) * 24 * 60 * 60 * 1000);

        if (endDate < startDate) return [];

        const dates: string[] = [];
        const cursor = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
        const endDay = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
        while (cursor <= endDay) {
            const dow = cursor.getDay();
            if (!skipWeekends || (dow !== 0 && dow !== 6)) {
                dates.push(this._formatISODate(cursor));
            }
            cursor.setDate(cursor.getDate() + 1);
        }

        const results: EurobondHistoryEntry[] = [];
        for (let i = 0; i < dates.length; i += concurrency) {
            const batch = dates.slice(i, i + concurrency);
            const batchResults = await Promise.all(
                batch.map(async (dateStr) => {
                    try {
                        const dayBonds = await this._fetchBondsForDateCached(dateStr);
                        const match = dayBonds.find((b) => b.isin === upperIsin);
                        if (
                            match &&
                            ((match.bidPrice !== null && match.bidPrice > 0) ||
                                (match.askPrice !== null && match.askPrice > 0))
                        ) {
                            return { date: dateStr, ...match };
                        }
                        return null;
                    } catch {
                        return null;
                    }
                })
            );
            for (const entry of batchResults) {
                if (entry) results.push(entry);
            }
        }

        results.sort((a, b) => a.date.localeCompare(b.date));
        return results;
    }
}

let _provider: ZiraatEurobondProvider | null = null;
export function getEurobondProvider(): ZiraatEurobondProvider {
    if (!_provider) {
        _provider = new ZiraatEurobondProvider();
    }
    return _provider;
}
