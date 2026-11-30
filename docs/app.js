const MODULES = [
  {
    id: 'ai-agent',
    group: 'AI & LLM',
    titleTr: '🤖 AI Agent Prompt & llms.txt',
    titleEn: '🤖 AI Agent Prompt & llms.txt',
    badge: 'New v0.4',
    descTr: 'Claude Code, Cursor, GitHub Copilot, Windsurf ve LLM ajanlarınız için tek tıkla kopyalanabilir sistem promptu ve makine-okunabilir llms.txt referansı.',
    descEn: 'One-click copyable system prompt for Claude Code, Cursor, GitHub Copilot, Windsurf, and custom LLM agents, plus machine-readable llms.txt reference.',
    exports: ['llms.txt', 'Node.js >= 18', 'ESM Only', 'Server-Side'],
    code: `You are integrating \`borsajs\` (v0.4.0), the TypeScript/JavaScript SDK for Turkish financial markets (BIST stocks, TEFAS v2 funds, TCMB EVDS v3, VIOP, KAP, Eurobonds, Forex, Crypto, Technical Analysis, Backtesting, and Portfolio Management).

Rules:
1. SERVER-SIDE ONLY (Node.js >= 18, Next.js Route Handlers/Server Actions, Express/Fastify/NestJS, CLI). Never call directly from browser code due to upstream CORS.
2. ESM IMPORTS: import { Ticker, Fund, Portfolio, backtest, scan, createStream, policyRate, eurobonds } from 'borsajs';
3. ASYNC vs SYNC: Network calls return Promise<T>. Pure math helpers (calculateRSI, calculateHeikinAshi, withholdingTaxTable, TechnicalAnalyzer) are synchronous.
4. ERRORS: Catch BorsajsError, APIError, DataNotAvailableError, TickerNotFoundError, RateLimitError.

Core Patterns:
- Stock & TA: const s = new Ticker('THYAO'); await s.getInfo(); await s.getHistory({ period: '6mo' }); await s.getTechnicals(); await s.getTASignals('1d');
- Scanner & Search: await scan('rsi < 35 and close > sma_50'); await searchBist('banka');
- Backtest: await backtest('THYAO', (c, pos, ind) => ind.rsi < 35 && !pos ? 'BUY' : ind.rsi > 70 && pos ? 'SELL' : 'HOLD', { period: '1y' });
- Portfolio: const p = new Portfolio('XU100'); await p.add('THYAO', 100, { cost: 280 }); await p.getSummary();
- TEFAS v2 & Tax: const f = new Fund('TTE'); await f.getInfo(); await f.getAllocation(); await f.getTaxRate('2025-08-01');
- Macro & EVDS v3: await policyRate(); await eurobonds('USD'); await evdsCategories();`,
  },
  {
    id: 'ticker',
    group: 'Market Data',
    titleTr: 'Ticker (BIST Hisseleri)',
    titleEn: 'Ticker (BIST Stocks)',
    badge: 'Updated',
    descTr: 'TradingView WebSocket üzerinden anlık fiyat, OHLCV geçmişi (start/end, adjust, volume-less mumlar), Heikin Ashi, TechnicalAnalyzer, TA sinyalleri ve KAP bildirimleri.',
    descEn: 'Real-time quotes via TradingView WebSocket, OHLCV history (start/end, adjust, volume-less candles), Heikin Ashi, TechnicalAnalyzer, TA signals, and KAP disclosures.',
    exports: ['Ticker', 'setTradingViewAuth', 'getTradingViewAuth', 'clearTradingViewAuth'],
    code: `import { Ticker } from 'borsajs';

const stock = new Ticker('THYAO');
const info = await stock.getInfo();
const history = await stock.getHistory({ period: '3mo', interval: '1d', adjust: true });
const ha = await stock.getHeikinAshi({ period: '1mo' });
const ta = await stock.getTechnicals({ period: '6mo' });
const signals = await stock.getTASignals('1d'); // BUY / SELL / NEUTRAL
const disclosures = await stock.getDisclosures(5);`,
  },
  {
    id: 'technical',
    group: 'Analytics',
    titleTr: 'Teknik Analiz & MetaStock İndikatörleri',
    titleEn: 'Technical Analysis & MetaStock Indicators',
    badge: 'New v0.4',
    descTr: 'TradingView Wilder smoothing uyumlu 19 indikatör (SMA, EMA, Tilson T3, RSI, MACD, Bollinger, ATR, Stochastic, OBV, VWAP, ADX, Supertrend, HHV, LLV, MOM, ROC, WMA, DEMA, TEMA) ve Heikin Ashi.',
    descEn: '19 TradingView-compatible standard & MetaStock indicators plus Heikin Ashi candlesticks and TechnicalAnalyzer.',
    exports: ['TechnicalAnalyzer', 'addIndicators', 'calculateRSI', 'calculateMACD', 'calculateSupertrend', 'calculateTilsonT3', 'calculateHeikinAshi'],
    code: `import { Ticker, TechnicalAnalyzer, calculateSupertrend, calculateTilsonT3 } from 'borsajs';

const bars = await new Ticker('THYAO').getHistory({ period: '6mo' });
const ta = new TechnicalAnalyzer(bars);

console.log(ta.latest());
// -> { close, sma20, ema20, rsi, macd, bbUpper, atr, adx, supertrend, supertrendDirection }

const st = calculateSupertrend(bars, 10, 3);
const t3 = calculateTilsonT3(bars, 5, 0.7);`,
  },
  {
    id: 'backtest',
    group: 'Analytics',
    titleTr: 'Backtest & Replay Motoru',
    titleEn: 'Backtest & Replay Engine',
    badge: 'New v0.4',
    descTr: 'Özel stratejileri geçmiş veriler üzerinde test edin; Sharpe, Sortino, Profit Factor, Max Drawdown, Win Rate ve Buy & Hold karşılaştırması alın.',
    descEn: 'Evaluate custom trading strategies on historical OHLCV data with Sharpe, Sortino, Profit Factor, Max Drawdown, Win Rate, Buy & Hold, and bar-by-bar ReplaySession.',
    exports: ['Backtest', 'BacktestResult', 'Trade', 'backtest', 'ReplaySession', 'createReplay'],
    code: `import { backtest, createReplay } from 'borsajs';

const result = await backtest(
  'THYAO',
  (_candle, position, ind) => {
    if (ind.rsi < 35 && position === null) return 'BUY';
    if (ind.rsi > 70 && position === 'long') return 'SELL';
    return 'HOLD';
  },
  { period: '1y', capital: 100000, commission: 0.001, indicators: ['rsi'] }
);

console.log(result.summary());

const session = createReplay('THYAO', { period: '3mo', speed: 0 });
for await (const candle of session.replay()) {
  console.log(candle.index, candle.close);
}`,
  },
  {
    id: 'portfolio',
    group: 'Analytics',
    titleTr: 'Portfolio (Çoklu Varlık Portföy Yönetimi)',
    titleEn: 'Portfolio (Multi-Asset Management)',
    badge: 'New v0.4',
    descTr: 'BIST hisseleri, döviz/altın, kripto ve TEFAS fonlarını tek portföyde takip edin; alış tarihi, kâr/zarar, hedef ağırlık dengeleme (rebalance) ve JSON dışa/içe aktarım.',
    descEn: 'Track BIST stocks, FX/metals, crypto, and TEFAS funds in one portfolio with purchase dates, P&L, target-weight rebalancing, and JSON serialization.',
    exports: ['Portfolio', 'detectAssetType'],
    code: `import { Portfolio } from 'borsajs';

const portfolio = new Portfolio('XU100');
await portfolio.add('THYAO', 100, { cost: 280, purchaseDate: '2025-01-15' });
await portfolio.add('USD', 1000, { cost: 36, assetType: 'fx' });
await portfolio.add('TTE', 5000, { assetType: 'fund' });

const summary = await portfolio.getSummary();
portfolio.setTargetWeights({ THYAO: 0.5, USD: 0.25, TTE: 0.25 });
const plan = await portfolio.rebalancePlan(0.02);`,
  },
  {
    id: 'stream',
    group: 'Real-Time',
    titleTr: 'TradingView Stream (Canlı WebSocket)',
    titleEn: 'TradingView Stream (Real-Time WebSocket)',
    badge: 'New v0.4',
    descTr: 'EventEmitter tabanlı düşük gecikmeli canlı fiyat ve mum (OHLCV) WebSocket akışı, otomatik heartbeat yönetimi ile.',
    descEn: 'EventEmitter-based low-latency WebSocket client for real-time quotes and live OHLCV candles with automatic heartbeat handling.',
    exports: ['TradingViewStream', 'createStream'],
    code: `import { createStream } from 'borsajs';

const stream = createStream();
await stream.connect();

stream.on('quote', (q) => console.log(q.symbol, q.last, q.changePercent));
stream.subscribe('THYAO');
stream.subscribeChart('THYAO', '1m');

const quote = await stream.waitForQuote('THYAO');
stream.disconnect();`,
  },
  {
    id: 'scanner',
    group: 'Real-Time',
    titleTr: 'Technical Scanner (Teknik Tarayıcı)',
    titleEn: 'Technical Scanner',
    badge: 'New v0.4',
    descTr: 'BIST hisselerini RSI, MACD, SMA/EMA kesişimleri ve diğer teknik koşullara göre TradingView Scanner API üzerinden tarayın.',
    descEn: 'Scan BIST and global equities by technical conditions such as RSI, MACD, and moving average crossovers via TradingView Scanner API.',
    exports: ['TechnicalScanner', 'scan', 'parseCondition'],
    code: `import { TechnicalScanner, scan } from 'borsajs';

const matches = await scan('rsi < 35 and close > sma_50', { interval: '1d', limit: 15 });

const custom = await new TechnicalScanner()
  .setInterval('1d')
  .addCondition('rsi < 40')
  .addCondition('macd > signal')
  .sortBy('volume', 'desc')
  .run();`,
  },
  {
    id: 'search',
    group: 'Market Data',
    titleTr: 'Symbol Search (Sembol Arama)',
    titleEn: 'Symbol Search',
    badge: 'New v0.4',
    descTr: 'BIST, kripto, forex, endeks ve VIOP kontratlarında TradingView arama API ile sembol arayın.',
    descEn: 'Search symbols across BIST, crypto, forex, indices, and VIOP futures contracts.',
    exports: ['search', 'searchBist', 'searchCrypto', 'searchForex', 'searchIndex', 'searchViop', 'viopContracts'],
    code: `import { searchBist, searchCrypto, viopContracts } from 'borsajs';

const banks = await searchBist('banka', 10);
const btc = await searchCrypto('BTC', 5);
const xu030 = await viopContracts('XU030');`,
  },
  {
    id: 'fund',
    group: 'Funds & Macro',
    titleTr: 'Fund (TEFAS v2) & Stopaj (Tax)',
    titleEn: 'Fund (TEFAS v2) & Withholding Tax',
    badge: 'Updated',
    descTr: 'TEFAS v2 JSON API üzerinden YAT & EMK fon detayları, fiyat geçmişi, JSON varlık dağılımı, tarama, karşılaştırma, yönetim ücretleri ve stopaj oranları.',
    descEn: 'Migrated to TEFAS v2 JSON API: mutual (YAT) & pension (EMK) funds, history, JSON portfolio allocation, screening, comparison, management fees, and withholding tax rates.',
    exports: ['Fund', 'searchFunds', 'screenFunds', 'compareFunds', 'managementFees', 'withholdingTaxRate', 'withholdingTaxTable'],
    code: `import { Fund, screenFunds, compareFunds, withholdingTaxTable } from 'borsajs';

const fund = new Fund('TTE');
const info = await fund.getInfo();
const alloc = await fund.getAllocation(); // JSON allocation
const tax = await fund.getTaxRate('2025-08-01');

const top = await screenFunds({ fundType: 'YAT', minReturn1y: 25, limit: 5 });
const cmp = await compareFunds(['TTE', 'YAY', 'AFT']);
const taxTable = withholdingTaxTable();`,
  },
  {
    id: 'evds',
    group: 'Funds & Macro',
    titleTr: 'EVDS v3 (TCMB Veri Dağıtım Sistemi)',
    titleEn: 'EVDS v3 (TCMB Electronic Data System)',
    badge: 'New v0.4',
    descTr: 'TCMB EVDS3 katalog/arama (anahtarsız) ve resmi REST zaman serisi verileri (ücretsiz API anahtarı ile).',
    descEn: 'TCMB EVDS3 anonymous catalogue & search plus official REST time-series downloads.',
    exports: ['EVDS', 'EVDSSeries', 'evdsCategories', 'evdsSearch', 'evdsSeries', 'evdsDownload', 'setEvdsKey'],
    code: `import { evdsCategories, evdsSearch, setEvdsKey, evdsDownload } from 'borsajs';

const categories = await evdsCategories();
const hits = await evdsSearch('enflasyon');

setEvdsKey(process.env.EVDS_API_KEY!);
const usd = await evdsDownload('TP.DK.USD.A', {
  start: '2025-01-01',
  end: '2025-12-31',
  frequency: 'monthly',
  aggregation: 'avg',
});`,
  },
  {
    id: 'tcmb-eurobond',
    group: 'Funds & Macro',
    titleTr: 'TCMB Faiz Oranları & Eurobond',
    titleEn: 'TCMB Interest Rates & Eurobonds',
    badge: 'Updated',
    descTr: 'Güncel TCMB politika faizi, gecelik koridor, LON faizleri ve geçmiş seri; Ziraat Bankası Türk Eurobond fiyatları, getirileri ve günlük geçmiş verisi.',
    descEn: 'Latest TCMB policy/corridor/LON rates + history, and Ziraat Bank Turkish sovereign Eurobonds with weekend lookback and daily historical prices.',
    exports: ['TCMB', 'policyRate', 'Eurobond', 'eurobonds'],
    code: `import { TCMB, policyRate, Eurobond, eurobonds } from 'borsajs';

const rate = await policyRate();
const tcmbHistory = await new TCMB().getRateHistory('policy');

const usdBonds = await eurobonds('USD');
const bondHistory = await new Eurobond('US900123CL22').getHistory({ period: '1mo' });`,
  },
  {
    id: 'core-markets',
    group: 'Market Data',
    titleTr: 'FX, Crypto, Index, KAP, VIOP, Bond, Calendar, Screener',
    titleEn: 'FX, Crypto, Index, KAP, VIOP, Bond, Calendar, Screener',
    badge: 'Core',
    descTr: 'Döviz & altın (doviz.com), BtcTurk kripto, BIST endeksleri, TCMB enflasyon, KAP bildirimleri, VIOP türevleri, devlet tahvilleri, ekonomik takvim ve İş Yatırım hisse tarayıcı.',
    descEn: 'Forex & gold (doviz.com), BtcTurk crypto, BIST indices, TCMB inflation, KAP disclosures, VIOP derivatives, government bonds, economic calendar, and İş Yatırım stock screener.',
    exports: ['FX', 'Crypto', 'Index', 'Inflation', 'VIOP', 'Bond', 'EconomicCalendar', 'Screener', 'getKapProvider'],
    code: `import { FX, Crypto, Index, Bond, riskFreeRate, EconomicCalendar, VIOP } from 'borsajs';

const usd = await new FX('USD').getCurrent();
const btc = await new Crypto('BTCTRY').getCurrent();
const xu100 = await new Index('XU100').getInfo();
const rfr = await riskFreeRate();
const events = await new EconomicCalendar().thisWeek();
const futures = await new VIOP().getIndexFutures();`,
  },
];

