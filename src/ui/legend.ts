import { branchColors, ROOT_BRANCH } from '../config/branches.js';
import { flagFiles } from '../config/languages.js';
import type { GraphNode } from '../types.js';

interface ModernLang {
    code: string;
    name: string;
    branch: string;
}

export function renderLegend(containerId: string = 'legend', nodes: GraphNode[] = []) {
    const legendContainer = document.getElementById(containerId);
    if (!legendContainer) return;

    const rootColor = branchColors[ROOT_BRANCH];
    const branches = Object.entries(branchColors).filter(([key]) => key !== ROOT_BRANCH);

    const uniqueModernLangs = new Map<string, ModernLang>();
    nodes.forEach(node => {
        if (node['Конец периода'] === null && !uniqueModernLangs.has(node['Код языка'])) {
            uniqueModernLangs.set(node['Код языка'], {
                code: node['Код языка'],
                name: node['Язык'],
                branch: node['Языковая ветвь']
            });
        }
    });

    const langsByBranch: Record<string, ModernLang[]> = {};
    uniqueModernLangs.forEach(lang => {
        if (!langsByBranch[lang.branch]) langsByBranch[lang.branch] = [];
        langsByBranch[lang.branch].push(lang);
    });

    legendContainer.innerHTML = `
        <div class="legend-title" id="legend-header" title="Свернуть или развернуть">
            <span>Структура созвездия</span>
            <span class="legend-toggle-icon">▲</span>
        </div>

        <div class="legend-body">
            <div class="legend-body-inner">
                <div class="legend-tree">
                    <div class="legend-root">
                        <span class="legend-dot-root" style="--dot-color: ${rootColor};"></span>
                        <span>Праиндоевропейский (ПИЕ)</span>
                    </div>

                    <div class="legend-branches">
                        ${branches.map(([branch, color]) => {
                            const langs = langsByBranch[branch] || [];
                            return `
                                <div class="legend-branch-group">
                                    <div class="legend-item">
                                        <span class="legend-dot" style="--dot-color: ${color};"></span>
                                        <span>${branch}</span>
                                    </div>
                                    ${langs.length ? `
                                        <div class="legend-langs">
                                            ${langs.map(l => {
                                                const flagName = flagFiles[l.code] || l.code;
                                                return `
                                                    <div class="legend-lang-item">
                                                        <img class="legend-flag" src="assets/flags/${flagName}.svg" alt="${l.name}">
                                                        <span>${l.name}</span>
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

                <div class="legend-footer">
                    Узлы на ветвях — это слова в разных языках.<br>
                    Значок <span class="legend-asterisk">*</span> означает реконструированную древнюю праформу.
                </div>
            </div>
        </div>
    `;

    const header = document.getElementById('legend-header');
    header?.addEventListener('click', () => {
        legendContainer.classList.toggle('collapsed');
    });

    legendContainer.classList.add('no-anim');
    legendContainer.classList.remove('collapsed');
    const widthOpen = legendContainer.getBoundingClientRect().width;

    const body = legendContainer.querySelector<HTMLElement>('.legend-body');
    if (!body) return;

    legendContainer.classList.add('no-anim', 'collapsed');
    body.style.display = 'none';

    const widthClosed = legendContainer.getBoundingClientRect().width;
    body.style.display = '';
    legendContainer.classList.remove('no-anim');
    void legendContainer.offsetWidth;

    legendContainer.style.setProperty('--legend-width-open', Math.ceil(widthOpen) + 'px');
    legendContainer.style.setProperty('--legend-width-closed', Math.ceil(widthClosed) + 'px');
}
