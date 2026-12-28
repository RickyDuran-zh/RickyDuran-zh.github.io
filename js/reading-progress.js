(() => {
  'use strict';
  const article = document.querySelector('.post-content .markdown-body');
  const rail = document.querySelector('.reader-rail');
  if (!article || !rail) return;
  const body = document.body;
  const toc = rail.querySelector('#chapters');
  const progress = rail.querySelector('output');
  const bar = document.createElement('div');
  bar.id = 'reading-progress';
  body.prepend(bar);
  const storage = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k,v) { try { localStorage.setItem(k,v); } catch { /* Private browsing */ } }
  };
  const positionKey = 'rd-position:' + location.pathname;
  const saved = Number(storage.get(positionKey));
  const headings = [...article.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => h.id);
  const stack = [];
  const links = headings.map(h => {
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(h.id);
    link.textContent = h.textContent.trim();
    while (stack.length && stack.at(-1).level >= h.tagName) stack.pop();
    const row = document.createElement('div');
    row.className = 'chapter';
    row.append(link);
    const parent = stack.at(-1);
    if (parent && !parent.children) {
      const fold = document.createElement('button');
      fold.type = 'button';
      fold.setAttribute('aria-label','展开或折叠 ' + parent.link.textContent);
      fold.setAttribute('aria-expanded','true');
      fold.textContent = '›';
      parent.children = document.createElement('div');
      parent.row.prepend(fold);
      parent.row.append(parent.children);
      fold.onclick = () => {
        parent.children.hidden = !parent.children.hidden;
        fold.setAttribute('aria-expanded', String(!parent.children.hidden));
      };
    }
    (parent?.children || toc).append(row);
    stack.push({ level:h.tagName, row, link });
    return link;
  });
  if (!links.length) rail.querySelector('.rail-heading').firstChild.textContent = '阅读进度';
  const menu = document.createElement('button');
  menu.id = 'reader-menu';
  menu.textContent = '目录';
  menu.setAttribute('aria-expanded','false');
  menu.setAttribute('aria-controls','chapters');
  body.append(menu);
  function panel(open) {
    body.classList.toggle('show-rail',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.textContent = open ? '关闭' : body.classList.contains('focused') || !links.length ? '阅读设置' : '目录';
  }
  document.addEventListener('click', e => {
    if (e.target === menu) panel(!body.classList.contains('show-rail'));
    else if (!rail.contains(e.target) || e.target.closest('.chapter a')) panel(false);
  });
  const font = rail.querySelector('[data-reader="font"]');
  const fontKey = body.classList.contains('diary') ? 'rd-diary' : 'rd-notes';
  let size = Math.max(15,Math.min(23,Number(storage.get('rd-size')) || 17));
  function typography(hand) {
    body.classList.toggle('handwritten', hand);
    font.setAttribute('aria-pressed',String(hand));
    article.style.setProperty('--reading-size', size + 'px');
  }
  typography(storage.get(fontKey) === null ? body.classList.contains('diary') : storage.get(fontKey) === 'true');
  rail.addEventListener('click', e => {
    const action = e.target.dataset.reader;
    if (!action) return;
    if (action === 'focus') {
      const active = body.classList.toggle('focused');
      e.target.setAttribute('aria-pressed',String(active));
      e.target.textContent = active ? '退出专注' : '专注阅读';
      panel(false);
      return;
    }
    if (action === 'larger') size = Math.min(23,size+1);
    if (action === 'smaller') size = Math.max(15,size-1);
    typography(body.classList.contains('handwritten') !== (action === 'font'));
    storage.set('rd-size',size);
    storage.set(fontKey,body.classList.contains('handwritten'));
  });

  // Use the highlighted code node only. The table also contains line numbers.
  article.querySelectorAll('figure.highlight, .code-wrapper').forEach(box => {
    const code = box.querySelector('pre code');
    if (!code || box.querySelector('.code-actions')) return;
    const tools = document.createElement('div');
    tools.className = 'code-actions';
    const label = document.createElement('span');
    label.textContent = (code.classList[1] || box.classList[1] || 'text').toUpperCase();
    tools.append(label);
    function action(title, handler) {
      const btn = document.createElement('button');
      btn.textContent = title;
      btn.type = 'button';
      btn.onclick = () => handler(btn);
      tools.append(btn);
    }
    action('换行', btn => {
      const wrap = box.classList.toggle('wrap-code');
      btn.textContent = wrap ? '不换行' : '换行';
    });
    action('放大', btn => {
      const big = box.classList.toggle('large-code');
      body.classList.toggle('code-open',big);
      btn.textContent = big ? '还原' : '放大';
      if (big) box.scrollTop = 0;
    });
    action('复制', async btn => {
      const copy = code.cloneNode(true);
      copy.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
      try {
        await navigator.clipboard.writeText(copy.textContent);
        btn.textContent = '已复制';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        btn.textContent = '已选中';
      }
      setTimeout(() => btn.textContent = '复制',1600);
    });
    const viewport = document.createElement('div');
    viewport.className = 'code-window';
    viewport.tabIndex = 0;
    viewport.append(...box.childNodes);
    box.append(tools,viewport);
    if (code.querySelectorAll('br').length >= 40) {
      box.classList.add('folded');
      const more = document.createElement('button');
      more.className = 'expand-code';
      more.textContent = '展开完整代码 ↓';
      more.onclick = () => {
        const folded = box.classList.toggle('folded');
        more.textContent = folded ? '展开完整代码 ↓' : '收起代码 ↑';
        if (folded) box.scrollIntoView({block:'start'});
      };
      box.append(more);
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      panel(false);
      const large = article.querySelector('.large-code');
      if (large) large.querySelector('.code-actions button:nth-of-type(2)').click();
      else if (body.classList.contains('focused')) rail.querySelector('[data-reader="focus"]').click();
    }
  });
  if (!location.hash && saved > .035 && saved < .97 && scrollY < 50) {
    const resume = document.createElement('button');
    resume.className = 'resume';
    resume.textContent = '继续阅读 · ' + Math.round(saved * 100) + '%';
    resume.onclick = () => {
      scrollTo(0,scrollY + article.getBoundingClientRect().top + saved * (article.offsetHeight-innerHeight));
      resume.remove();
    };
    document.querySelector('.story-meta').append(resume);
  }
  let offsets = [], current = -1, ratio = 0, pending = false;
  function update() {
    pending = false;
    const rect = article.getBoundingClientRect();
    ratio = Math.min(1,Math.max(0,-rect.top / Math.max(1,rect.height-innerHeight)));
    bar.style.transform = 'scaleX(' + ratio + ')';
    progress.textContent = Math.round(ratio*100) + '%';
    let index = 0;
    while (index+1 < offsets.length && offsets[index+1] <= 100 - rect.top) index++;
    if (current === index || !links.length) return;
    links[current]?.removeAttribute('aria-current');
    current = index;
    const active = links[index];
    active.setAttribute('aria-current','location');
    const y = active.getBoundingClientRect().top - toc.getBoundingClientRect().top;
    if (y < 0 || y > toc.clientHeight - 50) toc.scrollTop += y - toc.clientHeight/3;
  }
  function measure() {
    const top = article.getBoundingClientRect().top;
    offsets = headings.map(h => h.getBoundingClientRect().top - top);
    update();
  }
  measure();
  if (window.ResizeObserver) new ResizeObserver(measure).observe(article);
  window.addEventListener('scroll', () => {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }, {passive:true});
  window.addEventListener('pagehide', () => {
    if (ratio > 0) storage.set(positionKey,ratio);
  });
})();
