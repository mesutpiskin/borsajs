/**
 * EVDS (TCMB Elektronik Veri Dağıtım Sistemi) v3 backend provider.
 * Wraps https://evds3.tcmb.gov.tr/igmevdsms-dis endpoints:
 * - Anonymous catalogue endpoints (categories, datagroups, series lists, search)
 * - Authenticated REST time-series endpoint (requires free API key via setEvdsKey or EVDS_API_KEY)
 */
import { BaseProvider } from './base.js';
import { APIError } from '../exceptions.js';

let _evdsApiKey: string | null = null;
let _provider: EVDSProvider | null = null;

/** Configure the EVDS API key (from https://evds3.tcmb.gov.tr -> BENİM SAYFAM). */
export function setEvdsKey(key: string): void {
    if (!key || typeof key !== 'string' || !key.trim()) {
        throw new Error('EVDS API key must be a non-empty string');
    }
    _evdsApiKey = key.trim();
    _provider = null;
}

/** Clear the configured EVDS API key. */
export function clearEvdsKey(): void {
    _evdsApiKey = null;
    _provider = null;
}

/** Get the configured EVDS API key (or EVDS_API_KEY env var). */
export function getEvdsKey(): string | null {
    if (_evdsApiKey) return _evdsApiKey;
    const env = process.env.EVDS_API_KEY?.trim();
    return env || null;
}

export const EVDS_BASE_URL = 'https://evds3.tcmb.gov.tr';
export const EVDS_API_PREFIX = '/igmevdsms-dis';

export const EVDS_FREQUENCY: Record<string, number> = {
    daily: 1,
    workday: 2,
    weekly: 3,
    biweekly: 4,
    monthly: 5,
    quarterly: 6,
    semiannual: 7,
    annual: 8,
};

export const EVDS_FORMULA: Record<string, string> = {
    level: '0',
    pct_change: '1',
    diff: '2',
    yoy_pct: '3',
    yoy_diff: '4',
    moving_avg: '5',
    moving_sum: '6',
    yoy_moving_pct: '7',
    yoy_moving_diff: '8',
};

export type EVDSAggregation = 'avg' | 'min' | 'max' | 'first' | 'last' | 'sum';

export interface EVDSCategory {
    categoryId: number;
    topicTitleTr: string;
    topicTitleEn: string;
    datagroups: EVDSDataGroup[];
}

export interface EVDSDataGroup {
    code: string;
    nameTr: string;
    nameEn: string;
    frequency?: string;
    startDate?: string;
    endDate?: string;
}

export interface EVDSSeriesMeta {
    code: string;
    nameTr: string;
    nameEn: string;
    frequency?: string;
    startDate?: string;
    endDate?: string;
    aggregation?: string;
    datagroupCode?: string;
}

export interface EVDSObservation {
    date: string;
    values: Record<string, number | null>;
}

export interface EVDSFetchOptions {
    start: Date | string;
    end?: Date | string;
    frequency?: keyof typeof EVDS_FREQUENCY | number;
    aggregation?: EVDSAggregation | EVDSAggregation[];
    formula?: keyof typeof EVDS_FORMULA | string | Array<keyof typeof EVDS_FORMULA | string>;
}

export function normalizeEvdsCode(code: string): string {
    return code.trim().replace(/\./g, '_');
}

export function denormalizeEvdsCode(code: string): string {
    return code.trim().replace(/_/g, '.');
}

export function formatEvdsDate(value: Date | string): string {
    if (value instanceof Date) {
        const d = String(value.getDate()).padStart(2, '0');
        const m = String(value.getMonth() + 1).padStart(2, '0');
        const y = value.getFullYear();
        return `${d}-${m}-${y}`;
    }
    const trimmed = value.trim();
    // YYYY-MM-DD -> DD-MM-YYYY
    const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
    // DD-MM-YYYY
    if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) return trimmed;
    // DD.MM.YYYY -> DD-MM-YYYY
    const dotMatch = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
    if (dotMatch) return `${dotMatch[1]}-${dotMatch[2]}-${dotMatch[3]}`;
    throw new Error(`Invalid EVDS date format: "${value}". Use YYYY-MM-DD or DD-MM-YYYY.`);
}

export class EVDSProvider extends BaseProvider {
    constructor() {
        super({
            headers: {
                'User-Agent':
                    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36',
                'Accept': 'application/json, text/plain, */*',
                'Origin': EVDS_BASE_URL,
                'Referer': `${EVDS_BASE_URL}/tumSeriler`,
            },
        });
    }

    get hasApiKey(): boolean {
        return getEvdsKey() !== null;
    }

    private _api(path: string): string {
        return `${EVDS_BASE_URL}${EVDS_API_PREFIX}${path}`;
    }

    public async getCategories(): Promise<EVDSCategory[]> {
        const cacheKey = 'evds:categories';
        const cached = this.cacheGet<EVDSCategory[]>(cacheKey);
        if (cached) return cached;

        try {
            const resp = await this.get<any[]>(this._api('/categories/withDatagroups/type=json'));
            const raw = Array.isArray(resp.data) ? resp.data : [];
            const categories: EVDSCategory[] = raw.map((c) => ({
                categoryId: Number(c.CATEGORY_ID ?? 0),
                topicTitleTr: String(c.TOPIC_TITLE_TR ?? ''),
                topicTitleEn: String(c.TOPIC_TITLE_ENG ?? ''),
                datagroups: Array.isArray(c.DATAGROUPS)
                    ? c.DATAGROUPS.map((dg: any) => ({
                          code: String(dg.DATAGROUP_CODE ?? ''),
                          nameTr: String(dg.DATAGROUP_NAME ?? ''),
                          nameEn: String(dg.DATAGROUP_NAME_ENG ?? ''),
                          frequency: dg.FREQUENCY_STR ?? undefined,
                          startDate: dg.START_DATE ?? undefined,
                          endDate: dg.END_DATE ?? undefined,
                      }))
                    : [],
            }));
            this.cacheSet(cacheKey, categories, 3600);
            return categories;
        } catch (error) {
            throw new APIError(`Failed to fetch EVDS categories: ${error}`);
        }
    }

