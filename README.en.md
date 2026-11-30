# borsajs

**[Türkçe](README.md) | [English](README.en.md) | [📚 Documentation Site](https://mesutpiskin.github.io/borsajs/)**

Comprehensive TypeScript/JavaScript market data and analytics library for Turkish financial markets. BIST stocks, technical analysis indicators, backtest engine, portfolio management, real-time WebSocket streaming, TEFAS v2 funds, EVDS v3, TCMB interest rates, Eurobonds, forex, crypto, KAP, VIOP, and economic data.

## Installation

```bash
npm install borsajs
```

## 🚀 Demo & Documentation

- **📚 Documentation & API Reference:** [mesutpiskin.github.io/borsajs](https://mesutpiskin.github.io/borsajs/)
- **🌐 Live Demo:** [borsajs-showcase.web.app](https://borsajs-showcase.web.app/) ([Source](https://github.com/mesutpiskin/borsajs-demo))
- **📝 Changelog:** [CHANGELOG.md](CHANGELOG.md)

## Quick Start

```typescript
import {
  Ticker, Fund, Portfolio,
  backtest, scan, searchBist, policyRate, eurobonds,
} from 'borsajs';

// Stock quote, technical indicators & TA summary signals
const stock = new Ticker('THYAO');
const info = await stock.getInfo();
const ta = await stock.getTechnicals({ period: '6mo' });
const signals = await stock.getTASignals('1d');

// TEFAS v2 fund info & JSON portfolio allocation
const fund = new Fund('TTE');
const fundInfo = await fund.getInfo();
const allocation = await fund.getAllocation();

// Technical scanner
const matches = await scan('rsi < 35 and close > sma_50', { limit: 10 });

// TCMB policy rate & Turkish Eurobonds
const rate = await policyRate();
const usdBonds = await eurobonds('USD');
```

## Key Features (v0.4.0)

| Module | Highlights |
|--------|------------|
| **Ticker** | Real-time quotes, OHLCV history (`start`/`end`, `adjust`, volume-less candles), Heikin Ashi, TechnicalAnalyzer, TradingView TA signals, KAP disclosures & calendar |
| **Technical Analysis** | 19 indicators (`SMA`, `EMA`, `Tilson T3`, `RSI`, `MACD`, `Bollinger Bands`, `ATR`, `Stochastic`, `OBV`, `VWAP`, `ADX`, `Supertrend`, `HHV`, `LLV`, `MOM`, `ROC`, `WMA`, `DEMA`, `TEMA`) + `Heikin Ashi` |
| **Backtest & Replay** | Strategy backtest engine (`Sharpe`, `Sortino`, `Profit Factor`, `Max Drawdown`, `Win Rate`, `Buy & Hold`) + `ReplaySession` async generator |
| **Portfolio** | Multi-asset tracking (BIST stocks, FX/metals, crypto, TEFAS funds), `purchaseDate`, valuation, P&L, target-weight `rebalancePlan()`/`rebalance()`, JSON import/export |
| **TradingView Stream** | Real-time WebSocket quote & OHLCV candle streaming (`TradingViewStream`, `createStream`) |
| **Technical Scanner** | `TechnicalScanner` & `scan('rsi < 35 and close > sma_50')` across Turkish/global markets |
| **Symbol Search** | `search`, `searchBist`, `searchCrypto`, `searchForex`, `searchIndex`, `searchViop`, `viopContracts` |
| **TEFAS v2 Funds** | Mutual (`YAT`) & pension (`EMK`) funds, history, JSON `getAllocation()`, `screenFunds()`, `compareFunds()`, `managementFees()` |
| **Withholding Tax** | Turkish fund stopaj rates (`withholdingTaxRate`, `withholdingTaxTable`, `Fund.getTaxRate`) |
| **EVDS v3** | TCMB Electronic Data Distribution System (`evdsCategories`, `evdsSearch`, `evdsDownload`, `EVDSSeries`) |
| **TCMB & Eurobond** | Policy/corridor/LON rates + history (`policyRate`, `TCMB.getRateHistory`), Eurobonds + daily history (`eurobonds`, `Eurobond.getHistory`) |
| **Market Data** | `FX`, `Crypto`, `Index`, `Inflation`, `KAP`, `EconomicCalendar`, `Bond`, `Screener`, `VIOP` |

## Testing

```bash
# Unit test suite (fast, offline)
npm test

# Live API integration verification
npm run test:live

# TypeScript build
npm run build
```

## ⚠️ Important Notices

- **Node.js Environment:** Designed for Node.js backend, CLI, and serverless runtimes. Direct browser usage is blocked by upstream CORS policies.
- **Commercial Use:** Intended for personal and educational use. Obtain permission from upstream data providers for commercial use.
- **Reference Project:** Inspired by and ported from [borsapy](https://github.com/saidsurucu/borsapy).

## License

Apache 2.0 - See [LICENSE](LICENSE) for details.
