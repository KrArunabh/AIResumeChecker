const mongoose = require("mongoose");
const env=require("./env");


//if any unknown query field is there ignore it 
mongoose.set("strictQuery",true);

async function connectDB(){
    const conn=await mongoose.connect(env.mongoUri,{  //wait till connected
        serverSelectionTimeoutMS:10_000, //give up after 10s (_ is only for readibilty 10_000 is same as 10000)
    });
    console.log(
        `MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`,
    );

    mongoose.connection.on("error",(err)=>{
        console.log("MongoDB error:",err.message);
    });
    mongoose.connection.on("disconnected",()=>{
        console.warn("Mongodb disconnected");
    });
}

module.exports={connectDB};