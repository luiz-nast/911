const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const enc = p => p.split("/").map(encodeURIComponent).join("/")
const base = p => p.split("/").pop()
const parent = p => p.split("/").slice(0, -1).join("/")
const join = (...a) => a.filter(Boolean).join("/")
const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" })
const byName = (a, b) => collator.compare(a, b)
// minúsculo e sem acento: "certidao" acha "Certidão"
const fold = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

// ---------- ícones (traço, como no design) ----------
const svg = (d, size = 20, stroke = 2.2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const I = {
  dl: svg('<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>'),
  dlThin: svg('<path d="M12 5v10M8 11l4 4 4-4M6 19h12"/>', 18, 1.8),
  play: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>', 18),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  next: svg('<path d="M9 5l7 7-7 7"/>'),
  pin: svg('<path d="M12 17v5M9 3h6l-1 6 3 4H7l3-4z"/>', 20, 2),
  shorts: svg('<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>', 20, 2),
  folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', 20, 2),
  upload: svg('<path d="M12 16V4M6 10l6-6 6 6M5 20h14"/>', 26),
  pencil: svg('<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>', 20, 2),
  trash: svg('<path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>', 20, 2),
  restore: svg('<path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/>', 18, 2),
  tag: svg('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>', 20, 2),
  tagSm: svg('<path d="M3 12V4h8l10 10-8 8z"/>', 12, 2.4),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', 18, 2),
  shelf: svg('<path d="M4 3v18M20 3v18M4 9h16M4 15h16"/>', 18, 2),
  more: svg('<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>', 20, 2),
  chev: svg('<path d="m6 9 6 6 6-6"/>', 18),
  check: svg('<path d="M5 12l5 5 9-10"/>', 12, 3.2),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 16, 2.4),
  open: svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 18, 2),
}
Object.entries({ vclose: "back", vdl: "dl", vren: "pencil", vlab: "tag", vdel: "trash", vprev: "back", vnext: "next" }).forEach(([id, i]) => $("#" + id).innerHTML = I[i])
$$("[data-close].x").forEach(b => b.innerHTML = I.close)
if (/Mac|iPhone|iPad/.test(navigator.platform)) $("#kbd").textContent = "⌘ F"

// ---------- tipos ----------
const KINDS = {
  image: "jpg jpeg png gif webp avif bmp svg heic",
  video: "mp4 webm mov m4v mkv ogv",
  audio: "mp3 wav ogg m4a flac aac opus",
  pdf: "pdf",
}
const KIND = {}
for (const k in KINDS) for (const x of KINDS[k].split(" ")) KIND[x] = k
const ext = n => n.includes(".") ? n.split(".").pop().toLowerCase() : ""
const kind = e => KIND[ext(e.name)] || "other"  // other: o editor de texto tenta abrir
const label = e => esc(ext(e.name).slice(0, 4).toUpperCase() || "FILE")
const title = e => e.label || (e.name.includes(".") ? e.name.slice(0, e.name.lastIndexOf(".")) : e.name)
const nameOf = e => e.label || e.name  // o rótulo aparece no lugar do nome do arquivo
const raw = e => "/raw/" + enc(e.path)
const thumb = e => `<img loading="lazy" alt="" draggable="false" src="${ext(e.name) == "svg" ? raw(e) : `/thumb/${enc(e.path)}?v=${e.mtime}-${e.size}`}" onerror="this.remove()">`
const fmtSize = n => {
  let i = 0
  while (n >= 1024 && i < 4) { n /= 1024; i++ }
  return n.toLocaleString("pt-BR", { maximumFractionDigits: i ? 1 : 0 }) + " " + ["B", "KB", "MB", "GB", "TB"][i]
}
const fmtDate = t => new Date(t * 1000).toLocaleDateString("pt-BR")

// ---------- api ----------
async function api(url, opt) {
  const r = await fetch(url, opt)
  if (r.status == 401) { location = "/login"; throw new Error("login") }
  if (!r.ok) {
    let msg = await r.text()
    try { msg = JSON.parse(msg).detail } catch {}
    toast(msg || "Error " + r.status, { err: true })
    throw new Error(msg)
  }
  return r
}
const get = url => api(url).then(r => r.json())
const post = (url, body) => api(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json())

const fs = (action, path, more) => post("/api/fs", { action, path, ...more })
const trash = (action, id) => post("/api/trash", { action, id })
const refresh = () => { load(); loadStats() }
// um por um, parando no primeiro erro (que o api() já mostrou); devolve o que deu certo
async function each(list, fn) {
  const done = []
  for (const x of list) try { done.push(await fn(x)) } catch { break }
  return done
}

// ---------- estado ----------
const DIR = { energy: "Energy", docs: "Documents" }
const DOCS = "Documents"
let tab = location.hash == "#docs" ? "docs" : "energy"
const items = { energy: [], docs: [] }  // em docs, cada arquivo sabe a estante dele ("" = Unsorted)
let shelves = []  // estantes = pastas dentro de Documents, mostradas como seções de uma página só
let shown = []    // o que está na tela, já filtrado e ordenado

async function load(t = tab) {
  if (t == "docs") {
    const list = await get(`/api/list?path=${DOCS}&deep=1`)
    shelves = list.filter(e => e.dir).map(e => e.name).sort(byName)
    items.docs = list.flatMap(e => e.dir ? e.items.map(x => ({ ...x, shelf: e.name })) : [{ ...e, shelf: "" }])
  } else items[t] = (await get("/api/list?path=" + DIR[t])).filter(e => !e.dir)
  if (t == tab) render()
}

async function loadStats() {
  const s = await get("/api/stats")
  $("#stats").textContent = `${fmtSize(s.used)} · ${fmtSize(s.free)} free`
  $("#trashBtn").textContent = s.trash ? `Trash (${s.trash})` : "Trash"
}

function setTab(t) {
  tab = t
  sel.clear()
  selecting = false
  history.replaceState(null, "", "#" + t)
  render()
  load()
}
addEventListener("hashchange", () => setTab(location.hash == "#docs" ? "docs" : "energy"))
$$(".seg button").forEach(b => b.onclick = () => setTab(b.dataset.tab))

// ---------- tela ----------
const io = new IntersectionObserver(list => {
  for (const x of list) if (x.isIntersecting) {
    const v = x.target
    io.unobserve(v)
    v.onerror = () => v.remove()
    v.preload = "metadata"
    v.src = v.dataset.src
  }
}, { rootMargin: "400px" })

