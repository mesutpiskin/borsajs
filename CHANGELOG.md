# Changelog

All notable changes to `borsajs` are documented in this file.

## [0.4.0] - 2026-11-29

Ported features and fixes from `borsapy` v0.4.0 – v0.11.0:

### Added
- **Technical Analysis & MetaStock Indicators (`src/technical.ts`)**: `TechnicalAnalyzer`, `addIndicators`, `calculateSMA`, `calculateEMA`, `calculateTilsonT3`, `calculateRSI`, `calculateMACD`, `calculateBollingerBands`, `calculateATR`, `calculateStochastic`, `calculateOBV`, `calculateVWAP`, `calculateADX`, `calculateSupertrend`, `calculateHHV`, `calculateLLV`, `calculateMOM`, `calculateROC`, `calculateWMA`, `calculateDEMA`, `calculateTEMA`.
- **Heikin Ashi Charts (`src/charts.ts`)**: `calculateHeikinAshi` and `Ticker.getHeikinAshi()`.
- **Backtest Engine (`src/backtest.ts`)**: `Backtest`, `BacktestResult`, `Trade`, `backtest()` with Sharpe, Sortino, Profit Factor, Max Drawdown, Win Rate, and Buy & Hold comparison.
- **Historical Replay (`src/replay.ts`)**: `ReplaySession` and `createReplay()` async generator for bar-by-bar simulation.
- **Portfolio Management (`src/portfolio.ts`)**: Multi-asset `Portfolio` (stocks, FX/metals, crypto, TEFAS funds) with `purchaseDate`, valuation, P&L, `rebalancePlan()`, `rebalance()`, and JSON serialization.
- **Withholding Tax / Stopaj (`src/tax.ts`)**: `withholdingTaxRate()`, `withholdingTaxTable()`, `classifyFundTaxCategory()`, `getWithholdingTaxRate()`, and `Fund.getTaxRate()`.
- **EVDS v3 (`src/evds.ts`, `src/providers/evds.ts`)**: TCMB Electronic Data Distribution System (`EVDS`, `EVDSSeries`, `evdsCategories`, `evdsSearch`, `evdsSeries`, `evdsDownload`, `setEvdsKey`, `getEvdsKey`, `clearEvdsKey`).
- **Symbol Search (`src/search.ts`, `src/providers/tradingview-search.ts`)**: `search`, `searchBist`, `searchCrypto`, `searchForex`, `searchIndex`, `searchViop`, `viopContracts`.
- **Technical Scanner & TA Signals (`src/scanner.ts`, `src/providers/tradingview-scanner.ts`)**: `TechnicalScanner`, `scan()`, `Ticker.getTASignals()`.
- **TradingView Real-Time Stream (`src/stream.ts`)**: `TradingViewStream`, `createStream()` with live quote & candle WebSocket streaming and heartbeat handling.
- **TradingView Auth Helpers**: `setTradingViewAuth`, `getTradingViewAuth`, `clearTradingViewAuth`.
- **Eurobond History**: `Eurobond.getHistory()` and `eurobonds()` convenience helper.
- **TCMB History & Helper**: `TCMB.getRateHistory()` and `policyRate()` convenience helper.
- **Automated Unit Test Suite (`test/unit.test.ts`)**: 21 unit tests using `node:test` + live integration suite (`npm run test:live`).
- **Documentation Website (`docs/`)**: Searchable static API documentation site with GitHub Pages deployment workflow.

### Fixed & Changed
- **TEFAS v2 Migration (`src/providers/tefas.ts`, `src/fund.ts`)**: Migrated to the redesigned `/api/funds/*` JSON API including JSON portfolio allocation (`getAllocation`), EMK pension fund support, `screenFunds()`, `compareFunds()`, and `managementFees()`.
- **TCMB Rates (`src/providers/tcmb-rates.ts`)**: Fixed table sorting so `getPolicyRate()`, `getOvernightRates()`, and `getLateLiquidityRates()` always return the latest rate instead of the oldest historical row.
- **Ziraat Eurobond (`src/providers/ziraat-eurobond.ts`)**: Added weekend/holiday 7-day lookback so yields/prices are non-zero on non-trading days.
- **TradingView History (`src/providers/tradingview.ts`)**: Accept volume-less candles (`v.length >= 5`, fixing indices such as `XGIDA`), added `start`/`end` date filtering and `adjust` option.

## [0.3.0] - 2026-01-17
- Added TradingView WebSocket provider, TCMB interest rates, and Ziraat Eurobond support.
