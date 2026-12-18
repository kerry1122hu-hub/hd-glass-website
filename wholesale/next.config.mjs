export default {
  devIndicators:false, poweredByHeader:false,
  serverExternalPackages:['nodemailer','csv-parse'],
  async redirects(){return [{source:'/index.html',destination:'/',permanent:true}]},
  async headers(){return [{source:'/:path*',headers:[
    {key:'X-Frame-Options',value:'DENY'},
    {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
    {key:'X-Content-Type-Options',value:'nosniff'}
  ]}]}
}
