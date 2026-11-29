/**
 * Technical analysis indicators for borsajs.
 * Ports all standard + MetaStock indicators from borsapy.
 */
import { OHLCBar, HeikinAshiBar, calculateHeikinAshi } from './charts.js';

export type PriceField = 'open' | 'high' | 'low' | 'close' | 'volume';

export interface MACDPoint {
    macd: number;
    signal: number;
    histogram: number;
}

export interface BollingerBandPoint {
    upper: number;
    middle: number;
    lower: number;
}

export interface StochasticPoint {
    k: number;
    d: number;
}

export interface SupertrendPoint {
    supertrend: number;
    direction: 1 | -1;
    upper: number;
    lower: number;
}

export type EnrichedBar = OHLCBar & Record<string, number | undefined | Date | string>;

function extractSeries(bars: OHLCBar[], field: PriceField = 'close'): number[] {
    return bars.map((b) => {
        const v = b[field];
        return typeof v === 'number' ? v : NaN;
    });
}

function ewmValues(values: number[], alpha: number): number[] {
    const out: number[] = new Array(values.length).fill(NaN);
    let prev = NaN;
    for (let i = 0; i < values.length; i++) {
        const v = values[i];
        if (Number.isNaN(v)) {
            out[i] = prev;
        } else if (Number.isNaN(prev)) {
            prev = v;
            out[i] = prev;
        } else {
            prev = alpha * v + (1 - alpha) * prev;
            out[i] = prev;
        }
    }
    return out;
}

function emaSeries(values: number[], span: number): number[] {
    const alpha = 2 / (span + 1);
    return ewmValues(values, alpha);
}

function wilderSeries(values: number[], period: number): number[] {
    const alpha = 1 / period;
    return ewmValues(values, alpha);
}

function rollingMean(values: number[], period: number): number[] {
    const out: number[] = new Array(values.length).fill(NaN);
    let sum = 0;
    let count = 0;
    for (let i = 0; i < values.length; i++) {
        const v = values[i];
        if (!Number.isNaN(v)) {
            sum += v;
            count++;
        }
        if (i >= period) {
            const old = values[i - period];
            if (!Number.isNaN(old)) {
                sum -= old;
                count--;
            }
        }
        out[i] = count > 0 ? sum / count : NaN;
    }
    return out;
}

function rollingStd(values: number[], period: number): number[] {
    const out: number[] = new Array(values.length).fill(NaN);
    for (let i = 0; i < values.length; i++) {
        const start = Math.max(0, i - period + 1);
        const slice: number[] = [];
        for (let j = start; j <= i; j++) {
            if (!Number.isNaN(values[j])) slice.push(values[j]);
        }
        if (slice.length < 2) {
            out[i] = NaN;
            continue;
        }
        const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
        const variance = slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (slice.length - 1);
        out[i] = Math.sqrt(variance);
    }
    return out;
}

function trueRange(bars: OHLCBar[]): number[] {
    const tr: number[] = new Array(bars.length).fill(NaN);
    for (let i = 0; i < bars.length; i++) {
        const hl = bars[i].high - bars[i].low;
        if (i === 0) {
            tr[i] = hl;
        } else {
            const prevClose = bars[i - 1].close;
            tr[i] = Math.max(hl, Math.abs(bars[i].high - prevClose), Math.abs(bars[i].low - prevClose));
        }
    }
    return tr;
}

/** Simple Moving Average (SMA). */
export function calculateSMA(bars: OHLCBar[], period: number = 20, field: PriceField = 'close'): number[] {
    return rollingMean(extractSeries(bars, field), period);
}

/** Exponential Moving Average (EMA). */
export function calculateEMA(bars: OHLCBar[], period: number = 20, field: PriceField = 'close'): number[] {
    return emaSeries(extractSeries(bars, field), period);
}

