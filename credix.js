/* Credix - camada Supabase (carregada depois do index.html) */
const DEF={url:'https://nlzkiidkrdldqnzbvntc.supabase.co',anon:'sb_publishable_xPvKwKYQDPpl0yztqeJHTA_Kyr797Oq'};
const CFG=(()=>{const c=window.CREDIX_CONFIG||{},u=String(c.url||'').trim().replace(/\/(rest|auth|storage|functions|realtime)\/v1.*$/,'').replace(/\/+$/,''),k=String(c.anon||'').trim();return /^https:\/\/[a-z0-9]{15,25}\.supabase\.co$/.test(u)&&k.length>20&&!k.startsWith('COLE')?{url:u,anon:k}:DEF})();
var ROLE=null,TEN=null,ME=null,TLIST=[];
let sb=null;
const SLUG=(new URLSearchParams(location.search).get('empresa')||'').toLowerCase();
const COD=(new URLSearchParams(location.search).get('cod')||'').replace(/\D/g,'').slice(0,6);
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
const shrink=(f,m,q)=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{const s=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):no(new Error('Imagem inválida')),'image/jpeg',q)};im.onerror=()=>no(new Error('Não foi possível ler a imagem'));im.src=u});
const fatal=m=>{document.body.className='auth';$('#nv').innerHTML='';$('#c').innerHTML=`<div class="sg" style="max-width:480px;margin:24px auto"><h2>Atenção</h2><p>${esc(m)}</p><button class="s" onclick="logout()">Sair</button></div>`};

/* ---------- login e cadastro ---------- */
function authView(mode){mode=mode||(SLUG?'cli':'in');document.body.className='auth';setSub('');applyBrand();
$('#nv').innerHTML='';$('#bell').style.display='none';$('#lo').style.display='none';
const t={in:'Entrar',cli:'Criar sua conta',emp:'Criar conta da empresa'}[mode];
const extra=mode=='emp'?F('Nome da empresa','an','')+F('Endereço do seu link (letras e números)','as','','text',SLUGIN):mode=='cli'?'<p class="stp">Passo 1 de 3 · Seus dados</p>'+F('Nome completo','an','')+'<div class="r">'+F('CPF (só números)','ac','')+F('Telefone com DDD','ap','','tel')+'</div>'+(COD?`<input type="hidden" id="ak" value="${esc(COD)}">`:`<details style="margin-top:8px"><summary style="cursor:pointer;color:var(--mut);font-size:13px">Tenho um código de convite</summary>${F('Código de convite','ak','')}</details>`):'';
const links=mode=='in'?(SLUG?`<a href="#" onclick="authView('cli');return false">Sou cliente: criar minha conta</a> · `:'')+`<a href="#" onclick="authView('emp');return false">Quero usar o Credix na minha empresa</a>`:`<a href="#" onclick="authView('in');return false">Já tenho conta: entrar</a>`;
$('#c').innerHTML=`<div style="max-width:440px;margin:24px auto">${heroHtml()}<div class="sg"><h2>${t}</h2>${extra}${F('E-mail','ae','','email')}${F('Senha (mínimo 6 caracteres)','aw','','password')}<p id="am" style="color:var(--bad)"></p><button class="b" onclick="authGo('${mode}')">${t}</button><p style="margin-top:14px;font-size:13px">${links}</p><p style="font-size:11px;color:var(--mut);margin:10px 0 0">Conectado a: ${esc(window.SB_URL||'')}</p></div></div>`}
async function authGo(mode){const m=$('#am'),e=$('#ae')?.value.trim()||'',w=$('#aw')?.value||'',btn=document.querySelector('#c button.b');m.textContent='';
if(!e||w.length<6){m.textContent='Informe um e-mail válido e uma senha com pelo menos 6 caracteres.';return}
if(btn){btn.disabled=true;btn.dataset.originalText=btn.textContent;btn.textContent='Aguarde...'}
try{
if(mode=='in'){const r=await sb.auth.signInWithPassword({email:e,password:w});if(r.error)throw r.error;await boot();return}
const pend=mode=='emp'?{t:'emp',name:$('#an').value.trim(),slug:$('#as').value}:{t:'cli',slug:SLUG,name:$('#an').value.trim(),cpf:dg($('#ac').value),phone:$('#ap').value,code:$('#ak').value.trim()};
if(mode=='emp'&&(pend.name.length<2||pend.slug.length<3)){m.textContent='Informe o nome da empresa e um endereço com 3 letras ou mais.';return}
if(mode=='cli'&&(!pend.name||pend.cpf.length!=11)){m.textContent='Informe seu nome e um CPF com 11 números.';return}
if(mode=='cli'){const ck=await sb.rpc('invite_check',{p_slug:SLUG,p_cpf:pend.cpf,p_code:pend.code||null});if(!ck.error&&ck.data){m.textContent=ck.data;return}}
localStorage.setItem('cpend',JSON.stringify(pend));
const r=await sb.auth.signUp({email:e,password:w});if(r.error)throw r.error;
if(r.data.session)return boot();
$('#c').innerHTML=`<div class="sg" style="max-width:440px;margin:24px auto"><h2>Confirme seu e-mail</h2><p>Enviamos um link para ${esc(e)}. Depois de confirmar, volte aqui e entre com seu e-mail e senha.</p><button class="s" onclick="authView('in')">Ir para o login</button></div>`;
}catch(x){
const msg=String(x?.message||'Não foi possível concluir. Tente novamente.');
if(m && document.body.classList.contains('auth'))m.textContent=/invalid login credentials|invalid email or password/i.test(msg)?'E-mail ou senha incorretos. Confira os dados e tente novamente.':/email not confirmed/i.test(msg)?'Este e-mail ainda não foi confirmado. Verifique a caixa de entrada ou solicite a liberação do acesso.':msg+(/path/i.test(msg)?' (endereço em uso: '+window.SB_URL+')':'');
}finally{const current=document.querySelector('#c button.b');if(current){current.disabled=false;current.textContent=current.dataset.originalText||current.textContent}}
}
async function logout(){await sb.auth.signOut();ROLE=null;TEN=null;ME=null;PM=false;CL=null;db={clients:[],loans:[],requests:[],cfg:{days:3}};await loadBrand();authView('in')}

