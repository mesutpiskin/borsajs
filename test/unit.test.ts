/**
 * Comprehensive unit test suite for borsajs v0.4.0.
 * Run with: npm test
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    VERSION,
    calculateHeikinAshi,
    calculateSMA,
    calculateEMA,
    calculateTilsonT3,
    calculateRSI,
    calculateMACD,
    calculateBollingerBands,
    calculateATR,
    calculateStochastic,
    calculateOBV,
    calculateVWAP,
    calculateADX,
    calculateSupertrend,
    calculateHHV,
    calculateLLV,
    calculateMOM,
    calculateROC,
    calculateWMA,
    calculateDEMA,
    calculateTEMA,
    addIndicators,
    TechnicalAnalyzer,
    ReplaySession,
    createReplay,
    Backtest,
    backtest,
    Trade,
    Portfolio,
    detectAssetType,
    classifyFundTaxCategory,
    getWithholdingTaxRate,
    withholdingTaxTable,
    TAX_CAT_VARIABLE,
    TAX_CAT_EQUITY_HEAVY,
    TAX_CAT_OTHER,
    TAX_CAT_GSYF_GYF_SHORT,
    parseCondition,
    setEvdsKey,
    getEvdsKey,
    clearEvdsKey,
    setTradingViewAuth,
    getTradingViewAuth,
    clearTradingViewAuth,
    OHLCBar,
} from '../src/index.js';
import { TefasProvider } from '../src/providers/tefas.js';
import { formatEvdsDate, normalizeEvdsCode, denormalizeEvdsCode } from '../src/providers/evds.js';
import { TCMBRatesProvider } from '../src/providers/tcmb-rates.js';
import { ZiraatEurobondProvider } from '../src/providers/ziraat-eurobond.js';

function makeSampleBars(count: number = 60): OHLCBar[] {
    const bars: OHLCBar[] = [];
    let price = 100;
    for (let i = 0; i < count; i++) {
        // Oscillating uptrend
        const wave = Math.sin(i * 0.4) * 4 + 0.5;
        const open = price;
        const close = Math.max(10, price + wave);
        const high = Math.max(open, close) + 2;
        const low = Math.min(open, close) - 2;
        bars.push({
            time: 1700000000 + i * 86400,
            open,
            high,
            low,
            close,
            volume: 10000 + i * 250,
        });
        price = close;
    }
    return bars;
}

describe('borsajs exports & version', () => {
    it('exports version 0.4.0', () => {
        assert.equal(VERSION, '0.4.0');
    });
});

describe('Charts - Heikin Ashi', () => {
    it('calculates Heikin Ashi candles accurately', () => {
        const bars: OHLCBar[] = [
            { time: 1, open: 100, high: 110, low: 95, close: 105, volume: 1000 },
            { time: 2, open: 106, high: 115, low: 102, close: 112, volume: 1500 },
        ];
        const ha = calculateHeikinAshi(bars);
        assert.equal(ha.length, 2);
        assert.equal(ha[0].haOpen, 102.5);
        assert.equal(ha[0].haClose, 102.5);
        assert.equal(ha[0].haHigh, 110);
        assert.equal(ha[0].haLow, 95);
        assert.equal(ha[0].volume, 1000);

        assert.equal(ha[1].haOpen, 102.5);
        assert.equal(ha[1].haClose, (106 + 115 + 102 + 112) / 4);
        assert.equal(ha[1].haHigh, 115);
        assert.equal(ha[1].haLow, 102);
    });

    it('handles empty bars', () => {
        assert.deepEqual(calculateHeikinAshi([]), []);
    });
});

describe('Technical Analysis & MetaStock Indicators', () => {
    const bars = makeSampleBars(60);

    it('calculates SMA and EMA', () => {
        const sma = calculateSMA(bars, 10);
        const ema = calculateEMA(bars, 10);
        assert.equal(sma.length, bars.length);
        assert.equal(ema.length, bars.length);
        assert.ok(Number.isFinite(sma[bars.length - 1]));
        assert.ok(Number.isFinite(ema[bars.length - 1]));
    });

    it('calculates RSI in [0, 100]', () => {
        const rsi = calculateRSI(bars, 14);
        assert.equal(rsi.length, bars.length);
        for (const v of rsi) {
            assert.ok(v >= 0 && v <= 100, `RSI out of range: ${v}`);
        }
    });

    it('calculates MACD, Bollinger Bands, ATR, Stochastic, OBV, VWAP, ADX, Supertrend, Tilson T3', () => {
        const macd = calculateMACD(bars);
        assert.equal(macd.length, bars.length);
        assert.ok(Math.abs(macd[59].histogram - (macd[59].macd - macd[59].signal)) < 1e-9);

        const bb = calculateBollingerBands(bars, 20, 2);
        assert.ok(bb[59].upper > bb[59].middle && bb[59].middle > bb[59].lower);

        const atr = calculateATR(bars, 14);
        assert.ok(atr[59] > 0);

        const stoch = calculateStochastic(bars, 14, 3);
        assert.ok(stoch[59].k >= 0 && stoch[59].k <= 100);
        assert.ok(stoch[59].d >= 0 && stoch[59].d <= 100);

        const obv = calculateOBV(bars);
        assert.equal(obv.length, bars.length);

        const vwap = calculateVWAP(bars);
        assert.ok(vwap[59] > 0);

        const adx = calculateADX(bars, 14);
        assert.ok(adx[59] >= 0 && adx[59] <= 100);

        const st = calculateSupertrend(bars, 10, 3);
        assert.ok(st[59].direction === 1 || st[59].direction === -1);

        const t3 = calculateTilsonT3(bars, 5, 0.7);
        assert.ok(Number.isFinite(t3[59]));
    });

    it('calculates MetaStock indicators (HHV, LLV, MOM, ROC, WMA, DEMA, TEMA)', () => {
        const hhv = calculateHHV(bars, 14);
        const llv = calculateLLV(bars, 14);
        assert.ok(hhv[59] >= llv[59]);

        const mom = calculateMOM(bars, 10);
        assert.ok(Number.isNaN(mom[0]));
        assert.equal(mom[10], bars[10].close - bars[0].close);

        const roc = calculateROC(bars, 10);
        assert.ok(Number.isNaN(roc[0]));
        assert.ok(Math.abs(roc[10] - ((bars[10].close - bars[0].close) / bars[0].close) * 100) < 1e-9);

        const wma = calculateWMA(bars, 10);
        assert.ok(Number.isNaN(wma[0]));
        assert.ok(Number.isFinite(wma[59]));

        const dema = calculateDEMA(bars, 10);
        const tema = calculateTEMA(bars, 10);
        assert.ok(Number.isFinite(dema[59]));
        assert.ok(Number.isFinite(tema[59]));
    });

    it('supports TechnicalAnalyzer and addIndicators', () => {
        const ta = new TechnicalAnalyzer(bars);
        const latest = ta.latest();
        assert.ok(Number.isFinite(latest.rsi));
        assert.ok(Number.isFinite(latest.macd));
        assert.equal(ta.heikinAshi().length, bars.length);

        const enriched = addIndicators(bars, ['rsi', 'macd', 'supertrend', 't3', 'wma']);
        assert.equal(enriched.length, bars.length);
        assert.ok(typeof enriched[59].rsi === 'number');
        assert.ok(typeof enriched[59].supertrend === 'number');
        assert.ok(typeof enriched[59].t3 === 'number');
    });
});

describe('Historical Replay', () => {
    it('replays preloaded bars with progress & seeking', async () => {
        const bars = makeSampleBars(10);
        const session = createReplay('THYAO', { bars, speed: 0 });
        assert.ok(session instanceof ReplaySession);

        const received = [];
        for await (const candle of session.replay()) {
            received.push(candle);
        }
        assert.equal(received.length, 10);
        assert.equal(received[0].index, 0);
        assert.equal(received[9].progress, 1);

        session.seek(5);
        const secondPass = [];
        for await (const candle of session.replay()) {
            secondPass.push(candle);
        }
        assert.equal(secondPass.length, 5);
    });
});

describe('Backtest Engine', () => {
    it('executes a strategy and computes metrics', async () => {
        const bars = makeSampleBars(80);
        const result = await backtest(
            'THYAO',
            (_candle, position, indicators) => {
                if (indicators.rsi < 45 && position === null) return 'BUY';
                if (indicators.rsi > 60 && position === 'long') return 'SELL';
                return 'HOLD';
            },
            { bars, capital: 100000, commission: 0.001, indicators: ['rsi'] }
        );

        assert.equal(result.symbol, 'THYAO');
        assert.equal(result.equityCurve.length, 80);
        assert.equal(result.drawdownCurve.length, 80);
        assert.equal(result.buyHoldCurve.length, 80);
        assert.ok(result.maxDrawdownPct <= 0);
        assert.ok(result.summary().includes('Backtest Summary: THYAO'));

        // Verify Trade profit calculations
        const trade = new Trade({
            entryTime: 1,
            entryPrice: 100,
            exitTime: 2,
            exitPrice: 110,
            side: 'long',
            shares: 10,
            commission: 2,
        });
        assert.equal(trade.isClosed, true);
        assert.equal(trade.profit, 98);
        assert.ok(Math.abs((trade.profitPct ?? 0) - 9.8) < 1e-9);
    });

    it('handles empty bars gracefully', async () => {
        const bt = new Backtest({ symbol: 'EMPTY', strategy: () => 'HOLD', bars: [] });
        const res = await bt.run();
        assert.equal(res.finalEquity, 100000);
        assert.equal(res.totalTrades, 0);
    });
});

describe('Portfolio Management', () => {
    const mockPrices: Record<string, number> = {
        THYAO: 300,
        GARAN: 120,
        USD: 40,
        BTCTRY: 3500000,
    };
    const resolver = async (sym: string) => mockPrices[sym] ?? 100;

    it('detects asset types accurately', () => {
        assert.equal(detectAssetType('THYAO'), 'stock');
        assert.equal(detectAssetType('USD'), 'fx');
        assert.equal(detectAssetType('gram-altin'), 'fx');
        assert.equal(detectAssetType('BTCTRY'), 'crypto');
    });

    it('tracks holdings, valuation, P&L, rebalancing, and JSON serialization', async () => {
        const p = new Portfolio('XU100', resolver);
        await p.add('THYAO', 100, { cost: 250, purchaseDate: '2025-01-15' });
        await p.add('USD', 500, { cost: 35, purchaseDate: '2025-02-01' });

        const summary = await p.getSummary();
        // THYAO: 100 * 300 = 30000 (cost 25000), USD: 500 * 40 = 20000 (cost 17500)
        assert.equal(summary.totalValue, 50000);
        assert.equal(summary.totalCost, 42500);
        assert.equal(summary.totalPnl, 7500);

        p.setTargetWeights({ THYAO: 0.5, USD: 0.5 });
        const plan = await p.rebalancePlan(0.01);
        const thyaoAction = plan.find((a) => a.symbol === 'THYAO')!;
        const usdAction = plan.find((a) => a.symbol === 'USD')!;
        assert.equal(thyaoAction.action, 'SELL');
        assert.equal(usdAction.action, 'BUY');

        await p.rebalance(0.01);
        const afterWeights = await p.getWeights();
        assert.ok(Math.abs(afterWeights.THYAO - 0.5) < 1e-6);
        assert.ok(Math.abs(afterWeights.USD - 0.5) < 1e-6);

        const serialized = p.toJSON();
        const restored = Portfolio.fromJSON(serialized as any, resolver);
        assert.deepEqual(restored.symbols.sort(), ['THYAO', 'USD']);
    });
});

describe('Withholding Tax (Stopaj)', () => {
    it('classifies TEFAS fund categories accurately', () => {
        assert.equal(classifyFundTaxCategory('Hisse Senedi Fonu', 'AK PORTFÖY BIST 30 HİSSE SENEDİ'), TAX_CAT_EQUITY_HEAVY);
        assert.equal(classifyFundTaxCategory('Hisse Senedi Fonu', 'YABANCI TEKNOLOJİ HİSSE SENEDİ'), TAX_CAT_VARIABLE);
        assert.equal(classifyFundTaxCategory('Para Piyasası Fonu'), TAX_CAT_OTHER);
        assert.equal(classifyFundTaxCategory('Değişken Fon'), TAX_CAT_VARIABLE);
        assert.equal(classifyFundTaxCategory('Girişim Sermayesi Yatırım Fonları'), TAX_CAT_GSYF_GYF_SHORT);
    });

    it('returns exact rates for date periods and holding durations', () => {
        assert.equal(getWithholdingTaxRate(TAX_CAT_EQUITY_HEAVY, '2025-08-01'), 0);
        assert.equal(getWithholdingTaxRate(TAX_CAT_VARIABLE, '2025-06-01'), 0.15);
        assert.equal(getWithholdingTaxRate(TAX_CAT_VARIABLE, '2025-08-01'), 0.175);
        assert.equal(getWithholdingTaxRate(TAX_CAT_OTHER, '2023-06-01'), 0);
        assert.equal(getWithholdingTaxRate(TAX_CAT_OTHER, '2024-06-01'), 0.075);
        assert.equal(getWithholdingTaxRate(TAX_CAT_GSYF_GYF_SHORT, '2025-08-01', 100), 0.175);
        assert.equal(getWithholdingTaxRate(TAX_CAT_GSYF_GYF_SHORT, '2025-08-01', 800), 0);
    });

    it('builds the full reference table', () => {
        const table = withholdingTaxTable();
        assert.equal(table.length, 5);
        assert.equal(table[0].rates['>=09.07.2025'], 17.5);
    });
});

describe('TechnicalScanner Condition Parser', () => {
    it('parses numeric and cross-indicator conditions', () => {
        const c1 = parseCondition('rsi < 30');
        assert.equal(c1.filter.left, 'RSI');
        assert.equal(c1.filter.operation, 'less');
        assert.equal(c1.filter.right, 30);

        const c2 = parseCondition('close > sma_50');
        assert.equal(c2.filter.left, 'close');
        assert.equal(c2.filter.operation, 'greater');
        assert.equal(c2.filter.right, 'SMA50');
        assert.deepEqual(c2.columns, ['close', 'SMA50']);
    });
});

describe('Provider Parsers & Auth Helpers', () => {
    it('parses TEFAS v2 allocation rows and Turkish decimals', () => {
        assert.equal(TefasProvider.parseTurkishDecimal('2,25'), 2.25);
        assert.equal(TefasProvider.parseTurkishDecimal(null), null);

        const rows = TefasProvider.parseAllocationRow({
            fonKodu: 'TPC',
            tarih: '2026-08-07',
            hs: 65.5,
            tr: 34.5,
            dt: 0,
        });
        assert.equal(rows.length, 2);
        assert.equal(rows[0].code, 'hs');
        assert.equal(rows[0].assetType, 'Hisse Senedi');
        assert.equal(rows[0].assetName, 'Stocks');
        assert.equal(rows[0].weight, 65.5);
    });

    it('formats EVDS dates and codes & manages API key', () => {
        assert.equal(formatEvdsDate('2026-05-04'), '04-05-2026');
        assert.equal(formatEvdsDate('04-05-2026'), '04-05-2026');
        assert.equal(formatEvdsDate('04.05.2026'), '04-05-2026');
        assert.equal(normalizeEvdsCode('TP.DK.USD.A'), 'TP_DK_USD_A');
        assert.equal(denormalizeEvdsCode('TP_DK_USD_A'), 'TP.DK.USD.A');

        clearEvdsKey();
        setEvdsKey('test-key-123');
        assert.equal(getEvdsKey(), 'test-key-123');
        clearEvdsKey();
        assert.equal(getEvdsKey(), null);
    });

    it('manages TradingView auth credentials', () => {
        clearTradingViewAuth();
        assert.equal(getTradingViewAuth(), null);
        setTradingViewAuth({ session: 'abc', authToken: 'tok' });
        assert.deepEqual(getTradingViewAuth(), { session: 'abc', authToken: 'tok' });
        clearTradingViewAuth();
        assert.equal(getTradingViewAuth(), null);
    });

    it('parses TCMB and Ziraat Turkish numbers & dates', () => {
        const tcmb = new TCMBRatesProvider();
        assert.equal(tcmb.parseTurkishNumber('38,50'), 38.5);
        assert.equal(tcmb.parseTurkishNumber('-'), null);
        assert.equal(tcmb.parseDate('12.12.25'), '2025-12-12');
        assert.equal(tcmb.parseDate('01.02.2026'), '2026-02-01');

        const ziraat = new ZiraatEurobondProvider();
        assert.equal(ziraat.parseTurkishNumber('101,613667'), 101.613667);
        assert.equal(ziraat.parseDate('26.01.2026'), '2026-01-26');
    });
});
