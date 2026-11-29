/**
 * TradingView symbol search provider.
 */
import { BaseProvider } from './base.js';

export interface SymbolSearchResult {
    symbol: string;
    fullName: string;
    description: string;
    exchange: string;
    type: string;
    currency: string;
    country: string;
    providerId: string;
}

export interface SymbolSearchOptions {
    assetType?: string;
    exchange?: string;
    limit?: number;
}

const SEARCH_URL_V3 = 'https://symbol-search.tradingview.com/symbol_search/v3/';
const SEARCH_URL_LEGACY = 'https://symbol-search.tradingview.com/symbol_search/';

const TYPE_MAPPING: Record<string, string> = {
    stock: 'stock',
    forex: 'forex',
    fx: 'forex',
    crypto: 'crypto',
    index: 'index',
    futures: 'futures',
    bond: 'bond',
    fund: 'fund',
    etf: 'fund',
};

const EXCHANGE_MAPPING: Record<string, string> = {
    bist: 'BIST',
    ist: 'BIST',
    istanbul: 'BIST',
    nasdaq: 'NASDAQ',
    nyse: 'NYSE',
    lse: 'LSE',
    xetr: 'XETR',
    amex: 'AMEX',
};

const CACHE_TTL = 3600;

export class TradingViewSearchProvider extends BaseProvider {
    private static readonly DEFAULT_LIMIT = 50;
    private static readonly MAX_LIMIT = 100;

    constructor() {
        super({
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/537.36',
                'Accept': 'application/json',
                'Origin': 'https://www.tradingview.com',
                'Referer': 'https://www.tradingview.com/',
            },
        });
    }

    public async search(
        query: string,
        options: SymbolSearchOptions = {}
    ): Promise<SymbolSearchResult[]> {
        const trimmed = query.trim();
        if (!trimmed) return [];

        const limit = Math.min(
            options.limit ?? TradingViewSearchProvider.DEFAULT_LIMIT,
            TradingViewSearchProvider.MAX_LIMIT
        );
        const cacheKey = `tv_search:${trimmed}:${options.assetType ?? ''}:${options.exchange ?? ''}:${limit}`;
        const cached = this.cacheGet<SymbolSearchResult[]>(cacheKey);
        if (cached) return cached;

        const params: Record<string, string | number> = {
            text: trimmed,
            start: 0,
        };
        if (options.exchange) {
            params.exchange =
                EXCHANGE_MAPPING[options.exchange.toLowerCase()] ?? options.exchange.toUpperCase();
        }
        if (options.assetType) {
            params.type =
                TYPE_MAPPING[options.assetType.toLowerCase()] ?? options.assetType.toLowerCase();
        }

        let data: any;
        try {
            const resp = await this.get<any>(SEARCH_URL_V3, { params });
            data = resp.data;
        } catch {
            try {
                const resp = await this.get<any>(SEARCH_URL_LEGACY, { params });
                data = resp.data;
            } catch {
                return [];
            }
        }

        const rawList: any[] = Array.isArray(data)
            ? data
            : Array.isArray(data?.symbols)
              ? data.symbols
              : [];

        const results: SymbolSearchResult[] = [];
        for (const item of rawList.slice(0, limit)) {
            const sym = String(item.symbol ?? '').replace(/<\/?em>/g, '');
            if (!sym) continue;
            const exch = String(item.exchange ?? '');
            results.push({
                symbol: sym,
                fullName: item.full_name || `${exch}:${sym}`,
                description: String(item.description ?? '').replace(/<\/?em>/g, ''),
                exchange: exch,
                type: String(item.type ?? 'stock'),
                currency: String(item.currency_code ?? ''),
                country: String(item.country ?? ''),
                providerId: String(item.provider_id ?? ''),
            });
        }

        this.cacheSet(cacheKey, results, CACHE_TTL);
        return results;
    }
}

let _provider: TradingViewSearchProvider | null = null;
export function getSearchProvider(): TradingViewSearchProvider {
    if (!_provider) _provider = new TradingViewSearchProvider();
    return _provider;
}