/** Tilson T3 Moving Average. */
export function calculateTilsonT3(
    bars: OHLCBar[],
    period: number = 5,
    vfactor: number = 0.7,
    field: PriceField = 'close'
): number[] {
    const series = extractSeries(bars, field);
    const c1 = -(vfactor ** 3);
    const c2 = 3 * vfactor ** 2 + 3 * vfactor ** 3;
    const c3 = -6 * vfactor ** 2 - 3 * vfactor - 3 * vfactor ** 3;
    const c4 = 1 + 3 * vfactor + vfactor ** 3 + 3 * vfactor ** 2;

    const e1 = emaSeries(series, period);
    const e2 = emaSeries(e1, period);
    const e3 = emaSeries(e2, period);
    const e4 = emaSeries(e3, period);
    const e5 = emaSeries(e4, period);
    const e6 = emaSeries(e5, period);

    return series.map((_, i) => c1 * e6[i] + c2 * e5[i] + c3 * e4[i] + c4 * e3[i]);
}

/** Relative Strength Index (RSI) using Wilder's smoothing (matches TradingView). */
export function calculateRSI(bars: OHLCBar[], period: number = 14, field: PriceField = 'close'): number[] {
    const series = extractSeries(bars, field);
    if (series.length < period) return new Array(series.length).fill(NaN);

    const gains: number[] = new Array(series.length).fill(0);
    const losses: number[] = new Array(series.length).fill(0);

    for (let i = 1; i < series.length; i++) {
        const diff = series[i] - series[i - 1];
        if (diff > 0) gains[i] = diff;
        else if (diff < 0) losses[i] = -diff;
    }

    const avgGain = wilderSeries(gains, period);
    const avgLoss = wilderSeries(losses, period);

    return series.map((_, i) => {
        if (avgLoss[i] === 0 && avgGain[i] === 0) return 50;
        if (avgLoss[i] === 0) return 100;
        const rs = avgGain[i] / avgLoss[i];
        return 100 - 100 / (1 + rs);
    });
}

/** Moving Average Convergence Divergence (MACD). */
export function calculateMACD(
    bars: OHLCBar[],
    fast: number = 12,
    slow: number = 26,
    signalPeriod: number = 9,
    field: PriceField = 'close'
): MACDPoint[] {
    const series = extractSeries(bars, field);
    const emaFast = emaSeries(series, fast);
    const emaSlow = emaSeries(series, slow);
    const macdLine = series.map((_, i) => emaFast[i] - emaSlow[i]);
    const signalLine = emaSeries(macdLine, signalPeriod);
    return series.map((_, i) => ({
        macd: macdLine[i],
        signal: signalLine[i],
        histogram: macdLine[i] - signalLine[i],
    }));
}

/** Bollinger Bands. */
export function calculateBollingerBands(
    bars: OHLCBar[],
    period: number = 20,
    stdDev: number = 2.0,
    field: PriceField = 'close'
): BollingerBandPoint[] {
    const series = extractSeries(bars, field);
    const middle = rollingMean(series, period);
    const std = rollingStd(series, period);
    return series.map((_, i) => ({
        upper: middle[i] + std[i] * stdDev,
        middle: middle[i],
        lower: middle[i] - std[i] * stdDev,
    }));
}

/** Average True Range (ATR) using Wilder's smoothing. */
export function calculateATR(bars: OHLCBar[], period: number = 14): number[] {
    return wilderSeries(trueRange(bars), period);
}

/** Stochastic Oscillator (%K and %D). */
export function calculateStochastic(
    bars: OHLCBar[],
    kPeriod: number = 14,
    dPeriod: number = 3
): StochasticPoint[] {
    const kValues: number[] = new Array(bars.length).fill(50);
    for (let i = 0; i < bars.length; i++) {
        const start = Math.max(0, i - kPeriod + 1);
        let lowest = Infinity;
        let highest = -Infinity;
        for (let j = start; j <= i; j++) {
            if (bars[j].low < lowest) lowest = bars[j].low;
            if (bars[j].high > highest) highest = bars[j].high;
        }
        const denom = highest - lowest;
        kValues[i] = denom === 0 ? 50 : (100 * (bars[i].close - lowest)) / denom;
    }
    const dValues = rollingMean(kValues, dPeriod);
    return bars.map((_, i) => ({ k: kValues[i], d: dValues[i] }));
}

