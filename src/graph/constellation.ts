import { branchColors, ROOT_BRANCH } from '../config/branches.js';
import type { GraphData, GraphNode, GraphLink } from '../types.js';

export function initGraph(containerId: string = 'graph', data: GraphData) {
    const container = document.getElementById(containerId);
    if (!container || !data) return;

    const Graph = ForceGraph()
        (container)
        .graphData(data)
        .nodeId('№ узла')
        .linkSource('№ предка')
        .linkTarget('№ потомка')
        .backgroundColor('rgba(0,0,0,0)')

        .linkColor(() => 'rgba(180, 205, 255, 0.2)')
        .linkWidth(1.2)
        .linkDirectionalParticles(3)
        .linkDirectionalParticleSpeed(0.006)
        .linkDirectionalParticleWidth(2.8)
        .linkDirectionalParticleColor((link: GraphLink) => {
            const target = link.target as GraphNode;
            const branch = target['Языковая ветвь'];
            return branchColors[branch] || '#ffffff';
        })

        .nodeCanvasObject((node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
            const x = node.x ?? 0;
            const y = node.y ?? 0;

            const branch = node['Языковая ветвь'];
            const isRoot = branch === ROOT_BRANCH;
            const color = branchColors[branch] || '#cbd5e1';

            const baseRadius = isRoot ? 15 : 10;
            const radius = baseRadius / Math.pow(globalScale, 0.45);

            ctx.save();

            ctx.shadowColor = color;
            ctx.shadowBlur = (isRoot ? 40 : 28) / Math.pow(globalScale, 0.45);

            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();

            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.45, 0, 2 * Math.PI);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            const prefix = node['Реконструировано'] === 'Да' ? '*' : '';
            const label = prefix + node['Лексема'];
            const translit = node['Транслитерация'] ? prefix + node['Транслитерация'] : null;

            const fontSize = (isRoot ? 25 : 16) / Math.pow(globalScale, 0.55);
            const translitFontSize = fontSize;
            const textY = y - radius - (4 / globalScale);

            ctx.shadowBlur = 4;
            ctx.shadowColor = 'rgba(4, 6, 12, 0.9)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';

            ctx.font = `${isRoot ? '600' : '400'} ${fontSize}px sans-serif`;
            ctx.fillStyle = isRoot ? '#ffffff' : 'rgba(235, 242, 255, 0.9)';
            ctx.fillText(label, x, translit ? textY - translitFontSize * 1.15 : textY);

            if (translit) {
                ctx.font = `italic 400 ${translitFontSize}px sans-serif`;
                ctx.fillStyle = 'rgba(180, 205, 255, 0.72)';
                ctx.fillText(`${translit}`, x, textY);
            }

            ctx.restore();
        })

        .nodeLabel((n: GraphNode) => `${n['Реконструировано'] === 'Да' ? '*' : ''}${n['Лексема']} (${n['Язык']})`)
        .dagLevelDistance(85);

    Graph.d3Force('charge')
        .strength(-550)
        .distanceMax(600);

    Graph.d3Force('link')
        .distance(55)
        .strength(0.8);

    if (typeof d3 !== 'undefined' && d3.forceCollide) {
        Graph.d3Force('collide', d3.forceCollide(32));
    }

    return Graph;
}
