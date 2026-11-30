/**
 * Backtest Engine for trading strategy evaluation.
 */
import { Ticker } from './ticker.js';
import { OHLCBar } from './charts.js';
import { addIndicators, EnrichedBar } from './technical.js';

export type Signal = 'BUY' | 'SELL' | 'HOLD' | null | undefined;
export type Position = 'long' | 'short' | null;

export type StrategyFunc = (
    candle: OHLCBar,
    position: Position,
    indicators: Record<string, number>
) => Signal;

export interface TradeData {
    entryTime: number | Date | string;
    entryPrice: number;
    exitTime?: number | Date | string;
    exitPrice?: number;
    side: 'long' | 'short';
    shares: number;
    commission: number;
}

export class Trade {
    public entryTime: number | Date | string;
    public entryPrice: number;
    public exitTime?: number | Date | string;
    public exitPrice?: number;
    public side: 'long' | 'short';
    public shares: number;
    public commission: number;

    constructor(data: TradeData) {
        this.entryTime = data.entryTime;
        this.entryPrice = data.entryPrice;
        this.exitTime = data.exitTime;
        this.exitPrice = data.exitPrice;
        this.side = data.side;
        this.shares = data.shares;
        this.commission = data.commission;
    }

    get isClosed(): boolean {
        return this.exitTime !== undefined && this.exitPrice !== undefined;
    }

    get profit(): number | null {
        if (!this.isClosed || this.exitPrice === undefined) return null;
        const gross =
            this.side === 'long'
                ? (this.exitPrice - this.entryPrice) * this.shares
                : (this.entryPrice - this.exitPrice) * this.shares;
        return gross - this.commission;
    }

    get profitPct(): number | null {
        const p = this.profit;
        if (p === null || this.entryPrice === 0 || this.shares === 0) return null;
        return (p / (this.entryPrice * this.shares)) * 100;
    }

    toJSON(): Record<string, unknown> {
        return {
            entryTime: this.entryTime,
            entryPrice: this.entryPrice,
            exitTime: this.exitTime ?? null,
            exitPrice: this.exitPrice ?? null,
            side: this.side,
            shares: this.shares,
            commission: this.commission,
            profit: this.profit,
            profitPct: this.profitPct,
        };
    }
}

export class BacktestResult {
    public readonly symbol: string;
    public readonly period: string;
    public readonly interval: string;
    public readonly strategyName: string;
    public readonly initialCapital: number;
    public readonly commission: number;
    public readonly trades: Trade[];
    public readonly equityCurve: number[];
    public readonly drawdownCurve: number[];
    public readonly buyHoldCurve: number[];

    constructor(params: {
        symbol: string;
        period: string;
        interval: string;
        strategyName: string;
        initialCapital: number;
        commission: number;
        trades: Trade[];
        equityCurve: number[];
        drawdownCurve: number[];
        buyHoldCurve: number[];
    }) {
        this.symbol = params.symbol;
        this.period = params.period;
        this.interval = params.interval;
        this.strategyName = params.strategyName;
        this.initialCapital = params.initialCapital;
        this.commission = params.commission;
        this.trades = params.trades;
        this.equityCurve = params.equityCurve;
        this.drawdownCurve = params.drawdownCurve;
        this.buyHoldCurve = params.buyHoldCurve;
    }

    get finalEquity(): number {
        return this.equityCurve.length ? this.equityCurve[this.equityCurve.length - 1] : this.initialCapital;
    }

    get netProfit(): number {
        return this.finalEquity - this.initialCapital;
    }

    get netProfitPct(): number {
        return this.initialCapital === 0 ? 0 : (this.netProfit / this.initialCapital) * 100;
    }

    get buyHoldReturnPct(): number {
        if (!this.buyHoldCurve.length || this.initialCapital === 0) return 0;
        const last = this.buyHoldCurve[this.buyHoldCurve.length - 1];
        return ((last - this.initialCapital) / this.initialCapital) * 100;
    }

    get closedTrades(): Trade[] {
        return this.trades.filter((t) => t.isClosed);
    }

