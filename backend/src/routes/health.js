const express= require("express");
const mongoose=require("mongoose");

const router=express.Router();

router.get("/",(req,res)=>{
    const states=["disconnected","connected","connecting","disconnecting"];
    //               0               1          2             3
    res.status(200).json({
    status: "ok",
    uptime: process.uptime(),  //seconds the process has been running
    //mongoose.connection,readyState is provided by MOngoose.It's a number describing the 
    //connection right now .You don't set it by yourself.
    db: states[mongoose.connection.readyState] || "unknown",
    timestamp: new Date().toISOString(),
});
});

module.exports= router;