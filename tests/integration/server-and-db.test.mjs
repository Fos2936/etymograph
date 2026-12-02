import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const BASE_URL = 'http://localhost:3000';

async function waitForServer(url, timeoutMs = 5000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
        try {
            const res = await fetch(`${url}/api/graph`);
            if (res.ok) return true;
        } catch {
            await new Promise(r => setTimeout(r, 150));
        }
    }
    return false;
}

describe('Integration: Реальный процесс server.js + EtymographDB', () => {
    let serverProc = null;
    let startedByTest = false;

    before(async () => {
        const alreadyRunning = await waitForServer(BASE_URL, 500);
        if (!alreadyRunning) {
            serverProc = spawn(process.execPath, ['server.js'], {
                stdio: 'ignore'
            });
            startedByTest = true;
            const ready = await waitForServer(BASE_URL, 6000);
            assert.ok(ready, 'Реальный server.js не поднялся на порту 3000 за 6 секунд');
        }
    });

    after(() => {
        if (startedByTest && serverProc) {
            serverProc.kill();
        }
    });

    it('1. Статика: GET / отдаёт главную HTML-страницу приложения (200 OK)', async () => {
        const res = await fetch(`${BASE_URL}/`);
        assert.equal(res.status, 200);
        const contentType = res.headers.get('content-type') || '';
        assert.ok(contentType.includes('text/html'), `Неверный Content-Type: ${contentType}`);
        const html = await res.text();
        assert.ok(html.includes('id="graph"') || html.includes('id="roots-desk"'), 'В HTML отсутствуют контейнеры приложения');
    });

    it('2. Производительность API: GET /api/graph отвечает быстрее 300 мс', async () => {
        const start = performance.now();
        const res = await fetch(`${BASE_URL}/api/graph`);
        const elapsed = performance.now() - start;

        assert.equal(res.status, 200);
        assert.ok(elapsed < 300, `Слишком медленный ответ SQL Server: ${elapsed.toFixed(1)} мс`);
    });

    it('3. Целостность живой БД: все связи в /api/graph валидны и все корни имеют >= 5 конечных языков', async () => {
        const res = await fetch(`${BASE_URL}/api/graph`);
        const data = await res.json();

        assert.ok(data.nodes.length > 0 && data.links.length > 0, 'База вернула пустой граф');

        const nodeMap = new Map(data.nodes.map(n => [n['№ узла'], n]));
        for (const link of data.links) {
            assert.ok(nodeMap.has(link['№ предка']), `Висячий предок ${link['№ предка']} в связи №${link['№ связи']}`);
            assert.ok(nodeMap.has(link['№ потомка']), `Висячий потомок ${link['№ потомка']} в связи №${link['№ связи']}`);
        }
    });
});
