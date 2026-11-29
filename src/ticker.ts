/**
 * Ticker class for BIST stock data, technical analysis, Heikin Ashi, TA signals, and KAP disclosures.
 */
import { getTradingViewProvider, TradingViewQuote, TradingViewBar } from './providers/tradingview.js';
import { getScannerProvider, TASignalsResult } from './providers/tradingview-scanner.js';
import { getKapProvider, Disclosure, CalendarEvent, CompanyDetails } from './providers/kap.js';
import { calculateHeikinAshi, HeikinAshiBar } from './charts.js';
import { TechnicalAnalyzer } from './technical.js';

export interface TickerInfo extends TradingViewQuote {
    type: 'stock';
}

export type HistoryOptions = {
    period?: string;
    interval?: string;
    start?: Date;
    end?: Date;
    adjust?: boolean;
};

export class Ticker {
    private readonly _symbol: string;
    private _infoCache: TickerInfo | null = null;

    constructor(symbol: string) {
        this._symbol = symbol.toUpperCase().replace('.IS', '').replace('.E', '');
    }

    get symbol(): string {
        return this._symbol;
    }

    async getInfo(): Promise<TickerInfo> {
        const quote = await getTradingViewProvider().getQuote(this._symbol);
        this._infoCache = { ...quote, type: 'stock' };
        return this._infoCache;
    }

    async getFastInfo(): Promise<TickerInfo> {
        return this.getInfo();
    }

    async getHistory(options: HistoryOptions = {}): Promise<TradingViewBar[]> {
        const { period = '1mo', interval = '1d', start, end, adjust = true } = options;
        return getTradingViewProvider().getHistory(
            this._symbol,
            period,
            interval,
            start,
            end,
            'BIST',
            adjust
        );
    }

    /** Compute Heikin Ashi candlesticks for this ticker. */
    async getHeikinAshi(options: HistoryOptions = {}): Promise<HeikinAshiBar[]> {
        const bars = await this.getHistory(options);
        return calculateHeikinAshi(bars);
    }

    /** Get a TechnicalAnalyzer instance populated with this ticker's historical OHLCV data. */
    async getTechnicals(options: HistoryOptions = {}): Promise<TechnicalAnalyzer> {
        const bars = await this.getHistory({ period: '6mo', interval: '1d', ...options });
        return new TechnicalAnalyzer(bars);
    }

    /** Get TradingView technical analysis summary signals (BUY / SELL / NEUTRAL). */
    async getTASignals(interval: string = '1d'): Promise<TASignalsResult> {
        return getScannerProvider().getTASignals(`BIST:${this._symbol}`, 'turkey', interval);
    }

    /** Get recent KAP public disclosures for this stock. */
    async getDisclosures(limit: number = 20): Promise<Disclosure[]> {
        return getKapProvider().getDisclosures(this._symbol, limit);
    }

    /** Get expected KAP financial report calendar for this stock. */
    async getCalendar(): Promise<CalendarEvent[]> {
        return getKapProvider().getCalendar(this._symbol);
    }

    /** Get KAP company details (sector, market, website). */
    async getCompanyDetails(): Promise<CompanyDetails> {
        return getKapProvider().getCompanyDetails(this._symbol);
    }

    toString(): string {
        return `Ticker('${this._symbol}')`;
    }
}
