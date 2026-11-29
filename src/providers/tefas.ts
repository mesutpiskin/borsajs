/**
 * TEFAS v2 provider for mutual & pension fund data.
 * Uses the redesigned TEFAS Next.js JSON API (/api/funds/*), including JSON portfolio allocation.
 */
import axios, { AxiosInstance } from 'axios';
import https from 'https';
import { BaseProvider, ProviderOptions } from './base.js';
import { TTL } from '../cache.js';
import { APIError, DataNotAvailableError } from '../exceptions.js';

export type FundClass = 'YAT' | 'EMK' | 'BYF';

export interface FundInfo {
    fundCode: string;
    name: string;
    date: string;
    price: number;
    fundSize: number;
    investorCount: number;
    founder?: string;
    manager?: string;
    fundType?: string;
    fundClass?: FundClass;
    category?: string;
    riskValue?: number;
    dailyReturn?: number;
    return1m?: number;
    return3m?: number;
    return6m?: number;
    returnYtd?: number;
    return1y?: number;
    return3y?: number;
    return5y?: number;
    categoryRank?: number;
    categoryFundCount?: number;
    marketShare?: number;
    isin?: string;
    buyValor?: number;
    sellValor?: number;
    entryFee?: number;
    exitFee?: number;
    kapLink?: string;
    tefasStatus?: string;
}

export interface FundHistoryData {
    date: Date;
    price: number;
    fundSize: number;
    investors: number;
}

export interface HistoryOptions {
    period?: string;
    start?: Date;
    end?: Date;
    fundType?: FundClass;
}

export interface SearchResult {
    fundCode: string;
    name: string;
    fundType?: string;
    return1y?: number;
}

export interface FundAllocationItem {
    date: string;
    code: string;
    assetType: string | null;
    assetName: string | null;
    weight: number;
}

export interface FundAllocationOptions {
    start?: Date;
    end?: Date;
    fundType?: FundClass;
}

export interface ScreenFundsOptions {
    fundType?: 'YAT' | 'EMK';
    founder?: string;
    minReturn1m?: number;
    minReturn3m?: number;
    minReturn6m?: number;
    minReturnYtd?: number;
    minReturn1y?: number;
    minReturn3y?: number;
    limit?: number;
}

export interface ScreenedFund {
    fundCode: string;
    name: string;
    fundType: string;
    return1m?: number | null;
    return3m?: number | null;
    return6m?: number | null;
    returnYtd?: number | null;
    return1y?: number | null;
    return3y?: number | null;
    return5y?: number | null;
}

export interface FundComparisonResult {
    funds: FundInfo[];
    rankings: {
        byReturn1y?: string[];
        byReturnYtd?: string[];
        bySize?: string[];
        byRiskAsc?: string[];
    };
    summary: {
        fundCount?: number;
        totalSize?: number;
        avgReturn1y?: number | null;
        avgReturnYtd?: number | null;
        bestReturn1y?: number | null;
        worstReturn1y?: number | null;
    };
    errors?: Array<{ fundCode: string; error: string }>;
}

export interface ManagementFeeEntry {
    fundCode: string;
    name: string;
    fundCategory: string;
    founderCode: string;
    appliedFee: number | null;
    prospectusFee: number | null;
    maxExpenseRatio: number | null;
    annualReturn: number | null;
}

