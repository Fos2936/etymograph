import { ROOT_BRANCH } from "../config/branches.js";
import type { GraphData, GraphLink, GraphNode } from "../types";

export function extractProtoRoot(data: GraphData): GraphNode[] {
    const childsId = new Set(data.links.map(link => link['№ потомка']));
    return data.nodes.filter(node => node['Языковая ветвь'] === ROOT_BRANCH && !childsId.has(node['№ узла']));
}

export function getLeafDescendants(rootId: number, data: GraphData): GraphNode[] {
    const nodeById = new Map<number, GraphNode>();
    data.nodes.forEach(node => nodeById.set(node['№ узла'], node));

    const evolvingParentIds = new Set<number>();
    data.links.forEach(link => {
        const parent = nodeById.get(link['№ предка']);
        if (link['Тип связи'] !== 'заимствование' && !parent?.['Конечный язык']) {
            evolvingParentIds.add(link['№ предка']);
        }
    });

    const visited = new Set<number>([rootId]);
    const queue = [rootId];
    
    while (queue.length > 0) {
        const currentId = queue.shift();
        if (currentId === undefined) continue;

        data.links.forEach(link => {
            if (link['№ предка'] === currentId) {
                const childsId = link['№ потомка'];
                if (!visited.has(childsId)) {
                    visited.add(childsId);
                    queue.push(childsId);
                }
            } 
        });
    }

    return data.nodes.filter(
        node => node['№ узла'] !== rootId &&
                visited.has(node['№ узла']) &&
                Boolean(node['Конечный язык']) &&
                !evolvingParentIds.has(node['№ узла'])
    );
}


export function buildCollapsedGraph(data: GraphData, rootId?: number): GraphData {
    const protoRoots = (rootId === undefined)
        ? extractProtoRoot(data)
        : extractProtoRoot(data).filter(root => root['№ узла'] === rootId);
    const nodesMap = new Map<number, GraphNode>();
    const links: GraphLink[] = [];

    protoRoots.forEach(root => {
        nodesMap.set(root['№ узла'], root);
        const leaves = getLeafDescendants(root['№ узла'], data);
        leaves.forEach(leaf => {
            nodesMap.set(leaf['№ узла'], leaf)
            links.push({
                '№ связи': -(links.length + 1),
                '№ предка': root['№ узла'],
                '№ потомка': leaf['№ узла'],
                'Слово-предок': root['Лексема'],
                'Язык предка': root['Язык'],
                'Слово-потомок': leaf['Лексема'],
                'Язык потомка': leaf['Язык'],
                'Тип связи': 'Свёрнутая',
                'Источник': null
            });
        });
    });

    return { 
        nodes: [...nodesMap.values()], 
        links 
    }
}

export function buildWordPathGraph(targetNodeId: number, data: GraphData): GraphData {
    const targetNode = data.nodes.find(node => node['№ узла'] === targetNodeId);
    if (!targetNode) return { nodes: [], links: [] };

    let currentGroup: GraphNode = { ...targetNode, mergedNodes: [targetNode] };
    const nodes: GraphNode[] = [currentGroup];
    const links: GraphLink[] = [];
    let currentId: number | undefined = targetNodeId;
    const visited = new Set<number>();

    while (currentId !== undefined && !visited.has(currentId)) {
        visited.add(currentId);

        const link = data.links.find(link => link['№ потомка'] === currentId);
        if (!link) break;

        const parentNode = data.nodes.find(node => node['№ узла'] === link['№ предка']);
        if (!parentNode || visited.has(parentNode['№ узла'])) break;

        const isSameWord =
            parentNode['Лексема'] === currentGroup['Лексема'] &&
            parentNode['Реконструировано'] === currentGroup['Реконструировано'];

        if (isSameWord) {
            currentGroup.mergedNodes!.unshift(parentNode);
        } else {
            const nextGroup: GraphNode = { ...parentNode, mergedNodes: [parentNode] };
            nodes.push(nextGroup);
            links.push({
                ...link,
                '№ предка': nextGroup['№ узла'],
                '№ потомка': currentGroup['№ узла'],
                'Слово-потомок': currentGroup['Лексема'],
                'Язык потомка': currentGroup['Язык']
            });
            currentGroup = nextGroup;
        }
        currentId = parentNode['№ узла'];
    }

    return { nodes, links };
}