    public async getSeriesList(datagroupCode: string): Promise<EVDSSeriesMeta[]> {
        const cacheKey = `evds:serielist:${datagroupCode}`;
        const cached = this.cacheGet<EVDSSeriesMeta[]>(cacheKey);
        if (cached) return cached;

        try {
            const resp = await this.get<any[]>(
                this._api(`/serieList/fe/type=json&code=${encodeURIComponent(datagroupCode)}`)
            );
            const raw = Array.isArray(resp.data) ? resp.data : [];
            const series: EVDSSeriesMeta[] = raw.map((s) => ({
                code: String(s.SERIE_CODE ?? ''),
                nameTr: String(s.SERIE_NAME ?? ''),
                nameEn: String(s.SERIE_NAME_ENG ?? ''),
                frequency: s.FREQUENCY_STR ?? undefined,
                startDate: s.START_DATE ?? undefined,
                endDate: s.END_DATE ?? undefined,
                aggregation: s.DEFAULT_AGG_METHOD_STR ?? undefined,
                datagroupCode,
            }));
            this.cacheSet(cacheKey, series, 3600);
            return series;
        } catch (error) {
            throw new APIError(`Failed to fetch EVDS series list for ${datagroupCode}: ${error}`);
        }
    }

    public async searchServer(term: string): Promise<{
        datagroups: any[];
        series: any[];
        reports: any[];
    }> {
        const trimmed = term.trim();
        if (!trimmed) return { datagroups: [], series: [], reports: [] };

        const cacheKey = `evds:search:${trimmed.toLowerCase()}`;
        const cached = this.cacheGet<{ datagroups: any[]; series: any[]; reports: any[] }>(cacheKey);
        if (cached) return cached;

        try {
            const resp = await this.get<any>(
                this._api(`/searchResults?searchVal=${encodeURIComponent(trimmed)}`)
            );
            const data = resp.data ?? {};
            const out = {
                datagroups: Array.isArray(data.veriGruplari) ? data.veriGruplari : [],
                series: Array.isArray(data.seriler) ? data.seriler : [],
                reports: Array.isArray(data.raporlar) ? data.raporlar : [],
            };
            this.cacheSet(cacheKey, out, 1800);
            return out;
        } catch (error) {
            throw new APIError(`EVDS search failed: ${error}`);
        }
    }

    public async getSeriesData(
        seriesCodes: string | string[],
        options: EVDSFetchOptions
    ): Promise<EVDSObservation[]> {
        const apiKey = getEvdsKey();
        if (!apiKey) {
            throw new APIError(
                'EVDS time-series fetch requires an API key. Get a free key at https://evds3.tcmb.gov.tr (BENİM SAYFAM) and configure with setEvdsKey(key) or EVDS_API_KEY env var.'
            );
        }

        const codes = (Array.isArray(seriesCodes) ? seriesCodes : [seriesCodes]).map((c) =>
            denormalizeEvdsCode(c)
        );
        if (!codes.length) throw new Error('At least one series code is required');

        const startDate = formatEvdsDate(options.start);
        const endDate = formatEvdsDate(options.end ?? new Date());

        const params: string[] = [
            `series=${codes.join('-')}`,
            `startDate=${startDate}`,
            `endDate=${endDate}`,
            `type=json`,
        ];

        if (options.frequency !== undefined) {
            const freqInt =
                typeof options.frequency === 'number'
                    ? options.frequency
                    : EVDS_FREQUENCY[options.frequency];
            if (!freqInt) throw new Error(`Invalid EVDS frequency: ${options.frequency}`);
            params.push(`frequency=${freqInt}`);
        }

        if (options.aggregation !== undefined) {
            const aggs = Array.isArray(options.aggregation)
                ? options.aggregation
                : codes.map(() => options.aggregation as EVDSAggregation);
            params.push(`aggregationTypes=${aggs.join('-')}`);
        }

        if (options.formula !== undefined) {
            const rawFormulas = Array.isArray(options.formula)
                ? options.formula
                : codes.map(() => options.formula as string);
            const fIds = rawFormulas.map((f) => EVDS_FORMULA[f] ?? String(f));
            params.push(`formulas=${fIds.join('-')}`);
        }

        const url = `${this._api('/')}?${params.join('&')}`;
        try {
            const resp = await this.get<any>(url, { headers: { key: apiKey } });
            const items: any[] = resp.data?.items ?? [];

            return items.map((item) => {
                const dateStr = String(item.Tarih ?? '');
                const values: Record<string, number | null> = {};
                for (const code of codes) {
                    const key = normalizeEvdsCode(code);
                    const rawVal = item[key];
                    if (rawVal === null || rawVal === undefined || rawVal === '') {
                        values[code] = null;
                    } else {
                        const parsed = Number(String(rawVal).replace(',', '.'));
                        values[code] = Number.isNaN(parsed) ? null : parsed;
                    }
                }
                return { date: dateStr, values };
            });
        } catch (error) {
            throw new APIError(`EVDS series data fetch failed: ${error}`);
        }
    }
}

export function getEvdsProvider(): EVDSProvider {
    if (!_provider) _provider = new EVDSProvider();
    return _provider;
}
