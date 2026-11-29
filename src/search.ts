/**
 * Multi-market symbol search functions (BIST, Crypto, Forex, Index, VIOP).
 */
import {
    getSearchProvider,
    SymbolSearchResult,
    SymbolSearchOptions,
} from './providers/tradingview-search.js';

export type { SymbolSearchResult, SymbolSearchOptions };

/** Search symbols across markets. */
export async function search(
    query: string,
    options: SymbolSearchOptions = {}
): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, options);
}

/** Search BIST stocks and indices. */
export async function searchBist(query: string, limit: number = 50): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, { exchange: 'BIST', limit });
}

/** Search cryptocurrency pairs. */
export async function searchCrypto(query: string, limit: number = 50): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, { assetType: 'crypto', limit });
}

/** Search forex pairs. */
export async function searchForex(query: string, limit: number = 50): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, { assetType: 'forex', limit });
}

/** Search market indices. */
export async function searchIndex(query: string, limit: number = 50): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, { assetType: 'index', limit });
}

/** Search BIST VIOP futures contracts. */
export async function searchViop(query: string, limit: number = 50): Promise<SymbolSearchResult[]> {
    return getSearchProvider().search(query, { exchange: 'BIST', assetType: 'futures', limit });
}

/** List VIOP futures contracts matching a base symbol (e.g. 'XU030', 'THYAO'). */
export async function viopContracts(
    baseSymbol: string = 'XU030',
    limit: number = 20
): Promise<SymbolSearchResult[]> {
    return searchViop(baseSymbol, limit);
}
