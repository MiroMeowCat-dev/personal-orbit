export const modules = [
 {id:'core',index:'00',code:'CORE',name:'核心档案',english:'IDENTITY CORE',brand:'IDENTITY<br>ARCHIVE',description:'MiroMeowCat 的核心信息。从这里，认识这片个人星系。',tagline:'记录生活，也把想法变成作品。',tabs:['个人档案','星系结构','保持连接']},
 {id:'life',index:'01',code:'TERRA',name:'生活影像',english:'LIFE & TRAVEL ARCHIVE',brand:'LIFE<br>ARCHIVE',description:'出去玩的照片与视频，生活中想留下的片段。',tagline:'把旅途里的光，带回自己的轨道。',tabs:['照片档案','影像手记','旅行足迹']},
 {id:'ai',index:'02',code:'PRISM',name:'AI 创作',english:'AI CREATION ARCHIVE',brand:'CREATIVE<br>ARCHIVE',description:'用 AI 做出来的东西：从灵感、实验，到可以分享的作品。',tagline:'让想象，在现实里留下形状。',tabs:['作品索引','创作过程','关联链接']},
 {id:'lab',index:'03',code:'REACTOR',name:'实验室与技能',english:'LABORATORY & SKILLS',brand:'RESEARCH<br>ARCHIVE',description:'学校实验室的项目、参与的工作，以及在实践中积累的技能。',tagline:'每一次实验，都是新的坐标。',tabs:['实验档案','技能图谱','项目记录']},
 {id:'journey',index:'04',code:'VOYAGER',name:'成长轨迹',english:'CONTINUOUS EXPLORATION',brand:'VOYAGER<br>ARCHIVE',description:'学习、创作与实践的轨迹，也为未来的实习经历留好位置。',tagline:'轨道，还在向真实世界延伸。',tabs:['成长轨迹','未来实习','阶段记录']},
 {id:'connect',index:'05',code:'RELAY',name:'社交引力场',english:'SOCIAL CONNECTIONS',brand:'SOCIAL<br>ARCHIVE',description:'同一个 MiroMeowCat，在国内和海外平台的不同坐标。',tagline:'频率相遇，就有了连接。',tabs:['国内平台','海外平台','联系我']},
];
export const getModule = id => modules.find(module=>module.id===id) || modules[0];
export const escapeHTML=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const note=text=>`<p class="archive-note">${text}</p>`;
const empty=(symbol,title,text)=>`<div class="archive-empty"><span aria-hidden="true">${symbol}</span><h3>${title}</h3><p>${text}</p></div>`;
const rows=items=>`<div class="data-rows">${items.map(([name,value])=>`<div class="data-row"><span>${name}</span><strong>${value}</strong></div>`).join('')}</div>`;
const lead=text=>`<h3 class="archive-lead">${text}</h3>`;
const file=(id,number,title,text)=>`<button class="file-row" data-file="${id}"><span class="file-icon">${number.slice(-2)}</span><span><small>MM-C / ${number} · 待添加${id==='lab'?'项目':'作品'}</small><h3>${title}</h3><p>${text}</p></span><b>↗</b></button>`;
function socials(data,region){
 const list=region==='domestic'?data.socials.slice(0,6):data.socials.slice(6);
 return `<div class="social-grid">${list.map(item=>{
   let href='';try{const url=new URL(item.url);if(['https:','http:'].includes(url.protocol))href=url.href;}catch{}
   const inner=`<span class="social-symbol" aria-hidden="true">${escapeHTML(item.icon)}</span><span><strong>${escapeHTML(item.name)}</strong><small>${href?escapeHTML(item.label):'链接待添加'}</small></span><b aria-hidden="true">↗</b>`;
   return href?`<a class="social-item" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer" aria-label="访问 ${escapeHTML(item.name)}（新标签页）">${inner}</a>`:`<button class="social-item" data-social="${escapeHTML(item.name)}">${inner}</button>`;
 }).join('')}</div>`;
}
const blank=text=>`<div class="archive-placeholder"><p>${text}</p></div>`;
export function renderArchive(id,tab,data){
 if(id==='core'){
  if(tab===0)return `<div class="profile-name">MiroMeowCat<span>个人档案</span></div><p class="profile-focus">生活影像 · AI 创作 · 实验室</p><div class="profile-links"><button data-switch-module="life">生活影像 ↗</button><button data-switch-module="ai">AI 创作 ↗</button><button data-switch-module="lab">实验室与技能 ↗</button></div>`;
  if(tab===1)return `<div class="module-list">${modules.slice(1).map(m=>`<button class="module-row" data-switch-module="${m.id}"><small>${m.index}</small><div><strong>${m.name}</strong></div><b>↗</b></button>`).join('')}</div>`;
  return `<button class="file-row" data-switch-module="connect"><span><h3>社交引力场</h3></span><b>↗</b></button>`;
 }
 if(id==='life'){
  if(tab===0)return `<div class="archive-media-grid"><button class="archive-photo" data-photo="landscape"><img src="assets/landscape.jpg" alt="示例照片，非本人拍摄"><span class="media-caption">山野之间 <small>↗</small></span></button><button class="archive-photo" data-photo="sea"><img src="assets/sea.jpg" alt="示例照片，非本人拍摄"><span class="media-caption">沿着海岸线 <small>↗</small></span></button></div><p class="archive-note">示例照片 · Unsplash · 非本人拍摄</p>`;
  return blank(tab===1?'待添加影像':'待添加足迹');
 }
 if(id==='ai'){
  if(tab===0)return file('ai-visual','AI—001','生成影像','待补充')+file('ai-tools','AI—002','应用与工具','待补充');
  if(tab===1)return blank('待补充创作记录');
  return `<button class="file-row" data-social="GitHub"><span><h3>GitHub</h3><p>链接待添加</p></span><b>↗</b></button>`;
 }
 if(id==='lab'){
  if(tab===0)return `<section class="research-entry" aria-labelledby="transcriptomics-title">
   <h3 id="transcriptomics-title">RNA-seq 与基因集富集分析</h3>
   <p>从转录组数据出发，整理差异表达结果，检查基因集成员与富集方向，并将分析过程和图表写入可复查的报告。</p>
   <p>解读时关注数据分组、基因标识匹配，以及更换分析条件后结论是否一致。</p>
  </section>`;
  if(tab===1)return `<section class="research-entry" aria-labelledby="research-skills-title">
   <h3 id="research-skills-title">生信分析工作流</h3>
   <dl>
    <dt>数据检查</dt><dd>核对分组、基因标识和参考基因集。</dd>
    <dt>统计与可视化</dt><dd>检查富集方向、基因集成员及结果对分析条件的敏感性。</dd>
    <dt>可复现报告</dt><dd>使用 R 和 R Markdown 记录输入、参数、图表和分析结论。</dd>
   </dl>
  </section>`;
  return `<section class="research-entry" aria-labelledby="graph-project-title">
   <h3 id="graph-project-title">AI for Math · 图的正平方能量</h3>
   <p>围绕极大外平面图的正平方能量下界，我在做文献调研，梳理已知结论及其适用范围，并准备通过小规模算例考察图结构变化对邻接谱的影响。</p>
   <a href="https://arxiv.org/abs/2506.07264" target="_blank" rel="noopener noreferrer">阅读原论文（arXiv）</a>
  </section>`;
 }
 if(id==='journey'){
  if(tab===0)return `<div class="record-stack"><div><small>01</small><h3>学校与实验室</h3></div><div><small>02</small><h3>AI 创作</h3></div><div><small>03</small><h3>未来实习</h3></div></div>`;
  return blank(tab===1?'待添加实习经历':'待添加阶段记录');
 }
 if(tab<2)return socials(data,tab===0?'domestic':'overseas');
 const email=data.contactEmail||'',valid=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
 return valid?`<a class="file-row" href="mailto:${escapeHTML(email)}"><span><h3>${escapeHTML(email)}</h3></span><b>↗</b></a>`:blank('邮箱待添加');
}
