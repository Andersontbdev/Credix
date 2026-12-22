/* Credix - camada Supabase (carregada depois do index.html) */
const CFG=window.CREDIX_CONFIG||{};
var ROLE=null,TEN=null,ME=null,TLIST=[];
let sb=null;
const SLUG=(new URLSearchParams(location.search).get('empresa')||'').toLowerCase();
const TY={simple:'s',compound:'c',price:'p'},TYR={s:'simple',c:'compound',p:'price'};
const PR={monthly:'m',biweekly:'q',weekly:'w',daily:'d'},PRR={m:'monthly',q:'biweekly',w:'weekly',d:'daily'};
const DKM={id_front:'rg',id_back:'rgv',address_proof:'end',selfie_id:'self'},DKR={rg:'id_front',rgv:'id_back',end:'address_proof',self:'selfie_id'};
const RQ={pending:'Em análise',approved:'Aprovada',rejected:'Recusada'};
const fc=s=>String(s||'').replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/,'$1.$2.$3-$4');
const SLUGIN=`oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9-]/g,'')"`;

/* ---------- utilitarios ---------- */
const sgn=async p=>{if(!p)return null;const r=await sb.storage.from('documents').createSignedUrl(p,3600);return r.data?r.data.signedUrl:null};
const up=async(p,b,t)=>{const r=await sb.storage.from('documents').upload(p,b,{upsert:true,contentType:t});if(r.error)throw r.error;return p};
const blobOf=u=>fetch(u).then(r=>r.blob());
const shrink=(f,m,q)=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('Imagem inválida')),'image/jpeg',q)};im.onerror=()=>no(new Error('Não foi possível ler a imagem'));im.src=u});
const fatal=m=>{$('#nv').innerHTML='';$('#c').innerHTML=`<div class="sg" style="max-width:480px;margin:24px auto"><h2>Atenção</h2><p>${esc(m)}</p><button class="s" onclick="logout()">Sair</button></div>`};

/* ---------- login e cadastro ---------- */
function authView(mode){mode=mode||(SLUG?'cli':'in');
$('#nv').innerHTML='';$('#bell').style.display='none';$('#lo').style.display='none';
const t={in:'Entrar',cli:'Criar conta de cliente',emp:'Criar conta da empresa'}[mode];
const extra=mode=='emp'?F('Nome da empresa','an','')+F('Endereço do seu link (letras e números)','as','','text',SLUGIN):mode=='cli'?F('Nome completo','an','')+'<div class="r">'+F('CPF (só números)','ac','')+F('Telefone','ap','','tel')+'</div>'+F('Código de convite (se a empresa já te cadastrou)','ak',''):'';
const links=mode=='in'?(SLUG?`<a href="#" onclick="authView('cli');return false">Sou cliente: criar minha conta</a> · `:'')+`<a href="#" onclick="authView('emp');return false">Quero usar o Credix na minha empresa</a>`:`<a href="#" onclick="authView('in');return false">Já tenho conta: entrar</a>`;
$('#c').innerHTML=`<div style="max-width:440px;margin:24px auto"><div class="sg"><h2>${t}</h2>${extra}${F('E-mail','ae','','email')}${F('Senha (mínimo 6 caracteres)','aw','','password')}<p id="am" style="color:var(--bad)"></p><button class="b" onclick="authGo('${mode}')">${t}</button><p style="margin-top:14px;font-size:13px">${links}</p></div></div>`}
async function authGo(mode){const m=$('#am'),e=$('#ae').value.trim(),w=$('#aw').value;m.textContent='';
if(!e||w.length<6){m.textContent='Informe e-mail e senha (mínimo 6 caracteres).';return}
try{
if(mode=='in'){const r=await sb.auth.signInWithPassword({email:e,password:w});if(r.error)throw r.error;return boot()}
const pend=mode=='emp'?{t:'emp',name:$('#an').value.trim(),slug:$('#as').value}:{t:'cli',slug:SLUG,name:$('#an').value.trim(),cpf:dg($('#ac').value),phone:$('#ap').value,code:$('#ak').value.trim()};
if(mode=='emp'&&(pend.name.length<2||pend.slug.length<3)){m.textContent='Informe o nome da empresa e um endereço com 3 letras ou mais.';return}
if(mode=='cli'&&(!pend.name||pend.cpf.length!=11)){m.textContent='Informe seu nome e um CPF com 11 números.';return}
localStorage.setItem('cpend',JSON.stringify(pend));
const r=await sb.auth.signUp({email:e,password:w});if(r.error)throw r.error;
if(r.data.session)return boot();
$('#c').innerHTML=`<div class="sg" style="max-width:440px;margin:24px auto"><h2>Confirme seu e-mail</h2><p>Enviamos um link para ${esc(e)}. Depois de confirmar, volte aqui e entre com seu e-mail e senha.</p><button class="s" onclick="authView('in')">Ir para o login</button></div>`;
}catch(x){m.textContent=x.message==='Invalid login credentials'?'E-mail ou senha incorretos.':x.message}}
async function logout(){await sb.auth.signOut();ROLE=null;TEN=null;ME=null;PM=false;CL=null;db={clients:[],loans:[],requests:[],cfg:{days:3}};authView('in')}

