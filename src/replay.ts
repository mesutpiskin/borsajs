/**
 * Historical market data replay session for strategy simulation and testing.
 */
import { Ticker } from './ticker.js';
import { OHLCBar } from './charts.js';

export interface ReplayOptions {
    period?: string;
    interval?: string;
    start?: Date;
    end?: Date;
    speed?: number; // 0 = instant (no delay), >0 = candles per second
    bars?: OHLCBar[]; // Optional preloaded bars (skips network fetch)
}

export interface ReplayCandle extends OHLCBar {
    index: number;
    total: number;
    progress: number;
}

export class ReplaySession {
    public readonly symbol: string;
    private readonly _period: string;
    private readonly _interval: string;
    private readonly _start?: Date;
    private readonly _end?: Date;
    private _speed: number;
    private _bars: OHLCBar[] | null;
    private _cursor: number = 0;

    constructor(symbol: string, options: ReplayOptions = {}) {
        this.symbol = symbol.toUpperCase();
        this._period = options.period ?? '1y';
        this._interval = options.interval ?? '1d';
        this._start = options.start;
        this._end = options.end;
        this._speed = options.speed ?? 0;
        this._bars = options.bars ? [...options.bars] : null;
    }

    get speed(): number {
        return this._speed;
    }

    set speed(value: number) {
        this._speed = Math.max(0, value);
    }

    get cursor(): number {
        return this._cursor;
    }

    get totalBars(): number {
        return this._bars?.length ?? 0;
    }

    async load(): Promise<OHLCBar[]> {
        if (!this._bars) {
            const ticker = new Ticker(this.symbol);
            this._bars = await ticker.getHistory({
                period: this._period,
                interval: this._interval,
                start: this._start,
                end: this._end,
            });
        }
        return this._bars;
    }

    reset(): void {
        this._cursor = 0;
    }

    seek(index: number): void {
        const total = this._bars?.length ?? 0;
        this._cursor = Math.max(0, Math.min(index, total));
    }

    async *replay(): AsyncGenerator<ReplayCandle, void, unknown> {
        const bars = await this.load();
        const total = bars.length;

        while (this._cursor < total) {
            const bar = bars[this._cursor];
            const idx = this._cursor;
            this._cursor++;

            yield {
                ...bar,
                index: idx,
                total,
                progress: total > 0 ? (idx + 1) / total : 1,
            };

            if (this._speed > 0 && this._cursor < total) {
                const delayMs = Math.max(1, Math.round(1000 / this._speed));
                await new Promise((r) => setTimeout(r, delayMs));
            }
        }
    }
}

export function createReplay(symbol: string, options: ReplayOptions = {}): ReplaySession {
    return new ReplaySession(symbol, options);
}
