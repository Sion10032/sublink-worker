import { afterEach, describe, expect, it, vi } from 'vitest';
import yaml from 'js-yaml';
import { createApp } from '../src/app/createApp.jsx';
import { MemoryKVAdapter } from '../src/adapters/kv/memoryKv.js';

const clashSubscription = `
proxies:
  - name: HK-Node
    type: ss
    server: hk.example.com
    port: 443
    cipher: aes-128-gcm
    password: test123
`;
const subscriptionUrl = 'https://airport.example.com/clash-sub';

function createTestApp() {
    return createApp({
        kv: new MemoryKVAdapter(),
        assetFetcher: null,
        logger: console,
        config: {
            configTtlSeconds: 60,
            shortLinkTtlSeconds: null
        }
    });
}

function mockClashSubscription() {
    vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: true,
        status: 200,
        text: async () => clashSubscription,
        headers: { get: () => null }
    })));
}

async function fetchProvider(query) {
    mockClashSubscription();
    const app = createTestApp();
    const res = await app.request(
        `http://localhost/clash?config=${encodeURIComponent(subscriptionUrl)}${query}`
    );
    expect(res.status).toBe(200);
    const config = yaml.load(await res.text());
    const providers = Object.values(config['proxy-providers'] ?? {});
    expect(providers).toHaveLength(1);
    return providers[0];
}

describe('provider_interval parameter', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('defaults to one hour', async () => {
        const provider = await fetchProvider('');
        expect(provider.interval).toBe(3600);
    });

    it('uses the requested interval', async () => {
        const provider = await fetchProvider('&provider_interval=604800');
        expect(provider.interval).toBe(604800);
    });

    it('accepts 0 to disable client side auto update', async () => {
        const provider = await fetchProvider('&provider_interval=0');
        expect(provider.interval).toBe(0);
    });

    it('falls back to the default for invalid values', async () => {
        expect((await fetchProvider('&provider_interval=-1')).interval).toBe(3600);
        expect((await fetchProvider('&provider_interval=abc')).interval).toBe(3600);
        expect((await fetchProvider('&provider_interval=1.5')).interval).toBe(3600);
        expect((await fetchProvider('&provider_interval=')).interval).toBe(3600);
    });
});