/** On-Balance Volume (OBV). */
export function calculateOBV(bars: OHLCBar[]): number[] {
    const out: number[] = new Array(bars.length).fill(0);
    let cumulative = 0;
    for (let i = 0; i < bars.length; i++) {
        if (i > 0) {
            const vol = bars[i].volume ?? 0;
            if (bars[i].close > bars[i - 1].close) cumulative += vol;
            else if (bars[i].close < bars[i - 1].close) cumulative -= vol;
        }
        out[i] = cumulative;
    }
    return out;
}

/** Volume Weighted Average Price (VWAP). */
export function calculateVWAP(bars: OHLCBar[]): number[] {
    const out: number[] = new Array(bars.length).fill(NaN);
    let cumTpVol = 0;
    let cumVol = 0;
    for (let i = 0; i < bars.length; i++) {
        const tp = (bars[i].high + bars[i].low + bars[i].close) / 3;
        const vol = bars[i].volume ?? 0;
        cumTpVol += tp * vol;
        cumVol += vol;
        out[i] = cumVol === 0 ? NaN : cumTpVol / cumVol;
    }
    return out;
}

/** Average Directional Index (ADX). */
export function calculateADX(bars: OHLCBar[], period: number = 14): number[] {
    if (!bars.length) return [];
    const plusDM: number[] = new Array(bars.length).fill(0);
    const minusDM: number[] = new Array(bars.length).fill(0);

    for (let i = 1; i < bars.length; i++) {
        const upMove = bars[i].high - bars[i - 1].high;
        const downMove = bars[i - 1].low - bars[i].low;
        plusDM[i] = upMove > downMove && upMove > 0 ? upMove : 0;
        minusDM[i] = downMove > upMove && downMove > 0 ? downMove : 0;
    }

    const atr = wilderSeries(trueRange(bars), period);
    const smoothPlus = wilderSeries(plusDM, period);
    const smoothMinus = wilderSeries(minusDM, period);

    const dx = bars.map((_, i) => {
        if (!atr[i] || Number.isNaN(atr[i])) return 0;
        const plusDI = (100 * smoothPlus[i]) / atr[i];
        const minusDI = (100 * smoothMinus[i]) / atr[i];
        const sum = plusDI + minusDI;
        return sum === 0 ? 0 : (100 * Math.abs(plusDI - minusDI)) / sum;
    });

    return wilderSeries(dx, period);
}

/** Supertrend indicator. */
export function calculateSupertrend(
    bars: OHLCBar[],
    atrPeriod: number = 10,
    multiplier: number = 3.0
): SupertrendPoint[] {
    if (!bars.length) return [];
    const atr = calculateATR(bars, atrPeriod);
    const n = bars.length;

    const finalUpper = new Array<number>(n);
    const finalLower = new Array<number>(n);
    const supertrend = new Array<number>(n);
    const direction = new Array<1 | -1>(n);

    const hl2_0 = (bars[0].high + bars[0].low) / 2;
    finalUpper[0] = hl2_0 + multiplier * atr[0];
    finalLower[0] = hl2_0 - multiplier * atr[0];
    supertrend[0] = finalUpper[0];
    direction[0] = -1;

    for (let i = 1; i < n; i++) {
        const hl2 = (bars[i].high + bars[i].low) / 2;
        const basicUpper = hl2 + multiplier * atr[i];
        const basicLower = hl2 - multiplier * atr[i];

        finalUpper[i] =
            basicUpper < finalUpper[i - 1] || bars[i - 1].close > finalUpper[i - 1]
                ? basicUpper
                : finalUpper[i - 1];

        finalLower[i] =
            basicLower > finalLower[i - 1] || bars[i - 1].close < finalLower[i - 1]
                ? basicLower
                : finalLower[i - 1];

        if (supertrend[i - 1] === finalUpper[i - 1]) {
            if (bars[i].close > finalUpper[i]) {
                supertrend[i] = finalLower[i];
                direction[i] = 1;
            } else {
                supertrend[i] = finalUpper[i];
                direction[i] = -1;
            }
        } else {
            if (bars[i].close < finalLower[i]) {
                supertrend[i] = finalUpper[i];
                direction[i] = -1;
            } else {
                supertrend[i] = finalLower[i];
                direction[i] = 1;
            }
        }
    }

    return bars.map((_, i) => ({
        supertrend: supertrend[i],
        direction: direction[i],
        upper: finalUpper[i],
        lower: finalLower[i],
    }));
}

