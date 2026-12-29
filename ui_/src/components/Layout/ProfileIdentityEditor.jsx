import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Lock, Trash2, Upload } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { selectUpdatingProfile, updateUserProfile } from '../../store/slices/authSlice';
import { addNotification } from '../../store/slices/uiSlice';
import UserAvatar, {
  MAX_AVATAR_SIZE_MB,
  validateAvatarFile,
} from './UserAvatar';
import './ProfileIdentityEditor.css';

export default function ProfileIdentityEditor({
  user,
  compact = false,
  onSaved,
  onCancel,
}) {
  const dispatch = useDispatch();
  const updating = useSelector(selectUpdatingProfile);
  const fileInputRef = useRef(null);

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.is_private));
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState('');
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setBio(user?.bio || '');
    setIsPrivate(Boolean(user?.is_private));
    setAvatarFile(null);
    setRemoveAvatar(false);
    setFormError('');
  }, [user?.id, user?.name, user?.bio, user?.is_private, user?.avatar_url]);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const handlePickAvatar = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationMsg = validateAvatarFile(file);
    if (validationMsg) {
      setFormError(validationMsg);
      return;
    }

    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setFormError('');
    setRemoveAvatar(false);
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemoveAvatar = () => {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setAvatarFile(null);
    setAvatarPreviewUrl('');
    setRemoveAvatar(true);
    setFormError('');
  };

  const displayedAvatarUrl = removeAvatar
    ? null
    : avatarPreviewUrl || user?.avatar_url || null;

  const hasExistingOrPickedAvatar = Boolean(avatarPreviewUrl || (!removeAvatar && user?.avatar_url));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFormError('Display name must be between 2 and 100 characters.');
      return;
    }

    setFormError('');
    const payload = {
      name: trimmedName,
      remove_avatar: removeAvatar,
      ...(avatarFile ? { avatarFile } : {}),
      ...(!compact ? { bio: bio.trim(), is_private: isPrivate } : {}),
    };

    const res = await dispatch(updateUserProfile(payload));
    if (updateUserProfile.fulfilled.match(res)) {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
      setAvatarFile(null);
      setAvatarPreviewUrl('');
      setRemoveAvatar(false);
      dispatch(
        addNotification({
          text: 'Profile updated across feed, groups, and Spark.',
          type: 'success',
          toast: true,
        })
      );
      onSaved?.();
    } else {
      setFormError(res.payload || 'Unable to update your profile.');
    }
  };

  return (
    <form className="sm-profile-editor-form" onSubmit={handleSubmit}>
      <div className="sm-profile-avatar-editor">
        <div className="sm-profile-avatar-stage">
          <UserAvatar
            name={name || user?.name || 'Member'}
            avatarUrl={displayedAvatarUrl}
            size={compact ? 64 : 76}
            ring
          />
          <button
            type="button"
            className="sm-avatar-camera-btn"
            aria-label="Choose avatar image"
            onClick={() => fileInputRef.current?.click()}
          >
            <Camera size={14} />
          </button>
        </div>

        <div className="sm-profile-avatar-controls">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sm-hidden-file-input"
            onChange={handlePickAvatar}
          />
          <div className="sm-avatar-btn-row">
            <button
              type="button"
              className="sm-btn-ghost sm-avatar-pick-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} />
              <span>{hasExistingOrPickedAvatar ? 'Change Avatar' : 'Upload Avatar'}</span>
            </button>

            {hasExistingOrPickedAvatar && (
              <button
                type="button"
                className="sm-btn-ghost sm-avatar-remove-btn"
                onClick={handleRemoveAvatar}
              >
                <Trash2 size={14} />
                <span>Remove</span>
              </button>
            )}
          </div>
          <p className="sm-avatar-limit-note">
            Limit: Max {MAX_AVATAR_SIZE_MB} MB · JPG, PNG, WebP, or GIF
            {avatarFile ? ` · Selected: ${avatarFile.name}` : ''}
          </p>
        </div>
      </div>

      <div className="sm-profile-editor-fields">
        <div className="sm-profile-field">
          <label htmlFor={`profile-name-${compact ? 'settings' : 'main'}`}>
            Display Name
          </label>
          <input
            id={`profile-name-${compact ? 'settings' : 'main'}`}
            type="text"
            maxLength={100}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="Your display name"
          />
        </div>

        {!compact && (
          <>
            <div className="sm-profile-field">
              <label htmlFor="profile-bio-input">Bio</label>
              <textarea
                id="profile-bio-input"
                rows={2}
                maxLength={255}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Write a short bio about yourself..."
              />
            </div>

            <label className="sm-profile-privacy-toggle">
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
              />
              <Lock size={14} />
              <span>Private Profile (only approved connections see private details)</span>
            </label>
          </>
        )}
      </div>

      {formError && (
        <p className="sm-profile-editor-error" role="alert">
          {formError}
        </p>
      )}

      <div className="sm-profile-editor-actions">
        {onCancel && (
          <button type="button" className="sm-btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="sm-btn-primary" disabled={updating}>
          <Check size={14} />
          <span>{updating ? 'Saving...' : 'Save Changes'}</span>
        </button>
      </div>
    </form>
  );
}
