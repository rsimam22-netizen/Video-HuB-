(() => {
 const cfg=window.VIDEO_HUB_CONFIG||{}, configured=cfg.SUPABASE_URL&&!cfg.SUPABASE_URL.includes("YOUR_")&&cfg.SUPABASE_ANON_KEY&&!cfg.SUPABASE_ANON_KEY.includes("YOUR_");
 const db=configured&&window.supabase?window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY):null, $=id=>document.getElementById(id);
 let videos=[],categories=[],ads=[],activeCategory="all",slideIndex=0,slideTimer=null,editingPost=null,popunderTimer=null,popunderBusy=false;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const toast=msg=>{$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400);};
 const notice=(id,msg)=>{$(id).textContent=msg;};
 async function loadData(){
  if(!db){videos=[];categories=[];ads=[];render();return;}
  try{const [v,c,a]=await Promise.all([db.from("videos").select("*,categories(name)").order("created_at",{ascending:false}),db.from("categories").select("*").order("name"),db.from("ads").select("*").eq("active",true)]);
   if(v.error)throw v.error;if(c.error)throw c.error;if(a.error)throw a.error;
   videos=(v.data||[]).map(x=>({...x,category_name:x.categories?.name||""}));categories=c.data||[];ads=a.data||[];render();
  }catch(e){console.error(e);toast("Could not load content. Check Supabase setup.");}
 }
 const popular=()=>videos.filter(v=>v.is_popular);
 function render(){renderSlides();renderCategories();renderVideos();renderAdminLists();renderAds();}
 function renderSlides(){
  const list=popular(),root=$("featured");if(!list.length){root.innerHTML='<div class="featured-placeholder">Popular videos will appear here</div>';$("sliderDots").innerHTML="";return;}
  if(slideIndex>=list.length)slideIndex=0;
  root.innerHTML=list.map((v,i)=>`<article class="feature-slide ${i===slideIndex?"active":""}"><img class="feature-image" src="${esc(v.thumbnail_url)}" alt="" onerror="this.onerror=null;this.src='https://placehold.co/1200x700/21162a/f8f3fa?text=Video+HuB'"><button class="feature-play" data-play="${esc(v.id)}" aria-label="Play video">▶</button><div class="feature-copy"><div class="feature-tag">${esc(v.category_name||v.country||"POPULAR VIDEO")}</div><h2>${esc(v.title||"Video")}</h2><div class="feature-sub">${esc(v.duration||"")}</div></div></article>`).join("");
  $("sliderDots").innerHTML=list.map((_,i)=>`<button class="${i===slideIndex?"active":""}" data-slide="${i}" aria-label="Slide ${i+1}"></button>`).join("");
  root.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>openPlayer(b.dataset.play));$("sliderDots").querySelectorAll("[data-slide]").forEach(b=>b.onclick=()=>{slideIndex=+b.dataset.slide;renderSlides();resetTimer();});
 }
 function resetTimer(){clearInterval(slideTimer);if(popular().length>1)slideTimer=setInterval(()=>{slideIndex=(slideIndex+1)%popular().length;renderSlides();},5000);}
 function renderCategories(){
  $("categoryBar").innerHTML=`<button class="category ${activeCategory==="all"?"active":""}" data-category="all">All videos</button>`+categories.map(c=>`<button class="category ${activeCategory===c.id?"active":""}" data-category="${esc(c.id)}">${esc(c.name)}</button>`).join("");
  $("categoryBar").querySelectorAll("button").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;renderCategories();renderVideos();});
  $("postCategory").innerHTML='<option value="">No category</option>'+categories.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
 }
 function renderVideos(){
  const q=$("searchInput").value.trim().toLowerCase(),list=videos.filter(v=>(activeCategory==="all"||v.category_id===activeCategory)&&(!q||[v.title,v.country,(v.tags||[]).join(" "),v.category_name].join(" ").toLowerCase().includes(q)));
  $("resultCount").textContent=`${list.length} videos`;$("emptyState").hidden=!!list.length;
  $("videoGrid").innerHTML=list.map(v=>`<article class="video-card" data-card="${esc(v.id)}"><div class="thumb-wrap"><img loading="lazy" src="${esc(v.thumbnail_url)}" alt="${esc(v.title||"Video thumbnail")}" onerror="this.onerror=null;this.src='https://placehold.co/900x600/24172b/ffffff?text=Video+HuB'"><span class="thumb-play">▶</span>${v.duration?`<span class="duration-badge">${esc(v.duration)}</span>`:""}</div><div class="video-meta"><h3>${esc(v.title||"Video")}</h3><p>${esc([v.category_name,v.country].filter(Boolean).join(" · ")||"Video")}</p></div></article>`).join("");
  $("videoGrid").querySelectorAll("[data-card]").forEach(el=>el.onclick=()=>openPlayer(el.dataset.card));
 }
 function adMarkup(a,cls){
  if(a.ad_code&&String(a.ad_code).trim()) return `<div class="${cls} ad-code-frame" data-ad-id="${esc(a.id)}"></div>`;
  if(a.destination_url) return `<a class="${cls}" href="${esc(a.destination_url)}" target="_blank" rel="noopener noreferrer">${esc(a.label||"Advertisement")}</a>`;
  return "";
 }
 function mountAdFrames(root){
  root.querySelectorAll("[data-ad-id]").forEach(box=>{
   const ad=ads.find(x=>String(x.id)===String(box.dataset.adId));
   if(!ad||!ad.ad_code||box.querySelector("iframe"))return;
   const frame=document.createElement("iframe");
   frame.title=ad.label||"Advertisement";
   frame.loading="lazy";
   frame.referrerPolicy="strict-origin-when-cross-origin";
   frame.setAttribute("allow","autoplay; fullscreen; clipboard-write");
   frame.style.cssText="display:block;width:100%;height:250px;min-height:90px;margin:0;padding:0;border:0!important;background:transparent;overflow:hidden";
   // Run the administrator-supplied ad snippet in its own document. Do not sandbox
   // it: many legitimate ad networks need their scripts, popups and nested frames.
   const doc='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0!important;padding:0!important;width:100%;min-height:0;background:transparent!important;overflow:hidden}body{display:block}*{box-sizing:border-box;max-width:100%}iframe{border:0;max-width:100%}</style></head><body>'+ad.ad_code+'<script>(function(){function h(){var n=Math.max(document.body.scrollHeight,document.documentElement.scrollHeight,0);parent.postMessage({type:"vh-ad-height",height:Math.min(Math.max(n,1),600)},"*")}new ResizeObserver(h).observe(document.documentElement);window.addEventListener("load",h);setTimeout(h,300);setTimeout(h,1200);setTimeout(h,3000)})();<\/script></body></html>';
   frame.srcdoc=doc;
   box.style.cssText="display:block;width:100%;max-width:100%;min-height:0;margin:0;padding:0;border:0!important;background:transparent!important;overflow:hidden";
   box.appendChild(frame);
  });
 }
 window.addEventListener("message",e=>{if(!e.data||e.data.type!=="vh-ad-height")return;document.querySelectorAll(".ad-code-frame iframe").forEach(frame=>{if(frame.contentWindow===e.source){const h=Number(e.data.height);if(Number.isFinite(h)&&h>0)frame.style.height=Math.min(Math.max(h,1),600)+"px";}});});
 function renderAds(){
  const active=ads.filter(a=>a.active===true||a.active===1||a.active==="true");
  const renderSlot=(id,placement,cls)=>{
   const slot=$(id);if(!slot)return;
   const items=active.filter(a=>a.placement===placement&&(String(a.ad_code||"").trim()||a.destination_url));
   slot.innerHTML=items.map(a=>adMarkup(a,cls)).filter(Boolean).join("");
   slot.hidden=!items.length;
   slot.style.cssText=items.length?"display:block;width:100%;height:auto;min-height:0;margin:8px 0;padding:0;border:0!important;background:transparent!important;":"display:none;border:0;background:transparent";
   mountAdFrames(slot);
  };
  renderSlot("headerAdArea","header","ad-chip");
  renderSlot("bannerAdArea","banner","ad-banner");
  renderSlot("footerAds","footer","footer-ad-link");
  // Social placements appear as a compact notification directly below the header.
  const social=active.filter(a=>a.placement==="social"&&(String(a.ad_code||"").trim()||a.destination_url));
  const notice=$("socialNotice"),content=$("socialNoticeContent");
  if(notice&&content){
   content.innerHTML=social.map(a=>adMarkup(a,"social-ad-link")).join("");
   notice.hidden=!social.length;notice.classList.toggle("has-ad",!!social.length);
   mountAdFrames(content);
  }
  // Popunder is a timed in-page sponsored layer. Browsers commonly block
  // automatic new tabs, so this keeps the ad visible without opening tabs.
  setupPopunder(active.filter(a=>a.placement==="popunder"));
 }
 function setupPopunder(items){
  clearInterval(popunderTimer);popunderTimer=null;
  if(!items.length)return;
  let index=0;
  const show=()=>{
   if(document.hidden||popunderBusy||!$("popupAdModal").hidden||!$("playerModal").hidden||!$("adminModal").hidden)return;
   const ad=items[index%items.length];index++;
   $("popupAdLabel").textContent=ad.label||"Sponsored";
   $("popupAdLink").hidden=!!ad.ad_code;$("popupAdLink").href=ad.destination_url||"#";
   const content=$("popupAdContent");content.innerHTML="";
   if(ad.ad_code){const holder=document.createElement("div");holder.className="ad-code-frame";holder.dataset.adId=ad.id;content.appendChild(holder);mountAdFrames(content);}
   $("popupAdModal").hidden=false;popunderBusy=true;
  };
  popunderTimer=setInterval(show,10000);
  // First display after ten seconds, not immediately on page load.
 }
 $("socialNoticeClose").onclick=()=>{$("socialNotice").hidden=true;};
 function renderSocialShares(){const page=encodeURIComponent(location.href),title=encodeURIComponent(document.title);$("shareTelegram").href=`https://t.me/share/url?url=${page}&text=${title}`;$("shareFacebook").href=`https://www.facebook.com/sharer/sharer.php?u=${page}`;$("shareTwitter").href=`https://twitter.com/intent/tweet?url=${page}&text=${title}`;}
 function openPlayer(id){
  const v=videos.find(x=>String(x.id)===String(id));if(!v)return;const url=v.video_url,yt=url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  $("playerContent").innerHTML=yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`:/\.(mp4|webm|ogg)(\?|$)/i.test(url)?`<video controls autoplay playsinline src="${esc(url)}"></video>`:`<iframe src="${esc(url)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
  $("playerCaption").textContent=[v.title,v.duration].filter(Boolean).join(" · ");$("playerModal").hidden=false;$("playerModal").classList.add("is-fullscreen");if($("playerModal").requestFullscreen){$("playerModal").requestFullscreen().catch(()=>{});}
  const popup=ads.find(a=>a.placement==="popup"&&a.active!==false);if(popup){$("popupAdLabel").textContent=popup.label||"Sponsored";$("popupAdLink").hidden=!!popup.ad_code;$("popupAdLink").href=popup.destination_url||"#";$("popupAdContent").innerHTML="";if(popup.ad_code){const holder=document.createElement("div");holder.className="ad-code-frame";holder.dataset.adId=popup.id;$("popupAdContent").appendChild(holder);mountAdFrames($("popupAdContent"));}$("popupAdModal").hidden=false;}
 }
 function closeModal(id){$(id).hidden=true;if(id==="popupAdModal"){$("popupAdContent").innerHTML="";popunderBusy=false;}if(id==="playerModal"){$("playerContent").innerHTML="";$("playerModal").classList.remove("is-fullscreen");if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}}
 document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
 ["playerModal","adminModal","popupAdModal"].forEach(id=>$(id).addEventListener("click",e=>{if(e.target.id===id)closeModal(id);}));
 $("searchToggle").onclick=()=>{$("searchWrap").classList.toggle("open");if($("searchWrap").classList.contains("open"))$("searchInput").focus();else{$("searchInput").value="";renderVideos();}};
 $("searchInput").oninput=renderVideos;$("thumbUrl").addEventListener("input",()=>{const u=$("thumbUrl").value.trim(),img=$("thumbPreview");img.hidden=!u;img.src=u;img.onerror=()=>{img.hidden=true;};});$("thumbFile").addEventListener("change",()=>{const f=$("thumbFile").files[0],img=$("thumbPreview");if(f){img.src=URL.createObjectURL(f);img.hidden=false;}});$("prevSlide").onclick=()=>{const n=popular().length;if(n){slideIndex=(slideIndex-1+n)%n;renderSlides();resetTimer();}};$("nextSlide").onclick=()=>{const n=popular().length;if(n){slideIndex=(slideIndex+1)%n;renderSlides();resetTimer();}};$("year").textContent=new Date().getFullYear();
 $("adminTrigger").onclick=()=>{$("adminModal").hidden=false;if(!db)notice("loginMessage","Supabase is not configured. Check config.js.");};
 async function showSession(){if(!db)return;const {data}=await db.auth.getSession();setAdmin(!!data.session);}
 function setAdmin(on){$("loginPanel").hidden=on;$("dashboard").hidden=!on;if(on)renderAdminLists();}
 $("loginForm").onsubmit=async e=>{e.preventDefault();if(!db)return notice("loginMessage","Supabase is not configured.");notice("loginMessage","Signing in…");const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value,password:$("loginPassword").value});if(error)notice("loginMessage",error.message);else{notice("loginMessage","");setAdmin(true);}};
 $("logoutBtn").onclick=async()=>{if(db)await db.auth.signOut();setAdmin(false);};if(db)db.auth.onAuthStateChange((_e,s)=>setAdmin(!!s));
 function renderAdminLists(){
  $("adminPostList").innerHTML=videos.map(v=>`<div class="admin-row"><div class="admin-row-main"><img src="${esc(v.thumbnail_url)}" alt=""><div><strong>${esc(v.title||"Video")}</strong><small>${v.is_popular?"★ Popular · ":""}${esc(v.duration||"Duration not set")} · ${esc(v.category_name||"No category")}</small></div></div><div class="row-actions"><button class="outline-btn" data-edit="${esc(v.id)}">Edit</button><button class="outline-btn" data-delete="${esc(v.id)}">Delete</button></div></div>`).join("");
  $("adminPostList").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editPost(b.dataset.edit));$("adminPostList").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deletePost(b.dataset.delete));
  $("adminCategoryList").innerHTML=categories.map(c=>`<div class="admin-row"><strong>${esc(c.name)}</strong><button class="outline-btn" data-catdel="${esc(c.id)}">Delete</button></div>`).join("");$("adminCategoryList").querySelectorAll("[data-catdel]").forEach(b=>b.onclick=()=>deleteCategory(b.dataset.catdel));
  $("adminAdList").innerHTML=ads.map(a=>`<div class="admin-row"><div><strong>${esc(a.label)}</strong><small>${esc(a.placement)} · ${a.active?"Active":"Inactive"}</small></div><div class="row-actions"><button class="outline-btn" data-adedit="${esc(a.id)}">Edit</button><button class="outline-btn" data-addel="${esc(a.id)}">Delete</button></div></div>`).join("");
  $("adminAdList").querySelectorAll("[data-adedit]").forEach(b=>b.onclick=()=>editAd(b.dataset.adedit));$("adminAdList").querySelectorAll("[data-addel]").forEach(b=>b.onclick=()=>deleteAd(b.dataset.addel));
 }
 function editPost(id){const v=videos.find(x=>String(x.id)===String(id));if(!v)return;editingPost=id;$("postForm").hidden=false;$("postFormTitle").textContent="Edit video";$("postId").value=id;$("videoUrl").value=v.video_url;$("thumbUrl").value=v.thumbnail_url;$("thumbFile").value="";$("postTitle").value=v.title||"";$("videoDuration").value=v.duration||"";$("postCountry").value=v.country||"";$("postTags").value=(v.tags||[]).join(", ");$("postCategory").value=v.category_id||"";$("postPopular").checked=!!v.is_popular;}
 $("newPostBtn").onclick=()=>{editingPost=null;$("postForm").reset();$("thumbPreview").hidden=true;$("postId").value="";$("postFormTitle").textContent="New video";$("postForm").hidden=false;};$("cancelPost").onclick=()=>{$("postForm").hidden=true;};
 $("postForm").onsubmit=async e=>{e.preventDefault();if(!db)return notice("postMessage","Supabase is not configured.");let thumbnailUrl=$("thumbUrl").value.trim();const file=$("thumbFile").files[0];notice("postMessage",file?"Uploading photo…":"Saving…");if(file){if(!file.type.startsWith("image/"))return notice("postMessage","Please choose an image file.");const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";const path=`${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;const up=await db.storage.from("video-thumbnails").upload(path,file,{contentType:file.type,upsert:false});if(up.error)return notice("postMessage","Photo upload failed: "+up.error.message);thumbnailUrl=db.storage.from("video-thumbnails").getPublicUrl(path).data.publicUrl;}if(!thumbnailUrl)return notice("postMessage","Upload a photo or paste a direct image URL.");const payload={video_url:$("videoUrl").value.trim(),thumbnail_url:thumbnailUrl,title:$("postTitle").value.trim()||null,duration:$("videoDuration").value.trim()||null,country:$("postCountry").value.trim()||null,tags:$("postTags").value.split(",").map(x=>x.trim()).filter(Boolean),category_id:$("postCategory").value||null,is_popular:$("postPopular").checked};notice("postMessage","Saving video…");const res=editingPost?await db.from("videos").update(payload).eq("id",editingPost):await db.from("videos").insert(payload);if(res.error){notice("postMessage",res.error.message);return;} $("postForm").hidden=true;await loadData();toast("Video saved");};
 async function deletePost(id){if(!confirm("Delete this video?"))return;const {error}=await db.from("videos").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Video deleted");}}
 $("categoryForm").onsubmit=async e=>{e.preventDefault();if(!db)return;const {error}=await db.from("categories").insert({name:$("categoryName").value.trim()});if(error)toast(error.message);else{$("categoryName").value="";await loadData();toast("Category added");}};
 async function deleteCategory(id){if(!confirm("Delete this category?"))return;const {error}=await db.from("categories").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Category deleted");}}
 $("adForm").onsubmit=async e=>{e.preventDefault();if(!db)return;const id=$("adId").value,payload={label:$("adLabel").value.trim(),destination_url:$("adUrl").value.trim()||null,ad_code:$("adCode").value.trim()||null,placement:$("adPlacement").value,active:$("adActive").checked};const res=id?await db.from("ads").update(payload).eq("id",id):await db.from("ads").insert(payload);if(res.error){notice("adMessage",res.error.message);return;}clearAdForm();await loadData();toast("Advertisement saved");};
 function editAd(id){const a=ads.find(x=>String(x.id)===String(id));if(!a)return;$("adId").value=id;$("adLabel").value=a.label;$("adUrl").value=a.destination_url||"";$("adCode").value=a.ad_code||"";$("adPlacement").value=a.placement;$("adActive").checked=a.active;}
 function clearAdForm(){$("adForm").reset();$("adId").value="";$("adActive").checked=true;notice("adMessage","");}
 $("cancelAd").onclick=clearAdForm;
 async function deleteAd(id){if(!confirm("Delete this advertisement?"))return;const {error}=await db.from("ads").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Advertisement deleted");}}
 document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));["posts","categories","ads"].forEach(t=>$(t+"Pane").hidden=t!==b.dataset.tab);});
 loadData().then(resetTimer);renderSocialShares();showSession();
})();
