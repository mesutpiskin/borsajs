/**
 * Multi-asset Portfolio management for borsajs.
 * Supports stocks (Ticker), FX/metals (FX), crypto (Crypto), and mutual funds (Fund),
 * with purchase date tracking, valuation, P&L, rebalancing, and serialization.
 */
import { Ticker } from './ticker.js';
import { FX } from './fx.js';
import { Crypto } from './crypto.js';
import { Fund } from './fund.js';

export type AssetType = 'stock' | 'fx' | 'crypto' | 'fund';

export interface Holding {
    symbol: string;
    shares: number;
    costPerShare: number;
    assetType: AssetType;
    purchaseDate: string; // YYYY-MM-DD
}

export interface HoldingValuation extends Holding {
    currentPrice: number;
    value: number;
    cost: number;
    pnl: number;
    pnlPct: number;
    weight: number;
}

export interface RebalanceAction {
    symbol: string;
    currentWeight: number;
    targetWeight: number;
    drift: number;
    currentValue: number;
    targetValue: number;
    deltaValue: number;
    deltaShares: number;
    action: 'BUY' | 'SELL' | 'HOLD';
}

export interface PortfolioSummary {
    totalValue: number;
    totalCost: number;
    totalPnl: number;
    totalPnlPct: number;
    holdings: HoldingValuation[];
}

export interface AddHoldingOptions {
    cost?: number;
    assetType?: AssetType;
    purchaseDate?: Date | string;
}

const FX_CURRENCIES = new Set([
    'USD', 'EUR', 'GBP', 'CHF', 'CAD', 'AUD', 'JPY', 'NZD', 'SGD', 'HKD', 'TWD',
    'DKK', 'SEK', 'NOK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'HRK', 'RSD', 'BAM',
    'MKD', 'ALL', 'MDL', 'UAH', 'ISK', 'AED', 'SAR', 'QAR', 'KWD', 'BHD', 'OMR',
    'JOD', 'IQD', 'EGP', 'MAD', 'ZAR', 'ILS', 'CNY', 'INR', 'PKR', 'IDR', 'MYR',
    'THB', 'PHP', 'KRW', 'KZT', 'AZN', 'GEL', 'MXN', 'BRL', 'ARS', 'CLP', 'COP',
    'PEN', 'RUB', 'DVZSP1',
]);

const FX_METALS = new Set([
    'gram-altin', 'ceyrek-altin', 'yarim-altin', 'tam-altin',
    'cumhuriyet-altin', 'ata-altin', 'ons-altin', 'gram-gumus', 'gram-platin',
]);

const FX_COMMODITIES = new Set(['BRENT', 'XAG-USD', 'XPT-USD', 'XPD-USD']);

export function detectAssetType(symbol: string): AssetType {
    const upper = symbol.toUpperCase();
    if (FX_CURRENCIES.has(upper) || FX_METALS.has(symbol) || FX_COMMODITIES.has(upper)) {
        return 'fx';
    }
    if (upper.endsWith('TRY') && upper.length > 5) {
        return 'crypto';
    }
    return 'stock';
}

function formatDateISO(d: Date | string | undefined): string {
    if (!d) return new Date().toISOString().slice(0, 10);
    if (typeof d === 'string') return d.slice(0, 10);
    return d.toISOString().slice(0, 10);
}

export type PriceResolver = (symbol: string, assetType: AssetType) => Promise<number>;

async function defaultPriceResolver(symbol: string, assetType: AssetType): Promise<number> {
    if (assetType === 'fx') {
        const cur = await new FX(symbol).getCurrent();
        return cur.last;
    }
    if (assetType === 'crypto') {
        const cur = await new Crypto(symbol).getCurrent();
        return cur.last;
    }
    if (assetType === 'fund') {
        const info = await new Fund(symbol).getInfo();
        return info.price;
    }
    const info = await new Ticker(symbol).getInfo();
    return info.last;
}

export class Portfolio {
    private _holdings: Map<string, Holding> = new Map();
    private _targetWeights: Map<string, number> = new Map();
    private _benchmark: string;
    private _priceResolver: PriceResolver;

    constructor(benchmark: string = 'XU100', priceResolver: PriceResolver = defaultPriceResolver) {
        this._benchmark = benchmark.toUpperCase();
        this._priceResolver = priceResolver;
    }

    get benchmark(): string {
        return this._benchmark;
    }

    setBenchmark(symbol: string): this {
        this._benchmark = symbol.toUpperCase();
        return this;
    }

    get symbols(): string[] {
        return Array.from(this._holdings.keys());
    }

    get holdingsList(): Holding[] {
        return Array.from(this._holdings.values());
    }

    async add(symbol: string, shares: number, options: AddHoldingOptions = {}): Promise<this> {
        const assetType = options.assetType ?? detectAssetType(symbol);
        const key = assetType === 'fx' && FX_METALS.has(symbol) ? symbol : symbol.toUpperCase();
        const cost = options.cost ?? (await this._priceResolver(key, assetType));

        this._holdings.set(key, {
            symbol: key,
            shares,
            costPerShare: cost,
            assetType,
            purchaseDate: formatDateISO(options.purchaseDate),
        });
        return this;
    }

    remove(symbol: string): this {
        const key = FX_METALS.has(symbol) ? symbol : symbol.toUpperCase();
        this._holdings.delete(key);
        this._targetWeights.delete(key);
        return this;
    }

