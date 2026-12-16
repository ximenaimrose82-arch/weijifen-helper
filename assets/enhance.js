/* 微积分助手 · 前端增强层（2026-12-17）：公式卡片 / 搜索 / 收藏 / 复制 / 例题展开
   独立于 assets/app.js，不改原解题、识别、历史逻辑。 */
(function () {
  var FORMULAS = [
    { id:'pow-d', tag:'导数', name:'幂函数求导', tex:"\\frac{d}{dx}x^{n}=nx^{n-1}", ex:'例：(x³)′ = 3x²；(√x)′ = 1/(2√x)。' },
    { id:'chain', tag:'导数', name:'链式法则', tex:"\\frac{d}{dx}f(g(x))=f'(g(x))\\cdot g'(x)", ex:'例：(sin x²)′ = cos x² · 2x。' },
    { id:'prod', tag:'导数', name:'乘积法则', tex:"(uv)'=u'v+uv'", ex:'例：(x·eˣ)′ = eˣ + x·eˣ = eˣ(x+1)。' },
    { id:'quot', tag:'导数', name:'商法则', tex:"\\left(\\frac{u}{v}\\right)'=\\frac{u'v-uv'}{v^{2}}", ex:'例：(x/(x+1))′ = 1/(x+1)²。' },
    { id:'lim-sin', tag:'极限', name:'重要极限 sin x / x', tex:"\\lim_{x\\to 0}\\frac{\\sin x}{x}=1", ex:'例：lim(x→0) sin3x/x = 3·lim sin3x/(3x) = 3。' },
    { id:'lim-e', tag:'极限', name:'重要极限 e', tex:"\\lim_{x\\to\\infty}\\left(1+\\frac{1}{x}\\right)^{x}=e", ex:'例：lim(x→∞)(1+2/x)ˣ = e²。' },
    { id:'lhopital', tag:'极限', name:'洛必达法则', tex:"\\lim\\frac{f(x)}{g(x)}=\\lim\\frac{f'(x)}{g'(x)}\\;(0/0\\text{ 或 }\\infty/\\infty)", ex:'适用 0/0 或 ∞/∞ 型。例：lim(x→0)(eˣ−1)/x = lim eˣ/1 = 1。' },
    { id:'pow-i', tag:'积分', name:'幂函数积分', tex:"\\int x^{n}dx=\\frac{x^{n+1}}{n+1}+C\\;(n\\neq -1)", ex:'n≠−1。例：∫x²dx = x³/3 + C；∫dx/x = ln|x| + C。' },
    { id:'parts', tag:'积分', name:'分部积分', tex:"\\int u\\,dv=uv-\\int v\\,du", ex:'例：∫x·eˣdx = x·eˣ − ∫eˣdx = eˣ(x−1) + C。选 u 记 LIATE。' },
    { id:'subst', tag:'积分', name:'换元积分', tex:"\\int f(g(x))g'(x)dx=\\int f(u)du\\;(u=g(x))", ex:'令 u=g(x)。例：∫2x·cos(x²)dx，令 u=x²，得 sin(x²)+C。' },
    { id:'ftc', tag:'积分', name:'牛顿—莱布尼茨公式', tex:"\\int_{a}^{b}f(x)dx=F(b)-F(a)", ex:'例：∫₀¹x²dx = 1/3 − 0 = 1/3，其中 F(x)=x³/3。' },
    { id:'taylor', tag:'级数', name:'泰勒展开（eˣ）', tex:"e^{x}=1+x+\\frac{x^{2}}{2!}+\\frac{x^{3}}{3!}+\\cdots", ex:'sin x = x − x³/3! + x⁵/5! − …；cos x = 1 − x²/2! + x⁴/4! − …' }
  ];
  var grid = document.getElementById('formulaGrid');
  if (!grid) return;
  var search = document.getElementById('formulaSearch');
  var favBtn = document.getElementById('favOnly');
  var empty = document.getElementById('formulaEmpty');
  var favOnly = false;
  function loadFavs(){ try { return JSON.parse(localStorage.getItem('calc_favs')||'[]'); } catch(e){ return []; } }
  function saveFavs(f){ localStorage.setItem('calc_favs', JSON.stringify(f)); }

  function render(){
    var kw = (search.value||'').trim().toLowerCase();
    var favs = loadFavs();
    var list = FORMULAS.filter(function(f){
      if (favOnly && favs.indexOf(f.id) < 0) return false;
      if (!kw) return true;
      return (f.name+' '+f.tag+' '+f.tex).toLowerCase().indexOf(kw) >= 0;
    });
    empty.classList.toggle('hidden', list.length > 0);
    grid.innerHTML = list.map(function(f){
      var faved = favs.indexOf(f.id) >= 0;
      return '<article class="fcard" data-id="'+f.id+'">'
        + '<div class="fcard-top"><h3>'+f.name+'</h3><span class="tag">'+f.tag+'</span></div>'
        + '<div class="tex" data-tex="'+f.tex.replace(/"/g,'&quot;')+'"></div>'
        + '<details><summary>例题</summary><p>'+f.ex+'</p></details>'
        + '<div class="acts"><button type="button" data-act="copy">复制 LaTeX</button>'
        + '<button type="button" data-act="fav" class="'+(faved?'faved':'')+'">'+(faved?'★ 已收藏':'☆ 收藏')+'</button></div>'
        + '</article>';
    }).join('');
    grid.querySelectorAll('.tex').forEach(function(el){
      try { katex.render(el.getAttribute('data-tex'), el, { throwOnError:false, displayMode:true }); }
      catch(e){ el.textContent = el.getAttribute('data-tex'); }
    });
  }
  grid.addEventListener('click', function(e){
    var btn = e.target.closest('button[data-act]'); if (!btn) return;
    var card = btn.closest('.fcard');
    var f = FORMULAS.find(function(x){ return x.id === card.dataset.id; });
    if (btn.dataset.act === 'copy') {
      var done = function(){ btn.textContent='已复制'; setTimeout(render,1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(f.tex).then(done, done); else done();
    } else {
      var favs = loadFavs(); var i = favs.indexOf(f.id);
      if (i >= 0) favs.splice(i,1); else favs.push(f.id);
      saveFavs(favs); render();
    }
  });
  search.addEventListener('input', render);
  favBtn.addEventListener('click', function(){
    favOnly = !favOnly; favBtn.setAttribute('aria-pressed', String(favOnly)); render();
  });
  render();
})();
