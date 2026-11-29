/**
 * Withholding tax (stopaj) rates for Turkish investment funds.
 * Based on Gelir Vergisi Kanunu geçici 67. madde.
 */
import { Fund } from './fund.js';

export const TAX_CAT_VARIABLE = 'degisken_karma_doviz';
export const TAX_CAT_EQUITY_HEAVY = 'pay_senedi_yogun';
export const TAX_CAT_OTHER = 'borclanma_para_maden';
export const TAX_CAT_GSYF_GYF_LONG = 'gsyf_gyf_uzun';
export const TAX_CAT_GSYF_GYF_SHORT = 'gsyf_gyf_kisa';

export type TaxCategory =
    | typeof TAX_CAT_VARIABLE
    | typeof TAX_CAT_EQUITY_HEAVY
    | typeof TAX_CAT_OTHER
    | typeof TAX_CAT_GSYF_GYF_LONG
    | typeof TAX_CAT_GSYF_GYF_SHORT;

const TAX_PERIODS: Array<[string | null, string | null]> = [
    [null, '2020-12-22'],
    ['2020-12-23', '2024-04-30'],
    ['2024-05-01', '2024-10-31'],
    ['2024-11-01', '2025-01-31'],
    ['2025-02-01', '2025-07-08'],
    ['2025-07-09', null],
];

const TAX_RATES: Record<TaxCategory, number[]> = {
    [TAX_CAT_VARIABLE]: [10.0, 10.0, 10.0, 10.0, 15.0, 17.5],
    [TAX_CAT_EQUITY_HEAVY]: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    [TAX_CAT_OTHER]: [10.0, 0.0, 7.5, 10.0, 15.0, 17.5],
    [TAX_CAT_GSYF_GYF_LONG]: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    [TAX_CAT_GSYF_GYF_SHORT]: [10.0, 0.0, 7.5, 10.0, 15.0, 17.5],
};

const TAX_CAT_DESCRIPTIONS: Record<TaxCategory, string> = {
    [TAX_CAT_VARIABLE]: 'Degisken, karma, eurobond, dis borclanma, yabanci, serbest + doviz',
    [TAX_CAT_EQUITY_HEAVY]: 'Pay senedi yogun fon',
    [TAX_CAT_OTHER]: 'Borclanma araclari, para piyasasi, kiymetli maden, katilim',
    [TAX_CAT_GSYF_GYF_LONG]: 'GSYF/GYF (>2 yil)',
    [TAX_CAT_GSYF_GYF_SHORT]: 'GSYF/GYF (<2 yil)',
};

const TEFAS_CATEGORY_MAP: Record<string, TaxCategory> = {
    'Değişken Fon': TAX_CAT_VARIABLE,
    'Karma Fon': TAX_CAT_VARIABLE,
    'Serbest Fon': TAX_CAT_VARIABLE,
    'Fon Sepeti Fonu': TAX_CAT_VARIABLE,
    'Yabancı Fon Sepeti Fonu': TAX_CAT_VARIABLE,
    'Değişken Şemsiye Fonu': TAX_CAT_VARIABLE,
    'Karma Şemsiye Fonu': TAX_CAT_VARIABLE,
    'Serbest Şemsiye Fonu': TAX_CAT_VARIABLE,
    'Fon Sepeti Şemsiye Fonu': TAX_CAT_VARIABLE,
    'Dış Borçlanma Araçları Fonu': TAX_CAT_VARIABLE,
    'Katılım Değişken Fon': TAX_CAT_VARIABLE,
    'Yaşam Döngüsü/Hedef Fon': TAX_CAT_VARIABLE,
    'Değişken': TAX_CAT_VARIABLE,
    'Karma': TAX_CAT_VARIABLE,
    'Serbest': TAX_CAT_VARIABLE,
    'Eurobond': TAX_CAT_VARIABLE,
    'Yabancı Hisse Senedi': TAX_CAT_VARIABLE,
    'Yabancı Borçlanma Araçları': TAX_CAT_VARIABLE,
    'Dış Borçlanma Araçları': TAX_CAT_VARIABLE,
    'Fon Sepeti': TAX_CAT_VARIABLE,
    'Borçlanma Araçları Fonu': TAX_CAT_OTHER,
    'Para Piyasası Fonu': TAX_CAT_OTHER,
    'Kıymetli Madenler Fonu': TAX_CAT_OTHER,
    'Katılım Fonu': TAX_CAT_OTHER,
    'Borçlanma Araçları Şemsiye Fonu': TAX_CAT_OTHER,
    'Para Piyasası Şemsiye Fonu': TAX_CAT_OTHER,
    'Kıymetli Madenler Şemsiye Fonu': TAX_CAT_OTHER,
    'Katılım Şemsiye Fonu': TAX_CAT_OTHER,
    'Kamu Borçlanma Araçları Fonu': TAX_CAT_OTHER,
    'Kamu Yabancı Para (Döviz) Cinsinden Borçlanma Araç': TAX_CAT_OTHER,
    'Özel Sektör Borçlanma Araçları Fonu': TAX_CAT_OTHER,
    'Endeks Fon': TAX_CAT_OTHER,
    'Standart Fon': TAX_CAT_OTHER,
    'OKS Standart Fon': TAX_CAT_OTHER,
    'OKS Katılım Standart Fon': TAX_CAT_OTHER,
    'Katılım Standart Fon': TAX_CAT_OTHER,
    'Kira Sertifikası Fonu': TAX_CAT_OTHER,
    'Kira Sertifikasi Katılım Fonu': TAX_CAT_OTHER,
    'Altın Fonu': TAX_CAT_OTHER,
    'Altın Katılım Fonu': TAX_CAT_OTHER,
    'Merkezi Alacağın Devri Fonu': TAX_CAT_OTHER,
    'Kıymetli Madenler': TAX_CAT_OTHER,
    'Katılım Katkı Fonu': TAX_CAT_OTHER,
    'Oks Standart Fon': TAX_CAT_OTHER,
    'Oks Katılım Standart Fon': TAX_CAT_OTHER,
    'Kısa Vadeli Borçlanma Araçları': TAX_CAT_OTHER,
    'Kısa Vadeli Borçlanma': TAX_CAT_OTHER,
    'Uzun Vadeli Borçlanma Araçları': TAX_CAT_OTHER,
    'Borçlanma Araçları': TAX_CAT_OTHER,
    'Para Piyasası': TAX_CAT_OTHER,
    'Kıymetli Maden': TAX_CAT_OTHER,
    'Katılım': TAX_CAT_OTHER,
    'Girişim Sermayesi Yatırım Fonları': TAX_CAT_GSYF_GYF_SHORT,
    'Gayrimenkul Yatırım Fonları': TAX_CAT_GSYF_GYF_SHORT,
    'Girişim Sermayesi': TAX_CAT_GSYF_GYF_SHORT,
    'Gayrimenkul': TAX_CAT_GSYF_GYF_SHORT,
};