/* ---------- inicio ---------- */
async function boot(){$('#c').innerHTML='<div class="em">Carregando...</div>';
const s=await sb.auth.getSession();if(!s.data.session)return authView();
try{await start(s.data.session.user)}catch(e){fatal(e.message||String(e))}}
async function start(user){const sel='role,tenant_id,full_name';
let{data:p}=await sb.from('profiles').select(sel).eq('id',user.id).maybeSingle();
if(!p){const pend=JSON.parse(localStorage.getItem('cpend')||'null');
if(!pend)return fatal('Sua conta ainda não está vinculada a uma empresa. Use o link enviado pela empresa para criar a conta de cliente.');
const r=pend.t=='emp'?await sb.rpc('register_tenant',{p_name:pend.name,p_slug:pend.slug}):await sb.rpc('register_client',{p_slug:pend.slug,p_name:pend.name,p_cpf:pend.cpf,p_phone:pend.phone,p_code:pend.code||null});
if(r.error)return fatal(r.error.message);
localStorage.removeItem('cpend');
p=(await sb.from('profiles').select(sel).eq('id',user.id).single()).data}
ME=p;ROLE=p.role=='super_admin'?'super':p.role=='tenant_owner'?'owner':'client';
$('#lo').style.display='';
if(ROLE=='super')return render();
await loadAll()}

