import { useState } from 'react';
import { Lock, ShieldCheck, Users, X } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router';
import { APP_ROUTES } from '../../api/endpoints';
import { createGroup } from '../../store/slices/groupsSlice';
import {
  addNotification,
  closeCreateGroupModal,
} from '../../store/slices/uiSlice';
import './CreateGroupModal.css';

export default function CreateGroupModal() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const isOpen = useSelector((state) => state.ui.createGroupModalOpen);
  const actionLoading = useSelector((state) => state.groups.actionLoading);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [isProtected, setIsProtected] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    setError('');
    dispatch(closeCreateGroupModal());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Group name is required.');
      return;
    }

    setError('');
    const result = await dispatch(
      createGroup({
        name: trimmed,
        description: description.trim() || undefined,
        is_private: isPrivate,
        is_protected: isProtected,
      })
    );

    if (createGroup.fulfilled.match(result)) {
      const created = result.payload;
      dispatch(
        addNotification({
          text: `Group "${trimmed}" created successfully.`,
          type: 'success',
        })
      );
      setName('');
      setDescription('');
      setIsPrivate(false);
      setIsProtected(false);
      dispatch(closeCreateGroupModal());
      if (created?.id) {
        navigate(APP_ROUTES.GROUP_DETAIL(created.id));
      }
    } else {
      setError(result.payload || 'Unable to create group.');
    }
  };

  return (
    <div
      className="sm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-group-modal-title"
      onClick={handleClose}
    >
      <div className="sm-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="sm-modal-head">
          <div className="sm-modal-title-row">
            <span className="sm-modal-icon">
              <Users size={18} />
            </span>
            <div>
              <h2 id="create-group-modal-title">Create New Group</h2>
              <p>Start a real-time space for your community.</p>
            </div>
          </div>
          <button
            type="button"
            className="sm-modal-close"
            aria-label="Close modal"
            onClick={handleClose}
          >
            <X size={18} />
          </button>
        </div>

        <form className="sm-modal-form" onSubmit={handleSubmit}>
          <div className="sm-modal-field">
            <label htmlFor="group-name-input">Group Name</label>
            <input
              id="group-name-input"
              type="text"
              maxLength={100}
              placeholder="e.g. Weekend Explorers"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
            />
          </div>

          <div className="sm-modal-field">
            <label htmlFor="group-desc-input">Description (Optional)</label>
            <textarea
              id="group-desc-input"
              rows={3}
              placeholder="What is this group about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <label className="sm-modal-check">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
            />
            <span>
              <strong>
                <Lock size={13} /> Private Group
              </strong>
              <small>Members must request to join and be approved by an admin.</small>
            </span>
          </label>

          <label className="sm-modal-check">
            <input
              type="checkbox"
              checked={isProtected}
              onChange={(e) => setIsProtected(e.target.checked)}
            />
            <span>
              <strong>
                <ShieldCheck size={13} /> Protected Group
              </strong>
              <small>Exempt this group from 7-day inactive auto-cleanup.</small>
            </span>
          </label>

          {error && (
            <p className="sm-modal-error" role="alert">
              {error}
            </p>
          )}

          <div className="sm-modal-actions">
            <button type="button" className="sm-btn-ghost" onClick={handleClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="sm-btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
