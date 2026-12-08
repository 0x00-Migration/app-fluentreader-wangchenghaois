import { sampleFeed } from './sample-feed.js'

const STORAGE_KEY = 'fluent-reader.state.v1'
const $ = (selector) => document.querySelector(selector)
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const safeUrl = (value = '') => {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : ''
  } catch { return '' }
}

function freshState() {
  const feed = { id: sampleFeed.id, title: sampleFeed.title, url: sampleFeed.url, groupId: 'inbox', isTest: true }
  return {
    groups: [{ id: 'inbox', name: '未分组' }],
    feeds: [feed],
    articles: sampleFeed.articles.map((article) => ({ ...article, sourceId: feed.id, read: false, starred: false })),
    theme: 'light'
  }
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (saved && Array.isArray(saved.groups) && Array.isArray(saved.feeds) && Array.isArray(saved.articles)) return saved
  } catch {}
  return freshState()
}

let state = loadState()
let currentView = 'all'
let selectedArticleId = state.articles[0]?.id ?? null
let toastTimer

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function showToast(message) {
  const toast = $('#toast')
  toast.textContent = message
  toast.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2300)
}

function getArticles() {
  const query = $('#search').value.trim().toLocaleLowerCase()
  return state.articles.filter((article) => {
    const feed = state.feeds.find((item) => item.id === article.sourceId)
    const haystack = `${article.title} ${article.summary} ${feed?.title ?? ''}`.toLocaleLowerCase()
    if (query && !haystack.includes(query)) return false
    if (currentView === 'unread' && article.read) return false
    if (currentView === 'starred' && !article.starred) return false
    if (currentView.startsWith('feed:') && article.sourceId !== currentView.slice(5)) return false
    if (currentView.startsWith('group:')) {
      const groupId = currentView.slice(6)
      if (feed?.groupId !== groupId) return false
    }
    return true
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

function renderSidebar() {
  const groups = [...state.groups]
  $('#groups').innerHTML = groups.map((group) => {
    const count = state.articles.filter((article) => !article.read && state.feeds.find((feed) => feed.id === article.sourceId)?.groupId === group.id).length
    return `<button class="group-item ${currentView === `group:${group.id}` ? 'selected' : ''}" data-view="group:${escapeHtml(group.id)}" type="button"><span class="group-dot"></span><span>${escapeHtml(group.name)}</span><span class="nav-count">${count || ''}</span></button>`
  }).join('')
  $('#feeds').innerHTML = state.feeds.map((feed) => {
    const unread = state.articles.filter((article) => article.sourceId === feed.id && !article.read).length
    const options = groups.map((group) => `<option value="${escapeHtml(group.id)}" ${group.id === feed.groupId ? 'selected' : ''}>${escapeHtml(group.name)}</option>`).join('')
    return `<div class="feed-item ${currentView === `feed:${feed.id}` ? 'selected' : ''}" data-feed-row="${escapeHtml(feed.id)}">
      <span class="feed-icon" aria-hidden="true">${feed.isTest ? '✳' : '◉'}</span><button class="feed-title" data-view="feed:${escapeHtml(feed.id)}" type="button">${escapeHtml(feed.title)}</button>
      <span class="feed-unread">${unread || ''}</span><label class="sr-only" for="move-${escapeHtml(feed.id)}">移动 ${escapeHtml(feed.title)} 到分组</label>
      <select id="move-${escapeHtml(feed.id)}" class="feed-move" data-move-feed="${escapeHtml(feed.id)}" aria-label="移动 ${escapeHtml(feed.title)} 到分组" title="移动到分组">${options}</select>
    </div>`
  }).join('')
  $('#all-count').textContent = String(state.articles.length)
  $('#unread-count').textContent = String(state.articles.filter((article) => !article.read).length)
  $('#starred-count').textContent = String(state.articles.filter((article) => article.starred).length)
  $('#feed-group').innerHTML = groups.map((group) => `<option value="${escapeHtml(group.id)}">${escapeHtml(group.name)}</option>`).join('')
}

function viewTitle() {
  if (currentView === 'unread') return ['阅读状态', '未读']
  if (currentView === 'starred') return ['稍后阅读', '收藏']
  if (currentView.startsWith('feed:')) {
    const feed = state.feeds.find((item) => item.id === currentView.slice(5))
    return ['订阅源', feed?.title ?? '订阅源']
  }
  if (currentView.startsWith('group:')) {
    const group = state.groups.find((item) => item.id === currentView.slice(6))
    return ['订阅分组', group?.name ?? '分组']
  }
  return ['阅读空间', '全部文章']
}

function renderList() {
  const articles = getArticles()
  if (!articles.some((article) => article.id === selectedArticleId)) selectedArticleId = articles[0]?.id ?? null
  const [eyebrow, title] = viewTitle()
  $('#list-eyebrow').textContent = eyebrow
  $('#list-title').textContent = title
  $('#article-list').innerHTML = articles.map((article) => {
    const feed = state.feeds.find((item) => item.id === article.sourceId)
    const date = new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric' }).format(new Date(article.date))
    return `<button class="article-row ${article.read ? 'read' : ''} ${selectedArticleId === article.id ? 'active' : ''}" data-article="${escapeHtml(article.id)}" type="button">
      ${article.read ? '' : '<span class="unread-dot"></span>'}
      <span class="article-meta"><span class="source-name">${escapeHtml(feed?.title ?? '订阅源')}</span><span class="meta-dot">·</span><span>${date}</span></span>
      <h3>${escapeHtml(article.title)}</h3><p>${escapeHtml(article.summary)}</p><span class="row-star ${article.starred ? 'on' : ''}" aria-hidden="true">${article.starred ? '★' : ''}</span>
    </button>`
  }).join('')
  $('#empty-list').classList.toggle('hidden', articles.length > 0)
  $('#article-list').classList.toggle('hidden', articles.length === 0)
}

function renderReader() {
  const article = state.articles.find((item) => item.id === selectedArticleId)
  const welcome = $('#reader-empty')
  const content = $('#reader-content')
  if (!article) {
    welcome.classList.remove('hidden')
    content.classList.add('hidden')
    return
  }
  const feed = state.feeds.find((item) => item.id === article.sourceId)
  const link = safeUrl(article.link)
  const date = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(article.date))
  const paragraphs = (article.body?.length ? article.body : [article.summary]).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')
  welcome.classList.add('hidden')
  content.classList.remove('hidden')
  content.innerHTML = `<div class="reader-toolbar"><button class="reader-action mobile-back" data-action="back" type="button">← 返回列表</button><span>${escapeHtml(feed?.title ?? '订阅源')}</span><div class="reader-actions">
      <button class="reader-action ${article.read ? '' : 'active'}" data-action="read" type="button">${article.read ? '标为未读' : '标为已读'}</button>
      <button class="reader-action ${article.starred ? 'active' : ''}" data-action="star" type="button">${article.starred ? '★ 已收藏' : '☆ 收藏'}</button>
    </div></div>
    <h2 class="reader-title">${escapeHtml(article.title)}</h2>
    <div class="reader-byline"><span>${escapeHtml(feed?.title ?? '订阅源')}</span><span>·</span><time>${date}</time></div>
    <div class="reader-body">${paragraphs}</div>
    ${link ? `<a class="reader-source-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">在原网站阅读 ↗</a>` : ''}`
}

function render() {
  document.body.dataset.theme = state.theme ?? 'light'
  renderSidebar()
  renderList()
  renderReader()
  document.querySelectorAll('[data-view]').forEach((button) => button.classList.toggle('selected', button.dataset.view === currentView))
}

function addTestFeed() {
  let feed = state.feeds.find((item) => item.id === sampleFeed.id)
  if (!feed) {
    feed = { id: sampleFeed.id, title: sampleFeed.title, url: sampleFeed.url, groupId: state.groups[0]?.id ?? 'inbox', isTest: true }
    state.feeds.push(feed)
    const existing = new Set(state.articles.map((article) => article.id))
    state.articles.push(...sampleFeed.articles.filter((article) => !existing.has(article.id)).map((article) => ({ ...article, sourceId: feed.id, read: false, starred: false })))
  }
  currentView = `feed:${feed.id}`
  selectedArticleId = state.articles.find((article) => article.sourceId === feed.id)?.id ?? null
  save()
  render()
  showToast('测试源已添加，文章已载入')
}

function parseFeed(xmlText, feedUrl) {
  const documentXml = new DOMParser().parseFromString(xmlText, 'application/xml')
  if (documentXml.querySelector('parsererror')) throw new Error('无法读取这个 RSS / Atom 文件')
  const atomEntries = [...documentXml.querySelectorAll('feed > entry')]
  const rssItems = [...documentXml.querySelectorAll('channel > item')]
  const entries = atomEntries.length ? atomEntries : rssItems
  const title = documentXml.querySelector('channel > title, feed > title')?.textContent?.trim() || new URL(feedUrl).hostname
  const articles = entries.map((entry, index) => {
    const linkNode = entry.querySelector('link')
    const link = linkNode?.getAttribute('href') || linkNode?.textContent?.trim() || ''
    const content = entry.querySelector('description, summary, content')?.textContent?.trim() || ''
    const titleText = entry.querySelector('title')?.textContent?.trim() || `未命名文章 ${index + 1}`
    const dateText = entry.querySelector('pubDate, published, updated')?.textContent?.trim() || new Date().toISOString()
    const key = entry.querySelector('guid, id')?.textContent?.trim() || link || `${titleText}-${dateText}`
    const summary = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 420)
    return { id: `${feedUrl}:${key}`, title: titleText, summary, body: [summary || '这篇文章没有提供摘要。'], date: Number.isNaN(Date.parse(dateText)) ? new Date().toISOString() : new Date(dateText).toISOString(), link }
  }).filter((article) => article.title)
  if (!articles.length) throw new Error('这个订阅源里没有找到文章')
  return { title, articles }
}

async function addFeed(url, groupId) {
  const normalized = safeUrl(url)
  if (!normalized) throw new Error('请输入 http 或 https 开头的公开订阅地址')
  if (state.feeds.some((feed) => feed.url === normalized)) throw new Error('这个订阅源已经添加过了')
  const response = await fetch(`/api/feed?url=${encodeURIComponent(normalized)}`)
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || `读取订阅源失败（${response.status}）`)
  const parsed = parseFeed(payload.xml, normalized)
  const id = `feed-${crypto.randomUUID()}`
  const feed = { id, title: parsed.title, url: normalized, groupId: groupId || state.groups[0]?.id || 'inbox' }
  state.feeds.push(feed)
  state.articles.push(...parsed.articles.map((article) => ({ ...article, sourceId: id, read: false, starred: false })))
  currentView = `feed:${id}`
  selectedArticleId = state.articles.find((article) => article.sourceId === id)?.id ?? null
  save()
  render()
}

