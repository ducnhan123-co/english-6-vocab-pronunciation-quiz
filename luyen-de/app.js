(()=>{'use strict';
const EXAMS=window.HKI_EXAMS||[],DICT=window.HKI_DICT||{};
const ALL=EXAMS.flatMap(e=>e.questions);
const TYPES={
 pronunciation:{name:'Phát âm',short:'Phát âm'},
 stress:{name:'Trọng âm',short:'Trọng âm'},
 grammar:{name:'Từ vựng & ngữ pháp',short:'Ngữ pháp / từ vựng'},
 wordform:{name:'Dạng từ · Word Form',short:'Word Form'},
 reading:{name:'Đọc hiểu',short:'Đọc hiểu'},
 rewrite:{name:'Viết lại câu',short:'Viết lại câu'}
};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const qs=new URLSearchParams(location.search),storageKey='english6_hki_exams_v3';
const SETS=[
 ...EXAMS.map(e=>({id:'exam'+e.id,name:'Đề luyện '+e.id,sub:'25 câu · 6 dạng bài',description:'25 câu tổng hợp: phát âm 3, trọng âm 2, từ vựng & ngữ pháp 12, word form 3, đọc hiểu 3, viết lại câu 2.',questions:e.questions})),
 {id:'pronunciation',name:'Luyện phát âm',sub:'12 câu · Gạch chân',description:'Nhận diện nguyên âm, phụ âm và cách đọc -s/-es.',questions:ALL.filter(q=>q.type==='pronunciation')},
 {id:'stress',name:'Luyện trọng âm',sub:'8 câu · Đọc từ',description:'Tìm từ có vị trí trọng âm khác so với ba từ còn lại.',questions:ALL.filter(q=>q.type==='stress')},
 {id:'grammar',name:'Từ vựng & ngữ pháp',sub:'48 câu · Trọng tâm',description:'Hiện tại đơn, hiện tại tiếp diễn, giới từ, must/mustn\'t, so sánh, từ vựng Unit 1–6.',questions:ALL.filter(q=>q.type==='grammar')},
 {id:'wordform',name:'Luyện Word Form',sub:'12 câu · Họ từ',description:'Đổi các từ gốc sang danh từ, động từ, tính từ hoặc trạng từ.',questions:ALL.filter(q=>q.type==='wordform')},
 {id:'reading',name:'Luyện đọc hiểu',sub:'12 câu · 4 đoạn',description:'Đọc các đoạn văn tự biên soạn về trường học, khu phố, thiên nhiên và Tết.',questions:ALL.filter(q=>q.type==='reading')},
 {id:'rewrite',name:'Luyện viết lại câu',sub:'8 câu · Đồng nghĩa',description:'Chọn câu viết lại đúng: so sánh, giới từ, must/mustn\'t, There are, How about...',questions:ALL.filter(q=>q.type==='rewrite')},
 {id:'all',name:'Tổng hợp toàn bộ',sub:'100 câu · Ôn sâu',description:'Toàn bộ 100 câu luyện mới; nên chọn thời gian 60 phút hoặc không giới hạn.',questions:ALL}
];
let chosen=qs.get('set')||'exam1';
if(!SETS.some(x=>x.id===chosen))chosen='exam1';
let session=null,ticker=null,glossToken='',showGloss=true,allowSpeak=true,finishedAt=null;

function getSet(id){return SETS.find(s=>s.id===id)||SETS[0]}
function wordNode(token,inside=null){
 const w=esc(token);
 return '<span class="word" role="button" tabindex="0" title="Chạm để xem nghĩa" data-word="'+w+'">'+(inside||w)+'</span>';
}
function clickable(s){return String(s||'').replace(/[A-Za-z]+(?:['’][A-Za-z]+)?/g,token=>wordNode(token))}
function marked(word,pattern){
 if(!pattern)return clickable(word);
 const i=word.toLowerCase().lastIndexOf(pattern.toLowerCase());
 if(i<0)return clickable(word);
 return wordNode(word,esc(word.slice(0,i))+'<u>'+esc(word.slice(i,i+pattern.length))+'</u>'+esc(word.slice(i+pattern.length)));
}
function normalize(w){return String(w||'').toLowerCase().trim().replace(/[’]/g,"'")}
function findMeaning(word){
 let w=normalize(word);
 if(DICT[w])return DICT[w];
 const candidates=[];
 if(w.endsWith("'s"))candidates.push(w.slice(0,-2));
 if(w.endsWith('ies'))candidates.push(w.slice(0,-3)+'y');
 if(w.endsWith('ing'))candidates.push(w.slice(0,-3),w.slice(0,-3)+'e');
 if(w.endsWith('ed'))candidates.push(w.slice(0,-2),w.slice(0,-1));
 if(w.endsWith('es'))candidates.push(w.slice(0,-2),w.slice(0,-1));
 if(w.endsWith('s'))candidates.push(w.slice(0,-1));
 if(w.endsWith('er'))candidates.push(w.slice(0,-2),w.slice(0,-1));
 if(w.endsWith('est'))candidates.push(w.slice(0,-3));
 for(const c of candidates)if(DICT[c])return DICT[c]+' (dạng biến đổi của '+c+')';
 return 'Từ này chưa có trong từ điển ôn tập. Em ghi lại để hỏi gia sư nhé.';
}
function openGloss(token){
 if(!showGloss)return;
 glossToken=token;$('glossWord').textContent=token;$('glossPOS').textContent='English → Tiếng Việt';
 $('glossMeaning').textContent=findMeaning(token);$('glossPopup').classList.remove('hidden');
 $('glossSpeak').disabled=!allowSpeak||!('speechSynthesis' in window);
}
function closeGloss(){$('glossPopup').classList.add('hidden')}
function speak(w){
 if(!('speechSynthesis' in window))return;
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(w);u.lang='en-US';u.rate=.83;speechSynthesis.speak(u)}catch(e){}
}
function drawSets(){
 $('setCards').innerHTML=SETS.map(s=>'<button type="button" data-set="'+esc(s.id)+'" class="setCard '+(s.id===chosen?'active':'')+'"><b>'+esc(s.name)+'</b><small>'+esc(s.sub)+'</small></button>').join('');
 $('setDescription').textContent=getSet(chosen).description;
 $('setCards').querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{chosen=b.dataset.set;drawSets();$('duration').value=chosen==='all'?'60':chosen==='grammar'?'50':chosen==='pronunciation'||chosen==='stress'||chosen==='rewrite'?'20':'30'});
}
function section(section){for(const id of ['intro','quiz','result'])$(id).classList.toggle('hidden',id!==section);closeGloss();window.scrollTo({top:0,behavior:'smooth'})}
function remaining(){return session&&!session.ended&&session.duration?Math.max(0,Math.ceil((session.deadline-Date.now())/1000)):0}
function timerText(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function startTimer(){clearInterval(ticker);tick();if(session.duration)ticker=setInterval(tick,500)}
function tick(){if(!session||session.ended)return;
 const time=session.duration?remaining():-1;
 $('timer').textContent=time<0?'Không giới hạn':timerText(time);
 $('timer').className='timer'+(time>=0&&time<=60?' expired':time>=0&&time<=300?' warning':'');
 if(time===0&&session.duration>0)finish(true);
}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(session))}catch(e){}}
function start(setId=chosen,override=null){
 const s=override||getSet(setId).questions;
 session={setId,ids:s.map(q=>q.id),mode:override?'learn':$('mode').value,duration:override?0:Number($('duration').value),deadline:0,answers:{},flagged:[],idx:0,ended:false,started:Date.now(),timerExpired:false};
 session.deadline=session.duration?Date.now()+session.duration*60000:0;
 showGloss=$('glossEnabled').checked;allowSpeak=$('speakEnabled').checked;
 persist();if(window.history&&location.hash!=='#dang-lam')history.pushState({englishPractice:true},'',location.pathname+location.search+'#dang-lam');section('quiz');renderQuestion();startTimer();
}
function activeList(){if(!session)return[];const map=new Map(ALL.map(q=>[q.id,q]));return session.ids.map(id=>map.get(id)).filter(Boolean)}
function current(){return activeList()[session.idx]}
function answered(){return Object.keys(session?.answers||{}).length}
function goto(i){if(!session||session.ended)return;const ar=activeList();if(i<0||i>=ar.length)return;session.idx=i;persist();renderQuestion()}
function renderQuestion(){
 const ar=activeList(),q=current();if(!q)return;
 const pick=session.answers[q.id];
 const been=pick!==undefined,learn=session.mode==='learn';
 $('quizTitle').textContent=session.setId==='review'?'Luyện lại câu cần ôn':getSet(session.setId).name;
 $('modeBadge').textContent=session.mode==='exam'?'THI THỬ · CHẤM KHI NỘP':'HỌC CÓ GIẢI THÍCH';
 $('qNo').textContent='Câu '+(session.idx+1)+' / '+ar.length;
 $('topicTag').textContent=TYPES[q.type]?.name||q.type;
 $('qProgress').textContent='Câu '+(session.idx+1)+' / '+ar.length;
 $('answeredCount').textContent=answered()+' / '+ar.length+' đã làm';
 $('progressBar').style.width=(100*answered()/ar.length)+'%';
 $('questionText').innerHTML=clickable(q.stem);
 const passage=$('passageWrap');passage.classList.toggle('hidden',!q.passage);
 if(q.passage)passage.innerHTML='<h4>📖 '+esc(q.passageTitle||'Reading')+'</h4><p>'+clickable(q.passage)+'</p>';
 $('questionHint').textContent=showGloss?'💡 Chạm vào từ tiếng Anh để xem nghĩa. Nhấn vào khoảng trống của lựa chọn để chọn đáp án.':'Chọn một phương án A, B, C hoặc D phù hợp nhất.';
 $('options').innerHTML=q.options.map((opt,i)=>{
  const s=been&&pick===i?' selected':'';
  const corr=been&&learn&&i===q.answer?' correct':'';
  const bad=been&&learn&&i===pick&&i!==q.answer?' wrong':'';
  const content=q.under?marked(opt,q.under[i]):clickable(opt);
  return '<div class="choice'+s+corr+bad+'" tabindex="0" role="button" aria-pressed="'+(pick===i)+'" data-opt="'+i+'"><span class="letter">'+String.fromCharCode(65+i)+'</span><div class="choiceText">'+content+'</div><span class="pickHint" aria-hidden="true">✓ Chọn</span></div>'
 }).join('');
 const f=$('feedback');f.classList.toggle('hidden',!(been&&learn));
 if(been&&learn){
  const correct=pick===q.answer;f.className='feedback '+(correct?'good':'bad');
  f.innerHTML='<b>'+(correct?'✓ Chính xác!':'✗ Chưa chính xác')+'</b> · Đáp án: <b>'+String.fromCharCode(65+q.answer)+'. '+esc(q.options[q.answer])+'</b><p style="margin:7px 0 0">'+esc(q.explain)+'</p>';
 }else f.className='feedback hidden';
 $('flag').textContent=session.flagged.includes(q.id)?'★ Đã đánh dấu':'☆ Đánh dấu ôn lại';
 $('prev').disabled=session.idx===0;
 $('next').textContent=session.idx===ar.length-1?'Xem lại câu đầu ↻':'Câu tiếp →';
 $('numberGrid').innerHTML=ar.map((item,i)=>{
  const done=session.answers[item.id]!==undefined,flag=session.flagged.includes(item.id);
  return '<button class="'+(done?'done ':'')+(flag?'flagged ':'')+(i===session.idx?'current':'')+'" data-go="'+i+'" aria-label="Đến câu '+(i+1)+'">'+(i+1)+'</button>';
 }).join('');
 $('numberGrid').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goto(Number(b.dataset.go)));
}
function chooseOption(i){
 if(!session||session.ended)return;
 const q=current();
 if(session.answers[q.id]!==undefined)return;
 session.answers[q.id]=i;
 persist();renderQuestion();
}
function finish(timeout=false){
 if(!session||session.ended)return;
 const ar=activeList();
 if(!timeout){
  const n=ar.length-answered();
  if(n>0&&!window.confirm('Còn '+n+' câu chưa làm. Em vẫn muốn nộp bài?'))return;
 }
 session.ended=true;session.timerExpired=timeout;
 persist();clearInterval(ticker);renderResults();section('result');
}
function renderResults(){
 const ar=activeList(),n=ar.length,ok=ar.filter(q=>session.answers[q.id]===q.answer).length,wrong=ar.filter(q=>session.answers[q.id]!==q.answer),empty=ar.filter(q=>session.answers[q.id]===undefined);
 const pct=n?Math.round(ok/n*100):0;
 $('resultTitle').textContent=session.timerExpired?'Hết thời gian!':'Đã hoàn thành bài luyện!';
 $('score').textContent=ok+' / '+n;
 $('resultNote').textContent='Điểm theo lần chọn đầu tiên: '+pct+'% · '+(pct>=85?'Nắm bài khá chắc, hãy kiểm tra lại lỗi sai.':pct>=60?'Đã có nền tảng, nên ôn lại các dạng chưa chắc.':'Cần ôn lại kiến thức theo từng nhóm trước khi làm đề mới.');
 $('metrics').innerHTML='<div class="metric"><b>'+ok+'</b><span>Đúng</span></div><div class="metric"><b>'+(wrong.length-empty.length)+'</b><span>Sai</span></div><div class="metric"><b>'+empty.length+'</b><span>Chưa làm</span></div>';
 $('retryWrong').disabled=!wrong.length;
 $('retryWrong').textContent=wrong.length?'↻ Luyện lại '+wrong.length+' câu sai / chưa làm':'✓ Không có câu sai';
 renderReview();
}
function renderReview(){
 const mode=$('resultFilter').value;
 $('reviewItems').innerHTML=activeList().filter(q=>mode==='all'||(mode==='wrong'&&session.answers[q.id]!==q.answer)||(mode==='right'&&session.answers[q.id]===q.answer)).map(q=>{
 const val=session.answers[q.id],isOK=val===q.answer;
 const given=val===undefined?'Chưa trả lời':String.fromCharCode(65+val)+'. '+q.options[val];
 const title='<span class="tag">'+esc(TYPES[q.type]?.short)+'</span> <span class="small muted">'+esc(q.id)+'</span>';
 return '<article class="reviewItem">'+title+'<h3>'+clickable(q.stem)+'</h3>'+(q.passage?'<p class="small">'+clickable(q.passage)+'</p>':'')+'<p class="'+(isOK?'correctText':'givenWrong')+'">Em chọn: '+clickable(given)+'</p><p class="correctText">Đúng: '+String.fromCharCode(65+q.answer)+'. '+clickable(q.options[q.answer])+'</p><p><b>Giải thích:</b> '+esc(q.explain)+'</p></article>';
 }).join('')||'<p class="muted">Không có câu nào thuộc nhóm này.</p>';
}
function toHome(){
 clearInterval(ticker);
 if(window.history&&location.hash==='#dang-lam')history.replaceState({practiceHome:true},'',location.pathname+location.search);
 section('intro');drawSets();showResume();
}
function showResume(){
 const has=session&&!session.ended&&session.ids&&session.ids.length;
 $('resumePractice').classList.toggle('hidden',!has);
 if(has)$('resumePractice').textContent='↩ Tiếp tục bài dở ('+Object.keys(session.answers||{}).length+'/'+session.ids.length+' câu)';
}
function resumeActive(){
 if(!session||session.ended)return;
 showGloss=$('glossEnabled').checked;allowSpeak=$('speakEnabled').checked;
 if(window.history&&location.hash!=='#dang-lam')history.pushState({englishPractice:true},'',location.pathname+location.search+'#dang-lam');
 section('quiz');renderQuestion();startTimer();
}
$('resumePractice').onclick=resumeActive;
window.addEventListener('popstate',()=>{if(session&&!$('intro').classList.contains('hidden'))toHome()});
$('setCards').addEventListener('click',e=>{}); // các nút lựa chọn được gắn trực tiếp khi render
$('start').onclick=()=>start();
$('prev').onclick=()=>goto(session.idx-1);
$('next').onclick=()=>goto(session.idx===activeList().length-1?0:session.idx+1);
$('flag').onclick=()=>{const q=current();const i=session.flagged.indexOf(q.id);if(i<0)session.flagged.push(q.id);else session.flagged.splice(i,1);persist();renderQuestion()};
$('submit').onclick=()=>finish(false);
$('goHome').onclick=toHome;$('quizChoose').onclick=toHome;
$('retryWrong').onclick=()=>{const bad=activeList().filter(q=>session.answers[q.id]!==q.answer);if(bad.length)start('review',bad)};
$('retryAll').onclick=()=>{const id=session.setId;if(id==='review'){chosen='exam1';start('exam1')}else{chosen=id;start(id)}};
$('backHome').onclick=toHome;
$('resultFilter').onchange=renderReview;
$('options').addEventListener('click',e=>{if(e.target.closest('.word'))return;const choice=e.target.closest('[data-opt]');if(choice)chooseOption(+choice.dataset.opt)});
$('options').addEventListener('keydown',e=>{const choice=e.target.closest('.choice');if(choice&&(e.key==='Enter'||e.key===' ')){e.preventDefault();chooseOption(+choice.dataset.opt)}});
document.addEventListener('click',e=>{
 const word=e.target.closest('.word');
 if(word){if(showGloss){e.stopPropagation();openGloss(word.dataset.word)}return}
 if(!e.target.closest('#glossPopup')&&!$('glossPopup').classList.contains('hidden'))closeGloss();
});
document.addEventListener('keydown',e=>{
 if(e.target.classList.contains('word')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openGloss(e.target.dataset.word);return}
 if(e.key==='Escape')closeGloss();
 if(!session||session.ended||$('quiz').classList.contains('hidden')||e.target.matches('input,select,textarea'))return;
 if(['1','2','3','4'].includes(e.key)&&!e.target.closest('button,.choice,.word'))chooseOption(Number(e.key)-1);
 if(e.key==='ArrowRight'&&!e.target.closest('button,.choice,.word'))goto(session.idx+1);
 if(e.key==='ArrowLeft'&&!e.target.closest('button,.choice,.word'))goto(session.idx-1);
});
$('glossClose').onclick=closeGloss;
$('glossSpeak').onclick=()=>{if(glossToken)speak(glossToken)};
const customSet=qs.get('set');if(customSet&&getSet(customSet).id===customSet)chosen=customSet;
drawSets();showGloss=$('glossEnabled').checked;allowSpeak=$('speakEnabled').checked;
try{
 const old=JSON.parse(localStorage.getItem(storageKey)||'null');
 const knownIds=new Set(ALL.map(q=>q.id));
 if(old&&Array.isArray(old.ids)&&old.ids.length&&!old.ended&&old.ids.every(x=>knownIds.has(x))&&old.started&&Date.now()-old.started<8*3600*1000){session=old;showResume()}
}catch(e){}
})();