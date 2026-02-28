import { ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, useNodesState, useEdgesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const nodeStyles = {
  card: {
    background: 'var(--lex-card)',
    border: '1px solid var(--lex-border)',
    borderRadius: 8,
    padding: '10px 14px',
    minWidth: 120,
    fontSize: 12,
    color: 'var(--lex-text)',
  },
  source: { borderLeft: '4px solid #8b949e' },
  process: { borderLeft: '4px solid var(--lex-cyan)' },
  storage: { borderLeft: '4px solid var(--lex-blue)' },
  api: { borderLeft: '4px solid var(--lex-green)' },
  ui: { borderLeft: '4px solid var(--lex-purple)' },
};

function CardNode({ data, selected }) {
  const style = { ...nodeStyles.card, ...(nodeStyles[data.variant] || {}), ...(selected ? { boxShadow: '0 0 0 2px var(--lex-cyan)' } : {}) };
  return (
    <div style={style}>
      <div style={{ fontWeight: 600, color: 'var(--lex-cyan)', marginBottom: data.description ? 4 : 0 }}>{data.label}</div>
      {data.description && <div style={{ fontSize: 11, color: '#8b949e' }}>{data.description}</div>}
    </div>
  );
}

const nodeTypes = { card: CardNode };

const initialNodes = [
  { id: 'source', type: 'card', position: { x: 20, y: 80 }, data: { label: 'lexml_urns.json', description: 'Fonte dos documentos', variant: 'source' } },
  { id: 'import', type: 'card', position: { x: 220, y: 80 }, data: { label: 'Import', description: 'mongoimport / stream', variant: 'process' } },
  { id: 'mongo', type: 'card', position: { x: 420, y: 80 }, data: { label: 'MongoDB', description: 'regulations + traces', variant: 'storage' } },
  { id: 'map-urns', type: 'card', position: { x: 320, y: 200 }, data: { label: 'map-urns', description: 'tipo + referências', variant: 'process' } },
  { id: 'map-trace', type: 'card', position: { x: 320, y: 290 }, data: { label: 'map-urns-trace', description: 'quem cita quem', variant: 'process' } },
  { id: 'api', type: 'card', position: { x: 620, y: 80 }, data: { label: 'API Express', description: '/regulations, /stats', variant: 'api' } },
  { id: 'lista', type: 'card', position: { x: 820, y: 0 }, data: { label: 'Lista', description: 'navegar, filtrar', variant: 'ui' } },
  { id: 'mapa', type: 'card', position: { x: 820, y: 80 }, data: { label: 'Mapeamento URN', description: 'ID → trace', variant: 'ui' } },
  { id: 'stats', type: 'card', position: { x: 820, y: 160 }, data: { label: 'Estatísticas', description: 'totais por tipo', variant: 'ui' } },
  { id: 'doc', type: 'card', position: { x: 820, y: 240 }, data: { label: 'Documento', description: '/doc/:id + JSON', variant: 'ui' } },
];

const initialEdges = [
  { id: 'e1', source: 'source', target: 'import' },
  { id: 'e2', source: 'import', target: 'mongo' },
  { id: 'e3', source: 'mongo', target: 'map-urns' },
  { id: 'e4', source: 'mongo', target: 'map-trace' },
  { id: 'e5', source: 'map-urns', target: 'mongo' },
  { id: 'e6', source: 'map-trace', target: 'mongo' },
  { id: 'e7', source: 'mongo', target: 'api' },
  { id: 'e8', source: 'api', target: 'lista' },
  { id: 'e9', source: 'api', target: 'mapa' },
  { id: 'e10', source: 'api', target: 'stats' },
  { id: 'e11', source: 'api', target: 'doc' },
];

export default function BrazFlowDiagram() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  return (
    <div style={{ width: '100%', height: 380, background: 'var(--lex-bg)', borderRadius: 8, border: '1px solid var(--lex-border)', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={1.5}
        defaultEdgeOptions={{ style: { stroke: 'var(--lex-border)' }, type: 'smoothstep' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="var(--lex-border)" gap={16} />
        <Controls showInteractive={false} style={{ button: { background: 'var(--lex-card)' } }} />
        <MiniMap nodeColor={(n) => (n.data.variant === 'ui' ? 'var(--lex-purple)' : n.data.variant === 'api' ? 'var(--lex-green)' : 'var(--lex-cyan)')} maskColor="rgba(0,0,0,0.6)" />
      </ReactFlow>
    </div>
  );
}
