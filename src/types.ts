/** Узел этимологического графа */
export interface GraphNode {
    '№ узла': number;
    'Лексема': string;
    'Транслитерация': string | null;
    'Реконструировано': 'Да' | 'Нет';
    'Язык': string;
    'Код языка': string;
    'Языковая ветвь': string;
    'Начало периода': number | null;
    'Конец периода': number | null;
    'Значения': string | null;
    'Конечный язык': boolean | number;

    x?: number;
    y?: number;
    vx?: number;
    vy?: number;
    fx?: number;
    fy?: number;

    mergedNodes?: GraphNode[];
}

/** Связь между предком и потомком */
export interface GraphLink {
    '№ связи': number;
    '№ предка': number;
    '№ потомка': number;
    'Слово-предок': string;
    'Язык предка': string;
    'Слово-потомок': string;
    'Язык потомка': string;
    'Тип связи': string;
    'Источник': string | null;
    source?: number | GraphNode;
    target?: number | GraphNode;
}

/** Полный ответ API /api/graph */
export interface GraphData {
    nodes: GraphNode[];
    links: GraphLink[];
}
