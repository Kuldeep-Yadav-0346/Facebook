import { useMemo, useState } from 'react';
import UserAvatar from '../Layout/UserAvatar';
import './NetworkGraph.css';

const OUTER_RING_SLOTS = [
  { x: 112, y: 84, leftPct: 22.4, topPct: 26.2, shirt: '#3B82F6', female: false },
  { x: 250, y: 74, leftPct: 50, topPct: 23.1, shirt: '#7C3AED', female: true },
  { x: 388, y: 84, leftPct: 77.6, topPct: 26.2, shirt: '#10B981', female: true },
  { x: 90, y: 170, leftPct: 18, topPct: 53.1, shirt: '#2563EB', glasses: true },
  { x: 410, y: 170, leftPct: 82, topPct: 53.1, shirt: '#4B5563', female: false },
  { x: 122, y: 248, leftPct: 24.4, topPct: 77.5, shirt: '#6B7280', female: true },
  { x: 378, y: 248, leftPct: 75.6, topPct: 77.5, shirt: '#4B5563', female: false },
  { x: 250, y: 266, leftPct: 50, topPct: 83.1, shirt: '#EA580C', female: false },
];

const CENTER_SLOT = {
  x: 250,
  y: 170,
  leftPct: 50,
  topPct: 53.1,
  shirt: '#2563EB',
  female: false,
};

const SHOWCASE_FRIENDS = [
  { name: 'Kunal', username: 'kunal' },
  { name: 'Tamali', username: 'tamali' },
  { name: 'Ankita', username: 'ankita' },
];

function NodeAvatar({ node }) {
  return (
    <UserAvatar
      name={node.name}
      avatarUrl={node.avatar_url}
      size={42}
      isOnline={node.isOnline}
      ring={Boolean(node.isCenter)}
      className="sm-ng-avatar-unified"
    />
  );
}

export default function NetworkGraph({
  currentUser,
  friends = [],
  onlineUserIds = [],
  socketConnected = true,
  onSelectConnection,
}) {
  const nodes = useMemo(() => {
    const centerOnline =
      socketConnected || (currentUser?.id ? onlineUserIds.includes(currentUser.id) : true);

    const centerPerson = {
      id: currentUser?.id || 'me',
      name: currentUser?.name || 'You',
      username: currentUser?.username,
      avatar_url: currentUser?.avatar_url,
      isCenter: true,
      isOnline: centerOnline,
      ...CENTER_SLOT,
    };

    const sourceList = friends.length > 0 ? friends : SHOWCASE_FRIENDS;
    const friendNodes = sourceList
      .slice(0, OUTER_RING_SLOTS.length)
      .map((f, idx) => {
        const friendId = f.friend_user_id || f.id || `preview-${idx}`;
        const isShowcase = friends.length === 0;
        const isOnline = isShowcase ? idx < 2 : onlineUserIds.includes(friendId);
        return {
          id: friendId,
          name: f.name || f.username || `Friend ${idx + 1}`,
          username: f.username,
          avatar_url: f.avatar_url,
          isShowcase,
          isOnline,
          ...OUTER_RING_SLOTS[idx],
        };
      });

    return [centerPerson, ...friendNodes];
  }, [currentUser, friends, onlineUserIds, socketConnected]);

  const edges = useMemo(() => {
    const centerId = nodes[0]?.id;
    return nodes.slice(1).map((n) => [centerId, n.id]);
  }, [nodes]);

  const [selectedId, setSelectedId] = useState(null);
  const activeSelectedId = selectedId || nodes[0]?.id;
  const nodeMap = Object.fromEntries(nodes.map((node) => [node.id, node]));

  const onlineFriendsCount = nodes.slice(1).filter((n) => n.isOnline).length;
  const offlineFriendsCount = nodes.slice(1).length - onlineFriendsCount;

  const handleSelect = (node) => {
    setSelectedId(node.id);
    if (!node.isCenter && !node.isShowcase) {
      onSelectConnection?.(node);
    }
  };

  return (
    <section className="sm-card sm-network-card" aria-label="Live Soulmate Network">
      <div className="sm-network-head">
        <h3>
          {friends.length > 0
            ? `Your Soulmate Network • ${onlineFriendsCount} Online, ${offlineFriendsCount} Offline`
            : 'Your Soulmate Network • Ready to Connect'}
        </h3>
        <span className={`sm-live-pill ${socketConnected ? '' : 'is-offline'}`}>
          <span className="sm-live-dot" />
          {socketConnected ? 'Live' : 'Offline'}
        </span>
      </div>

      <div className="sm-ng-stage">
        <svg className="sm-ng-svg" viewBox="0 0 500 320" preserveAspectRatio="none">
          <g className="sm-ng-radar-rings">
            <circle cx="250" cy="170" r="46" />
            <circle cx="250" cy="170" r="88" />
            <circle cx="250" cy="170" r="132" />
            <circle cx="250" cy="170" r="178" />
            <circle cx="250" cy="170" r="224" />
          </g>

          {edges.map(([sourceId, targetId]) => {
            const a = nodeMap[sourceId];
            const b = nodeMap[targetId];
            if (!a || !b) return null;

            const isOfflineEdge = !a.isOnline || !b.isOnline;
            const isActive =
              activeSelectedId === sourceId || activeSelectedId === targetId;

            const edgeClass = isOfflineEdge
              ? `sm-ng-edge is-offline ${isActive ? 'is-active' : ''}`
              : `sm-ng-edge ${isActive ? 'is-active' : ''}`;

            return (
              <line
                key={`${sourceId}-${targetId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                className={edgeClass}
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
              aria-label={`${node.name} (${node.isOnline ? 'online' : 'offline'})`}
              style={{ left: `${node.leftPct}%`, top: `${node.topPct}%` }}
              className={`sm-ng-node ${isSelected ? 'is-selected' : ''} ${
                !node.isOnline ? 'is-offline' : ''
              } ${!isSelected && !isConnected ? 'is-muted' : ''} ${
                node.isShowcase ? 'is-showcase' : ''
              }`}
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
