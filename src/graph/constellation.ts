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
        .cooldownTicks(80)

        .linkColor(() => 'rgba(180, 205, 255, 0.2)')
        .linkWidth(1.2)
        .linkDirectionalParticles(1)
        .linkDirectionalParticleSpeed(0.006)
        .linkDirectionalParticleWidth(2.8)
        .linkDirectionalParticleColor((link: any) => {
            if (link.__particleColor) return link.__particleColor;
            const target = link.target;
            if (typeof target === 'object' && target !== null) {
                link.__particleColor = branchColors[target['Языковая ветвь']] || '#ffffff';
                return link.__particleColor;
            }
            return '#ffffff';
        })

        .nodeCanvasObject((node: GraphNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
            const x = node.x ?? 0;
            const y = node.y ?? 0;

            const branch = node['Языковая ветвь'];
            const isRoot = branch === ROOT_BRANCH;
            const color = branchColors[branch] || '#cbd5e1';

            const scaleFactor = Math.pow(globalScale, 0.45);
            const baseRadius = isRoot ? 22 : 14;
            const radius = baseRadius / scaleFactor;
            const glowRadius = radius * (isRoot ? 1.8 : 1.5);

            const gradient = ctx.createRadialGradient(x, y, radius * 0.25, x, y, glowRadius);
            gradient.addColorStop(0, color);
            gradient.addColorStop(0.25, color + '44');
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

            ctx.beginPath();
            ctx.arc(x, y, glowRadius, 0, 2 * Math.PI);
            ctx.fillStyle = gradient;
            ctx.fill();

            ctx.beginPath();
            ctx.arc(x, y, radius * 0.45, 0, 2 * Math.PI);
            ctx.fillStyle = '#ffffff';
            ctx.fill();

            const prefix = node['Реконструировано'] === 'Да' ? '*' : '';
            const label = prefix + node['Лексема'];
            const translit = node['Транслитерация'] ? prefix + node['Транслитерация'] : null;

            const fontSize = (isRoot ? 25 : 16) / Math.pow(globalScale, 0.55);
            const textY = y - radius - (4 / globalScale);

            ctx.textAlign = 'center';
            ctx.textBaseline = 'bottom';

            ctx.font = `${isRoot ? '600' : '400'} ${fontSize}px sans-serif`;
            ctx.fillStyle = isRoot ? '#ffffff' : 'rgba(235, 242, 255, 0.9)';
            ctx.fillText(label, x, translit ? textY - fontSize * 1.15 : textY);

            if (translit) {
                ctx.font = `italic 400 ${fontSize}px sans-serif`;
                ctx.fillStyle = 'rgba(180, 205, 255, 0.72)';
                ctx.fillText(translit, x, textY);
            }
        })

        .nodePointerAreaPaint((node: GraphNode, color: string, ctx: CanvasRenderingContext2D, globalScale: number) => {
            const x = node.x ?? 0;
            const y = node.y ?? 0;
            const isRoot = node['Языковая ветвь'] === ROOT_BRANCH;
            const radius = (isRoot ? 22 : 14) / Math.pow(globalScale, 0.45);

            ctx.beginPath();
            ctx.arc(x, y, radius, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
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
