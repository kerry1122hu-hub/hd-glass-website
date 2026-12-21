import {Photo} from './Upload'
import {useState,useEffect} from 'react'
import {sections,pageLabels} from './content.mjs'
import css from './admin.module.css'
const labels={title:'标题',body:'正文',image:'配图',alt:'图片英文描述',caption:'视频说明',link:'按钮站内链接',cta:'按钮文字',label:'小标题',location:'澳洲办公室',market:'供应地区',factory:'玻璃工厂所在地',accent:'斜体标题',newTitle:'新品栏标题',picks:'精选栏标题',categories:'分类栏标题'}
const names={lead:'公司介绍',style:'选品理念',team:'珀斯团队',tour:'工厂视频封面',custom:'定制业务',join:'批发合作',top:'公告栏与标志',menu1:'菜单左图',menu2:'菜单右图',footer:'页脚',packing:'详情页包装图',intro:'页面介绍',shelves:'栏目标题',partner:'批发合作',jewellery:'首饰询款'}
export default function PageEditor({request,convert,dirty,setDirty,products}){
 const [page,choose]=useState('about'),[state,set]=useState(null),[busy,lock]=useState(false),[msg,say]=useState('')
 useEffect(()=>{let active=true
 set(null);say('')
 request('loadPage',{page}).then(x=>{if(active)set(x)}).catch(e=>{if(active)say(e.message)})
 return()=>{active=false}
 },[page])
 useEffect(()=>{if(!dirty)return
 const warn=e=>{e.preventDefault();e.returnValue=''}
 window.addEventListener('beforeunload',warn)
 return()=>window.removeEventListener('beforeunload',warn)
 },[dirty])
 function change(blocks){set(x=>({...x,blocks}));setDirty(true);say('')}
 function patch(i,fields){change(state.blocks.map((b,n)=>n===i?{...b,...fields}:b))}
 function move(i,j){const rows=state.blocks.slice();rows.splice(j,0,...rows.splice(i,1));change(rows)}
 async function run(fn){lock(true);say('');try{await fn()}catch(e){say(e.message)}finally{lock(false)}}
 function save(kind){
  if(kind!=='savePage'&&!confirm(kind==='publishPage'?'确认将「'+pageLabels[page]+'」的草稿应用到'+(state.local?'本地预览？':'当前网站，访客可见？'):'放弃本页草稿并恢复已发布内容？'))return
  run(async()=>{
   const data=await request(kind,{page,version:state.version,blocks:kind==='savePage'?state.blocks:undefined})
   set(data);setDirty(false);say(kind==='savePage'?'草稿已保存，请打开预览':kind==='publishPage'?'已更新当前站点':'已恢复')
  })
 }
 const target=['home','global','covers'].includes(page)?'/':'/'+page
 return <div>
 <div className={css.publish}><div className={css.line}><select aria-label="编辑页面" disabled={busy} value={page} onChange={e=>{if(!dirty||confirm('放弃未保存修改？')){setDirty(false);choose(e.target.value)}}}>{Object.entries(pageLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 {state&&<div><button disabled={busy||!dirty} onClick={()=>save('savePage')}>保存草稿</button>
 {!dirty&&<a href={target+(state.draft?'?draft='+page:'')} target="_blank" rel="noreferrer"> 预览 ↗ </a>}
 <button disabled={busy||dirty||!state.draft} onClick={()=>save('publishPage')}>{state.local?'应用到本机':'发布本页'}</button>
 {state.draft&&<button className={css.minor} disabled={busy} onClick={()=>save('discardPage')}>放弃草稿</button>}</div>}</div>
 <div role="status">{state?.local?'仅本机预览 · ':''}{busy?'正在处理…':msg||(dirty?'修改尚未保存':state?.draft?'有未发布的草稿':'')}</div></div>
 <p>展开版块编辑英文内容。图片支持 JPG、PNG、WebP，最大 30 MB，长边最高保留 3840 像素。轮播图建议宽 2400 像素以上。产品图和规格请在「产品管理」修改。</p>
 {state?.blocks.map((b,i)=>{
 const original=sections[page].find(x=>x.id===b.id)
 const slide=page==='home'&&i<3
 const displayed=b.image||(slide&&products.find(p=>p.sku===b.id)?.image)
 const start=page==='about'?1:0,end=slide?2:state.blocks.length-1
 const movable=slide||page==='covers'||page==='about'&&i>0
 return <details className={css.card} key={page+b.id} open={i===0}>
 <summary>{i+1}　{slide?'轮播图':names[b.id]||b.title||b.id}　{b.label||''}</summary>
 <fieldset disabled={busy} className={css.fields}>
 {movable&&<div><button className={css.minor} disabled={i===start} onClick={()=>move(i,i-1)}>↑ 上移</button><button className={css.minor} disabled={i===end} onClick={()=>move(i,i+1)}>↓ 下移</button></div>}
 {'image' in b&&<div className={css.photo}>{displayed&&<Photo src={'/images/'+displayed} alt="当前图片" min={slide?2400:1200}/>}
 <label>{b.id==='top'?'上传标志':b.id==='tour'?'视频封面':'上传或更换图片'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
 const file=e.target.files[0];e.target.value=''
 if(file)run(async()=>{const {image}=await request('uploadImage',{upload:await convert(file)});patch(i,{image})})
 }}/></label>
 {b.image!==original.image&&<button className={css.minor} onClick={()=>patch(i,{image:original.image,...('alt' in b?{alt:original.alt}:{})})}>恢复默认图片</button>}</div>}
 {b.layout&&<label>图文布局　<select value={b.layout} onChange={e=>patch(i,{layout:e.target.value})}><option value="left">左图右文</option><option value="right">左文右图</option></select></label>}
 {Object.keys(b).filter(k=>labels[k]&&k!=='image').map(k=>{
 const opts={value:b[k],maxLength:k==='body'?4000:k==='link'?350:180,onChange:e=>patch(i,{[k]:e.target.value})}
 return <label key={k}>{labels[k]}{k==='body'?<textarea rows={5} {...opts}/>:<input {...opts}/>}</label>
 })}
 </fieldset></details>})}</div>
}
