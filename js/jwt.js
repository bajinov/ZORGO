let countdownInterval=null

const jwtToken=document.getElementById("jwtToken")
const jsonBox=document.getElementById("jsonBox")
const algoDisplay=document.getElementById("algoDisplay")
const invalidBanner=document.getElementById("invalidTokenBanner")

function showInvalidBanner(){
invalidBanner.style.display="block"
}

function hideInvalidBanner(){
invalidBanner.style.display="none"
}

jwtToken.addEventListener("input",()=>{

jwtToken.value = jwtToken.value.replace(/\s+/g,"")

// Token removed
if(jwtToken.value.trim()===""){
resetJWTModule()
return
}

try{

let p=jwtToken.value.split(".")
if(p.length<2){
showInvalidBanner()
invalidToken()
return
}

let header=b64uDecode(p[0])
let payload=b64uDecode(p[1])

hideInvalidBanner()

jsonBox.value=JSON.stringify({header,payload},null,2)

let alg=header.alg||"HS256"
algoDisplay.textContent="Detected Algorithm: "+alg

let supported=["HS256","HS384","HS512"]

let html=""
supported.forEach(a=>{
html+=`<span>${a}</span>`
})

if(!supported.includes(alg)){
html+=`<span class="bad">${alg} (Not Symmetric)</span>`
}

document.getElementById("algList").innerHTML=html

analyzeJWT(payload)

}catch{

jsonBox.value=""
algoDisplay.textContent=""
document.getElementById("algList").innerHTML=""

showInvalidBanner()
invalidToken()

}

})

function invalidToken(){

clearInsights()
document.getElementById("insightMsg").textContent="Invalid token"

}

function currentAlg(){
try{
let o=JSON.parse(jsonBox.value)
return o.header.alg||"HS256"
}catch{return "HS256"}
}

function syncJWT(){
try{
let obj=JSON.parse(jsonBox.value)
let parts=jwtToken.value.split(".")
let sig=parts[2]||""
jwtToken.value=b64uEncode(obj.header)+"."+b64uEncode(obj.payload)+"."+sig
popup("Token synced")
}catch{
popup("Invalid JSON","error")
}
}

function resetJWTModule(){

// clear token + json
jwtToken.value=""
jsonBox.value=""

// clear algorithm display
algoDisplay.textContent=""
document.getElementById("algList").innerHTML=""

// hide invalid banner
hideInvalidBanner()

// reset verify panel
verifyPanel.style.display="none"
document.getElementById("verifySecret").value=""

// reset cracker UI
document.getElementById("bar").style.width="0%"
document.getElementById("crackStatus").textContent=""
document.getElementById("wordlistBox").value=""

// clear insights
clearInsights()

}

function openVerify(){
verifyPanel.style.display="block"
}