/* ---------- carga dos dados (Supabase -> modelo do app) ---------- */
async function loadAll(){
const t=await sb.from('tenants').select('*').eq('id',ME.tenant_id).single();if(t.error)return fatal(t.error.message);TEN=t.data;
db={clients:[],loans:[],requests:[],cfg:{days:+localStorage.getItem('cdays')||3,cred:{name:TEN.name,doc:TEN.creditor_doc,rg:TEN.creditor_rg,addr:TEN.creditor_address,foro:TEN.forum}}};
const lic=TEN.status!='suspended'&&new Date(TEN.license_expires_at)>new Date();
if(!lic)return fatal(ROLE=='owner'?'Sua licença está vencida ou suspensa. Fale com o administrador do Credix para renovar. Seus dados continuam guardados.':'Este serviço está temporariamente indisponível. Fale com a empresa que concedeu seu empréstimo.');
const R2=await Promise.all([sb.from('clients').select('*'),sb.from('loans').select('*').order('created_at'),sb.from('installments').select('*').order('n'),sb.from('loan_requests').select('*').order('created_at'),sb.from('contracts').select('*'),sb.from('client_documents').select('*')]);
for(const x of R2)if(x.error)return fatal(x.error.message);
const[c,l,i,r,k,d]=R2,docs={};
const du=await Promise.all(d.data.map(x=>sgn(x.storage_path)));
d.data.forEach((x,n)=>{(docs[x.client_id]=docs[x.client_id]||{})[DKM[x.kind]]=du[n]});
db.clients=c.data.map(x=>({id:x.id,name:x.name,phone:x.phone,doc:fc(x.cpf),rg:x.rg,addr:x.address,obs:x.notes,pin:x.invite_code,linked:!!x.user_id,docs:docs[x.id]||{}}));
const byL={};i.data.forEach(x=>(byL[x.loan_id]=byL[x.loan_id]||[]).push({id:x.id,n:x.n,due:x.due_date,amt:+x.amount,paid:+x.paid_amount,extra:+x.fees_paid}));
const ks={};k.data.forEach(x=>ks[x.loan_id]=x);
db.loans=await Promise.all(l.data.map(async x=>{const ps=byL[x.id]||[],s=ks[x.id];let sig;
if(s){const[a,b]=await Promise.all([sgn(s.signature_path),sgn(s.selfie_path)]);sig={img:a,photo:b,loc:s.lat==null?{fail:1}:{lat:+s.lat,lng:+s.lng,acc:Math.round(+s.accuracy_m||0)},ts:s.signed_at,hash:s.doc_hash,ua:s.user_agent||'',ip:s.ip,dev:s.timezone?{tz:s.timezone,lang:'—',scr:'—'}:null}}
return{id:x.id,cid:x.client_id,principal:+x.principal,rate:+x.rate,type:TY[x.interest_type],per:PR[x.period],date:x.start_date,multa:+x.late_fee_pct,mora:+x.late_interest_pct,total:ps.reduce((a,p)=>a+p.amt,0),released:x.status!='awaiting_release',relAt:x.released_at,parcels:ps,sig}}));
db.requests=r.data.map(x=>({id:x.id,cid:x.client_id,valor:+x.amount,n:x.installments_wanted,obs:x.purpose||'',date:x.created_at.slice(0,10),status:RQ[x.status]}));
if(ROLE=='client'){PM=true;CL=db.clients[0]?db.clients[0].id:null}
render()}

/* ---------- licenca e configuracoes (licenciado) ---------- */
const licBanner=()=>{if(ROLE!='owner'||!TEN)return'';const d=Math.ceil((new Date(TEN.license_expires_at)-Date.now())/864e5);return d<=7?`<div class="al wn" role="button" tabindex="0" onclick="go('g')">⏳ Sua licença${TEN.status=='trial'?' de teste':''} vence em ${Math.max(d,0)} dia(s). Fale com o administrador para renovar.</div>`:''};
function vCfg(){const link=location.origin+location.pathname+'?empresa='+TEN.slug,d=Math.ceil((new Date(TEN.license_expires_at)-Date.now())/864e5);
return`<div class="bar"><h2>Configurações</h2></div><div class="sg"><h3>Sua licença</h3><p>Plano <b>${esc(TEN.plan)}</b> · ${TEN.status=='trial'?'Teste':TEN.status=='active'?'Ativa':'Suspensa'} · ${d>0?`vence em <b>${d} dia(s)</b>`:'<b style="color:var(--bad)">vencida</b>'} · limite de ${TEN.max_clients} clientes</p></div>
<div class="sg"><h3>Link para seus clientes criarem conta</h3><p style="word-break:break-all"><b>${esc(link)}</b></p><p style="color:var(--mut);font-size:13px">Envie este link. O cliente cria a conta, envia documentos, assina o contrato e solicita empréstimos.</p></div>
<div class="sg"><h3>Dados do credor (aparecem no contrato)</h3><button class="s" onclick="credForm('')">Editar dados do credor</button></div>`}
async function saveCred(id){if(!$('#kn').value.trim())return alert2('Informe o nome do credor.');
const r=await sb.rpc('update_creditor',{p_name:$('#kn').value,p_doc:$('#kd').value,p_rg:$('#kr').value,p_address:$('#ka').value,p_forum:$('#kf').value});
if(r.error)return alert2(r.error.message);await loadAll();if(id)contract(id);else X()}

