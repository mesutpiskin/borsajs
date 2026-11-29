/**
 * Live integration test script for borsajs v0.4.0 APIs
 * Run with: npm run test:live
 */
import {
    VERSION,
    Ticker,
    TCMB,
    policyRate,
    Eurobond,
    eurobonds,
    Fund,
    searchFunds,
    screenFunds,
    searchBist,
    scan,
    evdsCategories,
    createStream,
    backtest,
    Portfolio,
    withholdingTaxTable,
} from '../src/index.js';

async function runCheck(name: string, fn: () => Promise<void>) {
    console.log(`\n▶ ${name}`);
    console.log('─'.repeat(60));
    try {
        await fn();
        console.log(`✅ ${name} passed`);
    } catch (error) {
        console.error(`❌ ${name} failed:`, error instanceof Error ? error.message : error);
    }
}

async function main() {
    console.log(`🚀 borsajs v${VERSION} Live Integration Verification`);
    console.log('═'.repeat(60));

    await runCheck('Ticker + Heikin Ashi + Technicals + TA Signals', async () => {
        const stock = new Ticker('THYAO');
        const info = await stock.getInfo();
        console.log(`THYAO Last: ${info.last} TRY (${info.changePercent}%)`);

        const history = await stock.getHistory({ period: '3mo', interval: '1d' });
        console.log(`History (3mo): ${history.length} bars`);

        const ha = await stock.getHeikinAshi({ period: '1mo', interval: '1d' });
        console.log(`Heikin Ashi last close: ${ha[ha.length - 1]?.haClose.toFixed(2)}`);

        const ta = await stock.getTechnicals({ period: '3mo' });
        const latest = ta.latest();
        console.log(`RSI(14): ${latest.rsi?.toFixed(2)}, ADX: ${latest.adx?.toFixed(2)}, Supertrend dir: ${latest.supertrendDirection}`);

        const signals = await stock.getTASignals('1d');
        console.log(`TV TA Signal: ${signals.summary.recommendation} (Buy: ${signals.summary.buy}, Sell: ${signals.summary.sell})`);
    });

    await runCheck('TCMB Interest Rates (Latest + History)', async () => {
        const tcmb = new TCMB();
        const policy = await tcmb.getPolicyRate();
        const rate = await policyRate();
        const history = await tcmb.getRateHistory('policy');
        console.log(`Latest Policy Rate: ${rate}% (${policy.date}) | History rows: ${history.length}`);
    });

    await runCheck('Ziraat Eurobond (Weekend Lookback + History)', async () => {
        const list = await eurobonds('USD');
        console.log(`USD Eurobonds: ${list.length}`);
        if (list.length > 0) {
            const first = list[0];
            console.log(`Sample: ${first.isin} | Bid: ${first.bidPrice} (${first.bidYield}%) | Ask: ${first.askPrice} (${first.askYield}%)`);
            const eb = new Eurobond(first.isin);
            const hist = await eb.getHistory({ period: '5d' });
            console.log(`5d History entries for ${first.isin}: ${hist.length}`);
        }
    });

    await runCheck('TEFAS v2 (Search, Detail, History, Allocation, Screen)', async () => {
        const found = await searchFunds('AK PORTFÖY', 3);
        console.log(`Search "AK PORTFÖY": ${found.map((f) => f.fundCode).join(', ')}`);

        const fund = new Fund('TTE');
        const info = await fund.getInfo();
        console.log(`TTE: ${info.name} | Price: ${info.price} | 1Y: ${info.return1y}%`);

        const hist = await fund.getHistory({ period: '1mo' });
        console.log(`TTE 1mo history: ${hist.length} points`);

        const alloc = await fund.getAllocation();
        console.log(`TTE allocation top 2:`, alloc.slice(0, 2).map((a) => `${a.assetType ?? a.code}: ${a.weight}%`).join(', '));

        const screened = await screenFunds({ fundType: 'YAT', minReturn1y: 20, limit: 3 });
        console.log(`Top screened (>20% 1Y): ${screened.map((s) => `${s.fundCode} (${s.return1y}%)`).join(', ')}`);
    });

    await runCheck('Symbol Search (TradingView)', async () => {
        const results = await searchBist('banka', 5);
        console.log(`BIST "banka": ${results.map((r) => r.symbol).join(', ')}`);
    });

    await runCheck('Technical Scanner (TradingView)', async () => {
        const results = await scan('rsi < 60', { limit: 5 });
        console.log(`Scanner matches: ${results.map((r) => `${r.symbol} (RSI=${Number(r.data.RSI).toFixed(1)})`).join(', ')}`);
    });

    await runCheck('EVDS v3 Catalogue (Anonymous)', async () => {
        const cats = await evdsCategories();
        console.log(`EVDS Categories: ${cats.length} | First: ${cats[0]?.topicTitleTr}`);
    });

    await runCheck('TradingView Real-Time Stream', async () => {
        const stream = createStream();
        await stream.connect();
        stream.subscribe('THYAO');
        const quote = await stream.waitForQuote('THYAO', 8000);
        console.log(`Streamed THYAO quote: ${quote.last} TRY`);
        stream.disconnect();
    });

    await runCheck('Backtest + Portfolio + Tax (Offline)', async () => {
        const stock = new Ticker('THYAO');
        const bars = await stock.getHistory({ period: '6mo', interval: '1d' });
        const bt = await backtest(
            'THYAO',
            (_c, pos, ind) => {
                if (ind.rsi < 40 && pos === null) return 'BUY';
                if (ind.rsi > 65 && pos === 'long') return 'SELL';
                return 'HOLD';
            },
            { bars, indicators: ['rsi'] }
        );
        console.log(`Backtest THYAO (6mo): Net ${bt.netProfitPct.toFixed(2)}% | Trades: ${bt.totalTrades}`);

        const p = new Portfolio();
        await p.add('THYAO', 10, { cost: 280 });
        const val = await p.getValue();
        console.log(`Portfolio value (10 THYAO): ${val.toFixed(2)} TRY`);

        console.log(`Tax table categories: ${withholdingTaxTable().length}`);
    });

    console.log('\n' + '═'.repeat(60));
    console.log('🏁 Live verification finished.');
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
