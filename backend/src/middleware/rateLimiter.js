const {rateLimit,ipKeyGenerator}=require("express-rate-limit");
//This file defines two Express rate-limiting middlewares using express-rate-limit to stop abuse, spam, or brute-force attempts on specific routes:
//analyzeLimiter — Tight cap for expensive/AI/analysis endpoints.
//authLimiter — Wider window for login/signup/auth endpoints.

//Both limiters use the same core headers and disabled legacy headers:

//->windowMs — Time window in milliseconds before counters reset.
//->limit — Max requests allowed per key inside that window.
//->standardHeaders: "draft-7" — Sends modern RateLimit headers (per IETF draft-7) so clients know remaining quota/reset timing.
//->legacyHeaders: false — Turns off older X-RateLimit-* headers.
//->message — JSON body returned with HTTP 429 Too Many Requests when the limit is exceeded.


//Draft-7 defines a combined RateLimit response header containing limit, remaining,
//  and reset (alongside policy/window info like RateLimit-Policy where used):
//RateLimit: limit=5, remaining=4, reset=60

const analyzeLimiter=rateLimit({
    windowMs:60*1000, //1 minute
    limit:5,
    standardHeaders:"draft-7",
    legacyHeaders:false,
    keyGenerator:(req,res)=>
        req.user?._id?.toString() || ipKeyGenerator(req,res),
    message:{
        error:{message:"Too many analyses -- please wait a minute and retry."},
    },
});
//analyzed limiter:-
//Allows 5 requests per minute.
//Per-user first, IP fallback: If the request is already authenticated (req.user._id), it tracks that user; otherwise it falls back to ipKeyGenerator(req, res) (the library's IPv6-safe IP key helper).
//req.user?._id?.toString() — If the user is logged in, use their MongoDB user ID as the key (e.g. "65f1a2..."). That way 5 analyses per minute is per user, not shared with everyone else on the same Wi-Fi/office/NAT IP.
//|| — If they are not logged in (so req.user is missing), fall back to the IP address.
//ipKeyGenerator(req, res) — A helper from express-rate-limit that turns the requester's IP into a safe key (handling IPv6 properly so someone can't bypass limits easily).




const authLimiter=rateLimit({
    windowMs:15*60*1000,
    limit:30,
    standardHeaders:"draft-7",
    legacyHeaders:false,
    keyGenerator:(req,res)=> ipKeyGenerator(req,res),
    message:{
        error:{message:"Too many auth attempts -- please wait and retry"},
    },
});
//Allows 30 requests per 15 minutes.
//Tracks purely by IP via ipKeyGenerator(req, res) (since unauthenticated users don't have req.user yet).

module.exports={analyzeLimiter,authLimiter};