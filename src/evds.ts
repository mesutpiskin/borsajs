/**
 * EVDS (TCMB Elektronik Veri Dağıtım Sistemi) high-level API.
 */
import {
    getEvdsProvider,
    setEvdsKey,
    clearEvdsKey,
    getEvdsKey,
    EVDSCategory,
    EVDSDataGroup,
    EVDSSeriesMeta,
    EVDSObservation,
    EVDSFetchOptions,
    EVDS_FREQUENCY,
    EVDS_FORMULA,
} from './providers/evds.js';

export { setEvdsKey, clearEvdsKey, getEvdsKey, EVDS_FREQUENCY, EVDS_FORMULA };
export type { EVDSCategory, EVDSDataGroup, EVDSSeriesMeta, EVDSObservation, EVDSFetchOptions };

export class EVDSSeries {
    public readonly code: string;

    constructor(code: string) {
        this.code = code.trim();
    }

    async getHistory(options: EVDSFetchOptions): Promise<EVDSObservation[]> {
        return getEvdsProvider().getSeriesData(this.code, options);
    }

    toString(): string {
        return `EVDSSeries('${this.code}')`;
    }
}

export class EVDS {
    async getCategories(): Promise<EVDSCategory[]> {
        return getEvdsProvider().getCategories();
    }

    async getSeriesList(datagroupCode: string): Promise<EVDSSeriesMeta[]> {
        return getEvdsProvider().getSeriesList(datagroupCode);
    }

    async search(query: string): Promise<{ datagroups: any[]; series: any[]; reports: any[] }> {
        return getEvdsProvider().searchServer(query);
    }

    async download(
        seriesCodes: string | string[],
        options: EVDSFetchOptions
    ): Promise<EVDSObservation[]> {
        return getEvdsProvider().getSeriesData(seriesCodes, options);
    }

    series(code: string): EVDSSeries {
        return new EVDSSeries(code);
    }
}

export async function evdsCategories(): Promise<EVDSCategory[]> {
    return getEvdsProvider().getCategories();
}

export async function evdsSearch(
    query: string
): Promise<{ datagroups: any[]; series: any[]; reports: any[] }> {
    return getEvdsProvider().searchServer(query);
}

export function evdsSeries(code: string): EVDSSeries {
    return new EVDSSeries(code);
}

export async function evdsDownload(
    seriesCodes: string | string[],
    options: EVDSFetchOptions
): Promise<EVDSObservation[]> {
    return getEvdsProvider().getSeriesData(seriesCodes, options);
}
