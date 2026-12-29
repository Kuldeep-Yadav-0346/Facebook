import { Home, MessageSquare, PlusCircle, Users, UsersRound } from 'lucide-react';
import SparkLogo from '../Layout/SparkLogo';
import './BottomDock.css';

const DOCK_ITEMS = [
  { id: 'feed', label: 'Feed', icon: Home },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'create', label: 'Create', icon: PlusCircle },
  { id: 'spark', label: 'Spark', icon: SparkLogo },
  { id: 'groups', label: 'Groups', icon: UsersRound },
  { id: 'messages', label: 'Messages', icon: MessageSquare },
];

export default function BottomDock({
  activeTab,
  onSelectTab,
  unreadMessages = 3,
}) {
  return (
    <nav className="sm-bottom-dock" aria-label="Main navigation">
      <div className="sm-dock-pill">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`sm-dock-btn ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
            >
              <span className="sm-dock-icon-wrap">
                <Icon size={18} />
                {item.id === 'messages' && unreadMessages > 0 && (
                  <span className="sm-dock-badge">{unreadMessages}</span>
                )}
              </span>
              <span className="sm-dock-label">{item.label}</span>
              {isActive && <span className="sm-dock-dot" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
