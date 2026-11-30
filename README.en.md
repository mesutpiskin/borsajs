# borsajs

<p align="left">
  <a href="https://www.npmjs.com/package/borsajs"><img src="https://img.shields.io/npm/v/borsajs?color=0ea5e9&label=npm" alt="npm version" /></a>
  <a href="https://github.com/mesutpiskin/borsajs/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-10b981" alt="License" /></a>
  <img src="https://img.shields.io/badge/node-%3E%3D18.0.0-334155" alt="Node >= 18" />
  <img src="https://img.shields.io/badge/TypeScript-ESM-3178c6" alt="TypeScript ESM" />
  <a href="llms.txt"><img src="https://img.shields.io/badge/AI_Agent-llms.txt-8b5cf6" alt="llms.txt" /></a>
</p>

**[Türkçe](README.md) · [English](README.en.md) · [📚 Documentation Site](https://mesutpiskin.github.io/borsajs/) · [🤖 llms.txt](llms.txt) · [🌐 Live Demo](https://borsajs-showcase.web.app/) · [📝 Changelog](CHANGELOG.md)**

**`borsajs`** is a modern, type-safe (TypeScript/ESM) market data and quantitative analytics SDK for Turkish financial markets. It provides unified access to BIST equities, 19 technical & MetaStock indicators, a strategy backtesting engine, multi-asset portfolio management, real-time TradingView WebSocket streaming, TEFAS v2 mutual/pension funds, TCMB EVDS v3 macroeconomic series, sovereign Eurobonds, KAP disclosures, VIOP derivatives, forex, and crypto.

---

## Table of Contents

1. [Installation & Runtime Requirements](#1-installation--runtime-requirements)
2. [🤖 AI Agent & LLM Integration Guide (Ready-to-Use Prompt)](#2--ai-agent--llm-integration-guide-ready-to-use-prompt)
3. [Architecture & Module Map](#3-architecture--module-map)
4. [Quick Start](#4-quick-start)
5. [API Reference](#5-api-reference)
6. [Testing & Development](#6-testing--development)
7. [Disclaimer & License](#7-disclaimer--license)

---

## 1. Installation & Runtime Requirements

```bash
npm install borsajs
```

| Requirement | Details |
|---|---|
| **Runtime** | Node.js `>= 18.0.0` (Express, Fastify, NestJS, Next.js Route Handlers / Server Actions, Serverless Functions, CLI) |
| **Module System** | ESM (`import { ... } from 'borsajs'`) |
| **Browser Support** | **Server-side only.** Direct browser requests fail due to upstream CORS restrictions. Expose `borsajs` via your own backend API routes or serverless functions. |

---

## 2. 🤖 AI Agent & LLM Integration Guide (Ready-to-Use Prompt)

Copy and paste the system prompt below into Claude Code, Cursor, GitHub Copilot, Windsurf, Antigravity, or any LLM coding agent when building applications with `borsajs`. You can also attach [`llms.txt`](llms.txt) directly to your agent's context (`@llms.txt`).

````markdown
You are integrating `borsajs` (v0.4.0), the TypeScript/JavaScript SDK for Turkish financial markets (BIST stocks, TEFAS v2 funds, TCMB EVDS v3, VIOP, KAP, Eurobonds, Forex, Crypto, Technical Analysis, Backtesting, and Portfolio Management).

### Critical Architectural Rules
1. SERVER-SIDE ONLY: `borsajs` makes direct HTTP/WebSocket calls to Turkish financial providers (TradingView, TEFAS, TCMB, KAP, İş Yatırım, BtcTurk, Ziraat, doviz.com) that do not send browser CORS headers. Always run `borsajs` in a Node.js >= 18 environment (Next.js App Router `app/api/.../route.ts` or Server Actions, Express/Fastify/NestJS controllers, or CLI scripts). Never import `borsajs` inside client-side React/Vue components.
2. ESM IMPORTS: Use named ESM imports: `import { Ticker, Fund, Portfolio, backtest, scan } from 'borsajs';`
3. ASYNC vs SYNC: All network methods are async (`await stock.getInfo()`). Pure math/table functions (`calculateRSI(bars)`, `calculateHeikinAshi(bars)`, `withholdingTaxTable()`, `TechnicalAnalyzer`) are synchronous.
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

## 3. Architecture & Module Map

| Domain | Classes | Key Functions | Upstream Source |
|---|---|---|---|
| **Equities (BIST)** | `Ticker`, `Tickers` | `getInfo()`, `getHistory()`, `getHeikinAshi()`, `getTechnicals()`, `getTASignals()`, `getDisclosures()`, `download()` | TradingView & KAP |
| **Technical Analysis** | `TechnicalAnalyzer` | `calculateSMA`, `calculateEMA`, `calculateTilsonT3`, `calculateRSI`, `calculateMACD`, `calculateBollingerBands`, `calculateATR`, `calculateStochastic`, `calculateOBV`, `calculateVWAP`, `calculateADX`, `calculateSupertrend`, `calculateHHV`, `calculateLLV`, `calculateMOM`, `calculateROC`, `calculateWMA`, `calculateDEMA`, `calculateTEMA`, `addIndicators`, `calculateHeikinAshi` | Local Engine |
| **Backtest & Replay** | `Backtest`, `ReplaySession` | `backtest()`, `createReplay()` | TradingView / Local |
| **Portfolio** | `Portfolio` | `add()`, `getSummary()`, `setTargetWeights()`, `rebalancePlan()`, `rebalance()`, `toJSON()`, `Portfolio.fromJSON()` | Multi-Provider |
| **Real-Time Streaming** | `TradingViewStream` | `createStream()`, `subscribe()`, `subscribeChart()`, `waitForQuote()` | TradingView WS |
| **Technical Scanner** | `TechnicalScanner` | `scan('rsi < 35 and close > sma_50')`, `parseCondition()` | TradingView Scanner |
| **Fundamental Screener** | `Screener` | `screenStocks()`, `sectors()`, `stockIndices()` | İş Yatırım |
| **Symbol Search** | — | `search()`, `searchBist()`, `searchCrypto()`, `searchForex()`, `searchIndex()`, `searchViop()`, `viopContracts()` | TradingView Search |
| **Funds (TEFAS v2)** | `Fund` | `getInfo()`, `getHistory()`, `getAllocation()`, `getTaxRate()`, `searchFunds()`, `screenFunds()`, `compareFunds()`, `managementFees()` | TEFAS v2 JSON API |
| **Withholding Tax** | — | `withholdingTaxRate()`, `withholdingTaxTable()`, `classifyFundTaxCategory()` | Turkish Tax Law |
| **TCMB EVDS v3** | `EVDS`, `EVDSSeries` | `evdsCategories()`, `evdsSearch()`, `evdsDownload()`, `setEvdsKey()` | TCMB EVDS v3 |
| **Central Bank & CPI** | `TCMB`, `Inflation` | `policyRate()`, `getAllRates()`, `getRateHistory()`, `getLatest()`, `calculate()` | TCMB |
| **Fixed Income** | `Eurobond`, `Bond` | `eurobonds()`, `getHistory()`, `bonds()`, `riskFreeRate()` | Ziraat & doviz.com |
| **FX, Crypto, Index, VIOP** | `FX`, `Crypto`, `Index`, `VIOP`, `EconomicCalendar` | `getCurrent()`, `getInfo()`, `getFutures()`, `getOptions()`, `economicCalendar()` | doviz.com, BtcTurk, Paratic, İş Yatırım |

---

## 4. Quick Start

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

// 1. Stock Quote + Technicals + TradingView TA Signal
const thyao = new Ticker('THYAO');
const info = await thyao.getInfo();
const ta = await thyao.getTechnicals({ period: '6mo' });
const signals = await thyao.getTASignals('1d');
console.log(`${info.symbol}: ${info.last} TRY | RSI: ${ta.latest().rsi.toFixed(1)} | Signal: ${signals.summary.recommendation}`);

// 2. TEFAS v2 Fund Details & JSON Asset Allocation
const fund = new Fund('TTE');
const fundInfo = await fund.getInfo();
const allocation = await fund.getAllocation();
console.log(`${fundInfo.name}: ${fundInfo.price} TRY | Top Holding: ${allocation[0]?.assetName} (${allocation[0]?.weight}%)`);

// 3. Technical Stock Scanner
const matches = await scan('rsi < 40 and close > sma_50', { limit: 5 });
console.log('Scanner Matches:', matches.map((s) => s.symbol));

// 4. Macro: TCMB Policy Rate & Sovereign Eurobonds
const rate = await policyRate();
const usdBonds = await eurobonds('USD');
console.log(`Policy Rate: ${rate}% | USD Eurobonds: ${usdBonds.length}`);
```

---

## 5. API Reference

For full interactive examples and search across all modules, visit the **[Documentation Website](https://mesutpiskin.github.io/borsajs/)** or inspect [`llms.txt`](llms.txt).

---

## 6. Testing & Development

```bash
# Build TypeScript to dist/
npm run build

# Run offline unit tests (21 tests via node:test)
npm test

# Run live integration verification against upstream APIs
npm run test:live
```

---

## 7. Disclaimer & License

- **Personal & Educational Use:** `borsajs` is intended for personal and educational use only. Obtain explicit permission from upstream data providers for commercial use.
- **Not Financial Advice:** Data and indicators provided by this library do not constitute investment advice.
- **Credits:** Inspired by and ported from [saidsurucu/borsapy](https://github.com/saidsurucu/borsapy).
- **License:** [Apache 2.0](LICENSE)
