import { useDispatch, useSelector } from 'react-redux';
import FriendsPanel from '../components/FriendsPanel/FriendsPanel';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  removeFriend,
  respondToFriendRequest,
  searchUsers,
  sendFriendRequest,
} from '../store/slices/friendsSlice';
import { addNotification } from '../store/slices/uiSlice';

export default function FriendsPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectAuthUser);
  const {
    accepted,
    pending,
    blocked,
    onlineUserIds,
    searchResults,
    searchQuery,
    searching,
    actionLoading,
  } = useSelector((state) => state.friends);

  const handleSearchPeople = async (query) => {
    const res = await dispatch(searchUsers(query));
    if (searchUsers.rejected.match(res)) {
      dispatch(
        addNotification({ text: res.payload || 'Search failed.', type: 'error' })
      );
    }
  };

  const handleSendFriendRequest = async (friendId) => {
    const res = await dispatch(sendFriendRequest(friendId));
    if (sendFriendRequest.fulfilled.match(res)) {
      dispatch(
        addNotification({ text: 'Friend request sent!', type: 'success' })
      );
    } else {
      dispatch(
        addNotification({
          text: res.payload || 'Could not send request.',
          type: 'error',
        })
      );
    }
  };

  const handleRespond = async ({ id, friend_id }, status, label) => {
    const res = await dispatch(respondToFriendRequest({ id, friend_id, status }));
    if (respondToFriendRequest.fulfilled.match(res)) {
      dispatch(addNotification({ text: label, type: 'success' }));
    } else {
      dispatch(
        addNotification({
          text: res.payload || 'Could not update friend status.',
          type: 'error',
        })
      );
    }
  };

  const handleRemove = async ({ id, friend_id }) => {
    const res = await dispatch(removeFriend({ id, friend_id }));
    if (removeFriend.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Connection removed.', type: 'info' }));
    } else {
      dispatch(
        addNotification({
          text: res.payload || 'Unable to remove connection.',
          type: 'error',
        })
      );
    }
  };

  return (
    <FriendsPanel
      currentUserId={currentUser?.id}
      acceptedFriends={accepted}
      pendingRequests={pending}
      blockedUsers={blocked}
      onlineUserIds={onlineUserIds}
      searchResults={searchResults}
      searchQuery={searchQuery}
      searching={searching}
      actionLoading={actionLoading}
      onSearchPeople={handleSearchPeople}
      onSendFriendRequest={handleSendFriendRequest}
      onReRequestFriend={(target) =>
        handleRespond(target, 'pending', 'Friend request sent again!')
      }
      onAcceptRequest={(target) =>
        handleRespond(target, 'accepted', 'Friend request accepted!')
      }
      onDeclineRequest={(target) =>
        handleRespond(target, 'declined', 'Friend request declined.')
      }
      onBlockUser={(target) =>
        handleRespond(target, 'blocked', 'User blocked.')
      }
      onRemoveFriend={handleRemove}
    />
  );
}
