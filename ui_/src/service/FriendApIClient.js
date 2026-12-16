import AxiosClient from "../api/AxiosClient";
const FriendApiClient = {
  addFriend: (friendData) => AxiosClient.post("/user/add/friend", friendData),
  getFriends: () => AxiosClient.get("/user/friends"),
  deleteFriend: (friendId) =>
    AxiosClient.delete(`/user/delete/friend/${friendId}`),
  updateFriend: (friendData) =>
    AxiosClient.put("/user/update/friend", friendData),
  searchFriends: (searchCriteria) =>
    AxiosClient.post("/user/search/friend", searchCriteria),
};

export default FriendApiClient; 