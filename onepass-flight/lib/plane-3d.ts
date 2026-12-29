// A passenger plane built from numbers and drawn with plain WebGL2, so no 3D package or model file is needed.
// 1 unit = 5 m, nose at +x, up +y, right wing +z.
type Point = number[];
type Grid = Point[][] & {closed?:boolean};
export type Pose = {yaw:number;pitch:number;roll:number;x:number;y:number;distance:number;time:number};

// Returns null when the device cannot draw 3D smoothly. The caller then keeps the photo.
export function plane3d(canvas:HTMLCanvasElement):((pose:Pose)=>void)|null {
 const gl=canvas.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:true,failIfMajorPerformanceCaveat:true});if(!gl)return null;
 const V:number[]=[],I:number[]=[];let base=0;
 const add=(grid:Grid,mat:number,flip:boolean)=>{ // grid[i][j]=[x,y,z], smooth normals across the grid
  const n=grid.length,m=grid[0].length,N=grid.map(r=>r.map(()=>[0,0,0]));
  const tri=(a:Point,b:Point,c:Point)=>{const [A,B,C]=[a,b,c].map(([i,j])=>grid[i][j]),u=B.map((v,k)=>v-A[k]),w=C.map((v,k)=>v-A[k]);let q=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(flip)q=q.map(v=>-v);for(const [i,j] of [a,b,c])q.forEach((v,k)=>N[i][j][k]+=v);I.push(...[a,b,c].map(([i,j])=>base+i*m+j))};
  for(let i=0;i<n-1;i++)for(let j=0;j<m-1;j++){tri([i,j],[i+1,j],[i+1,j+1]);tri([i,j],[i+1,j+1],[i,j+1])}
  if(grid.closed)for(let i=0;i<n;i++)for(let k=0;k<3;k++)N[i][0][k]=N[i][m-1][k]=N[i][0][k]+N[i][m-1][k];
  grid.forEach((r,i)=>r.forEach((p,j)=>{const q=N[i][j],l=Math.hypot(...q)||1;V.push(...p,q[0]/l,q[1]/l,q[2]/l,mat)}));base+=n*m};
 const lathe=(prof:Point[],cz:number,mat:number,seg=48)=>{const g:Grid=prof.map(([x,r,cy,sq=1])=>Array.from({length:seg+1},(_,j)=>{const a=j/seg*Math.PI*2;return[x,cy+Math.sin(a)*r*sq,cz+Math.cos(a)*r]}));g.closed=true;add(g,mat,false)};
 // body
 const R=.395,body:Point[]=[];
 for(let i=0;i<=22;i++){const s=i/22,x=3.75-1.15*s*s,k=(3.75-x)/1.15,r=R*Math.pow(1-Math.pow(1-k,2.1),.56);body.push([x,Math.max(r,.001),-.075*(1-k)*(1-k)])}
 for(let i=1;i<=20;i++)body.push([2.6-i*.2,R,0]);
 for(let i=1;i<=24;i++){const s=i/24,r=R*(1-.86*Math.pow(s,1.55));body.push([-1.4-2.35*s,r,(R-r)*.72])}
 body.push([-3.79,.001,.25]);lathe(body,0,0,64);
 // surfaces: sections [x of leading edge, y, z, chord, thickness]
 const foil=(secs:Point[],mat:number,mirror:boolean)=>{const M=16,g:Grid=secs.map(([x,y,z,c,t],i)=>{const a=secs[Math.max(0,i-1)],b=secs[Math.min(secs.length-1,i+1)];let dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dy,dz)||1;const ny=dz/l,nz=-dy/l,row:Point[]=[];
   for(let j=0;j<=2*M;j++){const up=j<=M,s=up?1-j/M:(j-M)/M,u=s*s,h=5*t*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u*u*u-.1036*u*u*u*u)*c*(up?1.15:-.85);row.push([x-u*c,y+ny*h,(z+nz*h)*(mirror?-1:1)])}return row});add(g,mat,!mirror);
   const e=g[g.length-1],n=e.length,c:Grid=[];for(let j=0;j<=M;j++)c.push([e[j],e[n-1-j]]);add(c,mat,mirror)};
 for(const m of [false,true]){
  foil([[1.0,-.22,.1,1.42,.14],[.8,-.2,.42,1.2,.135],[.36,-.12,1.28,.76,.12],[-.24,-.02,2.3,.54,.11],[-.78,.07,3.24,.34,.1],[-.85,.1,3.38,.31,.1],[-.93,.18,3.48,.27,.1],[-1.02,.32,3.54,.21,.1],[-1.16,.6,3.6,.1,.1]],1,m);
  foil([[-2.72,.14,.05,.86,.1],[-3.0,.2,.45,.62,.1],[-3.44,.31,1.24,.3,.09]],1,m);
  const z=m?-1.16:1.16,y=-.43;
  lathe([[1.17,.2,y],[1.2,.212,y],[1.19,.226,y]],z,5,40);
  lathe([[1.19,.226,y],[1.1,.243,y],[.9,.252,y],[.65,.246,y],[.4,.225,y],[.2,.19,y],[.2,.17,y]],z,3,40);
  lathe([[1.0,.001,y],[1.0,.188,y],[1.17,.2,y]],z,4,40);
  lathe([[.2,.172,y],[.1,.12,y],[.02,.1,y],[-.16,.001,y]],z,5,32);
  foil([[.92,y+.2,z*(m?-1:1),.95,.07],[.72,y+.3,z*(m?-1:1)+.001,.95,.06],[.44,-.13,z*(m?-1:1)+.002,.6,.06]],1,m);
  for(const [zz,x] of [[.75,-.3],[1.7,-.4],[2.45,-.62]])lathe([[x+.36,.001,-.24+zz*.09],[x+.2,.034,-.245+zz*.09],[x-.05,.03,-.235+zz*.09],[x-.26,.001,-.2+zz*.09]],m?-zz:zz,1,12);
 }
 foil([[-1.75,.36,0,1.7,.03],[-2.2,.42,.0001,1.28,.07],[-2.42,.6,.0002,1.08,.085],[-3.12,1.5,.0003,.46,.085]],2,false);
 {const g:Grid=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI,row:Point[]=[];for(let j=0;j<=32;j++){const b=j/32*Math.PI*2;row.push([.2+Math.cos(a)*1.3,-.24+Math.sin(a)*Math.sin(b)*.215,Math.sin(a)*Math.cos(b)*.42])}g.push(row)}g.closed=true;add(g,1,false)}
 const vs=`#version 300 es
 in vec3 p,n;in float m;uniform mat4 M,P;out vec3 O,N,W;flat out float T;void main(){O=p;T=m;N=mat3(M)*n;vec4 w=M*vec4(p,1.);W=w.xyz;gl_Position=P*w;}`;
 const fs=`#version 300 es
 precision highp float;in vec3 O,N,W;flat in float T;uniform sampler2D text;uniform float time;out vec4 o;
 float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
 float in_(float d){float w=max(fwidth(d),.0008);return 1.-smoothstep(-w,w,d);}
 float edge(float d,float t){return in_(abs(d)-t);}
 void main(){vec3 n=normalize(N),v=normalize(-W);if(dot(n,v)<0.)n=-n;
 vec3 navy=vec3(.012,.05,.095),orange=vec3(.62,.12,.018),c=vec3(.86,.88,.9);float gloss=70.,ks=.32,glass=0.;
 int t=int(T+.5);
 if(t==0){
  if(O.x>-2.05&&O.x<2.62){float x=mod(O.x,.106)-.053;float gap=step(.09,abs(O.x-.55));glass=in_(box(vec2(x,O.y-.105),vec2(.023,.034),.02))*gap;}
  float dr=min(box(vec2(O.x-2.82,O.y-.03),vec2(.085,.19),.03),box(vec2(O.x+2.3,O.y-.06),vec2(.075,.17),.03));
  dr=min(dr,box(vec2(O.x-.55,O.y-.1),vec2(.05,.095),.02));c=mix(c,c*.55,edge(dr,.004));
  // cockpit
  float top=.225-(O.x-3.12)*.32,bot=.105-(O.x-3.12)*.04;
  if(O.x>3.1&&O.x<3.62){float d=max(max(O.y-top,bot-O.y),max(3.14+(O.y-.1)*.5-O.x,O.x-3.56));float bar=min(min(abs(O.x-3.27-(O.y-.1)*-.25)-.007,abs(O.x-3.4)-.007),abs(O.z)-.006);glass=max(glass,in_(max(d,-bar)));}
  // name on both sides
  vec2 uv=vec2((O.x-1.0)/1.5,(O.y-.185)/.17);if(O.z<0.)uv.x=1.-uv.x;
  vec4 k=texture(text,vec2(uv.x,1.-uv.y));if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){c=mix(c,k.b>k.r?navy:orange,k.a);}
  float sweep=O.x+2.0+(O.y-.1)*.9;c=mix(c,navy,in_(sweep+.32));c=mix(c,orange,in_(abs(sweep+.24)-.045));
  c*=1.-.25*smoothstep(-.1,-.38,O.y);
 }else if(t==1){c=vec3(.7,.73,.76);ks=.4;if(abs(O.z)>3.4)c=navy;
 }else if(t==2){float s=O.x+2.95+(O.y-.95)*.72;c=navy;c=mix(c,orange,in_(abs(s)-.05));c=mix(c,vec3(.86),in_(abs(s-.115)-.018));
 }else if(t==3){c=vec3(.84,.86,.88);c=mix(c,navy,in_(.42-O.x));
 }else if(t==4){vec2 q=vec2(abs(O.z)-1.16,O.y+.43);float a=atan(q.y,q.x)*18./6.2832+time*7.;float b=abs(fract(a)-.5);c=vec3(.03)+vec3(.1)*b;float r=length(q);c=mix(c,vec3(.35),in_(r-.045));ks=.1;
 }else{c=vec3(.42,.45,.48);ks=1.;gloss=40.;}
 if(glass>0.){c=mix(c,vec3(.01,.018,.028),glass);ks=mix(ks,1.1,glass);gloss=mix(gloss,120.,glass);}
 vec3 L=normalize(vec3(.45,.8,.5)),h=normalize(L+v);float d=max(dot(n,L),0.);
 vec3 sky=mix(vec3(.2,.32,.45),vec3(.36,.52,.72),n.y*.5+.5);
 vec3 col=c*(sky*.85+vec3(1.25,1.17,1.05)*d);
 float f=pow(1.-max(dot(n,v),0.),4.);vec3 r=reflect(-v,n);vec3 env=mix(vec3(.5,.6,.7),vec3(.06,.2,.42),smoothstep(-.25,.7,r.y));
 col+=env*(f*.55+ks*.13)+vec3(1.,.95,.85)*pow(max(dot(n,h),0.),gloss)*ks*1.4;
 col=col/(1.+col*.22);o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}`;
 const pr=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]] as const){const h=gl.createShader(t)!;gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(pr,h)}
 gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I),gl.STATIC_DRAW);
 for(const [k,s,o] of [["p",3,0],["n",3,12],["m",1,24]] as const){const l=gl.getAttribLocation(pr,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,28,o)}
 const tc=document.createElement("canvas");tc.width=1024;tc.height=116;const tx=tc.getContext("2d")!;tx.font="700 92px "+getComputedStyle(document.body).fontFamily;tx.textBaseline="middle";tx.fillStyle="#12344a";tx.fillText("OnePass ",20,58);const w=tx.measureText("OnePass ").width;tx.fillStyle="#c4531f";tx.fillText("Check",20+w,58);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,tc);gl.generateMipmap(gl.TEXTURE_2D);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.enable(gl.DEPTH_TEST);const U=(n:string)=>gl.getUniformLocation(pr,n);
 return ({yaw,pitch,roll,x:px,y:py,distance:dist,time})=>{ // radians, position in units on the picture plane
  const d=Math.min(devicePixelRatio,2),W=canvas.clientWidth*d|0,H=canvas.clientHeight*d|0;if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const [cy,sy,cp,sp,cr,sr]=[Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch),Math.cos(roll),Math.sin(roll)];
  const mul=(a:Point,b:Point)=>a.map((_,i)=>[0,1,2].reduce((s,k)=>s+a[(i/3|0)*3+k]*b[k*3+i%3],0));
  const X=[1,0,0,0,cr,-sr,0,sr,cr],Z=[cp,-sp,0,sp,cp,0,0,0,1],Y=[cy,0,sy,0,1,0,-sy,0,cy],m=mul(Y,mul(Z,X)),f=1/Math.tan(.24),n=1,z=60;
  gl.uniformMatrix4fv(U("M"),false,[m[0],m[3],m[6],0,m[1],m[4],m[7],0,m[2],m[5],m[8],0,px,py,-dist,1]);
  gl.uniformMatrix4fv(U("P"),false,[f*H/W,0,0,0,0,f,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);
  gl.uniform1f(U("time"),time);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0)};
}
