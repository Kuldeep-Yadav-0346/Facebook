import { useMemo, useState } from 'react';
import { resolveMediaUrl } from '../../api/AxiosClient';
import './NetworkGraph.css';

const NODE_SLOTS = [
  { x: 76, y: 66, posClass: 'pos-kunal', shirt: '#3B82F6', female: false },
  { x: 250, y: 62, posClass: 'pos-tamali', shirt: '#7C3AED', female: true },
  { x: 424, y: 66, posClass: 'pos-ankita', shirt: '#10B981', female: true },
  { x: 76, y: 162, posClass: 'pos-jeet', shirt: '#2563EB', glasses: true },
  { x: 250, y: 158, posClass: 'pos-sam', shirt: '#EA580C', female: false },
  { x: 424, y: 162, posClass: 'pos-rohit', shirt: '#4B5563', female: false },
  { x: 76, y: 256, posClass: 'pos-diya', shirt: '#6B7280', female: true },
  { x: 250, y: 256, posClass: 'pos-tithi', shirt: '#6B7280', female: true },
  { x: 424, y: 256, posClass: 'pos-sourav', shirt: '#4B5563', female: false },
];

const SHOWCASE_NAMES = [
  'Kunal',
  'Tamali',
  'Ankita',
  'Jeet',
  'Sam',
  'Rohit',
  'Diya',
  'Tithi',
  'Sourav',
];

function NodeAvatar({ node }) {
  const safeAvatar = resolveMediaUrl(node.avatar_url);
  return (
    <div className="sm-ng-avatar-wrap">
      <div className="sm-ng-avatar">
        {safeAvatar ? (
          <img
            src={safeAvatar}
            alt={node.name}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
            {node.female && (
              <path
                d="M24 46 C24 18, 76 18, 76 46 L80 82 C68 86, 32 86, 20 82 Z"
                fill="#1E2430"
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
              fill="#111827"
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
        )}
      </div>
    </div>
  );
}

export default function NetworkGraph({
  currentUser,
  friends = [],
  onSelectConnection,
}) {
  const nodes = useMemo(() => {
    if (friends.length > 0) {
      const centerPerson = {
        id: currentUser?.id || 'me',
        name: currentUser?.name || 'You',
        username: currentUser?.username,
        avatar_url: currentUser?.avatar_url,
        ...NODE_SLOTS[4],
      };
      const otherSlots = NODE_SLOTS.filter((_, idx) => idx !== 4);
      const friendNodes = friends.slice(0, otherSlots.length).map((f, idx) => ({
        id: f.friend_user_id || f.id,
        name: f.name || f.username || `Friend ${idx + 1}`,
        username: f.username,
        avatar_url: f.avatar_url,
        ...otherSlots[idx],
      }));
      return [centerPerson, ...friendNodes];
    }

    return NODE_SLOTS.map((slot, idx) => ({
      id: `preview-${idx}`,
      name: SHOWCASE_NAMES[idx],
      ...slot,
    }));
  }, [currentUser, friends]);

  const edges = useMemo(() => {
    if (friends.length > 0) {
      const centerId = nodes[0]?.id;
      return nodes.slice(1).map((n) => [centerId, n.id]);
    }
    return [
      ['preview-0', 'preview-1'],
      ['preview-1', 'preview-2'],
      ['preview-0', 'preview-4'],
      ['preview-2', 'preview-4'],
      ['preview-0', 'preview-3'],
      ['preview-3', 'preview-4'],
      ['preview-4', 'preview-5'],
      ['preview-2', 'preview-5'],
      ['preview-3', 'preview-6'],
      ['preview-6', 'preview-7'],
      ['preview-4', 'preview-7'],
      ['preview-7', 'preview-8'],
      ['preview-5', 'preview-8'],
    ];
  }, [friends.length, nodes]);

  const [selectedId, setSelectedId] = useState(null);
  const activeSelectedId = selectedId || nodes[0]?.id;
  const nodeMap = Object.fromEntries(nodes.map((node) => [node.id, node]));

  const handleSelect = (node) => {
    setSelectedId(node.id);
    onSelectConnection?.(node);
  };

  return (
    <section className="sm-card sm-network-card" aria-label="Live Soulmate Network">
      <div className="sm-network-head">
        <h3>
          {friends.length > 0
            ? `Your Soulmate Network • ${friends.length} Connected`
            : 'Your Soulmate Network • Preview'}
        </h3>
        <span className="sm-live-pill">
          <span className="sm-live-dot" />
          Live
        </span>
      </div>

      <div className="sm-ng-stage">
        <svg className="sm-ng-svg" viewBox="0 0 500 320" preserveAspectRatio="none">
          {edges.map(([sourceId, targetId]) => {
            const a = nodeMap[sourceId];
            const b = nodeMap[targetId];
            if (!a || !b) return null;
            const isActive =
              activeSelectedId === sourceId || activeSelectedId === targetId;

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

        {nodes.map((node) => {
          const isSelected = activeSelectedId === node.id;
          const isConnected = edges.some(
            ([a, b]) =>
              (a === activeSelectedId && b === node.id) ||
              (b === activeSelectedId && a === node.id)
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
