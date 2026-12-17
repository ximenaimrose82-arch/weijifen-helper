/* 主页面路由 / 初学者互动 / 计算器 / 练习闯关 / 今日一题（2026-12-17 大改） */
(function(){
"use strict";
function $(s){return document.querySelector(s)}
function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
function load(k,d){try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch(e){return d}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}

/* ---------- 视图路由：主页面点板块进子界面 ---------- */
var VIEWS=["welcome","home","beginner","labs","solve","formulas","graph","steps","calc","practice","exam","mistakes","history"];
function go(view){
  if(VIEWS.indexOf(view)<0)view="welcome";
  $$(".view").forEach(function(v){v.classList.toggle("active",v.dataset.view===view)});
  $$("[data-go]").forEach(function(b){b.classList.toggle("on",b.dataset.go===view)});
  if(location.hash!=="#/"+view)history.replaceState(null,"","#/"+view);
  window.scrollTo({top:0,behavior:"smooth"});
  if(view==="beginner"){drawTangent();drawRiemann();}
}
document.addEventListener("click",function(e){
  var b=e.target.closest("[data-go]");if(!b)return;
  var lvl=b.dataset.levelLink;
  go(b.dataset.go);
  if(lvl){var lb=document.querySelector('.level-btn[data-level="'+lvl+'"]');if(lb)lb.click();}
});
window.addEventListener("hashchange",function(){go(location.hash.replace("#/","")||"welcome")});

/* ---------- 全局搜索直达公式库 ---------- */
function globalSearch(){
  var q=$("#globalSearch").value.trim();go("formulas");
  var fs=$("#formulaSearch");fs.value=q;fs.dispatchEvent(new Event("input",{bubbles:true}));
}
$("#globalSearchBtn").addEventListener("click",globalSearch);
$("#globalSearch").addEventListener("keydown",function(e){if(e.key==="Enter")globalSearch()});

/* ---------- 安全表达式求值（与图像实验室同语法） ---------- */
function compile(expr){
  var js=String(expr).replace(/\^/g,"**")
    .replace(/\b(sin|cos|tan|asin|acos|atan|exp|log|sqrt|abs)\b/g,"Math.$1")
    .replace(/\bpi\b/g,"Math.PI").replace(/(?<![\w.])e(?![\w])/g,"Math.E");
  if(/[^0-9x+\-*/().,\s*MathPIElogsqrtabincostanexp]/.test(js.replace(/Math\.\w+/g,"")))throw new Error("bad");
  return new Function("x","return ("+js+")");
}
function fmt(v){if(!isFinite(v))return "不存在/发散";return String(Math.round(v*1e6)/1e6)}

/* ---------- 初学者互动一：切线 ---------- */
function axes(ctx,W,H,xmin,xmax,ymin,ymax){
  var X=function(x){return (x-xmin)/(xmax-xmin)*W},Y=function(y){return H-(y-ymin)/(ymax-ymin)*H};
  ctx.strokeStyle="rgba(140,160,200,.25)";ctx.lineWidth=1;
  for(var gx=Math.ceil(xmin);gx<=xmax;gx++){ctx.beginPath();ctx.moveTo(X(gx),0);ctx.lineTo(X(gx),H);ctx.stroke();}
  for(var gy=Math.ceil(ymin);gy<=ymax;gy++){ctx.beginPath();ctx.moveTo(0,Y(gy));ctx.lineTo(W,Y(gy));ctx.stroke();}
  ctx.strokeStyle="rgba(200,215,245,.6)";ctx.beginPath();ctx.moveTo(X(0),0);ctx.lineTo(X(0),H);ctx.moveTo(0,Y(0));ctx.lineTo(W,Y(0));ctx.stroke();
  return {X:X,Y:Y};
}
function drawTangent(){
  var cv=$("#tangentCanvas");if(!cv)return;var ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  var x0=parseFloat($("#tangentX").value);
  $("#tangentXVal").textContent=x0.toFixed(1);
  ctx.clearRect(0,0,W,H);var p=axes(ctx,W,H,-3,3,-1,7);
  ctx.strokeStyle="#f0a04e";ctx.lineWidth=3;ctx.beginPath();
  for(var i=0;i<=300;i++){var x=-3+6*i/300,y=x*x;i?ctx.lineTo(p.X(x),p.Y(y)):ctx.moveTo(p.X(x),p.Y(y));}
  ctx.stroke();
  var m=2*x0,y0=x0*x0;
  ctx.strokeStyle="#5b8def";ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(p.X(x0-1.4),p.Y(y0-m*1.4));ctx.lineTo(p.X(x0+1.4),p.Y(y0+m*1.4));ctx.stroke();
  ctx.fillStyle="#f0c978";ctx.beginPath();ctx.arc(p.X(x0),p.Y(y0),7,0,7);ctx.fill();
  ctx.fillStyle="#e8edf7";ctx.font="20px sans-serif";ctx.fillText("y = x²",p.X(1.9),p.Y(5.6));
  $("#tangentInfo").textContent="切点 ("+x0.toFixed(1)+", "+y0.toFixed(2)+")，切线斜率 = 导数 = 2x₀ = "+m.toFixed(1)+(m>0?"（函数在上升）":m<0?"（函数在下降）":"（最低点，斜率为 0）");
}
$("#tangentX").addEventListener("input",drawTangent);

/* ---------- 初学者互动二：黎曼和 ---------- */
function drawRiemann(){
  var cv=$("#riemannCanvas");if(!cv)return;var ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  var n=parseInt($("#riemannN").value,10);
  $("#riemannNVal").textContent=n;
  ctx.clearRect(0,0,W,H);var p=axes(ctx,W,H,-0.15,1.25,-0.15,1.2);
  var sum=0,dx=1/n;
  ctx.fillStyle="rgba(91,141,239,.45)";ctx.strokeStyle="#5b8def";ctx.lineWidth=1;
  for(var i=0;i<n;i++){var x=i*dx,h=(x+dx)*(x+dx);sum+=h*dx;
    ctx.fillRect(p.X(x),p.Y(h),p.X(x+dx)-p.X(x),p.Y(0)-p.Y(h));
    ctx.strokeRect(p.X(x),p.Y(h),p.X(x+dx)-p.X(x),p.Y(0)-p.Y(h));}
  ctx.strokeStyle="#f0a04e";ctx.lineWidth=3;ctx.beginPath();
  for(var j=0;j<=200;j++){var xx=j/200;j?ctx.lineTo(p.X(xx),p.Y(xx*xx)):ctx.moveTo(p.X(xx),p.Y(xx*xx));}
  ctx.stroke();
  ctx.fillStyle="#e8edf7";ctx.font="20px sans-serif";ctx.fillText("y = x²",p.X(0.82),p.Y(1.02));
  $("#riemannInfo").textContent="右端点黎曼和 ≈ "+sum.toFixed(4)+"，真值 ∫₀¹x²dx = 1/3 ≈ 0.3333，误差 "+Math.abs(sum-1/3).toFixed(4);
}
$("#riemannN").addEventListener("input",drawRiemann);

/* ---------- 计算器 ---------- */
function calc(){
  var out=$("#calcOut");var f;
  try{f=compile($("#calcExpr").value);}catch(e){out.innerHTML='<div class="calc-cell"><small>表达式有误</small><strong>检查语法</strong></div>';return;}
  var x0=parseFloat($("#calcX").value),a=parseFloat($("#calcA").value),b=parseFloat($("#calcB").value);
  var h=1e-6,deriv=(f(x0+h)-f(x0-h))/(2*h),deriv2=(f(x0+h)-2*f(x0)+f(x0-h))/(h*h);
  var N=2000,s=0,dx=(b-a)/N;
  for(var i=0;i<=N;i++){var w=(i===0||i===N)?1:(i%2?4:2);s+=w*f(a+i*dx);}
  var integral=s*dx/3;
  function cell(t,v){return '<div class="calc-cell"><small>'+t+'</small><strong>'+v+'</strong></div>'}
  out.innerHTML=cell("f(x₀)，x₀="+x0,fmt(f(x0)))+cell("f′(x₀) 数值导数",fmt(deriv))+cell("f″(x₀) 二阶导数",fmt(deriv2))+cell("∫["+a+", "+b+"] f(x)dx（辛普森法）",fmt(integral));
}
$("#calcBtn").addEventListener("click",calc);
$$(".calc-preset").forEach(function(b){b.addEventListener("click",function(){$("#calcExpr").value=b.dataset.expr;calc();})});
$("#rootBtn").addEventListener("click",function(){
  var f;try{f=compile($("#calcExpr").value);}catch(e){$("#rootOut").textContent="表达式有误";return;}
  var a=parseFloat($("#rootA").value),b=parseFloat($("#rootB").value),fa=f(a),fb=f(b);
  if(!isFinite(fa)||!isFinite(fb)||fa*fb>0){$("#rootOut").textContent="区间两端函数值须异号（当前 f(a)="+fmt(fa)+"，f(b)="+fmt(fb)+"），换个区间试试。";return;}
  for(var i=0;i<80;i++){var m=(a+b)/2;if(fa*f(m)<=0){b=m;fb=f(m);}else{a=m;fa=f(m);}}
  $("#rootOut").textContent="根 x ≈ "+fmt((a+b)/2)+"（二分法 80 次迭代）";
});

/* ---------- 练习闯关 ---------- */
var QUIZ=[
["入门","极限","lim(x→0) sin(3x)/x = ?",["0","1","3","不存在"],2,"凑重要极限：sin(3x)/x = 3·sin(3x)/(3x) → 3。"],
["入门","导数","(x³)′ = ?",["x²","3x²","3x","x³/3"],1,"幂函数求导：指数降下来当系数，指数减 1。"],
["入门","导数","(eˣ)′ = ?",["xeˣ⁻¹","eˣ","1/x","ln x"],1,"eˣ 是唯一导数等于自身的指数函数。"],
["入门","积分","∫ x² dx = ?",["2x+C","x³+C","x³/3+C","x²/2+C"],2,"指数加 1 再除以新指数，别漏 +C。"],
["入门","积分","∫₀¹ x dx = ?",["0","1/2","1","2"],1,"原函数 x²/2，代入上下限得 1/2，也是三角形面积。"],
["进阶","导数","y=sin(x²) 的导数是？",["cos(x²)","2x·cos(x²)","2x·sin(x²)","cos(2x)"],1,"链式法则：外层 cos(x²) 乘内层导数 2x，内层不能漏。"],
["进阶","积分","∫ x·eˣ dx 用什么方法最合适？",["换元","分部积分","洛必达","夹逼"],1,"多项式×指数用分部积分，u=x（LIATE：代数优先于指数）。"],
["进阶","极限","lim(x→∞) (1+2/x)ˣ = ?",["e","e²","2","∞"],1,"重要极限二的推广：(1+k/x)ˣ → eᵏ。"],
["进阶","级数","级数 Σ 1/n² 收敛还是发散？",["发散","收敛","条件收敛","无法判断"],1,"p 级数 p>1 收敛；调和级数 Σ1/n（p=1）才发散。"],
["进阶","导数","f′(x₀)=0 且 f″(x₀)>0，则 x₀ 是？",["极大值点","极小值点","拐点","间断点"],1,"二阶导数为正说明上凹，驻点为极小值点。"],
["专业","级数","Σ (-1)ⁿ/n 是？",["绝对收敛","条件收敛","发散","无法判断"],1,"莱布尼茨判别法保证收敛，但 Σ1/n 发散，故条件收敛。"],
["专业","多元","f(x,y)=x²y 在 (1,2) 处的梯度是？",["(2,1)","(4,1)","(2,2)","(1,4)"],1,"∇f=(2xy, x²)，代入 (1,2) 得 (4,1)。梯度方向上升最快。"]
];
var quizState=load("calc_quiz",{});
function renderQuiz(){
  var done=Object.keys(quizState).length,right=0;
  QUIZ.forEach(function(_,i){if(quizState[i]===QUIZ[i][4])right++;});
  $("#quizScore").textContent="已答 "+done+" / "+QUIZ.length+" 题，答对 "+right+" 题"+(done===QUIZ.length?(right===QUIZ.length?"，全对，通关！":"，做完啦，错题去错题本记一笔。"):"");
  $("#quizBox").innerHTML=QUIZ.map(function(q,i){
    var picked=quizState[i];
    var opts=q[3].map(function(o,j){
      var cls="quiz-opt"+(picked!==undefined?(j===q[4]?" right":j===picked?" wrong":""):"");
      return '<button class="'+cls+'" data-q="'+i+'" data-o="'+j+'" type="button">'+String.fromCharCode(65+j)+". "+o+"</button>";
    }).join("");
    var why=picked!==undefined?'<p class="quiz-why">'+(picked===q[4]?"✓ 答对了。":"✗ 答错了，正确答案 "+String.fromCharCode(65+q[4])+"。")+q[5]+"</p>":"";
    return '<div class="quiz-item"><h4><span class="qtag">'+q[0]+" · "+q[1]+"</span>"+(i+1)+". "+q[2]+'</h4><div class="quiz-opts">'+opts+"</div>"+why+"</div>";
  }).join("");
}
$("#quizBox").addEventListener("click",function(e){
  var b=e.target.closest("[data-q]");if(!b)return;
  quizState[b.dataset.q]=+b.dataset.o;save("calc_quiz",quizState);renderQuiz();
});
$("#quizReset").addEventListener("click",function(){quizState={};save("calc_quiz",quizState);renderQuiz();});
renderQuiz();

/* ---------- 今日一题（按日期轮换） ---------- */
var DAILY=[
["求 lim(x→0) (1−cos x)/x²","1/2。用等价无穷小 1−cosx ∼ x²/2。"],
["求 ∫ ln x dx","x ln x − x + C。分部积分，u=ln x。"],
["y=x³−3x 的极值在哪？","x=−1 极大值 2，x=1 极小值 −2。"],
["Σ 1/2ⁿ（n 从 0 起）的和？","2。等比级数 a/(1−r)=1/(1−1/2)。"],
["求 d/dx [x·sin x]","sin x + x cos x。乘积法则。"],
["∫₀^π sin x dx = ?","2。原函数 −cos x，代入得 1+1。"],
["lim(x→∞) (1+1/x)²ˣ = ?","e²。重要极限二的推广。"]
];
var dayIdx=Math.floor(Date.now()/864e5)%DAILY.length;
$("#dailyQ").textContent=DAILY[dayIdx][0];
$("#dailyA").textContent="答案："+DAILY[dayIdx][1];
$("#dailyReveal").addEventListener("click",function(){$("#dailyA").classList.toggle("hidden")});

/* ---------- 初始路由 ---------- */
go(location.hash.replace("#/","")||"welcome");
calc();
})();