    get totalTrades(): number {
        return this.closedTrades.length;
    }

    get winningTrades(): number {
        return this.closedTrades.filter((t) => (t.profit ?? 0) > 0).length;
    }

    get losingTrades(): number {
        return this.closedTrades.filter((t) => (t.profit ?? 0) <= 0).length;
    }

    get winRate(): number {
        return this.totalTrades === 0 ? 0 : (this.winningTrades / this.totalTrades) * 100;
    }

    get profitFactor(): number {
        const grossProfit = this.closedTrades
            .filter((t) => (t.profit ?? 0) > 0)
            .reduce((acc, t) => acc + (t.profit ?? 0), 0);
        const grossLoss = Math.abs(
            this.closedTrades
                .filter((t) => (t.profit ?? 0) < 0)
                .reduce((acc, t) => acc + (t.profit ?? 0), 0)
        );
        if (grossLoss === 0) return grossProfit > 0 ? Infinity : 0;
        return grossProfit / grossLoss;
    }

    get avgTrade(): number {
        if (!this.totalTrades) return 0;
        const sum = this.closedTrades.reduce((acc, t) => acc + (t.profit ?? 0), 0);
        return sum / this.totalTrades;
    }

    get maxDrawdownPct(): number {
        if (!this.drawdownCurve.length) return 0;
        return Math.min(...this.drawdownCurve);
    }

    private _dailyReturns(): number[] {
        const returns: number[] = [];
        for (let i = 1; i < this.equityCurve.length; i++) {
            const prev = this.equityCurve[i - 1];
            if (prev > 0) returns.push((this.equityCurve[i] - prev) / prev);
        }
        return returns;
    }

    get sharpeRatio(): number {
        const returns = this._dailyReturns();
        if (returns.length < 2) return 0;
        const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
        const variance = returns.reduce((acc, r) => acc + (r - mean) ** 2, 0) / (returns.length - 1);
        const std = Math.sqrt(variance);
        if (std === 0) return 0;
        return (mean / std) * Math.sqrt(252);
    }

    get sortinoRatio(): number {
        const returns = this._dailyReturns();
        if (returns.length < 2) return 0;
        const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
        const downside = returns.filter((r) => r < 0);
        if (!downside.length) return mean > 0 ? Infinity : 0;
        const downsideDev = Math.sqrt(downside.reduce((acc, r) => acc + r * r, 0) / downside.length);
        if (downsideDev === 0) return 0;
        return (mean / downsideDev) * Math.sqrt(252);
    }

    summary(): string {
        return [
            `=== Backtest Summary: ${this.symbol} (${this.strategyName}) ===`,
            `Period: ${this.period} | Interval: ${this.interval}`,
            `Initial Capital: ${this.initialCapital.toFixed(2)}`,
            `Final Equity:    ${this.finalEquity.toFixed(2)}`,
            `Net Profit:      ${this.netProfit.toFixed(2)} (${this.netProfitPct.toFixed(2)}%)`,
            `Buy & Hold:      ${this.buyHoldReturnPct.toFixed(2)}%`,
            `Total Trades:    ${this.totalTrades} (Win Rate: ${this.winRate.toFixed(1)}%)`,
            `Profit Factor:   ${Number.isFinite(this.profitFactor) ? this.profitFactor.toFixed(2) : 'Inf'}`,
            `Max Drawdown:    ${this.maxDrawdownPct.toFixed(2)}%`,
            `Sharpe Ratio:    ${this.sharpeRatio.toFixed(2)}`,
            `Sortino Ratio:   ${Number.isFinite(this.sortinoRatio) ? this.sortinoRatio.toFixed(2) : 'Inf'}`,
        ].join('\n');
    }
}

export interface BacktestOptions {
    symbol: string;
    strategy: StrategyFunc;
    period?: string;
    interval?: string;
    capital?: number;
    commission?: number;
    indicators?: string[];
    bars?: OHLCBar[]; // Optional preloaded bars
}