// =============================================================================
// MetaStock Indicators (borsapy v0.7.5)
// =============================================================================

/** Highest High Value (HHV) over a rolling window. */
export function calculateHHV(bars: OHLCBar[], period: number = 14, field: PriceField = 'high'): number[] {
    const series = extractSeries(bars, field);
    return series.map((_, i) => {
        const start = Math.max(0, i - period + 1);
        let max = -Infinity;
        for (let j = start; j <= i; j++) {
            if (series[j] > max) max = series[j];
        }
        return max === -Infinity ? NaN : max;
    });
}

/** Lowest Low Value (LLV) over a rolling window. */
export function calculateLLV(bars: OHLCBar[], period: number = 14, field: PriceField = 'low'): number[] {
    const series = extractSeries(bars, field);
    return series.map((_, i) => {
        const start = Math.max(0, i - period + 1);
        let min = Infinity;
        for (let j = start; j <= i; j++) {
            if (series[j] < min) min = series[j];
        }
        return min === Infinity ? NaN : min;
    });
}

/** Momentum (MOM): Close - Close[N periods ago]. */
export function calculateMOM(bars: OHLCBar[], period: number = 10, field: PriceField = 'close'): number[] {
    const series = extractSeries(bars, field);
    return series.map((v, i) => (i < period ? NaN : v - series[i - period]));
}

/** Rate of Change (ROC): ((Close - Close[N]) / Close[N]) * 100. */
export function calculateROC(bars: OHLCBar[], period: number = 10, field: PriceField = 'close'): number[] {
    const series = extractSeries(bars, field);
    return series.map((v, i) => {
        if (i < period || series[i - period] === 0) return NaN;
        return ((v - series[i - period]) / series[i - period]) * 100;
    });
}

/** Weighted Moving Average (WMA). */
export function calculateWMA(bars: OHLCBar[], period: number = 20, field: PriceField = 'close'): number[] {
    const series = extractSeries(bars, field);
    const denom = (period * (period + 1)) / 2;
    return series.map((_, i) => {
        if (i < period - 1) return NaN;
        let weightedSum = 0;
        for (let w = 1; w <= period; w++) {
            weightedSum += series[i - period + w] * w;
        }
        return weightedSum / denom;
    });
}

/** Double Exponential Moving Average (DEMA): 2 * EMA - EMA(EMA). */
export function calculateDEMA(bars: OHLCBar[], period: number = 20, field: PriceField = 'close'): number[] {
    const e1 = emaSeries(extractSeries(bars, field), period);
    const e2 = emaSeries(e1, period);
    return e1.map((v, i) => 2 * v - e2[i]);
}

/** Triple Exponential Moving Average (TEMA): 3 * EMA1 - 3 * EMA2 + EMA3. */
export function calculateTEMA(bars: OHLCBar[], period: number = 20, field: PriceField = 'close'): number[] {
    const e1 = emaSeries(extractSeries(bars, field), period);
    const e2 = emaSeries(e1, period);
    const e3 = emaSeries(e2, period);
    return e1.map((v, i) => 3 * v - 3 * e2[i] + e3[i]);
}