function clip(e, i) {
  const k = kind(e)
  let media = `<span class="label">${label(e)}</span>`
  if (k == "video") media = `<video muted playsinline preload="none" data-src="${raw(e)}#t=0.5"></video><button class="playbtn" aria-label="Play ${esc(title(e))}">${I.play}</button>`
  if (k == "image") media += thumb(e)
  return `<article class="clip" data-i="${i}">
    <div class="media" data-media>${media}</div>
    <div class="cinfo">
      <button class="ctext" data-open><span class="ctitle">${esc(title(e))}</span><span class="csrc">${esc(e.src || "Uploaded")}</span></button>
      <a class="dl" href="${raw(e)}?dl=1" download aria-label="Download ${esc(e.name)}">${I.dlThin}</a>
    </div>
  </article>`
}

function doc(e) {
  const img = ["image", "pdf"].includes(kind(e)) && !nocovers.has(e.shelf) ? thumb(e) : ""
  return `<div class="doc${sel.has(e.path) ? " sel" : ""}" data-path="${esc(e.path)}" draggable="true">
    <button class="dopen" data-open title="${esc(e.name)}"><span class="tile">${label(e)}${img}<span class="tick">${I.check}</span></span>
      <span class="dname">${e.label ? `<span class="lbl">${I.tagSm}</span>` : ""}${esc(nameOf(e))}</span></button>
    <a class="dl" href="${raw(e)}?dl=1" download draggable="false" aria-label="Download ${esc(e.name)}">${I.dl}</a>
  </div>`
}

function render() {
  io.disconnect()
  $$(".seg button").forEach(b => b.setAttribute("aria-selected", b.dataset.tab == tab))
  document.title = (tab == "docs" ? "Documents" : "Energy") + " · 911"
  const q = fold($("#q").value.trim())
  drawJobs()
  drawSelbar()
  if (tab == "docs") return renderDocs(q)
  // Energy é um feed: o que chegou por último fica em cima
  shown = items.energy.filter(matches(q)).sort((a, b) => b.added - a.added)
  if (!shown.length) {
    $("#list").innerHTML = q ? nothing()
      : `<div class="empty"><b>Nothing here yet</b>Use + to save a Pinterest pin, a YouTube Short or a photo/video from this device.</div>`
    return
  }
  $("#list").innerHTML = `<div class="feed">${shown.map(clip).join("")}</div>`
  $$("video[data-src]").forEach(v => io.observe(v))
}
const nothing = () => `<div class="empty"><b>Nothing found</b>No file name or label matches “${esc($("#q").value.trim())}”.</div>`

$("#q").oninput = render
$("#list").addEventListener("click", ev => {
  if (tab == "docs") return docsClick(ev)
  const card = ev.target.closest("[data-i]")
  if (!card || ev.target.closest(".dl")) return
  const e = shown[card.dataset.i]
  const media = ev.target.closest("[data-media]")
  if (media && kind(e) == "video") {
    // vídeo toca ali mesmo, no feed
    const v = media.querySelector("video")
    if (!v) return openViewer(e)  // o navegador não conseguiu carregar o vídeo aqui: o visualizador tenta (ou oferece baixar)
    if (media.classList.contains("playing")) return
    if (!v.src) v.src = v.dataset.src
    media.classList.add("playing")
    v.controls = true
    v.muted = false
    v.play()
    return
  }
  if (media || ev.target.closest("[data-open]")) openViewer(e)
})
// um vídeo de cada vez
document.addEventListener("play", ev => $$("video").forEach(v => v != ev.target && v.pause()), true)

// ---------- Documents: estantes ----------
// estante não é pasta pra navegar: todas aparecem como seções de uma página só, e apagar uma
// estante devolve os arquivos pro "Unsorted" em vez de apagar
const sel = new Set()   // caminhos selecionados
let selecting = false   // modo seleção ligado pelo botão (celular: toque marca em vez de abrir)
let clipboard = null    // { cut, paths } do Ctrl+C / Ctrl+X
let activeShelf = ""    // última estante em que se mexeu: é onde o Ctrl+V cola
let lastPick = null     // âncora do Shift+clique
// conjuntos de estantes guardados neste navegador: as recolhidas e as que escondem as capas
const savedSet = key => {
  const set = new Set((() => { try { return JSON.parse(localStorage.getItem(key)) } catch {} })())
  set.flip = (name, on = !set.has(name)) => {
    set[on ? "add" : "delete"](name)
    try { localStorage.setItem(key, JSON.stringify([...set])) } catch {}
  }
  return set
}
const collapsed = savedSet("911.closed"), nocovers = savedSet("911.nocovers")
const byPath = p => items.docs.find(e => e.path == p)
const count = n => n == 1 ? "1 file" : `${n} files`
const where = shelf => shelf ? `“${shelf}”` : "Unsorted"
const matches = q => e => !q || fold(e.name).includes(q) || fold(e.label || "").includes(q)

function renderDocs(q) {
  const groups = ["", ...shelves].map(name => ({ name, items: items.docs.filter(e => e.shelf == name && matches(q)(e)).sort((a, b) => byName(nameOf(a), nameOf(b))) }))
  // shown = a ordem da tela (esquerda pra direita, estante por estante); o que está numa estante recolhida fica de fora
  shown = groups.flatMap(g => shelves.length && !q && collapsed.has(g.name) ? [] : g.items)
  const bar = `<div class="docbar">
    <button class="chip" id="newShelf">${I.plus}New shelf</button>
    <button class="chip${selecting ? " on" : ""}" id="selMode">${I.check}Select</button>
  </div>`
  if (!items.docs.length && !shelves.length) {
    $("#list").innerHTML = bar + `<div class="empty"><b>No documents yet</b>Use + to upload a PDF or a photo of a document.</div>`
  } else if (q && !shown.length) {
    $("#list").innerHTML = bar + nothing()
  } else {
    $("#list").innerHTML = bar + groups.map(g => shelfHTML(g, q)).join("")
  }
  $("#list").classList.toggle("selecting", selecting || sel.size > 0)
}

