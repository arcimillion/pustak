const mongoose=require('mongoose');
const { useDebugValue } = require('react');
const debug = require("debug")("development:mongoose");
mongoose.connect("mongodb://127.0.0.1:27017/pustak")
.then(()=>{
    debug("connected");
})
.catch((err)=>{
    debug(err);
});
module.exports=mongoose.connection;