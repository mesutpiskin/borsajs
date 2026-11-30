/**
 * Fund class for mutual & pension fund data (TEFAS v2).
 */
import {
    getTefasProvider,
    FundInfo,
    FundHistoryData,
    HistoryOptions,
    SearchResult,
    FundAllocationItem,
    FundAllocationOptions,
    ScreenFundsOptions,
    ScreenedFund,
    FundComparisonResult,
    ManagementFeeEntry,
    FundClass,
} from './providers/tefas.js';
import { classifyFundTaxCategory, getWithholdingTaxRate } from './tax.js';

export type {
    FundInfo,
    FundHistoryData,
    HistoryOptions,
    SearchResult,
    FundAllocationItem,
    FundAllocationOptions,
    ScreenFundsOptions,
    ScreenedFund,
    FundComparisonResult,
    ManagementFeeEntry,
    FundClass,
};

export interface FundPerformance {
    dailyReturn?: number;
    return1m?: number;
    return3m?: number;
    return6m?: number;
    returnYtd?: number;
    return1y?: number;
    return3y?: number;
    return5y?: number;
}

export class Fund {
    private readonly _fundCode: string;
    private readonly _fundType: 'YAT' | 'EMK';
    private _infoCache: FundInfo | null = null;

    constructor(fundCode: string, fundType: 'YAT' | 'EMK' = 'YAT') {
        this._fundCode = fundCode.toUpperCase();
        this._fundType = fundType;
    }

    get fundCode(): string {
        return this._fundCode;
    }

    get symbol(): string {
        return this._fundCode;
    }

    get fundType(): 'YAT' | 'EMK' {
        return (this._infoCache?.fundClass as 'YAT' | 'EMK') ?? this._fundType;
    }

    async getInfo(): Promise<FundInfo> {
        if (!this._infoCache) {
            this._infoCache = await getTefasProvider().getFundDetail(this._fundCode, this._fundType);
        }
        return this._infoCache;
    }

    async getDetail(): Promise<FundInfo> {
        return this.getInfo();
    }

    async getPerformance(): Promise<FundPerformance> {
        const info = await this.getInfo();
        return {
            dailyReturn: info.dailyReturn,
            return1m: info.return1m,
            return3m: info.return3m,
            return6m: info.return6m,
            returnYtd: info.returnYtd,
            return1y: info.return1y,
            return3y: info.return3y,
            return5y: info.return5y,
        };
    }

    async getHistory(options: HistoryOptions = {}): Promise<FundHistoryData[]> {
        return getTefasProvider().getHistory(this._fundCode, options);
    }

    async getAllocation(options: FundAllocationOptions = {}): Promise<FundAllocationItem[]> {
        return getTefasProvider().getAllocation(this._fundCode, options);
    }

    async getTaxRate(purchaseDate?: Date | string, holdingDays?: number): Promise<number | null> {
        const info = await this.getInfo();
        const cat = classifyFundTaxCategory(info.category ?? '', info.name ?? '');
        if (!cat) return null;
        return getWithholdingTaxRate(cat, purchaseDate ?? new Date(), holdingDays);
    }

    toString(): string {
        return `Fund('${this._fundCode}')`;
    }
}

export async function searchFunds(query: string, limit: number = 20): Promise<SearchResult[]> {
    return getTefasProvider().search(query, limit);
}

export async function screenFunds(options: ScreenFundsOptions = {}): Promise<ScreenedFund[]> {
    return getTefasProvider().screenFunds(options);
}

export async function compareFunds(fundCodes: string[]): Promise<FundComparisonResult> {
    return getTefasProvider().compareFunds(fundCodes);
}

export async function managementFees(
    fundType: 'YAT' | 'EMK' = 'YAT',
    founder?: string
): Promise<ManagementFeeEntry[]> {
    return getTefasProvider().getManagementFees(fundType, founder);
}
