export const sampleFeed = {
  id: 'dopame-test-feed',
  title: 'Dopame 测试源',
  url: 'builtin://dopame-test-feed',
  articles: [
    {
      id: 'sample-01', title: '把订阅收进自己的阅读节奏',
      summary: 'RSS 让你从时间线里挑出真正关心的来源。把它们放进分组，读到哪儿就记到哪儿。',
      body: ['RSS 把网站更新变成一份按时间排列的清单。你可以决定订阅什么、什么时候读，以及哪些内容值得留下。', 'Fluent Reader 会把文章、已读状态与收藏状态放在同一个安静的阅读空间里。'],
      date: '2026-12-08T08:10:00.000Z', link: 'https://example.org/reading-rhythm'
    },
    {
      id: 'sample-02', title: '一个好用的阅读器，先把基本动作做好',
      summary: '快速找到文章、记下读到的位置、收藏稍后再看的内容。清楚的基础功能比复杂的设置更重要。',
      body: ['阅读列表让未读文章一眼可见。标为已读后，列表会保留文章，但把状态清楚地区分开。', '收藏适合保存值得回看的文章。搜索可以按标题和摘要查找，分组则帮你整理来源。'],
      date: '2026-12-07T14:25:00.000Z', link: 'https://example.org/reader-basics'
    },
    {
      id: 'sample-03', title: 'Atom 与 RSS：订阅源常见的两种格式',
      summary: '大多数阅读器都能读取 RSS 或 Atom。它们会提供标题、链接、摘要和发布时间等文章信息。',
      body: ['RSS 与 Atom 都是网站发布更新的常见格式。订阅源通常是一个 XML 文件，阅读器定期读取它并整理为文章列表。', '如果某个网站没有明显的 RSS 按钮，可以查看网站帮助页或搜索站点名称加上 RSS。'],
      date: '2026-12-06T09:40:00.000Z', link: 'https://example.org/rss-and-atom'
    },
    {
      id: 'sample-04', title: '离线也能读：把状态留在本机',
      summary: '订阅源暂时不可用时，已经保存的文章和阅读状态仍然可以继续查看。',
      body: ['一个本地阅读空间把已加载的文章、分组和阅读状态保存在当前设备。打开应用时，之前的进度仍然可用。', '联网时可以刷新真实订阅源；离线时则可以继续浏览已经缓存的文章。'],
      date: '2026-12-05T16:05:00.000Z', link: 'https://example.org/offline-reading'
    }
  ]
}
