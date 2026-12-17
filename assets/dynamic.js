// Affiche le contenu géré depuis /admin.html (réalisations, actualités), dans la langue de la page.
(function(){
  const LG=(document.documentElement.lang||'fr').slice(0,2);
  const LABELS={fr:{video:'Vidéo',social:'Social Media',web:'Web',graphisme:'Graphisme',discord:'Discord'},en:{video:'Video',social:'Social media',web:'Web',graphisme:'Graphic design',discord:'Discord'},nl:{video:'Video',social:'Sociale media',web:'Web',graphisme:'Grafisch ontwerp',discord:'Discord'}}[LG]||{};
  const NF={fr:'Contenu introuvable.',en:'Content not found.',nl:'Inhoud niet gevonden.'}[LG]||'Contenu introuvable.';
  const prefix=LG==='fr'?'':'/'+LG;
  const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
  const get=(type,id)=>fetch('/api/content?type='+type+(id?'&id='+encodeURIComponent(id):'')).then(r=>r.ok?r.json():null).catch(()=>null);
  const pick=(it,k)=>((it.i18n&&it.i18n[LG]&&it.i18n[LG][k])||it[k]||'');
  const grid=document.querySelector('.card-grid[data-dyn]');
  if(grid){
    const type=grid.dataset.dyn;
    get(type).then(items=>{
      if(!items||!items.length)return;
      grid.textContent='';
      items.forEach(it=>{
        const a=el('a','proj-card');a.href=prefix+'/'+type+'/'+encodeURIComponent(it.id);a.dataset.category=it.category;
        const m=el('div','proj-media');
        if(it.image){const i=document.createElement('img');i.src=it.image;i.alt=pick(it,'title');i.loading='lazy';i.style.cssText='width:100%;height:100%;object-fit:cover';m.appendChild(i)}
        else m.appendChild(el('div','ph',''));
        const b=el('div','proj-body');
        b.append(el('span','proj-cat',type==='realisations'?(LABELS[it.category]||it.category):it.category),el('h3','proj-title',pick(it,'title')),el('p','proj-client',pick(it,'client')||pick(it,'summary')));
        a.append(m,b);grid.appendChild(a);
      });
    });
    document.querySelectorAll('.filter-btn').forEach(btn=>btn.addEventListener('click',()=>{
      const f=btn.dataset.filter;
      grid.querySelectorAll('.proj-card').forEach(c=>{c.style.display=(f==='tout'||c.dataset.category===f)?'':'none'});
    }));
  }
  // Ancienne page detail.html?type=&id= (les pages /realisations/<id> sont rendues côté serveur)
  const box=document.getElementById('detail');
  if(box&&!box.dataset.ssr){
    const q=new URLSearchParams(location.search);
    get(q.get('type'),q.get('id')).then(it=>{
      if(!it){box.appendChild(el('p','lede',NF));return}
      document.title=pick(it,'title')+' — Netedia';
      box.append(el('p','eyebrow',LABELS[it.category]||it.category||''),el('h1','display-2',pick(it,'title')));
      if(pick(it,'client'))box.appendChild(el('p','lede',pick(it,'client')));
      if(it.image){const i=document.createElement('img');i.src=it.image;i.alt=pick(it,'title');i.style.cssText='max-width:100%;margin:24px 0';box.appendChild(i)}
      pick(it,'body').split(/\n\s*\n/).forEach(p=>{if(p.trim())box.appendChild(el('p','',p.trim()))});
    });
  }
})();
