/**
 * Alternative chart types for borsajs (Heikin Ashi).
 */

export interface OHLCBar {
    time?: number;
    date?: Date | string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume?: number;
}

export interface HeikinAshiBar {
    time?: number;
    date?: Date | string;
    haOpen: number;
    haHigh: number;
    haLow: number;
    haClose: number;
    volume?: number;
}

/**
 * Calculate Heikin Ashi candlestick values from OHLC bars.
 *
 * Formulas:
 * - haClose = (open + high + low + close) / 4
 * - haOpen[0] = (open[0] + close[0]) / 2
 * - haOpen[i] = (haOpen[i-1] + haClose[i-1]) / 2
 * - haHigh = max(high, haOpen, haClose)
 * - haLow = min(low, haOpen, haClose)
 */
export function calculateHeikinAshi(bars: OHLCBar[]): HeikinAshiBar[] {
    if (!bars.length) return [];

    const result: HeikinAshiBar[] = new Array(bars.length);

    for (let i = 0; i < bars.length; i++) {
        const b = bars[i];
        const haClose = (b.open + b.high + b.low + b.close) / 4;
        const haOpen =
            i === 0
                ? (b.open + b.close) / 2
                : (result[i - 1].haOpen + result[i - 1].haClose) / 2;
        const haHigh = Math.max(b.high, haOpen, haClose);
        const haLow = Math.min(b.low, haOpen, haClose);

        const out: HeikinAshiBar = { haOpen, haHigh, haLow, haClose };
        if (b.time !== undefined) out.time = b.time;
        if (b.date !== undefined) out.date = b.date;
        if (b.volume !== undefined) out.volume = b.volume;
        result[i] = out;
    }

    return result;
}
