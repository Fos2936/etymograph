import { flagFiles } from "../config/languages.js";
import { extractProtoRoot, getLeafDescendants } from '../graph/tree-utils.js';
import type { GraphData} from "../types";

export function renderRootsDesk(
    containerId: string = 'roots-desk',
    data: GraphData,
    onWordClick?: (nodeId: number) => void,
    onRootClick?: (rootId?: number) => void
) {
    const rootsDeskContainer = document.getElementById(containerId);
    if (!rootsDeskContainer) return;

    const protoRoots = extractProtoRoot(data);
    rootsDeskContainer.innerHTML = `
        <span class="roots-desk-icon">🔍</span>

        <div class="roots-desk-content">
            <div class="roots-desk-header">
                <span>Пракорни</span>
                <button type="button" class="roots-desk-close" id="roots-desk-close">✕</button>
            </div>

            <div class="roots-list">
                <div class="root-card active" data-root-id="all">
                    <div class="root-lexeme">✦ Все пракорни</div>
                    <div class="root-sense">Полная карта связей</div>
                </div>

                ${protoRoots.map(root => {
                    const prefix = root['Реконструировано'] === 'Да' ? '*' : '';
                    const descendants = getLeafDescendants(root['№ узла'], data);

                    return `
                        <div class="root-card" data-root-id="${root['№ узла']}">
                            <div class="root-lexeme">${prefix}${root['Лексема']}</div>
                            ${root['Значения'] ? `<div class="root-sense">${root['Значения']}</div>` : ''}

                        ${descendants.length ? `
                            <div class="root-descendants">
                                ${descendants.map(word => {
                                    const wordPrefix = word['Реконструировано'] === 'Да' ? '*' : '';
                                    const flagName = flagFiles[word['Код языка']];
                                    return `
                                        <div class="root-word-item" data-node-id="${word['№ узла']}">
                                            ${flagName
                                                ? `<img class="root-word-flag" src="assets/flags/${flagName}.svg" alt="${word['Язык']}">`
                                                : `<span class="root-word-ancient" title="Древний язык">⌛</span>`
                                            }
                                            <span class="root-word-lexeme">${wordPrefix}${word['Лексема']}</span>
                                            <span class="root-word-lang">${word['Язык']}</span>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        ` : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    rootsDeskContainer.addEventListener('click', () => {
        if (rootsDeskContainer.classList.contains('collapsed')) {
            rootsDeskContainer.classList.remove('collapsed');
        }
    });

    const closeBtn = document.getElementById('roots-desk-close');
    closeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        rootsDeskContainer.classList.add('collapsed');
    });

    const rootsList = rootsDeskContainer.querySelector('.roots-list');

    const setActive = (item: HTMLElement) => {
        rootsList?.querySelector('.active')?.classList.remove('active');
        item.classList.add('active');
    };

    rootsList?.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;

        const wordItem = target.closest<HTMLElement>('.root-word-item');
        if (wordItem) {
            setActive(wordItem);
            onWordClick?.(Number(wordItem.dataset.nodeId));
            return;
        }

        const rootCard = target.closest<HTMLElement>('.root-card');
        if (rootCard) {
            setActive(rootCard);
            const rootId = rootCard.dataset.rootId === 'all' ? undefined : Number(rootCard.dataset.rootId);
            onRootClick?.(rootId);
        }
    });
}
