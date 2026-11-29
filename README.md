# borsajs

**[Türkçe](README.md) | [English](README.en.md) | [📚 Dokümantasyon Sitesi](https://mesutpiskin.github.io/borsajs/)**

Türkiye finansal piyasaları için kapsamlı TypeScript/JavaScript veri ve analiz kütüphanesi. BIST hisseleri, teknik analiz indikatörleri, backtest motoru, portföy yönetimi, canlı WebSocket akışı, TEFAS v2 fonları, EVDS v3, TCMB faizleri, Eurobond, döviz, kripto, KAP, VIOP ve ekonomik veriler tek çatı altında.

## Kurulum

```bash
npm install borsajs
```

## 🚀 Demo & Dokümantasyon

- **📚 Dokümantasyon & API Referansı:** [mesutpiskin.github.io/borsajs](https://mesutpiskin.github.io/borsajs/)
- **🌐 Live Demo:** [borsajs-showcase.web.app](https://borsajs-showcase.web.app/) ([Kaynak](https://github.com/mesutpiskin/borsajs-demo))
- **📝 Değişiklik Geçmişi:** [CHANGELOG.md](CHANGELOG.md)

## İçindekiler

- [Hızlı Başlangıç](#hızlı-başlangıç)
- [API Referansı](#api-referansı)
  - [Ticker (Hisse Senedi)](#ticker-hisse-senedi)
  - [Technical Analysis & Heikin Ashi](#technical-analysis--heikin-ashi)
  - [Backtest & Replay](#backtest--replay)
  - [Portfolio (Portföy Yönetimi)](#portfolio-portföy-yönetimi)
  - [TradingView Stream (Canlı Veri Akışı)](#tradingview-stream-canlı-veri-akışı)
  - [Technical Scanner (Teknik Tarayıcı)](#technical-scanner-teknik-tarayıcı)
  - [Symbol Search (Sembol Arama)](#symbol-search-sembol-arama)
  - [Fund (TEFAS v2 Yatırım & Emeklilik Fonları)](#fund-tefas-v2-yatırım--emeklilik-fonları)
  - [Withholding Tax (Fon Stopaj Oranları)](#withholding-tax-fon-stopaj-oranları)
  - [EVDS v3 (TCMB Elektronik Veri Dağıtım Sistemi)](#evds-v3-tcmb-elektronik-veri-dağıtım-sistemi)
  - [TCMB (Merkez Bankası Faiz Oranları)](#tcmb-merkez-bankası-faiz-oranları)
  - [Eurobond (Devlet Tahvilleri & Geçmiş Fiyatlar)](#eurobond-devlet-tahvilleri--geçmiş-fiyatlar)
  - [FX, Crypto, Index, Inflation, KAP, Calendar, Bond, Screener, VIOP](#diğer-piyasa-modülleri)
- [Testler](#testler)
- [Veri Kaynakları](#veri-kaynakları)
- [Önemli Uyarılar](#️-önemli-uyarılar)
- [Lisans](#lisans)

## Hızlı Başlangıç

```typescript
import {
  Ticker, FX, Crypto, Fund, Portfolio,
  backtest, scan, searchBist, policyRate, eurobonds,
} from 'borsajs';

// Hisse senedi anlık fiyat, teknik analiz & TA sinyali
const stock = new Ticker('THYAO');
const info = await stock.getInfo();
const ta = await stock.getTechnicals({ period: '6mo' });
const signals = await stock.getTASignals('1d');

// TEFAS v2 fon detay & varlık dağılımı
const fund = new Fund('TTE');
const fundInfo = await fund.getInfo();
const allocation = await fund.getAllocation();

// Teknik tarayıcı
const oversold = await scan('rsi < 35 and close > sma_50', { limit: 10 });

// TCMB politika faizi & Eurobond
const rate = await policyRate();
const usdBonds = await eurobonds('USD');
```

## API Referansı

### Ticker (Hisse Senedi)

```typescript
import { Ticker } from 'borsajs';

const stock = new Ticker('THYAO');
const info = await stock.getInfo();
const history = await stock.getHistory({ period: '3mo', interval: '1d', adjust: true });
const ha = await stock.getHeikinAshi({ period: '1mo' });
const ta = await stock.getTechnicals({ period: '6mo' });
const signals = await stock.getTASignals('1d'); // STRONG_BUY | BUY | NEUTRAL | SELL | STRONG_SELL

// KAP entegrasyonu
const disclosures = await stock.getDisclosures(5);
const calendar = await stock.getCalendar();
const details = await stock.getCompanyDetails();
```

### Technical Analysis & Heikin Ashi

19 adet standart ve MetaStock indikatörü (TradingView Wilder smoothing uyumlu):
`SMA`, `EMA`, `Tilson T3`, `RSI`, `MACD`, `Bollinger Bands`, `ATR`, `Stochastic`, `OBV`, `VWAP`, `ADX`, `Supertrend`, `HHV`, `LLV`, `MOM`, `ROC`, `WMA`, `DEMA`, `TEMA` + `Heikin Ashi`.

```typescript
import {
  Ticker, TechnicalAnalyzer, addIndicators,
  calculateRSI, calculateSupertrend, calculateTilsonT3, calculateHeikinAshi,
} from 'borsajs';

const bars = await new Ticker('THYAO').getHistory({ period: '6mo' });
const ta = new TechnicalAnalyzer(bars);

console.log(ta.latest()); // { close, sma20, ema20, rsi, macd, bbUpper, atr, adx, supertrend, ... }
const rsi = calculateRSI(bars, 14);
const st = calculateSupertrend(bars, 10, 3);
const t3 = calculateTilsonT3(bars, 5, 0.7);
const ha = calculateHeikinAshi(bars);
const enriched = addIndicators(bars, ['rsi', 'macd', 'supertrend', 'wma']);
```

### Backtest & Replay

```typescript
import { backtest, createReplay } from 'borsajs';

// Strateji Backtest Motoru
const result = await backtest(
  'THYAO',
  (_candle, position, indicators) => {
    if (indicators.rsi < 35 && position === null) return 'BUY';
    if (indicators.rsi > 70 && position === 'long') return 'SELL';
    return 'HOLD';
  },
  { period: '1y', capital: 100000, commission: 0.001, indicators: ['rsi'] }
);

console.log(result.summary());
console.log({ winRate: result.winRate, sharpe: result.sharpeRatio, maxDrawdown: result.maxDrawdownPct });

// Geçmiş Veri Replay
const session = createReplay('THYAO', { period: '3mo', speed: 0 });
for await (const candle of session.replay()) {
  console.log(`${candle.index + 1}/${candle.total}: ${candle.close}`);
}
```

### Portfolio (Portföy Yönetimi)

BIST hisseleri, döviz/emtia, kripto ve TEFAS fonlarını tek portföyde yönetin; alış tarihi, kâr/zarar, ağırlık dengeleme (rebalance) ve JSON dışa/içe aktarım destekler.

```typescript
import { Portfolio } from 'borsajs';

const portfolio = new Portfolio('XU100');
await portfolio.add('THYAO', 100, { cost: 280, purchaseDate: '2025-01-15' });
await portfolio.add('USD', 1000, { cost: 36, assetType: 'fx' });
await portfolio.add('TTE', 5000, { assetType: 'fund' });

const summary = await portfolio.getSummary();
console.log(summary.totalValue, summary.totalPnl, summary.totalPnlPct);

// Hedef ağırlıklara göre dengeleme planı
portfolio.setTargetWeights({ THYAO: 0.5, USD: 0.25, TTE: 0.25 });
const plan = await portfolio.rebalancePlan(0.02);
```

### TradingView Stream (Canlı Veri Akışı)

```typescript
import { createStream, setTradingViewAuth } from 'borsajs';

// Opsiyonel: Gerçek zamanlı (gecikmesiz) veri için TradingView oturumu
// setTradingViewAuth({ session: '...', authToken: '...' });

const stream = createStream();
await stream.connect();

stream.on('quote', (q) => console.log(q.symbol, q.last, q.changePercent));
stream.subscribe('THYAO');
stream.subscribeChart('THYAO', '1m');

const quote = await stream.waitForQuote('THYAO');
stream.disconnect();
```

### Technical Scanner (Teknik Tarayıcı)

```typescript
import { TechnicalScanner, scan } from 'borsajs';

// Hızlı tarama
const matches = await scan('rsi < 35 and close > sma_50', { interval: '1d', limit: 20 });

// Akıcı API
const results = await new TechnicalScanner()
  .setInterval('1d')
  .addCondition('rsi < 40')
  .addCondition('macd > signal')
  .sortBy('volume', 'desc')
  .setLimit(15)
  .run();
```

### Symbol Search (Sembol Arama)

```typescript
import { search, searchBist, searchCrypto, searchForex, searchIndex, searchViop, viopContracts } from 'borsajs';

const banks = await searchBist('banka', 10);
const btc = await searchCrypto('BTC', 5);
const contracts = await viopContracts('XU030');
```

### Fund (TEFAS v2 Yatırım & Emeklilik Fonları)

Yeni TEFAS v2 JSON API üzerinden yatırım (`YAT`) ve emeklilik (`EMK`) fonları, fiyat geçmişi, **JSON tabanlı varlık dağılımı**, tarama, karşılaştırma ve yönetim ücretleri:

```typescript
import { Fund, searchFunds, screenFunds, compareFunds, managementFees } from 'borsajs';

const found = await searchFunds('AK PORTFÖY', 5);
const fund = new Fund('TTE');
const info = await fund.getInfo();
const history = await fund.getHistory({ period: '3mo' });
const allocation = await fund.getAllocation(); // [{ code: 'hs', assetType: 'Hisse Senedi', assetName: 'Stocks', weight: 93.4 }, ...]
const taxRate = await fund.getTaxRate('2025-08-01');

const topFunds = await screenFunds({ fundType: 'YAT', minReturn1y: 30, limit: 10 });
const cmp = await compareFunds(['TTE', 'YAY', 'AFT']);
const fees = await managementFees('YAT');
```

### Withholding Tax (Fon Stopaj Oranları)

```typescript
import { withholdingTaxRate, withholdingTaxTable } from 'borsajs';

const rate = await withholdingTaxRate('TTE', '2025-08-01'); // 0 (Pay senedi yoğun fon)
const table = withholdingTaxTable(); // Tüm dönem ve kategoriler
```

### EVDS v3 (TCMB Elektronik Veri Dağıtım Sistemi)

```typescript
import { EVDS, evdsCategories, evdsSearch, setEvdsKey, evdsDownload } from 'borsajs';

// Katalog ve arama (API anahtarı gerektirmez)
const categories = await evdsCategories();
const searchRes = await evdsSearch('enflasyon');

// Zaman serisi verisi (https://evds3.tcmb.gov.tr -> BENİM SAYFAM ücretsiz API anahtarı)
setEvdsKey(process.env.EVDS_API_KEY!);
const usdSeries = await evdsDownload('TP.DK.USD.A', {
  start: '2025-01-01',
  end: '2025-12-31',
  frequency: 'monthly',
  aggregation: 'avg',
});
```

### TCMB (Merkez Bankası Faiz Oranları)

```typescript
import { TCMB, policyRate } from 'borsajs';

const currentPolicy = await policyRate(); // örn. 36
const tcmb = new TCMB();
const allRates = await tcmb.getAllRates();
const history = await tcmb.getRateHistory('policy');
```

### Eurobond (Devlet Tahvilleri & Geçmiş Fiyatlar)

```typescript
import { Eurobond, eurobonds } from 'borsajs';

const usdBonds = await eurobonds('USD');
const bond = new Eurobond('US900123CL22');
const detail = await bond.getInfo();
const history = await bond.getHistory({ period: '1mo' });
```

### Diğer Piyasa Modülleri

- **FX (`FX`, `fxSymbols`)**: doviz.com döviz kurları, altın ve emtialar.
- **Crypto (`Crypto`, `cryptoPairs`, `cryptoSymbols`)**: BtcTurk 170+ kripto para çifti.
- **Index (`Index`, `indices`, `indexSymbols`)**: XU100, XU030, XBANK vb. BIST endeksleri.
- **Inflation (`Inflation`)**: TCMB TÜFE verileri ve enflasyon hesaplayıcı.
- **KAP (`getKapProvider`)**: 730+ BIST şirketi, bildirimler, rapor takvimi ve kurumsal bilgiler.
- **EconomicCalendar (`EconomicCalendar`, `economicCalendar`)**: Küresel ekonomik takvim.
- **Bond (`Bond`, `bonds`, `riskFreeRate`)**: 2Y, 5Y, 10Y Türk devlet tahvili getirileri ve DCF risksiz getiri oranı.
- **Screener (`Screener`, `screenStocks`, `sectors`)**: İş Yatırım 40+ kriterli hisse tarayıcı.
- **VIOP (`VIOP`)**: Hisse, endeks, döviz, emtia vadeli işlem ve opsiyon kontratları.

## Testler

```bash
# Birim testleri (hızlı, çevrimdışı)
npm test

# Canlı API entegrasyon doğrulaması
npm run test:live

# TypeScript derleme
npm run build
```

## Veri Kaynakları

| Modül | Kaynak | Açıklama |
|-------|--------|----------|
| Ticker / Stream / Search / Scanner | [TradingView](https://www.tradingview.com/) | Hisse verisi, canlı akış, sembol arama, teknik tarayıcı |
| Fund (TEFAS v2) | [TEFAS](https://www.tefas.gov.tr/) | Yatırım & emeklilik fonları, varlık dağılımı, ücretler |
| EVDS / TCMB / Inflation | [TCMB](https://www.tcmb.gov.tr/) | EVDS v3 zaman serileri, politika faizi, TÜFE |
| Eurobond | [Ziraat Bankası](https://www.ziraatbank.com.tr/) | Türk Eurobond fiyatları, getirileri ve günlük geçmişi |
| Index | [Paratic](https://www.paratic.com/) | BIST endeksleri |
| FX / Calendar / Bond | [doviz.com](https://www.doviz.com/) | Döviz, altın, ekonomik takvim, tahvil getirileri |
| Crypto | [BtcTurk](https://www.btcturk.com/) | Kripto para verileri |
| KAP | [KAP](https://www.kap.org.tr/) | Şirket bildirimleri ve kurumsal bilgiler |
| Screener / VIOP | [İş Yatırım](https://www.isyatirim.com.tr/) | Hisse tarama ve türev kontratları |

## ⚠️ Önemli Uyarılar

- **Node.js Ortamı:** `borsajs`, Node.js backend / CLI / serverless ortamları için tasarlanmıştır. Tarayıcıdan doğrudan çağrılar veri kaynaklarının CORS kısıtlamalarına takılır.
- **Ticari Kullanım:** Yalnızca kişisel ve eğitim amaçlıdır. Ticari kullanım için ilgili veri sağlayıcılardan izin alınmalıdır.
- **Referans Proje:** Bu proje, [borsapy](https://github.com/saidsurucu/borsapy) Python kütüphanesinden ilham alınarak TypeScript'e port edilmiştir.

## Lisans

Apache 2.0 - Detaylar için [LICENSE](LICENSE) dosyasına bakınız.
