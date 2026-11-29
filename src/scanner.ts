/**
 * TechnicalScanner - Scan BIST stocks by technical indicator conditions.
 */
import {
    getScannerProvider,
    ScannerFilter,
    ScannerRow,
} from './providers/tradingview-scanner.js';

export interface ScanResult {
    symbol: string;
    fullName: string;
    close: number | null;
    change: number | null;
    volume: number | null;
    data: Record<string, number | string | null>;
}

const CONDITION_ALIASES: Record<string, string> = {
    rsi: 'RSI',
    rsi_14: 'RSI',
    macd: 'MACD.macd',
    signal: 'MACD.signal',
    macd_signal: 'MACD.signal',
    sma_20: 'SMA20',
    sma20: 'SMA20',
    sma_50: 'SMA50',
    sma50: 'SMA50',
    sma_200: 'SMA200',
    sma200: 'SMA200',
    ema_20: 'EMA20',
    ema20: 'EMA20',
    ema_50: 'EMA50',
    ema50: 'EMA50',
    ema_200: 'EMA200',
    ema200: 'EMA200',
    adx: 'ADX',
    atr: 'ATR',
    cci: 'CCI20',
    stoch_k: 'Stoch.K',
    stoch_d: 'Stoch.D',
    bb_upper: 'BB.upper',
    bb_lower: 'BB.lower',
    close: 'close',
    price: 'close',
    volume: 'volume',
    change: 'change',
    vwap: 'VWAP',
};

const OP_MAP: Record<string, ScannerFilter['operation']> = {
    '>': 'greater',
    '>=': 'egreater',
    '<': 'less',
    '<=': 'eless',
    '==': 'equal',
    '=': 'equal',
    '!=': 'nequal',
    above: 'greater',
    below: 'less',
    crosses: 'crosses',
    crosses_above: 'crosses_above',
    crosses_below: 'crosses_below',
};

function resolveField(name: string): string {
    const key = name.trim().toLowerCase();
    return CONDITION_ALIASES[key] ?? name.trim();
}

/**
 * Parse a simple condition expression like "rsi < 30", "close > sma_50", "macd > signal".
 */
export function parseCondition(expr: string): { filter: ScannerFilter; columns: string[] } {
    const match = expr
        .trim()
        .match(/^([a-zA-Z0-9_.]+)\s*(>=|<=|==|!=|>|<|=|crosses_above|crosses_below|crosses|above|below)\s*([a-zA-Z0-9_.-]+)$/);

    if (!match) {
        throw new Error(`Invalid scan condition: "${expr}". Example: "rsi < 30" or "close > sma_50"`);
    }

    const [, rawLeft, rawOp, rawRight] = match;
    const left = resolveField(rawLeft);
    const operation = OP_MAP[rawOp.toLowerCase()];
    if (!operation) throw new Error(`Unsupported operator: ${rawOp}`);

    const numVal = Number(rawRight);
    const right: number | string = Number.isNaN(numVal) ? resolveField(rawRight) : numVal;

    const columns = [left];
    if (typeof right === 'string') columns.push(right);

    return { filter: { left, operation, right }, columns };
}

export class TechnicalScanner {
    private _symbols?: string[];
    private _filters: ScannerFilter[] = [];
    private _columns: Set<string> = new Set(['close', 'change', 'volume']);
    private _interval: string = '1d';
    private _screener: string = 'turkey';
    private _limit: number = 100;
    private _sortBy?: string;
    private _sortOrder: 'asc' | 'desc' = 'desc';

    setUniverse(symbols: string[]): this {
        this._symbols = symbols.map((s) => s.toUpperCase());
        return this;
    }

    setInterval(interval: string): this {
        this._interval = interval;
        return this;
    }

    setScreener(screener: string): this {
        this._screener = screener;
        return this;
    }

    setLimit(limit: number): this {
        this._limit = limit;
        return this;
    }

    sortBy(field: string, order: 'asc' | 'desc' = 'desc'): this {
        const resolved = resolveField(field);
        this._sortBy = resolved;
        this._sortOrder = order;
        this._columns.add(resolved);
        return this;
    }

    addCondition(expr: string): this {
        const { filter, columns } = parseCondition(expr);
        this._filters.push(filter);
        for (const col of columns) this._columns.add(col);
        return this;
    }

    addColumn(field: string): this {
        this._columns.add(resolveField(field));
        return this;
    }

    async run(): Promise<ScanResult[]> {
        const rows: ScannerRow[] = await getScannerProvider().scan({
            screener: this._screener,
            symbols: this._symbols,
            columns: Array.from(this._columns),
            filters: this._filters,
            interval: this._interval,
            sortBy: this._sortBy,
            sortOrder: this._sortOrder,
            limit: this._limit,
        });

        return rows.map((row) => ({
            symbol: row.symbol,
            fullName: row.fullName,
            close: typeof row.values.close === 'number' ? row.values.close : null,
            change: typeof row.values.change === 'number' ? row.values.change : null,
            volume: typeof row.values.volume === 'number' ? row.values.volume : null,
            data: row.values,
        }));
    }
}

export interface ScanOptions {
    symbols?: string[];
    interval?: string;
    screener?: string;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

/**
 * Convenience function to scan stocks by one or more technical conditions.
 *
 * Example: `await scan('rsi < 30 and close > sma_50')`
 */
export async function scan(
    condition: string | string[],
    options: ScanOptions = {}
): Promise<ScanResult[]> {
    const scanner = new TechnicalScanner();
    if (options.symbols) scanner.setUniverse(options.symbols);
    if (options.interval) scanner.setInterval(options.interval);
    if (options.screener) scanner.setScreener(options.screener);
    if (options.limit) scanner.setLimit(options.limit);
    if (options.sortBy) scanner.sortBy(options.sortBy, options.sortOrder);

    const conditions = Array.isArray(condition)
        ? condition
        : condition.split(/\s+and\s+/i).map((c) => c.trim()).filter(Boolean);

    for (const c of conditions) {
        scanner.addCondition(c);
    }

    return scanner.run();
}
