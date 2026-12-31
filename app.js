(() => {
  const cfg = window.VIDEO_HUB_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.includes("YOUR_") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  const db = configured && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  let videos = [], categories = [], ads = [], activeCategory = "all", slideIndex = 0, slideTimer = null, editingPost = null;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = msg => { $("toast").textContent=msg; $("toast").classList.add("show"); setTimeout(()=>$("toast").classList.remove("show"),2400); };
  const notice = (id,msg) => { $(id).textContent=msg; };
  const demoVideos = [
    {id:"demo1",title:"A moment worth watching",thumbnail_url:"https://images.unsplash.com/photo-1485846234645-a62644f84728?w=900",video_url:"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",country:"",tags:["popular"],category_name:"Featured",is_popular:true},
    {id:"demo2",title:"Explore something new",thumbnail_url:"https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900",video_url:"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",country:"",tags:[],category_name:"Featured",is_popular:true},
    {id:"demo3",title:"Stories in every frame",thumbnail_url:"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=900",video_url:"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",country:"",tags:[],category_name:"Explore",is_popular:false},
    {id:"demo4",title:"The world, in motion",thumbnail_url:"https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?w=900",video_url:"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",country:"",tags:[],category_name:"Explore",is_popular:false}
  ];
  async function loadData() {
    if (!db) { videos=demoVideos; categories=[{id:"demo-cat",name:"Featured"},{id:"demo-cat2",name:"Explore"}]; ads=[]; render(); return; }
    try {
      const [v,c,a]=await Promise.all([db.from("videos").select("*,categories(name)").order("created_at",{ascending:false}),db.from("categories").select("*").order("name"),db.from("ads").select("*")]);
      if(v.error) throw v.error; if(c.error) throw c.error; if(a.error) throw a.error;
      videos=(v.data||[]).map(x=>({...x,category_name:x.categories?.name||""})); categories=c.data||[]; ads=a.data||[]; render();
    } catch(e) { console.error(e); toast("Could not load content. Check Supabase setup."); }
  }
  const popular=()=>videos.filter(v=>v.is_popular);
  function render() {
    renderSlides(); renderCategories(); renderVideos(); renderAdminLists(); renderAd();
  }
  function renderSlides() {
    const list=popular(); const root=$("featured");
    if(!list.length){root.innerHTML='<div class="featured-placeholder"><div class="skeleton">✦</div><p>Popular videos will appear here</p></div>'; $("sliderDots").innerHTML=""; return;}
    if(slideIndex>=list.length) slideIndex=0;
    root.innerHTML=list.map((v,i)=>`<article class="feature-slide ${i===slideIndex?"active":""}"><img class="feature-image" src="${esc(v.thumbnail_url)}" alt="" onerror="this.style.display='none'"><div class="feature-copy"><div class="feature-tag">${esc(v.category_name||v.country||"POPULAR VIDEO")}</div><h2>${esc(v.title||"Untitled video")}</h2><p>${esc((v.tags||[]).slice(0,3).join(" · "))}</p><button class="play-pill" data-play="${esc(v.id)}">▶ &nbsp; Watch video</button></div></article>`).join("");
    $("sliderDots").innerHTML=list.map((_,i)=>`<button class="${i===slideIndex?"active":""}" data-slide="${i}" aria-label="Slide ${i+1}"></button>`).join("");
    root.querySelectorAll("[data-play]").forEach(b=>b.onclick=()=>openPlayer(b.dataset.play));
    $("sliderDots").querySelectorAll("[data-slide]").forEach(b=>b.onclick=()=>{slideIndex=+b.dataset.slide;renderSlides();resetTimer();});
  }
  function resetTimer(){clearInterval(slideTimer); if(popular().length>1) slideTimer=setInterval(()=>{slideIndex=(slideIndex+1)%popular().length;renderSlides();},5000);}
  function renderCategories(){
    $("categoryBar").innerHTML=`<button class="category ${activeCategory==="all"?"active":""}" data-category="all">All videos</button>`+categories.map(c=>`<button class="category ${activeCategory===c.id?"active":""}" data-category="${esc(c.id)}">${esc(c.name)}</button>`).join("");
    $("categoryBar").querySelectorAll("button").forEach(b=>b.onclick=()=>{activeCategory=b.dataset.category;renderCategories();renderVideos();});
    $("postCategory").innerHTML='<option value="">No category</option>'+categories.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
  }
  function renderVideos(){
    const q=$("searchInput").value.trim().toLowerCase();
    const list=videos.filter(v=>(activeCategory==="all"||v.category_id===activeCategory)&&(!q||[v.title,v.country,(v.tags||[]).join(" "),v.category_name].join(" ").toLowerCase().includes(q)));
    $("resultCount").textContent=`${list.length} videos`; $("emptyState").hidden=!!list.length;
    $("videoGrid").innerHTML=list.map(v=>`<article class="video-card" data-card="${esc(v.id)}"><div class="thumb-wrap"><img loading="lazy" src="${esc(v.thumbnail_url)}" alt="${esc(v.title||"Video thumbnail")}" onerror="this.src='https://placehold.co/600x400/24172b/ffffff?text=Video'"></div><div class="video-meta"><h3>${esc(v.title||"Untitled video")}</h3><p>${esc([v.category_name,v.country].filter(Boolean).join(" · ")||"Video")}</p></div></article>`).join("");
    $("videoGrid").querySelectorAll("[data-card]").forEach(el=>el.onclick=()=>openPlayer(el.dataset.card));
  }
  function renderAd(){const ad=ads.find(x=>x.placement==="top");$("topAdArea").hidden=!ad;if(ad){$("topAdLink").href=ad.destination_url;$("topAdText").textContent=ad.label||"Advertisement";}}
  function openPlayer(id){
    const v=videos.find(x=>String(x.id)===String(id)); if(!v)return;
    const url=v.video_url; const yt=url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
    $("playerContent").innerHTML=yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`:/\.(mp4|webm|ogg)(\?|$)/i.test(url)?`<video controls autoplay playsinline src="${esc(url)}"></video>`:`<iframe src="${esc(url)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
    $("playerCaption").textContent=v.title||"Video"; $("playerModal").hidden=false;
    const popup=ads.find(x=>x.placement==="popup"); if(popup && popup.destination_url) setTimeout(()=>window.open(popup.destination_url,"_blank","noopener"),350);
  }
  function closeModal(id){$(id).hidden=true;if(id==="playerModal")$("playerContent").innerHTML="";}
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>closeModal(b.dataset.close));
  ["playerModal","adminModal"].forEach(id=>$(id).addEventListener("click",e=>{if(e.target.id===id)closeModal(id);}));
  $("searchToggle").onclick=()=>{$("searchWrap").classList.toggle("open");if($("searchWrap").classList.contains("open"))$("searchInput").focus();else{$("searchInput").value="";renderVideos();}};
  $("searchInput").oninput=renderVideos;
  $("prevSlide").onclick=()=>{const n=popular().length;if(n){slideIndex=(slideIndex-1+n)%n;renderSlides();resetTimer();}};
  $("nextSlide").onclick=()=>{const n=popular().length;if(n){slideIndex=(slideIndex+1)%n;renderSlides();resetTimer();}};
  $("year").textContent=new Date().getFullYear();

  $("adminTrigger").onclick=()=>{$("adminModal").hidden=false; if(!db){$("loginMessage").textContent="Connect Supabase first. Follow the setup guide in README.md."; } };
  async function showSession(){if(!db)return;const {data}=await db.auth.getSession();setAdmin(!!data.session);}
  function setAdmin(on){$("loginPanel").hidden=on;$("dashboard").hidden=!on;if(on)renderAdminLists();}
  $("loginForm").onsubmit=async e=>{e.preventDefault();if(!db)return notice("loginMessage","Supabase is not configured.");notice("loginMessage","Signing in…");const {error}=await db.auth.signInWithPassword({email:$("loginEmail").value,password:$("loginPassword").value});if(error)notice("loginMessage",error.message);else{notice("loginMessage","");setAdmin(true);}};
  $("logoutBtn").onclick=async()=>{await db.auth.signOut();setAdmin(false);};
  if(db)db.auth.onAuthStateChange((_event,session)=>setAdmin(!!session));

  function renderAdminLists(){
    $("adminPostList").innerHTML=videos.map(v=>`<div class="admin-row"><div class="admin-row-main"><img src="${esc(v.thumbnail_url)}" alt=""><div><strong>${esc(v.title||"Untitled video")}</strong><small>${v.is_popular?"★ Popular · ":""}${esc(v.category_name||"No category")}</small></div></div><div class="row-actions"><button class="outline-btn" data-edit="${esc(v.id)}">Edit</button><button class="outline-btn" data-delete="${esc(v.id)}">Delete</button></div></div>`).join("");
    $("adminPostList").querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editPost(b.dataset.edit));
    $("adminPostList").querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deletePost(b.dataset.delete));
    $("adminCategoryList").innerHTML=categories.map(c=>`<div class="admin-row"><strong>${esc(c.name)}</strong><div class="row-actions"><button class="outline-btn" data-catdel="${esc(c.id)}">Delete</button></div></div>`).join("");
    $("adminCategoryList").querySelectorAll("[data-catdel]").forEach(b=>b.onclick=()=>deleteCategory(b.dataset.catdel));
    $("adminAdList").innerHTML=ads.map(a=>`<div class="admin-row"><div><strong>${esc(a.label)}</strong><small>${esc(a.placement)} · ${a.active?"Active":"Inactive"}</small></div><div class="row-actions"><button class="outline-btn" data-adedit="${esc(a.id)}">Edit</button><button class="outline-btn" data-addel="${esc(a.id)}">Delete</button></div></div>`).join("");
    $("adminAdList").querySelectorAll("[data-adedit]").forEach(b=>b.onclick=()=>editAd(b.dataset.adedit));
    $("adminAdList").querySelectorAll("[data-addel]").forEach(b=>b.onclick=()=>deleteAd(b.dataset.addel));
  }
  function editPost(id){
    const v=videos.find(x=>String(x.id)===String(id));if(!v)return;editingPost=id;
    $("postForm").hidden=false;$("postFormTitle").textContent="Edit video";$("postId").value=id;$("videoUrl").value=v.video_url;$("thumbUrl").value=v.thumbnail_url;$("postTitle").value=v.title||"";$("postCountry").value=v.country||"";$("postTags").value=(v.tags||[]).join(", ");$("postCategory").value=v.category_id||"";$("postPopular").checked=!!v.is_popular;window.scrollTo({top:$("adminModal").offsetTop,behavior:"smooth"});
  }
  $("newPostBtn").onclick=()=>{editingPost=null;$("postForm").reset();$("postId").value="";$("postFormTitle").textContent="New video";$("postForm").hidden=false;};
  $("cancelPost").onclick=()=>{$("postForm").hidden=true;};
  $("postForm").onsubmit=async e=>{
    e.preventDefault();if(!db)return notice("postMessage","Supabase is not configured.");
    const payload={video_url:$("videoUrl").value.trim(),thumbnail_url:$("thumbUrl").value.trim(),title:$("postTitle").value.trim()||null,country:$("postCountry").value.trim()||null,tags:$("postTags").value.split(",").map(x=>x.trim()).filter(Boolean),category_id:$("postCategory").value||null,is_popular:$("postPopular").checked};
    notice("postMessage","Saving…");let res=editingPost?await db.from("videos").update(payload).eq("id",editingPost):await db.from("videos").insert(payload);
    if(res.error){notice("postMessage",res.error.message);return;} $("postForm").hidden=true;await loadData();toast("Video saved");
  };
  async function deletePost(id){if(!confirm("Delete this video?"))return;const {error}=await db.from("videos").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Video deleted");}}
  $("categoryForm").onsubmit=async e=>{e.preventDefault();if(!db)return;const name=$("categoryName").value.trim();const {error}=await db.from("categories").insert({name});if(error)toast(error.message);else{$("categoryName").value="";await loadData();toast("Category added");}};
  async function deleteCategory(id){if(!confirm("Delete this category? Videos will remain uncategorized."))return;const {error}=await db.from("categories").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Category deleted");}}
  $("adForm").onsubmit=async e=>{e.preventDefault();if(!db)return;const payload={label:$("adLabel").value.trim(),destination_url:$("adUrl").value.trim(),placement:$("adPlacement").value,active:$("adActive").checked};const id=$("adForm").dataset.edit;const res=id?await db.from("ads").update(payload).eq("id",id):await db.from("ads").insert(payload);if(res.error)notice("adMessage",res.error.message);else{$("adForm").reset();delete $("adForm").dataset.edit;await loadData();toast("Advertisement saved");}};
  function editAd(id){const a=ads.find(x=>String(x.id)===String(id));if(!a)return;$("adForm").dataset.edit=id;$("adLabel").value=a.label;$("adUrl").value=a.destination_url;$("adPlacement").value=a.placement;$("adActive").checked=a.active;}
  async function deleteAd(id){if(!confirm("Delete this advertisement?"))return;const {error}=await db.from("ads").delete().eq("id",id);if(error)toast(error.message);else{await loadData();toast("Advertisement deleted");}}
  document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));["posts","categories","ads"].forEach(t=>$(t+"Pane").hidden=t!==b.dataset.tab);});
  loadData().then(resetTimer); showSession();
})();