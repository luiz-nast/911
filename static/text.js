// editor de texto: CodeMirror com vim (liga/desliga no topo). Abre qualquer arquivo que seja texto, com qualquer extensão
import { Compartment, defaultKeymap, drawSelection, EditorState, EditorView, highlightActiveLine, history, historyKeymap,
  indentWithTab, keymap, lineNumbers, search, searchKeymap, vim, Vim } from "/static/vendor/codemirror.min.js"

const LIMIT = 2 ** 21, HEAD = 2 ** 19  // acima de 2 MB mostra só o começo, sem editar
let current  // o editor aberto, pros comandos do vim
Vim.defineEx("write", "w", () => current.save())
Vim.defineEx("quit", "q", (_, p) => setTimeout(current.close, 0, p.argString?.startsWith("!")))  // depois do comando: o vim ainda usa o editor
for (const [name, short] of [["wq", "wq"], ["xit", "x"]]) Vim.defineEx(name, short, async () => await current.save() && current.close())

// null = binário. Arquivo velho do Windows (UTF-16 ou ANSI) abre certo e é salvo em UTF-8 com BOM, que o Windows entende
function decode(b, partial) {
  const utf16 = { "255,254": "utf-16le", "254,255": "utf-16be" }[b.slice(0, 2)]
  let text, bom = b.slice(0, 3) == "239,187,191"
  try { text = new TextDecoder(utf16 || "utf-8", { fatal: true }).decode(b, { stream: partial }) }
  catch { text = new TextDecoder("windows-1252").decode(b); bom = true }
  return /[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(text) ? null : { text, bom: bom || !!utf16, eol: text.includes("\r\n") ? "\r\n" : "\n" }
}

// null: não é texto (ou a pessoa já passou pro próximo arquivo)
export async function openText(body, tools, { url, size, save, close, alive, signal }) {
  const partial = size > LIMIT
  const r = await fetch(url, { signal, cache: "no-cache", headers: partial ? { Range: `bytes=0-${HEAD - 1}` } : {} })
  if (!r.ok) throw new Error(r.status)
  const file = decode(new Uint8Array(await r.arrayBuffer()), partial)
  if (!file || !alive()) return null

  let vimOn = true, saving = false, clean
  try { vimOn = localStorage.getItem("911.vim") != "off" } catch {}
  const mode = new Compartment(), modeExt = () => vimOn ? vim({ status: true }) : keymap.of([{ key: "Escape", run: v => (v.contentDOM.blur(), true) }])
  tools.innerHTML = `<div class="tbar"><button data-tool="vim" title="Vim mode">Vim</button>
    <span class="note">${partial ? "Large file: showing the beginning, read-only" : ""}</span><span class="tsp"></span><button class="go" disabled>Save</button></div>`
  tools.hidden = false
  const [vimBtn, saveBtn] = tools.querySelectorAll("button")
  const dirty = () => !view.state.doc.eq(clean)
  const touch = () => { saveBtn.disabled = saving || !dirty(); vimBtn.classList.toggle("on", vimOn); vimBtn.ariaPressed = vimOn }

  async function write() {
    if (partial || saving) return false
    const doc = view.state.doc
    saving = true
    touch()
    try {
      await save((file.bom ? "\ufeff" : "") + doc.toString().replaceAll("\n", file.eol))
      clean = doc  // o que foi digitado enquanto salvava continua contando como não salvo
      return true
    } catch { return false } finally { saving = false; touch() }
  }

  const view = new EditorView({
    parent: body,
    state: EditorState.create({ doc: file.text, extensions: [
      mode.of(modeExt()), lineNumbers(), history(), drawSelection(), highlightActiveLine(), search({ top: true }),
      EditorView.lineWrapping, EditorView.theme({}, { dark: true }), EditorState.readOnly.of(partial),
      keymap.of([{ key: "Mod-s", run: () => (write(), true) }, ...defaultKeymap, ...historyKeymap, ...searchKeymap, indentWithTab]),
      EditorView.updateListener.of(u => u.docChanged && touch()),
    ] }),
  })
  clean = view.state.doc
  current = { save: write, close }
  touch()
  saveBtn.onclick = write
  vimBtn.onclick = () => {
    vimOn = !vimOn
    try { localStorage.setItem("911.vim", vimOn ? "on" : "off") } catch {}
    view.dispatch({ effects: mode.reconfigure(modeExt()) })
    touch()
    view.focus()
  }
  return { dirty, saving: () => saving, focus: () => view.focus(), destroy() { view.destroy(); tools.innerHTML = ""; tools.hidden = true } }
}
