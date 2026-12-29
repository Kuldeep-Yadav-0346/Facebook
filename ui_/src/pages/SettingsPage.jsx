import { Bell, Check, Lock, Mail, Palette, ShieldCheck, Trash2, User } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import ProfileIdentityEditor from '../components/Layout/ProfileIdentityEditor';
import GroupMessageClient from '../service/GroupMessageClient';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  addNotification,
  clearNotifications,
  setThemeSettings,
} from '../store/slices/uiSlice';
import { BLINK_COLORS, THEME_PRESETS } from '../store/themes';
import './SettingsPage.css';

export default function SettingsPage() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);
  const { themeId, blinkColorId, notifications } = useSelector((state) => state.ui);
  const socketConnected = useSelector((state) => state.groupMessages.socketConnected);

  const handleCleanupInactiveGroups = async () => {
    try {
      const res = await GroupMessageClient.cleanupInactiveGroups();
      dispatch(
        addNotification({
          text: `Cleanup finished (${res?.deletedCount ?? 0} inactive groups removed).`,
          type: 'info',
        })
      );
    } catch (err) {
      dispatch(
        addNotification({
          text: err?.message || 'Unable to run inactive group cleanup.',
          type: 'error',
        })
      );
    }
  };

  return (
    <div className="sm-settings-page">
      <section className="sm-card sm-settings-card">
        <div className="sm-settings-head">
          <span className="sm-settings-icon">
            <Palette size={18} />
          </span>
          <div>
            <h2>Theme &amp; Notification Blink</h2>
            <p>Customize your Soulmate accent theme and search bar alert blink color.</p>
          </div>
        </div>

        <div className="sm-settings-theme-grid">
          {THEME_PRESETS.map((preset) => {
            const active = themeId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`sm-settings-theme-tile ${active ? 'is-active' : ''}`}
                onClick={() =>
                  dispatch(setThemeSettings({ themeId: preset.id, blinkColorId }))
                }
              >
                <span
                  className="sm-theme-swatch"
                  style={{ backgroundColor: preset.swatch }}
                >
                  {active && <Check size={14} strokeWidth={3} />}
                </span>
                <div>
                  <strong>{preset.name}</strong>
                  <span>{preset.subtitle}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="sm-settings-blink-bar">
          <span>Blink Notification Color:</span>
          <div className="sm-blink-row">
            {BLINK_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`sm-blink-chip ${
                  blinkColorId === item.id ? 'is-active' : ''
                }`}
                onClick={() =>
                  dispatch(setThemeSettings({ themeId, blinkColorId: item.id }))
                }
              >
                <span
                  className="sm-blink-dot"
                  style={{ backgroundColor: item.color }}
                />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="sm-card sm-settings-card">
        <div className="sm-settings-head">
          <span className="sm-settings-icon">
            <User size={18} />
          </span>
          <div>
            <h2>Profile Name &amp; Avatar</h2>
            <p>Configure how your name and avatar appear across posts, groups, and Spark.</p>
          </div>
        </div>

        <ProfileIdentityEditor user={user} compact />
      </section>

      <section className="sm-card sm-settings-card">
        <div className="sm-settings-head">
          <span className="sm-settings-icon">
            <ShieldCheck size={18} />
          </span>
          <div>
            <h2>Account &amp; Security</h2>
            <p>Authenticated via secure HTTP-only JWT cookies.</p>
          </div>
        </div>

        <div className="sm-settings-info-list">
          <div>
            <span>Display Name</span>
            <strong>{user?.name}</strong>
          </div>
          <div>
            <span>Username</span>
            <strong>@{user?.username}</strong>
          </div>
          <div>
            <span>
              <Mail size={13} /> Email
            </span>
            <strong>{user?.email}</strong>
          </div>
          <div>
            <span>
              <Lock size={13} /> Privacy
            </span>
            <strong>{user?.is_private ? 'Private Account' : 'Public Account'}</strong>
          </div>
          <div>
            <span>
              <ShieldCheck size={13} /> Real-Time Socket
            </span>
            <strong>{socketConnected ? 'Connected (/groups)' : 'Reconnecting'}</strong>
          </div>
        </div>
      </section>

      <section className="sm-card sm-settings-card">
        <div className="sm-settings-head">
          <span className="sm-settings-icon">
            <Bell size={18} />
          </span>
          <div>
            <h2>Notifications &amp; Maintenance</h2>
            <p>Manage alert history or trigger inactive group cleanup.</p>
          </div>
        </div>

        <div className="sm-settings-actions-row">
          <button
            type="button"
            className="sm-btn-ghost"
            onClick={() =>
              dispatch(
                addNotification({
                  text: 'Test notification: search bar blink is active!',
                  type: 'info',
                })
              )
            }
          >
            <Bell size={14} /> Test Blink Alert
          </button>

          <button
            type="button"
            className="sm-btn-ghost"
            onClick={() => dispatch(clearNotifications())}
          >
            Clear Notifications ({notifications.length})
          </button>

          <button
            type="button"
            className="sm-btn-primary"
            onClick={handleCleanupInactiveGroups}
          >
            <Trash2 size={14} /> Cleanup Inactive Groups
          </button>
        </div>
      </section>
    </div>
  );
}
