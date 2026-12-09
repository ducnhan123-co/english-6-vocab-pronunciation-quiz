(()=>{'use strict';
const d=window.SCHOOL_ENGLISH_PHOTO,dict=window.HKI_DICT||{},$=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const words=s=>String(s||'').replace(/[A-Za-z]+(?:['’][A-Za-z]+)?/g,w=>'<span class="word" role="button" tabindex="0" data-word="'+esc(w)+'">'+esc(w)+'</span>');
const norm=s=>String(s||'').toLowerCase().trim().replace(/[.,?!]/g,'').replace(/\s+/g,' ');
let token='';
function lookup(word){const k=norm(word);return dict[k]||dict[k.replace(/s$/,'')]||'Chưa có nghĩa trong từ điển hiện tại. Hãy ghi lại để hỏi gia sư.'}
function show(w){token=w;$('glossWord').textContent=w;$('glossMeaning').textContent=lookup(w);$('glossPopup').classList.remove('hidden')}
function hide(){$('glossPopup').classList.add('hidden')}
function drawMc(){$('mcItems').innerHTML=d.mc.map(q=>'<article class="questionBox" data-mc="'+q.n+'"><span class="tag">Câu '+q.n+'</span><h3>'+words(q.stem)+'</h3><div class="answers4">'+q.opts.map((a,i)=>'<button type="button" class="answerBtn" data-a="'+i+'"><b>'+String.fromCharCode(65+i)+'.</b> '+words(a)+'</button>').join('')+'</div><div class="explain hidden"></div></article>').join('')}
function drawInput(id,target,stem,base,why,label){return '<article class="questionBox"><span class="tag">'+label+' '+id+'</span><h3>'+words(stem)+'</h3>'+(base?'<p class="muted">Từ gốc: <b>'+esc(base)+'</b></p>':'')+'<div class="answerRow"><input class="inputAnswer" autocomplete="off" data-id="'+id+'" placeholder="Em tự điền đáp án..."><button class="btn outline smallbtn" data-check="'+id+'">Kiểm tra</button><button class="btn outline smallbtn" data-reveal="'+id+'">Gợi ý đáp án</button></div><div class="explain hidden"></div></article>'}
function drawWf(){$('wfItems').innerHTML=d.wf.map(q=>drawInput(q.n,'wf',q.stem,q.root,q.why,'Word Form')).join('')}
function drawRe(){$('reItems').innerHTML=d.re.map(q=>drawInput(q.n,'re',q.stem+' → '+q.prompt,'',q.why,'Viết lại câu')).join('')}

function answer(explain,ok,ans,why){explain.className='explain';explain.innerHTML='<b class="'+(ok?'noticeAnswer':'')+'">'+(ok?'✓ Chính xác':'✗ Chưa chính xác')+'</b><p><b>Đáp án:</b> '+esc(ans)+'</p><p>'+esc(why)+'</p>'}
function checkInput(btn,force){const article=btn.closest('.questionBox'),id=+btn.dataset.check||+btn.dataset.reveal,isWF=article.parentElement.id==='wfItems',q=(isWF?d.wf:d.re).find(x=>x.n===id),input=article.querySelector('input'),arr=isWF?q.answers:[q.answer];const good=arr.some(x=>norm(x)===norm(input.value)),val=force?arr.join(' / '):input.value;
input.classList.toggle('good',good);input.classList.toggle('bad',!good&&!force);answer(article.querySelector('.explain'),good,arr.join(' / '),q.why);
}
document.addEventListener('click',e=>{
 const w=e.target.closest('.word');if(w){e.stopPropagation();show(w.dataset.word);return}
 if(e.target.closest('#glossPopup'))return;
 if(e.target.closest('[data-go-formats]')){chooseFormat();return}
 const tabBtn=e.target.closest('[data-tab]');if(tabBtn){switchTab(tabBtn.dataset.tab);return}
 const opt=e.target.closest('[data-a]');if(opt){const parent=opt.closest('[data-mc]'),q=d.mc.find(x=>x.n===+parent.dataset.mc),i=+opt.dataset.a;parent.querySelectorAll('[data-a]').forEach(b=>{b.classList.remove('selected','correct','wrong');if(+b.dataset.a===q.answer)b.classList.add('correct');else if(+b.dataset.a===i)b.classList.add('wrong')});opt.classList.add('selected');answer(parent.querySelector('.explain'),i===q.answer,String.fromCharCode(65+q.answer)+'. '+q.opts[q.answer],q.why);return}
 const chk=e.target.closest('[data-check],[data-reveal]');if(chk){checkInput(chk,Boolean(chk.dataset.reveal));return}
 if(!$('glossPopup').classList.contains('hidden'))hide();
});
document.addEventListener('keydown',e=>{if(e.target.classList.contains('word')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show(e.target.dataset.word)}if(e.key==='Escape')hide()});
$('closeGloss').onclick=hide;$('speak').onclick=()=>{if(!('speechSynthesis' in window))return;const u=new SpeechSynthesisUtterance(token);u.lang='en-US';u.rate=.82;speechSynthesis.cancel();speechSynthesis.speak(u)};
function switchTab(t,fromBack=false){
 if(!['mc','wf','re'].includes(t))return;
 document.querySelectorAll('#formatChooser [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));
 const pages={mc:'panelMc',wf:'panelWf',re:'panelRe'};
 for(const name of Object.keys(pages))$(pages[name]).classList.toggle('hidden',name!==t);
 if(!fromBack&&window.history&&location.hash!=='#dang-bai')history.pushState({englishSheet:true},'',location.pathname+location.search+'#dang-bai');
 $(pages[t]).scrollIntoView({behavior:'smooth',block:'start'});hide();
}
function chooseFormat(){
 document.querySelectorAll('#formatChooser [data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab==='mc'));
 ['panelMc','panelWf','panelRe'].forEach((id,i)=>$(id).classList.toggle('hidden',i!==0));
 if(window.history&&location.hash==='#dang-bai')history.replaceState({englishHome:true},'',location.pathname+location.search);
 $('formatChooser').scrollIntoView({behavior:'smooth',block:'start'});hide();
}
$('bottomHome').onclick=chooseFormat;
window.addEventListener('popstate',()=>chooseFormat());
$('resetAll').onclick=()=>{if(!confirm('Xóa toàn bộ bài đã làm trên trang này và làm lại?'))return;drawMc();drawWf();drawRe();window.scrollTo({top:0,behavior:'smooth'})};
drawMc();drawWf();drawRe();
})();