export const ASSET_TYPE_LABELS: Record<string, string> = {
    hs: 'Hisse Senedi',
    yhs: 'Yabancı Hisse Senedi',
    dt: 'Devlet Tahvili',
    hb: 'Hazine Bonosu',
    fb: 'Finansman Bonosu',
    ost: 'Özel Sektör Tahvili',
    vdm: 'Varlığa Dayalı Menkul Kıymetler',
    kba: 'Kamu Dış Borçlanma Araçları',
    osdb: 'Özel Sektör Dış Borçlanma Araçları',
    kibd: 'Döviz Cinsi Kamu İç Borçlanma Araçları',
    kkstl: 'Kamu Kira Sertifikaları (TL)',
    osks: 'Özel Sektör Kira Sertifikaları',
    oksyd: 'Özel Sektör Yurt Dışı Kira Sertifikaları',
    tr: 'Ters-Repo',
    r: 'Repo',
    btas: 'BİST Taahhütlü İşlem Pazarı Satım',
    tpp: 'Takasbank Para Piyasası',
    bpp: 'Borsa İstanbul Para Piyasası',
    vmtl: 'Mevduat (TL)',
    vmd: 'Mevduat (Döviz)',
    khtl: 'Katılma Hesabı (TL)',
    khd: 'Katılma Hesabı (Döviz)',
    km: 'Kıymetli Madenler',
    kmkba: 'Kıymetli Madenler Cinsinden İhraç Edilen Kamu Borçlanma Araçları',
    kmkks: 'Kıymetli Madenler Cinsinden İhraç Edilen Kamu Kira Sertifikaları',
    ybyf: 'Yabancı Borsa Yatırım Fonları',
    ybosb: 'Yabancı Özel Sektör Borçlanma Araçları',
    ybkb: 'Yabancı Kamu Borçlanma Araçları',
    byf: 'Borsa Yatırım Fonları Katılma Payları',
    yyf: 'Yatırım Fonları Katılma Payları',
    gykb: 'Gayrimenkul Yatırım Fonları Katılma Payları',
    gsykb: 'Girişim Sermayesi Yatırım Fonları Katılma Payları',
    vint: 'Vadeli İşlemler Nakit Teminatları',
    d: 'Diğer',
};

export const ASSET_NAME_STANDARDIZATION: Record<string, string> = {
    'Hisse Senedi': 'Stocks',
    'Yabancı Hisse Senedi': 'Foreign Stocks',
    'Devlet Tahvili': 'Government Bonds',
    'Hazine Bonosu': 'Treasury Bills',
    'Finansman Bonosu': 'Commercial Paper',
    'Özel Sektör Tahvili': 'Corporate Bonds',
    'Varlığa Dayalı Menkul Kıymetler': 'Asset Backed Securities',
    'Kamu Dış Borçlanma Araçları': 'Government Eurobonds',
    'Özel Sektör Dış Borçlanma Araçları': 'Corporate Eurobonds',
    'Döviz Cinsi Kamu İç Borçlanma Araçları': 'FX-Denominated Domestic Govt Debt',
    'Kamu Kira Sertifikaları (TL)': 'Government Sukuk (TRY)',
    'Özel Sektör Kira Sertifikaları': 'Corporate Sukuk',
    'Özel Sektör Yurt Dışı Kira Sertifikaları': 'Corporate Foreign Sukuk',
    'Ters-Repo': 'Reverse Repo',
    'Repo': 'Repo',
    'BİST Taahhütlü İşlem Pazarı Satım': 'BIST Committed Transactions Market Sale',
    'Takasbank Para Piyasası': 'Takasbank Money Market',
    'Borsa İstanbul Para Piyasası': 'Borsa Istanbul Money Market',
    'Mevduat (TL)': 'TL Deposits',
    'Mevduat (Döviz)': 'FX Deposits',
    'Katılma Hesabı (TL)': 'TL Participation Accounts',
    'Katılma Hesabı (Döviz)': 'FX Participation Accounts',
    'Kıymetli Madenler': 'Precious Metals',
    'Kıymetli Madenler Cinsinden İhraç Edilen Kamu Borçlanma Araçları':
        'Precious-Metal Denominated Government Debt',
    'Kıymetli Madenler Cinsinden İhraç Edilen Kamu Kira Sertifikaları':
        'Precious-Metal Denominated Government Sukuk',
    'Yabancı Borsa Yatırım Fonları': 'Foreign ETFs',
    'Yabancı Özel Sektör Borçlanma Araçları': 'Foreign Corporate Debt',
    'Yabancı Kamu Borçlanma Araçları': 'Foreign Government Debt',
    'Borsa Yatırım Fonları Katılma Payları': 'ETF Shares',
    'Yatırım Fonları Katılma Payları': 'Fund Shares',
    'Gayrimenkul Yatırım Fonları Katılma Payları': 'REIF Shares',
    'Girişim Sermayesi Yatırım Fonları Katılma Payları': 'VC Fund Shares',
    'Vadeli İşlemler Nakit Teminatları': 'Futures Margin',
    'Diğer': 'Other',
};

