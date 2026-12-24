//here i am creating ApiError class that inherits the in-built Error class
//ApiError class will carry both message and status code
//Error class can only carry message 

class ApiError extends Error{
    constructor(statusCode,message,details){
        super(message); //this will call the Error class constructor,which stores the message
        this.statusCode=statusCode; //this is the new object that is being made here
        this.details=details;//details carry optional additional information
        this.isOperational=true; // isOPerational is my own label that means "an expected problem not a code bug"
        Error.captureStackTrace(this,this.constructor); //Error.captureStackTrace is built into  Node js.It records where the error was created,and leaves the constructor itself out of that list
    }

    //static functions means you call it on the class itself
    static badRequest(message,details){
         return new ApiError(400,message,details);
    }

    static unauthorized(message="Unauthorized"){
        return new ApiError(401,message);
    }

    static forbidden(message,details){
        return new ApiError(403,message,details);
    }

    static notFound(message="Not Found"){
        return new ApiError(404,message);
    }

    static conflict(message,details){
        return new ApiError(409,message,details);
    }

    static tooMany(message="Too many requests"){
        return new ApiError(429,message);
    }

    static internal(message="Internal Server Error"){
         return new ApiError(500,message);
    }
}

module.exports=ApiError;
