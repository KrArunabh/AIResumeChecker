//this file is a zod validation middleware factory for express.
//It checks the incoming requests data(req.body(default),req.params,req.query) against a schema before my controller runs
// and either :-
//1.reaplaces the raw input with cleaned/parsed data and continues or
//2.hands a structured ApiError to my central errorHandler. 

const ApiError= require("../utils/ApiError");

//validate(schema, source) is a factory—you give it a rulebook (schema) and tell it where to look (source, defaulting to "body", or "query" / "params").
//It returns the actual Express middleware (req, res, next) that runs when a request arrives.
const validate=(schema,source="body")=>(req,res,next)=>{
    //req[source] is a dynamic lookup:
    //If source is "body", it reads req.body.
    //If source is "query", it reads req.query.
    //If source is "params", it reads req.params.
    //safeParse checks the data and returns { success: true, data } or { success: false, error } (without crashing/throwing).
    const result=schema.safeParse(req[source]);

    //if the data is invalid run this and Creates a 400 ApiError with the list of field problems (result.error.issues).
    //Hands it to next(...), skipping your controller and going straight to errorHandler.
    if(!result.success){
        return next(ApiError.badRequest("Validation failed",result.error.issues));
    }

    //This code replaces the user's raw data with the checked data(the data that have pass your zod validataion).
    //req is which object to change.
    //source is which property: "body", "query" or "params".
    //The settings object says what to put there and how it behaves.
     Object.defineProperty(req, source, {
        value: result.data,
        writable: true,
        enumerable: true,
        configurable: true,
    });
 //   Setting	          Meaning
//value: result.data	 the data to store
//writable: true	     it can be changed later with =
//enumerable: true	 it shows up when you loop over or list req's own properties
//configurable: true	 it can be redefined or deleted later

    next();
};

module.exports={validate};