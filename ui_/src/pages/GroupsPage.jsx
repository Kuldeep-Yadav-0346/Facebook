import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router';
import { APP_ROUTES } from '../api/endpoints';
import GroupsPanel from '../components/GroupsPanel/GroupsPanel';
import groupSocketClient from '../service/groupSocketClient';
import { selectAuthUser } from '../store/slices/authSlice';
import {
  deleteGroupMessage,
  editGroupMessage,
  fetchGroupMessages,
  sendGroupMessage,
  sendTaggedGroupMessage,
} from '../store/slices/groupMessagesSlice';
import {
  addGroupMember,
  deleteGroup,
  exitGroup,
  fetchGroupActivity,
  fetchGroupDetails,
  fetchGroupMembers,
  fetchPendingJoinRequests,
  handleJoinRequest,
  joinGroup,
  removeGroupMember,
  requestToJoinGroup,
  searchGroups,
  setActiveGroupId,
  updateGroup,
  updateMemberRole,
} from '../store/slices/groupsSlice';
import { addNotification, openCreateGroupModal } from '../store/slices/uiSlice';

export default function GroupsPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { groupId: routeGroupId } = useParams();

  const currentUser = useSelector(selectAuthUser);
  const acceptedFriends = useSelector((state) => state.friends.accepted);
  const {
    myGroups,
    discoverGroups,
    activeGroupId,
    membersByGroupId,
    pendingRequestsByGroupId,
    activityByGroupId,
  } = useSelector((state) => state.groups);

  const {
    messagesByGroupId,
    typingUsersByGroupId,
    socketConnected,
    sending,
  } = useSelector((state) => state.groupMessages);

  const resolvedGroupId = routeGroupId || activeGroupId || myGroups[0]?.id || null;
  const activeGroup = myGroups.find((g) => g.id === resolvedGroupId) || null;
  const members = membersByGroupId[resolvedGroupId] || [];
  const isAdmin =
    activeGroup?.user_role === 'admin' ||
    members.some((m) => m.user_id === currentUser?.id && m.role === 'admin');

  useEffect(() => {
    if (routeGroupId && routeGroupId !== activeGroupId) {
      dispatch(setActiveGroupId(routeGroupId));
    }
  }, [dispatch, routeGroupId, activeGroupId]);

  useEffect(() => {
    if (!resolvedGroupId) return undefined;
    dispatch(fetchGroupDetails(resolvedGroupId));
    dispatch(fetchGroupMembers(resolvedGroupId));
    dispatch(fetchGroupMessages({ groupId: resolvedGroupId }));
    dispatch(fetchGroupActivity(resolvedGroupId));
    groupSocketClient.joinGroup(resolvedGroupId);

    return () => {
      groupSocketClient.leaveGroup(resolvedGroupId);
    };
  }, [dispatch, resolvedGroupId]);

  useEffect(() => {
    if (resolvedGroupId && isAdmin) {
      dispatch(fetchPendingJoinRequests(resolvedGroupId));
    }
  }, [dispatch, resolvedGroupId, isAdmin]);

  const handleSelectGroup = (id) => {
    dispatch(setActiveGroupId(id));
    navigate(APP_ROUTES.GROUP_DETAIL(id));
  };

  const handleSearchGroups = (q) => {
    dispatch(searchGroups({ q }));
  };

  const handleSendGroupMessage = async (payload) => {
    const res = await dispatch(sendGroupMessage(payload));
    if (sendGroupMessage.fulfilled.match(res)) return true;
    dispatch(
      addNotification({ text: res.payload || 'Failed to send message.', type: 'error' })
    );
    return false;
  };

  const handleSendTaggedMessage = async (payload) => {
    const res = await dispatch(sendTaggedGroupMessage(payload));
    if (sendTaggedGroupMessage.fulfilled.match(res)) return true;
    dispatch(
      addNotification({
        text: res.payload || 'Failed to send tagged message.',
        type: 'error',
      })
    );
    return false;
  };

  const handleEditMessage = async (payload) => {
    const res = await dispatch(editGroupMessage(payload));
    if (editGroupMessage.fulfilled.match(res)) return true;
    dispatch(
      addNotification({ text: res.payload || 'Failed to edit message.', type: 'error' })
    );
    return false;
  };

  const handleDeleteMessage = async (groupId, messageId) => {
    const res = await dispatch(deleteGroupMessage({ groupId, messageId }));
    if (deleteGroupMessage.rejected.match(res)) {
      dispatch(
        addNotification({ text: res.payload || 'Failed to delete message.', type: 'error' })
      );
    }
  };

  const handleJoinGroup = async (groupId) => {
    const res = await dispatch(joinGroup(groupId));
    if (joinGroup.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Joined group!', type: 'success' }));
      handleSelectGroup(groupId);
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to join group.', type: 'error' })
      );
    }
  };

  const handleRequestJoinPrivate = async (groupId) => {
    const res = await dispatch(requestToJoinGroup(groupId));
    if (requestToJoinGroup.fulfilled.match(res)) {
      dispatch(
        addNotification({
          text: res.payload?.message || 'Join request submitted!',
          type: 'success',
        })
      );
    } else {
      dispatch(
        addNotification({
          text: res.payload || 'Could not submit join request.',
          type: 'error',
        })
      );
    }
  };

  const handleExitGroup = async (groupId) => {
    const res = await dispatch(exitGroup(groupId));
    if (exitGroup.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Exited group.', type: 'info' }));
      navigate(APP_ROUTES.GROUPS);
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to exit group.', type: 'error' })
      );
    }
  };

  const handleUpdateGroup = async (payload) => {
    const res = await dispatch(updateGroup(payload));
    if (updateGroup.fulfilled.match(res)) {
      dispatch(fetchGroupActivity(payload.groupId));
      dispatch(addNotification({ text: 'Group updated.', type: 'success' }));
      return true;
    }
    dispatch(
      addNotification({ text: res.payload || 'Failed to update group.', type: 'error' })
    );
    return false;
  };

  const handleDeleteGroup = async (groupId) => {
    const res = await dispatch(deleteGroup(groupId));
    if (deleteGroup.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Group deleted.', type: 'info' }));
      navigate(APP_ROUTES.GROUPS);
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Failed to delete group.', type: 'error' })
      );
    }
  };

  const handleAddMember = async (groupId, userId) => {
    const res = await dispatch(addGroupMember({ groupId, userId, role: 'member' }));
    if (addGroupMember.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Member added!', type: 'success' }));
      return true;
    }
    dispatch(
      addNotification({ text: res.payload || 'Failed to add member.', type: 'error' })
    );
    return false;
  };

  const handlePromoteMember = async (groupId, memberId, role) => {
    const res = await dispatch(updateMemberRole({ groupId, memberId, role }));
    if (updateMemberRole.fulfilled.match(res)) {
      dispatch(addNotification({ text: `Role updated to ${role}.`, type: 'success' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to update role.', type: 'error' })
      );
    }
  };

  const handleRemoveMember = async (groupId, memberId) => {
    const res = await dispatch(removeGroupMember({ groupId, memberId }));
    if (removeGroupMember.fulfilled.match(res)) {
      dispatch(addNotification({ text: 'Member removed.', type: 'info' }));
    } else {
      dispatch(
        addNotification({ text: res.payload || 'Unable to remove member.', type: 'error' })
      );
    }
  };

  const handleRequestDecision = async (groupId, requestId, status) => {
    const res = await dispatch(handleJoinRequest({ groupId, requestId, status }));
    if (handleJoinRequest.fulfilled.match(res)) {
      dispatch(addNotification({ text: `Request ${status}.`, type: 'success' }));
    } else {
      dispatch(
        addNotification({
          text: res.payload || 'Unable to process join request.',
          type: 'error',
        })
      );
    }
  };

  return (
    <GroupsPanel
      variant="full"
      currentUser={currentUser}
      groups={myGroups}
      suggestedGroups={discoverGroups}
      activeGroupId={resolvedGroupId}
      messages={messagesByGroupId[resolvedGroupId] || []}
      members={members}
      pendingRequests={pendingRequestsByGroupId[resolvedGroupId] || []}
      activity={activityByGroupId[resolvedGroupId] || null}
      typingUsers={typingUsersByGroupId[resolvedGroupId] || {}}
      acceptedFriends={acceptedFriends}
      socketConnected={socketConnected}
      sending={sending}
      onSelectGroup={handleSelectGroup}
      onSearchGroups={handleSearchGroups}
      onSendGroupMessage={handleSendGroupMessage}
      onSendTaggedMessage={handleSendTaggedMessage}
      onEditGroupMessage={handleEditMessage}
      onDeleteGroupMessage={handleDeleteMessage}
      onJoinGroup={handleJoinGroup}
      onRequestJoinPrivate={handleRequestJoinPrivate}
      onExitGroup={handleExitGroup}
      onUpdateGroup={handleUpdateGroup}
      onDeleteGroup={handleDeleteGroup}
      onOpenCreateGroup={() => dispatch(openCreateGroupModal())}
      onAddMember={handleAddMember}
      onPromoteMember={handlePromoteMember}
      onRemoveMember={handleRemoveMember}
      onHandleJoinRequest={handleRequestDecision}
    />
  );
}
