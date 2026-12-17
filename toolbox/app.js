{
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem('neo-'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('neo-'+k,JSON.stringify(v))}catch(e){}}};
const eur=v=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:v<100?2:0}).format(v);
const toast=m=>{const t=$('toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)};
const copy=async(txt)=>{try{await navigator.clipboard.writeText(txt);toast('Kopiert')}catch(e){toast('Kopieren nicht möglich – bitte markieren')}};

/* Tabs */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Pro-Bereich vorerst ausgeblendet. Zum Reaktivieren auf true setzen (und Pro-Reiter in index.html wieder einfügen). */
const PRO_AKTIV=false;
const TABS=['kosten','check','tipp','prompts'].concat(PRO_AKTIV?['pro','leitfaden','puffer','matrix','stakeholder']:[]);
const NAVOF={leitfaden:'pro',puffer:'pro',matrix:'pro',stakeholder:'pro'};
const show=()=>{const h=location.hash.slice(1);const t=TABS.includes(h)?h:'kosten';
 TABS.forEach(x=>$('t-'+x).classList.toggle('on',x===t));
 document.querySelectorAll('nav.tabs a').forEach(a=>a.dataset.t===(NAVOF[t]||t)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(h&&TABS.includes(h))window.scrollTo(0,0)};
addEventListener('hashchange',show);show();
let pro=PRO_AKTIV&&store.get('pro',false);
const LOCK='<div class="lock"><b>Dieses Werkzeug gehört zu Pro.</b><span class="note">Einführungspreis: einmal 12 € – inklusive aller künftigen Updates.</span><a href="#pro">Pro freischalten →</a></div>';

/* 1 Kosten */
const k=store.get('k',{n:6,r:75,d:60});$('k-n').value=k.n;$('k-r').value=k.r;$('k-d').value=k.d;
let timer=null,start=0,elapsed=0;
const perMin=()=>Math.max(0,+$('k-n').value||0)*Math.max(0,+$('k-r').value||0)/60;
const calc=()=>{const d=+$('k-d').value;$('k-dl').textContent=d;const pm=perMin();
 if(!timer&&!elapsed){$('k-total').textContent=eur(pm*d);$('k-cap').textContent=`bei ${d} Minuten`}
 $('k-min').textContent=eur(pm);$('k-week').textContent=eur(pm*d*46);$('k-save').textContent=eur(pm*Math.min(15,d));
 store.set('k',{n:+$('k-n').value,r:+$('k-r').value,d})};
['k-n','k-r','k-d'].forEach(i=>$(i).addEventListener('input',calc));
const tick=()=>{const s=(elapsed+(Date.now()-start))/1000;$('k-total').textContent=eur(perMin()*s/60);
 const m=Math.floor(s/60),ss=String(Math.floor(s%60)).padStart(2,'0');$('k-cap').textContent=`läuft seit ${m}:${ss} Min.`};
$('k-start').addEventListener('click',()=>{if(timer){clearInterval(timer);timer=null;elapsed+=Date.now()-start;$('k-start').textContent='Weiterlaufen lassen';$('k-cap').textContent+=' – pausiert'}
 else{start=Date.now();timer=setInterval(tick,250);tick();$('k-start').textContent='Pause'}});
$('k-reset').addEventListener('click',()=>{clearInterval(timer);timer=null;elapsed=0;$('k-start').textContent='Live-Uhr starten';calc()});
calc();

/* 2 Check */
const CHECKS=['Es gibt ein klares Ziel oder eine Entscheidung','Alle Eingeladenen werden wirklich gebraucht','Die Agenda ist vorab verschickt','Unterlagen liegen vorher vor','Es ist klar, wer moderiert und wer protokolliert','Die Zeit ist so kurz wie möglich angesetzt'];
const c=store.get('c',{v:[],goal:'',agenda:''});
$('c-list').innerHTML=CHECKS.map((t,i)=>`<label><input type="checkbox" data-i="${i}" ${c.v.includes(i)?'checked':''}>${t}</label>`).join('');
$('c-goal').value=c.goal;$('c-agenda').value=c.agenda;
const VERD=['Ehrlich: Brauchst du dieses Meeting? Vielleicht reicht eine Mail.','Noch dünn – Ziel und Agenda zuerst klären.','Auf gutem Weg. Ein, zwei Punkte fehlen noch.','Gut vorbereitet. Das wird ein kurzes Meeting.'];
const ccalc=()=>{const v=[...document.querySelectorAll('#c-list input:checked')].map(x=>+x.dataset.i);const p=v.length/CHECKS.length;
 $('c-bar').style.width=(p*100)+'%';$('c-verdict').textContent=`${v.length} von ${CHECKS.length}: `+VERD[p<.34?0:p<.67?1:p<1?2:3];
 const g=$('c-goal').value.trim(),a=$('c-agenda').value.split('\n').map(s=>s.trim()).filter(Boolean);
 $('c-out').textContent=`Ziel: ${g||'[Ziel ergänzen]'}\n\nAgenda:\n${a.length?a.map((s,i)=>`${i+1}. ${s}`).join('\n'):'1. [Agendapunkt]'}\n\nBitte vorab: Unterlagen ansehen. Am Ende stehen Entscheidung und nächste Schritte.`;
 store.set('c',{v,goal:$('c-goal').value,agenda:$('c-agenda').value})};
$('c-list').addEventListener('change',ccalc);$('c-goal').addEventListener('input',ccalc);$('c-agenda').addEventListener('input',ccalc);
$('c-copy').addEventListener('click',()=>copy($('c-out').textContent));
$('c-reset').addEventListener('click',()=>{document.querySelectorAll('#c-list input').forEach(x=>x.checked=false);$('c-goal').value='';$('c-agenda').value='';ccalc()});
ccalc();

/* 3 Tipp */
const TIPS=[
['Meetings','Mit der Entscheidung beginnen','Schreib in die Einladung, was am Ende entschieden sein soll. Dann weiß jede:r, wofür die Zeit da ist.'],
['Meetings','25 statt 30 Minuten','Setz Termine 5 Minuten kürzer an. So bleibt Luft zwischen zwei Meetings – und niemand kommt zu spät.'],
['Meetings','Protokoll in drei Zeilen','Entscheidungen, To-dos mit Namen und Datum, offene Fragen. Mehr braucht ein Protokoll selten.'],
['Meetings','Erst lesen, dann reden','Schick Unterlagen vorher und starte mit 3 Minuten stillem Lesen. Die Diskussion wird deutlich fokussierter.'],
['Planung','Die Zwei-Minuten-Regel','Was in unter zwei Minuten erledigt ist, machst du sofort. Alles andere kommt auf die Liste.'],
['Planung','Puffer gehört in den Plan','Plane nicht mit dem besten Fall. Frag dich: Was ist realistisch, was ist der schlechteste Fall? Plane dazwischen.'],
['Planung','Drei Dinge pro Tag','Leg morgens drei Aufgaben fest, die heute wirklich zählen. Der Rest ist Bonus.'],
['Planung','Fokuszeit blocken','Trag dir feste Blöcke ohne Meetings in den Kalender ein – und verteidige sie wie einen Kundentermin.'],
['Stakeholder','Früh fragen statt spät erklären','Hol wichtige Leute vor der großen Runde einzeln ab. Überraschungen im Lenkungskreis vermeidest du so.'],
['Stakeholder','Schlechte Nachrichten mit Plan','Bring zu jedem Problem eine Option mit, besser zwei. So wird aus einer Hiobsbotschaft eine Entscheidungsvorlage.'],
['Stakeholder','Erwartungen aufschreiben','Halte nach jedem Abstimmungsgespräch schriftlich fest, was vereinbart wurde. Ein Zwei-Zeilen-Mail reicht.'],
['Stakeholder','„Ja, und …“ statt „Nein“','Wenn ein neuer Wunsch kommt: „Ja, und dafür verschiebt sich X“. So bleibt die Entscheidung bei der richtigen Person.'],
['KI','Rolle, Aufgabe, Format','Gib der KI eine Rolle, eine klare Aufgabe und das gewünschte Format. Schon werden Antworten brauchbarer.'],
['KI','Erst Entwurf, dann Feinschliff','Lass dir von der KI einen ersten Entwurf geben und überarbeite ihn selbst. Das leere Blatt ist der größte Zeitfresser.'],
['KI','Keine vertraulichen Daten','Gib nur in freigegebene Tools echte Projektdaten ein. Für alles andere: mit Platzhaltern arbeiten.'],
['KI','Nach Gegenargumenten fragen','Frag die KI: „Was spricht gegen meinen Plan?“ Sie findet oft blinde Flecken, bevor es dein Chef tut.']];
const PRO_TIPS=[
['Meetings','Der letzte Satz zählt','Beende jedes Meeting mit: „Wer macht was bis wann?“ Wenn darauf keine Antwort kommt, war es eine Diskussion – kein Meeting.'],
['Meetings','Parkplatz statt Abschweifen','Führ eine sichtbare Liste für Themen, die nicht auf die Agenda gehören. Niemand fühlt sich abgewürgt, und du bleibst im Zeitplan.'],
['Planung','Meilensteine als Ergebnis','Formuliere Meilensteine als Zustand: „Konzept ist freigegeben“ statt „Konzept schreiben“. So ist klar, wann er erreicht ist.'],
['Planung','Abhängigkeiten zuerst','Frag bei jeder Aufgabe: Auf wen warte ich? Wer wartet auf mich? Die meisten Verzögerungen stecken genau dort.'],
['Stakeholder','Die richtige Flughöhe','Die Geschäftsführung will Entscheidungen und Risiken, das Team Details. Ein Bericht für alle passt meist keinem.'],
['Stakeholder','Stille ist kein Ja','Wer im Meeting nichts sagt, ist nicht unbedingt einverstanden. Frag gezielt nach – besonders bei Betroffenen.'],
['KI','Beispiele mitgeben','Zeig der KI ein Beispiel für das gewünschte Ergebnis. Ein gutes Muster wirkt oft besser als eine lange Beschreibung.'],
['KI','Ergebnis immer prüfen','KI klingt sicher, auch wenn sie danebenliegt. Zahlen, Namen und Fakten prüfst du selbst, bevor etwas rausgeht.']];
const THEMES=['Alle','Meetings','Planung','Stakeholder','KI'];
let theme=store.get('theme','Alle');
const dayIdx=Math.floor(Date.now()/864e5);let off=0;
const pool=()=>TIPS.concat(pro?PRO_TIPS:[]).filter(t=>theme==='Alle'||t[0]===theme);
const renderTip=()=>{const p=pool();const t=p[(dayIdx+off)%p.length];$('p-tag').textContent=t[0];$('p-title').textContent=t[1];$('p-text').textContent=t[2];
 const extra=PRO_TIPS.filter(t=>theme==='Alle'||t[0]===theme).length;
 $('p-count').textContent=`${p.length} Tipps in diesem Thema · jeden Tag ein neuer`+(pro||!PRO_AKTIV?'':` · ${extra} weitere mit Pro`);
 document.querySelectorAll('#p-chips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.th===theme))};
$('p-chips').innerHTML=THEMES.map(t=>`<button type="button" data-th="${t}">${t}</button>`).join('');
$('p-chips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;theme=b.dataset.th;off=0;store.set('theme',theme);renderTip()});
$('p-next').addEventListener('click',()=>{off++;renderTip()});
$('p-copy').addEventListener('click',()=>copy(`${$('p-title').textContent} – ${$('p-text').textContent} (Neos Projekt-Toolbox, consultio labs)`));
renderTip();

/* 4 Prompts */
const PROMPTS=[
{n:'Statusbericht formulieren',f:[['Adressat','Lenkungskreis'],['Ampel','Gelb'],['Länge','maximal 10 Zeilen']],
 t:v=>`Du bist erfahrene:r Projektleiter:in. Formuliere einen Statusbericht für ${v[0]}.\nGesamtstatus: ${v[1]}.\nGliederung: 1) Kurzfazit in einem Satz, 2) Fortschritt seit letztem Bericht, 3) Risiken & Probleme mit Gegenmaßnahme, 4) Entscheidungsbedarf, 5) nächste Schritte.\nLänge: ${v[2]}. Sachlich, ohne Beschönigung.\n\nHier meine Stichpunkte:\n[Stichpunkte einfügen]`},
{n:'Meeting-Protokoll zusammenfassen',f:[['Meeting-Art','Jour fixe'],['Leser:innen','Projektteam']],
 t:v=>`Fasse die folgenden Notizen aus unserem ${v[0]} für ${v[1]} zusammen.\nStruktur: Entscheidungen, To-dos (Wer? Bis wann?), offene Fragen.\nMarkiere fehlende Verantwortliche oder Termine mit "⚠ fehlt".\n\nNotizen:\n[Notizen einfügen]`},
{n:'Risiken finden',f:[['Projektart','Software-Einführung'],['Phase','Planung']],
 t:v=>`Wir planen eine ${v[0]} und sind in der Phase "${v[1]}".\nNenne die 8 häufigsten Risiken für so ein Vorhaben. Für jedes Risiko: Beschreibung, Frühwarnzeichen, eine konkrete Gegenmaßnahme.\nAls Tabelle.\n\nZusätzlicher Kontext:\n[Rahmenbedingungen einfügen]`},
{n:'Schwierige Mail entschärfen',f:[['Empfänger','Fachbereichsleitung'],['Ton','freundlich, aber klar']],
 t:v=>`Überarbeite meinen Mailentwurf an die ${v[0]}.\nTon: ${v[1]}. Entferne Vorwürfe, behalte die Kernaussage, schlage am Ende einen konkreten nächsten Schritt vor.\nGib mir zwei Varianten: kurz und ausführlich.\n\nEntwurf:\n[Entwurf einfügen]`},
{n:'Gegenargumente prüfen',f:[['Vorhaben','Umstellung auf zweiwöchige Sprints']],
 t:v=>`Ich möchte folgendes vorschlagen: ${v[0]}.\nSpiele den kritischsten Stakeholder. Nenne die 5 stärksten Einwände und wie ich jeweils überzeugend darauf antworte.\n\nMein bisheriges Argument:\n[Argument einfügen]`},
{pro:1,n:'Projektauftrag entwerfen',f:[['Vorhaben','Einführung eines neuen Ticketsystems'],['Dauer','6 Monate']],
 t:v=>`Erstelle den Entwurf eines Projektauftrags für: ${v[0]} (geplante Dauer: ${v[1]}).\nAbschnitte: Ausgangslage, Ziele (messbar), Nicht-Ziele, Lieferergebnisse, Meilensteine, Rollen, Risiken, Budgetrahmen.\nMarkiere alles, was ich noch klären muss, mit "[offen]".\n\nBekannte Eckdaten:\n[Eckdaten einfügen]`},
{pro:1,n:'Lessons Learned moderieren',f:[['Teilnehmende','Kernteam'],['Zeit','60 Minuten']],
 t:v=>`Plane einen Lessons-Learned-Workshop mit dem ${v[0]} in ${v[1]}.\nGib mir: Ablauf mit Zeiten, 3 Leitfragen pro Block, eine Methode für ruhige Teilnehmende und eine Vorlage, um Maßnahmen festzuhalten.\n\nWas im Projekt besonders lief:\n[Stichpunkte einfügen]`},
{pro:1,n:'Kickoff-Agenda bauen',f:[['Projektart','interne Prozessoptimierung'],['Format','vor Ort, halber Tag']],
 t:v=>`Erstelle eine Kickoff-Agenda für ein Projekt zur ${v[0]}. Format: ${v[1]}.\nZiele des Kickoffs: gemeinsames Verständnis, Rollen klären, Spielregeln vereinbaren, erste Schritte festlegen.\nMit Zeitangaben, verantwortlicher Rolle und benötigtem Material pro Punkt.`},
{pro:1,n:'Change Request bewerten',f:[['Änderungswunsch','zusätzliche Berichtsfunktion'],['Projektphase','Umsetzung']],
 t:v=>`Bewerte den Änderungswunsch "${v[0]}" in der Projektphase ${v[1]}.\nStruktur: Nutzen, Auswirkung auf Zeit, Kosten, Qualität und Risiken, betroffene Rollen, Empfehlung (annehmen / später / ablehnen) mit Begründung.\nFormuliere zum Schluss eine kurze Entscheidungsvorlage.\n\nDetails:\n[Details einfügen]`}];
const q=store.get('q',{i:0,v:{}});
if(!PRO_AKTIV)PROMPTS.splice(0,PROMPTS.length,...PROMPTS.filter(p=>!p.pro));
const fields=()=>{const p=PROMPTS[+$('q-sel').value];const saved=q.v[$('q-sel').value]||[];
 if(p.pro&&!pro){$('q-fields').innerHTML=LOCK;$('q-out').hidden=true;$('q-copy').disabled=true;return}
 $('q-out').hidden=false;$('q-copy').disabled=false;
 $('q-fields').innerHTML=p.f.map((f,i)=>`<div><label for="q-f${i}">${f[0]}</label><input id="q-f${i}"></div>`).join('');
 p.f.forEach((f,i)=>{$('q-f'+i).value=saved[i]??f[1];$('q-f'+i).addEventListener('input',qcalc)});qcalc()};
const qcalc=()=>{const i=+$('q-sel').value,p=PROMPTS[i];const v=p.f.map((f,j)=>$('q-f'+j).value.trim()||`[${f[0]}]`);
 $('q-out').textContent=p.t(v);q.i=i;q.v[i]=p.f.map((f,j)=>$('q-f'+j).value);store.set('q',q)};
$('q-sel').addEventListener('change',fields);
$('q-copy').addEventListener('click',()=>copy($('q-out').textContent));
const fillSel=()=>{const cur=$('q-sel').value||q.i;$('q-sel').innerHTML=PROMPTS.map((p,i)=>`<option value="${i}">${p.n}${p.pro&&!pro?' (Pro)':''}</option>`).join('');$('q-sel').value=cur;fields()};

/* Pro: Puffer */
const bcalc=()=>{const o=+$('b-o').value||0,m=+$('b-m').value||0,p=+$('b-p').value||0,u=$('b-u').value;
 const e=(o+4*m+p)/6,sd=Math.max(0,(p-o)/6),s=e+sd,r=x=>x.toLocaleString('de-DE',{maximumFractionDigits:1});
 $('b-e').textContent=r(e);$('b-cap').textContent=`${u} – realistisch planen`;$('b-s').textContent=`${r(s)} ${u}`;$('b-buf').textContent=`+${r(Math.max(0,s-m))} ${u}`;
 $('b-warn').textContent=(o>m||m>p)?'Hinweis: Bester Fall ≤ wahrscheinlich ≤ schlechtester Fall – bitte prüfen.':'';
 $('b-out').textContent=`Realistisch rechnen wir mit ${r(e)} ${u}. Mit Puffer planen wir ${r(s)} ${u} ein (Schätzung: bester Fall ${r(o)}, wahrscheinlich ${r(m)}, schlechtester Fall ${r(p)}).`;
 store.set('b',{o,m,p,u})};
const b=store.get('b',null);if(b){$('b-o').value=b.o;$('b-m').value=b.m;$('b-p').value=b.p;$('b-u').value=b.u}
['b-o','b-m','b-p','b-u'].forEach(i=>$(i).addEventListener('input',bcalc));
$('b-copy').addEventListener('click',()=>copy($('b-out').textContent));bcalc();

/* Pro: Gesprächsleitfäden */
const GUIDES=[
{n:'Chef will den Termin vorziehen',
 goal:'Nicht „Ja“ oder „Nein“ sagen, sondern eine Entscheidung über Optionen herbeiführen. Ein früherer Termin ist fast immer möglich – nur nicht zum gleichen Preis an Umfang, Aufwand oder Risiko.',
 prep:['Was kann bis zum neuen Termin realistisch fertig sein – und was nicht?','Was würde es kosten, alles zu schaffen? (Leute, Überstunden, externe Hilfe)','Was ist das Mindeste, mit dem der Chef am neuen Termin trotzdem etwas Sinnvolles hätte?'],
 steps:[
 ['Den Grund verstehen','Hinter einem vorgezogenen Termin steckt fast immer ein Anlass – ein Kundentermin, eine Vorstandssitzung, Druck von oben. Wenn du ihn kennst, findest du bessere Lösungen.','Verstehe. Was ist der Anlass für den früheren Termin? Was genau muss bis dahin stehen?'],
 ['Nicht sofort zusagen','Ein schnelles „Kriegen wir hin“ wird später zum Problem. Bitte um kurze Bedenkzeit – das wirkt professionell, nicht ausweichend.','Ich möchte dir keine Zusage geben, die ich nicht halten kann. Lass mich das kurz durchrechnen – ich melde mich bis morgen Mittag mit Optionen.'],
 ['Die Lage ehrlich zeigen','Sachlich, ohne Jammern: was mit dem neuen Termin geht und was nicht. Zahlen und Fakten statt Gefühl.','Bis zum neuen Termin schaffen wir die Teile A und B sicher. Für C fehlen uns nach jetzigem Stand etwa zwei Wochen.'],
 ['Optionen anbieten','Biete mindestens zwei Wege an. So entscheidet dein Chef – und trägt die Entscheidung mit.','Ich sehe drei Möglichkeiten: Wir liefern zum neuen Termin einen ersten Teil und den Rest später. Oder wir holen uns Unterstützung, das kostet zusätzlich. Oder wir bleiben beim ursprünglichen Termin. Was ist dir am wichtigsten?'],
 ['Entscheidung festhalten','Erst wenn eine Option gewählt ist, ist das Gespräch fertig. Schick direkt danach eine kurze Mail – unten kannst du sie dir zusammenstellen.','Gut, dann halten wir fest: Option 1. Ich schick dir gleich eine kurze Zusammenfassung, damit wir beide vom Gleichen ausgehen.']],
 obj:[
 ['„Das muss einfach gehen.“','Nicht diskutieren, ob es geht – sondern was dafür wegfällt.','Ich will es möglich machen. Dann sag mir bitte, was dafür nach hinten rutschen darf.'],
 ['„Dann macht halt Überstunden.“','Kurzfristig eine Option, auf Dauer ein Risiko. Benenne die Grenze klar.','Für ein, zwei Wochen können wir das abfangen. Länger steigt das Fehlerrisiko deutlich – das sollten wir bewusst entscheiden.'],
 ['„Warum habt ihr keinen Puffer eingeplant?“','Nicht rechtfertigen. Der Puffer war für Unvorhergesehenes gedacht, nicht für einen neuen Termin.','Den Puffer haben wir – er ist für Risiken im Projekt gedacht. Wenn wir ihn jetzt für den früheren Termin nutzen, fehlt er uns, falls etwas schiefgeht.'],
 ['„Das andere Team schafft das auch.“','Vergleiche ruhig aufnehmen und auf die Fakten zurückführen.','Gut möglich, dass die Ausgangslage dort anders ist. Bei uns hängt es konkret an diesen Punkten – lass uns die anschauen.']],
 good:['Ruhig bleiben, Verständnis zeigen','Fakten statt Bauchgefühl','Immer mit Optionen kommen','Entscheidung schriftlich festhalten'],
 bad:['Spontan zusagen','„Das geht nicht“ ohne Alternative','Das Team oder andere beschuldigen','Ohne Entscheidung auseinandergehen'],
 fields:[['Bisheriger Termin','z. B. 30. Juni'],['Neuer Termin','z. B. 15. Juni']],
 opts:['Teillieferung zum neuen Termin','Zusätzliche Unterstützung','Beim bisherigen Termin bleiben'],
 mail:(v,o)=>{const[a,n]=v;return `Betreff: Unsere Abstimmung zum Termin\n\nHallo [Name],\n\ndanke für das Gespräch eben. Kurz zusammengefasst, damit wir vom Gleichen ausgehen:\n\nWir haben vereinbart: ${[
 `wir liefern zum ${n} einen ersten Teil (A und B). Die restlichen Punkte folgen wie geplant zum ${a}.`,
 `wir halten den ${n} und holen uns dafür zusätzliche Unterstützung. Ich kläre bis [Datum], wer das sein kann und was es kostet.`,
 `wir bleiben beim bisherigen Termin am ${a}. Zum ${n} gebe ich dir einen Zwischenstand.`][o]}\n\nFalls ich etwas falsch verstanden habe, sag mir bitte bis [Datum] Bescheid.\n\nViele Grüße\n[Dein Name]`}},

{n:'Der Umfang wächst ständig',
 goal:'Jeden neuen Wunsch sichtbar machen und bewusst entscheiden lassen – statt ihn still „mal eben“ mitzunehmen. Nicht die Wünsche sind das Problem, sondern dass keiner über ihren Preis entscheidet.',
 prep:['Welche zusätzlichen Wünsche sind seit Projektstart dazugekommen? Liste sie auf.','Was kosten sie zusammen grob an Zeit und Aufwand?','Wer darf Änderungen am Umfang eigentlich freigeben?'],
 steps:[
 ['Den Wunsch ernst nehmen','Wer einen Wunsch äußert, will meist etwas verbessern. Zeig, dass du ihn verstanden hast – ohne ihn sofort zuzusagen.','Das klingt sinnvoll, danke. Ich nehme es auf und schaue mir an, was es für unseren Plan bedeutet.'],
 ['Alles sichtbar machen','Einzelne Wünsche wirken klein. Erst die Summe zeigt, warum der Plan wackelt. Sammle sie an einer Stelle.','Mir ist aufgefallen: In den letzten Wochen sind sechs zusätzliche Wünsche dazugekommen. Zusammen sind das ungefähr zwei Wochen Arbeit.'],
 ['Die Folgen benennen','Mach klar, dass mehr Umfang etwas kostet – Zeit, Geld oder etwas anderes, das dafür wegfällt.','Wenn wir das alles zusätzlich umsetzen, verschiebt sich der Termin. Oder wir lassen dafür etwas aus dem ursprünglichen Plan weg.'],
 ['Priorisieren lassen','Nicht du entscheidest, was wichtiger ist, sondern wer das Projekt beauftragt. Gib die Wahl zurück.','Was davon ist dir wichtiger als das, was wir ursprünglich geplant haben? Dann tauschen wir.'],
 ['Eine Spielregel vereinbaren','Damit es nicht wieder passiert: ein einfacher Weg, wie neue Wünsche künftig entschieden werden.','Lass uns vereinbaren: Neue Wünsche sammle ich, und einmal pro Woche entscheiden wir gemeinsam, was davon reinkommt.']],
 obj:[
 ['„Das ist doch nur eine Kleinigkeit.“','Einzeln stimmt das oft. Zeig die Summe.','Einzeln ja. Zusammen sind es inzwischen etliche – deshalb möchte ich sie einmal gemeinsam anschauen.'],
 ['„Das war doch von Anfang an so gemeint.“','Nicht streiten, wer recht hat. Unterschiedliches Verständnis klären und neu festhalten.','Kann gut sein, dass wir das unterschiedlich verstanden haben. Lass uns jetzt festhalten, was genau dazugehört.'],
 ['„Dafür haben wir kein zusätzliches Budget.“','Dann bleibt nur tauschen statt draufpacken.','Verstehe. Dann lass uns gemeinsam entscheiden, was dafür aus dem bisherigen Plan rausgeht.'],
 ['„Du bist aber unflexibel.“','Flexibel heißt nicht, alles stillschweigend zu schlucken.','Ich will flexibel sein – deshalb sage ich offen, was eine Änderung kostet. Dann können wir gut entscheiden.']],
 good:['Wünsche wertschätzen','Alle Änderungen an einer Stelle sammeln','Folgen in Zeit oder Aufwand benennen','Entscheidung beim Auftraggeber lassen'],
 bad:['Wünsche nebenbei „mal eben“ erledigen','Pauschal ablehnen','Die Summe erst am Ende zeigen','Ohne klare Regel weitermachen'],
 fields:[['Neuer Wunsch (kurz)','z. B. zusätzlicher Export'],['Was dafür weicht','z. B. Auswertung B']],
 opts:['Wird umgesetzt, dafür entfällt etwas','Kommt in eine spätere Phase','Wird nicht umgesetzt'],
 mail:(v,o)=>{const[w,x]=v;return `Betreff: Entscheidung zum Änderungswunsch\n\nHallo [Name],\n\ndanke für die Abstimmung. Kurz festgehalten:\n\nZum Wunsch „${w}“ haben wir entschieden: ${[
 `Er wird umgesetzt. Dafür entfällt bzw. verschiebt sich: ${x}.`,
 `Er kommt in eine spätere Phase und wird nach dem aktuellen Meilenstein neu bewertet.`,
 `Er wird in diesem Projekt nicht umgesetzt. Ich habe ihn für später notiert.`][o]}\n\nAb sofort sammle ich neue Wünsche und wir entscheiden [wöchentlich] gemeinsam, was reinkommt.\n\nViele Grüße\n[Dein Name]`}},

{n:'Jemand im Team liefert nicht',
 goal:'Die Ursache verstehen und eine klare, gemeinsame Vereinbarung treffen – ohne die Person bloßzustellen. Meist steckt Überlastung oder Unklarheit dahinter, selten böser Wille.',
 prep:['Welche konkreten Beispiele gibt es? Was war wann vereinbart – und was ist passiert?','Was bedeutet das für das Projekt?','Welche Gründe könnte es geben? (zu viel auf dem Tisch, unklare Aufgabe, andere Prioritäten von der Führungskraft)'],
 steps:[
 ['Unter vier Augen ansprechen','Nie vor der Gruppe. Such dir einen ruhigen Moment und mach klar, dass es um eine gemeinsame Lösung geht.','Hast du kurz Zeit? Ich möchte mit dir über die Aufgabe sprechen – mir ist wichtig, dass wir das gemeinsam hinbekommen.'],
 ['Beobachtung statt Vorwurf','Beschreibe, was passiert ist und welche Folgen es hat. Keine Bewertung der Person.','Wir hatten den Entwurf für letzten Freitag vereinbart, er ist noch nicht da. Dadurch kann das Team mit dem nächsten Schritt nicht anfangen.'],
 ['Zuhören','Frag nach – und lass Raum für die Antwort. Oft erfährst du hier das eigentliche Problem.','Was steht dir gerade im Weg?'],
 ['Gemeinsam lösen','Biete Unterstützung an, wo du sie geben kannst. Manchmal musst du Prioritäten mit der Führungskraft klären.','Was brauchst du, damit es klappt? Soll ich mit deiner Führungskraft klären, was gerade Vorrang hat?'],
 ['Konkret vereinbaren','Ein neues Datum und ein Zwischenstand. So merkt ihr beide früh, ob es klappt.','Dann halten wir fest: Du schickst mir den Entwurf bis Mittwoch, und am Dienstag schauen wir kurz auf den Zwischenstand.']],
 obj:[
 ['„Ich hab einfach zu viel auf dem Tisch.“','Ernst nehmen. Das ist ein Ressourcenproblem, kein Charakterproblem.','Danke, dass du das offen sagst. Lass uns schauen, was du abgeben oder verschieben kannst – oder ob ich das mit deiner Führungskraft kläre.'],
 ['„Mir war nicht klar, dass das so dringend ist.“','Möglicherweise stimmt das. Verantwortung teilen und Klarheit schaffen.','Dann habe ich das nicht deutlich genug gesagt. Lass uns jetzt klar festhalten, bis wann was nötig ist.'],
 ['„Andere liefern auch nicht.“','Nicht ablenken lassen – aber zusagen, dass du das auch klärst.','Das schaue ich mir separat an. In diesem Gespräch geht es um unsere Vereinbarung.'],
 ['Es passiert wiederholt','Freundlich bleiben, aber deutlich werden – auch über nächste Schritte.','Das ist jetzt das zweite Mal, dass es nicht klappt. Wenn wir es gemeinsam nicht lösen, muss ich das mit deiner Führungskraft besprechen. Das möchte ich eigentlich vermeiden.']],
 good:['Früh ansprechen, nicht warten','Unter vier Augen','Konkrete Beispiele statt Pauschalurteil','Datum und Zwischenstand vereinbaren'],
 bad:['Vor der Gruppe kritisieren','„Immer“ und „nie“ sagen','Die Aufgabe still selbst übernehmen','Ohne Vereinbarung auseinandergehen'],
 fields:[['Aufgabe (kurz)','z. B. Entwurf Konzept'],['Neue Frist','z. B. Mittwoch'],['Zwischenstand am','z. B. Dienstag']],
 opts:['Keine zusätzliche Unterstützung nötig','Ich kläre Prioritäten mit der Führungskraft','Ein Teil der Aufgabe wird abgegeben'],
 mail:(v,o)=>{const[t,f,z]=v;return `Betreff: Unsere Vereinbarung zu ${t}\n\nHallo [Name],\n\ndanke für das offene Gespräch. Wie besprochen:\n\n– ${t} bis ${f}\n– kurzer Zwischenstand am ${z}\n– ${[
 'Du kommst so zurecht – melde dich bitte, falls sich etwas ändert.',
 'Ich kläre mit deiner Führungskraft, was gerade Vorrang hat, und gebe dir Bescheid.',
 'Den Teil [Teilaufgabe] übernimmt [Rolle], damit du dich auf den Rest konzentrieren kannst.'][o]}\n\nWenn etwas dazwischenkommt, sag mir bitte früh Bescheid – dann finden wir eine Lösung.\n\nViele Grüße\n[Dein Name]`}},

{n:'Ich muss einen Verzug melden',
 goal:'Früh, ehrlich und mit einem Plan kommen – damit aus der schlechten Nachricht eine Entscheidung wird. Je früher du meldest, desto mehr Optionen gibt es noch.',
 prep:['Wie groß ist der Verzug wirklich – realistisch, nicht schöngerechnet?','Was ist die Ursache, in einem Satz?','Welche zwei, drei Optionen gibt es, und was folgt jeweils daraus?'],
 steps:[
 ['Früh und direkt melden','Nicht abwarten, bis es keiner mehr übersehen kann. Wer früh kommt, wirkt souverän.','Ich möchte dich frühzeitig informieren: Nach jetzigem Stand halten wir den geplanten Termin nicht.'],
 ['Erst Klartext, dann Erklärung','Die Zahl zuerst, dann der Grund. Kein langer Anlauf, der die Nachricht versteckt.','Wir rechnen mit etwa zwei Wochen Verzug. Der Hauptgrund: Eine Zulieferung kam deutlich später als geplant.'],
 ['Verantwortung übernehmen','Keine Schuldzuweisung. Zeig, dass du die Lage im Griff hast und daraus lernst.','Das hätten wir früher erkennen können. Wir haben unsere Planung angepasst, damit uns das nicht noch mal passiert.'],
 ['Optionen mit Empfehlung','Komm nicht nur mit dem Problem, sondern mit Wegen – und sag, welchen du empfiehlst.','Wir können den Termin verschieben oder zum geplanten Termin einen Teil liefern. Ich empfehle die Teillieferung, weil das Wichtigste dann pünktlich da ist.'],
 ['Rhythmus vereinbaren','Nach einer schlechten Nachricht braucht es Vertrauen. Regelmäßige kurze Updates schaffen es.','Ich halte dich ab jetzt jeden Freitag kurz auf dem Laufenden, bis wir wieder im Plan sind.']],
 obj:[
 ['„Warum erfahre ich das erst jetzt?“','Berechtigt. Nicht rechtfertigen, sondern erklären und Besserung zusagen.','Verständliche Frage. Klar geworden ist es diese Woche – deshalb komme ich sofort. Künftig melde ich mich schon bei ersten Anzeichen.'],
 ['„Wer ist schuld?“','Den Blick auf die Lösung lenken. Ursachen später in Ruhe klären.','Mir geht es jetzt darum, den Schaden klein zu halten. Die Ursachen schauen wir uns in Ruhe im Rückblick an.'],
 ['„Geht das nicht doch schneller?“','Nur zu einem Preis. Den benennen.','Schneller geht es nur mit zusätzlicher Unterstützung oder weniger Umfang. Das wäre eine weitere Option, die wir bewusst entscheiden müssten.'],
 ['„Was sage ich jetzt nach oben?“','Hilf deinem Gegenüber, die Nachricht weiterzugeben.','Ich bereite dir die Lage und die Optionen auf einer Seite vor, die du direkt weitergeben kannst.']],
 good:['Früh melden','Zahl und Grund zuerst','Optionen mit Empfehlung mitbringen','Regelmäßige Updates zusagen'],
 bad:['Abwarten und hoffen','Schönrechnen','Schuld bei anderen suchen','Nur das Problem bringen, keine Lösung'],
 fields:[['Geplanter Termin','z. B. 30. Juni'],['Neuer realistischer Termin','z. B. 14. Juli'],['Grund (ein Satz)','z. B. Zulieferung kam später als geplant']],
 opts:['Termin wird verschoben','Teillieferung zum geplanten Termin','Zusätzliche Unterstützung, Termin bleibt'],
 mail:(v,o)=>{const[a,n,g]=v;return `Betreff: Aktueller Stand zum Termin ${a}\n\nHallo [Name],\n\nwie besprochen fasse ich kurz zusammen:\n\n– Der geplante Termin am ${a} ist nach jetzigem Stand nicht zu halten.\n– Grund: ${g}.\n– Vereinbart: ${[
 `Wir verschieben auf den ${n}.`,
 `Zum ${a} liefern wir einen ersten Teil, der Rest folgt bis ${n}.`,
 `Wir holen uns zusätzliche Unterstützung und halten den ${a}. Kosten und Personen kläre ich bis [Datum].`][o]}\n\nIch halte dich ab jetzt jeden [Freitag] kurz auf dem Laufenden.\n\nViele Grüße\n[Dein Name]`}}];

let gi=store.get('guide',0);if(!GUIDES[gi])gi=0;
const say=t=>`<div class="say"><q>${esc(t)}</q><button type="button" class="cp">Kopieren</button></div>`;
const renderGuide=()=>{const g=GUIDES[gi];
 $('l-sit').innerHTML=GUIDES.map((x,i)=>`<button type="button" data-g="${i}" aria-pressed="${i===gi}">${esc(x.n)}<small>${i===gi?'geöffnet':'öffnen'}</small></button>`).join('');
 $('l-guide').innerHTML=`<div class="goal"><b>Dein Ziel:</b> ${esc(g.goal)}</div>
<details><summary>Vor dem Gespräch: 3 Dinge klären</summary><div><div class="checks">${g.prep.map(p=>`<label><input type="checkbox">${esc(p)}</label>`).join('')}</div></div></details>
<ol class="steps">${g.steps.map(s=>`<li><div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p>${say(s[2])}</div></li>`).join('')}</ol>
<h3 style="font-size:21px">Wenn es Gegenwind gibt</h3>
<div>${g.obj.map(o=>`<details><summary>${esc(o[0])}</summary><div><p style="margin:0 0 8px">${esc(o[1])}</p>${say(o[2])}</div></details>`).join('')}</div>
<div class="dd"><div><h3>Das hilft</h3><ul>${g.good.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Das vermeiden</h3><ul>${g.bad.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>
<h3 style="font-size:21px">Die Mail danach</h3>
<div class="row">${g.fields.map((f,i)=>`<div><label for="l-f${i}">${esc(f[0])}</label><input id="l-f${i}" placeholder="${esc(f[1])}"></div>`).join('')}
<div><label for="l-opt">Vereinbart</label><select id="l-opt">${g.opts.map((o,i)=>`<option value="${i}">${esc(o)}</option>`).join('')}</select></div></div>
<div class="out" id="l-out"></div>
<div class="btns"><button class="pri" type="button" id="l-copy">Mail kopieren</button></div>`;
 lcalc()};
const lcalc=()=>{const g=GUIDES[gi];const v=g.fields.map((f,i)=>{const el=$('l-f'+i);return (el&&el.value.trim())||`[${f[0]}]`});
 $('l-out').textContent=g.mail(v,+$('l-opt').value)};
$('l-sit').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;gi=+b.dataset.g;store.set('guide',gi);renderGuide();$('l-guide').scrollIntoView({block:'start'})});
$('l-guide').addEventListener('input',e=>{if(e.target.matches('input:not([type=checkbox]),select'))lcalc()});
$('l-guide').addEventListener('change',e=>{if(e.target.matches('select'))lcalc()});
$('l-guide').addEventListener('click',e=>{const c=e.target.closest('.cp');if(c)copy(c.previousElementSibling.textContent);if(e.target.id==='l-copy')copy($('l-out').textContent)});
renderGuide();
/* Pro: Vier-Felder-Werkzeuge */
const quadTool=(el,c)=>{let items=store.get(c.key,c.sample);
 const save=()=>store.set(c.key,items);
 const qi=it=>c.quads.findIndex(x=>x.a===it.a&&x.b===it.b);
 const render=()=>{el.innerHTML=`<p class="sub">${c.sub}</p>
<form class="addrow" id="${c.key}-f"><div><label for="${c.key}-in">${c.label}</label><input id="${c.key}-in" maxlength="60" placeholder="${c.ph}"></div>
<div class="toggles"><label><input type="checkbox" id="${c.key}-a">${c.aL}</label><label><input type="checkbox" id="${c.key}-b">${c.bL}</label><button class="pri" type="submit">Hinzufügen</button></div></form>
<div class="axis"><span>${c.axis[0]}</span><span>${c.axis[1]}</span></div>
<div class="quad">${c.quads.map((d,qx)=>`<section class="${qx===0?'hot':''}" aria-label="${d.t}"><h3>${d.t}</h3><p class="hint">${d.h}</p><ul>${items.map((it,ix)=>qi(it)===qx?`<li><span>${esc(it.t)}</span><select data-mv="${ix}" aria-label="${esc(it.t)} verschieben" style="width:auto;min-height:36px;padding:4px 6px;font-size:13px">${c.quads.map((o,oi)=>`<option value="${oi}" ${oi===qx?'selected':''}>${o.t}</option>`).join('')}</select><button type="button" data-del="${ix}" aria-label="${esc(it.t)} löschen">×</button></li>`:'').join('')}</ul></section>`).join('')}</div>
<p class="note">${c.note}</p>
<div class="btns"><button class="pri" type="button" data-act="copy">Als Text kopieren</button><button type="button" data-act="clear">Alles löschen</button></div>`;
  el.querySelector('form').addEventListener('submit',e=>{e.preventDefault();const v=$(c.key+'-in').value.trim();if(!v)return;
   items.push({t:v,a:$(c.key+'-a').checked,b:$(c.key+'-b').checked});save();render();$(c.key+'-in').focus()})};
 el.addEventListener('change',e=>{const s=e.target.closest('[data-mv]');if(!s)return;const d=c.quads[+s.value];Object.assign(items[+s.dataset.mv],{a:d.a,b:d.b});save();render()});
 el.addEventListener('click',e=>{const d=e.target.closest('[data-del]'),a=e.target.closest('[data-act]');
  if(d){items.splice(+d.dataset.del,1);save();render()}
  if(a&&a.dataset.act==='clear'){items=[];save();render()}
  if(a&&a.dataset.act==='copy')copy(c.quads.map((d,qx)=>`${d.t}:\n${items.filter(it=>qi(it)===qx).map(it=>'– '+it.t).join('\n')||'– (leer)'}`).join('\n\n'))});
 render()};
quadTool($('m-body'),{key:'mx',label:'Aufgabe (kurz)',ph:'z. B. Angebot fertigstellen',aL:'wichtig',bL:'dringend',
 sub:'Sortiere deine Aufgaben nach wichtig und dringend (Eisenhower-Prinzip). Stichworte reichen.',axis:['↑ wichtig','dringend ←'],
 quads:[{a:true,b:true,t:'Sofort erledigen',h:'Heute angehen – selbst.'},{a:true,b:false,t:'Einplanen',h:'Fester Termin im Kalender.'},{a:false,b:true,t:'Delegieren',h:'Abgeben oder kurz halten.'},{a:false,b:false,t:'Streichen',h:'Bewusst weglassen.'}],
 note:'Beispieleinträge zum Ausprobieren. Nutze kurze Stichworte statt vertraulicher Details.',
 sample:[{t:'Angebot fertigstellen',a:true,b:true},{t:'Quartalsplanung vorbereiten',a:true,b:false},{t:'Rückfrage aus dem Nachbarteam',a:false,b:true},{t:'Alte Ablage aufräumen',a:false,b:false}]});
quadTool($('s-body'),{key:'sh',label:'Rolle (keine Namen)',ph:'z. B. Key User, Betriebsrat',aL:'großer Einfluss',bL:'hohes Interesse',
 sub:'Ordne Beteiligte nach Einfluss und Interesse ein und sieh, wie du mit ihnen umgehst. Rollen statt Namen – so bleibt die Map unbedenklich.',axis:['↑ Einfluss','Interesse'],
 quads:[{a:true,b:true,t:'Eng einbinden',h:'Regelmäßig abstimmen, früh beteiligen.'},{a:true,b:false,t:'Zufriedenstellen',h:'Kurz, auf Entscheidungen fokussiert informieren.'},{a:false,b:true,t:'Informieren',h:'Auf dem Laufenden halten, Feedback einholen.'},{a:false,b:false,t:'Beobachten',h:'Gelegentlich prüfen, ob sich etwas ändert.'}],
 note:'Beispieleinträge zum Ausprobieren. Deine Map bleibt nur auf diesem Gerät.',
 sample:[{t:'Auftraggeber:in',a:true,b:true},{t:'Geschäftsführung',a:true,b:false},{t:'Key User',a:false,b:true},{t:'Nachbarabteilung',a:false,b:false}]});

/* Pro: Freischaltung (Demo-Prüfung im Browser) */
if(PRO_AKTIV){
const sig=s=>{let h=7;for(const ch of s)h=(h*31+ch.charCodeAt(0))%1679616;return h.toString(36).toUpperCase().padStart(4,'0')};
const valid=code=>{const m=/^CL-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(code.trim().toUpperCase());return !!m&&m[2]===sig('neo'+m[1])};
const applyPro=()=>{$('pro-buy').hidden=pro;$('pro-done').hidden=!pro;
 document.querySelectorAll('#pro-list .lk').forEach(x=>{x.textContent=pro?'Öffnen':'Pro';x.classList.toggle('acc',pro)});
 document.querySelectorAll('.lockwrap').forEach(w=>{w.innerHTML=pro?'':LOCK;w.nextElementSibling.hidden=!pro});
 fillSel();renderTip()};
$('pro-unlock').addEventListener('click',()=>{if(valid($('pro-code').value)){pro=true;store.set('pro',true);applyPro();toast('Pro freigeschaltet')}
 else $('pro-msg').textContent='Dieser Code passt nicht. Format: CL-XXXX-XXXX'});
$('pro-code').addEventListener('keydown',e=>{if(e.key==='Enter')$('pro-unlock').click()});
$('pro-kaufen').addEventListener('click',()=>{$('pro-kaufmsg').textContent='Der Verkauf startet in Kürze. Folge Neo auf YouTube oder LinkedIn, dann erfährst du als Erste:r davon.'});
$('pro-lock').addEventListener('click',()=>{pro=false;store.set('pro',false);applyPro()});
applyPro();
}else{fillSel()}
/* Offline-Funktion */
if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
}