const ALLOCATION_META = new Set(['fonKodu', 'fonUnvan', 'tarih', 'bilFiyat']);
const ALLOCATION_NO_MATCH = 'Index 0 out of bounds';
const ALLOCATION_MAX_WINDOW_DAYS = 28;
const ALLOCATION_FUND_TYPES: FundClass[] = ['YAT', 'EMK', 'BYF'];

export class TefasProvider extends BaseProvider {
    private static readonly BASE_URL = 'https://www.tefas.gov.tr/api/funds';
    private static readonly PERIOD_TO_PERIYOD: Record<string, number> = {
        '1d': 13,
        '5d': 13,
        '1w': 13,
        '1wk': 13,
        '1mo': 1,
        '3mo': 3,
        '6mo': 6,
        'ytd': 0,
        '1y': 12,
        '2y': 36,
        '3y': 36,
        '5y': 60,
        'max': 60,
    };
    private static readonly PERIYOD_MAX = 60;

    private unsafeClient: AxiosInstance;

    constructor(options?: ProviderOptions) {
        super(options);
        this.unsafeClient = axios.create({
            timeout: 30000,
            httpsAgent: new https.Agent({ rejectUnauthorized: false }),
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            validateStatus: () => true,
        });
    }

    public static parseTurkishDecimal(value: unknown): number | null {
        if (value === null || value === undefined) return null;
        const str = String(value).trim();
        if (!str) return null;
        const num = parseFloat(str.replace(',', '.'));
        return Number.isNaN(num) ? null : num;
    }

