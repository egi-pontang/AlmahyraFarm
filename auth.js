"use strict";
(function(){
var el=function(i){return document.getElementById(i)},msg=function(t){el("lmsg").textContent=t},daftar=false;
var C=window.FB_CONFIG||{};
var masalah=!window.firebase?"Gagal memuat Firebase. Cek internet, lalu muat ulang.":(!C.apiKey||C.apiKey.indexOf("ISI")===0)?"Belum bisa login: firebase-config.js belum diisi.":"";
var auth=null,db=null,ref=null,uidNow=null,ready=false,timer=null,started=false;
if(!masalah){try{firebase.initializeApp(C);auth=firebase.auth();db=firebase.firestore()}catch(e){masalah="Konfigurasi Firebase salah: "+e.message}}
if(masalah)msg(masalah);
var ERR={"auth/invalid-credential":"Email atau password salah.","auth/email-already-in-use":"Email sudah terdaftar, silakan login.","auth/weak-password":"Password minimal 6 karakter.","auth/invalid-email":"Format email salah.","auth/popup-blocked":"Popup diblokir. Buka di Chrome.","auth/unauthorized-domain":"Domain belum diizinkan. Tambahkan "+location.hostname+" di Firebase > Authentication > Settings > Authorized domains."};
function gagal(e){msg(ERR[e.code]||("Gagal: "+(e.code||e.message)))}
function keep(){return auth.setPersistence(el("rem").checked?"local":"session")}
el("go").onclick=function(){if(masalah){alert(masalah);return}var e=el("em").value.trim(),p=el("pw").value;if(!e||!p){msg("Isi email dan password.");return}msg("Memproses...");keep().then(function(){return daftar?auth.createUserWithEmailAndPassword(e,p):auth.signInWithEmailAndPassword(e,p)}).catch(gagal)};
el("gg").onclick=function(){if(masalah){alert(masalah);return}keep();auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(gagal)};
el("forgot").onclick=function(){if(masalah){alert(masalah);return}var e=el("em").value.trim();if(!e){msg("Isi email dulu.");return}auth.sendPasswordResetEmail(e).then(function(){msg("Jika terdaftar, tautan reset dikirim ke email.")},gagal)};
el("eye").onclick=function(){el("pw").type=el("pw").type==="password"?"text":"password"};
el("sw").onclick=function(){daftar=!daftar;el("ltitle").textContent=daftar?"Daftar Akun Baru":"Login ke Akun Anda";el("go").textContent=daftar?"Daftar":"Login";el("ask").textContent=daftar?"Sudah punya akun?":"Belum punya akun?";el("sw").textContent=daftar?"Login":"Daftar Sekarang"};

function status(t,bad){var s=el("status");s.textContent=t;s.className=bad?"bad":""}
window.setStatus = function(){};
function log(t){console.info(t)}
function banner(t){var b=el("banner");b.textContent=t||"";b.style.display=t?"block":"none"}
function tanda(v){try{v?localStorage.setItem("kandang-dirty-"+uidNow,"1"):localStorage.removeItem("kandang-dirty-"+uidNow)}catch(e){}}
function local(){try{localStorage.setItem("kandang-"+uidNow,JSON.stringify(state))}catch(e){}}
function push(){
  if(!ready){status("Belum tersinkron",true);return Promise.resolve()}
  return ref.set({json:JSON.stringify(state),updated:firebase.firestore.FieldValue.serverTimestamp()}).then(function(){sync.dirty=false;tanda(false);status("Tersimpan")},function(e){console.error("[DATA] Gagal simpan:",e.code);status("Gagal simpan",true)});
}
window.queueSave = function(){
  if(!uidNow)return;
  sync.dirty=true;tanda(true);
  local();
  status(navigator.onLine?"Menyimpan...":"Offline, tersimpan di HP");
  clearTimeout(timer);
  timer=setTimeout(push,1500);
};
function awal(){var s=defaultState();s.mig=4;s.cohorts=[{key:"K1",name:"Kelompok 1",n:10,birth:todayISO(),strain:"isa",feedSrc:"isa",factor:1,w12:1030,tujuan:"",hargaDoc:0,adj:1,_t:0}];return s}
window.viewData=function(){return'<h2>Akun dan data</h2><div class="card"><p>Masuk sebagai <b>'+esc(auth.currentUser.email)+'</b></p><button class="btn" id="out">Keluar</button></div><div class="card"><h3>Cadangan</h3><div class="grid"><button class="btn" data-act="expJSON">Unduh cadangan (JSON)</button><button class="btn" id="pulih">Pulihkan dari cadangan</button></div></div>'};
document.addEventListener("click",function(e){if(e.target.id==="out"){clearTimeout(timer);Promise.race([sync.dirty?push():Promise.resolve(),new Promise(function(r){setTimeout(r,3000)})]).then(function(){return auth.signOut()}).catch(gagal)}});

var pilih=document.createElement("input");pilih.type="file";pilih.hidden=true;document.body.appendChild(pilih);
document.addEventListener("click",function(e){if(e.target.id==="pulih"){pilih.value="";pilih.click()}});
pilih.onchange=function(){
  var f=pilih.files[0];if(!f||!uidNow)return;
  var rd=new FileReader();
  rd.onerror=function(){alert("File tidak bisa dibaca.")};
  rd.onload=function(){
    try{
      var o=JSON.parse(rd.result);if(!o||!Array.isArray(o.cohorts))throw new Error("bukan file cadangan Catatan Kandang");
      mergeState(o);
      if(!o.cohorts.some(function(c){return c.key==="K1"}))state.cohorts=state.cohorts.filter(function(c){return c.key!=="K1"||c._t||dipakai("K1")});
      ui.cohort=(activeCohorts()[0]||state.cohorts[0]).key;migrate();
      queueSave();clearTimeout(timer);push();
      ui.tab="home";render();
      alert("Data dipulihkan: "+o.cohorts.length+" kelompok, "+Object.keys(o.daily||{}).length+" catatan harian.");
    }catch(x){console.error("[DATA] Gagal memulihkan:",x.name);alert("Gagal memulihkan: "+x.message)}
  };
  rd.readAsText(f);
};
function keluarHalaman(){sync.dirty=false;location.reload()}
function show(){
  log("[APP] Initializing dashboard");
  try{
    if(!started){initEvents();started=true}
    ui.cohort=(activeCohorts()[0]||state.cohorts[0]).key;migrate();render();
    el("login").hidden=true;log("[APP] Dashboard rendered");
  }catch(e){console.error("[APP] Gagal menampilkan dashboard:",e);el("login").hidden=false;msg("Gagal menampilkan dashboard: "+e.message)}
}
function dipakai(k){return Object.keys(state.daily).some(function(x){return x.indexOf(k+"|")===0})||["weigh","health","birds","hatch"].some(function(a){return state[a].some(function(x){return x.c===k})})}
if(auth){log("[AUTH] Firebase initialized");auth.onAuthStateChanged(function(u){
  log("[AUTH] Auth state detected");
  if(!u){if(uidNow)keluarHalaman();return}
  if(uidNow){if(u.uid!==uidNow)keluarHalaman();return}
  log("[AUTH] User authenticated");
  uidNow=u.uid;ref=db.collection("users").doc(u.uid);state=awal();
  var cache=null,last=null;
  try{var c=JSON.parse(localStorage.getItem("kandang-"+u.uid));if(c&&Array.isArray(c.cohorts)){state=Object.assign(defaultState(),c);cache=true}
    if(localStorage.getItem("kandang-dirty-"+u.uid))sync.dirty=true}catch(e){console.warn("[DATA] Cache lokal rusak, diabaikan")}
  show();
  if(!cache)banner("Mengambil data Anda dari cloud...");
  var lambat=setTimeout(function(){if(ready)return;
    var t="Data cloud belum terbaca. Catatan baru disimpan di HP dulu.";
    banner(t);status("Belum tersinkron",true);
    ref.get({source:"server"}).catch(function(e){if(ready)return;console.error("[DATA] Cek server:",e.code,e.message);banner(t+" Kode: "+e.code+". "+e.message)});
  },10000);
  log("[DATA] Loading user data");
  ref.onSnapshot({includeMetadataChanges:true},function(d){
    if(d.metadata.hasPendingWrites||(d.metadata.fromCache&&!d.exists))return;
    var first=!ready;
    try{
      var j=d.exists?d.data().json:null;
      if(!first&&j===last)return;
      if(d.exists){
        var r=JSON.parse(j);if(!r||!Array.isArray(r.cohorts))throw new Error("format data tidak dikenal");
        if(first&&!cache&&!sync.dirty)state=Object.assign(defaultState(),r);
        else{
          if(first&&!r.cohorts.some(function(c){return c.key==="K1"}))state.cohorts=state.cohorts.filter(function(c){return c.key!=="K1"||c._t||dipakai("K1")});
          mergeState(r);
        }
      }
      last=j;ready=true;clearTimeout(lambat);banner("");local();log("[DATA] User data loaded");
      if(!activeCohorts().some(function(c){return c.key===ui.cohort}))ui.cohort=(activeCohorts()[0]||state.cohorts[0]).key;
      migrate();render(true);
      status("Tersimpan");if(sync.dirty||!d.exists)queueSave();
    }catch(e){console.error("[DATA] Gagal memproses data:",e.name);banner("Data cloud tidak bisa dibaca. Data di cloud tidak ditimpa.");status("Tidak tersinkron",true);ready=false}
  },function(e){ready=false;clearTimeout(lambat);console.error("[DATA] Gagal mengambil data:",e.code);
    banner("Tidak bisa mengambil data ("+e.code+")."+(e.code==="permission-denied"?" Publikasikan firestore.rules di Firebase Console, lalu muat ulang.":" Muat ulang untuk mencoba lagi."));status("Tidak tersinkron",true)});
})}
})();
