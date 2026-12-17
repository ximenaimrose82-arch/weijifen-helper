/* 微积分助手 100x：公式库 / 图像 / 步骤 / 错题 / 复习 / PWA（独立增强层，不改 app.js 解题逻辑） */
(function(){
"use strict";
var F=[
["基础","入门","函数复合","(f\\circ g)(x)=f(g(x))","先算内层 g(x)，再代入 f。定义域须使 g(x) 落入 f 的定义域。"],
["基础","入门","反函数","f(f^{-1}(x))=x,\\quad f^{-1}(f(x))=x","单调函数在相应区间上存在反函数；图像关于 y=x 对称。"],
["基础","入门","指数与对数","a^{\\log_a x}=x\\;(x>0),\\quad \\log_a(xy)=\\log_a x+\\log_a y","对数真数必须为正；ln 是以 e 为底。"],
["基础","进阶","三角恒等式","\\sin^2x+\\cos^2x=1,\\quad \\tan x=\\frac{\\sin x}{\\cos x}","倍角：sin2x=2sinxcosx，cos2x=cos²x−sin²x。"],
["极限","入门","极限的直观定义","\\lim_{x\\to a}f(x)=L","x 趋近 a 时 f(x) 趋近 L；与 f(a) 是否存在无关。"],
["极限","入门","重要极限一","\\lim_{x\\to0}\\frac{\\sin x}{x}=1","例：lim sin3x/x=3。角度须用弧度。"],
["极限","入门","重要极限二","\\lim_{x\\to\\infty}\\left(1+\\frac1x\\right)^x=e","例：lim(1+2/x)^x=e²。"],
["极限","进阶","夹逼定理","g(x)\\le f(x)\\le h(x),\\ \\lim g=\\lim h=L\\Rightarrow \\lim f=L","适合含 sin、cos 的有界因子乘无穷小。"],
["极限","进阶","洛必达法则","\\lim\\frac{f(x)}{g(x)}=\\lim\\frac{f'(x)}{g'(x)}","仅 0/0 或 ∞/∞ 型且条件满足；先化简常更快。"],
["极限","进阶","等价无穷小","\\sin x\\sim x,\\ \\ln(1+x)\\sim x,\\ e^x-1\\sim x\\;(x\\to0)","乘除可替换，加减慎用。还有 1−cosx∼x²/2。"],
["极限","专业","ε-δ 定义","\\forall\\varepsilon>0,\\exists\\delta>0:0<|x-a|<\\delta\\Rightarrow |f(x)-L|<\\varepsilon","数学分析的严格定义；证明时由 |f(x)−L| 反推 δ。"],
["极限","专业","连续与间断","\\lim_{x\\to a}f(x)=f(a)","可去、跳跃、无穷、振荡是常见间断类型。"],
["导数","入门","导数定义","f'(a)=\\lim_{h\\to0}\\frac{f(a+h)-f(a)}h","几何意义是切线斜率；物理意义是瞬时变化率。"],
["导数","入门","幂函数求导","\\frac d{dx}x^n=nx^{n-1}","例：(x³)′=3x²，(√x)′=1/(2√x)（x>0）。"],
["导数","入门","基本初等导数","(e^x)'=e^x,\\ (\\ln x)'=\\frac1x,\\ (\\sin x)'=\\cos x,\\ (\\cos x)'=-\\sin x","ln x 要求 x>0；ln|x| 的导数也是 1/x（x≠0）。"],
["导数","入门","四则运算法则","(uv)'=u'v+uv',\\quad \\left(\\frac uv\\right)'=\\frac{u'v-uv'}{v^2}","商法则分母 v≠0。"],
["导数","进阶","链式法则","\\frac d{dx}f(g(x))=f'(g(x))g'(x)","由外到内逐层求导，内层导数不能漏。"],
["导数","进阶","隐函数求导","F(x,y)=0\\Rightarrow \\frac{dy}{dx}=-\\frac{F_x}{F_y}\\;(F_y\\ne0)","例：x²+y²=1 得 y′=−x/y。"],
["导数","进阶","参数方程求导","\\frac{dy}{dx}=\\frac{dy/dt}{dx/dt},\\quad \\frac{d^2y}{dx^2}=\\frac{d}{dt}(dy/dx)\\big/(dx/dt)","二阶导数最易错：还要再除 dx/dt。"],
["导数","进阶","微分与线性近似","dy=f'(x)dx,\\quad f(a+h)\\approx f(a)+f'(a)h","h 小时近似好；误差约为 f″(ξ)h²/2。"],
["导数","专业","罗尔与拉格朗日中值定理","f'(c)=\\frac{f(b)-f(a)}{b-a}","要求 [a,b] 连续、(a,b) 可导；罗尔是 f(a)=f(b) 的特例。"],
["导数","专业","泰勒公式（余项）","f(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(a)}{k!}(x-a)^k+R_n(x)","拉格朗日余项 R_n=f⁽ⁿ⁺¹⁾(ξ)(x−a)ⁿ⁺¹/(n+1)!。"],
["积分","入门","不定积分","\\int f(x)dx=F(x)+C,\\quad F'(x)=f(x)","求完务必求导回代检验；别漏 +C。"],
["积分","入门","幂函数积分","\\int x^n dx=\\frac{x^{n+1}}{n+1}+C\\;(n\\ne-1)","n=−1 时 ∫dx/x=ln|x|+C。"],
["积分","入门","基本积分表","\\int e^xdx=e^x+C,\\ \\int\\sin xdx=-\\cos x+C,\\ \\int\\frac{dx}{1+x^2}=\\arctan x+C","还有 ∫sec²x dx=tanx+C。"],
["积分","进阶","换元积分","\\int f(g(x))g'(x)dx=\\int f(u)du\\;(u=g(x))","关键是凑出 g′(x)dx；定积分换元要换限。"],
["积分","进阶","分部积分","\\int u\\,dv=uv-\\int v\\,du","选 u 记 LIATE：对数、反三角、代数、三角、指数。"],
["积分","进阶","牛顿—莱布尼茨公式","\\int_a^b f(x)dx=F(b)-F(a)","f 在 [a,b] 上连续、F 是原函数时成立。"],
["积分","进阶","定积分换元与分部","\\int_a^b f(g(x))g'(x)dx=\\int_{g(a)}^{g(b)}f(u)du","换元换限后不必回代；分部要代上下限。"],
["积分","进阶","面积与体积","A=\\int_a^b|f(x)-g(x)|dx,\\quad V=\\pi\\int_a^b [f(x)]^2dx","面积取绝对值；旋转体先画图定半径。"],
["积分","专业","反常积分","\\int_a^{\\infty}f(x)dx=\\lim_{b\\to\\infty}\\int_a^b f(x)dx","p 积分 ∫₁^∞dx/x^p 在 p>1 收敛。"],
["积分","专业","变上限积分求导","\\frac d{dx}\\int_{a(x)}^{b(x)}f(t)dt=f(b(x))b'(x)-f(a(x))a'(x)","上限代入乘上限导数，下限代入乘下限导数再相减。"],
["级数","进阶","等比级数","\\sum_{n=0}^{\\infty}ar^n=\\frac a{1-r}\\;(|r|<1)","|r|≥1（a≠0）发散。"],
["级数","进阶","p 级数","\\sum_{n=1}^{\\infty}\\frac1{n^p}\\text{ 收敛}\\iff p>1","调和级数 p=1 发散。"],
["级数","进阶","比值判别法","\\lim\\left|\\frac{a_{n+1}}{a_n}\\right|=L<1\\Rightarrow\\text{绝对收敛}","L>1 发散；L=1 无结论。适合阶乘、指数。"],
["级数","进阶","根值判别法","\\lim\\sqrt[n]{|a_n|}=L<1\\Rightarrow\\text{绝对收敛}","适合 n 次幂结构；L=1 无结论。"],
["级数","进阶","交错级数（莱布尼茨）","a_n\\downarrow0\\Rightarrow\\sum(-1)^{n-1}a_n\\text{ 收敛}","须单调递减且趋于 0；误差不超过首个舍去项。"],
["级数","专业","幂级数收敛半径","\\frac1R=\\limsup\\sqrt[n]{|a_n|}","端点须单独判敛；区间内可逐项求导积分。"],
["级数","专业","泰勒级数","e^x=\\sum\\frac{x^n}{n!},\\ \\sin x=\\sum(-1)^n\\frac{x^{2n+1}}{(2n+1)!},\\ \\cos x=\\sum(-1)^n\\frac{x^{2n}}{(2n)!}","三者对一切实数 x 成立。"],
["级数","专业","傅里叶级数","f(x)\\sim\\frac{a_0}2+\\sum(a_n\\cos nx+b_n\\sin nx)","周期 2π；系数由正交性积分求得，收敛需条件。"],
["多元","进阶","偏导数","f_x=\\lim_{h\\to0}\\frac{f(x+h,y)-f(x,y)}h","求 f_x 时把 y 看作常数。"],
["多元","进阶","全微分","dz=f_xdx+f_ydy","可微则连续且偏导存在；偏导存在不保证可微。"],
["多元","进阶","链式法则（多元）","\\frac{dz}{dt}=f_x\\frac{dx}{dt}+f_y\\frac{dy}{dt}","画变量依赖树，逐条路径相乘再相加。"],
["多元","进阶","梯度与方向导数","\\nabla f=(f_x,f_y),\\quad D_{\\mathbf u}f=\\nabla f\\cdot\\mathbf u","u 须为单位向量；梯度方向上升最快。"],
["多元","专业","二重积分（极坐标）","\\iint_D f(x,y)dxdy=\\iint f(r\\cos\\theta,r\\sin\\theta)\\,r\\,drd\\theta","雅可比因子 r 不能漏。"],
["多元","专业","格林公式","\\oint_C Pdx+Qdy=\\iint_D\\left(\\frac{\\partial Q}{\\partial x}-\\frac{\\partial P}{\\partial y}\\right)dxdy","C 为正向（逆时针）闭曲线。"],
["多元","专业","高斯与斯托克斯公式","\\iint_{\\partial\\Omega}\\mathbf F\\cdot d\\mathbf S=\\iiint_\\Omega\\nabla\\cdot\\mathbf F\\,dV","散度定理；斯托克斯把线积分化为旋度的曲面积分。"],
["多元","专业","拉格朗日乘数法","\\nabla f=\\lambda\\nabla g,\\quad g(x,y)=0","约束极值；还要比较边界与驻点。"],
["微分方程","进阶","可分离变量","\\frac{dy}{dx}=g(x)h(y)\\Rightarrow\\int\\frac{dy}{h(y)}=\\int g(x)dx","分离时注意 h(y)=0 的常数解可能丢失。"],
["微分方程","进阶","一阶线性方程","y'+P(x)y=Q(x),\\quad \\mu=e^{\\int P(x)dx}","积分因子 μ；解 y=(∫μQ dx+C)/μ。"],
["微分方程","专业","二阶常系数齐次","ay''+by'+cy=0,\\quad ar^2+br+c=0","判别式决定实根、重根或共轭复根三种通解。"],
["微分方程","专业","特征根与通解","r=\\alpha\\pm i\\beta\\Rightarrow y=e^{\\alpha x}(C_1\\cos\\beta x+C_2\\sin\\beta x)","重根 r 时通解 (C₁+C₂x)e^{rx}。"],
["微分方程","专业","逻辑斯蒂方程","\\frac{dP}{dt}=kP\\left(1-\\frac PK\\right)","K 为环境容纳量；P<K 时增长趋缓。"],
["应用","入门","切线方程","y-y_0=f'(x_0)(x-x_0)","先求点，再求斜率；法线斜率为 −1/f′(x₀)。"],
["应用","进阶","极值判别","f'(x_0)=0,\\ f''(x_0)>0\\Rightarrow\\text{极小};\\ f''(x_0)<0\\Rightarrow\\text{极大}","f″=0 无结论，改用一阶导数符号表。"],
["应用","进阶","凹凸与拐点","f''>0\\text{ 凹（上凸按教材约定）},\\quad f''=0\\text{ 且变号}\\Rightarrow\\text{拐点}","不同教材凹凸命名可能相反，以图形为准。"],
["应用","进阶","相关变化率","\\frac{dV}{dt}=\\frac{dV}{dr}\\frac{dr}{dt}","先写变量关系，再对 t 求导，最后代数值。"],
["应用","进阶","弧长","L=\\int_a^b\\sqrt{1+[f'(x)]^2}\\,dx","参数曲线 L=∫√[(x′)²+(y′)²]dt。"],
["应用","专业","曲率","\\kappa=\\frac{|y''|}{(1+y'^2)^{3/2}}","曲率半径 ρ=1/κ（κ≠0）。"],
["应用","专业","概率密度与期望","\\int_{-\\infty}^{\\infty}f(x)dx=1,\\quad E(X)=\\int_{-\\infty}^{\\infty}xf(x)dx","f(x)≥0；方差 Var(X)=E(X²)−[E(X)]²。"],
["应用","专业","梯度下降","\\mathbf x_{k+1}=\\mathbf x_k-\\eta\\nabla f(\\mathbf x_k)","η 为学习率；过大震荡发散，过小收敛慢。"]
];
var grid=document.getElementById('formulaGrid'); if(!grid) return;
var search=document.getElementById('formulaSearch'), favBtn=document.getElementById('favOnly'), empty=document.getElementById('formulaEmpty'), meta=document.getElementById('formulaMeta'), catRow=document.getElementById('catRow');
var favOnly=false, level='all', cat='全部';
var fc=document.getElementById('formulaCount'); if(fc)fc.textContent=F.length;
function load(k,d){try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch(e){return d}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
var cats=['全部']; F.forEach(function(f){if(cats.indexOf(f[0])<0)cats.push(f[0])});
catRow.innerHTML=cats.map(function(c){return '<button type="button" class="cat-btn'+(c===cat?' active':'')+'" data-cat="'+c+'">'+c+'</button>'}).join('');
catRow.addEventListener('click',function(e){var b=e.target.closest('[data-cat]');if(!b)return;cat=b.dataset.cat;catRow.querySelectorAll('.cat-btn').forEach(function(x){x.classList.toggle('active',x.dataset.cat===cat)});render();});
document.querySelectorAll('.level-btn').forEach(function(b){b.addEventListener('click',function(){level=b.dataset.level;document.querySelectorAll('.level-btn').forEach(function(x){x.classList.toggle('active',x===b)});render();});});
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')}
function render(){
 var kw=(search.value||'').trim().toLowerCase(), favs=load('calc_favs',[]);
 var list=F.map(function(f,i){return {f:f,i:i}}).filter(function(o){var f=o.f;
  if(cat!=='全部'&&f[0]!==cat)return false;
  if(level!=='all'&&f[1]!==level)return false;
  if(favOnly&&favs.indexOf(o.i)<0)return false;
  return !kw||(f[0]+f[1]+f[2]+f[3]+f[4]).toLowerCase().indexOf(kw)>=0;});
 meta.textContent='当前显示 '+list.length+' / '+F.length+' 张公式卡'+(level!=='all'?' · 层级：'+level:'')+(cat!=='全部'?' · 专题：'+cat:'');
 empty.classList.toggle('hidden',list.length>0);
 grid.innerHTML=list.map(function(o){var f=o.f,faved=favs.indexOf(o.i)>=0;
  return '<article class="fcard" data-i="'+o.i+'"><div class="fcard-top"><h3>'+esc(f[2])+'</h3><span class="tag">'+f[0]+' · '+f[1]+'</span></div><div class="tex" data-tex="'+esc(f[3])+'"></div><details><summary>适用条件 / 例题</summary><p>'+esc(f[4])+'</p></details><div class="acts"><button type="button" data-act="copy">复制 LaTeX</button><button type="button" data-act="fav" class="'+(faved?'faved':'')+'">'+(faved?'★ 已收藏':'☆ 收藏')+'</button></div></article>';}).join('');
 grid.querySelectorAll('.tex').forEach(function(el){try{katex.render(el.getAttribute('data-tex'),el,{throwOnError:false,displayMode:true})}catch(e){el.textContent=el.getAttribute('data-tex')}});
}
grid.addEventListener('click',function(e){var btn=e.target.closest('button[data-act]');if(!btn)return;var i=+btn.closest('.fcard').dataset.i;
 if(btn.dataset.act==='copy'){var done=function(){btn.textContent='已复制';setTimeout(render,1000)};if(navigator.clipboard)navigator.clipboard.writeText(F[i][3]).then(done,done);else done();}
 else{var favs=load('calc_favs',[]),j=favs.indexOf(i);if(j>=0)favs.splice(j,1);else favs.push(i);save('calc_favs',favs);render();}});
search.addEventListener('input',render);
favBtn.addEventListener('click',function(){favOnly=!favOnly;favBtn.setAttribute('aria-pressed',String(favOnly));render();});
render();

/* 主题 */
var themeBtn=document.getElementById('themeBtn');
function applyTheme(t){document.documentElement.dataset.theme=t;localStorage.setItem('calc_theme',t)}
applyTheme(localStorage.getItem('calc_theme')||'dark');
themeBtn.addEventListener('click',function(){applyTheme(document.documentElement.dataset.theme==='light'?'dark':'light');draw();});

/* 图像 */
var expr=document.getElementById('expr'), xmin=document.getElementById('xmin'), xmax=document.getElementById('xmax'), showD=document.getElementById('showDeriv'), canvas=document.getElementById('plot'), msg=document.getElementById('plotMsg');
function compile(s){
 if(!/^[0-9x+\-*/^().,\s_a-zA-Z]+$/.test(s)) throw new Error('含不支持的字符');
 var js=s.replace(/\^/g,'**').replace(/\bpi\b/g,'Math.PI').replace(/\be\b/g,'Math.E')
  .replace(/\b(sin|cos|tan|asin|acos|atan|exp|log|sqrt|abs)\b/g,'Math.$1');
 if(/[^0-9x+\-*/().,\sA-Za-z]/.test(js.replace(/\*\*/g,''))) throw new Error('表达式不合法');
 return new Function('x','return ('+js+')');
}
function draw(){
 var a=parseFloat(xmin.value),b=parseFloat(xmax.value);
 if(!(isFinite(a)&&isFinite(b)&&b>a)){msg.textContent='区间不合法：右端必须大于左端。';return}
 var f; try{f=compile(expr.value)}catch(e){msg.textContent='表达式解析失败：'+e.message;return}
 var pts=[],ys=[];
 for(var i=0;i<=800;i++){var x=a+(b-a)*i/800,y;try{y=f(x)}catch(e){y=NaN}pts.push([x,y]);if(isFinite(y)&&Math.abs(y)<1e6)ys.push(y);}
 if(!ys.length){msg.textContent='该区间内没有可绘制的有限函数值。';return}
 ys.sort(function(p,q){return p-q});
 var lo=ys[Math.floor(ys.length*0.02)],hi=ys[Math.min(ys.length-1,Math.ceil(ys.length*0.98))];
 if(hi-lo<1e-9){hi+=1;lo-=1} var pad=(hi-lo)*0.15;hi+=pad;lo-=pad;
 var ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height,L=64,R=18,T=18,B=46;
 var light=document.documentElement.dataset.theme==='light';
 ctx.clearRect(0,0,W,H);ctx.fillStyle=light?'#ffffff':'#0b1224';ctx.fillRect(0,0,W,H);
 function X(x){return L+(x-a)/(b-a)*(W-L-R)} function Y(y){return T+(hi-y)/(hi-lo)*(H-T-B)}
 ctx.strokeStyle=light?'#d7deea':'#26365c';ctx.fillStyle=light?'#52627d':'#9fb0cc';ctx.font='22px sans-serif';ctx.lineWidth=1;
 for(var g=0;g<=4;g++){var gx=a+(b-a)*g/4,gy=lo+(hi-lo)*g/4;
  ctx.beginPath();ctx.moveTo(X(gx),T);ctx.lineTo(X(gx),H-B);ctx.stroke();
  ctx.beginPath();ctx.moveTo(L,Y(gy));ctx.lineTo(W-R,Y(gy));ctx.stroke();
  ctx.fillText(gx.toFixed(1),X(gx)-16,H-14);ctx.fillText(gy.toFixed(2),6,Y(gy)+7);}
 ctx.strokeStyle=light?'#8aa0c2':'#49679f';ctx.lineWidth=2;
 if(a<0&&b>0){ctx.beginPath();ctx.moveTo(X(0),T);ctx.lineTo(X(0),H-B);ctx.stroke()}
 if(lo<0&&hi>0){ctx.beginPath();ctx.moveTo(L,Y(0));ctx.lineTo(W-R,Y(0));ctx.stroke()}
 function plot(fn,color){ctx.strokeStyle=color;ctx.lineWidth=4;ctx.beginPath();var pen=false;
  pts.forEach(function(p){var y;try{y=fn(p[0])}catch(e){y=NaN}
   if(!isFinite(y)||y<lo-(hi-lo)||y>hi+(hi-lo)){pen=false;return}
   var px=X(p[0]),py=Y(Math.max(lo,Math.min(hi,y)));
   if(!pen){ctx.moveTo(px,py);pen=true}else ctx.lineTo(px,py);});ctx.stroke();}
 plot(f,'#e8a33d');
 if(showD.checked){var h=(b-a)/4000;plot(function(x){return (f(x+h)-f(x-h))/(2*h)},'#5b8def');}
 msg.textContent='已绘制 y = '+expr.value+'，x ∈ ['+a+', '+b+']'+(showD.checked?'；蓝线为中心差分数值导数。':'。');
}
document.getElementById('drawBtn').addEventListener('click',draw);
document.querySelectorAll('.preset').forEach(function(b){b.addEventListener('click',function(){expr.value=b.dataset.expr;draw();});});
showD.addEventListener('change',draw); draw();

/* 步骤训练 */
var STEPS=[
["极限：凑重要极限","求 lim(x→0) sin(3x)/x",["判断型：0/0 型，可用重要极限 sin t/t→1。","凑分母：sin(3x)/x = 3·sin(3x)/(3x)。","令 t=3x，x→0 时 t→0。","结果：3×1=3。","检验：小 x 时 sin3x≈3x，比值≈3，合理。"]],
["导数：链式法则","求 y=sin(x²) 的导数",["外层是 sin u，内层 u=x²。","外层导数：cos u。","内层导数：u′=2x。","相乘：y′=cos(x²)·2x。","检验：x=0 时 y′=0，与图像在原点附近平坦一致。"]],
["积分：换元法","求 ∫2x·cos(x²)dx",["观察：2x 正是 x² 的导数。","令 u=x²，则 du=2x dx。","化简：∫cos u du。","积分：sin u+C。","回代并求导检验：sin(x²)+C，导数为 2x cos(x²)。"]],
["积分：分部积分","求 ∫x·e^x dx",["按 LIATE 选 u=x，dv=e^x dx。","则 du=dx，v=e^x。","代入：x e^x−∫e^x dx。","结果：e^x(x−1)+C。","求导检验：e^x(x−1)+e^x=x e^x。"]],
["级数：判敛","判断 Σ n/2^n 是否收敛",["通项含指数，优先比值判别法。","算比值：[(n+1)/2^(n+1)]/[n/2^n]=(n+1)/(2n)。","取极限得 1/2<1。","结论：绝对收敛，从而收敛。","提醒：比值法极限等于 1 时无结论。"]]
];
var stepSel=document.getElementById('stepTopic'), stepIdx=0, shown=0;
stepSel.innerHTML=STEPS.map(function(s,i){return '<option value="'+i+'">'+s[0]+'</option>'}).join('');
function renderStep(){
 var s=STEPS[stepIdx];
 document.getElementById('stepTitle').textContent=s[0];
 document.getElementById('stepProblem').textContent=s[1];
 document.getElementById('stepList').innerHTML=s[2].slice(0,shown).map(function(x){return '<li>'+esc(x)+'</li>'}).join('');
 document.getElementById('stepBar').style.width=(shown/s[2].length*100)+'%';
 document.getElementById('stepMeta').textContent='已揭晓 '+shown+' / '+s[2].length+' 步'+(shown===s[2].length?'，完成。先复述一遍再换题。':'，先想下一步再揭晓。');
 document.getElementById('stepNext').disabled=shown>=s[2].length;
}
stepSel.addEventListener('change',function(){stepIdx=+stepSel.value;shown=0;renderStep();});
document.getElementById('stepReset').addEventListener('click',function(){shown=0;renderStep();});
document.getElementById('stepNext').addEventListener('click',function(){if(shown<STEPS[stepIdx][2].length)shown++;renderStep();});
renderStep();

/* 错题本 */
function mistakes(){return load('calc_mistakes',[])}
function renderMistakes(){
 var list=mistakes(), ul=document.getElementById('mistakeList');
 document.getElementById('mistakeEmpty').classList.toggle('hidden',list.length>0);
 ul.innerHTML=list.map(function(m,i){return '<li><div><strong>'+esc(m.title)+'</strong> <span class="tag">'+esc(m.topic)+'</span><p>错因：'+esc(m.wrong||'未填写')+'</p><p>正解：'+esc(m.right||'未填写')+'</p><small>'+esc(m.date)+'</small></div><button type="button" class="chip" data-del="'+i+'">删除</button></li>'}).join('');
}
document.getElementById('mistakeForm').addEventListener('submit',function(e){e.preventDefault();
 var list=mistakes();list.unshift({title:document.getElementById('mTitle').value.trim(),topic:document.getElementById('mTopic').value,wrong:document.getElementById('mWrong').value.trim(),right:document.getElementById('mRight').value.trim(),date:new Date().toLocaleDateString('zh-CN')});
 save('calc_mistakes',list);e.target.reset();renderMistakes();});
document.getElementById('mistakeList').addEventListener('click',function(e){var b=e.target.closest('[data-del]');if(!b)return;var list=mistakes();list.splice(+b.dataset.del,1);save('calc_mistakes',list);renderMistakes();});
document.getElementById('exportMistakes').addEventListener('click',function(){
 var text=mistakes().map(function(m,i){return (i+1)+'. ['+m.topic+'] '+m.title+'\n错因：'+m.wrong+'\n正解：'+m.right}).join('\n\n')||'暂无错题';
 if(navigator.clipboard)navigator.clipboard.writeText(text);this.textContent='已复制';var b=this;setTimeout(function(){b.textContent='复制全部错题'},1200);});
document.getElementById('saveQuestion').addEventListener('click',function(){
 var q=document.getElementById('q').value.trim();if(!q){document.getElementById('q').focus();return}
 document.getElementById('mTitle').value=q.slice(0,120);
 document.getElementById('mistakes').scrollIntoView({behavior:'smooth'});
 document.getElementById('mWrong').focus();});
renderMistakes();

/* 七日计划 */
var PLAN=["第1天：极限与连续，默写重要极限和等价无穷小","第2天：导数法则与链式法则，限时练10题","第3天：中值定理、极值与凹凸，画符号表","第4天：换元与分部积分，各练8题并回代检验","第5天：定积分应用与反常积分","第6天：级数判敛与泰勒展开","第7天：多元/微分方程选练＋错题本全量重做"];
var done=load('calc_plan_done',[]);
function renderPlan(){
 document.getElementById('planList').innerHTML=PLAN.map(function(p,i){return '<li><label><input type="checkbox" data-plan="'+i+'" '+(done.indexOf(i)>=0?'checked':'')+'> '+p+'</label></li>'}).join('');
}
document.getElementById('planList').addEventListener('change',function(e){var i=+e.target.dataset.plan;
 if(e.target.checked&&done.indexOf(i)<0)done.push(i);if(!e.target.checked)done=done.filter(function(x){return x!==i});
 save('calc_plan_done',done);});
renderPlan();

/* PWA */
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});}
})();
