const express=require("express");
const app=express();
const cookieparser= require("cookie-parser");
const path=require("path");
const port=3000;
const db=require("./config/mongooseConnection")
const ownersRouter=require("./routes/ownersRouter");
const usersRouter=require("./routes/usersRouter");
const productsRouter=require("./routes/productsRouter");
const indexRouter = require("./routes/index");
const expressSession= require("express-session");
const flash=require("connect-flash")
require("dotenv").config();
  
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(cookieparser());
app.use(
    expressSession({
        resave:false,
        saveUninitialized:false,
        sacret: process.allowedNodeEnvironmentFlags.EXPRESS_SESSION_SECRET,
    })
)
app.use(flash())
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs")

app.use("/owners",ownersRouter); //ctrl+click=magic
app.use("/users",usersRouter);
app.use("/products", productsRouter);
app.use("/", indexRouter);

app.listen(port);