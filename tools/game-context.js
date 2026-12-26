'use strict';
// Run directly with Node. Exercise the browser game logic without rendering or audio.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const noop=()=>{};
const element={style:{},classList:{toggle:noop},getContext:()=>({}),append:noop,
 querySelector:()=>element,querySelectorAll:()=>[],addEventListener:noop,blur:noop};
const document={...element,createElement:()=>({...element}),getElementById:()=>element,
 fonts:{load:()=>new Promise(()=>{})}};
const context=vm.createContext({assert:require('node:assert/strict'),console,document,setTimeout:noop,
 window:{addEventListener:noop},Image:class{decode(){}}});
const page=fs.readFileSync(path.join(__dirname,'../site/index.html'),'utf8');
for(const [,name] of page.matchAll(/<script src="([\w-]+\.js)"><\/script>/g)){
 if(name==='net.js')continue;
 const src=fs.readFileSync(path.join(__dirname,'../site',name),'utf8');
 vm.runInContext(src,context,{filename:name});
}
module.exports=context;