function shelfHTML(g, q) {
  // sem estante nenhuma, a lista fica solta, sem o título "Unsorted"
  if (!shelves.length) return `<section class="shelf plain" data-shelf=""><div class="docs">${g.items.map(doc).join("")}</div></section>`
  if (q && !g.items.length) return ""
  const closed = collapsed.has(g.name) && !q, name = esc(g.name || "Unsorted")
  const body = closed ? "" : g.items.length ? `<div class="docs">${g.items.map(doc).join("")}</div>`
    : `<div class="sempty">${g.name ? "Empty shelf. Drag files here." : "Drag files here to take them off a shelf."}</div>`
  return `<section class="shelf${closed ? " closed" : ""}" data-shelf="${esc(g.name)}" aria-label="${name}">
    <header class="shead">
      <button class="stoggle" data-toggle aria-expanded="${!closed}">${I.chev}<span class="sname">${name}</span><span class="scount">${g.items.length}</span></button>
      ${clipboard ? `<button class="chip" data-paste>${I.copy}Paste ${clipboard.paths.length}</button>` : ""}
      <button class="ib" data-shelfmenu aria-label="Options for ${name}">${I.more}</button>
    </header>${body}
  </section>`
}

function docsClick(ev) {
  const section = ev.target.closest("[data-shelf]")
  if (section) activeShelf = section.dataset.shelf
  if (ev.target.closest("#newShelf")) return newShelf()
  if (ev.target.closest("#selMode")) { selecting = !selecting; if (!selecting) sel.clear(); return render() }
  if (ev.target.closest("[data-paste]")) return paste(section.dataset.shelf)
  const more = ev.target.closest("[data-shelfmenu]")
  if (more) { const r = more.getBoundingClientRect(); return menu(shelfActions(section.dataset.shelf), r.right, r.bottom + 6, true) }
  if (ev.target.closest("[data-toggle]")) {
    collapsed.flip(section.dataset.shelf)
    return render()
  }
  const d = ev.target.closest(".doc")
  if (!d || ev.target.closest(".dl")) return
  const e = byPath(d.dataset.path)
  if (ev.shiftKey && lastPick) {
    // Shift: marca do último clicado até este, na ordem da tela
    const a = shown.findIndex(x => x.path == lastPick), b = shown.indexOf(e)
    if (a >= 0) for (let i = Math.min(a, b); i <= Math.max(a, b); i++) sel.add(shown[i].path)
    else { sel.add(e.path); lastPick = e.path }  // a âncora sumiu (estante recolhida): marca só este
    return updateSel()
  }
  // Ctrl/⌘ (ou o modo seleção, ou já ter algo marcado): marca/desmarca em vez de abrir
  if (ev.ctrlKey || ev.metaKey || selecting || sel.size) {
    sel.has(e.path) ? sel.delete(e.path) : sel.add(e.path)
    lastPick = e.path
    return updateSel()
  }
  openViewer(e)
}

function updateSel() {
  $$(".doc").forEach(d => d.classList.toggle("sel", sel.has(d.dataset.path)))
  $("#list").classList.toggle("selecting", selecting || sel.size > 0)
  drawSelbar()
}

function clearSel() {
  sel.clear()
  lastPick = null
  selecting = false
  render()
}

function drawSelbar() {
  const bar = $("#selbar")
  bar.hidden = tab != "docs" || !sel.size
  document.body.classList.toggle("has-sel", !bar.hidden)
  if (bar.hidden) return
  const one = sel.size == 1
  bar.innerHTML = `<span class="scnt">${sel.size} selected</span>
    <button data-sel="move" title="Move to a shelf">${I.shelf}<span>Move to…</span></button>
    <button data-sel="copy" title="Copy (Ctrl+C)">${I.copy}<span>Copy</span></button>
    ${one ? `<button data-sel="label" title="Label">${I.tag}<span>Label</span></button><button data-sel="rename" title="Rename (F2)">${I.pencil}<span>Rename</span></button>` : ""}
    <button data-sel="delete" title="Delete">${I.trash}<span>Delete</span></button>
    <button data-sel="clear" title="Clear selection (Esc)" aria-label="Clear selection">${I.close}</button>`
}
const first = () => byPath([...sel][0])
const ACT = { move: pickShelf, copy: () => copySel(false), label: () => labelItem(first()), rename: () => renameItem(first()), delete: deleteSel, clear: clearSel }
$("#selbar").onclick = ev => { const a = ev.target.closest("[data-sel]")?.dataset.sel; if (a) ACT[a]() }

// botão direito num documento: age sobre a seleção (ou só nele, se não estava marcado)
$("#list").addEventListener("contextmenu", ev => {
  const d = tab == "docs" && ev.target.closest(".doc")
  if (!d) return
  ev.preventDefault()
  if (!sel.has(d.dataset.path)) { sel.clear(); sel.add(d.dataset.path); updateSel() }
  activeShelf = byPath(d.dataset.path).shelf
  const one = sel.size == 1, e = first()
  menu([
    ...one ? [[I.open, "Open", () => { sel.clear(); updateSel(); openViewer(e) }]] : [],
    [I.shelf, "Move to…", ACT.move],
    [I.copy, "Copy", ACT.copy],
    ...one ? [[I.tag, e.label ? "Edit label" : "Add label", ACT.label], [I.pencil, "Rename", ACT.rename]] : [],
    "-",
    [I.trash, one ? "Delete" : `Delete ${sel.size} files`, deleteSel, "danger"],
  ], ev.clientX, ev.clientY)
})

const shelfActions = name => [
  [I.open, nocovers.has(name) ? "Show covers" : "Hide covers", () => { nocovers.flip(name); render() }],
  ...name ? [[I.pencil, "Rename shelf", () => renameShelf(name)], "-", [I.trash, "Delete shelf", () => deleteShelf(name), "danger"]] : [],
]

async function newShelf() {
  const name = await dialog("New shelf", "Shelves group your documents on this page. Deleting a shelf never deletes the files in it.", "", "Create", "all")
  if (!name) return null
  if (name.includes("/")) { toast("A shelf name can't contain /", { err: true }); return null }
  try { await fs("mkdir", join(DOCS, name)) } catch { return null }
  activeShelf = name
  await load("docs")
  toast(`Shelf ${where(name)} created. Drag files onto it.`)
  return name
}

