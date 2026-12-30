// Kiểm bố cục chạy trong trang (dùng chung cho shots.mjs và qa-release.mjs): trả về danh sách lỗi.
export const AUDIT_JS = String.raw`(()=>{
    const out=[]; const W=innerWidth,H=innerHeight;
    const scrolls=(el)=>el.closest('.modal__body,.sheet__body');
    const root=document.querySelector('.modal')??document.querySelector('#root');
    for(const el of root.querySelectorAll('button')){
      const r=el.getBoundingClientRect(); if(!r.width) continue;
      const label=(el.dataset.qa||el.getAttribute('aria-label')||el.textContent).slice(0,24);
      if(r.width<43.5||r.height<43.5) out.push('nhỏ '+label+' '+Math.round(r.width)+'x'+Math.round(r.height));
      if(!scrolls(el)&&(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)) out.push('tràn màn '+label);
      if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+2) out.push('cắt chữ '+label);
    }
    for(const el of root.querySelectorAll('.topbar__title,.logo,.entry__panel,.stagecard,.stagemap__foot,.timebar,.toast,.daybar__res,.daybar__tools,.actionbar,.nightbar')){
      if(el.scrollWidth>el.clientWidth+1) out.push('tràn ngang '+el.className);
      if(!el.classList.contains('logo')&&el.scrollHeight>el.clientHeight+3) out.push('tràn dọc '+el.className);
    }
    const boxes=[...document.querySelectorAll('.skill,[data-qa="pause"],.rage')].map(e=>[e.dataset.qa||'rage',e.getBoundingClientRect()]);
    for(let i=0;i<boxes.length;i++) for(let j=i+1;j<boxes.length;j++){const [a,r]=boxes[i],[b,q]=boxes[j];
      if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1) out.push('chồng nút '+a+'/'+b);}
    if(W>H&&H<=500&&!document.querySelector('.modal')) for(const el of document.querySelectorAll('.topbar,.daybar')){
      const h=el.getBoundingClientRect().height; if(h>(el.closest('.lobby')?44.5:48.5)) out.push('TopBar cao '+Math.round(h));}
    const t=document.querySelector('.topbar__title');
    if(t){const r=t.getBoundingClientRect(); if(Math.abs(r.x+r.width/2-W/2)>2) out.push('TopBar lệch tâm');}
    const min=W>=700&&H>=700?52:48;
    for(const el of document.querySelectorAll('.sheet--day button,.actionbar button')){const r=el.getBoundingClientRect();
      if(r.width&&(r.height<min-.5||r.width<43.5)) out.push('nút ngày nhỏ '+(el.dataset.qa||'')+' '+Math.round(r.width)+'x'+Math.round(r.height));}
    const act=document.querySelector('.actionbar__night'); if(act&&act.getBoundingClientRect().height<55.5) out.push('nút Mời Đêm < 56px');
    // nút chọn nhánh phải thấy trọn mà không cần cuộn
    for(const el of document.querySelectorAll('.branch__go')){const r=el.getBoundingClientRect(),b=el.closest('.sheet__body').getBoundingClientRect();
      if(r.bottom>b.bottom+1) out.push('nút nhánh bị khuất '+el.dataset.qa+' '+Math.round(r.bottom-b.bottom)+'px');}
    for(const el of document.querySelectorAll('.skill')){const r=el.getBoundingClientRect(); const need=W>=700&&H>=700?60:52;
      if(r.width<need-.5||r.height<need-.5) out.push('nút kỹ năng nhỏ '+el.dataset.qa+' '+Math.round(r.width));}
    for(const el of document.querySelectorAll('.nightpop .modal__body')) if(el.scrollHeight>el.clientHeight+2) out.push('popup phải cuộn');
    const s=document.querySelector('.stage-area')?.getBoundingClientRect();
    if(s&&s.height<90) out.push('vùng cảnh quá thấp '+Math.round(s.height));
    const mb=document.querySelector('.stagemap .modal__body');
    if(mb&&H>=375&&mb.scrollHeight>mb.clientHeight+2) out.push('bản đồ phải cuộn '+mb.scrollHeight+'>'+mb.clientHeight);
    // Sảnh: phần giao diện đè lên cảnh 3D không quá 22% màn hình
    if(document.querySelector('.lobby')&&!document.querySelector('.modal')&&W>H){
      let used=0; for(const el of document.querySelectorAll('.lobby .chip,.lobby .topbar__title,.lobby button')){const r=el.getBoundingClientRect(); used+=r.width*r.height;}
      if(used/(W*H)>0.22) out.push('UI sảnh chiếm '+Math.round(used/(W*H)*100)+'%');
      }
    return out;})()`;
