//a safety wrapper if the async route fails, the error is sent to the errorHandler
//fn is my route function
const asyncHandler=(fn)=>(req,res,next)=>{
    Promise.resolve(fn(req,res,next)).catch(next);
}
//.catch(next) says "if it fails, call next(error)", which takes Express to errorHandler.
module.exports=asyncHandler;