async function renameShelf(name) {
  const to = await dialog("Rename shelf", "", name, "Rename", "all")
  if (!to || to == name) return
  if (to.includes("/")) return toast("A shelf name can't contain /", { err: true })
  try { await fs("mv", join(DOCS, name), { to: join(DOCS, to) }) } catch { return }
  for (const set of [collapsed, nocovers]) if (set.has(name)) { set.flip(name); set.flip(to, true) }
  if (activeShelf == name) activeShelf = to
  sel.clear()
  clipboard = null  // os caminhos copiados de dentro dela mudaram
  load("docs")
}

async function deleteShelf(name) {
  const n = items.docs.filter(e => e.shelf == name).length
  if (!await confirmBox(`Delete the shelf “${name}”?`, n ? `The ${count(n)} in it go back to Unsorted. No file is deleted.` : "It's empty.", "Delete shelf")) return
  await fs("unshelve", join(DOCS, name))
  for (const set of [collapsed, nocovers]) set.flip(name, false)
  sel.clear()
  clipboard = null
  load("docs")
}

// mover pra estante (arrastando, pelo "Move to…" ou colando o que foi recortado)
async function moveTo(paths, shelf) {
  const done = await each(paths.map(byPath).filter(e => e && e.shelf != shelf), async e =>
    [(await fs("mv", e.path, { to: join(DOCS, shelf, e.name), unique: true })).path, e.path])
  sel.clear()
  selecting = false
  activeShelf = shelf
  await load("docs")
  if (done.length) toast(`Moved ${count(done.length)} to ${where(shelf)}`, { action: "Undo", run: async () => {
    await each(done, ([now, was]) => fs("mv", now, { to: was, unique: true }))
    load("docs")
  } })
}

function pickShelf() {
  const paths = [...sel]
  openSheet(`Move ${count(paths.length)} to…`, `<div class="opts">
    ${["", ...shelves].map(n => `<button class="opt" data-to="${esc(n)}"><span class="oi">${I.shelf}</span>
      <span class="ot"><b>${n ? esc(n) : "Unsorted"}</b><small>${count(items.docs.filter(e => e.shelf == n).length)}</small></span></button>`).join("")}
    <button class="opt" data-new><span class="oi">${I.plus}</span><span class="ot"><b>New shelf…</b><small>Create it and move there</small></span></button>
  </div>`)
  $("#sheetBody").onclick = async ev => {
    const b = ev.target.closest("[data-to]")
    if (b) { closeSheet(); return moveTo(paths, b.dataset.to) }
    if (ev.target.closest("[data-new]")) {
      closeSheet()
      const name = await newShelf()
      if (name != null) moveTo(paths, name)
    }
  }
}

function copySel(cut) {
  clipboard = { cut, paths: [...sel] }
  toast(`${count(clipboard.paths.length)} ${cut ? "cut" : "copied"}. Use Paste on a shelf (or Ctrl+V).`)
  render()
}

async function paste(shelf) {
  if (!clipboard) return
  const { cut, paths } = clipboard
  if (cut) { clipboard = null; return moveTo(paths, shelf) }  // recortar cola uma vez só; copiar dá pra colar de novo
  const done = await each(paths.map(byPath).filter(Boolean), e => fs("cp", e.path, { to: join(DOCS, shelf, e.name) }))
  activeShelf = shelf
  await load("docs")
  loadStats()
  toast(`${count(done.length)} pasted into ${where(shelf)}`)
}

async function deleteSel() {
  const list = [...sel].map(byPath).filter(Boolean)
  if (!list.length) return
  if (!await confirmBox(list.length == 1 ? "Delete this file?" : `Delete ${count(list.length)}?`, list.length == 1 ? nameOf(list[0]) : "They stay in the trash for 15 days.", "Delete")) return
  const done = await each(list, e => fs("rm", e.path))
  sel.clear()
  selecting = false
  trashed(count(done.length), done)
}
// aviso de "foi pra lixeira" com o desfazer; done = respostas do rm
function trashed(what, done) {
  toast(`${what} moved to the trash`, { action: "Undo", run: async () => { await each(done, d => trash("restore", d.id)); refresh() } })
  refresh()
}

// rótulo: o nome que aparece no lugar do nome do arquivo (o arquivo continua com o nome dele)
async function labelItem(e) {
  const v = await dialog(e.label ? "Edit label" : "Add label", `Shown instead of “${e.name}”. The file keeps its name. Leave empty to remove the label.`, e.label || "", "Save", "all")
  if (v == null) return null
  await fs("label", e.path, { label: v })
  sel.delete(e.path)
  await load()
  return v
}

async function renameItem(e) {
  const name = await dialog("Rename file", e.label ? `Label stays: “${e.label}”` : "", e.name, "Rename", "base")
  if (!name || name == e.name) return null
  if (name.includes("/")) { toast("The name can't contain /", { err: true }); return null }
  try { await fs("mv", e.path, { to: join(parent(e.path), name) }) } catch { return null }
  sel.delete(e.path)
  await load()
  return join(parent(e.path), name)
}

// ---------- menu (botão direito, opções da estante) ----------
function menu(acts, x, y, alignRight) {
  const m = $("#menu")
  m.innerHTML = acts.map((a, i) => a == "-" ? "<hr>" : `<button data-a="${i}" class="${a[3] || ""}">${a[0]}${a[1]}</button>`).join("")
  m.hidden = false
  const w = m.offsetWidth, h = m.offsetHeight
  m.style.left = Math.max(8, Math.min(alignRight ? x - w : x, innerWidth - w - 8)) + "px"
  m.style.top = Math.max(8, Math.min(y, innerHeight - h - 8)) + "px"
  m.onclick = ev => {
    const b = ev.target.closest("[data-a]")
    if (!b) return
    m.hidden = true
    acts[b.dataset.a][2]()
  }
  m.querySelector("button").focus()
}
document.addEventListener("click", ev => { if (!ev.target.closest("#menu, [data-shelfmenu]")) $("#menu").hidden = true })

// ---------- downloads por link ----------
let jobs = [], jobTimer
const seen = new Set()

async function loadJobs() {
  clearTimeout(jobTimer)
  jobs = await get("/api/jobs")
  let fresh = false
  for (const j of jobs.filter(j => j.state == "done")) {
    post("/api/jobs/dismiss", { id: j.id })
    if (!seen.has(j.id)) toast(j.files.length > 1 ? `${j.files.length} files saved from ${j.source}` : `Saved from ${j.source}`)
    seen.add(j.id)
    fresh = true
  }
  jobs = jobs.filter(j => j.state != "done")
  if (fresh) { load("energy"); loadStats() }
  drawJobs()
  if (jobs.some(j => j.state == "queued" || j.state == "running")) jobTimer = setTimeout(loadJobs, 1000)
}