/* ---------- clientes ---------- */
async function saveClient(id){const n=$('#cn').value.trim();if(!n)return alert2('Informe o nome do cliente.');
const o={name:n,phone:$('#cp').value,cpf:dg($('#cd').value)||null,rg:$('#cr').value,address:$('#ca').value,notes:$('#co').value};
const r=id?await sb.from('clients').update(o).eq('id',id):await sb.from('clients').insert({...o,tenant_id:ME.tenant_id,invite_code:String(Math.floor(1e5+Math.random()*9e5))});
if(r.error)return alert2(r.error.code=='23505'?'Já existe um cliente com este CPF.':r.error.message);X();await loadAll()}
async function delClient(id){if(db.loans.some(l=>l.cid==id))return alert2('Este cliente tem empréstimos. Exclua os empréstimos antes.');
const r=await sb.from('clients').delete().eq('id',id);if(r.error)return alert2(r.error.message);X();await loadAll()}
function accessInfo(cid){const c=db.clients.find(x=>x.id==cid),link=location.origin+location.pathname+'?empresa='+TEN.slug;
if(c.linked)return M(`<h2>Acesso do cliente</h2><p>${esc(c.name)} já criou a conta e entra pelo link:</p><p style="word-break:break-all"><b>${esc(link)}</b></p><button class="s" onclick="X()">Fechar</button>`);
const msg=`Olá ${c.name}! Crie seu acesso ao portal para enviar documentos, assinar o contrato e acompanhar seu empréstimo: ${link}\nUse seu CPF e este código de convite: ${c.pin}`;
M(`<h2>Convite do cliente</h2><div class="pv">Código de convite: <b>${esc(c.pin)}</b><br>CPF cadastrado: <b>${esc(c.doc||'cadastre o CPF do cliente')}</b></div><p style="color:var(--mut);font-size:13px">O cliente abre o link, cria a conta com o mesmo CPF e este código, e os dados dele se ligam ao cadastro que você fez.</p><p style="word-break:break-all;font-size:13px">${esc(link)}</p><div class="ac" style="margin-top:12px">${c.phone?`<a class="s" target="_blank" rel="noopener" href="${wa(c,msg)}">Enviar convite no WhatsApp</a>`:''}<button class="s" onclick="X()">Fechar</button></div>`)}
async function attachDoc(cid,k,back,i){const f=i.files[0];if(!f)return;
try{const path=`${ME.tenant_id}/${cid}/${k}.jpg`;await up(path,await shrink(f,1400,.7),'image/jpeg');
const r=await sb.from('client_documents').upsert({client_id:cid,tenant_id:ME.tenant_id,kind:DKR[k],storage_path:path},{onConflict:'client_id,kind'});if(r.error)throw r.error;
await loadAll();docForm(cid,back)}catch(e){alert2(e.message)}}

