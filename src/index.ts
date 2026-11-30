/**
 * borsajs - Turkish Financial Markets Data Library
 */

export { Ticker } from './ticker.js';
export type { TickerInfo, HistoryOptions as TickerHistoryOptions } from './ticker.js';

export { Tickers, download } from './multi.js';
export type { DownloadOptions, MultiTickerData } from './multi.js';

export { FX } from './fx.js';

export { Crypto, cryptoPairs } from './crypto.js';

export { Fund, searchFunds, screenFunds, compareFunds, managementFees } from './fund.js';
export type {
    FundPerformance,
    FundInfo,
    FundHistoryData,
    SearchResult,
    FundAllocationItem,
    FundAllocationOptions,
    ScreenFundsOptions,
    ScreenedFund,
    FundComparisonResult,
    ManagementFeeEntry,
    FundClass,
} from './fund.js';

export { Index, indices, index, INDICES } from './index-class.js';
export type { IndexInfo } from './index-class.js';

export { Inflation } from './inflation.js';

export { VIOP } from './viop.js';

export { EconomicCalendar, economicCalendar } from './calendar.js';
export type { EconomicEvent } from './calendar.js';

export { Bond, bonds, riskFreeRate } from './bond.js';
export type { BondData } from './bond.js';

export { Screener, screenStocks, sectors, stockIndices } from './screener.js';
export type { ScreenerResult, SectorInfo, StockIndexInfo } from './screener.js';

export { symbols, searchSymbols, cryptoSymbols, fxSymbols, indexSymbols } from './market.js';
export type { FXSymbol, IndexSymbol, StockSymbol, Company } from './market.js';

export {
    BorsajsError,
    TickerNotFoundError,
    DataNotAvailableError,
    APIError,
    AuthenticationError,
    RateLimitError,
    InvalidPeriodError,
    InvalidIntervalError,
} from './exceptions.js';

export { Cache, TTL, getCache } from './cache.js';

export type { OHLCVData, HistoryOptions } from './providers/paratic.js';
export type { TickerData } from './providers/btcturk.js';
export type { FXCurrentData, FXHistoryData } from './providers/dovizcom.js';
export type { InflationLatest, InflationData, InflationCalculation } from './providers/tcmb.js';
export type { ContractData, Disclosure, CalendarEvent, CompanyDetails } from './providers/kap.js';
export { getKapProvider, getViopProvider, KapProvider, ViopProvider } from './providers/kap.js';

// TCMB interest rates
export { TCMB, policyRate } from './tcmb.js';
export type {
    TCMBPolicyRate,
    TCMBCorridorRate,
    TCMBAllRateEntry,
    TCMBRateEntry,
    TCMBRateType,
} from './tcmb.js';

// Eurobonds (Ziraat Bank)
export { Eurobond, eurobonds } from './eurobond.js';
export type {
    EurobondData,
    EurobondHistoryEntry,
    EurobondHistoryOptions,
} from './eurobond.js';

// TradingView quotes, history & auth
export {
    setTradingViewAuth,
    getTradingViewAuth,
    clearTradingViewAuth,
} from './providers/tradingview.js';
export type {
    TradingViewQuote,
    TradingViewBar,
    TradingViewAuth,
} from './providers/tradingview.js';

// TradingView real-time streaming
export { TradingViewStream, createStream } from './stream.js';
export type { StreamOptions } from './stream.js';

// Multi-market symbol search
export {
    search,
    searchBist,
    searchCrypto,
    searchForex,
    searchIndex,
    searchViop,
    viopContracts,
} from './search.js';
export type { SymbolSearchResult, SymbolSearchOptions } from './search.js';

// Technical Scanner & TA Signals
export { TechnicalScanner, scan, parseCondition } from './scanner.js';
export type { ScanResult, ScanOptions } from './scanner.js';
export type {
    TASignalsResult,
    TASignalGroup,
    SignalRecommendation,
    ScannerFilter,
} from './providers/tradingview-scanner.js';

// Technical Analysis & MetaStock Indicators
export {
    TechnicalAnalyzer,
    addIndicators,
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
} from './technical.js';
export type {
    PriceField,
    MACDPoint,
    BollingerBandPoint,
    StochasticPoint,
    SupertrendPoint,
    EnrichedBar,
} from './technical.js';

// Alternative Charts (Heikin Ashi)
export { calculateHeikinAshi } from './charts.js';
export type { OHLCBar, HeikinAshiBar } from './charts.js';

// Historical Replay
export { ReplaySession, createReplay } from './replay.js';
export type { ReplayOptions, ReplayCandle } from './replay.js';

// Backtest Engine
export { Backtest, BacktestResult, Trade, backtest } from './backtest.js';
export type {
    Signal,
    Position,
    StrategyFunc,
    TradeData,
    BacktestOptions,
} from './backtest.js';

// Portfolio Management
export { Portfolio, detectAssetType } from './portfolio.js';
export type {
    AssetType,
    Holding,
    HoldingValuation,
    RebalanceAction,
    PortfolioSummary,
    AddHoldingOptions,
    PriceResolver,
} from './portfolio.js';

// Withholding Tax (Stopaj)
export {
    withholdingTaxRate,
    withholdingTaxTable,
    classifyFundTaxCategory,
    getWithholdingTaxRate,
    TAX_CAT_VARIABLE,
    TAX_CAT_EQUITY_HEAVY,
    TAX_CAT_OTHER,
    TAX_CAT_GSYF_GYF_LONG,
    TAX_CAT_GSYF_GYF_SHORT,
} from './tax.js';
export type { TaxCategory, WithholdingTaxTableRow } from './tax.js';

// EVDS (TCMB Elektronik Veri Dağıtım Sistemi v3)
export {
    EVDS,
    EVDSSeries,
    evdsCategories,
    evdsSearch,
    evdsSeries,
    evdsDownload,
    setEvdsKey,
    clearEvdsKey,
    getEvdsKey,
    EVDS_FREQUENCY,
    EVDS_FORMULA,
} from './evds.js';
export type {
    EVDSCategory,
    EVDSDataGroup,
    EVDSSeriesMeta,
    EVDSObservation,
    EVDSFetchOptions,
} from './evds.js';

export const VERSION = '0.4.0';