/* ---------- inicio ---------- */
async function boot(){if(typeof X==='function')X();$('#c').innerHTML='<div class="em">Carregando...</div>';
const s=await sb.auth.getSession();if(!s.data.session){await loadBrand();return authView()}
try{await start(s.data.session.user)}catch(e){fatal(e.message||String(e))}}
async function start(user){const sel='role,tenant_id,full_name,avatar_path';
let{data:p,error:pe}=await sb.from('profiles').select(sel).eq('id',user.id).maybeSingle();
if(pe)return fatal('Erro ao ler seu perfil: '+pe.message+' (código '+(pe.code||'?')+'). Rode o arquivo 003_permissoes_e_admin.sql no Supabase.');
if(!p){const pend=JSON.parse(localStorage.getItem('cpend')||'null');
if(!pend)return fatal('Sua conta ainda não está vinculada a uma empresa. Use o link enviado pela empresa para criar a conta de cliente.');
const r=pend.t=='emp'?await sb.rpc('register_tenant',{p_name:pend.name,p_slug:pend.slug}):await sb.rpc('register_client',{p_slug:pend.slug,p_name:pend.name,p_cpf:pend.cpf,p_phone:pend.phone,p_code:pend.code||null});
if(r.error)return fatal(r.error.message);
localStorage.removeItem('cpend');
p=(await sb.from('profiles').select(sel).eq('id',user.id).single()).data}
ME=p;ME.avatar=p.avatar_path;ROLE=p.role=='super_admin'?'super':p.role=='tenant_owner'?'owner':'client';
$('#lo').style.display='';document.body.className=ROLE=='owner'?'':'auth';setSub(ROLE=='super'?'Administrador geral':'');applyBrand();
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
d.data.forEach((x,n)=>{const o=docs[x.client_id]=docs[x.client_id]||{};o[DKM[x.kind]]=du[n];o['p_'+DKM[x.kind]]=/\.pdf$/i.test(x.storage_path)});
db.clients=c.data.map(x=>({id:x.id,name:x.name,phone:x.phone,doc:fc(x.cpf),rg:x.rg,addr:x.address,obs:x.notes,pin:x.invite_code,linked:!!x.user_id,docs:docs[x.id]||{}}));
const byL={};i.data.forEach(x=>(byL[x.loan_id]=byL[x.loan_id]||[]).push({id:x.id,n:x.n,due:x.due_date,amt:+x.amount,paid:+x.paid_amount,extra:+x.fees_paid}));
const ks={};k.data.forEach(x=>ks[x.loan_id]=x);
db.loans=await Promise.all(l.data.map(async x=>{const ps=byL[x.id]||[],s=ks[x.id];let sig;
if(s){const[a,b]=await Promise.all([sgn(s.signature_path),sgn(s.selfie_path)]);sig={img:a,photo:b,loc:s.lat==null?{fail:1}:{lat:+s.lat,lng:+s.lng,acc:Math.round(+s.accuracy_m||0)},ts:s.signed_at,hash:s.doc_hash,ua:s.user_agent||'',ip:s.ip,contractText:s.contract_text||null,contractVersion:s.contract_version||null,signerName:s.signer_name||null,dev:s.timezone?{tz:s.timezone,lang:'—',scr:'—'}:null}}
return{id:x.id,cid:x.client_id,principal:+x.principal,rate:+x.rate,type:TY[x.interest_type],per:PR[x.period],date:x.start_date,multa:+x.late_fee_pct,mora:+x.late_interest_pct,total:ps.reduce((a,p)=>a+p.amt,0),released:x.status!='awaiting_release',relAt:x.released_at,parcels:ps,sig}}));
db.requests=r.data.map(x=>({id:x.id,cid:x.client_id,valor:+x.amount,n:x.installments_wanted,obs:x.purpose||'',date:x.created_at.slice(0,10),status:RQ[x.status]}));
if(ROLE=='client'){PM=true;CL=db.clients[0]?db.clients[0].id:null}
setSub(TEN.name);applyBrand();render()}

/* ---------- licenca e configuracoes (licenciado) ---------- */
const licBanner=()=>{if(ROLE!='owner'||!TEN)return'';const d=Math.ceil((new Date(TEN.license_expires_at)-Date.now())/864e5);return d<=7?`<div class="al wn" role="button" tabindex="0" onclick="go('g')">⏳ Sua licença${TEN.status=='trial'?' de teste':''} vence em ${Math.max(d,0)} dia(s). Fale com o administrador para renovar.</div>`:''};
function vCfg(){const link=location.origin+location.pathname+'?empresa='+TEN.slug,d=Math.ceil((new Date(TEN.license_expires_at)-Date.now())/864e5);
return`<div class="bar"><h2>Configurações</h2></div><div class="sg"><h3>Sua licença</h3><p>Plano <b>${esc(TEN.plan)}</b> · ${TEN.status=='trial'?'Teste':TEN.status=='active'?'Ativa':'Suspensa'} · ${d>0?`vence em <b>${d} dia(s)</b>`:'<b style="color:var(--bad)">vencida</b>'} · limite de ${TEN.max_clients} clientes</p></div>
<div class="sg"><h3>Link para seus clientes criarem conta</h3><p style="word-break:break-all"><b>${esc(link)}</b></p><p style="color:var(--mut);font-size:13px">Envie este link. O cliente cria a conta, envia documentos, assina o contrato e solicita empréstimos.</p></div>
${brandBox()}<div class="sg"><h3>Dados do credor (aparecem no contrato)</h3><button class="s" onclick="credForm('')">Editar dados do credor</button></div>`}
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
const msg=`Olá ${c.name}! Para liberar seu empréstimo, abra o link, preencha seus dados, tire as fotos e assine o contrato: ${link}&cod=${c.pin}`;
M(`<h2>Convite do cliente</h2><div class="pv">Código de convite: <b>${esc(c.pin)}</b><br>CPF cadastrado: <b>${esc(c.doc||'cadastre o CPF do cliente')}</b></div><p style="color:var(--mut);font-size:13px">O cliente abre o link, cria a conta com o mesmo CPF e este código, e os dados dele se ligam ao cadastro que você fez.</p><p style="word-break:break-all;font-size:13px">${esc(link)}</p><div class="ac" style="margin-top:12px">${c.phone?`<a class="s" target="_blank" rel="noopener" href="${wa(c,msg)}">Enviar convite no WhatsApp</a>`:''}<button class="s" onclick="X()">Fechar</button></div>`)}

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

