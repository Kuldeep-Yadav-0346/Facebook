import AxiosClient from "../api/AxiosClient";
const CommentsApiClient = {
    createComment: (commentData) => AxiosClient.post("/user/comment", commentData),
    deleteComment: (commentData) => AxiosClient.delete("/user/delete/comment", { data: commentData }),
    updateComment: (commentData) => AxiosClient.put("/user/update/comment", commentData)        
}
export default CommentsApiClient;