export class Backtest {
    private readonly _symbol: string;
    private readonly _strategy: StrategyFunc;
    private readonly _period: string;
    private readonly _interval: string;
    private readonly _capital: number;
    private readonly _commission: number;
    private readonly _indicators: string[];
    private readonly _bars?: OHLCBar[];

    constructor(options: BacktestOptions) {
        this._symbol = options.symbol.toUpperCase();
        this._strategy = options.strategy;
        this._period = options.period ?? '1y';
        this._interval = options.interval ?? '1d';
        this._capital = options.capital ?? 100000;
        this._commission = options.commission ?? 0.001;
        this._indicators = options.indicators ?? ['rsi', 'sma', 'ema', 'macd', 'bb', 'atr'];
        this._bars = options.bars;
    }

    async run(): Promise<BacktestResult> {
        const rawBars =
            this._bars ??
            (await new Ticker(this._symbol).getHistory({
                period: this._period,
                interval: this._interval,
            }));

        if (!rawBars.length) {
            return new BacktestResult({
                symbol: this._symbol,
                period: this._period,
                interval: this._interval,
                strategyName: this._strategy.name || 'custom_strategy',
                initialCapital: this._capital,
                commission: this._commission,
                trades: [],
                equityCurve: [],
                drawdownCurve: [],
                buyHoldCurve: [],
            });
        }

        const enriched: EnrichedBar[] = addIndicators(rawBars, this._indicators);

        let cash = this._capital;
        let shares = 0;
        let position: Position = null;
        let currentTrade: Trade | null = null;
        const trades: Trade[] = [];
        const equityCurve: number[] = [];
        const drawdownCurve: number[] = [];
        const buyHoldCurve: number[] = [];

        const firstClose = rawBars[0].close || 1;
        let peakEquity = this._capital;

        for (let i = 0; i < enriched.length; i++) {
            const row = enriched[i];
            const candle: OHLCBar = rawBars[i];
            const indicatorMap: Record<string, number> = {};
            for (const [k, v] of Object.entries(row)) {
                if (typeof v === 'number' && !['time', 'open', 'high', 'low', 'close', 'volume'].includes(k)) {
                    indicatorMap[k] = v;
                }
            }

            const signal = this._strategy(candle, position, indicatorMap);
            const price = candle.close;
            const ts = candle.time ?? candle.date ?? i;

            if (signal === 'BUY' && position === null && price > 0) {
                const entryComm = cash * this._commission;
                const investable = cash - entryComm;
                shares = investable / price;
                cash = 0;
                position = 'long';
                currentTrade = new Trade({
                    entryTime: ts,
                    entryPrice: price,
                    side: 'long',
                    shares,
                    commission: entryComm,
                });
                trades.push(currentTrade);
            } else if (signal === 'SELL' && position === 'long' && currentTrade) {
                const gross = shares * price;
                const exitComm = gross * this._commission;
                cash = gross - exitComm;
                currentTrade.exitTime = ts;
                currentTrade.exitPrice = price;
                currentTrade.commission += exitComm;
                shares = 0;
                position = null;
                currentTrade = null;
            }

            const equity = cash + shares * price;
            equityCurve.push(equity);
            if (equity > peakEquity) peakEquity = equity;
            const ddPct = peakEquity > 0 ? ((equity - peakEquity) / peakEquity) * 100 : 0;
            drawdownCurve.push(ddPct);
            buyHoldCurve.push(this._capital * (price / firstClose));
        }

        return new BacktestResult({
            symbol: this._symbol,
            period: this._period,
            interval: this._interval,
            strategyName: this._strategy.name || 'custom_strategy',
            initialCapital: this._capital,
            commission: this._commission,
            trades,
            equityCurve,
            drawdownCurve,
            buyHoldCurve,
        });
    }
}

/** Convenience function to run a backtest on a symbol or preloaded bars. */
export async function backtest(
    symbol: string,
    strategy: StrategyFunc,
    options: Omit<BacktestOptions, 'symbol' | 'strategy'> = {}
): Promise<BacktestResult> {
    const bt = new Backtest({ symbol, strategy, ...options });
    return bt.run();
}
