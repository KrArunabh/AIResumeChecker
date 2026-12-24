//this file is the place where all the errors will eventually end up,
//So that all errors have same JSON shape.

//This file is the handler. It catches:
//ApiError notes you created yourself
//Errors from libraries/databases (like Mongoose or Zod) that don't know what ApiError is

const env= require("../config/env");
const ApiError=require("../utils/ApiError");


//notFound:- we don't have that route
//If a request makes it here, no route matched. It creates a 404 ApiError and hands it to errorHandler via next(...).
function notFound(req,res,next){
    next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

//error handler :- format the error and reply back
//express knows this fucntion is an error handler because it has four parameters
function errorHandler(err,req,res,next){
 //if error is already an ApiError,then these values are already set.If it's a plain crash it falls back to 500
    let status=err.statusCode || 500;
    let message= err.message || "Internal Server error";
    let details=err.details;
    //translate know library errors into 400/409:
    //Mongoose ValidationError → 400 ("bad form/data") + clean { field: errorMessage } object
   //Mongoose CastError → 400 (e.g., invalid MongoDB ID format)
    //MongoDB 11000 → 409 (duplicate email/username)
    //Zod ZodError → 400 (schema validation failed)
    if(err.name=== "ValidationError" && err.errors){
        status=400;
        details=Object.fromEntries(
            Object.entries(err.errors).map(([k,v])=>[k,v.message])
        );
        message="Validation failed";
    }else if(err.name==="CastError"){
          status=400;
          message=`Invalid ${err.path}:${err.value}`;
    }else if(err.code===11000){
        status=409;
        message="Duplicate Key";
        details=err.keyValue;
    }else if(err.name==="ZodError"){
        status=400;
        message="Validation failed";
        details=err.issues;
    }

    if(status>=500){
        console.error(`[${req.method} ${req.originalUrl}]`,err);
    }

    //Always sends error.message.
    //Adds details only if there are any.
   //Adds stack (exact file/line trace) only in dev, hidden in production (env.isProd).
    res.status(status).json({
        error:{
            message,
            ...(details ? {details} :  {}),
            ...(env.isProd ?{}:{stack:err.stack}),
        },
    });
}
//Your routes throw/pass ApiError (or a DB throws its own error) →
//next(err) jumps straight to errorHandler →
//  errorHandler normalizes it and sends one consistent { error: ... } JSON response.
module.exports={notFound,errorHandler};




//What err.stack Actually Looks Like
//Error: Route GET /api/does-not-exist not found
  //  at notFound (/app/src/middleware/errorHandler.js:6:10)
   // at Layer.handle [as handle_request] (/app/node_modules/express/lib/router/layer.js:95:5)
   // at trim_prefix (/app/node_modules/express/lib/router/index.js:328:13)

   //read from top to bottom:

//The error message itself.
//The exact file, line number, and column where it was created (errorHandler.js:6:10).
//The chain of Express/Node functions that led to that line.