function drawJobs() {
  $("#jobs").innerHTML = tab != "energy" ? "" : jobs.map(j => {
    const icon = j.source == "Pinterest" ? I.pin : I.shorts
    if (j.state == "error") return `<div class="job err"><span class="jicon">${icon}</span>
      <span class="jtext"><b>Couldn't save from ${esc(j.source)}</b><span>${esc(j.msg)}</span></span>
      <button class="jx" data-dismiss="${j.id}" aria-label="Dismiss">${I.close}</button></div>`
    const pct = Math.round(j.progress * 100)
    // o gallery-dl (Pinterest) não informa progresso: a barra fica correndo
    return `<div class="job"><span class="jicon">${icon}</span>
      <span class="jtext"><b>${j.state == "queued" ? "Waiting…" : `Saving from ${esc(j.source)}…`}</b><span>${esc(j.url)}</span></span>
      ${pct ? `<span class="jpct">${pct}%</span>` : ""}<i class="jbar ${pct ? "" : "spin"}" style="width:${pct}%"></i></div>`
  }).join("")
}
$("#jobs").addEventListener("click", async ev => {
  const b = ev.target.closest("[data-dismiss]")
  if (!b) return
  await post("/api/jobs/dismiss", { id: b.dataset.dismiss })
  jobs = jobs.filter(j => j.id != b.dataset.dismiss)
  drawJobs()
})

const sourceOf = url => {
  try {
    const h = new URL(url).hostname
    if (/(^|\.)pinterest\.|^pin\.it$/.test(h)) return "pin"
    if (/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) return "shorts"
  } catch {}
}

// ---------- painel de upload ----------
function openSheet(heading, html) {
  $("#sheetTitle").textContent = heading
  $("#sheetBody").innerHTML = html
  $("#sheetBody").onclick = null
  $("#sheet").hidden = false
  document.body.classList.add("noscroll")
}
function closeSheet() {
  $("#sheet").hidden = true
  $("#sheetBody").innerHTML = ""
  if ($("#viewer").hidden) document.body.classList.remove("noscroll")
}
$("#sheet").addEventListener("click", ev => { if (ev.target.closest("[data-close]")) closeSheet() })

const OPTIONS = [
  { id: "pin", icon: I.pin, label: "Pinterest", sub: "Photo or video from a link", ph: "Paste Pinterest link" },
  { id: "shorts", icon: I.shorts, label: "YouTube Shorts", sub: "Video from a link", ph: "Paste Shorts link" },
  { id: "file", icon: I.folder, label: "File", sub: "Photo or video from this device" },
]

function uploadEnergy() {
  openSheet("Add to Energy", `
    <div class="opts">${OPTIONS.map(o => `<button class="opt" data-pick="${o.id}"><span class="oi">${o.icon}</span>
      <span class="ot"><b>${o.label}</b><small>${o.sub}</small></span></button>`).join("")}</div>
    <form class="linkrow" id="linkForm">
      <label class="field"><span class="sr">Link</span><input id="link" type="url" inputmode="url" autocomplete="off" required></label>
      <button class="go">Save</button>
    </form>
    <button class="pick" id="pickMedia"><b>Choose photo or video</b><small>JPG · PNG · MP4 · MOV</small></button>`)
  const pick = id => {
    $$(".opt").forEach(b => b.classList.toggle("on", b.dataset.pick == id))
    $("#linkForm").hidden = id == "file"
    $("#pickMedia").hidden = id != "file"
    if (id != "file") $("#link").placeholder = OPTIONS.find(o => o.id == id).ph
  }
  pick("pin")
  $$(".opt").forEach(b => b.onclick = () => { pick(b.dataset.pick); if (b.dataset.pick != "file") $("#link").focus() })
  // colou o link: escolhe a opção certa sozinho
  $("#link").oninput = () => { const s = sourceOf($("#link").value.trim()); if (s) pick(s) }
  $("#linkForm").onsubmit = async ev => {
    ev.preventDefault()
    const btn = ev.target.querySelector(".go")
    btn.disabled = true
    try {
      await post("/api/fetch", { url: $("#link").value.trim() })
    } catch { btn.disabled = false; return }
    closeSheet()
    if (tab != "energy") setTab("energy")
    loadJobs()
  }
  $("#pickMedia").onclick = () => choose("image/*,video/*", "Energy")
}

function uploadDocs() {
  const opts = ["", ...shelves].map(n => `<option value="${esc(n)}" ${n == activeShelf ? "selected" : ""}>${n ? esc(n) : "Unsorted"}</option>`).join("")
  openSheet("Upload document", `
    <button class="pick big" id="pickDoc"><span class="bigicon">${I.upload}</span><b>Choose a file</b><small>PDF · photo · TXT · any file</small></button>
    ${shelves.length ? `<label class="field pickshelf"><span>Shelf</span><select id="toShelf">${opts}</select></label>` : ""}
    <div class="note">Saved with its own file name.</div>`)
  // sem filtro de tipo: documento pode ser qualquer coisa (txt, docx, planilha...)
  $("#pickDoc").onclick = () => choose("", join(DOCS, $("#toShelf")?.value))
}

function choose(accept, dir) {
  const input = $("#pick")
  input.accept = accept
  input.onchange = () => {
    enqueue([...input.files].map(f => ({ file: f, rel: f.name })), dir)
    input.value = ""
    closeSheet()
  }
  input.click()
}

$("#up").onclick = () => tab == "energy" ? uploadEnergy() : uploadDocs()

