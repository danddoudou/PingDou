const $=id=>document.getElementById(id)
const icons={
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3v.1',
 print:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z',
 down:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
 up:'M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6',
 tune:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 refresh:'M20 10a8 8 0 1 0 0 5M20 4v6h-6',
 hand:'M8 12V5a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-12 5l-5-7q-1-4 5 0Z',
 pen:'M3 21l1-5L17 3l4 4L8 20zM14 6l4 4',
 erase:'M8 20l-5-5L15 3l7 7-10 10H8m-1-9 8 8m-4 1h10',
 pick:'M13 6l5 5m-2-2 5-5-1-1-5 5M14 7 4 17l-1 4 4-1L17 10',
 fit:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 undo:'M9 5 3 11l6 6m-6-6h11q7 0 7 8',
 palette:'M12 2a10 10 0 1 0 0 20q4 0 2-4t4-4q5 0 3-6Q19 2 12 2M7 10h1m3-4h1m4 2h1M6 14h1'
}
document.querySelectorAll('[data-i]').forEach(el=>el.insertAdjacentHTML('afterbegin','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[el.dataset.i]+'"/></svg>'))
let img=sample(),w,h,data=[],palette=MARD,custom,mode=0,view=0,tool=0,zoom=1,highlight='',brush='F12',historyStack=[],dirty=false,drag,timer
const canvas=$('board'),area=$('scroll')
function message(str){$('notice').textContent=str;clearTimeout(timer);timer=setTimeout(()=>$('notice').textContent='',3200)}
function dialog(html){$('content').innerHTML=html;$('box').showModal()}
function clamp(v,min,max){return Math.max(min,Math.min(max,v))}
function pitch(){return +$('pitch').value||clamp(+$('mm').value,1,10)}
function dimensions(){
 const x=+$('width').value,y=Math.max(1,Math.round(x*img.height/img.width))
 $('dims').textContent=x+' × '+y+' 格'
 $('limitText').textContent=$('limit').value===$('limit').max?'不限':$('limit').value+' 色'
 $('size').textContent='图纸尺寸约 '+(x*pitch()/10).toFixed(2)+' × '+(y*pitch()/10).toFixed(2)+' cm'
 return [x,y]
}
function generate(next=img){
 if(dirty&&!confirm('重新生成将覆盖手动修改，继续吗？'))return
 const old=img;img=next
 const [x,y]=dimensions()
 if(y>240){img=old;dimensions();message('高度超过 240 格，请减小宽度或裁剪原图');return false}
 const p=$('brand').selectedIndex?custom:MARD
 $('generate').disabled=true
 try{
   const result=convert(img,x,y,p,mode,+$('limit').value)
   w=x;h=y;palette=p;data=result
   brush=palette===MARD?'F12':Object.keys(p)[0]
   dirty=false;historyStack=[];highlight='';zoom=1
   $('upload').querySelector('b').textContent=img instanceof HTMLCanvasElement?'选择图片':'更换图片'
   setTool(0);setView(0);summary()
   return true
 }finally{$('generate').disabled=false}
}
function summary(){
 const a=counts(data)
 $('legend').innerHTML=legendHTML(byCode(a))
 $('total').textContent=data.filter(Boolean).length;$('colors').textContent=a.length
 $('undo').disabled=!historyStack.length
 $('list').innerHTML=a.map(([k,n])=>'<button data-key="'+k+'" class="'+(highlight===k?'active':'')+'"><em style="background:'+palette[k]+'"></em>'+k+'<span>'+n+'</span></button>').join('')||'<p>暂无用豆</p>'
 $('choose').style.borderColor=palette[brush]
 $('choose').textContent='画笔颜色 · '+brush
}
function ink(k){return lab(palette[k])[0]>56?'#18201d':'#fff'}
const codeOrder=new Intl.Collator('en',{numeric:true})
function byCode(items){return items.slice().sort(([a],[b])=>codeOrder.compare(a,b))}
function legendHTML(items){
 return items.map(([k,n])=>'<span><b style="background:'+palette[k]+';color:'+ink(k)+'">'+k+'</b><strong>'+n+'</strong></span>').join('')
}
function pngLegend(width,cell){
 const entries=byCode(counts(data))
 const unit=Math.max(22,Math.min(48,cell,Math.floor((width-48)/4)))
 const columns=Math.max(1,Math.floor((width-48)/(4*unit)))
 const stride=Math.floor((width-48)/columns)
 return {
   height:entries.length?Math.ceil(entries.length/columns)*Math.ceil(unit*1.5)+36:0,
   paint(ctx,top){
     ctx.save()
     ctx.textAlign='center';ctx.textBaseline='middle'
     ctx.lineWidth=1.5
     entries.forEach(([k,n],i)=>{
       const x=24+(i%columns)*stride,y=top+12+Math.floor(i/columns)*Math.ceil(unit*1.5)
       const width=stride-Math.round(unit*.38),half=Math.round(width*.48)
       ctx.fillStyle=palette[k];ctx.fillRect(x,y,half,unit)
       ctx.strokeStyle='#878f8b';ctx.strokeRect(x,y,width,unit)
       ctx.beginPath();ctx.moveTo(x+half,y);ctx.lineTo(x+half,y+unit);ctx.stroke()
       ctx.fillStyle=ink(k);ctx.font='bold '+Math.round(unit*.7)+'px Arial'
       ctx.fillText(k,x+half/2,y+unit*.54,half-6)
       ctx.fillStyle='#18201d';ctx.font=Math.round(unit*.74)+'px Arial'
       ctx.fillText(n,x+(width+half)/2,y+unit*.54,width-half-6)
     })
     ctx.restore()
   }
 }
}
// Lines count completed cells. Page breaks retain the full pattern's origin.
function guides(cols,rows,ox,oy,line,label){
 for(const vertical of [true,false]){
   const n=vertical?cols:rows,offset=vertical?ox:oy
   for(let i=0;i<=n;i++){
     const k=offset+i
     const level=k%10===0?2:k%5===0||i===0||i===n?1:0
     line(vertical,i,level)
     if(i>0&&(k%5===0||k===1))label(vertical,i-.5,k)
   }
 }
}
function margin(){return !view&&$('grid').checked?20:0}
function draw(c,cell,exporting=false){
 const grid=exporting||(!view&&$('grid').checked),labels=exporting||(!view&&$('labels').checked)
 const edge=exporting?48:Math.round(margin()*cell/c.dataset.size)
 c.width=w*cell+2*edge
 const bottom=h*cell+2*edge,legend=exporting?pngLegend(c.width,cell):null
 c.height=bottom+(legend?.height||0)
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 if(view===2&&!exporting){ctx.imageSmoothingEnabled=img.width>w;ctx.drawImage(img,0,0,c.width,c.height);return}
 if(legend)legend.paint(ctx,bottom)
 ctx.translate(edge,edge)
 ctx.textAlign='center';ctx.textBaseline='middle'
 const inks={}
 data.forEach((k,i)=>{
   if(!k)return
   const x=i%w*cell,y=Math.floor(i/w)*cell
   ctx.globalAlpha=!exporting&&highlight&&highlight!==k?.14:1
   ctx.fillStyle=palette[k]
   if(view===1&&!exporting){
     const X=x+cell/2,Y=y+cell/2
     ctx.beginPath();ctx.arc(X,Y,cell*.49,0,2*Math.PI);ctx.arc(X,Y,cell*.19,0,2*Math.PI,true);ctx.fill()
     ctx.lineWidth=Math.max(1,cell*.04);ctx.strokeStyle='#0002';ctx.stroke()
   }else ctx.fillRect(x,y,cell,cell)
   if(labels){
     ctx.fillStyle=inks[k]??=ink(k);ctx.font='bold '+Math.floor(cell*.43)+'px Arial'
     ctx.fillText(k,x+cell/2,y+cell*.54,cell*.92)
   }
 })
 ctx.globalAlpha=1
 if(grid){
   const unit=exporting?2:cell/c.dataset.size
   const W=w*cell,H=h*cell
   guides(w,h,0,0,(vertical,i,level)=>{
     const width=Math.max(1,Math.round([.55,1.15,2][level]*unit))
     const at=i*cell-Math.floor(width/2)
     ctx.fillStyle=['#46595442','#405954a8','#182f2eeb'][level]
     if(vertical)ctx.fillRect(at,0,width,H)
     else ctx.fillRect(0,at,W,width)
   },(vertical,pos,k)=>{
     if(!exporting && c.dataset.size<5 && k%10)return
     const font=Math.min(edge*.54,cell*2)
     ctx.font=(k%10?'500 ':'bold ')+font+'px Arial'
     ctx.fillStyle=k%10?'#526661':'#142f28'
     for(const distance of [-edge/2,(vertical?H:W)+edge/2]){
       ctx.fillText(k,vertical?pos*cell:distance,vertical?distance:pos*cell,vertical?cell*4:edge*.94)
     }
   })
 }
}
function render(){
 if(!w)return
 const base=fitSize()
 const size=clamp(Math.round(base*zoom),1,Math.max(1,Math.floor(7200/Math.max(w,h))))
 const cell=Math.min(Math.max(size*2,12),Math.floor(7200/Math.max(w,h)))
 canvas.dataset.size=size
 canvas.style.width=(size*w+2*margin())+'px';canvas.style.height=(size*h+2*margin())+'px'
 $('percent').textContent=Math.round(size/base*100)+'%'
 draw(canvas,cell)
}
function active(id,n){[...$(id).children].forEach((b,i)=>b.classList.toggle('active',i===n))}
function setView(n){
 view=n;active('modes',n)
 $('legend').hidden=!!n
 $('grid').disabled=$('labels').disabled=!!view
 if(n)setTool(0)
 render()
}
function setTool(n){
 if(n&&view)setView(0)
 tool=n;active('tools',n);canvas.style.cursor=['grab','crosshair','cell','copy'][n]
 if(n&&highlight){highlight='';summary();render()}
}
function tabs(id,fn){[...$(id).children].forEach((b,i)=>b.onclick=()=>fn(i))}
tabs('tools',setTool);tabs('modes',setView);tabs('sampling',i=>{mode=i;active('sampling',i)})
function fitSize(){
 const space=34+2*margin()
 return Math.max(1,Math.floor(Math.min((area.clientWidth-space)/w,(area.clientHeight-space)/h)))
}
$('grid').onchange=render
$('labels').onchange=()=>{
 if($('labels').checked)zoom=Math.max(zoom,22/fitSize())
 render()
}
$('fit').onclick=()=>{zoom=1;render()}
function scale(f){
 const x=(area.scrollLeft+area.clientWidth/2)/area.scrollWidth,y=(area.scrollTop+area.clientHeight/2)/area.scrollHeight
 zoom=clamp(zoom*f,.3,32);render()
 area.scrollLeft=x*area.scrollWidth-area.clientWidth/2;area.scrollTop=y*area.scrollHeight-area.clientHeight/2
}
$('minus').onclick=()=>scale(.8);$('plus').onclick=()=>scale(1.25)
new ResizeObserver(render).observe($('stage'))
document.querySelectorAll('.fold').forEach(button=>{
 const panel=button.closest('aside')
 button.onclick=()=>{
   const x=(area.scrollLeft+area.clientWidth/2)/area.scrollWidth
   const y=(area.scrollTop+area.clientHeight/2)/area.scrollHeight
   const closed=panel.classList.toggle('folded')
   button.setAttribute('aria-expanded',String(!closed))
   button.title=(closed?'展开':'收起')+button.textContent
   render()
   area.scrollLeft=x*area.scrollWidth-area.clientWidth/2
   area.scrollTop=y*area.scrollHeight-area.clientHeight/2
 }
})
$('list').onclick=e=>{
 const k=e.target.closest('button')?.dataset.key
 if(!k)return
 if(view===2)setView(0)
 setTool(0);highlight=highlight===k?'':k;brush=k;summary();render()
}
function point(e){
 const r=canvas.getBoundingClientRect()
 return [Math.floor((e.clientX-r.left-margin())/canvas.dataset.size),Math.floor((e.clientY-r.top-margin())/canvas.dataset.size)]
}
canvas.onpointerdown=e=>{
 if(e.button)return
 canvas.setPointerCapture(e.pointerId)
 const [x,y]=point(e)
 if(tool&&(x<0||y<0||x>=w||y>=h))return
 if(tool===3){const k=data[y*w+x];if(k){brush=k;setTool(1);summary()}return}
 drag={x,y,a:e.clientX,b:e.clientY,left:area.scrollLeft,top:area.scrollTop}
 if(tool){historyStack.push(data.slice());if(historyStack.length>50)historyStack.shift();canvas.onpointermove(e)}
}
canvas.onpointermove=e=>{
 const [x,y]=point(e)
 if(!drag&&(x<0||y<0||x>=w||y>=h)){canvas.title='';return}
 if(!drag){canvas.title='第 '+(y+1)+' 行 · 第 '+(x+1)+' 列 · '+(data[y*w+x]||'空格');return}
 if(!tool){area.scrollLeft=drag.left+drag.a-e.clientX;area.scrollTop=drag.top+drag.b-e.clientY;return}
 if(x<0||y<0||x>=w||y>=h)return
 const dx=x-drag.x,dy=y-drag.y,n=Math.max(1,Math.abs(dx),Math.abs(dy))
 for(let i=1;i<=n;i++)data[Math.round(drag.y+i*dy/n)*w+Math.round(drag.x+i*dx/n)]=tool===1?brush:''
 drag.x=x;drag.y=y;dirty=true;render()
}
canvas.onlostpointercapture=()=>{drag=null;summary()}
$('undo').onclick=()=>{if(historyStack.length){data=historyStack.pop();highlight='';summary();render()}}
$('width').oninput=()=>{$('cols').value=$('width').value;dimensions()}
$('cols').onchange=()=>{$('width').value=$('cols').value;$('width').oninput()}
$('limit').oninput=dimensions
$('pitch').onchange=()=>{$('mm').hidden=!!+$('pitch').value;dimensions()}
$('mm').onchange=()=>{$('mm').value=pitch();dimensions()}
$('generate').onclick=()=>{if(generate())message('图纸已生成')}
$('upload').onclick=()=>$('file').click()
async function openImage(f){
 if(!f)return
 const pic=new Image(),url=URL.createObjectURL(f)
 try{pic.src=url;await pic.decode();generate(pic)}catch{message('图片读取失败，请使用 PNG、JPG 或 WebP')}finally{URL.revokeObjectURL(url)}
}
$('file').onchange=e=>{openImage(e.target.files[0]);e.target.value=''}
window.ondragover=e=>e.preventDefault()
window.ondrop=e=>{e.preventDefault();openImage(e.dataTransfer.files[0])}
window.onpaste=e=>openImage(e.clipboardData.files[0])

function save(blob,name){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function title(){return (palette===MARD?'MARD221':'自定义')+'_'+w+'x'+h}
$('png').onclick=()=>{
 const c=document.createElement('canvas')
 draw(c,Math.min(48,Math.floor(7200/Math.max(w,h))),true)
 c.toBlob(blob=>blob?save(blob,title()+'.png'):message('导出失败，请缩小格数'))
}
$('csv').onclick=()=>save(new Blob(['\ufeff色卡,色号,HEX,颗数\r\n'+counts(data).map(([k,n])=>[palette===MARD?'MARD221':'自定义',k,palette[k],n].join(',')).join('\r\n')],{type:'text/csv'}),title()+'.csv')
$('brand').onchange=()=>{
 const n=Object.keys($('brand').selectedIndex?custom:MARD).length
 $('limit').max=$('limit').value=n;dimensions();message('点击重新生成图纸应用色卡')
}
$('more').onclick=()=>{
 dialog('<h3>管理色卡</h3><p>内置 MARD 221 色，A01 与 A1 表示同一编号。屏幕仅供预览，请按包装色号与实体色卡核对。</p><p>可下载模板后修改实测色值，或只保留已有色号。导入 2～500 个唯一色号，格式为 JSON 对象，例如 {"A1":"#FAF4C8","H7":"#000000"}。自定义数据仅本次打开有效。</p><div class="row"><button id="template">下载模板</button><button class="green" id="load">导入色卡</button><input type="file" hidden id="json" accept=".json"></div><p id="err"></p>')
 $('template').onclick=()=>save(new Blob([JSON.stringify(MARD,null,2)]),'MARD221.json')
 $('load').onclick=()=>$('json').click()
 $('json').onchange=async e=>{
   try{
     const raw=JSON.parse(await e.target.files[0].text())
     const pairs=Object.entries(raw)
     if(Array.isArray(raw)||pairs.length<2||pairs.length>500||pairs.some(([k,v])=>!/^([A-Za-z0-9]{1,5})$/.test(k)||typeof v!=='string'||!/^#[a-f0-9]{6}$/i.test(v))||new Set(pairs.map(([k])=>k.toUpperCase())).size!==pairs.length)throw Error()
     custom=raw;$('brand').options[1]=new Option('自定义 · '+pairs.length+' 色','custom');$('brand').selectedIndex=1;$('brand').onchange();$('box').close()
   }catch{$('err').textContent='格式错误。色号限 1–5 位字母或数字，颜色为 # 加六位十六进制数。'}
 }
}
$('choose').onclick=()=>{
 dialog('<h3>选择画笔颜色</h3><input id="query" placeholder="搜索当前图纸色号"><div id="swatches"></div>')
 $('query').oninput=()=>{
   const q=$('query').value.trim().toUpperCase()
   $('swatches').innerHTML=Object.entries(palette).filter(([k])=>k.toUpperCase().includes(q)).map(([k,v])=>'<button title="'+v+'" data-key="'+k+'"><em style="background:'+v+'"></em>'+k+'</button>').join('')
 }
 $('query').oninput()
 $('swatches').onclick=e=>{const k=e.target.closest('button')?.dataset.key;if(k){brush=k;setTool(1);summary();$('box').close()}}
}
$('info').onclick=()=>dialog('<h3>使用说明</h3><p>选择或拖入图片，也可以直接粘贴。透明部分留空，白色会配豆。像素画取格心，插画取区域主色，照片平滑缩放后取色。使用 CIEDE2000 匹配，限色时将低频色归入最近的保留色。</p><p>修改色卡、宽度或用色后点击重新生成。画笔、橡皮和吸管可逐格修正。导出 PNG 始终标注色号，清单右上角可下载 CSV。关闭网页会丢失编辑。</p><p>垫板打印请量第 1 根到第 21 根柱子的中心距离，除以 20 填入自定义柱距。选择 A4 纵向、100% 比例、无边距，关闭页眉页脚，用 5 cm 标尺复核。</p><p>色卡来自 <a href="https://github.com/pomodiary/bitbead.app/tree/main/data">pomodiary</a>（<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>），经 <a href="https://github.com/XwLu/pindou">XwLu/pindou</a> 整理，本工具转换为色号与 HEX 对照表。</p>')
function sheets(){
 const p=pitch(),nx=Math.floor(177/p),ny=Math.floor(240/p)
 const pages=[]
 for(let y=0;y<h;y+=ny)for(let x=0;x<w;x+=nx){
   const a=Math.min(w-x,nx),b=Math.min(h-y,ny)
   let svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+a*p+'mm" height="'+b*p+'mm" viewBox="0 0 '+a+' '+b+'">'
   for(let j=0;j<b;j++)for(let i=0;i<a;i++){
     const k=data[(j+y)*w+x+i]
     svg+='<rect x="'+i+'" y="'+j+'" width="1" height="1" fill="'+(palette[k]||'white')+'"/>'
     if(k)svg+='<text x="'+(i+.5)+'" y="'+(j+.15+.5*Math.min(.46,1.22/k.length)*.72+.2)+'" text-anchor="middle" fill="'+ink(k)+'" font-family="Arial" font-weight="bold" font-size="'+Math.min(.46,1.22/k.length)+'">'+k+'</text>'
   }
   guides(a,b,x,y,(vertical,i,level)=>{
     const d=vertical?'M'+i+' 0V'+b:'M0 '+i+'H'+a
     svg+='<path d="'+d+'" stroke="'+['#acb4b2','#556862','#172d29'][level]+'" stroke-width="'+([.09,.21,.36][level]/p)+'"/>'
   },(vertical,pos,k)=>{
     const font=Math.min(2.4,p*1.6)/p
     for(const t of [-3/p,(vertical?b:a)+3/p]){
       svg+='<text class="axis" x="'+(vertical?pos:t)+'" y="'+((vertical?t:pos)+font*.35)+'" text-anchor="middle" font-family="Arial" font-size="'+font+'" font-weight="'+(k%10?400:700)+'">'+k+'</text>'
     }
   })
   pages.push('<div class="sheet">'+title()+'　列 '+(x+1)+'–'+(x+a)+'　行 '+(y+1)+'–'+(y+b)+'　'+p+' mm　·　第 '+(pages.length+1)+' 页'+svg+'</svg><svg width="50mm" height="6mm" viewBox="0 0 50 6"><path d="M0 0V5H50V0" fill="none" stroke="black" stroke-width=".3"/><text x="19" y="4" font-size="3">50 mm</text></svg></div>')
 }
 const entries=byCode(counts(data))
 const lastHeight=((h-1)%ny+1)*p
 const room=Math.max(0,Math.floor((226-lastHeight)/8))*8
 const heading='<div class="legendTitle">全图用豆 · '+entries.length+' 色 · 共 '+data.filter(Boolean).length+' 颗</div>'
 const block=items=>heading+'<div class="beads">'+legendHTML(items)+'</div>'
 if(room&&entries.length){
   const last=pages.length-1
   pages[last]=pages[last].slice(0,-6)+block(entries.slice(0,room))+'</div>'
 }
 for(let i=room;i<entries.length;i+=248){
   pages.push('<div class="sheet">'+title()+'　用豆清单'+(i?'（续）':'')+block(entries.slice(i,i+248))+'</div>')
 }
 return pages.join('')
}
$('print').onclick=()=>{
 dialog('<h3>按实际尺寸打印</h3><p>'+title()+' · 每格 '+pitch()+' × '+pitch()+' mm</p><p>选择 A4 纵向，缩放 100%，边距设为无，关闭页眉页脚。先量 50 mm 标尺，再对齐拼板。目标打印机可选“另存为 PDF”。</p><button id="go" class="green wide">打开打印预览</button>')
 $('go').onclick=()=>{
   $('box').close()
   const pages=$('pages')||document.body.appendChild(document.createElement('div'))
   pages.id='pages';pages.hidden=true;pages.innerHTML=sheets();window.print()
 }
}
generate()
