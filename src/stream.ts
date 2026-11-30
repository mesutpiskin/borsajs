/**
 * TradingView real-time WebSocket streaming client (quotes & OHLCV candles).
 */
import { EventEmitter } from 'events';
import WebSocket from 'ws';
import { getTradingViewAuth, TradingViewQuote, TradingViewBar } from './providers/tradingview.js';

export interface StreamOptions {
    exchange?: string;
    autoReconnect?: boolean;
    reconnectDelayMs?: number;
}

const TIMEFRAMES: Record<string, string> = {
    '1m': '1',
    '5m': '5',
    '15m': '15',
    '30m': '30',
    '1h': '60',
    '4h': '240',
    '1d': '1D',
    '1wk': '1W',
    '1w': '1W',
    '1mo': '1M',
};

export class TradingViewStream extends EventEmitter {
    private static readonly WS_URL = 'wss://data.tradingview.com/socket.io/websocket?type=chart';
    private static readonly ORIGIN = 'https://www.tradingview.com';

    private _ws: WebSocket | null = null;
    private _connected: boolean = false;
    private _quoteSession: string;
    private _chartSessions: Map<string, string> = new Map(); // key: `${symbol}:${interval}` -> sessionId
    private _quotes: Map<string, Partial<TradingViewQuote>> = new Map();
    private _candles: Map<string, TradingViewBar> = new Map();
    private _subscribedQuotes: Set<string> = new Set();
    private _defaultExchange: string;
    private _autoReconnect: boolean;
    private _reconnectDelayMs: number;
    private _manualClose: boolean = false;

    constructor(options: StreamOptions = {}) {
        super();
        this._defaultExchange = options.exchange ?? 'BIST';
        this._autoReconnect = options.autoReconnect ?? false;
        this._reconnectDelayMs = options.reconnectDelayMs ?? 3000;
        this._quoteSession = this._genSessionId('qs');
    }

    get isConnected(): boolean {
        return this._connected;
    }

    private _genSessionId(prefix: string): string {
        const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
        let r = '';
        for (let i = 0; i < 12; i++) r += chars.charAt(Math.floor(Math.random() * chars.length));
        return `${prefix}_${r}`;
    }

    private _formatPacket(data: string): string {
        return `~m~${data.length}~m~${data}`;
    }

    private _send(method: string, params: unknown[]): void {
        if (!this._ws || this._ws.readyState !== WebSocket.OPEN) return;
        const msg = JSON.stringify({ m: method, p: params });
        this._ws.send(this._formatPacket(msg));
    }

    private _normalizeSymbol(symbol: string): string {
        const clean = symbol.toUpperCase().replace('.IS', '').replace('.E', '');
        return clean.includes(':') ? clean : `${this._defaultExchange}:${clean}`;
    }

    public async connect(): Promise<void> {
        if (this._connected) return;
        this._manualClose = false;

        return new Promise((resolve, reject) => {
            const ws = new WebSocket(TradingViewStream.WS_URL, {
                headers: { Origin: TradingViewStream.ORIGIN },
            });
            this._ws = ws;

            ws.on('open', () => {
                this._connected = true;
                const authToken = getTradingViewAuth()?.authToken ?? 'unauthorized_user_token';
                this._send('set_auth_token', [authToken]);
                this._send('quote_create_session', [this._quoteSession]);
                this._send('quote_set_fields', [
                    this._quoteSession,
                    'lp', 'ch', 'chp', 'open_price', 'high_price', 'low_price',
                    'prev_close_price', 'volume', 'bid', 'ask', 'bid_size', 'ask_size',
                    'lp_time', 'description', 'currency_code', 'exchange',
                ]);

                // Re-subscribe any previously registered symbols
                for (const tvSym of this._subscribedQuotes) {
                    this._send('quote_add_symbols', [this._quoteSession, tvSym]);
                }

                this.emit('connected');
                resolve();
            });

            ws.on('message', (data: WebSocket.Data) => {
                const raw = data.toString();
                this._handleRawMessage(raw);
            });

            ws.on('error', (err) => {
                this.emit('error', err);
                if (!this._connected) reject(err);
            });

            ws.on('close', () => {
                this._connected = false;
                this.emit('disconnected');
                if (this._autoReconnect && !this._manualClose) {
                    setTimeout(() => {
                        this.connect().catch(() => {});
                    }, this._reconnectDelayMs);
                }
            });
        });
    }