// ---------- lixeira ----------
async function showTrash() {
  const t = await get("/api/trash")
  const left = x => { const d = Math.ceil((x.expires - Date.now() / 1000) / 86400); return d <= 1 ? "gone today" : `gone in ${d} days` }
  openSheet("Trash", !t.length ? `<div class="empty"><b>The trash is empty</b>Deleted files stay here for 15 days, then they're gone for good.</div>` : `
    <div>${t.map(x => `<div class="trow">
      <span class="tile">${x.dir ? I.folder : label({ name: base(x.path) })}</span>
      <span class="ttext"><div>${esc(base(x.path))}</div><small>${esc(parent(x.path) || "—")} · ${fmtSize(x.size)} · ${left(x)}</small></span>
      <button class="ib" data-restore="${x.id}" title="Restore" aria-label="Restore ${esc(base(x.path))}">${I.restore}</button>
      <button class="ib" data-purge="${x.id}" title="Delete forever" aria-label="Delete ${esc(base(x.path))} forever">${I.close}</button>
    </div>`).join("")}</div>
    <button class="ghost" id="emptyTrash">Empty trash</button>`)
  const after = () => { showTrash(); loadStats(); load() }
  $("#sheetBody").onclick = async ev => {
    const r = ev.target.closest("[data-restore]"), p = ev.target.closest("[data-purge]")
    if (r) { const { path } = await trash("restore", r.dataset.restore); toast(`Restored to ${parent(path) || "the top"}`); after() }
    if (p && await confirmBox("Delete forever?", "This can't be undone.", "Delete")) { await trash("purge", p.dataset.purge); after() }
    if (ev.target.closest("#emptyTrash") && await confirmBox("Empty the trash?", `${t.length} ${t.length == 1 ? "item" : "items"} will be deleted forever.`, "Empty")) {
      await trash("empty"); after()
    }
  }
}
$("#trashBtn").onclick = showTrash

// ---------- visualizador (e editor de PDF) ----------
let vlist = [], vi = 0, editor = null
let viewing = 0  // muda a cada arquivo aberto/fechado; um PDF que termina de carregar atrasado se descarta
let loading = null  // download do PDF aberto; trocar de arquivo ou fechar cancela

function openViewer(e) {
  vlist = shown
  vi = vlist.indexOf(e)
  showFile()
}

// sair de um PDF com alteração não salva pergunta antes
async function leaveEditor() {
  if (stillSaving()) return false
  if (editor?.dirty() && !await confirmBox("Discard changes?", "Your edits aren't saved.", "Discard")) return false
  editor?.destroy()
  editor = null
  return true
}

async function showFile() {
  if (!await leaveEditor()) return
  loading?.abort()
  const token = ++viewing
  const e = vlist[vi], k = kind(e), src = raw(e), body = $("#vbody")
  viewerHead(e)
  $("#vdl").href = src + "?dl=1"
  $("#vprev").disabled = vi == 0
  $("#vnext").disabled = vi == vlist.length - 1
  $("#viewer").classList.toggle("is-pdf", k == "pdf")
  $("#tools").hidden = true
  body.className = ""
  body.innerHTML = ""
  $("#viewer").hidden = false
  document.body.classList.add("noscroll")
  const fallback = msg => body.innerHTML = `<div class="fallback"><div class="tile">${label(e)}</div><p>${msg}</p>
    <a class="go" href="${src}?dl=1" download>${I.dl}Download</a></div>`
  if (k == "image") body.innerHTML = `<img alt="" src="${src}">`
  else if (k == "video") body.innerHTML = `<video controls autoplay playsinline src="${src}"></video>`
  else if (k == "audio") body.innerHTML = `<audio controls autoplay src="${src}"></audio>`
  else {
    // PDF e texto: editores com o mesmo contrato { dirty, saving, destroy }
    const list = vlist, i = vi, alive = () => token == viewing
    const { signal } = loading = new AbortController()
    const mod = await import(k == "pdf" ? "/static/editor.js" : "/static/text.js")
    if (!alive()) return
    body.className = k == "pdf" ? k : "text"
    const opt = { url: src, size: e.size, toast, alive, signal, ready: h => { if (alive()) editor = h } }  // ready: já dá pra editar enquanto carrega
    const ed = await (k == "pdf" ? mod.openPdf(body, $("#tools"), { ...opt, save: bytes => savePdf(e, bytes, token, list, i) })
      : mod.openText(body, $("#tools"), { ...opt, save: text => saveText(e, text, list, i), close: force => { if (force) { editor?.destroy(); editor = null } closeViewer() } })
        .catch(() => null))
    if (!alive()) ed?.destroy()
    else if (ed) editor = ed
    else if (k != "pdf") { body.className = ""; fallback("No preview for this kind of file.") }
  }
  body.querySelector(":scope > img, :scope > video, :scope > audio")?.addEventListener("error", () => fallback("The browser can't open this file."))
}

function viewerHead(e) {
  $("#vname").textContent = nameOf(e)
  $("#vmeta").textContent = (vlist.length > 1 ? `${vi + 1}/${vlist.length} · ` : "") + (e.label ? e.name + " · " : "")
    + `${fmtSize(e.size)} · ${fmtDate(e.mtime)}` + (e.src ? ` · ${e.src}` : "")
}

// list/i: a posição do PDF guardada quando ele foi aberto (não a de agora, que pode ser outro arquivo)
const put = (e, body, replace) => api(`/api/upload?path=${encodeURIComponent(e.path)}&replace=${replace}`,
  { method: "PUT", body, headers: { "X-Mtime": Date.now() / 1000 } }).then(r => r.json())

async function savePdf(e, bytes, token, list, i) {
  list[i] = { ...await put(e, new Blob([bytes], { type: "application/pdf" }), 1), shelf: e.shelf }
  const here = token == viewing  // o visualizador ainda está neste PDF
  if (here) { editor?.destroy(); editor = null }
  await load()
  loadStats()
  toast("Saved. The previous version is in the trash.")
  if (here && token == viewing) showFile()
}

// a primeira salvada guarda a versão original na lixeira; as seguintes (vários ":w") só sobrescrevem
async function saveText(e, text, list, i) {
  list[i] = { ...await put(e, text, e.saved ? 2 : 1), shelf: e.shelf }
  toast(e.saved ? "Saved." : "Saved. The previous version is in the trash.")
  e.saved = true
  if (showing(list, i)) viewerHead(list[i])
  refresh()
}

async function closeViewer() {
  if (!await leaveEditor()) return
  loading?.abort()
  viewing++
  $("#viewer").hidden = true
  $("#vbody").innerHTML = ""  // para vídeo/áudio
  $("#tools").hidden = true
  document.body.classList.remove("noscroll")
}
// só troca de arquivo depois de confirmar o descarte das edições do PDF: se a pessoa cancelar,
// vi continua apontando pro PDF que está na tela (senão renomear/apagar agiria no arquivo errado)
async function step(d) {
  if (!vlist[vi + d] || !await leaveEditor()) return
  vi += d
  showFile()
}
$("#vclose").onclick = closeViewer
$("#vprev").onclick = () => step(-1)
$("#vnext").onclick = () => step(1)