    update(
        symbol: string,
        updates: Partial<Pick<Holding, 'shares' | 'costPerShare' | 'purchaseDate'>>
    ): this {
        const key = FX_METALS.has(symbol) ? symbol : symbol.toUpperCase();
        const existing = this._holdings.get(key);
        if (!existing) throw new Error(`Holding not found: ${symbol}`);
        this._holdings.set(key, { ...existing, ...updates });
        return this;
    }

    setTargetWeights(weights: Record<string, number>): this {
        const total = Object.values(weights).reduce((a, b) => a + b, 0);
        if (Math.abs(total - 1.0) > 0.01 && Math.abs(total - 100) > 1) {
            throw new Error(`Target weights should sum to 1.0 (or 100), got ${total}`);
        }
        const normalize = total > 1.5 ? 100 : 1;
        this._targetWeights.clear();
        for (const [sym, w] of Object.entries(weights)) {
            const key = FX_METALS.has(sym) ? sym : sym.toUpperCase();
            this._targetWeights.set(key, w / normalize);
        }
        return this;
    }

    async getSummary(): Promise<PortfolioSummary> {
        const entries = Array.from(this._holdings.values());
        if (!entries.length) {
            return { totalValue: 0, totalCost: 0, totalPnl: 0, totalPnlPct: 0, holdings: [] };
        }

        const prices = await Promise.all(
            entries.map((h) => this._priceResolver(h.symbol, h.assetType))
        );

        let totalValue = 0;
        let totalCost = 0;

        const prelim = entries.map((h, i) => {
            const currentPrice = prices[i];
            const value = h.shares * currentPrice;
            const cost = h.shares * h.costPerShare;
            const pnl = value - cost;
            const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
            totalValue += value;
            totalCost += cost;
            return { ...h, currentPrice, value, cost, pnl, pnlPct, weight: 0 };
        });

        const holdings: HoldingValuation[] = prelim.map((h) => ({
            ...h,
            weight: totalValue > 0 ? h.value / totalValue : 0,
        }));

        const totalPnl = totalValue - totalCost;
        const totalPnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

        return { totalValue, totalCost, totalPnl, totalPnlPct, holdings };
    }

    async getValue(): Promise<number> {
        return (await this.getSummary()).totalValue;
    }

    async getCost(): Promise<number> {
        return (await this.getSummary()).totalCost;
    }

    async getPnl(): Promise<{ pnl: number; pnlPct: number }> {
        const s = await this.getSummary();
        return { pnl: s.totalPnl, pnlPct: s.totalPnlPct };
    }

    async getWeights(): Promise<Record<string, number>> {
        const s = await this.getSummary();
        const weights: Record<string, number> = {};
        for (const h of s.holdings) {
            weights[h.symbol] = h.weight;
        }
        return weights;
    }

    async rebalancePlan(threshold: number = 0.01): Promise<RebalanceAction[]> {
        if (!this._targetWeights.size) {
            throw new Error('Target weights not set. Call setTargetWeights() first.');
        }
        const summary = await this.getSummary();
        const bySymbol = new Map(summary.holdings.map((h) => [h.symbol, h]));
        const allSymbols = new Set([...bySymbol.keys(), ...this._targetWeights.keys()]);
        const actions: RebalanceAction[] = [];

        for (const sym of allSymbols) {
            const holding = bySymbol.get(sym);
            const currentWeight = holding?.weight ?? 0;
            const targetWeight = this._targetWeights.get(sym) ?? 0;
            const drift = currentWeight - targetWeight;
            const currentValue = holding?.value ?? 0;
            const targetValue = summary.totalValue * targetWeight;
            const deltaValue = targetValue - currentValue;
            const price =
                holding?.currentPrice ??
                (await this._priceResolver(sym, detectAssetType(sym)));
            const deltaShares = price > 0 ? deltaValue / price : 0;

            let action: 'BUY' | 'SELL' | 'HOLD' = 'HOLD';
            if (Math.abs(drift) >= threshold) {
                action = deltaValue > 0 ? 'BUY' : 'SELL';
            }

            actions.push({
                symbol: sym,
                currentWeight,
                targetWeight,
                drift,
                currentValue,
                targetValue,
                deltaValue,
                deltaShares,
                action,
            });
        }

        return actions;
    }

    async rebalance(threshold: number = 0.01): Promise<RebalanceAction[]> {
        const plan = await this.rebalancePlan(threshold);
        for (const step of plan) {
            if (step.action === 'HOLD') continue;
            const existing = this._holdings.get(step.symbol);
            if (existing) {
                const newShares = Math.max(0, existing.shares + step.deltaShares);
                if (newShares === 0) {
                    this._holdings.delete(step.symbol);
                } else {
                    existing.shares = newShares;
                }
            } else if (step.deltaShares > 0) {
                const price = step.deltaValue / step.deltaShares;
                await this.add(step.symbol, step.deltaShares, { cost: price });
            }
        }
        return plan;
    }

    toJSON(): Record<string, unknown> {
        return {
            benchmark: this._benchmark,
            holdings: this.holdingsList,
            targetWeights: Object.fromEntries(this._targetWeights),
        };
    }

    static fromJSON(
        data: {
            benchmark?: string;
            holdings?: Holding[];
            targetWeights?: Record<string, number>;
        },
        priceResolver: PriceResolver = defaultPriceResolver
    ): Portfolio {
        const p = new Portfolio(data.benchmark ?? 'XU100', priceResolver);
        for (const h of data.holdings ?? []) {
            p._holdings.set(h.symbol, { ...h });
        }
        if (data.targetWeights && Object.keys(data.targetWeights).length) {
            p.setTargetWeights(data.targetWeights);
        }
        return p;
    }
}
