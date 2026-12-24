const jwt=require("jsonwebtoken");
const env=require("../config/env");

//a jwt is basically a signed string that acts like an ID card.The server gives it to the user at the time of login and verifies it at later requests.


function signToken(payload){  //creates a token
    return jwt.sign(payload,env.jwtSecret,{expiresIn:env.jwtExpiresIn});
}
//payload is the data to store such as {id:user._id}.Anyone holding the token can read it,so never puts passwords in it
//jwtSecret IS THE key used to sign it ,so a changed token is detected.
//jwt.verify returns the data or return the error if the token is invalid or expired 

function verifyToken(token){ //verify a token
    return jwt.verify(token,env.jwtSecret);
}


//cookieOptions hold the settings for the the cookie that carries the token:
//Option	            Meaning
//httpOnly:true	    frontend JavaScript can't read it
//secure   	        sent only over HTTPS (in production)
//sameSite	        controls sending from other sites: "none" allows it, "lax" restricts it
//maxAge	        lasts 7 days, written in milliseconds
//path: "/"	        Cookie is sent on all routes of your domain, not just a single sub-path.
const cookieOptions={
    httpOnly:true,
    secure:env.isProd,
    sameSite:env.isProd?"none":"lax",
    maxAge:7*24*60*60*1000,
    path:"/",
};
//use it like this: res.cookie(env.cookieName, token, cookieOptions).
module.exports={signToken,verifyToken,cookieOptions};