// guardam em qual arquivo estavam antes de esperar o servidor: se a pessoa passou pro próximo
// nesse meio tempo, a mudança vai pro arquivo certo e a tela só é atualizada se ainda for ele
const stillSaving = () => editor?.saving?.() && (toast("Still saving. One moment…"), true)
const showing = (list, i) => vlist === list && vi === i && !$("#viewer").hidden

$("#vren").onclick = async () => {
  const list = vlist, i = vi, e = list[i]
  if (stillSaving()) return
  if (editor?.dirty()) return toast("Save or discard your edits first.", { err: true })
  const to = await renameItem(e)
  if (!to) return
  list[i] = { ...list[i], name: base(to), path: to }
  if (showing(list, i)) showFile()
}

$("#vlab").onclick = async () => {
  const list = vlist, i = vi, e = list[i]
  if (stillSaving()) return
  const v = await labelItem(e)
  if (v == null) return
  list[i] = { ...list[i], label: v || undefined }
  if (showing(list, i)) viewerHead(list[i])
}

$("#vdel").onclick = async () => {
  const e = vlist[vi]
  if (stillSaving()) return  // senão o salvamento em andamento traria o arquivo apagado de volta
  if (!await confirmBox("Delete this file?", e.name, "Delete")) return
  if (editor) { editor.destroy(); editor = null }
  const done = await fs("rm", e.path)
  sel.delete(e.path)
  await closeViewer()
  trashed(`“${nameOf(e)}”`, [done])
}

// ---------- fila de envio (um por vez, pra não sufocar o servidor) ----------
const queue = []
let busy = false, uFrame = 0, refreshTimer

function enqueue(files, dir) {
  // o servidor recusa nomes começando com "." (.DS_Store e afins), então nem tenta
  files = files.filter(f => !f.rel.split("/").some(s => s.startsWith(".")))
  if (!files.length) return
  for (const f of files) queue.push({ ...f, dir, done: 0, state: "wait" })
  $("#uploads").classList.remove("min")
  drawUploads()
  pump()
}

async function pump() {
  if (busy) return
  busy = true
  let u
  while ((u = queue.find(x => x.state == "wait"))) await send(u)
  busy = false
  drawUploads()
  loadStats()
  if (!queue.some(x => x.state == "err")) setTimeout(() => { if (!busy) { queue.length = 0; drawUploads() } }, 3000)
}

function send(u) {
  return new Promise(done => {
    const x = u.xhr = new XMLHttpRequest()
    u.state = "up"
    x.open("PUT", "/api/upload?path=" + encodeURIComponent(u.dir + "/" + u.rel))
    x.setRequestHeader("X-Mtime", u.file.lastModified / 1000)
    x.upload.onprogress = ev => { u.done = ev.loaded / ev.total; drawUploads() }
    x.onload = () => {
      if (x.status == 401) location = "/login"
      u.state = x.status < 300 ? "ok" : "err"
      if (u.state == "err") try { u.msg = JSON.parse(x.responseText).detail } catch { u.msg = "error " + x.status }
      clearTimeout(refreshTimer)
      refreshTimer = setTimeout(() => load(u.dir == "Energy" ? "energy" : "docs"), 400)
      done()
    }
    x.onerror = () => { u.state = "err"; u.msg = "connection failed"; done() }
    x.onabort = () => { u.state = "cancel"; done() }
    x.send(u.file)
  })
}

function drawUploads() {
  if (uFrame) return
  uFrame = requestAnimationFrame(() => {
    uFrame = 0
    const box = $("#uploads")
    box.hidden = !queue.length
    if (!queue.length) return
    const total = queue.reduce((s, u) => s + u.file.size, 0) || 1
    const sent = queue.reduce((s, u) => s + u.file.size * (u.state == "ok" ? 1 : u.state == "up" ? u.done : 0), 0)
    const ok = queue.filter(u => u.state == "ok").length
    const left = queue.filter(u => u.state == "wait" || u.state == "up").length
    const errs = queue.filter(u => u.state == "err").length
    const head = left ? `Uploading ${ok + 1} of ${ok + left}` : errs ? `${errs} failed` : `${ok} uploaded`
    const order = { up: 0, err: 1, wait: 2, ok: 3, cancel: 4 }
    const list = [...queue].sort((a, b) => order[a.state] - order[b.state]).slice(0, 40)
    box.innerHTML = `<div class="uhead"><span>${head}</span>
        <button id="uMin" aria-label="Minimize">${box.classList.contains("min") ? svg('<path d="m5 15 7-7 7 7"/>', 18) : svg('<path d="m5 9 7 7 7-7"/>', 18)}</button>
        <button id="uX" aria-label="${left ? "Cancel all" : "Close"}">${I.close}</button></div>
      <div class="ubar"><i style="width:${(sent / total * 100).toFixed(1)}%"></i></div>
      <div class="ulist">${list.map(u => `<div class="uitem ${u.state}" data-q="${queue.indexOf(u)}">
        <span class="n" title="${esc(u.rel)}">${esc(u.rel)}</span>
        <span class="s">${u.state == "up" ? Math.round(u.done * 100) + "%" : u.state == "ok" ? "✓" : u.state == "err" ? esc(u.msg) : u.state == "cancel" ? "canceled" : fmtSize(u.file.size)}</span>
        ${u.state == "up" || u.state == "wait" ? `<button aria-label="Cancel">${I.close}</button>` : ""}
      </div>`).join("")}</div>
      ${queue.length > list.length ? `<div class="umore">and ${queue.length - list.length} more</div>` : ""}`
  })
}
$("#uploads").addEventListener("click", ev => {
  if (ev.target.closest("#uMin")) { $("#uploads").classList.toggle("min"); return drawUploads() }
  if (ev.target.closest("#uX")) {
    for (const u of queue) if (u.state == "wait") u.state = "cancel"
    queue.find(u => u.state == "up")?.xhr.abort()
    if (!busy) { queue.length = 0; drawUploads() }
    return
  }
  const row = ev.target.closest("button") && ev.target.closest("[data-q]")
  if (!row) return
  const u = queue[row.dataset.q]
  if (u.state == "up") u.xhr.abort()
  else u.state = "cancel"
  drawUploads()
})
addEventListener("beforeunload", ev => { if (busy || editor?.dirty()) ev.preventDefault() })

