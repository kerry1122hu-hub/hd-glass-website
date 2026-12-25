import assert from 'node:assert/strict'
import {trackEntry,trackSearch,trackQuoteChange,clearVisit,enquiryVisit,cleanVisit} from '../lib/visit.mjs'
const data=new Map()
Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}})
globalThis.window={}
globalThis.location={origin:'https://en.houde-glass.com',search:'?category=Cups%20%26%20Drinkware&code=private'}
globalThis.document={referrer:'https://www.google.com.au/'}
trackEntry('catalogue','Cups & Drinkware')
document.referrer=location.origin+'/catalogue'
location.search=''
trackSearch('flower mug')
trackEntry('glass-cups.html')
trackQuoteChange({},{cup:1},true)
trackEntry('quote')
assert.equal(enquiryVisit(false,'anything'),undefined)
assert.equal(cleanVisit({consent:'true'}),undefined)
const lines=[{sku:'cup',parent:'glass-cups'},{sku:'other',parent:'vases'}]
const v=cleanVisit(enquiryVisit(true,'mugs Australia'),lines)
assert.equal(v.source,'Google')
assert.equal(v.refQuery,'')
assert.equal(v.reported,'mugs Australia')
assert.equal(v.siteQuery,'flower mug')
assert.equal(v.entry,'/catalogue?category=Cups%20%26%20Drinkware')
assert.equal(v.first,'/glass-cups.html')
assert.deepEqual(v.views,['/glass-cups.html'])
assert.deepEqual(v.products.map(x=>x.added),[true,false])
trackQuoteChange({cup:1},{},false)
assert(!cleanVisit(enquiryVisit(true),lines).products[0].added)
document.referrer='https://www.bing.com/search?q=bud+vase&token=private'
location.search='?utm_source=florists&utm_medium=cpc&utm_campaign=perth&utm_term=vases&msclkid=private'
trackEntry('vases.html')
const b=cleanVisit(enquiryVisit(true,'customer@example.com'))
assert.equal(b.refQuery,'bud vase')
assert.equal(b.term,'vases')
assert.equal(b.source,'Bing')
assert.equal(b.reported,'')
assert.equal(b.first,'/vases.html')
assert(!JSON.stringify([...data.values()]).includes('private'))
const unsafe=cleanVisit({consent:true,entry:'//bad.com',views:['/admin','/v.html?token=secret'],reported:'0412 345 678',source:'google.evil',term:'<script>'})
assert.deepEqual(unsafe.views,[])
assert(!unsafe.entry&&!unsafe.term&&!unsafe.reported)
assert.equal(unsafe.source,'Unknown')
const real=Date.now
Date.now=()=>real()+31*60*1000
assert.equal(enquiryVisit(true).entry,'')
Date.now=real
clearVisit()
assert.equal(data.size,0)
delete globalThis.sessionStorage
trackEntry('quote')
assert.equal(enquiryVisit(true,'tea').reported,'tea')
console.log('PASS: opt-in, referral, search, campaign, product attribution, expiry, redaction, unavailable storage')