let currentLang = 'tr';

function render() {
  const query = document.getElementById('searchInput').value.trim().toLowerCase();
  const navEl = document.getElementById('sidebarNav');
  const contentEl = document.getElementById('modulesContainer');

  const filtered = MODULES.filter((m) => {
    if (!query) return true;
    const hay = `${m.titleTr} ${m.titleEn} ${m.descTr} ${m.descEn} ${m.exports.join(' ')} ${m.code}`.toLowerCase();
    return hay.includes(query);
  });

  // Update static i18n strings
  document.querySelectorAll('[data-tr]').forEach((el) => {
    el.textContent = currentLang === 'tr' ? el.getAttribute('data-tr') : el.getAttribute('data-en');
  });
  document.getElementById('langBtn').textContent = currentLang === 'tr' ? 'EN' : 'TR';

  // Render sidebar grouped
  const groups = ['AI & LLM', 'Market Data', 'Analytics', 'Real-Time', 'Funds & Macro'];
  navEl.innerHTML = groups
    .map((g) => {
      const items = filtered.filter((m) => m.group === g);
      if (!items.length) return '';
      return `<h4>${g}</h4>` + items
        .map((m) => `<a class="nav-link" href="#${m.id}"><span>${currentLang === 'tr' ? m.titleTr : m.titleEn}</span></a>`)
        .join('');
    })
    .join('');

  // Render module cards
  if (!filtered.length) {
    contentEl.innerHTML = `<div class="section-card"><p class="section-desc">${
      currentLang === 'tr' ? 'Aramanızla eşleşen modül bulunamadı.' : 'No modules matched your search.'
    }</p></div>`;
    return;
  }

  contentEl.innerHTML = filtered
    .map((m) => {
      const title = currentLang === 'tr' ? m.titleTr : m.titleEn;
      const desc = currentLang === 'tr' ? m.descTr : m.descEn;
      const badgeCls = m.badge.includes('New') ? 'badge new' : 'badge';
      const chips = m.exports.map((e) => `<span class="chip">${e}</span>`).join('');
      return `
        <section class="section-card" id="${m.id}">
          <div class="section-header">
            <h2>${title}</h2>
            <span class="${badgeCls}">${m.badge}</span>
          </div>
          <p class="section-desc">${desc}</p>
          <div class="chips">${chips}</div>
          <div class="code-wrap">
            <button class="copy-btn" data-copy="${encodeURIComponent(m.code)}">${currentLang === 'tr' ? 'Kopyala' : 'Copy'}</button>
            <pre><code>${escapeHtml(m.code)}</code></pre>
          </div>
        </section>
      `;
    })
    .join('');

  contentEl.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = decodeURIComponent(btn.getAttribute('data-copy'));
      try {
        await navigator.clipboard.writeText(code);
        btn.textContent = currentLang === 'tr' ? 'Kopyalandı!' : 'Copied!';
        setTimeout(() => {
          btn.textContent = currentLang === 'tr' ? 'Kopyala' : 'Copy';
        }, 1500);
      } catch {
        // ignore
      }
    });
  });
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('searchInput').addEventListener('input', render);
  document.getElementById('langBtn').addEventListener('click', () => {
    currentLang = currentLang === 'tr' ? 'en' : 'tr';
    render();
  });
  document.getElementById('copyInstallBtn').addEventListener('click', async (e) => {
    try {
      await navigator.clipboard.writeText('npm install borsajs');
      e.target.textContent = '✓';
      setTimeout(() => (e.target.textContent = 'Copy'), 1500);
    } catch {
      // ignore
    }
  });
  render();
});
