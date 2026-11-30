import { renderLegend } from './ui/legend.js';
import { renderRootsDesk } from './ui/roots-desk.js';
import { initGraph } from './graph/constellation.js';
import { GraphData } from './types.js';
import { buildCollapsedGraph, buildWordPathGraph } from './graph/tree-utils.js';

async function main() {
    try {
        const res = await fetch('/api/graph');
        const data: GraphData = await res.json();

        renderLegend('legend', data.nodes);
        const graph = buildCollapsedGraph(data);
        const graphView = initGraph('graph', graph);
        renderRootsDesk(
            'roots-desk',
            data,
            (nodeId) => {
                graphView?.graphData(buildWordPathGraph(nodeId, data));
            },
            (rootId) => {
                graphView?.graphData(buildCollapsedGraph(data, rootId));
            }
        );
    } catch (err) {
        console.error('Ошибка загрузки данных графа:', err);
    }
}

main();