/* ---------- solicitacoes ---------- */
async function sendReq(cid){const v=num('rv'),n=Math.round(num('rn'));if(v<=0||n<1){$('#rme').textContent='Informe o valor e o número de parcelas.';return}
const r=await sb.from('loan_requests').insert({tenant_id:ME.tenant_id,client_id:cid,amount:v,installments_wanted:n,purpose:$('#ro').value});
if(r.error){$('#rme').textContent=r.error.message;return}await loadAll()}
async function apReq(id){const r=db.requests.find(x=>x.id==id);await sb.from('loan_requests').update({status:'approved'}).eq('id',id);r.status='Aprovada';loanForm();$('#lc').value=r.cid;$('#lv').value=r.valor;$('#ln').value=r.n;prev()}
async function rjReq(id){await sb.from('loan_requests').update({status:'rejected'}).eq('id',id);await loadAll()}

/* ---------- painel do administrador geral ---------- */
async function superView(){$('#nv').innerHTML='';$('#bell').style.display='none';$('#c').innerHTML='<div class="em">Carregando...</div>';
const[r,pl]=await Promise.all([sb.rpc('admin_tenants'),sb.from('plans').select('*').order('price_month')]);
const hint=' (rode o arquivo 004_planos_e_marca.sql no Supabase)';
if(r.error)return fatal(r.error.message+hint);if(pl.error)return fatal(pl.error.message+hint);
TLIST=r.data;PLANS=pl.data;
const now=Date.now(),ex=t=>new Date(t.license_expires_at)<now,live=t=>t.status=='active'&&!ex(t),n=f=>TLIST.filter(f).length,
mrr=TLIST.filter(live).reduce((a,t)=>a+ +t.price_month,0),cli=TLIST.reduce((a,t)=>a+ +t.client_count,0),
k=(a,b,c,x)=>`<div class="k ${x||''}"><span>${a}</span><b style="color:${c||''}">${b}</b></div>`;
const rows=TLIST.length?`<table><tr><th>Empresa</th><th>Responsável</th><th>Situação</th><th>Vence em</th><th>Clientes</th><th>Plano</th><th>Preço/mês</th><th></th></tr>${TLIST.map(t=>{const e=ex(t),sp=t.status=='suspended',c2=sp||e?'at':t.status=='trial'?'wn':'ok',tx=sp?'Suspensa':e?'Vencida':t.status=='trial'?'Teste':'Ativa';
return`<tr><td><div style="display:flex;gap:10px;align-items:center">${AVT(t.logo_path,t.app_name||t.name)}<div><b>${esc(t.name)}</b>${t.app_name?`<br><small style="color:var(--mut)">App: ${esc(t.app_name)}</small>`:''}<br><small style="color:var(--mut)">?empresa=${esc(t.slug)}</small></div></div></td><td>${esc(t.owner_email||'—')}${t.contact_phone?`<br><small style="color:var(--mut)">${esc(t.contact_phone)}</small>`:''}</td><td><span class="t ${c2}">${tx}</span></td><td>${D(t.license_expires_at.slice(0,10))}</td><td>${t.client_count}/${t.max_clients}</td><td>${esc(t.plan)}</td><td><b>${R(+t.price_month)}</b></td><td class="ac"><button class="s" onclick="lic('${t.id}',30)">+30 dias</button><button class="s" onclick="lic('${t.id}',365)">+1 ano</button><button class="s" onclick="edTen('${t.id}')">Editar</button>${sp?'':`<button class="s d" onclick="susp('${t.id}')">Suspender</button>`}</td></tr>`}).join('')}</table>`:'<div class="em">Nenhuma empresa ainda. Quando alguém criar uma conta de empresa, ela aparece aqui.</div>';
const plans=PLANS.length?`<table><tr><th>Plano</th><th>Preço/mês</th><th>Limite de clientes</th><th>Descrição</th><th>Empresas</th><th></th></tr>${PLANS.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${R(+p.price_month)}</td><td>${p.max_clients}</td><td>${esc(p.description||'')}</td><td>${n(t=>t.plan==p.name)}</td><td><button class="s" onclick="edPlan('${p.id}')">Editar</button></td></tr>`).join('')}</table>`:'<div class="em">Nenhum plano ainda.</div>';
$('#c').innerHTML=`<div class="bar"><h2>Painel do administrador geral</h2><button class="s" onclick="meuPerfil()">Meu perfil e foto</button></div>
<div class="g">${k('Receita mensal (ativas)',R(mrr),'','h')}${k('Previsão anual',R(mrr*12),'var(--gold)')}${k('Empresas',TLIST.length)}${k('Ativas',n(live),'var(--ok)')}${k('Em teste',n(t=>t.status=='trial'&&!ex(t)))}${k('Vencidas ou suspensas',n(t=>t.status=='suspended'||ex(t)),'var(--bad)')}${k('Clientes finais',cli)}</div>
<div class="bar"><h2>Licenças</h2></div><div class="w">${rows}</div>
<div class="bar" style="margin-top:22px"><h2>Planos</h2><button class="b" onclick="edPlan()">Novo plano</button></div><div class="w">${plans}</div>`}
async function lic(id,d){const t=TLIST.find(x=>x.id==id),b=new Date(Math.max(Date.now(),new Date(t.license_expires_at)));b.setDate(b.getDate()+d);
const r=await sb.from('tenants').update({status:'active',license_expires_at:b.toISOString()}).eq('id',id);if(r.error)return fatal(r.error.message);superView()}
async function susp(id){const r=await sb.from('tenants').update({status:'suspended'}).eq('id',id);if(r.error)return fatal(r.error.message);superView()}
function edTen(id){const t=TLIST.find(x=>x.id==id);
M(`<h2>${esc(t.name)}</h2>${SEL('Plano','tp',[...PLANS.map(p=>[p.name,p.name+' · '+R(+p.price_month)]),['Personalizado','Personalizado']],PLANS.some(p=>p.name==t.plan)?t.plan:'Personalizado','onchange="planPick(this.value)"')}<div class="r">${F('Preço que esta empresa paga por mês (R$)','tv',t.price_month,'number','step="0.01"')}${F('Limite de clientes','tm',t.max_clients,'number')}</div><div class="r">${F('Vence em','td',t.license_expires_at.slice(0,10),'date')}${F('WhatsApp do responsável','tt',t.contact_phone||'','tel')}</div>${F('Observações (combinado, forma de pagamento...)','tn',t.notes||'')}<div class="ac" style="margin-top:14px"><button class="b" onclick="saveTen('${id}')">Salvar</button><button class="s" onclick="X()">Cancelar</button></div>`)}
function planPick(nm){const p=PLANS.find(x=>x.name==nm);if(p){$('#tv').value=p.price_month;$('#tm').value=p.max_clients}}
async function saveTen(id){const r=await sb.from('tenants').update({plan:$('#tp').value,price_month:num('tv'),max_clients:Math.max(1,Math.round(num('tm'))),license_expires_at:$('#td').value+'T12:00:00-03:00',contact_phone:$('#tt').value,notes:$('#tn').value}).eq('id',id);if(r.error)return alert2(r.error.message);X();superView()}
function edPlan(id){const p=PLANS.find(x=>x.id==id)||{};M(`<h2>${id?'Editar':'Novo'} plano</h2>${F('Nome do plano','pn',p.name||'')}<div class="r">${F('Preço por mês (R$)','pp',p.price_month||'','number','step="0.01"')}${F('Limite de clientes','pq',p.max_clients||50,'number')}</div>${F('Descrição','pd',p.description||'')}<div class="ac" style="margin-top:14px"><button class="b" onclick="savePlan('${id||''}')">Salvar</button><button class="s" onclick="X()">Cancelar</button>${id?`<button class="s d" onclick="delPlan('${id}')">Excluir</button>`:''}</div>`)}
async function savePlan(id){const o={name:$('#pn').value.trim(),price_month:num('pp'),max_clients:Math.max(1,Math.round(num('pq'))),description:$('#pd').value};if(!o.name)return alert2('Informe o nome do plano.');
const r=id?await sb.from('plans').update(o).eq('id',id):await sb.from('plans').insert(o);if(r.error)return alert2(r.error.code=='23505'?'Já existe um plano com este nome.':r.error.message);X();superView()}
async function delPlan(id){const r=await sb.from('plans').delete().eq('id',id);if(r.error)return alert2(r.error.message);X();superView()}
function meuPerfil(){M(`<h2>Meu perfil</h2><div style="display:flex;gap:14px;align-items:center;margin:8px 0">${AVT(ME.avatar,ME.full_name)}<div style="flex:1">${F('Seu nome','mn',ME.full_name||'')}</div></div><label for="mf">Foto de perfil</label><input id="mf" type="file" accept="image/*"><div class="ac" style="margin-top:14px"><button class="b" onclick="saveProfile()">Salvar</button><button class="s" onclick="X()">Cancelar</button></div>`)}
async function saveProfile(){try{const f=$('#mf').files[0],o={full_name:$('#mn').value.trim()||'Administrador'};if(f)o.avatar_path=await upb(`admin/avatar-${Date.now()}.jpg`,await shrink(f,400,.85));
const u=await sb.auth.getUser(),r=await sb.from('profiles').update(o).eq('id',u.data.user.id);if(r.error)throw r.error;ME.full_name=o.full_name;if(o.avatar_path)ME.avatar=o.avatar_path;applyBrand();X();superView()}catch(e){alert2(e.message)}}

/* ---------- painel interativo (estilo BI) ---------- */
let DF={p:6,st:null,cl:null,mo:null},CH=[];
const MN=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const setSub=t=>{const s=document.querySelector('header.top small');if(s)s.textContent=t||'Gestão de empréstimos'};
const clink=()=>location.origin+location.pathname+'?empresa='+(TEN?TEN.slug:'');
function dset(k,v){DF[k]=k=='p'?+v:(v||null);render()}
function dclr(){DF={p:DF.p,st:null,cl:null,mo:null};render()}
function cpy(b){navigator.clipboard.writeText(clink()).then(()=>{b.textContent='Copiado ✔'},()=>{b.textContent='Copie o link ao lado'})}
const dfl=()=>db.loans.filter(l=>(!DF.cl||l.cid==DF.cl)&&(!DF.st||lstat(l)==DF.st));
function vPainel(){
const rel=dfl().filter(l=>l.released!==false),t=today();let cap=0,a=0,rec=0,over=0,prof=0;const rows=[];
rel.forEach(l=>{if(lstat(l)!='Quitado')cap+=l.principal;prof+=l.total-l.principal;l.parcels.forEach(p=>{rec+=p.paid+(p.extra||0);const r=rem(p);a+=r;if(r>.005&&p.due<t)over+=r+late(l,p);
if(r>.005&&(DF.mo?p.due.slice(0,7)==DF.mo:p.due<=addP(t,30,'d')))rows.push({l,p})})});
rows.sort((x,y)=>x.p.due<y.p.due?-1:1);
const k=(n,v,c,x)=>`<div class="k ${x||''}"><span>${n}</span><b style="color:${c||''}">${v}</b></div>`,
o=(v,tx,s)=>`<option value="${v}" ${s?'selected':''}>${tx}</option>`,
chips=[DF.st&&'Situação: '+DF.st,DF.cl&&'Cliente: '+esc(cl(DF.cl).name),DF.mo&&'Mês: '+DF.mo.slice(5)+'/'+DF.mo.slice(0,4)].filter(Boolean);
setTimeout(drawCh,0);
const lk=ROLE=='owner'?`<div class="cd" style="margin-bottom:14px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><b>Link de cadastro dos seus clientes</b><div style="word-break:break-all;color:var(--mut);font-size:13px">${esc(clink())}</div></div><button class="b" onclick="cpy(this)">Copiar link</button><a class="s" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Crie seu acesso para solicitar e acompanhar seu empréstimo: '+clink())}">Enviar por WhatsApp</a></div>`:'';
return banner()+rqBanner()+licBanner()+lk+
`<div class="fb"><select aria-label="Período" onchange="dset('p',this.value)">${[3,6,12].map(n=>o(n,'Últimos '+n+' meses',DF.p==n)).join('')}</select><select aria-label="Cliente" onchange="dset('cl',this.value)">${o('','Todos os clientes',!DF.cl)}${db.clients.map(c=>o(c.id,esc(c.name),DF.cl==c.id)).join('')}</select><select aria-label="Situação" onchange="dset('st',this.value)">${o('','Todas as situações',!DF.st)}${['Em dia','Atrasado','Quitado','Aguardando liberação'].map(s=>o(s,s,DF.st==s)).join('')}</select>${chips.map(c=>`<span class="chip">${c}</span>`).join('')}${chips.length?'<button class="s" onclick="dclr()">Limpar filtros</button>':''}</div>
<div class="hero2"><div><span>Capital na rua</span><b>${R(cap)}</b><small>${rel.filter(l=>lstat(l)!='Quitado').length} empréstimos ativos · ${db.clients.length} clientes</small></div><div class="h2g"><div><span>A receber</span><b>${R(a)}</b></div><div><span>Já recebido</span><b>${R(rec)}</b></div><div><span>Lucro previsto</span><b>${R(prof)}</b></div></div></div>
${ROLE=='owner'?`<div class="qa"><button onclick="loanForm()"><i>＋</i>Novo empréstimo</button><button onclick="go('c');clientForm()"><i>👤</i>Novo cliente</button><button onclick="go('a')"><i>🔔</i>Cobranças</button><button onclick="go('q')"><i>📥</i>Solicitações</button><button onclick="go('s')"><i>🧮</i>Simulador</button></div>`:''}
<div class="g">${k('Em atraso',R(over),'var(--bad)','r4')}${k('Inadimplência',(a?Math.round(over/a*100):0)+'%',over?'var(--bad)':'','r4')}${k('Clientes',db.clients.length,'','r2')}${k('Empréstimos ativos',rel.filter(l=>lstat(l)!='Quitado').length,'','r3')}</div>
${calBox()}<div class="dg"><div class="cd wd"><h3>Fluxo mensal de parcelas · toque numa barra para filtrar o mês</h3><div class="cc"><canvas id="ch1"></canvas></div></div><div class="cd"><h3>Empréstimos por situação · toque para filtrar</h3><div class="cc"><canvas id="ch2"></canvas></div></div><div class="cd"><h3>Maiores saldos devedores · toque para filtrar</h3><div class="cc"><canvas id="ch3"></canvas></div></div></div>
<div class="bar"><h2>${DF.mo?'Parcelas do mês':'Vencidas e próximos 30 dias'}</h2></div><div class="w">${rows.length?`<table>${rows.slice(0,15).map(i=>arow(i,i.p.due<t?'late':i.p.due==t?'today':'soon')).join('')}</table>`:'<div class="em">Nenhuma parcela neste filtro.</div>'}</div>`}
function drawCh(){CH.forEach(c=>c.destroy());CH=[];if(typeof Chart==='undefined'||!$('#ch1'))return;
const cs=getComputedStyle(document.documentElement),v=n=>cs.getPropertyValue(n).trim(),tx=v('--mut'),gr=v('--line'),G=v('--ok'),Rd=v('--bad'),Y=v('--ac'),B='#3b82f6',t=today();
Chart.defaults.color=tx;
const ms=[],d0=new Date();for(let i=-(DF.p-1);i<=3;i++){const d=new Date(d0.getFullYear(),d0.getMonth()+i,1);ms.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'))}
const rc=ms.map(()=>0),ab=ms.map(()=>0),at=ms.map(()=>0);
dfl().filter(l=>l.released!==false).forEach(l=>l.parcels.forEach(p=>{const i=ms.indexOf(p.due.slice(0,7));if(i<0)return;rc[i]+=p.paid+(p.extra||0);const r=rem(p);if(p.due<t)at[i]+=r;else ab[i]+=r}));
CH.push(new Chart($('#ch1'),{type:'bar',data:{labels:ms.map(m=>MN[+m.slice(5)-1]+'/'+m.slice(2,4)),datasets:[{label:'Recebido',data:rc,backgroundColor:G},{label:'A vencer',data:ab,backgroundColor:B},{label:'Em atraso',data:at,backgroundColor:Rd}]},options:{maintainAspectRatio:false,scales:{x:{stacked:true,grid:{color:gr}},y:{stacked:true,grid:{color:gr}}},onClick:(e,el)=>{if(el.length){const m=ms[el[0].index];DF.mo=DF.mo==m?null:m;render()}}}}));
const sts=['Em dia','Atrasado','Quitado','Aguardando liberação'],ls=db.loans.filter(l=>!DF.cl||l.cid==DF.cl);
CH.push(new Chart($('#ch2'),{type:'doughnut',data:{labels:sts,datasets:[{data:sts.map(s=>ls.filter(l=>lstat(l)==s).length),backgroundColor:[G,Rd,'#6b7280',Y],borderColor:'transparent'}]},options:{maintainAspectRatio:false,plugins:{legend:{position:'bottom'}},onClick:(e,el)=>{if(el.length){const s=sts[el[0].index];DF.st=DF.st==s?null:s;render()}}}}));
const bal={};db.loans.filter(l=>(!DF.st||lstat(l)==DF.st)&&l.released!==false).forEach(l=>{const s=l.parcels.reduce((x,p)=>x+rem(p),0);if(s>.005)bal[l.cid]=(bal[l.cid]||0)+s});
const top=Object.entries(bal).sort((x,y)=>y[1]-x[1]).slice(0,8);
CH.push(new Chart($('#ch3'),{type:'bar',data:{labels:top.map(x=>cl(x[0]).name.split(' ')[0]),datasets:[{label:'Saldo (R$)',data:top.map(x=>Math.round(x[1]*100)/100),backgroundColor:Y}]},options:{indexAxis:'y',maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:gr}},y:{grid:{display:false}}},onClick:(e,el)=>{if(el.length){const c=top[el[0].index][0];DF.cl=DF.cl==c?null:c;render()}}}}))}

/* ---------- documentos (foto ou PDF) ---------- */
function docForm(cid,back){const c=db.clients.find(x=>x.id==cid),d=c.docs||{};
M(`<h2>Documentos de ${esc(c.name)}</h2><p style="color:var(--mut)">Obrigatórios: documento com foto e comprovante de endereço. Aceita foto (JPG, PNG) ou PDF de até 5 MB.</p>${DK.map(([k,n,r])=>`<div class="sg"><b>${n}</b> ${r?'<span class="t at">obrigatório</span>':'<span class="t q">opcional</span>'}<div style="margin-top:8px;display:flex;gap:10px;align-items:center;flex-wrap:wrap">${d[k]?(d['p_'+k]?`<a class="s" target="_blank" rel="noopener" href="${d[k]}">📄 Abrir PDF</a>`:`<a target="_blank" rel="noopener" href="${d[k]}"><img src="${d[k]}" alt="${esc(n)}" style="height:70px;border-radius:6px"></a>`):''}<input type="file" accept="image/*,application/pdf" onchange="attachDoc('${cid}','${k}','${back||''}',this)"></div></div>`).join('')}<div class="ac" style="margin-top:12px"><button class="b" onclick="${back?`viewLoan('${back}')`:'X();render()'}">Concluir</button></div>`)}
async function attachDoc(cid,k,back,i){const f=i.files[0];if(!f)return;
try{const pdf=f.type=='application/pdf';if(pdf&&f.size>5242880)throw new Error('O PDF passa de 5 MB.');
const path=`${ME.tenant_id}/${cid}/${k}.${pdf?'pdf':'jpg'}`;await up(path,pdf?f:await shrink(f,1400,.7),pdf?'application/pdf':'image/jpeg');
const r=await sb.from('client_documents').upsert({client_id:cid,tenant_id:ME.tenant_id,kind:DKR[k],storage_path:path},{onConflict:'client_id,kind'});if(r.error)throw r.error;
await loadAll();if(back!=='w')docForm(cid,back)}catch(e){alert2(e.message)}}

/* ---------- contrato em PDF ---------- */
const durl=async u=>{const b=await blobOf(u);return new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
async function pdfContrato(id){const l=db.loans.find(x=>x.id==id),s=l.sig;if(!window.jspdf||!s)return alert2('Biblioteca de PDF indisponível.');
try{const d=new window.jspdf.jsPDF({unit:'pt',format:'a4'}),W=d.internal.pageSize.getWidth()-80,tmp=document.createElement('div');
tmp.innerHTML=(s.contractText||cText(l,cl(l.cid),lender())).replace(/<\/p>|<\/li>/g,'\n').replace(/<li>/g,'• ');
d.setFontSize(10);let y=50;for(const t of d.splitTextToSize(tmp.textContent,W)){if(y>790){d.addPage();y=50}d.text(t,40,y);y+=13}
d.addPage();d.setFontSize(13);d.text('Comprovante de assinatura eletrônica',40,50);d.setFontSize(10);
const g=s.loc&&!s.loc.fail?`${s.loc.lat.toFixed(5)}, ${s.loc.lng.toFixed(5)} (±${s.loc.acc} m)`:'não capturada',
ev=['Assinado em: '+new Date(s.ts).toLocaleString('pt-BR'),'Localização: '+g,'IP (registrado pelo servidor): '+(s.ip||'—'),'Dispositivo: '+s.ua+(s.dev?' | Fuso: '+s.dev.tz:''),'Código SHA-256: '+s.hash];
y=75;ev.forEach(t=>{for(const x of d.splitTextToSize(t,W)){d.text(x,40,y);y+=13}y+=4});
d.addImage(await durl(s.img),'PNG',40,y+10,220,63);if(s.photo)d.addImage(await durl(s.photo),'JPEG',290,y+10,90,90);
d.save('contrato-credix-'+id.slice(0,8)+'.pdf')}catch(e){alert2(e.message)}}

/* ---------- marca, Pix, cobranca, calendario e liberacao ---------- */
let BR=null,PLANS=[],CAL={m:today().slice(0,7),d:null,n:3};
const pub=p=>p?sb.storage.from('branding').getPublicUrl(p).data.publicUrl:null;
const upb=async(p,b)=>{const r=await sb.storage.from('branding').upload(p,b,{upsert:true,contentType:'image/jpeg'});if(r.error)throw r.error;return p};
const AVT=(l,n)=>`<span class="mk sm">${l?`<img src="${esc(pub(l))}" alt="">`:esc((n||'?').charAt(0).toUpperCase())}</span>`;
function applyBrand(){const h=document.querySelector('header.top h1'),m=document.querySelector('header.top .mk');if(!h||!m)return;let name='Credix',lg=null;
if(ROLE=='super'&&ME)lg=ME.avatar;else if(ROLE&&TEN){name=TEN.app_name||TEN.name;lg=TEN.logo_path}else if(BR){name=BR.app_name||BR.name;lg=BR.logo_path}
h.textContent=name;document.title=name+' · Gestão de empréstimos';m.style.overflow='hidden';m.innerHTML=lg?`<img src="${esc(pub(lg))}" alt="" style="width:100%;height:100%;object-fit:cover">`:esc(name.charAt(0).toUpperCase())}
async function loadBrand(){BR=null;if(!SLUG)return;try{const r=await sb.rpc('public_brand',{p_slug:SLUG});if(r.data&&r.data[0])BR=r.data[0]}catch(e){}}
const heroHtml=()=>{const n=BR?(BR.app_name||BR.name):'Credix',l=BR?BR.logo_path:null;return`<div class="hero"><span class="mk" style="overflow:hidden">${l?`<img src="${esc(pub(l))}" alt="" style="width:100%;height:100%;object-fit:cover">`:esc(n.charAt(0).toUpperCase())}</span><h1>${esc(n)}</h1><p>${BR?'Acesse sua conta para solicitar e acompanhar seus empréstimos.':'Gestão de empréstimos completa: contratos, assinatura digital e cobrança em um só lugar.'}</p></div>`};
const brandBox=()=>`<div class="sg"><h3>Identidade do seu app</h3><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${AVT(TEN.logo_path,TEN.app_name||TEN.name)}<div style="flex:1;min-width:220px">${F('Nome do seu app','bn',TEN.app_name||TEN.name)}</div></div><label for="bf">Logo ou foto (aparece no topo e na tela de login dos seus clientes)</label><input id="bf" type="file" accept="image/*"><p id="bm" style="color:var(--bad)"></p><button class="b" onclick="saveBrand()">Salvar identidade</button></div>
<div class="sg"><h3>Chave Pix para cobrança</h3><div class="r">${F('Chave Pix (CPF, e-mail, celular ou aleatória)','kx',TEN.pix_key||'')}${F('Nome do favorecido','kn2',TEN.pix_name||'')}</div><p style="color:var(--mut);font-size:13px">Vai junto na mensagem de cobrança enviada pelo WhatsApp.</p><p id="pxm" style="color:var(--bad)"></p><button class="b" onclick="savePix()">Salvar chave Pix</button></div>`;
async function saveBrand(){try{const f=$('#bf').files[0];let lp=null;if(f)lp=await upb(`${ME.tenant_id}/logo-${Date.now()}.jpg`,await shrink(f,400,.85));
const r=await sb.rpc('update_branding',{p_app_name:$('#bn').value,p_logo_path:lp});if(r.error)throw r.error;await loadAll()}catch(e){$('#bm').textContent=e.message}}
async function savePix(){const r=await sb.rpc('update_pix',{p_key:$('#kx').value.trim(),p_name:$('#kn2').value.trim()});if(r.error){$('#pxm').textContent=r.error.message+' (rode o arquivo 004 no Supabase)';return}await loadAll()}

/* mensagem de cobranca (WhatsApp) com valor e Pix do lojista */
function cobMsg(c,l,p,k,v){const emp=TEN?(TEN.app_name||TEN.name):'',d=Math.round((new Date(p.due)-new Date(today()))/864e5);
const q=k=='late'?`está *vencida desde ${D(p.due)}* (${-d} dia(s) de atraso)`:k=='today'?'*vence hoje*':`vence em *${D(p.due)}*`;
const px=TEN&&TEN.pix_key?`\n\n📲 Pague por Pix:\n${TEN.pix_key}${TEN.pix_name?`\nFavorecido: ${TEN.pix_name}`:''}\n\nDepois de pagar, envie o comprovante por aqui.`:'';
return`Olá ${c.name}, tudo bem? Aqui é da ${emp}.\n\nPassando para lembrar que a parcela ${p.n}/${l.parcels.length} do seu empréstimo ${q}.\n\n💰 Valor: *${R(v)}*${k=='late'?' (com multa e juros de atraso)':''}${px}\n\nObrigado!`}

/* liberacao com data: as parcelas passam a contar a partir dela */
function release(id){const l=db.loans.find(x=>x.id==id),regra=l.per=='m'?'no mesmo dia de cada mês':l.per=='w'?'no mesmo dia da semana, toda semana':l.per=='q'?'no mesmo dia da semana, de 2 em 2 semanas':'todos os dias';
M(`<h2>Liberar empréstimo</h2><p>${esc(cl(l.cid).name)} · ${R(l.principal)} em ${l.parcels.length} parcelas</p>${F('Data de liberação do dinheiro','rd',today(),'date',`oninput="relPrev('${id}')"`)}<div class="pv" id="rp"></div><p style="color:var(--mut);font-size:13px">As parcelas vencem a partir desta data, ${regra}.</p><div class="ac"><button class="b" onclick="doRelease('${id}')">Confirmar liberação</button><button class="s" onclick="viewLoan('${id}')">Voltar</button></div>`);relPrev(id)}
function relPrev(id){const l=db.loans.find(x=>x.id==id),d=$('#rd').value||today();$('#rp').innerHTML='Vencimentos: <b>'+l.parcels.map(p=>D(addP(d,p.n,l.per))).slice(0,6).join(' · ')+(l.parcels.length>6?' ...':'')+'</b>'}
async function doRelease(id){const l=db.loans.find(x=>x.id==id),d=$('#rd').value||today();
const rows=l.parcels.map(p=>({id:p.id,loan_id:l.id,tenant_id:ME.tenant_id,n:p.n,due_date:addP(d,p.n,l.per),amount:p.amt}));
const a=await sb.from('installments').upsert(rows,{onConflict:'id'});if(a.error)return alert2(a.error.message);
const b=await sb.from('loans').update({status:'active',released_at:new Date().toISOString(),start_date:d}).eq('id',id);if(b.error)return alert2(b.error.message);
await loadAll();viewLoan(id)}

/* calendario de vencimentos */
function calMon(n){const[y,m]=CAL.m.split('-').map(Number),d=new Date(y,m-1+n,1);CAL.m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');CAL.d=null;render()}
function calDay(k){CAL.d=CAL.d==k?null:k;if(k)CAL.m=k.slice(0,7);render()}
function calBox(){const t=today(),[Y,Mo]=CAL.m.split('-').map(Number),off=new Date(Y,Mo-1,1).getDay(),dim=new Date(Y,Mo,0).getDate(),by={};
db.loans.filter(l=>l.released!==false).forEach(l=>l.parcels.forEach(p=>{if(rem(p)>.005)(by[p.due]=by[p.due]||[]).push({l,p})}));
let cells='';for(let i=0;i<off;i++)cells+='<div class="cl0"></div>';
for(let d=1;d<=dim;d++){const k=CAL.m+'-'+String(d).padStart(2,'0'),a=by[k]||[],tot=a.reduce((s,x)=>s+rem(x.p),0);
cells+=`<button class="cl ${k==t?'hj':''} ${k==CAL.d?'sel':''} ${a.length&&k<t?'at':''}" onclick="calDay('${k}')" aria-label="Dia ${d}: ${a.length} parcela(s)"><b>${d}</b>${a.length?`<span>${a.length}</span><small>${R(tot)}</small>`:''}</button>`}
const lim=addP(t,CAL.n,'d'),ks=Object.keys(by).sort();
const list=CAL.d?(by[CAL.d]||[]).map(x=>[x,CAL.d<t?'late':CAL.d==t?'today':'soon']):ks.filter(k=>k<t||k<=lim).flatMap(k=>by[k].map(x=>[x,k<t?'late':k==t?'today':'soon']));
const title=CAL.d?'Vencimentos de '+D(CAL.d):'Atrasadas e próximos '+CAL.n+' dias';
return`<div class="cd" style="margin-bottom:14px"><div class="calh"><h3 style="margin:0">Calendário de vencimentos</h3><div class="ac" style="align-items:center"><button class="s" onclick="calMon(-1)" aria-label="Mês anterior">‹</button><b style="min-width:96px;text-align:center">${MN[Mo-1]}/${Y}</b><button class="s" onclick="calMon(1)" aria-label="Próximo mês">›</button><button class="s" onclick="calDay('${t}')">Hoje</button><select aria-label="Janela de dias" onchange="CAL.n=+this.value;CAL.d=null;render()" style="width:auto">${[3,7,15,30].map(n=>`<option value="${n}" ${CAL.n==n?'selected':''}>Próximos ${n} dias</option>`).join('')}</select></div></div>
<div class="calg">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="cw">${x}</div>`).join('')}${cells}</div>
<div class="bar" style="margin:14px 0 8px"><h3 style="margin:0">${title}</h3>${CAL.d?'<button class="s" onclick="calDay(null)">Ver próximos dias</button>':''}</div>
<div class="w" style="box-shadow:none">${list.length?`<table>${list.slice(0,40).map(([i,k])=>arow(i,k)).join('')}</table>`:'<div class="em">Nenhuma parcela neste período.</div>'}</div></div>`}