    private _formatYYYYMMDD(date: Date): string {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}${m}${d}`;
    }

    private async _sleep(ms: number): Promise<void> {
        await new Promise((r) => setTimeout(r, ms));
    }

    private async _postJsonV2(
        endpointPath: string,
        payload: Record<string, unknown>,
        endpointLabel: string,
        options: { maxRetries?: number; errorsAsEmpty?: string[] } = {}
    ): Promise<any[]> {
        const { maxRetries = 3, errorsAsEmpty = [] } = options;
        const url = `${TefasProvider.BASE_URL}/${endpointPath}`;
        let lastError: APIError | null = null;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            if (attempt > 0) {
                await this._sleep(500 * Math.pow(2, attempt - 1));
            }

            const response = await this.unsafeClient.post(url, payload);

            if (response.status === 429) {
                lastError = new APIError(
                    `TEFAS ${endpointLabel} rate limited (HTTP 429). Retry after cooldown.`
                );
                continue;
            }

            if (response.status < 200 || response.status >= 300) {
                lastError = new APIError(
                    `TEFAS ${endpointLabel} failed with HTTP ${response.status}`
                );
                continue;
            }

            const data = response.data;
            if (data === null || data === undefined || data === '') {
                lastError = new APIError(`TEFAS ${endpointLabel} returned an empty response`);
                continue;
            }

            if (typeof data === 'string') {
                lastError = new APIError(
                    `TEFAS ${endpointLabel} returned non-JSON response: ${data.slice(0, 200)}`
                );
                continue;
            }

            if (typeof data === 'object' && !Array.isArray(data)) {
                const errMsg = data.errorMessage;
                if (errMsg) {
                    if (errorsAsEmpty.some((marker) => String(errMsg).includes(marker))) {
                        return [];
                    }
                    throw new APIError(`TEFAS ${endpointLabel} returned error: ${errMsg}`);
                }
                return Array.isArray(data.resultList) ? data.resultList : [];
            }

            return Array.isArray(data) ? data : [data];
        }

        throw lastError ?? new APIError(`TEFAS ${endpointLabel} request failed`);
    }

    private async _lookupFundReturns(
        fundCode: string,
        fundType: 'YAT' | 'EMK'
    ): Promise<[Record<string, any>, 'YAT' | 'EMK' | null]> {
        const typesToTry: Array<'YAT' | 'EMK'> = [fundType, fundType === 'YAT' ? 'EMK' : 'YAT'];
        for (const ftype of typesToTry) {
            const cacheKey = `tefas:all_returns:${ftype}`;
            let allReturns = this.cacheGet<any[]>(cacheKey);
            if (!allReturns) {
                allReturns = await this._postJsonV2(
                    'fonGetiriBazliBilgiGetir',
                    {
                        fonTipi: ftype,
                        dil: 'TR',
                        calismaTipi: 2,
                        donemGetiri1a: '1',
                        donemGetiri3a: '1',
                        donemGetiri6a: '1',
                        donemGetiriyb: '1',
                        donemGetiri1y: '1',
                        donemGetiri3y: '1',
                        donemGetiri5y: '1',
                    },
                    'fonGetiriBazliBilgiGetir'
                );
                this.cacheSet(cacheKey, allReturns, TTL.FUND_DATA);
            }
            const found = allReturns.find((entry) => entry.fonKodu === fundCode);
            if (found) return [found, ftype];
        }
        return [{}, null];
    }

    async getFundDetail(fundCode: string, fundType: 'YAT' | 'EMK' = 'YAT'): Promise<FundInfo> {
        const code = fundCode.toUpperCase();
        const cacheKey = `tefas:detail:${code}:${fundType}`;
        const cached = this.cacheGet<FundInfo>(cacheKey);
        if (cached) return cached;

        try {
            const infoList = await this._postJsonV2('fonBilgiGetir', { fonKodu: code }, 'fonBilgiGetir');
            if (!infoList.length) {
                throw new DataNotAvailableError(`No data for fund: ${code}`);
            }
            const fi = infoList[0];

            let fr: Record<string, any> = {};
            let detectedClass: 'YAT' | 'EMK' | null = null;
            try {
                [fr, detectedClass] = await this._lookupFundReturns(code, fundType);
            } catch {
                // supplementary
            }

            let fp: Record<string, any> = {};
            try {
                const profileList = await this._postJsonV2(
                    'fonProfilBilgiGetir',
                    { fonKodu: code, dil: 'TR' },
                    'fonProfilBilgiGetir'
                );
                if (profileList.length) fp = profileList[0];
            } catch {
                // supplementary
            }

            const result: FundInfo = {
                fundCode: code,
                name: fi.fonUnvan || fp.fonUnvan || '',
                date: '',
                price: Number(fi.sonFiyat) || 0,
                fundSize: Number(fi.portBuyukluk) || 0,
                investorCount: Number(fi.yatirimciSayi) || 0,
                founder: '',
                manager: '',
                fundType: fr.fonTurAciklama || '',
                fundClass: detectedClass ?? fundType,
                category: fi.fonKategori || '',
                riskValue: Number(fp.riskDegeri || fr.riskDegeri || 0) || undefined,
                dailyReturn: fi.gunlukGetiri,
                return1m: fr.getiri1a,
                return3m: fr.getiri3a,
                return6m: fr.getiri6a,
                returnYtd: fr.getiriyb,
                return1y: fr.getiri1y,
                return3y: fr.getiri3y,
                return5y: fr.getiri5y,
                categoryRank: fi.kategoriDerece,
                categoryFundCount: fi.kategoriFonSay,
                marketShare: fi.pazarPayi,
                isin: fp.isinKodu,
                buyValor: fp.fonGeriAlisValor,
                sellValor: fp.fonSatisValor,
                entryFee: fp.girisKomisyonu,
                exitFee: fp.cikisKomisyonu,
                kapLink: fp.kapLink,
                tefasStatus: fp.tefasDurum,
            };

            this.cacheSet(cacheKey, result, TTL.FUND_DATA);
            return result;
        } catch (error) {
            if (error instanceof DataNotAvailableError || error instanceof APIError) throw error;
            throw new APIError(`Failed to fetch fund detail for ${code}: ${error}`);
        }
    }

    private _resolvePeriyod(period: string, start?: Date, end?: Date): number {
        if (start) {
            const spanDays = Math.ceil((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24));
            const buckets: Array<[number, number]> = [
                [13, 7],
                [1, 31],
                [3, 95],
                [6, 190],
                [12, 380],
                [36, 365 * 3 + 5],
                [60, 365 * 5 + 5],
            ];
            for (const [code, days] of buckets) {
                if (spanDays <= days) return code;
            }
            return TefasProvider.PERIYOD_MAX;
        }
        if (end && !start) return TefasProvider.PERIYOD_MAX;
        return TefasProvider.PERIOD_TO_PERIYOD[period] ?? 1;
    }

    async getHistory(fundCode: string, options: HistoryOptions = {}): Promise<FundHistoryData[]> {
        const code = fundCode.toUpperCase();
        const { period = '1mo', start, end } = options;
        const periyod = this._resolvePeriyod(period, start, end);

        const cacheKey = `tefas:history:${code}:periyod=${periyod}`;
        let records = this.cacheGet<FundHistoryData[]>(cacheKey);

        if (!records) {
            const rows = await this._postJsonV2(
                'fonFiyatBilgiGetir',
                { fonKodu: code, dil: 'TR', periyod },
                'fonFiyatBilgiGetir'
            );

            if (!rows.length) {
                throw new DataNotAvailableError(`No history for fund: ${code}`);
            }

            records = [];
            for (const row of rows) {
                if (!row.tarih || row.fiyat === null || row.fiyat === undefined) continue;
                const dt = new Date(String(row.tarih).slice(0, 10));
                if (Number.isNaN(dt.getTime())) continue;
                records.push({
                    date: dt,
                    price: Number(row.fiyat) || 0,
                    fundSize: NaN,
                    investors: 0,
                });
            }
            records.sort((a, b) => a.date.getTime() - b.date.getTime());
            this.cacheSet(cacheKey, records, TTL.OHLCV_HISTORY);
        }

        let filtered = records;
        if (start) filtered = filtered.filter((r) => r.date >= start);
        if (end) filtered = filtered.filter((r) => r.date <= end);

        if (!filtered.length) {
            throw new DataNotAvailableError(`No history for fund ${code} in requested range`);
        }

        return filtered;
    }

    public static parseAllocationRow(row: Record<string, any>): FundAllocationItem[] {
        const dateStr = String(row.tarih ?? '').slice(0, 10);
        const items: FundAllocationItem[] = [];
        for (const [code, value] of Object.entries(row)) {
            if (ALLOCATION_META.has(code) || !value) continue;
            const weight = Number(value);
            if (Number.isNaN(weight) || weight === 0) continue;
            const label = ASSET_TYPE_LABELS[code] ?? null;
            items.push({
                date: dateStr,
                code,
                assetType: label,
                assetName: label ? (ASSET_NAME_STANDARDIZATION[label] ?? null) : null,
                weight,
            });
        }
        items.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight));
        return items;
    }

    async getAllocation(
        fundCode: string,
        options: FundAllocationOptions = {}
    ): Promise<FundAllocationItem[]> {
        const code = fundCode.toUpperCase().trim();
        const { start, end, fundType } = options;

        const windows: Array<[Date, Date]> = [];
        if (start) {
            const last = end ?? new Date();
            if (last < start) throw new Error('end date must be >= start date');
            let cursor = new Date(start.getTime());
            const spanMs = (ALLOCATION_MAX_WINDOW_DAYS - 1) * 24 * 60 * 60 * 1000;
            while (cursor <= last) {
                const stop = new Date(Math.min(cursor.getTime() + spanMs, last.getTime()));
                windows.push([new Date(cursor.getTime()), stop]);
                cursor = new Date(stop.getTime() + 24 * 60 * 60 * 1000);
            }
        } else {
            const today = new Date();
            windows.push([new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), today]);
        }

        const cacheKey = `tefas:allocation:${code}:${fundType ?? 'auto'}:${this._formatYYYYMMDD(windows[0][0])}:${this._formatYYYYMMDD(windows[windows.length - 1][1])}:${Boolean(start)}`;
        const cached = this.cacheGet<FundAllocationItem[]>(cacheKey);
        if (cached) return cached;

        const candidates: FundClass[] = fundType ? [fundType] : ALLOCATION_FUND_TYPES;
        const buildPayload = (ft: FundClass, s: Date, e: Date) => ({
            fonTipi: ft,
            fonKodu: code,
            aramaMetni: null,
            fonTurKod: null,
            fonGrubu: null,
            sfonTurKod: null,
            basTarih: this._formatYYYYMMDD(s),
            bitTarih: this._formatYYYYMMDD(e),
            basSira: 1,
            bitSira: 500,
            fonTurAciklama: null,
            dil: 'TR',
            kurucuKod: null,
            sFonTurKod: '',
            fonKod: code,
            fonGrup: '',
            fonUnvanTip: '',
        });

        let resolvedType: FundClass | null = null;
        let raw: any[] = [];

        for (const candidate of candidates) {
            const found = await this._postJsonV2(
                'dagilimSiraliGetirT',
                buildPayload(candidate, windows[0][0], windows[0][1]),
                'dagilimSiraliGetirT',
                { errorsAsEmpty: [ALLOCATION_NO_MATCH] }
            );
            if (found.length) {
                resolvedType = candidate;
                raw = found;
                break;
            }
        }

        if (!resolvedType) {
            throw new DataNotAvailableError(
                `TEFAS published no portfolio allocation for '${code}' (tried: ${candidates.join(', ')})`
            );
        }

        for (let i = 1; i < windows.length; i++) {
            const chunk = await this._postJsonV2(
                'dagilimSiraliGetirT',
                buildPayload(resolvedType, windows[i][0], windows[i][1]),
                'dagilimSiraliGetirT',
                { errorsAsEmpty: [ALLOCATION_NO_MATCH] }
            );
            raw.push(...chunk);
        }

        if (!start && raw.length > 1) {
            raw.sort((a, b) => String(b.tarih ?? '').localeCompare(String(a.tarih ?? '')));
            raw = [raw[0]];
        }

        const records: FundAllocationItem[] = [];
        for (const row of raw) {
            records.push(...TefasProvider.parseAllocationRow(row));
        }

        if (!records.length) {
            throw new DataNotAvailableError(`No allocation rows for fund ${code}`);
        }

        records.sort((a, b) => {
            const cmp = a.date.localeCompare(b.date);
            if (cmp !== 0) return cmp;
            return Math.abs(b.weight) - Math.abs(a.weight);
        });

        this.cacheSet(cacheKey, records, TTL.FUND_DATA);
        return records;
    }

    async search(query: string, limit: number = 20): Promise<SearchResult[]> {
        const cacheKey = `tefas:search:${query}:${limit}`;
        const cached = this.cacheGet<SearchResult[]>(cacheKey);
        if (cached) return cached;

        try {
            const results = await this._postJsonV2('fonUnvanAra', { aranan: query }, 'fonUnvanAra');
            const matching: SearchResult[] = results.slice(0, limit).map((f) => ({
                fundCode: f.fonKodu ?? '',
                name: f.fonUnvan ?? '',
                fundType: '',
                return1y: undefined,
            }));
            this.cacheSet(cacheKey, matching, TTL.FUND_DATA);
            return matching;
        } catch (error) {
            throw new APIError(`Failed to search funds: ${error}`);
        }
    }

    async screenFunds(options: ScreenFundsOptions = {}): Promise<ScreenedFund[]> {
        const {
            fundType = 'YAT',
            founder,
            minReturn1m,
            minReturn3m,
            minReturn6m,
            minReturnYtd,
            minReturn1y,
            minReturn3y,
            limit = 50,
        } = options;

        const allFunds = await this._postJsonV2(
            'fonGetiriBazliBilgiGetir',
            {
                fonTipi: fundType,
                dil: 'TR',
                calismaTipi: 2,
                donemGetiri1a: '1',
                donemGetiri3a: '1',
                donemGetiri6a: '1',
                donemGetiriyb: '1',
                donemGetiri1y: '1',
                donemGetiri3y: '1',
                donemGetiri5y: '1',
            },
            'fonGetiriBazliBilgiGetir'
        );

        const filtered: ScreenedFund[] = [];
        for (const f of allFunds) {
            if (founder && f.kurucuKod !== founder) continue;
            const r1m = f.getiri1a ?? null;
            const r3m = f.getiri3a ?? null;
            const r6m = f.getiri6a ?? null;
            const rytd = f.getiriyb ?? null;
            const r1y = f.getiri1y ?? null;
            const r3y = f.getiri3y ?? null;
            const r5y = f.getiri5y ?? null;

            if (minReturn1m !== undefined && (r1m === null || r1m < minReturn1m)) continue;
            if (minReturn3m !== undefined && (r3m === null || r3m < minReturn3m)) continue;
            if (minReturn6m !== undefined && (r6m === null || r6m < minReturn6m)) continue;
            if (minReturnYtd !== undefined && (rytd === null || rytd < minReturnYtd)) continue;
            if (minReturn1y !== undefined && (r1y === null || r1y < minReturn1y)) continue;
            if (minReturn3y !== undefined && (r3y === null || r3y < minReturn3y)) continue;

            filtered.push({
                fundCode: f.fonKodu ?? '',
                name: f.fonUnvan ?? '',
                fundType: f.fonTurAciklama ?? '',
                return1m: r1m,
                return3m: r3m,
                return6m: r6m,
                returnYtd: rytd,
                return1y: r1y,
                return3y: r3y,
                return5y: r5y,
            });
        }

        filtered.sort((a, b) => {
            const aVal = a.return1y ?? a.returnYtd ?? -Infinity;
            const bVal = b.return1y ?? b.returnYtd ?? -Infinity;
            return bVal - aVal;
        });

        return filtered.slice(0, limit);
    }

    async compareFunds(fundCodes: string[]): Promise<FundComparisonResult> {
        if (!fundCodes.length) return { funds: [], rankings: {}, summary: {} };
        const codes = fundCodes.slice(0, 10).map((c) => c.toUpperCase());
        const funds: FundInfo[] = [];
        const errors: Array<{ fundCode: string; error: string }> = [];

        for (const code of codes) {
            try {
                funds.push(await this.getFundDetail(code));
            } catch (e) {
                errors.push({ fundCode: code, error: String(e) });
            }
        }

        if (!funds.length) {
            return { funds: [], rankings: {}, summary: {}, errors };
        }

        const rankings = {
            byReturn1y: [...funds]
                .filter((f) => f.return1y !== undefined && f.return1y !== null)
                .sort((a, b) => (b.return1y ?? 0) - (a.return1y ?? 0))
                .map((f) => f.fundCode),
            byReturnYtd: [...funds]
                .filter((f) => f.returnYtd !== undefined && f.returnYtd !== null)
                .sort((a, b) => (b.returnYtd ?? 0) - (a.returnYtd ?? 0))
                .map((f) => f.fundCode),
            bySize: [...funds]
                .sort((a, b) => (b.fundSize ?? 0) - (a.fundSize ?? 0))
                .map((f) => f.fundCode),
            byRiskAsc: [...funds]
                .filter((f) => f.riskValue !== undefined)
                .sort((a, b) => (a.riskValue ?? 0) - (b.riskValue ?? 0))
                .map((f) => f.fundCode),
        };

        const returns1y = funds.map((f) => f.return1y).filter((v): v is number => typeof v === 'number');
        const returnsYtd = funds.map((f) => f.returnYtd).filter((v): v is number => typeof v === 'number');
        const totalSize = funds.reduce((acc, f) => acc + (f.fundSize || 0), 0);

        const result: FundComparisonResult = {
            funds,
            rankings,
            summary: {
                fundCount: funds.length,
                totalSize,
                avgReturn1y: returns1y.length ? returns1y.reduce((a, b) => a + b, 0) / returns1y.length : null,
                avgReturnYtd: returnsYtd.length ? returnsYtd.reduce((a, b) => a + b, 0) / returnsYtd.length : null,
                bestReturn1y: returns1y.length ? Math.max(...returns1y) : null,
                worstReturn1y: returns1y.length ? Math.min(...returns1y) : null,
            },
        };
        if (errors.length) result.errors = errors;
        return result;
    }

    async getManagementFees(
        fundType: 'YAT' | 'EMK' = 'YAT',
        founder?: string
    ): Promise<ManagementFeeEntry[]> {
        const allFunds = await this._postJsonV2(
            'fonYonetimBazliBilgiGetir',
            { fonTipi: fundType, dil: 'TR' },
            'fonYonetimBazliBilgiGetir'
        );

        const fees: ManagementFeeEntry[] = [];
        for (const f of allFunds) {
            if (founder && f.kurucuKod !== founder) continue;
            fees.push({
                fundCode: f.fonKodu ?? '',
                name: f.fonUnvan ?? '',
                fundCategory: f.fonTurAciklama ?? '',
                founderCode: f.kurucuKod ?? '',
                appliedFee: TefasProvider.parseTurkishDecimal(f.uygulananYu1Y),
                prospectusFee: TefasProvider.parseTurkishDecimal(f.fonIcTuzukYu1G),
                maxExpenseRatio: TefasProvider.parseTurkishDecimal(f.fonTopGiderKesoran),
                annualReturn: typeof f.yillikGetiri === 'number' ? f.yillikGetiri : null,
            });
        }
        return fees;
    }
}

let provider: TefasProvider | null = null;
export function getTefasProvider(): TefasProvider {
    if (!provider) provider = new TefasProvider();
    return provider;
}
