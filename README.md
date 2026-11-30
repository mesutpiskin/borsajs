# borsajs

<p align="left">
  <a href="https://www.npmjs.com/package/borsajs"><img src="https://img.shields.io/npm/v/borsajs?color=0ea5e9&label=npm" alt="npm version" /></a>
  <a href="https://github.com/mesutpiskin/borsajs/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-10b981" alt="License" /></a>
  <img src="https://img.shields.io/badge/node-%3E%3D18.0.0-334155" alt="Node >= 18" />
  <img src="https://img.shields.io/badge/TypeScript-ESM-3178c6" alt="TypeScript ESM" />
  <a href="llms.txt"><img src="https://img.shields.io/badge/AI_Agent-llms.txt-8b5cf6" alt="llms.txt" /></a>
</p>

**[Türkçe](README.md) · [English](README.en.md) · [📚 Dokümantasyon Sitesi](https://mesutpiskin.github.io/borsajs/) · [🤖 llms.txt](llms.txt) · [🌐 Canlı Demo](https://borsajs-showcase.web.app/) · [📝 Changelog](CHANGELOG.md)**

**`borsajs`**, Türkiye finansal piyasaları için geliştirilmiş modern, tam tip güvenli (TypeScript/ESM) veri ve kantitatif analiz kütüphanesidir. BIST hisseleri, 19 teknik analiz ve MetaStock indikatörü, strateji backtest motoru, çoklu varlık portföy yönetimi, canlı TradingView WebSocket veri akışı, TEFAS v2 fonları, TCMB EVDS v3, Eurobond, KAP, VIOP, döviz ve kripto piyasalarını tek bir standart arayüzde sunar.

---

## İçindekiler

1. [Kurulum & Ortam Gereksinimleri](#1-kurulum--ortam-gereksinimleri)
2. [🤖 AI Agent & LLM Entegrasyon Rehberi (Hazır Prompt)](#2--ai-agent--llm-entegrasyon-rehberi-hazır-prompt)
3. [Mimari & Modül Haritası](#3-mimari--modül-haritası)
4. [Hızlı Başlangıç](#4-hızlı-başlangıç)
5. [Modül & API Referansı](#5-modül--api-referansı)
   - [5.1. Ticker (BIST Hisseleri & KAP)](#51-ticker-bist-hisseleri--kap)
   - [5.2. Teknik Analiz & Heikin Ashi](#52-teknik-analiz--heikin-ashi)
   - [5.3. Backtest & Historical Replay](#53-backtest--historical-replay)
   - [5.4. Portfolio (Çoklu Varlık Portföy Yönetimi)](#54-portfolio-çoklu-varlık-portföy-yönetimi)
   - [5.5. TradingView Stream (Canlı WebSocket)](#55-tradingview-stream-canlı-websocket)
   - [5.6. Technical Scanner & Sembol Arama](#56-technical-scanner--sembol-arama)
   - [5.7. Fund (TEFAS v2) & Fon Stopaj (Tax)](#57-fund-tefas-v2--fon-stopaj-tax)
   - [5.8. EVDS v3, TCMB Faizleri & Enflasyon](#58-evds-v3-tcmb-faizleri--enflasyon)
   - [5.9. Eurobond & TL Devlet Tahvilleri](#59-eurobond--tl-devlet-tahvilleri)
   - [5.10. FX, Crypto, Index, VIOP, Screener, Ekonomik Takvim](#510-fx-crypto-index-viop-screener-ekonomik-takvim)
6. [Hata Yönetimi & Önbellekleme (Cache)](#6-hata-yönetimi--önbellekleme-cache)
7. [Test & Geliştirme](#7-test--geliştirme)
8. [Veri Kaynakları & Yasal Uyarılar](#8-veri-kaynakları--yasal-uyarılar)

---

## 1. Kurulum & Ortam Gereksinimleri

```bash
npm install borsajs
```

| Özellik | Değer |
|---|---|
| **Çalışma Ortamı** | Node.js `>= 18.0.0` (Express, Fastify, NestJS, Next.js Route Handlers / Server Actions, Serverless, CLI) |
| **Modül Sistemi** | ESM (`import { ... } from 'borsajs'`) |
| **Tarayıcı (Browser)** | Doğrudan tarayıcıda **çalışmaz** (veri sağlayıcıların CORS politikası nedeniyle). Frontend uygulamalar için kendi backend/serverless endpoint'iniz üzerinden servis edin. |

---

## 2. 🤖 AI Agent & LLM Entegrasyon Rehberi (Hazır Prompt)

Claude Code, Cursor, GitHub Copilot, Windsurf, Antigravity veya özel LLM ajanlarınıza `borsajs` ile proje geliştirtmek için aşağıdaki hazır sistem promptunu doğrudan kopyalayıp yapıştırabilirsiniz. Ayrıca makine-okunabilir özet için repo kökündeki [`llms.txt`](llms.txt) dosyasını ajan bağlamına (`@llms.txt`) ekleyebilirsiniz.

### 📋 Kopyalanabilir AI Agent Sistem Promptu

````markdown
You are integrating `borsajs` (v0.4.0), the TypeScript/JavaScript SDK for Turkish financial markets (BIST stocks, TEFAS v2 funds, TCMB EVDS v3, VIOP, KAP, Eurobonds, Forex, Crypto, Technical Analysis, Backtesting, and Portfolio Management).

### Critical Architectural Rules
1. SERVER-SIDE ONLY: `borsajs` makes direct HTTP/WebSocket calls to Turkish financial providers (TradingView, TEFAS, TCMB, KAP, İş Yatırım, BtcTurk, Ziraat, doviz.com) that do not send browser CORS headers. Always run `borsajs` in a Node.js >= 18 environment (Next.js App Router `app/api/.../route.ts` or Server Actions, Express/Fastify/NestJS controllers, or CLI scripts). Never import `borsajs` inside client-side React/Vue components.
2. ESM IMPORTS: Use named ESM imports: `import { Ticker, Fund, Portfolio, backtest, scan } from 'borsajs';`
3. ASYNC vs SYNC: All network methods are async (`await stock.getInfo()`). Pure math/table functions (`calculateRSI(bars)`, `calculateHeikinAshi(bars)`, `withholdingTaxTable()`, ` TechnicalAnalyzer`) are synchronous.
4. ERROR HANDLING: Wrap network calls in `try / catch` and handle `BorsajsError`, `APIError`, `DataNotAvailableError`, `TickerNotFoundError`, and `RateLimitError`.

### Essential API Cheat Sheet
- **BIST Stock Quote, History, TA & KAP:**
  ```ts
  import { Ticker } from 'borsajs';
  const stock = new Ticker('THYAO');
  const quote = await stock.getInfo(); // { symbol, last, change, changePercent, open, high, low, volume, bid, ask, ... }
  const bars = await stock.getHistory({ period: '6mo', interval: '1d', adjust: true }); // TradingViewBar[]
  const haBars = await stock.getHeikinAshi({ period: '1mo' });
  const ta = await stock.getTechnicals({ period: '6mo' }); // TechnicalAnalyzer -> ta.latest(), ta.rsi(14), ta.supertrend()
  const signals = await stock.getTASignals('1d'); // { summary: { recommendation: 'BUY'|'SELL'|..., buy, sell }, oscillators, movingAverages }
  const kapNews = await stock.getDisclosures(10);
  ```
- **Technical Scanner & Multi-Market Symbol Search:**
  ```ts
  import { scan, TechnicalScanner, searchBist, searchCrypto, viopContracts } from 'borsajs';
  const matches = await scan('rsi < 35 and close > sma_50', { interval: '1d', limit: 20 });
  const symbols = await searchBist('banka', 10);
  const futures = await viopContracts('XU030');
  ```
- **Real-Time WebSocket Stream:**
  ```ts
  import { createStream } from 'borsajs';
  const stream = createStream({ autoReconnect: true });
  await stream.connect();
  stream.subscribe('THYAO');
  stream.on('quote', (q) => console.log(q.symbol, q.last));
  const firstQuote = await stream.waitForQuote('THYAO', 8000);
  stream.disconnect();
  ```
- **Strategy Backtesting & Replay:**
  ```ts
  import { backtest, createReplay } from 'borsajs';
  const result = await backtest(
    'THYAO',
    (_candle, pos, ind) => (ind.rsi < 35 && !pos ? 'BUY' : ind.rsi > 70 && pos === 'long' ? 'SELL' : 'HOLD'),
    { period: '1y', capital: 100000, commission: 0.001, indicators: ['rsi'] }
  );
  // result: { finalEquity, netProfitPct, winRate, profitFactor, maxDrawdownPct, sharpeRatio, sortinoRatio, trades, summary() }
  ```
- **Multi-Asset Portfolio & Rebalancing:**
  ```ts
  import { Portfolio } from 'borsajs';
  const p = new Portfolio('XU100');
  await p.add('THYAO', 100, { cost: 280, purchaseDate: '2025-01-15' });
  await p.add('USD', 1000, { cost: 36, assetType: 'fx' });
  await p.add('TTE', 5000, { assetType: 'fund' });
  const summary = await p.getSummary(); // { totalValue, totalCost, totalPnl, totalPnlPct, holdings }
  p.setTargetWeights({ THYAO: 0.5, USD: 0.25, TTE: 0.25 });
  const plan = await p.rebalancePlan(0.02);
  ```
- **TEFAS v2 Funds & Withholding Tax (Stopaj):**
  ```ts
  import { Fund, searchFunds, screenFunds, compareFunds, managementFees, withholdingTaxRate } from 'borsajs';
  const fund = new Fund('TTE'); // auto-detects YAT (mutual) vs EMK (pension)
  const info = await fund.getInfo();
  const alloc = await fund.getAllocation(); // JSON asset breakdown [{ code, assetType, assetName, weight }]
  const tax = await fund.getTaxRate('2025-08-01');
  const topFunds = await screenFunds({ fundType: 'YAT', minReturn1y: 30, limit: 10 });
  ```
- **Macro, TCMB, EVDS v3, Bonds & Eurobonds:**
  ```ts
  import { policyRate, TCMB, eurobonds, Eurobond, bonds, riskFreeRate, Inflation, evdsCategories, evdsSearch, setEvdsKey, evdsDownload } from 'borsajs';
  const rate = await policyRate();
  const usdEurobonds = await eurobonds('USD');
  const ebHistory = await new Eurobond('US900123CL22').getHistory({ period: '1mo' });
  const rfr = await riskFreeRate(); // 10Y TL bond yield as decimal for DCF
  const cats = await evdsCategories(); // anonymous EVDS v3 catalogue
  // For EVDS time-series: setEvdsKey(process.env.EVDS_API_KEY!); await evdsDownload('TP.DK.USD.A', { start: '2025-01-01', frequency: 'monthly' });
  ```
````

---

## 3. Mimari & Modül Haritası

| Kategori | Modül / Sınıf | Ana Fonksiyonlar | Veri Kaynağı |
|---|---|---|---|
| **Hisse Senedi** | `Ticker`, `Tickers` | `getInfo()`, `getHistory()`, `getHeikinAshi()`, `getTechnicals()`, `getTASignals()`, `getDisclosures()`, `download()` | TradingView & KAP |
| **Teknik Analiz** | `TechnicalAnalyzer` | `calculateSMA`, `calculateEMA`, `calculateTilsonT3`, `calculateRSI`, `calculateMACD`, `calculateBollingerBands`, `calculateATR`, `calculateStochastic`, `calculateOBV`, `calculateVWAP`, `calculateADX`, `calculateSupertrend`, `calculateHHV`, `calculateLLV`, `calculateMOM`, `calculateROC`, `calculateWMA`, `calculateDEMA`, `calculateTEMA`, `addIndicators`, `calculateHeikinAshi` | Yerel Hesaplama |
| **Strateji & Simülasyon** | `Backtest`, `ReplaySession` | `backtest()`, `createReplay()` | TradingView / Yerel |
| **Portföy Yönetimi** | `Portfolio` | `add()`, `getSummary()`, `setTargetWeights()`, `rebalancePlan()`, `rebalance()`, `toJSON()`, `Portfolio.fromJSON()` | Çoklu Kaynak |
| **Canlı Veri Akışı** | `TradingViewStream` | `createStream()`, `subscribe()`, `subscribeChart()`, `waitForQuote()` | TradingView WS |
| **Teknik Tarayıcı** | `TechnicalScanner` | `scan('rsi < 35 and close > sma_50')`, `parseCondition()` | TradingView Scanner |
| **Temel Tarayıcı** | `Screener` | `screenStocks()`, `sectors()`, `stockIndices()` | İş Yatırım |
| **Sembol Arama** | — | `search()`, `searchBist()`, `searchCrypto()`, `searchForex()`, `searchIndex()`, `searchViop()`, `viopContracts()` | TradingView Search |
| **Yatırım & BES Fonları** | `Fund` | `getInfo()`, `getHistory()`, `getAllocation()`, `getTaxRate()`, `searchFunds()`, `screenFunds()`, `compareFunds()`, `managementFees()` | TEFAS v2 JSON API |
| **Fon Stopaj (Vergi)** | — | `withholdingTaxRate()`, `withholdingTaxTable()`, `classifyFundTaxCategory()` | GVK Geçici 67. Madde |
| **Makro & TCMB EVDS** | `EVDS`, `EVDSSeries` | `evdsCategories()`, `evdsSearch()`, `evdsDownload()`, `setEvdsKey()` | TCMB EVDS v3 |
| **Merkez Bankası & TÜFE** | `TCMB`, `Inflation` | `policyRate()`, `getAllRates()`, `getRateHistory()`, `getLatest()`, `calculate()` | TCMB |
| **Sabit Getirili Menkul** | `Eurobond`, `Bond` | `eurobonds()`, `getHistory()`, `bonds()`, `riskFreeRate()` | Ziraat & doviz.com |
| **Döviz, Kripto, Endeks, Türev** | `FX`, `Crypto`, `Index`, `VIOP`, `EconomicCalendar` | `getCurrent()`, `getInfo()`, `getFutures()`, `getOptions()`, `economicCalendar()` | doviz.com, BtcTurk, Paratic, İş Yatırım |

---

## 4. Hızlı Başlangıç

```typescript
import {
  Ticker,
  Fund,
  Portfolio,
  backtest,
  scan,
  policyRate,
  eurobonds,
} from 'borsajs';

// 1. Hisse Senedi + Teknik Analiz + TradingView Sinyal Özeti
const thyao = new Ticker('THYAO');
const info = await thyao.getInfo();
const ta = await thyao.getTechnicals({ period: '6mo' });
const signals = await thyao.getTASignals('1d');
console.log(`${info.symbol}: ${info.last} TL | RSI: ${ta.latest().rsi.toFixed(1)} | Sinyal: ${signals.summary.recommendation}`);

// 2. TEFAS v2 Fon Detayı & JSON Varlık Dağılımı
const fund = new Fund('TTE');
const fundInfo = await fund.getInfo();
const allocation = await fund.getAllocation();
console.log(`${fundInfo.name}: ${fundInfo.price} TL | En Büyük Pay: ${allocation[0]?.assetType} (%${allocation[0]?.weight})`);

// 3. Teknik Koşullarla BIST Taraması
const oversold = await scan('rsi < 40 and close > sma_50', { limit: 5 });
console.log('Tarama Sonucu:', oversold.map((s) => s.symbol));

// 4. Makro: TCMB Politika Faizi & USD Eurobondlar
const rate = await policyRate();
const usdBonds = await eurobonds('USD');
console.log(`Politika Faizi: %${rate} | USD Eurobond Sayısı: ${usdBonds.length}`);
```

---

## 5. Modül & API Referansı

### 5.1. Ticker (BIST Hisseleri & KAP)

```typescript
import { Ticker, download } from 'borsajs';

const stock = new Ticker('THYAO');

// Anlık fiyat ve derinlik özeti
const quote = await stock.getInfo();

// Geçmiş OHLCV mumları (period: '1d'..'10y'|'ytd'|'max', interval: '1m'..'1mo')
const bars = await stock.getHistory({
  period: '3mo',
  interval: '1d',
  adjust: true, // Bölünme düzeltmeli fiyatlar
});

// Heikin Ashi mumları
const haBars = await stock.getHeikinAshi({ period: '1mo' });

// KAP bildirimleri, beklenen finansal rapor takvimi ve şirket profili
const disclosures = await stock.getDisclosures(5);
const calendar = await stock.getCalendar();
const details = await stock.getCompanyDetails();

// Çoklu hisse indirme
const multi = await download(['THYAO', 'ASELS', 'GARAN'], { period: '1mo' });
```

### 5.2. Teknik Analiz & Heikin Ashi

TradingView (Wilder smoothing) uyumlu **19 indikatör** hem `TechnicalAnalyzer` sınıfıyla hem de saf (pure) fonksiyonlarla kullanılabilir:

```typescript
import {
  TechnicalAnalyzer,
  addIndicators,
  calculateRSI,
  calculateMACD,
  calculateSupertrend,
  calculateTilsonT3,
  calculateHeikinAshi,
} from 'borsajs';

const ta = new TechnicalAnalyzer(bars);

// Son mumdaki tüm temel indikatörlerin özeti
const latest = ta.latest();
// -> { close, sma20, ema20, rsi, macd, macdSignal, macdHistogram, bbUpper, bbMiddle, bbLower, atr, adx, supertrend, supertrendDirection }

// Tekil seriler
const rsi14 = calculateRSI(bars, 14);
const st = calculateSupertrend(bars, 10, 3.0);
const t3 = calculateTilsonT3(bars, 5, 0.7);
const ha = calculateHeikinAshi(bars);

// Bar dizisine indikatör alanlarını doğrudan ekleme
const enriched = addIndicators(bars, ['sma', 'ema', 'rsi', 'macd', 'bb', 'atr', 'supertrend', 't3', 'wma']);
```

**Desteklenen İndikatörler:**
- **Trend & Hareketli Ortalamalar:** `SMA`, `EMA`, `WMA`, `DEMA`, `TEMA`, `Tilson T3`, `Supertrend`, `ADX`, `VWAP`
- **Momentum & Osilatörler:** `RSI`, `MACD`, `Stochastic (%K/%D)`, `MOM (Momentum)`, `ROC (Rate of Change)`
- **Volatilite, Hacim & Kanal:** `Bollinger Bands`, `ATR`, `OBV`, `HHV (Highest High)`, `LLV (Lowest Low)`

### 5.3. Backtest & Historical Replay

```typescript
import { backtest, createReplay } from 'borsajs';

const result = await backtest(
  'THYAO',
  (candle, position, ind) => {
    if (ind.rsi < 35 && position === null) return 'BUY';
    if (ind.rsi > 70 && position === 'long') return 'SELL';
    return 'HOLD';
  },
  {
    period: '1y',
    interval: '1d',
    capital: 100_000,
    commission: 0.001, // Binde 1 komisyon
    indicators: ['rsi', 'sma'],
  }
);

console.log(result.summary());
console.log({
  netProfitPct: result.netProfitPct,
  buyHoldReturnPct: result.buyHoldReturnPct,
  winRate: result.winRate,
  profitFactor: result.profitFactor,
  maxDrawdownPct: result.maxDrawdownPct,
  sharpeRatio: result.sharpeRatio,
  sortinoRatio: result.sortinoRatio,
});

// Mum-mum geçmiş simülasyon (AsyncGenerator)
const replay = createReplay('THYAO', { period: '3mo', speed: 0 });
for await (const candle of replay.replay()) {
  // candle.index, candle.total, candle.progress, candle.close
}
```

### 5.4. Portfolio (Çoklu Varlık Portföy Yönetimi)

```typescript
import { Portfolio } from 'borsajs';

const portfolio = new Portfolio('XU100');

await portfolio.add('THYAO', 100, { cost: 280, purchaseDate: '2025-01-15' });
await portfolio.add('gram-altin', 15, { cost: 3100, assetType: 'fx' });
await portfolio.add('BTCTRY', 0.05, { assetType: 'crypto' });
await portfolio.add('TTE', 5000, { assetType: 'fund' });

const summary = await portfolio.getSummary();
// -> { totalValue, totalCost, totalPnl, totalPnlPct, holdings }

// Hedef ağırlık tanımlama ve dengeleme (rebalance)
portfolio.setTargetWeights({ THYAO: 0.4, 'gram-altin': 0.25, BTCTRY: 0.15, TTE: 0.2 });
const actions = await portfolio.rebalancePlan(0.02); // %2 sapma eşiği
```

### 5.5. TradingView Stream (Canlı WebSocket)

```typescript
import { createStream, setTradingViewAuth } from 'borsajs';

// Opsiyonel: Gecikmesiz veri için TradingView oturum bilgisi
// setTradingViewAuth({ session: '...', authToken: '...' });

const stream = createStream({ autoReconnect: true });
await stream.connect();

stream.on('quote', (q) => console.log(`${q.symbol}: ${q.last} (${q.changePercent}%)`));
stream.on('candle', ({ key, bar }) => console.log(`Mum [${key}]:`, bar.close));

stream.subscribe('THYAO');
stream.subscribeChart('THYAO', '1m');

const quote = await stream.waitForQuote('THYAO', 8000);
stream.disconnect();
```

### 5.6. Technical Scanner & Sembol Arama

```typescript
import { scan, TechnicalScanner, searchBist, searchCrypto, viopContracts } from 'borsajs';

// Çoklu teknik koşulla tarama
const hits = await scan('rsi < 35 and close > sma_50', {
  interval: '1d',
  limit: 15,
  sortBy: 'volume',
  sortOrder: 'desc',
});

// Fluent Builder API
const customHits = await new TechnicalScanner()
  .setInterval('4h')
  .addCondition('rsi < 40')
  .addCondition('macd > signal')
  .setLimit(10)
  .run();

// Piyasalar arası sembol arama
const bistBanks = await searchBist('banka', 10);
const btcPairs = await searchCrypto('BTC', 10);
const xu030Futures = await viopContracts('XU030');
```

### 5.7. Fund (TEFAS v2) & Fon Stopaj (Tax)

```typescript
import {
  Fund,
  searchFunds,
  screenFunds,
  compareFunds,
  managementFees,
  withholdingTaxRate,
  withholdingTaxTable,
} from 'borsajs';

// Yatırım (YAT) ve Emeklilik (EMK) fonları otomatik algılanır
const fund = new Fund('TTE');
const detail = await fund.getInfo();
const history = await fund.getHistory({ period: '3mo' });

// TEFAS v2 JSON Varlık Dağılımı (tarayıcı/otomasyon gerektirmez)
const allocation = await fund.getAllocation();
// -> [{ date: '2026-11-27', code: 'hs', assetType: 'Hisse Senedi', assetName: 'Stocks', weight: 93.4 }, ...]

// Fon tarama, karşılaştırma ve yönetim ücretleri
const topFunds = await screenFunds({ fundType: 'YAT', minReturn1y: 30, limit: 10 });
const comparison = await compareFunds(['TTE', 'YAY', 'AFT']);
const fees = await managementFees('YAT');

// Stopaj oranı sorgulama (GVK Geçici 67. Madde dönem ve kategori tablosu)
const taxRate = await withholdingTaxRate('TTE', '2025-08-01'); // 0 (%0 - Hisse Senedi Yoğun)
const fullTaxTable = withholdingTaxTable();
```

### 5.8. EVDS v3, TCMB Faizleri & Enflasyon

```typescript
import {
  evdsCategories,
  evdsSearch,
  setEvdsKey,
  evdsDownload,
  TCMB,
  policyRate,
  Inflation,
} from 'borsajs';

// 1. TCMB Politika ve Koridor Faizleri
const currentPolicy = await policyRate();
const tcmb = new TCMB();
const allRates = await tcmb.getAllRates();
const rateHistory = await tcmb.getRateHistory('policy');

// 2. TCMB Enflasyon (TÜFE)
const inf = new Inflation();
const latestCpi = await inf.getLatest();
const adjusted = await inf.calculate(100_000, '2020-01', '2025-01');

// 3. TCMB EVDS v3 (Katalog & Arama API anahtarı gerektirmez)
const categories = await evdsCategories();
const searchRes = await evdsSearch('döviz kuru');

// EVDS Zaman Serisi İndirme (https://evds3.tcmb.gov.tr -> BENİM SAYFAM ücretsiz API anahtarı)
setEvdsKey(process.env.EVDS_API_KEY!);
const usdObservations = await evdsDownload('TP.DK.USD.A', {
  start: '2025-01-01',
  end: '2025-12-31',
  frequency: 'monthly',
  aggregation: 'avg',
});
```

### 5.9. Eurobond & TL Devlet Tahvilleri

```typescript
import { Eurobond, eurobonds, Bond, bonds, riskFreeRate } from 'borsajs';

// Türk Eurobondları (USD / EUR) + Günlük Geçmiş Fiyatlar
const usdList = await eurobonds('USD');
const eb = new Eurobond('US900123CL22');
const ebInfo = await eb.getInfo();
const ebHistory = await eb.getHistory({ period: '1mo' });

// TL Devlet Tahvilleri (2Y, 5Y, 10Y) & İNA (DCF) Risksiz Getiri Oranı
const allTlBonds = await bonds();
const rfr = await riskFreeRate(); // örn. 0.2905
```

### 5.10. FX, Crypto, Index, VIOP, Screener, Ekonomik Takvim

```typescript
import {
  FX,
  Crypto,
  Index,
  VIOP,
  Screener,
  screenStocks,
  EconomicCalendar,
} from 'borsajs';

const usd = await new FX('USD').getCurrent();
const gold = await new FX('gram-altin').getCurrent();
const btc = await new Crypto('BTCTRY').getCurrent();
const xu100 = await new Index('XU100').getInfo();

// VIOP Vadeli İşlem & Opsiyon Kontratları
const viop = new VIOP();
const stockFutures = await viop.getStockFutures();
const thyaoContracts = await viop.getBySymbol('THYAO');

// İş Yatırım Temel Analiz Hisse Tarayıcı (40+ kriter & hazır şablonlar)
const highDiv = await screenStocks({ template: 'high_dividend', peMax: 12 });

// Ekonomik Takvim
const cal = new EconomicCalendar();
const highImpactEvents = await cal.highImportance({ period: '1w' });
```

---

## 6. Hata Yönetimi & Önbellekleme (Cache)

```typescript
import {
  Ticker,
  BorsajsError,
  APIError,
  DataNotAvailableError,
  getCache,
} from 'borsajs';

try {
  const info = await new Ticker('THYAO').getInfo();
} catch (err) {
  if (err instanceof DataNotAvailableError) {
    console.warn('İstenen tarih aralığında veri bulunamadı:', err.message);
  } else if (err instanceof APIError) {
    console.error('Veri sağlayıcı hatası:', err.message);
  } else if (err instanceof BorsajsError) {
    console.error('borsajs hatası:', err.message);
  }
}

// Bellek içi TTL önbelleğini temizleme
getCache().clear();
```

---

## 7. Test & Geliştirme

```bash
# TypeScript derleme (dist/)
npm run build

# Birim testleri (Node.js native test runner, çevrimdışı)
npm test

# Canlı veri sağlayıcı entegrasyon doğrulaması
npm run test:live
```

---

## 8. Veri Kaynakları & Yasal Uyarılar

- **Ticari Kullanım:** `borsajs` yalnızca kişisel, akademik ve eğitim amaçlı geliştirilmiştir. Ticari kullanım için ilgili veri sağlayıcılarından (TradingView, TEFAS, TCMB, KAP, Borsa İstanbul, İş Yatırım, Ziraat Bankası, BtcTurk, doviz.com, Paratic) açık izin alınmalıdır.
- **Yatırım Tavsiyesi Değildir:** Kütüphanenin sağladığı veriler ve teknik analiz çıktıları yatırım danışmanlığı kapsamında değildir.
- **Referans Proje:** [saidsurucu/borsapy](https://github.com/saidsurucu/borsapy) Python kütüphanesinden ilham alınarak TypeScript/Node.js ekosistemine uyarlanmıştır.
- **Lisans:** [Apache 2.0](LICENSE)