document.addEventListener('click', async (event) => {
  const viewButton = event.target.closest('[data-view]')
  if (viewButton) {
    currentView = viewButton.dataset.view
    selectedArticleId = getArticles()[0]?.id ?? null
    render()
    return
  }
  const articleRow = event.target.closest('[data-article]')
  if (articleRow) {
    selectedArticleId = articleRow.dataset.article
    const article = state.articles.find((item) => item.id === selectedArticleId)
    if (article) article.read = true
    save()
    if (window.matchMedia('(max-width: 720px)').matches) document.body.classList.add('mobile-reading')
    render()
    return
  }
  const action = event.target.closest('[data-action]')?.dataset.action
  if (action === 'back') { document.body.classList.remove('mobile-reading'); return }
  if (action === 'read' || action === 'star') {
    const article = state.articles.find((item) => item.id === selectedArticleId)
    if (!article) return
    if (action === 'read') article.read = !article.read
    else article.starred = !article.starred
    save()
    render()
    return
  }
  if (event.target.closest('#add-feed')) {
    $('#feed-error').textContent = ''
    $('#feed-dialog').showModal()
    return
  }
  if (event.target.closest('#add-test-feed, #empty-add-test, #welcome-add-test')) { addTestFeed(); return }
  if (event.target.closest('#add-group')) {
    const name = prompt('给新分组起个名字')?.trim()
    if (!name) return
    if (state.groups.some((group) => group.name.toLocaleLowerCase() === name.toLocaleLowerCase())) { showToast('这个分组已经存在'); return }
    state.groups.push({ id: `group-${crypto.randomUUID()}`, name })
    save()
    render()
    showToast(`已创建分组：${name}`)
    return
  }
  if (event.target.closest('#theme-toggle')) {
    state.theme = state.theme === 'dark' ? 'light' : 'dark'
    save()
    render()
  }
})

document.addEventListener('change', (event) => {
  const feedId = event.target.dataset.moveFeed
  if (!feedId) return
  const feed = state.feeds.find((item) => item.id === feedId)
  if (!feed) return
  feed.groupId = event.target.value
  save()
  render()
  showToast('订阅源已移动到新分组')
})

$('#search').addEventListener('input', render)
$('#feed-cancel').addEventListener('click', () => $('#feed-dialog').close())
$('#feed-form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const button = $('#feed-submit')
  button.disabled = true
  button.textContent = '正在读取…'
  $('#feed-error').textContent = ''
  try {
    await addFeed($('#feed-url').value.trim(), $('#feed-group').value)
    $('#feed-dialog').close()
    $('#feed-url').value = ''
    showToast('订阅源已添加')
  } catch (error) {
    $('#feed-error').textContent = error.message || '添加订阅源失败'
  } finally {
    button.disabled = false
    button.textContent = '订阅源'
  }
})
$('#refresh-feed').addEventListener('click', () => showToast('内置测试源已在本地保存；外部订阅可重新添加以刷新文章'))
$('#search').addEventListener('keydown', (event) => { if (event.key === 'Escape') { event.target.value = ''; render() } })
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#search').focus() }
})

save()
render()
