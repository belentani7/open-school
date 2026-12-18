const c=document.querySelector('canvas'),gl=c.getContext('webgl',{alpha:false}),mode=location.pathname.endsWith('orbita.html')?1:0;
if(gl){
const pr=gl.createProgram();
function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
shader(gl.VERTEX_SHADER,`attribute vec2 uv;uniform float t,aspect,m,drift;varying vec3 light;
void main(){
 float a=uv.x*6.283185,b=uv.y,r=1.+.22*cos(3.*a+t+b*4.)+.11*sin(5.*a-t);
 float x=(uv.x-.5)*4.,y=(b-.5)*.8+.35*sin(x*2.7+t+b*3.)+.2*cos(x*3.8-t*.8+b)+.23*x;
 float z=cos(x*3.+t+b*5.);
 if(m>.5){x=(r+b*.55)*cos(a); y=(r+b*.55)*sin(a)*.62+.23*cos(2.*a+b*5.+t); z=sin(a*3.+b*4.+t);}
 float d=m>.5?.79+.08*z:1.55+.22*z; x+=drift*.12*z;
 gl_Position=vec4(x*d/max(aspect,1.),y*d*min(aspect,1.),0.,1.);
 gl_PointSize=1.15+1.25*(z+1.);
 light=mix(vec3(.05,.42,.95),vec3(.41,1.,.79),smoothstep(-.8,.9,z))*(.27+.54*pow(abs(cos(b*9.)),10.));
 light+=vec3(.6,.12,.3)*pow(abs(sin(b*4.+t*.4)),12.);
}`);
shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 light;void main(){gl_FragColor=vec4(light*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))),1.);}`);
gl.linkProgram(pr);gl.useProgram(pr);let points=[];for(let i=0;i<460;i++)for(let j=0;j<96;j++)points.push(i/459,j/95);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
const loc=gl.getAttribLocation(pr,'uv');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(.018,.035,.071,1);
let drift=0,t=0,last=0,run=!matchMedia('(prefers-reduced-motion: reduce)').matches;
onpointermove=e=>drift=e.clientX/innerWidth-.5;
function draw(now){const w=Math.min(1800,c.clientWidth*devicePixelRatio),h=w*c.clientHeight/c.clientWidth;if(c.width!==Math.floor(w)||c.height!==Math.floor(h)){c.width=w;c.height=h;gl.viewport(0,0,w,h)}
if(run)t+=Math.min(.06,(now-last)*.001)*.42;last=now;
for(let [k,v] of Object.entries({aspect:w/h,t,m:mode,drift}))gl.uniform1f(gl.getUniformLocation(pr,k),v);
gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.POINTS,0,points.length/2);if(run)requestAnimationFrame(draw)}
const toggle=document.querySelector('#pause');if(toggle){toggle.textContent=run?'Pausa':'Reproducir';toggle.onclick=()=>{run=!run;toggle.textContent=run?'Pausa':'Reproducir';if(run)requestAnimationFrame(draw)}}
onresize=()=>{if(!run)draw(performance.now())};draw(0)
}else c.replaceWith('Activa WebGL en el navegador para ver esta sesión.')