/* ---------- emprestimos, pagamentos, contrato ---------- */
async function saveLoan(){const P=num('lv'),r=num('lr'),n=Math.round(num('ln'));if(P<=0||n<1)return alert2('Informe um valor e pelo menos 1 parcela.');
const t=$('#lt').value,p=$('#lp').value,d=$('#ld').value||today(),x=calc(P,r,n,t);
try{const a=await sb.from('loans').insert({tenant_id:ME.tenant_id,client_id:$('#lc').value,principal:P,rate:r,term:n,interest_type:TYR[t],period:PRR[p],start_date:d,late_fee_pct:num('lm'),late_interest_pct:num('lo')}).select('id').single();if(a.error)throw a.error;
const rows=[];for(let k=1;k<=n;k++)rows.push({loan_id:a.data.id,tenant_id:ME.tenant_id,n:k,due_date:addP(d,k,p),amount:Math.round(x.pm*100)/100});
const b=await sb.from('installments').insert(rows);if(b.error){await sb.from('loans').delete().eq('id',a.data.id);throw b.error}
X();T='l';await loadAll()}catch(e){alert2(e.message)}}
function delLoan(id){M(`<h2>Excluir empréstimo?</h2><p>O histórico de pagamentos e o contrato deste empréstimo serão apagados.</p><div class="ac"><button class="b" style="background:var(--bad)" onclick="rmLoan('${id}')">Excluir definitivamente</button><button class="s" onclick="viewLoan('${id}')">Voltar</button></div>`)}
async function rmLoan(id){const r=await sb.from('loans').delete().eq('id',id);if(r.error)return alert2(r.error.message);X();await loadAll()}
async function pay(id,n){const l=db.loans.find(x=>x.id==id),p=l.parcels.find(x=>x.n==n),x=num('pa'),e=late(l,p);if(x<=0)return alert2('Informe o valor recebido.');
let paid=p.paid,extra=p.extra||0;if(x>=rem(p)+e-.005){extra+=e;paid=p.amt}else paid+=x;
const r=await sb.from('installments').update({paid_amount:paid,fees_paid:extra}).eq('id',p.id);if(r.error)return alert2(r.error.message);X();await loadAll()}
async function release(id){const r=await sb.from('loans').update({status:'active',released_at:new Date().toISOString()}).eq('id',id);if(r.error)return alert2(r.error.message);await loadAll();viewLoan(id)}
async function doSign(id){const l=db.loans.find(x=>x.id==id);
if(!S.photo)return alert2('Tire a foto do rosto do devedor.');if(!S.loc)return alert2('Capture a localização.');if(!S.ink)return alert2('Faça a assinatura no quadro.');if(!$('#ag').checked)return alert2('Marque que leu e concorda com o contrato.');
const sig=$('#cv').toDataURL('image/png'),ts=new Date().toISOString();let h='indisponível';
try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode($('.ct').textContent+ts+sig+S.photo));h=[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')}catch(e){}
try{const base=`${ME.tenant_id}/${l.cid}/contrato-${l.id}`;
const[a,b]=await Promise.all([up(base+'-assinatura.png',await blobOf(sig),'image/png'),up(base+'-selfie.jpg',await blobOf(S.photo),'image/jpeg')]);
const r=await sb.from('contracts').insert({loan_id:l.id,tenant_id:ME.tenant_id,signature_path:a,selfie_path:b,lat:S.loc.lat??null,lng:S.loc.lng??null,accuracy_m:S.loc.acc??null,user_agent:navigator.userAgent.slice(0,200),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,doc_hash:h});
if(r.error)throw r.error;await loadAll();contract(id)}catch(e){alert2(e.message)}}

/* ---------- solicitacoes ---------- */
async function sendReq(cid){const v=num('rv'),n=Math.round(num('rn'));if(v<=0||n<1){$('#rme').textContent='Informe o valor e o número de parcelas.';return}
const r=await sb.from('loan_requests').insert({tenant_id:ME.tenant_id,client_id:cid,amount:v,installments_wanted:n,purpose:$('#ro').value});
if(r.error){$('#rme').textContent=r.error.message;return}await loadAll()}
async function apReq(id){const r=db.requests.find(x=>x.id==id);await sb.from('loan_requests').update({status:'approved'}).eq('id',id);r.status='Aprovada';loanForm();$('#lc').value=r.cid;$('#lv').value=r.valor;$('#ln').value=r.n;prev()}
async function rjReq(id){await sb.from('loan_requests').update({status:'rejected'}).eq('id',id);await loadAll()}

