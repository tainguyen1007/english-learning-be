require('dotenv').config();
const mongoose=require('mongoose');
const bcrypt=require('bcrypt');
const User=require('../models/User');
async function main(){
 const {ADMIN_EMAIL,ADMIN_PASSWORD,ADMIN_USERNAME}=process.env;
 if(!ADMIN_EMAIL || !ADMIN_USERNAME || !ADMIN_PASSWORD || ADMIN_PASSWORD.length<12 || Buffer.byteLength(ADMIN_PASSWORD)>72) throw new Error('Set ADMIN_EMAIL, ADMIN_USERNAME and ADMIN_PASSWORD (12+ characters, max 72 bytes)');
 await mongoose.connect(process.env.MONGODB_URL); await User.init();
 if(await User.exists({$or:[{email:ADMIN_EMAIL.trim().toLowerCase()},{userName:ADMIN_USERNAME}]})) throw new Error('Account already exists; no changes made');
 await User.create({email:ADMIN_EMAIL,userName:ADMIN_USERNAME,password:await bcrypt.hash(ADMIN_PASSWORD,10),role:'admin',fullName:'Administrator'});
 console.log('Admin created');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
