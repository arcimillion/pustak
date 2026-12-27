const mongoose=require('mongoose');
const debug = require("debug")("development:mongoose");
const config= require("config")

mongoose.set("bufferCommands", false);

const mongoUri =
    process.env.MONGODB_URI ||
    (config.has("MONGODB_URI") ? config.get("MONGODB_URI") : "mongodb://127.0.0.1:27017");

mongoose
.connect(`${mongoUri}/pustak`, { serverSelectionTimeoutMS: 2000 })
.then(()=>{
    debug("connected");
})
.catch((err)=>{
    console.warn("MongoDB not connected — some features may not work");
    debug(err);
});
module.exports=mongoose.connection;