const HISSE_CATEGORIES = new Set([
    'Hisse Senedi Fonu',
    'Hisse Senedi Şemsiye Fonu',
    'Hisse Senedi',
    'Hisse Senedi Yoğun',
]);

const FOREIGN_EQUITY_KEYWORDS = ['yabancı', 'yabanci'];

export interface WithholdingTaxTableRow {
    taxCategory: TaxCategory;
    description: string;
    rates: Record<string, number>;
}

function toISODateString(d: Date | string): string {
    if (typeof d === 'string') {
        const trimmed = d.trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            throw new Error(`Invalid date format: ${d}. Expected YYYY-MM-DD`);
        }
        return trimmed;
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function findPeriodIndex(purchaseDateStr: string): number {
    for (let i = 0; i < TAX_PERIODS.length; i++) {
        const [start, end] = TAX_PERIODS[i];
        if (start !== null && purchaseDateStr < start) continue;
        if (end !== null && purchaseDateStr > end) continue;
        return i;
    }
    return TAX_PERIODS.length - 1;
}

/** Classify a fund into a tax category based on its TEFAS category and name. */
export function classifyFundTaxCategory(category: string, fundName: string = ''): TaxCategory | null {
    if (!category) return null;
    const cat = category.trim();
    const nameLower = fundName.toLowerCase();

    if (HISSE_CATEGORIES.has(cat)) {
        if (FOREIGN_EQUITY_KEYWORDS.some((kw) => nameLower.includes(kw))) {
            return TAX_CAT_VARIABLE;
        }
        return TAX_CAT_EQUITY_HEAVY;
    }

    if (cat in TEFAS_CATEGORY_MAP) {
        return TEFAS_CATEGORY_MAP[cat];
    }

    if (nameLower.includes('döviz') || nameLower.includes('doviz')) {
        return TAX_CAT_VARIABLE;
    }

    return null;
}

/** Get the withholding tax rate (decimal, e.g. 0.175 for 17.5%) for a tax category and purchase date. */
export function getWithholdingTaxRate(
    taxCategory: TaxCategory,
    purchaseDate: Date | string,
    holdingDays?: number
): number {
    if (!(taxCategory in TAX_RATES)) {
        throw new Error(`Unknown tax category: ${taxCategory}`);
    }

    let effectiveCat: TaxCategory = taxCategory;
    if (taxCategory === TAX_CAT_GSYF_GYF_SHORT && holdingDays !== undefined && holdingDays > 730) {
        effectiveCat = TAX_CAT_GSYF_GYF_LONG;
    }

    const dateStr = toISODateString(purchaseDate);
    const periodIdx = findPeriodIndex(dateStr);
    return TAX_RATES[effectiveCat][periodIdx] / 100.0;
}

/** Get the withholding tax rate for a specific TEFAS fund code. */
export async function withholdingTaxRate(
    fundCode: string,
    purchaseDate?: Date | string,
    holdingDays?: number
): Promise<number | null> {
    const fund = new Fund(fundCode);
    const info = await fund.getInfo();
    const taxCat = classifyFundTaxCategory(info.category ?? '', info.name ?? '');
    if (!taxCat) return null;
    return getWithholdingTaxRate(taxCat, purchaseDate ?? new Date(), holdingDays);
}

/** Return the full Turkish investment fund withholding tax reference table. */
export function withholdingTaxTable(): WithholdingTaxTableRow[] {
    const periodLabels = [
        '<23.12.2020',
        '23.12.2020-30.04.2024',
        '01.05.2024-31.10.2024',
        '01.11.2024-31.01.2025',
        '01.02.2025-08.07.2025',
        '>=09.07.2025',
    ];

    const categories: TaxCategory[] = [
        TAX_CAT_VARIABLE,
        TAX_CAT_EQUITY_HEAVY,
        TAX_CAT_OTHER,
        TAX_CAT_GSYF_GYF_LONG,
        TAX_CAT_GSYF_GYF_SHORT,
    ];

    return categories.map((cat) => {
        const rates: Record<string, number> = {};
        periodLabels.forEach((label, idx) => {
            rates[label] = TAX_RATES[cat][idx];
        });
        return {
            taxCategory: cat,
            description: TAX_CAT_DESCRIPTIONS[cat],
            rates,
        };
    });
}
