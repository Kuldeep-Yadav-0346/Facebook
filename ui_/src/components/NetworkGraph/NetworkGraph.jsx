import { useState } from 'react';
import './NetworkGraph.css';

const GRAPH_NODES = [
  { id: 'kunal', name: 'Kunal', x: 76, y: 66, shirt: '#3B82F6', hair: '#1E2430', posClass: 'pos-kunal' },
  { id: 'tamali', name: 'Tamali', x: 250, y: 62, shirt: '#7C3AED', hair: '#1E2430', female: true, posClass: 'pos-tamali' },
  { id: 'ankita', name: 'Ankita', x: 424, y: 66, shirt: '#10B981', hair: '#111827', female: true, posClass: 'pos-ankita' },
  { id: 'jeet', name: 'Jeet', x: 76, y: 162, shirt: '#2563EB', hair: '#111827', glasses: true, posClass: 'pos-jeet' },
  { id: 'sam', name: 'Sam', x: 250, y: 158, shirt: '#EA580C', hair: '#1E2430', posClass: 'pos-sam' },
  { id: 'rohit', name: 'Rohit', x: 424, y: 162, shirt: '#4B5563', hair: '#1E2430', posClass: 'pos-rohit' },
  { id: 'diya', name: 'Diya', x: 76, y: 256, shirt: '#6B7280', hair: '#1E2430', female: true, posClass: 'pos-diya' },
  { id: 'tithi', name: 'Tithi', x: 250, y: 256, shirt: '#6B7280', hair: '#1E2430', female: true, posClass: 'pos-tithi' },
  { id: 'sourav', name: 'Sourav', x: 424, y: 256, shirt: '#4B5563', hair: '#1E2430', posClass: 'pos-sourav' },
];

const GRAPH_EDGES = [
  ['kunal', 'tamali'],
  ['tamali', 'ankita'],
  ['kunal', 'sam'],
  ['ankita', 'sam'],
  ['kunal', 'jeet'],
  ['jeet', 'sam'],
  ['sam', 'rohit'],
  ['ankita', 'rohit'],
  ['jeet', 'diya'],
  ['diya', 'tithi'],
  ['sam', 'tithi'],
  ['tithi', 'sourav'],
  ['rohit', 'sourav'],
];

function NodeAvatar({ node }) {
  return (
    <div className="sm-ng-avatar-wrap">
      <div className="sm-ng-avatar">
        <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
          {node.female && (
            <path
              d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
              fill={node.hair}
            />
          )}
          <path d="M16 100 C16 75, 84 75, 84 100 Z" fill={node.shirt} />
          <rect x="41" y="60" width="18" height="20" rx="6" fill="#F1C27D" />
          <circle cx="50" cy="44" r="21" fill="#F1C27D" />
          <path
            d={
              node.female
                ? 'M29 42 C30 22, 70 22, 71 42 C64 30, 46 28, 29 42 Z'
                : 'M28 40 C28 19, 72 19, 72 40 C66 28, 34 28, 28 40 Z'
            }
            fill={node.hair}
          />
          {node.glasses ? (
            <g stroke="#111827" strokeWidth="2.4" fill="none">
              <rect x="35" y="38" width="12" height="9" rx="2.5" />
              <rect x="53" y="38" width="12" height="9" rx="2.5" />
              <line x1="47" y1="42" x2="53" y2="42" />
            </g>
          ) : (
            <>
              <circle cx="42.5" cy="43" r="2.3" fill="#111827" />
              <circle cx="57.5" cy="43" r="2.3" fill="#111827" />
            </>
          )}
          <path
            d="M43.5 53 Q50 58 56.5 53"
            stroke="#111827"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}

export default function NetworkGraph({ onSelectConnection }) {
  const [selectedId, setSelectedId] = useState('ankita');
  const nodeMap = Object.fromEntries(GRAPH_NODES.map((node) => [node.id, node]));

  const handleSelect = (node) => {
    setSelectedId(node.id);
    onSelectConnection?.(node);
  };

  return (
    <section className="sm-card sm-network-card" aria-label="Live Soulmate Network">
      <div className="sm-network-head">
        <h3>Your Soulmate Network • Live Connections</h3>
        <span className="sm-live-pill">
          <span className="sm-live-dot" />
          Live
        </span>
      </div>

      <div className="sm-ng-stage">
        <svg className="sm-ng-svg" viewBox="0 0 500 320" preserveAspectRatio="none">
          {GRAPH_EDGES.map(([sourceId, targetId]) => {
            const a = nodeMap[sourceId];
            const b = nodeMap[targetId];
            const isActive = selectedId === sourceId || selectedId === targetId;

            return (
              <line
                key={`${sourceId}-${targetId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={`sm-ng-edge ${isActive ? 'is-active' : ''}`}
              />
            );
          })}
        </svg>

        {GRAPH_NODES.map((node) => {
          const isSelected = selectedId === node.id;
          const isConnected = GRAPH_EDGES.some(
            ([a, b]) =>
              (a === selectedId && b === node.id) ||
              (b === selectedId && a === node.id)
          );

          return (
            <button
              key={node.id}
              type="button"
              aria-label={`${node.name} connection`}
              className={`sm-ng-node ${node.posClass} ${
                isSelected ? 'is-selected' : ''
              } ${!isSelected && !isConnected ? 'is-muted' : ''}`}
              onClick={() => handleSelect(node)}
            >
              <NodeAvatar node={node} />
              <span className="sm-ng-label">{node.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