// ---------- arrastar (computador) ----------
// documentos do próprio 911 pra uma estante (todos os marcados juntos), ou arquivos de fora pra enviar
let dropTimer, dragging = null
const clearOver = () => $$(".shelf.over").forEach(x => x.classList.remove("over"))
const shelfAt = ev => tab == "docs" ? ev.target.closest?.("[data-shelf]") : null

$("#list").addEventListener("dragstart", ev => {
  const d = ev.target.closest?.(".doc")
  if (!d) return
  dragging = sel.has(d.dataset.path) ? [...sel] : [d.dataset.path]
  ev.dataTransfer.effectAllowed = "move"
  ev.dataTransfer.setData("text/plain", dragging.map(base).join("\n"))
  if (dragging.length > 1) {
    const ghost = Object.assign(document.createElement("div"), { className: "dragghost", textContent: count(dragging.length) })
    document.body.append(ghost)
    ev.dataTransfer.setDragImage(ghost, 16, 16)
    setTimeout(() => ghost.remove())
  }
})
document.addEventListener("dragend", () => { dragging = null; clearOver() })

document.addEventListener("dragover", ev => {
  const shelf = shelfAt(ev)
  if (dragging) {
    clearOver()
    if (shelf) { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; shelf.classList.add("over") }
    return
  }
  if (!ev.dataTransfer.types.includes("Files")) return
  ev.preventDefault()  // sem isso o navegador abre o arquivo e sai do 911
  clearOver()
  shelf?.classList.add("over")
  $("#dropTo").textContent = shelf ? where(shelf.dataset.shelf) : DIR[tab]
  $("#drop").classList.add("on")
  clearTimeout(dropTimer)
  dropTimer = setTimeout(() => { $("#drop").classList.remove("on"); clearOver() }, 150)
})
document.addEventListener("drop", ev => {
  const shelf = shelfAt(ev)
  clearOver()
  if (dragging) {
    ev.preventDefault()
    if (shelf) moveTo(dragging, shelf.dataset.shelf)
    dragging = null
    return
  }
  if (!ev.dataTransfer.types.includes("Files")) return
  ev.preventDefault()
  $("#drop").classList.remove("on")
  if (!$("#viewer").hidden) return
  enqueue([...ev.dataTransfer.files].map(f => ({ file: f, rel: f.name })), shelf ? join(DOCS, shelf.dataset.shelf) : DIR[tab])
})

// ---------- diálogo e aviso ----------
// select: "base" seleciona o nome sem a extensão (renomear); "all" seleciona tudo
function dialog(heading, text, value, ok, select = "base") {
  const d = $("#dlg"), input = $("#dInput")
  $("#dTitle").textContent = heading
  $("#dText").textContent = text ?? ""
  $("#dText").hidden = !text
  $("#dOk").textContent = ok
  $("#dField").hidden = value == null
  input.value = value ?? ""
  d.returnValue = ""
  d.showModal()
  if (value != null) {
    input.focus()
    const dot = value.lastIndexOf(".")
    input.setSelectionRange(0, select == "base" && dot > 0 ? dot : value.length)
  } else $("#dOk").focus()
  return new Promise(res => d.addEventListener("close", () => res(d.returnValue == "ok" ? input.value.trim() : null), { once: true }))
}
const confirmBox = (heading, text, ok) => dialog(heading, text, null, ok).then(v => v != null)
$("#dInput").addEventListener("keydown", ev => { if (ev.key == "Enter") { ev.preventDefault(); $("#dlg").close("ok") } })

let toastTimer
function toast(msg, { err, action, run } = {}) {
  const t = $("#toast")
  t.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button>${esc(action)}</button>` : "")
  t.className = "show" + (err ? " err" : "")
  if (action) t.querySelector("button").onclick = () => { t.className = ""; run() }
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.className = "", action ? 6000 : err ? 6000 : 3500)
}

// ---------- teclado ----------
// Documents: Ctrl+A marca tudo, Ctrl+C/X/V copia/recorta/cola, Delete apaga, F2 renomeia, Esc desmarca
function docsKey(ev) {
  const mod = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase()
  if (mod && k == "a") { shown.forEach(e => sel.add(e.path)); updateSel() }
  else if (mod && (k == "c" || k == "x") && sel.size && !getSelection().toString()) copySel(k == "x")
  else if (mod && k == "v" && clipboard) paste(activeShelf)
  else if ((ev.key == "Delete" || ev.key == "Backspace") && sel.size) deleteSel()
  else if (ev.key == "F2" && sel.size == 1) renameItem(first())
  else if (ev.key == "Escape" && (sel.size || selecting)) clearSel()
  else if (ev.key == "Escape" && clipboard) { clipboard = null; render() }
  else return false
  ev.preventDefault()
  return true
}
addEventListener("keydown", ev => {
  if ($("#dlg").open) return
  const typing = ev.target.matches("input, textarea, select, [contenteditable]")
  if (!$("#viewer").hidden) {
    // fecha depois do evento: se abrir o "Discard changes?" aqui dentro, o próprio Esc já fecharia o diálogo
    // no editor de texto o Esc é do vim (sair: ":q" ou a seta de voltar)
    if (ev.target.closest(".cm-editor")) return
    if (ev.key == "Escape" && !$(".padwrap")) { ev.preventDefault(); setTimeout(closeViewer) }
    else if (typing || $(".padwrap") || ev.target.matches("video, audio") || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return
    else if (ev.key == "ArrowLeft") step(-1)
    else if (ev.key == "ArrowRight") step(1)
    else if (ev.key == "Enter" && editor?.focus && !ev.target.closest("#viewer")) { ev.preventDefault(); editor.focus() }
    return
  }
  if (!$("#sheet").hidden) { if (ev.key == "Escape") closeSheet(); return }
  if (tab == "docs" && !typing && docsKey(ev)) return
  // Ctrl+F / Cmd+F abre a busca do 911, não a do navegador
  if ((ev.key == "f" && (ev.ctrlKey || ev.metaKey)) || (ev.key == "/" && !typing)) {
    ev.preventDefault()
    $("#q").focus()
    $("#q").select()
  } else if (ev.key == "Escape" && $("#q").value) {
    $("#q").value = ""
    $("#q").blur()
    render()
  }
})

render()
load()
loadStats()
loadJobs()
