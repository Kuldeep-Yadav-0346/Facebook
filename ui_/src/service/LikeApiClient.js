import AxiosClient from "./AxiosClient";

const LikeApiClient = { 
    likePost: (postData) => AxiosClient.post("/user/like/post", postData),
    getLikedPosts: () => AxiosClient.get("/user/all/liked/post"),
    dislikePost: (postData) => AxiosClient.post("/user/dislike/post", postData) 
}

export default LikeApiClient;