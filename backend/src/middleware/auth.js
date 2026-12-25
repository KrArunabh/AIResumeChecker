//this file is for login check
const env=require("../config/env");
const {verifyToken}=require("../utils/jwt");
const ApiError = require("../utils/ApiError");
const User= require("../models/User");

async function requireAuth(req,res,next){
    try{
        const token=req.cookies?.[env.cookieName];
        if(!token) throw ApiError.unauthorized();

        const payload=verifyToken(token);
        const user=await User.findById(payload.sub); //sub (short for "subject") is the usual name for the user's ID in a token
        if(!user) throw ApiError.unauthorized("Session no longer valid");


        //my later code will be able to use req.user
        req.user=user;
        next();
    }catch(err){
        //catch the typical jwt error using Api error
        if(err.name==="JsonWebTokenError" || err.name==="TokenExpiredError"){
             return next(ApiError.unauthorized("Invalid or expired session"))
        }
        //any other error directly give it to the errorHandler
        next(err);
    }
}

module.exports={ requireAuth };