/** Attach multiple technical indicators directly to OHLCV bar objects. */
export function addIndicators(
    bars: OHLCBar[],
    indicators: string[] = ['sma', 'ema', 'rsi', 'macd', 'bb', 'atr']
): EnrichedBar[] {
    const out: EnrichedBar[] = bars.map((b) => ({ ...b }));
    const set = new Set(indicators.map((s) => s.toLowerCase()));

    if (set.has('sma') || set.has('sma_20')) {
        const sma = calculateSMA(bars, 20);
        out.forEach((b, i) => (b.sma20 = sma[i]));
    }
    if (set.has('ema') || set.has('ema_20')) {
        const ema = calculateEMA(bars, 20);
        out.forEach((b, i) => (b.ema20 = ema[i]));
    }
    if (set.has('rsi')) {
        const rsi = calculateRSI(bars, 14);
        out.forEach((b, i) => (b.rsi = rsi[i]));
    }
    if (set.has('macd')) {
        const macd = calculateMACD(bars);
        out.forEach((b, i) => {
            b.macd = macd[i].macd;
            b.macdSignal = macd[i].signal;
            b.macdHistogram = macd[i].histogram;
        });
    }
    if (set.has('bb') || set.has('bollinger')) {
        const bb = calculateBollingerBands(bars);
        out.forEach((b, i) => {
            b.bbUpper = bb[i].upper;
            b.bbMiddle = bb[i].middle;
            b.bbLower = bb[i].lower;
        });
    }
    if (set.has('atr')) {
        const atr = calculateATR(bars, 14);
        out.forEach((b, i) => (b.atr = atr[i]));
    }
    if (set.has('stochastic') || set.has('stoch')) {
        const stoch = calculateStochastic(bars);
        out.forEach((b, i) => {
            b.stochK = stoch[i].k;
            b.stochD = stoch[i].d;
        });
    }
    if (set.has('obv')) {
        const obv = calculateOBV(bars);
        out.forEach((b, i) => (b.obv = obv[i]));
    }
    if (set.has('vwap')) {
        const vwap = calculateVWAP(bars);
        out.forEach((b, i) => (b.vwap = vwap[i]));
    }
    if (set.has('adx')) {
        const adx = calculateADX(bars);
        out.forEach((b, i) => (b.adx = adx[i]));
    }
    if (set.has('supertrend')) {
        const st = calculateSupertrend(bars);
        out.forEach((b, i) => {
            b.supertrend = st[i].supertrend;
            b.supertrendDirection = st[i].direction;
        });
    }
    if (set.has('t3') || set.has('tilson_t3')) {
        const t3 = calculateTilsonT3(bars);
        out.forEach((b, i) => (b.t3 = t3[i]));
    }
    if (set.has('wma')) {
        const wma = calculateWMA(bars);
        out.forEach((b, i) => (b.wma = wma[i]));
    }
    if (set.has('dema')) {
        const dema = calculateDEMA(bars);
        out.forEach((b, i) => (b.dema = dema[i]));
    }
    if (set.has('tema')) {
        const tema = calculateTEMA(bars);
        out.forEach((b, i) => (b.tema = tema[i]));
    }
    if (set.has('mom')) {
        const mom = calculateMOM(bars);
        out.forEach((b, i) => (b.mom = mom[i]));
    }
    if (set.has('roc')) {
        const roc = calculateROC(bars);
        out.forEach((b, i) => (b.roc = roc[i]));
    }
    if (set.has('hhv')) {
        const hhv = calculateHHV(bars);
        out.forEach((b, i) => (b.hhv = hhv[i]));
    }
    if (set.has('llv')) {
        const llv = calculateLLV(bars);
        out.forEach((b, i) => (b.llv = llv[i]));
    }

    return out;
}

/** Object-oriented technical analysis helper wrapping OHLCV bars. */
export class TechnicalAnalyzer {
    private readonly _bars: OHLCBar[];

