import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderRootsDesk } from '../../public/js/ui/roots-desk.js';
import { renderLegend } from '../../public/js/ui/legend.js';
import { branchColors, ROOT_BRANCH } from '../../public/js/config/branches.js';

function createMockDOM() {
    const elementsById = new Map();

    function createElement(tag, parent = null) {
        const classes = new Set();
        const listeners = new Map();
        const children = [];
        const dataset = {};
        let _id = '';
        let _innerHTML = '';

        const el = {
            tagName: tag.toUpperCase(),
            parentElement: parent,
            textContent: '',
            dataset,
            children,
            offsetWidth: 260,
            style: { display: '', setProperty: () => {} },
            getBoundingClientRect: () => ({ width: 280, height: 400 }),
            set id(val) {
                _id = val;
                if (val) elementsById.set(val, el);
            },
            get id() { return _id; },
            classList: {
                add: (...cls) => cls.forEach(c => classes.add(c)),
                remove: (...cls) => cls.forEach(c => classes.delete(c)),
                toggle: (c, force) => {
                    if (force === undefined) classes.has(c) ? classes.delete(c) : classes.add(c);
                    else force ? classes.add(c) : classes.delete(c);
                },
                contains: (c) => classes.has(c)
            },
            set className(val) {
                classes.clear();
                val.split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
            },
            get className() { return Array.from(classes).join(' '); },
            set innerHTML(html) {
                _innerHTML = html;
                children.length = 0;
                parseHTMLInto(html, el);
            },
            get innerHTML() { return _innerHTML; },
            addEventListener(event, handler) {
                if (!listeners.has(event)) listeners.set(event, []);
                listeners.get(event).push(handler);
            },
            dispatchEvent(eventObj) {
                if (!eventObj.target) eventObj.target = el;
                let stopped = false;
                eventObj.stopPropagation = () => { stopped = true; };

                let curr = el;
                while (curr && !stopped) {
                    const handlers = curr._listeners?.get(eventObj.type) || [];
                    for (const h of handlers) h(eventObj);
                    curr = curr.parentElement;
                }
            },
            click() { this.dispatchEvent({ type: 'click' }); },
            closest(selector) {
                let curr = el;
                while (curr) {
                    if (matchesSelector(curr, selector)) return curr;
                    curr = curr.parentElement;
                }
                return null;
            },
            querySelector(selector) { return queryAll(el, selector)[0] || null; },
            querySelectorAll(selector) { return queryAll(el, selector); },
            _listeners: listeners
        };
        return el;
    }

    function matchesSelector(el, selector) {
        if (selector.startsWith('#')) return el.id === selector.slice(1);
        if (selector.startsWith('.')) return el.classList.contains(selector.slice(1));
        return el.tagName === selector.toUpperCase();
    }

    function queryAll(root, selector) {
        const res = [];
        for (const child of root.children) {
            if (matchesSelector(child, selector)) res.push(child);
            res.push(...queryAll(child, selector));
        }
        return res;
    }

    function parseHTMLInto(html, rootEl) {
        const stack = [rootEl];
        const tokenRegex = /<\/?([a-zA-Z0-9-]+)([^>]*)>|([^<]+)/g;
        const voidTags = new Set(['img', 'br', 'hr', 'input', 'meta', 'link']);
        let match;

        while ((match = tokenRegex.exec(html)) !== null) {
            if (match[3]) {
                const text = match[3].trim();
                if (text && stack.length > 0) {
                    stack[stack.length - 1].textContent += (stack[stack.length - 1].textContent ? ' ' : '') + text;
                }
                continue;
            }
            const isClosing = match[0].startsWith('</');
            const tagName = match[1].toLowerCase();
            const attrsStr = match[2] || '';

            if (isClosing) {
                if (stack.length > 1) stack.pop();
                continue;
            }

            const parent = stack[stack.length - 1];
            const el = createElement(tagName, parent);

            const attrRegex = /([a-zA-Z0-9-:]+)="([^"]*)"/g;
            let attrMatch;
            while ((attrMatch = attrRegex.exec(attrsStr)) !== null) {
                const [, name, val] = attrMatch;
                if (name === 'id') el.id = val;
                else if (name === 'class') el.className = val;
                else if (name.startsWith('data-')) {
                    const camelKey = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
                    el.dataset[camelKey] = val;
                }
            }

            parent.children.push(el);
            if (!voidTags.has(tagName) && !attrsStr.endsWith('/')) {
                stack.push(el);
            }
        }
    }

    return {
        getElementById: (id) => elementsById.get(id) || null,
        register: (id) => {
            const el = createElement('div');
            el.id = id;
            return el;
        }
    };
}

