function popup(msg,type="success"){
let p=document.getElementById("popup")
p.textContent=msg
p.className="popup"+(type==="error"?" error":"")
p.classList.add("show")
setTimeout(()=>p.classList.remove("show"),1600)
}

function show(id){
document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"))
document.getElementById(id).classList.add("active")
verifyPanel.style.display="none"
}

function b64uDecode(s){
s=s.replace(/-/g,"+").replace(/_/g,"/")
while(s.length%4)s+="="
return JSON.parse(decodeURIComponent(escape(atob(s))))
}

function b64uEncode(o){
return btoa(JSON.stringify(o))
.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")
}

function copy(el){
navigator.clipboard.writeText(el.value)
popup("Copied")
}
const matrix=document.getElementById("matrix")
const ctx=matrix.getContext("2d")

let mouse={x:innerWidth/2,y:innerHeight/2}
document.addEventListener("mousemove",e=>{mouse.x=e.clientX;mouse.y=e.clientY})

function resize(){matrix.width=innerWidth;matrix.height=innerHeight}
resize();onresize=resize

const chars="01ZORGO#$%".split("")
const font=16
let drops=new Array(Math.floor(innerWidth/font)).fill(1)

function draw(){
ctx.fillStyle="rgba(0,0,0,.1)"
ctx.fillRect(0,0,matrix.width,matrix.height)
ctx.fillStyle="#00ff66"
ctx.font=font+"px monospace"

for(let i=0;i<drops.length;i++){
let x=i*font
let y=drops[i]*font
let t=chars[Math.random()*chars.length|0]

let dx=mouse.x-x, dy=mouse.y-y
let dist=Math.sqrt(dx*dx+dy*dy)

if(dist<220){
let pull=(220-dist)/220
x+=dx*pull*0.25
drops[i]-=pull*1.4
}

ctx.fillText(t,x,y)

if(y>matrix.height&&Math.random()>.96) drops[i]=0
drops[i]+=1.2
}
requestAnimationFrame(draw)
}
draw()