    private _handleRawMessage(raw: string): void {
        const parts = raw.split(/~m~\d+~m~/);
        for (const part of parts) {
            if (!part) continue;
            // Echo TradingView heartbeat frames (~h~N)
            if (part.startsWith('~h~')) {
                if (this._ws?.readyState === WebSocket.OPEN) {
                    this._ws.send(this._formatPacket(part));
                }
                continue;
            }
            let packet: any;
            try {
                packet = JSON.parse(part);
            } catch {
                continue;
            }
            if (!packet || typeof packet !== 'object') continue;

            const method = packet.m;
            const params = packet.p || [];

            if (method === 'qsd' && params[1] && typeof params[1] === 'object') {
                const tvSym: string = params[1].n ?? '';
                const v = params[1].v ?? {};
                const shortSym = tvSym.includes(':') ? tvSym.split(':')[1] : tvSym;
                const exch = tvSym.includes(':') ? tvSym.split(':')[0] : this._defaultExchange;

                const prev = this._quotes.get(shortSym) ?? { symbol: shortSym, exchange: exch };
                const updated: Partial<TradingViewQuote> = {
                    ...prev,
                    last: v.lp ?? prev.last,
                    change: v.ch ?? prev.change,
                    changePercent: v.chp ?? prev.changePercent,
                    open: v.open_price ?? prev.open,
                    high: v.high_price ?? prev.high,
                    low: v.low_price ?? prev.low,
                    prevClose: v.prev_close_price ?? prev.prevClose,
                    volume: v.volume ?? prev.volume,
                    bid: v.bid ?? prev.bid,
                    ask: v.ask ?? prev.ask,
                    bidSize: v.bid_size ?? prev.bidSize,
                    askSize: v.ask_size ?? prev.askSize,
                    timestamp: v.lp_time ?? prev.timestamp,
                    description: v.description ?? prev.description,
                    currency: v.currency_code ?? prev.currency,
                };
                this._quotes.set(shortSym, updated);
                this.emit('quote', updated);
                this.emit(`quote:${shortSym}`, updated);
            } else if ((method === 'timescale_update' || method === 'du') && params[1]) {
                const sessionId: string = params[0];
                const seriesData = params[1]['$prices']?.s ?? [];
                let matchedKey: string | null = null;
                for (const [key, sid] of this._chartSessions.entries()) {
                    if (sid === sessionId) {
                        matchedKey = key;
                        break;
                    }
                }
                if (matchedKey && seriesData.length) {
                    const lastCandle = seriesData[seriesData.length - 1];
                    const v = lastCandle?.v ?? [];
                    if (v.length >= 5) {
                        const bar: TradingViewBar = {
                            time: Math.floor(v[0]),
                            open: v[1],
                            high: v[2],
                            low: v[3],
                            close: v[4],
                            volume: v.length >= 6 && v[5] != null ? v[5] : 0,
                        };
                        this._candles.set(matchedKey, bar);
                        this.emit('candle', { key: matchedKey, bar });
                        this.emit(`candle:${matchedKey}`, bar);
                    }
                }
            }
        }
    }

    public subscribe(symbol: string): void {
        const tvSym = this._normalizeSymbol(symbol);
        this._subscribedQuotes.add(tvSym);
        if (this._connected) {
            this._send('quote_add_symbols', [this._quoteSession, tvSym]);
        }
    }

    public unsubscribe(symbol: string): void {
        const tvSym = this._normalizeSymbol(symbol);
        this._subscribedQuotes.delete(tvSym);
        if (this._connected) {
            this._send('quote_remove_symbols', [this._quoteSession, tvSym]);
        }
    }

    public subscribeChart(symbol: string, interval: string = '1m'): void {
        const tvSym = this._normalizeSymbol(symbol);
        const shortSym = tvSym.includes(':') ? tvSym.split(':')[1] : tvSym;
        const key = `${shortSym}:${interval}`;
        if (this._chartSessions.has(key)) return;

        const cs = this._genSessionId('cs');
        this._chartSessions.set(key, cs);
        const tf = TIMEFRAMES[interval] ?? '1';

        if (this._connected) {
            this._send('chart_create_session', [cs, '']);
            this._send('resolve_symbol', [
                cs,
                'ser_1',
                `=${JSON.stringify({ symbol: tvSym, adjustment: 'splits', session: 'regular' })}`,
            ]);
            this._send('create_series', [cs, '$prices', 's1', 'ser_1', tf, 10, '']);
        }
    }

    public getQuote(symbol: string): Partial<TradingViewQuote> | undefined {
        const clean = symbol.toUpperCase().replace('.IS', '').replace('.E', '');
        const shortSym = clean.includes(':') ? clean.split(':')[1] : clean;
        return this._quotes.get(shortSym);
    }

    public getCandle(symbol: string, interval: string = '1m'): TradingViewBar | undefined {
        const clean = symbol.toUpperCase().replace('.IS', '').replace('.E', '');
        const shortSym = clean.includes(':') ? clean.split(':')[1] : clean;
        return this._candles.get(`${shortSym}:${interval}`);
    }

    public async waitForQuote(symbol: string, timeoutMs: number = 10000): Promise<Partial<TradingViewQuote>> {
        const existing = this.getQuote(symbol);
        if (existing && existing.last !== undefined) return existing;

        const clean = symbol.toUpperCase().replace('.IS', '').replace('.E', '');
        const shortSym = clean.includes(':') ? clean.split(':')[1] : clean;

        return new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                this.off(`quote:${shortSym}`, onQuote);
                reject(new Error(`Timeout waiting for quote: ${shortSym}`));
            }, timeoutMs);

            const onQuote = (q: Partial<TradingViewQuote>) => {
                if (q.last !== undefined) {
                    clearTimeout(timer);
                    this.off(`quote:${shortSym}`, onQuote);
                    resolve(q);
                }
            };
            this.on(`quote:${shortSym}`, onQuote);
        });
    }

    public disconnect(): void {
        this._manualClose = true;
        this._connected = false;
        if (this._ws) {
            try {
                this._ws.close();
            } catch {
                // ignore
            }
            this._ws = null;
        }
    }
}

export function createStream(options: StreamOptions = {}): TradingViewStream {
    return new TradingViewStream(options);
}
