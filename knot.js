(()=>{
const c=document.querySelector('.shape canvas'),g=c.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false}),stage=c.parentNode,play=document.querySelector('#play');
if(!g){document.querySelector('.swatches').hidden=true;document.querySelector('#demo p').textContent='当前浏览器仅显示静态预览';return}
let prog=g.createProgram()
function shader(type,src){let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(prog,s)}
shader(g.VERTEX_SHADER,`attribute vec3 pos,norm,tan;attribute vec2 uv;uniform vec3 rot;varying vec3 N,P,T;varying vec2 U;
void main(){
vec3 C=cos(rot),S=sin(rot);
mat3 R=mat3(C.z,S.z,0.,-S.z,C.z,0.,0.,0.,1.)*mat3(C.y,0.,-S.y,0.,1.,0.,S.y,0.,C.y)*mat3(1.,0.,0.,0.,C.x,S.x,0.,-S.x,C.x);
P=R*pos;N=R*norm;T=R*tan;U=uv;
gl_Position=vec4(P.xy/3.99,-P.z*.15,1.-P.z*.036);
}`)
shader(g.FRAGMENT_SHADER,`precision highp float;uniform float material;
varying vec3 N,P,T;varying vec2 U;
float soft(float a,float b,float v){return 1.-smoothstep(a,b,v);}
void main(){
vec3 eye=normalize(vec3(0.,0.,27.)-P);
float k=U.x*174.;
float f=sin(k), seam=pow(max(0.,cos(k)),6.);
vec3 n=normalize(N-.19*f*T);
vec3 r=reflect(-eye,n);
float fr=pow(1.-max(dot(eye,n),0.),2.5);
float diff=clamp(.48+.52*dot(n,normalize(vec3(-.6,.85,.65))),0.,1.);
float ao=U.y*(.78+.22*smoothstep(-2.,1.2,P.z));
vec3 col=mix(vec3(.012,.019,.125),vec3(.045,.235,1.),pow(diff,1.5));
col+=vec3(.03,.18,.53)*soft(.0,.6,abs(r.y-.38*r.x-.27));
col+=vec3(.29,.56,1.)*soft(.04,.27,abs(r.y-.42*r.x-.46))*smoothstep(-.6,.4,r.z);
col+=vec3(.85,.96,1.)*soft(.005,.056,abs(r.y-.42*r.x-.46))*smoothstep(.1,.85,r.z);
col+=vec3(.55,.81,1.)*soft(.015,.19,abs(r.x+.26*r.y-.68))*smoothstep(-.3,1.,r.y);
col+=vec3(.32,.56,1.)*pow(max(0.,dot(r,normalize(vec3(.4,-.76,.2)))),8.);
col=mix(col,vec3(.48,.74,1.),.8*fr);
col*=ao*(1.-.34*seam);
col+=vec3(.19,.38,1.)*pow(max(0.,cos(k-.68)),12.)*diff;
float v=dot(col,vec3(.22,.48,.3));if(material>.5 && material<1.5){col=vec3(.94,.965,1.)*smoothstep(.045,.69,v)+.1*fr;}else if(material>1.5){col=vec3(col.b*1.12,col.g*1.45,col.r*.88);}
gl_FragColor=vec4(col,1.);
}`)
g.linkProgram(prog);g.useProgram(prog)
const {sin,cos,PI,hypot}=Math, curve=t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.12*sin(3*t)],unit=a=>a.map(v=>v/hypot(...a)),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
let vs=[],ix=[],m=560,l=68,centers=Array.from({length:90},(_,i)=>curve(2*PI*i/90))
for(let i=0;i<=m;i++){
 let t=i*2*PI/m,p=curve(t),T=unit(sub(curve(t+.0001),curve(t-.0001))),A=unit(cross(T,[0,0,1])),B=cross(T,A)
 for(let j=0;j<=l;j++){
 let v=j*PI*2/l,n=A.map((a,b)=>a*cos(v)+B[b]*sin(v)),q=p.map((a,b)=>a+.79*n[b]),occ=0;
 for(let h=0;h<90;h++){let d=centers[h],x=d[0]-q[0],y=d[1]-q[1],z=d[2]-q[2],r=x*x+y*y+z*z;occ+=Math.max(0,x*n[0]+y*n[1]+z*n[2])/(r*r+.012)}
 vs.push(...q,...n,...T,t,Math.exp(-.18*occ))
 let a=i*(l+1)+j,b=a+l+1;if(i<m&&j<l)ix.push(a,b,b+1,a,b+1,a+1)
 }}
function buf(target,data){g.bindBuffer(target,g.createBuffer());g.bufferData(target,data,g.STATIC_DRAW)}
buf(g.ARRAY_BUFFER,new Float32Array(vs));buf(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix))
;['pos','norm','tan','uv'].forEach((name,i)=>{let a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,i===3?2:3,g.FLOAT,false,44,i*12)})
g.enable(g.DEPTH_TEST)
let rot=g.getUniformLocation(prog,'rot'),x=.31,y=-.36,z=.36,time=0,drag,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,last=0,frame
function draw(){g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform3f(rot,x+.12*sin(time*.6),y+.21*sin(time*.46),z+time*.095);g.drawElements(g.TRIANGLES,ix.length,g.UNSIGNED_SHORT,0)}
function tick(now){if(!visible||!playing||document.hidden||drag)return;let dt=now-last;if(dt>32){time+=Math.min(.05,dt*.001);last=now;draw()}frame=requestAnimationFrame(tick)}
function run(){cancelAnimationFrame(frame);play.setAttribute('aria-label',playing?'暂停旋转':'继续旋转');play.textContent=playing?'暂停':'旋转';frame=requestAnimationFrame(tick)}
function resize(){let s=Math.min(1450,Math.ceil(c.clientWidth*Math.min(devicePixelRatio,2)));c.width=c.height=s;g.viewport(0,0,s,s);draw()}
let swatches=[...document.querySelectorAll('.swatches button')];swatches.forEach((b,i)=>b.onclick=()=>{swatches.forEach(a=>a.setAttribute('aria-pressed',a===b));g.uniform1f(g.getUniformLocation(prog,'material'),i);draw()})
c.addEventListener('webglcontextlost',()=>stage.classList.remove('ready'))
new ResizeObserver(resize).observe(c);resize();stage.classList.add('ready')
new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(c)
document.addEventListener('visibilitychange',run);play.onclick=()=>{playing=!playing;run()}
c.onpointerdown=e=>{drag=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)}
c.onpointermove=e=>{if(drag){y+=(e.clientX-drag[0])*.009;x+=(e.clientY-drag[1])*.009;drag=[e.clientX,e.clientY];draw()}}
c.onlostpointercapture=()=>{drag=null;run()}
c.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();x+=({ArrowUp:-.18,ArrowDown:.18}[e.key]||0);y+=({ArrowLeft:-.18,ArrowRight:.18}[e.key]||0);draw()}}
run()
})()