/* ---------- cadastro simples do cliente (passo a passo) ---------- */
const WZK=[['rg','Documento com foto (RG ou CNH)','environment',0],['self','Selfie segurando o documento','user',0]];
const wzNeed=c=>!(c.docs&&c.docs.rg&&c.docs.self);
const wzLoan=()=>db.loans.find(l=>l.released===false&&!l.sig);
function phome(c){return(wzNeed(c)||wzLoan())?wizHtml(c):phome0(c)}
const stepper=n=>`<div class="stpr">${['Dados','Documentos','Assinatura'].map((t,i)=>`<span class="${i+1<n?'ok':i+1==n?'on':''}">${i+1<n?'✔':i+1} ${t}</span>`).join('')}</div>`;
function wizHtml(c){const d=c.docs||{},first=esc(c.name.split(' ')[0]);
if(wzNeed(c))return`${stepper(2)}<div class="sg" style="max-width:560px;margin:0 auto"><h2>Olá, ${first}! Envie suas fotos</h2><p style="color:var(--mut)">São apenas duas etapas. Fotografe o documento com boa luz e depois tire uma selfie segurando o mesmo documento.</p>${WZK.map(([k,n,cam,pdf])=>`<div class="wzc ${d[k]?'done':''}"><div style="flex:1"><b>${n}</b><div style="font-size:12px;color:var(--mut)">${d[k]?'Enviado ✔':'Toque em Enviar'}</div></div>${d[k]&&!d['p_'+k]?`<img src="${d[k]}" alt="">`:''}<label class="lb">${d[k]?'Trocar':'Enviar'}<input type="file" accept="${pdf?'image/*,application/pdf':'image/*'}" ${cam?`capture="${cam}"`:''} hidden onchange="attachDoc('${c.id}','${k}','w',this)"></label></div>`).join('')}<p id="er" style="color:var(--bad)"></p></div>`;
const l=wzLoan();S={};setTimeout(()=>{if($('#cv'))initSig()},0);
return`${stepper(3)}<div style="max-width:640px;margin:0 auto"><h2>Último passo: assine o contrato</h2><div class="ct">${cText(l,c,lender())}</div>${signUI(l.id)}</div>`}
function signUI(id){return`<div class="sg"><h3>Assinatura eletrônica</h3><p style="color:var(--mut);font-size:13px">Confira o contrato acima. Desenhe sua assinatura no campo abaixo e confirme sua concordância.</p><canvas id="cv" width="560" height="160" aria-label="Campo para desenhar assinatura" style="width:100%;height:160px;background:#fff;border:1px solid #d7d7d7;border-radius:10px;touch-action:none"></canvas><div class="ac" style="margin:8px 0"><button class="s" onclick="clrSig()">Limpar assinatura</button></div><label style="display:flex;gap:9px;align-items:flex-start;color:var(--ink);font-size:13px"><input type="checkbox" id="ag" style="width:auto;min-height:0;margin-top:3px">Declaro que li o contrato, conferi os valores e vencimentos e concordo com as condições apresentadas.</label><p style="font-size:12px;color:var(--mut)">A assinatura será vinculada ao contrato exibido, à sua conta e ao registro de data e hora. A localização poderá ser solicitada como evidência adicional, sem impedir a assinatura se não estiver disponível.</p><button class="b" style="width:100%;padding:13px" onclick="doSign('${id}')">Confirmar e assinar</button></div>`}
async function doSign(id){const l=db.loans.find(x=>x.id==id),c=db.clients.find(x=>x.id==l.cid);
if(!S.ink)return alert2('Faça a assinatura no quadro.');if(!$('#ag')?.checked)return alert2('Confirme que leu e concorda com o contrato.');
let loc={fail:1};try{loc=await new Promise((ok,no)=>navigator.geolocation?navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)}),no,{enableHighAccuracy:true,timeout:8000}):no())}catch(e){}
const sig=$('#cv').toDataURL('image/png'),ts=new Date().toISOString(),contractText=$('.ct').innerText.trim();let h='indisponível';
try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(contractText+'\n'+ts+'\n'+sig+'\n'+ME.id+'\n'+(c.docs.self||'')));h=[...new Uint8Array(b)].map(v=>v.toString(16).padStart(2,'0')).join('')}catch(e){}
try{const a=await up(`${ME.tenant_id}/${c.id}/contrato-${l.id}-assinatura.png`,await blobOf(sig),'image/png');
const r=await sb.from('contracts').insert({loan_id:l.id,tenant_id:ME.tenant_id,signature_path:a,selfie_path:c.docs.self?`${ME.tenant_id}/${c.id}/self.jpg`:null,lat:loc.lat??null,lng:loc.lng??null,accuracy_m:loc.acc??null,user_agent:navigator.userAgent.slice(0,200),timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,doc_hash:h,contract_text:contractText,contract_version:'credix-2026.1',signer_user_id:ME.id,signer_name:c.name});
if(r.error)throw r.error;await loadAll();
if(ROLE=='client')M('<h2>Contrato assinado ✔</h2><p>Pronto! Seu pedido foi enviado. Assim que for liberado, você acompanha tudo por aqui.</p><button class="b" onclick="X()">Ok</button>');else contract(id)}catch(e){alert2(e.message)}}

/* ---------- app instalavel (PWA) ---------- */
let IP=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();IP=e;const b=$('#inst');if(b)b.style.display=''});
window.addEventListener('appinstalled',()=>{IP=null;const b=$('#inst');if(b)b.style.display='none'});
async function instalar(){if(!IP)return;IP.prompt();try{await IP.userChoice}catch(e){}IP=null;$('#inst').style.display='none'}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ---------- partida ---------- */
if(typeof supabase==='undefined'){document.body.className='auth';$('#bell').style.display='none';$('#nv').innerHTML='';$('#c').innerHTML='<div class="sg" style="max-width:520px;margin:24px auto"><h2>Não foi possível carregar</h2><p>A biblioteca do Supabase não carregou. Confira a internet, desative bloqueadores de anúncios e atualize a página com Ctrl + F5.</p></div>'}
else{window.SB_URL=CFG.url;sb=supabase.createClient(CFG.url,CFG.anon);boot()}
