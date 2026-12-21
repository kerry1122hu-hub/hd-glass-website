import Head from 'next/head'
import {useEffect,useState} from 'react'
import css from '../lib/admin.module.css'
const emptyOption={spec:'',model:'',colour:'',reference:'',wholesale:''}
const blank={options:[emptyOption],sku:'',name:'',category:'',price:'',description:'',specs:'',tip:'',pack:'',version:-1,active:false}
const stateLabel={pending:'待审核',approved:'已批准',rejected:'已拒绝',revoked:'已停用',superseded:'已有其他申请',new:'未处理',working:'跟进中',closed:'已完成'}
const typeLabel={application:'批发申请',quote:'询价',contact:'留言'}
const mailLabel={sent:'发信服务已接收',queued:'通知待发送',submitted:'已提交邮件通知',sending:'正在发送'}
async function request(kind,fields={}){
 const r=await fetch('/api/trade',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,...fields})})
 const data=await r.json().catch(()=>({message:'请求失败，请刷新页面重试'}))
 if(!r.ok)throw Object.assign(new Error(data.message),{status:r.status})
 return data
}
async function convert(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000)throw Error('请选择小于 12 MB 的 JPG、PNG 或 WebP 图片')
 const bitmap=await createImageBitmap(file)
 const c=document.createElement('canvas'),ratio=Math.min(1,1500/Math.max(bitmap.width,bitmap.height))
 c.width=Math.round(bitmap.width*ratio);c.height=Math.round(bitmap.height*ratio)
 c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
 const upload=c.toDataURL('image/webp',0.82)
 if(upload.length>1300000)throw Error('压缩后仍过大，请选择较小图片')
 return upload
}
function Editor({product,categories,save,cancel,busy}){
 const [v,set]=useState(product),[loading,load]=useState(false),[error,warn]=useState('')
 const field=(key,title,required=false,large=false)=>{
  const opts={required,value:v[key]||'',onChange:e=>set({...v,[key]:e.target.value})}
  return <label key={key}>{title}{large?<textarea rows="3" {...opts}/>:<input {...opts} disabled={key==='sku'&&product.version>=0} pattern={key==='sku'?'[a-z0-9]+(-[a-z0-9]+)*':undefined} list={key==='category'?'cats':undefined} inputMode={key==='price'?'decimal':undefined}/>}</label>
 }
 function options(rows){set(x=>({...x,options:rows}))}
 function change(i,k,value){options(v.options.map((o,j)=>i===j?{...o,[k]:value}:o))}
 function move(i){
  const rows=v.options.slice()
  rows.unshift(...rows.splice(i,1))
  options(rows)
 }
 return <form className={css.editor} onSubmit={e=>{e.preventDefault();save(v)}}>
 <h2>{v.version<0?'新增产品':'编辑产品'}</h2>
 <div className={css.pair}>{field('sku','货号 · 小写字母、数字和连字符',true)}{field('name','英文产品名称',true)}
 {field('category','英文分类 · 可选或新建',true)}{field('price','默认批发价 AUD ex GST · 可留空')}</div>
 <datalist id="cats">{categories.map(c=><option key={c}>{c}</option>)}</datalist>
 <h2>规格选项 · {v.options.length}</h2>
 <p>访客按顺序预览前 {Math.ceil(v.options.length/3)} 项。注册后显示完整选项和参考价。批发价仅限已审核客户，单项留空时使用默认批发价。价格均为澳元未税单价。</p>
 {v.options.map((row,i)=><div className={css.option} key={row.sku||'new'+i}>
  <div className={css.line}><b>#{i+1}　{i<Math.ceil(v.options.length/3)?'公开预览':'注册可见'}</b>
  <div>{i>0&&<button type="button" className={css.minor} onClick={()=>move(i)}>置顶</button>}
  <button type="button" className={css.minor} onClick={()=>options([...v.options,{...row,sku:'',reference:'',wholesale:''}])}>复制规格</button>
  {v.options.length>1&&<button type="button" className={css.minor} onClick={()=>{if(!row.sku||confirm('保存后此选项将从前台移除，已有询价记录会保留。继续？'))options(v.options.filter((_,j)=>j!==i))}}>移除</button>}</div></div>
  <div>{row.sku||'保存后自动分配选项货号'}</div>
  <div className={css.variantFields}>
   {Object.entries({spec:'规格',model:'型号',colour:'颜色',reference:'参考价 AUD',wholesale:'批发价 AUD'}).map(([k,label],j)=><label key={k}>{label}
   <input value={row[k]||''} maxLength={[120,90,70,10,10][j]} inputMode={j>2?'decimal':'text'} placeholder={['500 mL','HD-01','Clear','询价','默认价'][j]} onChange={e=>change(i,k,e.target.value)}/></label>)}
  </div>
 </div>)}
 <button type="button" className={css.minor} onClick={()=>options([...v.options,emptyOption])}>＋ 添加规格组合</button>
 <div className={css.photo}>{(v.upload||v.image)&&<img src={v.upload||'/images/'+v.image} alt="主图预览"/>}<label>主图 · 自动压缩，保留原有细节图<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{
  if(!e.target.files[0])return
  load(true);warn('');try{const upload=await convert(e.target.files[0]);set(x=>({...x,upload}))}catch(err){warn(err.message)}finally{load(false)}
 }}/></label></div>
 {field('description','英文简介',true,true)}{field('specs','工艺与规格 · 英文',true,true)}{field('pack','包装说明 · 英文',false,true)}{field('tip','采购提示 · 英文',false,true)}
 <label><input type="checkbox" checked={v.active} onChange={e=>set({...v,active:e.target.checked})}/> 上架并在前台显示为现货</label>
 <div role="alert">{error}</div>
 <button disabled={busy||loading||!!error}>{v.active?'保存并上架':'保存为下架'}</button> <button className={css.minor} type="button" onClick={cancel}>取消</button>
 </form>
}
export default function Admin(){
 const [records,showRecords]=useState([])
 const [data,set]=useState(null),[busy,lock]=useState(true),[msg,say]=useState(''),[tab,select]=useState('inbox'),[q,search]=useState(''),[editor,edit]=useState(null),[page,move]=useState(0),[filter,filterBy]=useState('')
 async function refresh(n=page){const d=await request('dashboard',{page:n});set(d);move(n)}
 async function run(fn){lock(true);say('');try{await fn()}catch(e){if(e.status===401)set(null);say(e.message)}finally{lock(false)}}
 useEffect(()=>{run(()=>refresh());const reset=e=>{if(e.persisted)location.reload()};window.addEventListener('pageshow',reset);return()=>window.removeEventListener('pageshow',reset)},[])
 function action(kind,fields){return run(async()=>{
  const result=await request(kind,fields)
  if(result.code){window.alert('一次性登录码（10 分钟内有效）\n'+result.code+'\n仅发送至该客户已核实的申请邮箱。');return}
  edit(null);await refresh();say(result.mail?mailLabel[result.mail]:'已保存')
 })}
 const products=data?.products||[],requests=data?.requests||[]
 function matches(...fields){return fields.join(' ').toLowerCase().includes(q.trim().toLowerCase())}
 function navigate(t){if(t==='registrations')run(async()=>showRecords((await request('registrations')).records));select(t);search('');filterBy('');say('');edit(null)}
 return <div className={css.root} lang="zh-CN"><Head><title>批发运营后台 · High Doh Group</title><meta name="robots" content="noindex,nofollow"/></Head>
 <div className={css.top}><a href="/" target="_blank" rel="noreferrer">High Doh Group ↗</a>{data&&<button onClick={()=>run(async()=>{await request('adminLogout');location.replace('/admin')})}>退出后台</button>}</div>
 <div className={css.container}>
 {!data?<form className={css.login} onSubmit={e=>{e.preventDefault();const password=e.target.elements.password.value;run(async()=>{await request('adminLogin',{password});await refresh(0)})}}>
 <small>HIGH DOH GROUP　/　PERTH</small><h1>批发运营后台</h1><label>管理密码<input type="password" name="password" autoComplete="current-password" required/></label>
 <button disabled={busy}>{busy?'连接中…':'登录后台'}</button><p role="status">{msg}</p></form>:<>
 <div className={css.tabs}>{[['inbox','询价与留言'],['application','批发商审核'],['registrations','目录注册'],['products','产品管理 · '+products.length]].map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>navigate(id)}>{label}</button>)}</div>
 {msg&&<div role="status" className={css.status}>{msg}</div>}
 {tab==='registrations'?<>
 <div className={css.tools}><input type="search" placeholder="搜索注册邮箱" value={q} onChange={e=>search(e.target.value)}/><button onClick={()=>navigate('registrations')}>刷新</button></div>
 <p>目录注册共 {records.length} 个邮箱。邮箱由访客自行填写，未经验证，不代表批发审核通过或同意接收营销邮件。</p>
 {records.filter(r=>matches(r.email)).map(r=><div className={css.item} key={r.email}><b>{r.email}</b><span>{new Date(r.at).toLocaleString('zh-CN',{timeZone:'Australia/Perth'})} 珀斯</span></div>)}</>:editor?<Editor key={editor.sku} product={editor} categories={[...new Set(products.map(p=>p.category))]} busy={busy} cancel={()=>edit(null)} save={product=>action('saveProduct',{product})}/>:<>
 <div className={css.tools}><input type="search" placeholder={tab==='products'?'搜索货号、名称或分类':'搜索本页公司、邮箱、单号或产品'} value={q} onChange={e=>search(e.target.value)}/>
 {tab==='products'?<><select value={filter} onChange={e=>filterBy(e.target.value)}><option value="">全部分类</option>{[...new Set(products.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}</select><button onClick={()=>edit(blank)}>＋ 新增产品</button></>:<button onClick={()=>run(()=>refresh(0))}>刷新</button>}</div>
 {tab==='products'?<>
 <p>上架后立即更新英文站。仅通过审核并登录的客户能看到批发价。</p>
 {products.filter(p=>(!filter||filter===p.category)&&matches(p.sku,p.name,p.category)).map(p=><div className={css.item} key={p.sku}>
 {p.image?<img src={'/images/'+p.image} loading="lazy" alt=""/>:<b>分类</b>}
 <div className={css.grow}><b>{p.name}</b><div>{p.sku} · {p.category}</div><span>{p.active?'已上架':'已下架'}　{p.options.length} 个选项 · 已填参考价 {p.options.filter(o=>o.reference).length} 项</span></div>
 <button onClick={()=>edit(p)}>编辑</button><button className={css.minor} disabled={busy} onClick={()=>{if(confirm((p.active?'下架 ':'上架 ')+p.name+'？'))action('saveProduct',{product:{...p,active:!p.active}})}}>{p.active?'下架':'上架'}</button>
 </div>)}</>:<>
 <p>{data.sales||'尚未设置收件人'}　·　{data.mailReady?'发信已配置':data.forms?'Netlify 表单通知 · 以邮箱实际收件为准':'通知未配置'}　·　{data.mailReady?'邮箱登录码':'人工发放登录码'}</p>
 {tab==='application'&&<p>请先核实公司与申请邮箱。批准后可生成一次性码，发至该邮箱。停用后原登录立即失效。</p>}
 {requests.filter(r=>(tab==='application')===(r.kind==='application')&&matches(r.business,r.email,r.id,r.name,...r.lines)).map(r=><section className={css.card} key={r.id}>
 <div className={css.line}><b>{typeLabel[r.kind]} · {stateLabel[r.state||r.status]}</b><span>{new Date(r.at).toLocaleString('zh-CN',{timeZone:'Australia/Perth'})} 珀斯</span></div>
 <h2>{r.business}</h2><div>{r.name}　<a href={'mailto:'+r.email}>{r.email}</a>　{r.postcode}　{r.abn&&'ABN '+r.abn}</div>
 {r.lines.map(line=><div key={line}>{line}</div>)}<p style={{whiteSpace:'pre-wrap'}}>{r.notes}</p>
 {r.state==='pending'&&['approved','rejected'].map(state=><button disabled={busy} key={state} onClick={()=>{if(confirm((state==='approved'?'批准':'拒绝')+' '+r.email+'？'))action('review',{id:r.id,state})}}>{state==='approved'?'批准':'拒绝'}</button>)}
 {r.state==='approved'&&<><button disabled={busy} onClick={()=>action('invite',{id:r.id})}>生成一次性登录码</button><button disabled={busy} onClick={()=>{if(confirm('立即停用 '+r.email+'？'))action('review',{id:r.id,state:'revoked'})}}>停用</button></>}
 {['revoked','rejected'].includes(r.state)&&<button disabled={busy} onClick={()=>{if(confirm('恢复访问权限？'))action('review',{id:r.id,state:'approved'})}}>重新批准</button>}
 <form className={css.line} onSubmit={e=>{e.preventDefault();action('progress',{id:r.id,...Object.fromEntries(new FormData(e.currentTarget))})}}>
 <select name="status" defaultValue={r.status}>{['new','working','closed'].map(k=><option key={k} value={k}>{stateLabel[k]}</option>)}</select>
 <input className={css.grow} name="memo" placeholder="内部跟进备注" defaultValue={r.memo}/><button disabled={busy}>保存跟进</button></form>
 <div>#{r.id}　{mailLabel[r.mail]} {r.mail!=='sent'&&<button className={css.minor} disabled={busy} onClick={()=>{if(confirm('重新发送到公司邮箱？可能重复收件。'))action('retry',{id:r.id})}}>重发通知</button>}</div>
 </section>)}
 {!requests.some(r=>(tab==='application')===(r.kind==='application')&&matches(r.business,r.email,r.id,r.name,...r.lines))&&<p className={css.card}>本页没有匹配的记录</p>}
 <div className={css.line}><button disabled={!page||busy} onClick={()=>run(()=>refresh(page-1))}>上一页</button>全部来件共 {data.total} 条 · 第 {page+1} 页<button disabled={busy||(page+1)*30>=data.total} onClick={()=>run(()=>refresh(page+1))}>下一页</button></div></>}
 </>}</>}</div></div>
}
