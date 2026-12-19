export default {
  outputFileTracingIncludes:{'/*':['./data/products.example.csv']},
  async rewrites(){return {beforeFiles:[{source:'/images/:file([0-9a-f]{64}\\.webp)',destination:'/api/image?file=:file'}]}},
  devIndicators:false, poweredByHeader:false,
  serverExternalPackages:['nodemailer','csv-parse'],
  async redirects(){return [{source:'/index.html',destination:'/',permanent:true}]},
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Robots-Tag',value:'noindex, nofollow'},
    {key:'X-Frame-Options',value:'DENY'},
    {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
    {key:'X-Content-Type-Options',value:'nosniff'}
  ]}]}
}
