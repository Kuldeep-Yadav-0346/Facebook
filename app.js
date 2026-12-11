import  express from "express";
import cors from 'cors'
import helmet from 'helmet'
import { config } from "dotenv";
import UserRoutes from './routes/user.routes.js'
import  PostRoutes from './routes/post.routes.js'
import CommentRoutes from "./routes/comments.routes.js"
import FriendsRouter from './routes/friends.routes.js'
import LikesRouter from './routes/likes.routes.js'

config()
const PORT = process.env.PORT || 3000 ;

const app = express()

app.use(express.json())
app.use(helmet())
app.use(cors({
    origin:'*',
    methods:'*'
}))



app.use('/v1/user',UserRoutes);
app.use('/v1',PostRoutes);
app.use('/v1',CommentRoutes);
app.use('/v1',FriendsRouter);
app.use('/v1',LikesRouter)

app.get('/',(req,res)=>{
     return res.status(200).json({
        massage:'sever is running '
     })
})

app.listen(PORT,()=>{
    console.log(`your application is runing at ${PORT}`);
    
})