const sampleData = {
    nodes: [
        { '№ узла': 1, 'Лексема': 'h₁es-', 'Язык': 'ПИЕ', 'Код языка': 'pie', 'Языковая ветвь': ROOT_BRANCH, 'Реконструировано': 'Да', 'Конечный язык': 0, 'Конец периода': -2500, 'Значения': 'быть' },
        { '№ узла': 2, 'Лексема': 'есть', 'Язык': 'Русский', 'Код языка': 'russian', 'Языковая ветвь': 'Славянская', 'Реконструировано': 'Нет', 'Конечный язык': 1, 'Конец периода': null }
    ],
    links: [
        { '№ связи': 1, '№ предка': 1, '№ потомка': 2, 'Тип связи': 'наследование' }
    ]
};

describe('UI: Компонентное тестирование DOM (roots-desk & legend)', () => {

    it('1. Состояние выбора: клик по слову или корню оставляет строго один элемент .active', () => {
        const doc = createMockDOM();
        global.document = doc;
        const desk = doc.register('roots-desk');

        let selectedWord = null;
        let selectedRoot = 'unset';

        renderRootsDesk('roots-desk', sampleData, (id) => { selectedWord = id; }, (id) => { selectedRoot = id; });

        // Изначально активна карточка «Все пракорни»
        assert.equal(desk.querySelectorAll('.active').length, 1);

        // Кликаем по слову «есть»
        const wordEl = desk.querySelector('.root-word-item');
        wordEl.click();
        assert.equal(selectedWord, 2);
        assert.equal(desk.querySelectorAll('.active').length, 1);
        assert.equal(wordEl.classList.contains('active'), true);

        // Кликаем по карточке корня *h₁es-
        const rootCard = desk.querySelectorAll('.root-card').find(c => c.dataset.rootId === '1');
        rootCard.click();
        assert.equal(selectedRoot, 1);
        assert.equal(desk.querySelectorAll('.active').length, 1);
        assert.equal(rootCard.classList.contains('active'), true);
    });

    it('2. Всплытие событий: кнопка #roots-desk-close сворачивает панель, а повторный клик по панели разворачивает её', () => {
        const doc = createMockDOM();
        global.document = doc;
        const desk = doc.register('roots-desk');

        renderRootsDesk('roots-desk', sampleData);

        const closeBtn = doc.getElementById('roots-desk-close');
        closeBtn.click();
        assert.equal(desk.classList.contains('collapsed'), true, 'Клик по ✕ должен свернуть панель');

        desk.click();
        assert.equal(desk.classList.contains('collapsed'), false, 'Клик по свёрнутой панели должен развернуть её');
    });

    it('3. Форматирование: ставит префикс * для реконструкций и рендерит ветви в легенде', () => {
        const doc = createMockDOM();
        global.document = doc;
        const desk = doc.register('roots-desk');
        const legend = doc.register('legend');

        renderRootsDesk('roots-desk', sampleData);
        renderLegend('legend', sampleData.nodes);

        const rootLexeme = desk.querySelectorAll('.root-lexeme').find(el => el.textContent.includes('h₁es-'));
        assert.equal(rootLexeme.textContent.trim(), '*h₁es-');

        const expectedBranches = Object.keys(branchColors).filter(b => b !== ROOT_BRANCH).length;
        assert.equal(legend.querySelectorAll('.legend-item').length, expectedBranches);
    });
});