    constructor(bars: OHLCBar[]) {
        this._bars = bars;
    }

    get bars(): OHLCBar[] {
        return this._bars;
    }

    sma(period: number = 20, field: PriceField = 'close'): number[] {
        return calculateSMA(this._bars, period, field);
    }

    ema(period: number = 20, field: PriceField = 'close'): number[] {
        return calculateEMA(this._bars, period, field);
    }

    tilsonT3(period: number = 5, vfactor: number = 0.7, field: PriceField = 'close'): number[] {
        return calculateTilsonT3(this._bars, period, vfactor, field);
    }

    rsi(period: number = 14, field: PriceField = 'close'): number[] {
        return calculateRSI(this._bars, period, field);
    }

    macd(fast: number = 12, slow: number = 26, signal: number = 9, field: PriceField = 'close'): MACDPoint[] {
        return calculateMACD(this._bars, fast, slow, signal, field);
    }

    bollingerBands(period: number = 20, stdDev: number = 2.0, field: PriceField = 'close'): BollingerBandPoint[] {
        return calculateBollingerBands(this._bars, period, stdDev, field);
    }

    atr(period: number = 14): number[] {
        return calculateATR(this._bars, period);
    }

    stochastic(kPeriod: number = 14, dPeriod: number = 3): StochasticPoint[] {
        return calculateStochastic(this._bars, kPeriod, dPeriod);
    }

    obv(): number[] {
        return calculateOBV(this._bars);
    }

    vwap(): number[] {
        return calculateVWAP(this._bars);
    }

    adx(period: number = 14): number[] {
        return calculateADX(this._bars, period);
    }

    supertrend(atrPeriod: number = 10, multiplier: number = 3.0): SupertrendPoint[] {
        return calculateSupertrend(this._bars, atrPeriod, multiplier);
    }

    hhv(period: number = 14, field: PriceField = 'high'): number[] {
        return calculateHHV(this._bars, period, field);
    }

    llv(period: number = 14, field: PriceField = 'low'): number[] {
        return calculateLLV(this._bars, period, field);
    }

    mom(period: number = 10, field: PriceField = 'close'): number[] {
        return calculateMOM(this._bars, period, field);
    }

    roc(period: number = 10, field: PriceField = 'close'): number[] {
        return calculateROC(this._bars, period, field);
    }

    wma(period: number = 20, field: PriceField = 'close'): number[] {
        return calculateWMA(this._bars, period, field);
    }

    dema(period: number = 20, field: PriceField = 'close'): number[] {
        return calculateDEMA(this._bars, period, field);
    }

    tema(period: number = 20, field: PriceField = 'close'): number[] {
        return calculateTEMA(this._bars, period, field);
    }

    heikinAshi(): HeikinAshiBar[] {
        return calculateHeikinAshi(this._bars);
    }

    latest(): Record<string, number> {
        if (!this._bars.length) return {};
        const lastIdx = this._bars.length - 1;
        const rsi = this.rsi();
        const macd = this.macd();
        const bb = this.bollingerBands();
        const atr = this.atr();
        const adx = this.adx();
        const sma20 = this.sma(20);
        const ema20 = this.ema(20);
        const st = this.supertrend();

        return {
            close: this._bars[lastIdx].close,
            sma20: sma20[lastIdx],
            ema20: ema20[lastIdx],
            rsi: rsi[lastIdx],
            macd: macd[lastIdx].macd,
            macdSignal: macd[lastIdx].signal,
            macdHistogram: macd[lastIdx].histogram,
            bbUpper: bb[lastIdx].upper,
            bbMiddle: bb[lastIdx].middle,
            bbLower: bb[lastIdx].lower,
            atr: atr[lastIdx],
            adx: adx[lastIdx],
            supertrend: st[lastIdx].supertrend,
            supertrendDirection: st[lastIdx].direction,
        };
    }
}
