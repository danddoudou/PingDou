// sRGB D65 -> CIELAB
function lab(hex){
 const [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 const f=x=>x>216/24389?Math.cbrt(x):(24389/27*x+16)/116
 const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883)
 return [116*y-16,500*(x-y),200*(y-z)]
}
function delta([l,a,b],[m,d,e]){
 const {sqrt,hypot,PI,atan2,abs}=Math,rad=PI/180,cos=x=>Math.cos(x*rad)
 const factor=c=>sqrt(c**7/(c**7+25**7))
 const g=1.5-.5*factor((hypot(a,b)+hypot(d,e))/2)
 const c=hypot(g*a,b),k=hypot(g*d,e),C=(c+k)/2
 const h=(atan2(b,g*a)/rad+360)%360,j=(atan2(e,g*d)/rad+360)%360
 const dh=!c||!k?0:abs(j-h)<=180?j-h:j>h?j-h-360:j-h+360
 const H=!c||!k?h+j:(h+j+(abs(h-j)<=180?0:h+j<360?360:-360))/2
 const T=1-.17*cos(H-30)+.24*cos(2*H)+.32*cos(3*H+6)-.2*cos(4*H-63)
 const u=((l+m)/2-50)**2,L=(m-l)/(1+.015*u/sqrt(20+u)),A=(k-c)/(1+.045*C)
 const B=2*sqrt(c*k)*Math.sin(dh*rad/2)/(1+.015*C*T)
 return sqrt(L*L+A*A+B*B-2*factor(C)*Math.sin(60*rad*Math.exp(-(((H-275)/25)**2)))*A*B)
}
function counts(data){
 const t=new Map()
 for(const v of data)if(v)t.set(v,(t.get(v)||0)+1)
 return [...t].sort((a,b)=>b[1]-a[1])
}
function convert(img,w,h,palette,mode,max){
 const s=mode===1?5:1,cv=document.createElement('canvas')
 cv.width=w*s;cv.height=h*s
 const ctx=cv.getContext('2d')
 ctx.imageSmoothingEnabled=mode===2;ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,0,0,cv.width,cv.height)
 const pix=ctx.getImageData(0,0,cv.width,cv.height).data
 const labs=new Map(Object.entries(palette).map(([code,v])=>[code,lab(v)]))
 const cache=new Map()
 function nearest(hex,pool){
   let best,dist=Infinity
   const src=lab(hex)
   for(const code of pool){
     const n=delta(src,labs.get(code))
     if(n<dist){dist=n;best=code}
   }
   return best
 }
 const keys=[...labs.keys()]
 const cells=Array.from({length:w*h},(_,i)=>{
   const votes=new Map()
   for(let y=0;y<s;y++)for(let x=0;x<s;x++){
     const p=4*((Math.floor(i/w)*s+y)*cv.width+i%w*s+x)
     const v=pix[p+3]<128?'':'#'+(16777216+65536*pix[p]+256*pix[p+1]+pix[p+2]).toString(16).slice(1)
     votes.set(v,(votes.get(v)||0)+1)
   }
   const hex=[...votes].sort((a,b)=>b[1]-a[1])[0][0]
   if(!hex)return ''
   if(!cache.has(hex))cache.set(hex,nearest(hex,keys))
   return cache.get(hex)
 })
 const ranked=counts(cells).map(pair=>pair[0]),keep=ranked.slice(0,max)
 const replace=new Map(ranked.slice(max).map(k=>[k,nearest(palette[k],keep)]))
 return cells.map(k=>replace.get(k)||k)
}
// Original pixel sample drawn directly in bead coordinates.
function sample(){
 const c=document.createElement('canvas');c.width=c.height=40
 const ctx=c.getContext('2d'),ink='M12',white='H18',pink='F14',orange='A6'
 function rect(x,y,w,h,color=ink){ctx.fillStyle=MARD[color];ctx.fillRect(x,y,w,h)}
 function oval(x,y,w,h,color){
   for(let i=-h;i<=h;i++){const r=Math.round(w*Math.sqrt(1-(i/(h+.25))**2));rect(x-r,y+i,2*r+1,1,color)}
 }
 function shape(x,y,rows,colors){
   rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(colors[v])rect(x+i,y+j,1,1,colors[v])}))
 }
 const star=['..x..','..x..','xxxxx','..x..','..x..']
 shape(3,14,star,{x:'A26'});shape(32,7,star,{x:'A26'})
 shape(3,5,['.xx.xx.','xxxxxxx','xxxxxxx','.xxxxx.','..xxx..','...x...'],{x:'F12'})
 oval(20,35,14,1,'E20')
 // curled tail
 oval(32,29,4,5,ink);oval(32,29,3,4,orange);rect(34,28,2,2,'G10')
 oval(20,28,10,7,ink);oval(20,28,9,6,white)
 oval(26,29,3,4,orange)
 for(const x of [14,25]){oval(x,33,4,2,ink);oval(x,33,3,1,white)}
 for(let i=0;i<10;i++){
   for(const x of [9,30]){
     const t=x===9?x-Math.floor(i/4):x-i
     rect(t,6+i,2+i+Math.floor(i/4),1)
     if(i>0)rect(t+1,6+i,i+Math.floor(i/4),1,orange)
     if(i>2)rect(x===9?10:30-i+3,6+i,i-2,1,pink)
   }
 }
 oval(20,18,13,9,ink);oval(20,18,12,8,white)
 for(let y=10;y<18;y++)for(let x=8;x<=32;x++){
   if(ctx.getImageData(x,y,1,1).data[0]===255 && (x<19-(y-10)||x>23+(y-10)))rect(x,y,1,1,orange)
 }
 for(const x of [13,26]){rect(x,17,2,3);rect(x,17,1,1,white);rect(x+(x<20?-2:1),21,3,1,pink)}
 shape(17,20,['..xx..','x.xx.x','.x..x.'],{x:ink})
 for(const x of [5,31]){rect(x,20,4,1);rect(x,23,4,1)}
 shape(14,2,['.....gg.....','..gg.gg.gg..','...gggggg...','..rrrrrrrr..','.rwwrrrrrrr.','.rwrrrrryrr.','.rrrryrrrrr.','..ryrrrrrr..','...rrrryr...','....rrrr....','.....rr.....'],{g:'B8',r:'F12',w:white,y:'A11'})
 shape(15,26,['rrr....rrr','rrrrrrrrrr','rrrraarrrr','rrr....rrr'],{r:'F12',a:'A26'})
 return c
}
