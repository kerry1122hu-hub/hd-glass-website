const sourceNames={Unknown:'直接访问或来源未知',Referral:'其他外部网站'}
export function sourceText(v){
 return v?[sourceNames[v.source]||v.source,v.source,v.entry,v.first,...v.views,v.reported,v.refQuery,v.siteQuery,v.sourceTag,v.medium,v.term,v.campaign,v.paid,...v.products.map(p=>p.page)].join(' '):''
}
function Page({path}){
 return path?<a href={path} target="_blank" rel="noreferrer">{decodeURI(path)}</a>:<>未记录</>
}
export default function EnquirySource({visit:v}){
 if(!v)return <p>询价来源 · 无访问记录</p>
 return <details style={{overflowWrap:'anywhere',marginBlock:'1em'}}>
  <summary style={{cursor:'pointer'}}>询价来源 · {sourceNames[v.source]||v.source} {v.paid&&' · '+v.paid+' 标记'} {v.entry&&' · '+decodeURI(v.entry)}</summary>
  <p>本次入口　<Page path={v.entry}/><br/>首个商品或专题　<Page path={v.first}/></p>
  <div>外部搜索词（来源页提供）　{v.refQuery||'未提供'}</div>
  <div>客户自述搜索词　{v.reported||'未填写'}</div>
  <div>最近站内搜索　{v.siteQuery||'未记录'}</div>
  {(v.sourceTag||v.medium||v.campaign||v.term)&&<p>推广来源　{v.sourceTag||'—'}　媒介　{v.medium||'—'}<br/>活动　{v.campaign||'—'}　推广关键词　{v.term||'—'}</p>}
  {v.views.length>0&&<p>最近浏览（按最后访问排序，最多 10 页）<br/>{v.views.map((url,i)=><span key={i}>{i>0?' → ':''}<Page path={url}/></span>)}</p>}
  {v.products.map(p=><div key={p.sku}>{p.sku} · <Page path={p.page}/> · {p.added?'本次从商品页加入':'未记录本次加入动作'}</div>)}
  <small>客户同意分享的浏览器记录，仅供参考。推广关键词和客户自述均不能证明实际搜索词。</small>
 </details>
}