/* ---------- painel do administrador geral ---------- */
async function superView(){$('#nv').innerHTML='';$('#bell').style.display='none';$('#c').innerHTML='<div class="em">Carregando...</div>';
const r=await sb.rpc('admin_tenants');if(r.error)return fatal(r.error.message);TLIST=r.data;
const now=Date.now(),ex=t=>new Date(t.license_expires_at)<now,n=f=>TLIST.filter(f).length,k=(a,b)=>`<div class="k"><span>${a}</span><b>${b}</b></div>`;
$('#c').innerHTML=`<div class="bar"><h2>Licenças · administrador geral</h2></div><div class="g">${k('Empresas',TLIST.length)}${k('Ativas',n(t=>t.status=='active'&&!ex(t)))}${k('Em teste',n(t=>t.status=='trial'&&!ex(t)))}${k('Vencidas ou suspensas',n(t=>t.status=='suspended'||ex(t)))}</div><div class="w">${TLIST.length?`<table><tr><th>Empresa</th><th>Responsável</th><th>Situação</th><th>Vence em</th><th>Clientes</th><th>Plano</th><th></th></tr>${TLIST.map(t=>{const e=ex(t),sp=t.status=='suspended',cl2=sp||e?'at':t.status=='trial'?'wn':'ok',tx=sp?'Suspensa':e?'Vencida':t.status=='trial'?'Teste':'Ativa';
return`<tr><td><b>${esc(t.name)}</b><br><small style="color:var(--mut)">?empresa=${esc(t.slug)}</small></td><td>${esc(t.owner_email||'—')}</td><td><span class="t ${cl2}">${tx}</span></td><td>${D(t.license_expires_at.slice(0,10))}</td><td>${t.client_count}/${t.max_clients}</td><td>${esc(t.plan)}</td><td class="ac"><button class="s" onclick="lic('${t.id}',30)">+30 dias</button><button class="s" onclick="lic('${t.id}',365)">+1 ano</button><button class="s" onclick="edTen('${t.id}')">Editar</button>${sp?'':`<button class="s d" onclick="susp('${t.id}')">Suspender</button>`}</td></tr>`}).join('')}</table>`:'<div class="em">Nenhuma empresa ainda. Quando alguém criar uma conta de empresa, ela aparece aqui.</div>'}</div>`}
async function lic(id,d){const t=TLIST.find(x=>x.id==id),b=new Date(Math.max(Date.now(),new Date(t.license_expires_at)));b.setDate(b.getDate()+d);
const r=await sb.from('tenants').update({status:'active',license_expires_at:b.toISOString()}).eq('id',id);if(r.error)return fatal(r.error.message);superView()}
async function susp(id){const r=await sb.from('tenants').update({status:'suspended'}).eq('id',id);if(r.error)return fatal(r.error.message);superView()}
function edTen(id){const t=TLIST.find(x=>x.id==id);M(`<h2>${esc(t.name)}</h2>${F('Plano','tp',t.plan)}${F('Limite de clientes','tm',t.max_clients,'number')}${F('Vence em','td',t.license_expires_at.slice(0,10),'date')}<div class="ac" style="margin-top:14px"><button class="b" onclick="saveTen('${id}')">Salvar</button><button class="s" onclick="X()">Cancelar</button></div>`)}
async function saveTen(id){const r=await sb.from('tenants').update({plan:$('#tp').value,max_clients:Math.max(1,Math.round(num('tm'))),license_expires_at:$('#td').value+'T12:00:00-03:00'}).eq('id',id);if(r.error)return alert2(r.error.message);X();superView()}

/* ---------- partida ---------- */
if(typeof supabase==='undefined'||!CFG.url||String(CFG.url).startsWith('COLE')){
$('#nv').innerHTML='';$('#c').innerHTML='<div class="sg" style="max-width:520px;margin:24px auto"><h2>Falta configurar</h2><p>Abra o arquivo <b>config.js</b> e cole o Project URL e a chave anon do seu Supabase. Se já fez isso, confira se a internet está funcionando.</p></div>'}
else{sb=supabase.createClient(CFG.url,CFG.anon);boot()}
