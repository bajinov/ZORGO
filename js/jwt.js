const jwtToken=document.getElementById("jwtToken")
const jsonBox=document.getElementById("jsonBox")
const algoDisplay=document.getElementById("algoDisplay")

jwtToken.addEventListener("input",()=>{

// Auto trim whitespace
jwtToken.value = jwtToken.value.replace(/\s+/g,"")

try{
let p=jwtToken.value.split(".")
if(p.length<2) return

let header=b64uDecode(p[0])
let payload=b64uDecode(p[1])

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

}catch{
jsonBox.value=""
algoDisplay.textContent=""
document.getElementById("algList").innerHTML=""
}
})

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
