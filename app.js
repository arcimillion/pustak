require("dotenv").config();
const express=require("express");
const app=express();
const cookieparser= require("cookie-parser");
const path=require("path");
const port=process.env.PORT || 3000;
const db=require("./config/mongooseConnection")
const ownersRouter=require("./routes/ownersRouter");
const usersRouter=require("./routes/usersRouter");
const productsRouter=require("./routes/productsRouter");
const indexRouter = require("./routes/index");
const expressSession= require("express-session");
const flash=require("connect-flash")
  
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieparser());
app.use(
    expressSession({
        resave:false,
        saveUninitialized:false,
        secret: process.env.EXPRESS_SESSION_SECRET || "dev-session-secret",
    })
)
app.use(flash())
app.use((req, res, next) => {
    res.locals.isUserLoggedIn = Boolean(req.cookies.token);
    res.locals.isOwnerLoggedIn = Boolean(req.cookies.owner_token);
    next();
});
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs")

app.use("/owners",ownersRouter); //ctrl+click=magic
app.use("/users",usersRouter);
app.use("/products", productsRouter);
app.use("/", indexRouter);

// Graceful fallback when MongoDB is offline in AI Studio or uploads fail validation
app.use((err, req, res, next) => {
    const msg = err && err.message ? err.message : "";
    if (err && (err.name === "MulterError" || msg === "Only image files are allowed")) {
        req.flash("success", msg || "Invalid image upload");
        return res.redirect("/owners/admin");
    }
    if (
        err.name === "MongooseError" ||
        err.name === "MongoNetworkError" ||
        err.name === "MongoServerSelectionError" ||
        msg.includes("buffering timed out") ||
        msg.includes("Client must be connected")
    ) {
        console.warn("[AI Studio] Database offline — returning fallback response");
        if (req.method === "GET") {
            return res.status(503).json(req.path.endsWith("s") || req.path.endsWith("s/") ? [] : {});
        }
        return res.status(503).json({ error: "Service temporarily unavailable (database offline)" });
    }
    next(err);
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
});