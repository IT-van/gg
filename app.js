/* Tunnetko minut? – riippuvuudeton selainohjelma GitHub Pagesille. */
const app = document.querySelector('#app');
const config = window.APP_CONFIG || {};
const MAX_QUESTIONS = 30;
let draft = loadDraft();
let quizState = null;

function escapeHtml(value = '') {
  return String(value).replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
}
function hasConfig() { return config.SUPABASE_URL && config.SUPABASE_ANON_KEY; }
function apiHeaders(extra = {}) { return { apikey: config.SUPABASE_ANON_KEY, Authorization: `Bearer ${config.SUPABASE_ANON_KEY}`, 'Content-Type':'application/json', ...extra }; }
function slug() { return crypto.getRandomValues(new Uint32Array(2)).join('').slice(0, 14).toString(36).padStart(10,'0').slice(0,14); }
function loadDraft() { try { return JSON.parse(localStorage.getItem('tunne-minut-draft')) || { title:'', creator:'', questions:[] }; } catch { return { title:'', creator:'', questions:[] }; } }
function saveDraft() { localStorage.setItem('tunne-minut-draft', JSON.stringify(draft)); }
function freshQuestion() { return { text:'', optionCount:2, options:['',''], correct:0 }; }
function home() {
  app.innerHTML = `<section class="card hero"><p class="eyebrow">Ystäväpeli</p><h1>Kuinka hyvin<br>sinut tunnetaan?</h1><p class="lead">Luo oma kyselysi, lähetä yksi linkki ystävälle ja näe heti, kuinka hyvin hän tuntee sinut.</p><div class="action-row"><button class="primary" id="start-create">Luo kyselyhuone</button></div><div class="facts"><span>4–30 omaa kysymystä</span><span>Ei rekisteröitymistä</span><span>Ilmainen käyttää</span></div></section>`;
  document.querySelector('#start-create').addEventListener('click', builder);
}
function builder() {
  if (!draft.questions.length) draft.questions = Array.from({length:4}, freshQuestion);
  renderBuilder();
}
function renderBuilder(error = '') {
  app.innerHTML = `<section class="card"><div class="form-heading"><div><p class="eyebrow">Luo kyselyhuone</p><h2>Millainen sinä olet?</h2><p>Kirjoita kysymykset ja valitse jokaiselle yksi oikea vastaus. Tarvitset vähintään neljä kysymystä.</p></div><button class="ghost" id="cancel">Peruuta</button></div>
    <div class="field"><label for="quiz-title">Kyselyn nimi</label><input id="quiz-title" maxlength="80" placeholder="Esim. Kuinka hyvin tunnet Ainon?" value="${escapeHtml(draft.title)}"><p class="hint">Näkyy ystävällesi kyselyn alussa.</p></div>
    <div class="field"><label for="creator">Nimesi (valinnainen)</label><input id="creator" maxlength="40" placeholder="Esim. Aino" value="${escapeHtml(draft.creator)}"></div>
    <div id="questions"></div><div class="builder-actions"><button class="secondary" id="add-question" ${draft.questions.length >= MAX_QUESTIONS ? 'disabled':''}>+ Lisää kysymys</button><span class="counter">${draft.questions.length} / ${MAX_QUESTIONS} kysymystä</span></div>${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>`:''}<div class="action-row"><button class="primary" id="publish">Luo linkki</button></div></section>`;
  document.querySelector('#cancel').onclick = () => { draft={title:'',creator:'',questions:[]}; saveDraft(); home(); };
  document.querySelector('#quiz-title').oninput = e => { draft.title=e.target.value; saveDraft(); };
  document.querySelector('#creator').oninput = e => { draft.creator=e.target.value; saveDraft(); };
  document.querySelector('#add-question').onclick = () => { draft.questions.push(freshQuestion()); saveDraft(); renderBuilder(); };
  document.querySelector('#publish').onclick = publish;
  renderQuestions();
}
function renderQuestions() {
  const holder = document.querySelector('#questions');
  holder.innerHTML = draft.questions.map((q, i) => `<article class="question-card"><div class="question-top"><span class="number">Kysymys ${i+1}</span><div class="select-inline"><span>Vastauksia</span><select data-count="${i}" aria-label="Vastausten määrä kysymykselle ${i+1}"><option value="2" ${q.optionCount===2?'selected':''}>2</option><option value="3" ${q.optionCount===3?'selected':''}>3</option></select></div>${draft.questions.length>4 ? `<button class="ghost remove" data-remove="${i}">Poista</button>`:''}</div><div class="field"><label for="question-${i}">Kysymys</label><textarea id="question-${i}" data-question="${i}" maxlength="180" placeholder="Esim. Mikä on lempivärini?">${escapeHtml(q.text)}</textarea></div>${q.options.map((option, oi) => `<div class="option-row ${q.correct===oi?'correct':''}"><span class="choice-dot">${String.fromCharCode(65+oi)}</span><input data-option="${i}:${oi}" maxlength="100" placeholder="Vastaus ${String.fromCharCode(65+oi)}" value="${escapeHtml(option)}"><input type="radio" name="correct-${i}" value="${oi}" data-correct="${i}" ${q.correct===oi?'checked':''} aria-label="Tämä on oikea vastaus"></div>`).join('')}<p class="option-note">Valitse oikea vastaus oikean reunan ympyrästä.</p></article>`).join('');
  holder.querySelectorAll('[data-question]').forEach(el => el.oninput = e => { draft.questions[+e.target.dataset.question].text=e.target.value; saveDraft(); });
  holder.querySelectorAll('[data-option]').forEach(el => el.oninput = e => { const [qi,oi]=e.target.dataset.option.split(':').map(Number); draft.questions[qi].options[oi]=e.target.value; saveDraft(); });
  holder.querySelectorAll('[data-correct]').forEach(el => el.onchange = e => { draft.questions[+e.target.dataset.correct].correct=+e.target.value; saveDraft(); renderQuestions(); });
  holder.querySelectorAll('[data-count]').forEach(el => el.onchange = e => { const q=draft.questions[+e.target.dataset.count]; q.optionCount=+e.target.value; q.options=q.options.slice(0,q.optionCount); while(q.options.length<q.optionCount) q.options.push(''); if(q.correct>=q.optionCount) q.correct=0; saveDraft(); renderQuestions(); });
  holder.querySelectorAll('[data-remove]').forEach(el => el.onclick = e => { draft.questions.splice(+e.currentTarget.dataset.remove,1); saveDraft(); renderBuilder(); });
}
function validateDraft() {
  if (!hasConfig()) return 'Supabase-asetukset puuttuvat. Lisää URL ja anon-avain tiedostoon config.js.';
  if (draft.title.trim().length < 2) return 'Anna kyselylle nimi.';
  if (draft.questions.length < 4) return 'Lisää vähintään neljä kysymystä.';
  for (const [i,q] of draft.questions.entries()) { if (q.text.trim().length < 2) return `Kirjoita kysymys ${i+1}.`; if (q.options.some(o => o.trim().length < 1)) return `Täytä kaikki kysymyksen ${i+1} vastaukset.`; }
  return '';
}
async function publish() {
  const error=validateDraft(); if(error) return renderBuilder(error);
  const button=document.querySelector('#publish'); button.disabled=true; button.textContent='Luodaan…';
  const payload={slug:slug(),title:draft.title.trim(),creator_name:draft.creator.trim()||null,questions:draft.questions.map(q=>({text:q.text.trim(),options:q.options.map(o=>o.trim()),correct:q.correct})),status:'published'};
  try { const res=await fetch(`${config.SUPABASE_URL}/rest/v1/quiz_rooms`,{method:'POST',headers:apiHeaders({Prefer:'return=representation'}),body:JSON.stringify(payload)}); if(!res.ok) throw new Error(await res.text()); const room=(await res.json())[0]; draft={title:'',creator:'',questions:[]}; saveDraft(); share(room.slug); } catch (e) { console.error(e); renderBuilder('Huonetta ei voitu luoda. Tarkista Supabase-asetukset ja SQL-säännöt, ja yritä uudelleen.'); }
}
function share(roomSlug) { const url=new URL(location.href); url.search=''; url.searchParams.set('huone',roomSlug); app.innerHTML=`<section class="card center"><p class="eyebrow">Huone on valmis</p><h1>Jaa linkki ystävälle</h1><p class="lead">Kun ystäväsi on vastannut viimeiseen kysymykseen, hän näkee heti tuloksensa.</p><div class="link-box"><input id="share-link" readonly value="${escapeHtml(url.href)}" aria-label="Jaettava linkki"><button class="primary" id="copy">Kopioi</button></div><p class="share-note">Vain linkin saanut henkilö voi avata kyselysi.</p><div class="action-row"><a class="secondary button" href="${escapeHtml(url.href)}">Esikatsele kyselyä</a><a class="ghost button" href="./">Luo uusi</a></div></section>`; document.querySelector('#copy').onclick=async()=>{await navigator.clipboard.writeText(url.href); document.querySelector('#copy').textContent='Kopioitu!';}; }
async function loadQuiz(roomSlug) {
  app.innerHTML='<section class="card center"><div class="loader"></div><p class="muted">Haetaan kyselyä…</p></section>';
  if(!hasConfig()) return notFound('Kyselypalvelua ei ole vielä asetettu oikein.');
  try { const endpoint=`${config.SUPABASE_URL}/rest/v1/quiz_rooms?slug=eq.${encodeURIComponent(roomSlug)}&status=eq.published&select=id,title,creator_name,questions`; const res=await fetch(endpoint,{headers:apiHeaders()}); if(!res.ok) throw Error(); const rooms=await res.json(); if(!rooms.length) return notFound('Tätä kyselyhuonetta ei löytynyt tai linkki on virheellinen.'); quizState={room:rooms[0],index:0,answers:[]}; renderQuiz(); } catch { notFound('Kyselyä ei voitu avata. Yritä hetken kuluttua uudelleen.'); }
}
function notFound(message) { app.innerHTML=`<section class="card center"><p class="eyebrow">Hups</p><h1>Huone ei ole saatavilla</h1><p class="lead">${escapeHtml(message)}</p><div class="action-row"><a class="primary button" href="./">Etusivulle</a></div></section>`; }
function renderQuiz() { const {room,index}=quizState, q=room.questions[index], total=room.questions.length; app.innerHTML=`<section class="card"><p class="eyebrow">${escapeHtml(room.creator_name ? `${room.creator_name} kysyy` : 'Ystäväpeli')}</p><h2>${escapeHtml(room.title)}</h2><div class="progress" aria-label="Edistyminen"><span style="width:${(index/total)*100}%"></span></div><p class="quiz-meta">Kysymys ${index+1} / ${total}</p><h2>${escapeHtml(q.text)}</h2><div class="answers" role="radiogroup" aria-label="Vastausvaihtoehdot">${q.options.map((o,i)=>`<button class="answer" data-answer="${i}" role="radio" aria-checked="false"><span class="choice-dot">${String.fromCharCode(65+i)}</span> ${escapeHtml(o)}</button>`).join('')}</div></section>`; document.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>chooseAnswer(+btn.dataset.answer)); }
function chooseAnswer(answer) { const selected=document.querySelector(`[data-answer="${answer}"]`); document.querySelectorAll('[data-answer]').forEach(b=>b.disabled=true); selected.classList.add('selected'); selected.setAttribute('aria-checked','true'); const q=quizState.room.questions[quizState.index]; quizState.answers.push(answer); setTimeout(()=>{quizState.index++; if(quizState.index<quizState.room.questions.length) renderQuiz(); else showResult();},350); }
async function showResult() { const {room,answers}=quizState; const score=answers.reduce((sum,a,i)=>sum+(a===room.questions[i].correct?1:0),0); const total=room.questions.length; const pct=Math.round(score/total*100); const line=pct===100?'Täydellinen osuma — tunnet hänet todella hyvin!':pct>=70?'Aika vaikuttavaa — tunnet hänet hyvin!':pct>=40?'Hyvä alku, mutta uusia yksityiskohtia jäi vielä löydettäväksi.':'Nyt on hyvä hetki kysyä lisää ja oppia tuntemaan paremmin!'; app.innerHTML=`<section class="card center"><p class="eyebrow">Kysely valmis</p><h1>${escapeHtml(line)}</h1><div class="result-score">${score}<small>/ ${total} oikein</small></div><p class="lead">Sait ${pct} % vastauksista oikein.</p><div class="action-row"><a class="primary button" href="./">Luo oma kysely</a></div></section>`; try { await fetch(`${config.SUPABASE_URL}/rest/v1/quiz_responses`,{method:'POST',headers:apiHeaders(),body:JSON.stringify({room_id:room.id,score,total,answers})}); } catch(e) { console.warn('Tuloksen tallennus epäonnistui',e); } }
const roomSlug = new URLSearchParams(location.search).get('huone');
roomSlug ? loadQuiz(roomSlug) : home();
