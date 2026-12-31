const express= require("express");
const cors=require("cors");
const cookieParser=require("cookie-parser");

const morgan=require("morgan"); // a small middleware library whose sole job is to log each HTTP request passing thru the express pipeline

const env=require("./config/env");
const {connectDB}=require("./config/db");
const {notFound,errorHandler}=require("./middleware/errorHandler");


const healthRouter= require("./routes/health");
const authRouter= require("./routes/auth");
const resumesRouter=require("./routes/resume");
const dashboardRouter=require("./routes/dashboard");
const historyRouter=require("./routes/history");
const insightsRouter=require("./routes/insights");
const versionRouter=require("./routes/versions");

const app = express();

app.set("trust proxy",1);
app.use(
    cors({
        origin:true, //reflect request origin - allows everything while keeping the credetials working
        credentials:true
    })
);

//data arrives as raw text(json).This middleware will convert it into a useable object
app.use(express.json({ limit:"1mb"}));
//smilarly for HTML form data
app.use(express.urlencoded({extended:true,limit:"1mb"}));
//turn the cookie text in the request into an object
app.use(cookieParser());

//this line logs the incoming requests in the terminal during devlopment mode and during production it skips the morgan middleware
if(!env.isProd) app.use(morgan("dev"))

app.use("/api/health",healthRouter);
app.use("/api/auth",authRouter);
app.use("/api/resumes",resumesRouter);
app.use("/api/dashboard",dashboardRouter);
app.use("/api/insights",insightsRouter);
app.use("/api/history",historyRouter);
app.use("/api/versions",versionRouter)


app.use(notFound);
app.use(errorHandler);

async function start(){
    try{
        await connectDB();
        app.listen(env.port,()=>{
            console.log(`Server listening on http://localhost:${env.port} (${env.nodeEnv})`);
        });
    }catch(err){
        console.log("Failed to start server:",err.message);
        process.exit(1);
    }
}


//run if the promise fails and nobody handles it
process.on("unhandledRejection",(reason)=>{
    console.error("Unhandled rejection:",reason);
});

start();  //actually call the function


module.exports=app;