import AxiosClient from "../api/AxiosClient";
const PostApiClient = {
  getAllPosts: () => AxiosClient.get("/users/post"),
  getUserPosts: () => AxiosClient.get("/user/post"),
  createPost: (postData) => AxiosClient.post("/user/create/post", postData),
  deletePost: (postId) => AxiosClient.delete(`/user/post/${postId}`),
  searchPosts: (searchCriteria) =>
    AxiosClient.post("/user/search/post", searchCriteria),
  updatePost: (postData) => AxiosClient.put("/user/update/post", postData),
};

export default PostApiClient;