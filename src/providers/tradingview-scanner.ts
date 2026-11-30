/**
 * TradingView Scanner API provider for technical analysis signals and market scanning.
 */
import { BaseProvider } from './base.js';
import { APIError } from '../exceptions.js';
import { getTradingViewAuth } from './tradingview.js';

export type SignalRecommendation = 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL';

export interface TASignalGroup {
    recommendation: SignalRecommendation;
    buy: number;
    sell: number;
    neutral: number;
    values: Record<string, number | null>;
}

export interface TASignalsResult {
    symbol: string;
    exchange: string;
    interval: string;
    summary: {
        recommendation: SignalRecommendation;
        buy: number;
        sell: number;
        neutral: number;
    };
    oscillators: TASignalGroup;
    movingAverages: TASignalGroup;
}

export interface ScannerFilter {
    left: string;
    operation: 'greater' | 'less' | 'egreater' | 'eless' | 'equal' | 'nequal' | 'in_range' | 'crosses' | 'crosses_above' | 'crosses_below';
    right: number | string | [number, number];
}

export interface ScannerQueryOptions {
    screener?: string;
    columns?: string[];
    filters?: ScannerFilter[];
    symbols?: string[];
    interval?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    limit?: number;
}

export interface ScannerRow {
    symbol: string;
    fullName: string;
    values: Record<string, number | string | null>;
}

export const INTERVAL_MAP: Record<string, string> = {
    '1m': '|1',
    '5m': '|5',
    '15m': '|15',
    '30m': '|30',
    '1h': '|60',
    '2h': '|120',
    '4h': '|240',
    '1d': '',
    '1W': '|1W',
    '1w': '|1W',
    '1M': '|1M',
};

const SUMMARY_COLUMNS = [
    'Recommend.All',
    'Recommend.Other',
    'Recommend.MA',
    'RSI',
    'Stoch.K',
    'Stoch.D',
    'CCI20',
    'ADX',
    'AO',
    'Mom',
    'MACD.macd',
    'MACD.signal',
    'EMA20',
    'SMA20',
    'EMA50',
    'SMA50',
    'EMA200',
    'SMA200',
    'close',
    'BB.upper',
    'BB.lower',
    'ATR',
    'volume',
];

function scoreToRecommendation(score: number | null): SignalRecommendation {
    if (score === null || Number.isNaN(score)) return 'NEUTRAL';
    if (score >= 0.5) return 'STRONG_BUY';
    if (score >= 0.1) return 'BUY';
    if (score <= -0.5) return 'STRONG_SELL';
    if (score <= -0.1) return 'SELL';
    return 'NEUTRAL';
}

export class TradingViewScannerProvider extends BaseProvider {
    private static readonly SCANNER_BASE = 'https://scanner.tradingview.com';
    private static readonly VALID_SCREENERS = new Set([
        'turkey',
        'forex',
        'crypto',
        'america',
        'europe',
        'global',
    ]);

    constructor() {
        super({
            headers: {
                'Content-Type': 'application/json',
                'Origin': 'https://www.tradingview.com',
                'Referer': 'https://www.tradingview.com/',
            },
        });
    }

    private _authHeaders(): Record<string, string> {
        const creds = getTradingViewAuth();
        if (creds?.session) {
            const cookie = creds.sessionSign
                ? `sessionid=${creds.session}; sessionid_sign=${creds.sessionSign}`
                : `sessionid=${creds.session}`;
            return { Cookie: cookie };
        }
        return {};
    }

    private _suffix(interval: string): string {
        if (!(interval in INTERVAL_MAP)) {
            throw new Error(`Invalid interval: ${interval}. Valid: ${Object.keys(INTERVAL_MAP).join(', ')}`);
        }
        return INTERVAL_MAP[interval];
    }

    public async scan(options: ScannerQueryOptions = {}): Promise<ScannerRow[]> {
        const {
            screener = 'turkey',
            columns = ['close', 'change', 'volume', 'RSI', 'MACD.macd', 'MACD.signal', 'EMA20', 'SMA50'],
            filters = [],
            symbols,
            interval = '1d',
            sortBy,
            sortOrder = 'desc',
            limit = 100,
        } = options;

        if (!TradingViewScannerProvider.VALID_SCREENERS.has(screener)) {
            throw new Error(`Invalid screener: ${screener}`);
        }

        const suffix = this._suffix(interval);
        const suffixedCols = columns.map((c) => (c.includes('|') ? c : `${c}${suffix}`));
        const suffixedFilters = filters.map((f) => ({
            left: f.left.includes('|') ? f.left : `${f.left}${suffix}`,
            operation: f.operation,
            right: f.right,
        }));

        const payload: Record<string, unknown> = {
            columns: suffixedCols,
            range: [0, limit],
        };

        if (symbols && symbols.length) {
            payload.symbols = {
                tickers: symbols.map((s) => (s.includes(':') ? s : `BIST:${s.toUpperCase()}`)),
                query: { types: [] },
            };
        } else {
            payload.markets = [screener];
        }

        if (suffixedFilters.length) {
            payload.filter = suffixedFilters;
        }

        if (sortBy) {
            payload.sort = {
                sortBy: sortBy.includes('|') ? sortBy : `${sortBy}${suffix}`,
                sortOrder,
            };
        }

        try {
            const url = `${TradingViewScannerProvider.SCANNER_BASE}/${screener}/scan`;
            const response = await this.post<any>(url, payload, { headers: this._authHeaders() });
            const rows: any[] = response.data?.data ?? [];

            return rows.map((row) => {
                const fullName = String(row.s ?? '');
                const symbol = fullName.includes(':') ? fullName.split(':')[1] : fullName;
                const d: any[] = Array.isArray(row.d) ? row.d : [];
                const values: Record<string, number | string | null> = {};
                columns.forEach((col, idx) => {
                    values[col] = d[idx] ?? null;
                });
                return { symbol, fullName, values };
            });
        } catch (error) {
            throw new APIError(`TradingView Scanner request failed: ${error}`);
        }
    }