async function sign(data,secret,alg){

let hash="SHA-256"
if(alg==="HS384") hash="SHA-384"
if(alg==="HS512") hash="SHA-512"

let enc=new TextEncoder()

let key=await crypto.subtle.importKey(
"raw",
enc.encode(secret),
{name:"HMAC",hash:{name:hash}},
false,
["sign"]
)

let sig=await crypto.subtle.sign("HMAC",key,enc.encode(data))

let b=new Uint8Array(sig)
let bin=""

for(let x of b){
bin+=String.fromCharCode(x)
}

return btoa(bin)
.replace(/\+/g,"-")
.replace(/\//g,"_")
.replace(/=+$/,"")
}

async function verifyJWT(){

let t=jwtToken.value.split(".")
let s=document.getElementById("verifySecret").value

if(t.length!==3||!s){
popup("Missing values","error")
return
}

let sig=await sign(t[0]+"."+t[1],s,currentAlg())

if(sig===t[2]){
popup("Valid signature","success")
}else{
popup("Invalid signature","error")
}
}

async function resignJWT(){

try{

let obj=JSON.parse(jsonBox.value)
let secret=prompt("Enter secret:")
if(!secret) return

let h=b64uEncode(obj.header)
let p=b64uEncode(obj.payload)

let sig=await sign(h+"."+p,secret,currentAlg())

jwtToken.value=h+"."+p+"."+sig

popup("Re-signed")

}catch{
popup("Invalid JSON","error")
}
}

const defaultWords=[
"secret",
"password",
"admin",
"jwtsecret",
"123456",
"root",
"letmein"
]

function openCrackScreen(){

show("crackScreen")

document.getElementById("wordlistBox").value=defaultWords.join("\n")
document.getElementById("bar").style.width="0%"
document.getElementById("crackStatus").textContent=""
}

document.getElementById("uploadList").addEventListener("change",()=>{

let f=document.getElementById("uploadList").files[0]
if(!f) return

let r=new FileReader()

r.onload=()=>{
document.getElementById("wordlistBox").value+="\n"+r.result.trim()
}

r.readAsText(f)

})

async function startCrack(){

let t=jwtToken.value.split(".")
if(t.length!==3){
popup("Invalid token","error")
return
}

let words=document.getElementById("wordlistBox").value.split(/\r?\n/).filter(x=>x)
let data=t[0]+"."+t[1]

for(let i=0;i<words.length;i++){

let w=words[i]

document.getElementById("crackStatus").textContent="Trying ➜ "+w
document.getElementById("bar").style.width=((i+1)/words.length*100)+"%"

let sig=await sign(data,w,currentAlg())

if(sig===t[2]){
popup("CRACKED: "+w)
document.getElementById("crackStatus").textContent="SECRET = "+w
return
}
}

document.getElementById("crackStatus").textContent="Cracking completed — Secret not found"
popup("Not found","error")

}

/* =========================
   JWT INSIGHTS ENGINE
========================= */

function formatTime(ts){

let d=new Date(ts*1000)

return new Intl.DateTimeFormat("en-IN",{
timeZone:"Asia/Kolkata",
year:"numeric",
month:"short",
day:"2-digit",
hour:"2-digit",
minute:"2-digit",
second:"2-digit",
hour12:false
}).format(d)+" IST"

}

function formatDuration(ms){

let years=Math.floor(ms/(365*24*3600*1000))
ms%=365*24*3600*1000

let months=Math.floor(ms/(30*24*3600*1000))
ms%=30*24*3600*1000

let days=Math.floor(ms/(24*3600*1000))
ms%=24*3600*1000

let hours=Math.floor(ms/(3600*1000))
ms%=3600*1000

let minutes=Math.floor(ms/(60*1000))
ms%=60*1000

let seconds=Math.floor(ms/1000)
let millis=ms%1000

return `${years}y ${months}m ${days}d ${hours}h ${minutes}m ${seconds}s ${millis}ms`

}

function clearInsights(){

if(countdownInterval){
clearInterval(countdownInterval)
countdownInterval=null
}

document.getElementById("tokenStatus").textContent=""
document.getElementById("iatRaw").textContent=""
document.getElementById("iatHuman").textContent=""
document.getElementById("expRaw").textContent=""
document.getElementById("expHuman").textContent=""
document.getElementById("expRemain").textContent=""
document.getElementById("nbfRaw").textContent=""
document.getElementById("nbfHuman").textContent=""
document.getElementById("insightMsg").textContent=""

}

function analyzeJWT(payload){

clearInsights()

let nowSec=Math.floor(Date.now()/1000)
let found=false

function setField(rawId,timeId,val){

if(!val) return

found=true

document.getElementById(rawId).textContent=val
document.getElementById(timeId).textContent=formatTime(val)

}

setField("iatRaw","iatHuman",payload.iat)
setField("expRaw","expHuman",payload.exp)
setField("nbfRaw","nbfHuman",payload.nbf)

let status=document.getElementById("tokenStatus")
let remain=document.getElementById("expRemain")

if(payload.exp){

let expMs=payload.exp*1000

function updateTimer(){

let diff=expMs-Date.now()

if(diff<=0){

remain.textContent="Expired"
status.innerHTML='<span class="status-expired">TOKEN EXPIRED</span>'

clearInterval(countdownInterval)
countdownInterval=null
return

}

remain.textContent="Expires in: "+formatDuration(diff)

}

updateTimer()
countdownInterval=setInterval(updateTimer,1)

if(nowSec>payload.exp){
status.innerHTML='<span class="status-expired">TOKEN EXPIRED</span>'
}else{
status.innerHTML='<span class="status-valid">TOKEN VALID</span>'
}

}

if(payload.nbf && nowSec<payload.nbf){
status.innerHTML='<span class="status-pending">TOKEN NOT ACTIVE YET</span>'
}

if(!found){
document.getElementById("insightMsg").textContent="No timestamp claims found in this token."
}

}