    public async getTASignals(
        symbol: string,
        screener: string = 'turkey',
        interval: string = '1d'
    ): Promise<TASignalsResult> {
        const fullSymbol = symbol.includes(':') ? symbol.toUpperCase() : `BIST:${symbol.toUpperCase()}`;
        const cacheKey = `ta_signals:${fullSymbol}:${screener}:${interval}`;
        const cached = this.cacheGet<TASignalsResult>(cacheKey);
        if (cached) return cached;

        const rows = await this.scan({
            screener,
            symbols: [fullSymbol],
            columns: SUMMARY_COLUMNS,
            interval,
            limit: 1,
        });

        if (!rows.length) {
            throw new APIError(`No TradingView TA signals found for ${fullSymbol}`);
        }

        const v = rows[0].values;
        const num = (k: string): number | null => (typeof v[k] === 'number' ? (v[k] as number) : null);

        const recAll = num('Recommend.All');
        const recOsc = num('Recommend.Other');
        const recMA = num('Recommend.MA');

        const oscValues: Record<string, number | null> = {
            RSI: num('RSI'),
            'Stoch.K': num('Stoch.K'),
            'Stoch.D': num('Stoch.D'),
            CCI20: num('CCI20'),
            ADX: num('ADX'),
            AO: num('AO'),
            Mom: num('Mom'),
            'MACD.macd': num('MACD.macd'),
            'MACD.signal': num('MACD.signal'),
        };

        const maValues: Record<string, number | null> = {
            EMA20: num('EMA20'),
            SMA20: num('SMA20'),
            EMA50: num('EMA50'),
            SMA50: num('SMA50'),
            EMA200: num('EMA200'),
            SMA200: num('SMA200'),
            close: num('close'),
            'BB.upper': num('BB.upper'),
            'BB.lower': num('BB.lower'),
            ATR: num('ATR'),
            volume: num('volume'),
        };

        const close = maValues.close ?? 0;
        let maBuy = 0;
        let maSell = 0;
        let maNeutral = 0;
        for (const key of ['EMA20', 'SMA20', 'EMA50', 'SMA50', 'EMA200', 'SMA200']) {
            const val = maValues[key];
            if (val === null || close === 0) maNeutral++;
            else if (close > val) maBuy++;
            else if (close < val) maSell++;
            else maNeutral++;
        }

        const rsi = oscValues.RSI;
        let oscBuy = 0;
        let oscSell = 0;
        let oscNeutral = 0;
        if (rsi !== null) {
            if (rsi < 30) oscBuy++;
            else if (rsi > 70) oscSell++;
            else oscNeutral++;
        }
        const macd = oscValues['MACD.macd'];
        const sig = oscValues['MACD.signal'];
        if (macd !== null && sig !== null) {
            if (macd > sig) oscBuy++;
            else if (macd < sig) oscSell++;
            else oscNeutral++;
        }

        const [exchange, shortSym] = fullSymbol.split(':');
        const result: TASignalsResult = {
            symbol: shortSym,
            exchange,
            interval,
            summary: {
                recommendation: scoreToRecommendation(recAll),
                buy: oscBuy + maBuy,
                sell: oscSell + maSell,
                neutral: oscNeutral + maNeutral,
            },
            oscillators: {
                recommendation: scoreToRecommendation(recOsc),
                buy: oscBuy,
                sell: oscSell,
                neutral: oscNeutral,
                values: oscValues,
            },
            movingAverages: {
                recommendation: scoreToRecommendation(recMA),
                buy: maBuy,
                sell: maSell,
                neutral: maNeutral,
                values: maValues,
            },
        };

        this.cacheSet(cacheKey, result, 60);
        return result;
    }
}

let _provider: TradingViewScannerProvider | null = null;
export function getScannerProvider(): TradingViewScannerProvider {
    if (!_provider) _provider = new TradingViewScannerProvider();
    return _provider;
}
