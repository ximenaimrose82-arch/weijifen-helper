/* 整合版：8实验室 / 期末组卷 / 分享 / 继续学习 */
(function(){"use strict";
function $(s){return document.querySelector(s)} function $$(s){return Array.from(document.querySelectorAll(s))}
function load(k,d){try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d))}catch(e){return d}}
function save(k,v){localStorage.setItem(k,JSON.stringify(v))}
var VIEWS=["welcome","home","beginner","labs","solve","formulas","graph","steps","calc","practice","exam","mistakes","history"];
function go(v){if(VIEWS.indexOf(v)<0)v="welcome";$$(".view").forEach(function(x){x.classList.toggle("active",x.dataset.view===v)});$$("[data-go]").forEach(function(b){b.classList.toggle("on",b.dataset.go===v)});if(location.hash!=="#/"+v)history.replaceState(null,"","#/"+v);window.scrollTo({top:0,behavior:"smooth"});if(v!=="welcome"&&v!=="home")save("calc_last_view",v);if(v==="labs")drawAllLabs();updateContinue();}
document.addEventListener("click",function(e){var b=e.target.closest("[data-go]");if(b&&VIEWS.indexOf(b.dataset.go)>=0){e.preventDefault();e.stopPropagation();go(b.dataset.go);var lvl=b.dataset.levelLink;if(lvl){var lb=document.querySelector('.level-btn[data-level="'+lvl+'"]');if(lb)lb.click();}}},true);
window.addEventListener("hashchange",function(){go(location.hash.replace("#/","")||"welcome")});
var NAMES={welcome:"欢迎页",home:"探索页",beginner:"初学者路线",labs:"概念实验室",solve:"贴题解答",formulas:"公式库",graph:"函数图像",steps:"步骤训练",calc:"计算器",practice:"练习闯关",exam:"期末组卷",mistakes:"错题与复习",history:"历史记录"};
function updateContinue(){var v=load("calc_last_view","labs");if(v==="home"||v==="welcome")v="labs";var t=$("#continueTitle"),b=$("#continueBtn");if(t)t.textContent="继续上次："+(NAMES[v]||"概念实验室");if(b)b.dataset.go=v;}
$$(".share-btn").forEach(function(b){b.addEventListener("click",function(){var url=location.href;function done(){b.textContent="链接已复制 ✓";setTimeout(function(){b.textContent="分享本页";},1800)}if(navigator.share){navigator.share({title:document.title,url:url}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(url).then(done)}else{prompt("复制分享链接",url)}})});

/* canvas helpers */
function setup(id,xmin,xmax,ymin,ymax){var cv=document.getElementById(id);if(!cv)return null;var ctx=cv.getContext("2d"),W=cv.width,H=cv.height;ctx.clearRect(0,0,W,H);var X=function(x){return (x-xmin)/(xmax-xmin)*W},Y=function(y){return H-(y-ymin)/(ymax-ymin)*H};ctx.strokeStyle="rgba(140,160,200,.22)";for(var gx=Math.ceil(xmin);gx<=xmax;gx++){ctx.beginPath();ctx.moveTo(X(gx),0);ctx.lineTo(X(gx),H);ctx.stroke()}for(var gy=Math.ceil(ymin);gy<=ymax;gy++){ctx.beginPath();ctx.moveTo(0,Y(gy));ctx.lineTo(W,Y(gy));ctx.stroke()}ctx.strokeStyle="rgba(220,230,250,.55)";ctx.beginPath();ctx.moveTo(X(0),0);ctx.lineTo(X(0),H);ctx.moveTo(0,Y(0));ctx.lineTo(W,Y(0));ctx.stroke();return{ctx:ctx,X:X,Y:Y,W:W,H:H}}
function curve(p,f,xmin,xmax,color,width){p.ctx.strokeStyle=color;p.ctx.lineWidth=width||3;p.ctx.beginPath();var started=false;for(var i=0;i<=400;i++){var x=xmin+(xmax-xmin)*i/400,y=f(x);if(!isFinite(y)||y<-20||y>20){started=false;continue}if(!started){p.ctx.moveTo(p.X(x),p.Y(y));started=true}else p.ctx.lineTo(p.X(x),p.Y(y))}p.ctx.stroke()}
function dot(p,x,y,c){p.ctx.fillStyle=c;p.ctx.beginPath();p.ctx.arc(p.X(x),p.Y(y),7,0,7);p.ctx.fill()}
function val(id){return parseFloat(document.getElementById(id).value)}
function setText(id,t){var e=document.getElementById(id);if(e)e.textContent=t}

function drawEps(){var eps=val("labEps"),xt=val("labEpsX");setText("labEpsVal",eps.toFixed(2));setText("labEpsXVal",xt.toFixed(2));var p=setup("labEpsCanvas",0.4,3.6,-0.6,7);if(!p)return;var L=4,delta=Math.min(1,eps/5),ctx=p.ctx,yt=xt*xt,dx=Math.abs(xt-2),dy=Math.abs(yt-L),insideX=dx<delta,insideY=dy<eps,ok=insideX&&insideY;
/* 金色横带 = f(x) 允许范围；蓝色竖带 = x 允许范围；绿色粗曲线段证明蓝带内每一点都进金带 */
ctx.fillStyle="rgba(240,192,120,.30)";ctx.fillRect(0,p.Y(L+eps),p.W,p.Y(L-eps)-p.Y(L+eps));
ctx.fillStyle="rgba(91,141,239,.32)";ctx.fillRect(p.X(2-delta),0,p.X(2+delta)-p.X(2-delta),p.H);
ctx.fillStyle="rgba(126,226,168,.38)";ctx.fillRect(p.X(2-delta),p.Y(L+eps),p.X(2+delta)-p.X(2-delta),p.Y(L-eps)-p.Y(L+eps));
ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.strokeStyle="#f0c978";
[L+eps,L-eps].forEach(function(y){ctx.beginPath();ctx.moveTo(0,p.Y(y));ctx.lineTo(p.W,p.Y(y));ctx.stroke()});
ctx.strokeStyle="#5b8def";
[2-delta,2+delta].forEach(function(x){ctx.beginPath();ctx.moveTo(p.X(x),0);ctx.lineTo(p.X(x),p.H);ctx.stroke()});
ctx.setLineDash([]);
curve(p,function(x){return x*x},0.4,3.6,"#f0a04e",4);
curve(p,function(x){return x*x},2-delta,2+delta,"#7ee2a8",9);
/* 测试点投影：竖虚线落到 x，横虚线落到 f(x)，让“点到没到带里”一眼可见 */
ctx.strokeStyle=ok?"#7ee2a8":"#ff7b72";ctx.lineWidth=3;ctx.setLineDash([7,6]);
ctx.beginPath();ctx.moveTo(p.X(xt),p.Y(0));ctx.lineTo(p.X(xt),p.Y(yt));ctx.lineTo(p.X(0.4),p.Y(yt));ctx.stroke();ctx.setLineDash([]);
/* 目标点 (2,4)：白芯金圈 */
ctx.fillStyle="#fff";ctx.strokeStyle="#f0c978";ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.X(2),p.Y(4),10,0,7);ctx.fill();ctx.stroke();
/* 测试点：带内绿、带外红，白边放大 */
ctx.fillStyle=ok?"#35d07f":"#ff5147";ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.beginPath();ctx.arc(p.X(xt),p.Y(yt),13,0,7);ctx.fill();ctx.stroke();
ctx.font="bold 25px sans-serif";ctx.fillStyle="#f0c978";ctx.fillText("金带：4−ε < f(x) < 4+ε",14,34);
ctx.fillStyle="#9db9f5";ctx.fillText("蓝带：2−δ < x < 2+δ",14,68);
ctx.fillStyle="#fff";ctx.fillText("目标 (2,4)",p.X(2)-150,p.Y(4)+38);
ctx.fillStyle=ok?"#7ee2a8":"#ff9d97";ctx.fillText((ok?"✓ 测试点已进金带":"✗ 测试点还没进金带")+" ("+xt.toFixed(2)+", "+yt.toFixed(2)+")",Math.min(p.X(xt)+20,p.W-370),Math.max(96,p.Y(yt)-26));
ctx.fillStyle="#f0c978";ctx.fillText("L+ε",14,p.Y(L+eps)-8);ctx.fillText("L−ε",14,p.Y(L-eps)+30);
ctx.fillStyle="#9db9f5";ctx.fillText("2−δ",p.X(2-delta)-58,p.H-14);ctx.fillText("2+δ",p.X(2+delta)+10,p.H-14);
setText("labEpsOut",(ok?"✓ 现在成立：":"✗ 现在还不成立：")+"ε="+eps.toFixed(2)+"，取 δ=min(1, ε/5)="+delta.toFixed(3)+"。测试点 x="+xt.toFixed(2)+"，|x−2|="+dx.toFixed(3)+(insideX?" < δ（已进蓝带）":" ≥ δ（还没进蓝带）")+"；f(x)=x²="+yt.toFixed(3)+"，|f(x)−4|="+dy.toFixed(3)+(insideY?" < ε（已进金带）。":" ≥ ε（还没进金带）。")+(ok?"这正是 ε-δ 的意思：x 够靠近 2，就保证 f(x) 够靠近 4。":"把 x 往 2 拖进蓝带，曲线上的点就会进入金带。"))}
function drawSecant(){var h=val("labSecH");setText("labSecVal",h.toFixed(2));var p=setup("labSecCanvas",-1,4,-1,10);if(!p)return;curve(p,function(x){return x*x},-1,4,"#f0a04e");var x0=1,x1=1+h,m=(x1*x1-1)/h;p.ctx.strokeStyle="#5b8def";p.ctx.lineWidth=3;p.ctx.beginPath();p.ctx.moveTo(p.X(-0.5),p.Y(1+m*(-1.5)));p.ctx.lineTo(p.X(3.5),p.Y(1+m*2.5));p.ctx.stroke();dot(p,1,1,"#f0c978");dot(p,x1,x1*x1,"#7ee2a8");setText("labSecOut","割线斜率 = "+m.toFixed(3)+"；h→0 时趋向切线斜率 f′(1)=2。差商越接近，导数越清楚。")}
function drawDeriv(){var x0=val("labDerivX");setText("labDerivVal",x0.toFixed(1));var p=setup("labDerivCanvas",-4,4,-3,3);if(!p)return;curve(p,Math.sin,-4,4,"#f0a04e");curve(p,Math.cos,-4,4,"#5b8def");dot(p,x0,Math.sin(x0),"#f0a04e");dot(p,x0,Math.cos(x0),"#5b8def");setText("labDerivOut","橙：f(x)=sin x；蓝：f′(x)=cos x。x₀="+x0.toFixed(1)+" 时 f="+Math.sin(x0).toFixed(3)+"，f′="+Math.cos(x0).toFixed(3)+"。导数为正处原函数上升，为负处下降。")}
function drawRiemannLab(){var n=Math.round(val("labRieN"));setText("labRieVal",n);var p=setup("labRieCanvas",-0.1,1.2,-0.1,1.2);if(!p)return;var dx=1/n,sum=0;p.ctx.fillStyle="rgba(91,141,239,.45)";p.ctx.strokeStyle="#5b8def";for(var i=0;i<n;i++){var x=i*dx,h=(x+dx)*(x+dx);sum+=h*dx;p.ctx.fillRect(p.X(x),p.Y(h),p.X(x+dx)-p.X(x),p.Y(0)-p.Y(h));p.ctx.strokeRect(p.X(x),p.Y(h),p.X(x+dx)-p.X(x),p.Y(0)-p.Y(h))}curve(p,function(x){return x*x},0,1,"#f0a04e");setText("labRieOut","n="+n+"，右端点黎曼和="+sum.toFixed(4)+"，真值 1/3≈0.3333，误差="+Math.abs(sum-1/3).toFixed(4)+"。")}
function drawFtc(){var x=val("labFtcX");setText("labFtcVal",x.toFixed(2));var p=setup("labFtcCanvas",-0.2,3.4,-0.2,3.4);if(!p)return;p.ctx.fillStyle="rgba(240,160,78,.35)";p.ctx.beginPath();p.ctx.moveTo(p.X(0),p.Y(0));for(var i=0;i<=200;i++){var t=x*i/200;p.ctx.lineTo(p.X(t),p.Y(t))}p.ctx.lineTo(p.X(x),p.Y(0));p.ctx.closePath();p.ctx.fill();curve(p,function(t){return t},0,3.2,"#f0a04e");curve(p,function(t){return t*t/2},0,2.6,"#5b8def");dot(p,x,x,"#f0a04e");setText("labFtcOut","A(x)=∫₀ˣ t dt=x²/2。x="+x.toFixed(2)+" 时面积 A="+(x*x/2).toFixed(3)+"，且 A′(x)=x="+x.toFixed(2)+"=被积函数。面积函数的导数回到原函数。")}
function drawTaylor(){var n=Math.round(val("labTayN"));setText("labTayVal",n);var p=setup("labTayCanvas",-3,3,-1,8);if(!p)return;function tay(x){var s=0,f=1;for(var k=0;k<=n;k++){if(k>0)f*=k;s+=Math.pow(x,k)/f}return s}curve(p,Math.exp,-3,2.2,"#f0a04e");curve(p,tay,-3,3,"#5b8def");setText("labTayOut","eˣ 的 "+n+" 阶泰勒多项式（蓝）与 eˣ（橙）。阶数越高，贴合范围越大；x=1 近似="+tay(1).toFixed(5)+"，真值 e≈2.71828。")}
function drawSeries(){var n=Math.round(val("labSerN"));setText("labSerVal",n);var p=setup("labSerCanvas",0,32,-0.2,2.4);if(!p)return;var s=0;p.ctx.strokeStyle="#f0c978";p.ctx.setLineDash([6,6]);p.ctx.beginPath();p.ctx.moveTo(p.X(0),p.Y(2));p.ctx.lineTo(p.X(32),p.Y(2));p.ctx.stroke();p.ctx.setLineDash([]);for(var k=0;k<=n;k++){s+=Math.pow(0.5,k);dot(p,k,s,k===n?"#7ee2a8":"#5b8def")}setText("labSerOut","Σ(1/2)ᵏ 前 "+(n+1)+" 项部分和="+s.toFixed(5)+"，趋向 2。部分和稳定下来，就是级数收敛。")}
function drawGradient(){var t=val("labGradT");setText("labGradVal",t.toFixed(2));var p=setup("labGradCanvas",-3,3,-3,3);if(!p)return;[0.5,1.5,3,5].forEach(function(c){p.ctx.strokeStyle="rgba(91,141,239,.65)";p.ctx.lineWidth=2;p.ctx.beginPath();p.ctx.ellipse(p.X(0),p.Y(0),p.X(Math.sqrt(c))-p.X(0),p.Y(0)-p.Y(Math.sqrt(c/2)),0,0,7);p.ctx.stroke()});var x=1.4*Math.cos(t),y=1.4*Math.sin(t),gx=2*x,gy=4*y;p.ctx.strokeStyle="#f0a04e";p.ctx.lineWidth=4;p.ctx.beginPath();p.ctx.moveTo(p.X(x),p.Y(y));p.ctx.lineTo(p.X(x+gx*0.28),p.Y(y+gy*0.28));p.ctx.stroke();dot(p,x,y,"#f0c978");setText("labGradOut","f(x,y)=x²+2y²，等高线为椭圆。点 ("+x.toFixed(2)+", "+y.toFixed(2)+") 处 ∇f=("+gx.toFixed(2)+", "+gy.toFixed(2)+")，箭头垂直于等高线，指向上升最快方向。")}
var LAB_DRAW=[drawEps,drawSecant,drawDeriv,drawRiemannLab,drawFtc,drawTaylor,drawSeries,drawGradient];
function drawAllLabs(){LAB_DRAW.forEach(function(f){try{f()}catch(e){}})}
["labEps","labSecH","labDerivX","labRieN","labFtcX","labTayN","labSerN","labGradT"].forEach(function(id,i){var e=document.getElementById(id);if(e){e.addEventListener("input",LAB_DRAW[i]);e.addEventListener("change",LAB_DRAW[i])}});

var epsX=document.getElementById("labEpsX");if(epsX){epsX.addEventListener("input",drawEps);epsX.addEventListener("change",drawEps)}

/* 期末组卷 */
var BANK=[
["入门","极限","lim(x→0) sin(5x)/x = ?",["0","1","5","不存在"],2,"重要极限 sin u/u→1，结果为 5。"],
["入门","导数","(ln x)′ = ?",["1/x","x","eˣ","1/x²"],0,"对数导数为 1/x（x>0）。"],
["入门","导数","y=(x²+1)³ 的导数是？",["3(x²+1)²","6x(x²+1)²","6x(x²+1)","2x(x²+1)²"],1,"链式法则：3(x²+1)²·2x。"],
["入门","积分","∫ cos x dx = ?",["−sin x+C","sin x+C","cos x+C","−cos x+C"],1,"sin x 求导得 cos x。"],
["入门","积分","∫₀² 3x² dx = ?",["4","6","8","12"],2,"原函数 x³，代入得 8。"],
["入门","应用","f′>0 的区间上 f 如何？",["递减","递增","恒定","必有极值"],1,"导数为正表示上升。"],
["进阶","极限","lim(x→∞)(1+3/x)ˣ = ?",["e","e³","3","∞"],1,"(1+k/x)ˣ→eᵏ。"],
["进阶","导数","隐函数 x²+y²=1 求 dy/dx = ?",["x/y","−x/y","y/x","−y/x"],1,"两边求导：2x+2y y′=0。"],
["进阶","积分","∫ x eˣ dx = ?",["eˣ(x−1)+C","eˣ(x+1)+C","x eˣ+C","eˣ/x+C"],0,"分部积分 u=x。"],
["进阶","积分","∫ dx/(1+x²) = ?",["ln(1+x²)+C","arctan x+C","1/(1+x²)+C","arcsin x+C"],1,"反正切导数公式。"],
["进阶","级数","Σ 1/n³ 是否收敛？",["发散","收敛","条件收敛","无法判断"],1,"p 级数 p=3>1 收敛。"],
["进阶","多元","f(x,y)=x²y，f_y = ?",["2xy","x²","2x","y²"],1,"对 y 求偏导，x² 视为常数。"],
["进阶","微分方程","y′=2y 的通解是？",["y=2x+C","y=C e²ˣ","y=C eˣ","y=x²+C"],1,"可分离变量，ln|y|=2x+C。"],
["进阶","应用","f″>0 说明曲线？",["上凹","下凹","递增","有拐点"],0,"二阶导数为正，上凹。"],
["专业","极限","ε-δ 定义中 δ 通常依赖于？",["只依赖 x","依赖 ε 与点","不依赖任何量","只依赖函数值"],1,"δ 可依赖 ε 和所讨论的点。"],
["专业","级数","Σ(−1)ⁿ/√n 是？",["绝对收敛","条件收敛","发散","无法判断"],1,"莱布尼茨收敛，绝对值级数发散。"],
["专业","级数","幂级数 Σ xⁿ/n 的收敛半径？",["0","1","e","∞"],1,"比值法得 R=1。"],
["专业","多元","梯度方向是函数？",["下降最快","上升最快","不变方向","切线方向"],1,"梯度指向上升最快。"],
["专业","积分","∫₁^∞ dx/x² = ?",["发散","1","2","1/2"],1,"原函数 −1/x，极限得 1。"],
["专业","微分方程","y″+y=0 的通解含？",["eˣ 与 e⁻ˣ","sin x 与 cos x","x 与 x²","ln x 与 1"],1,"特征方程 r²+1=0。"],
["专业","导数","罗尔定理要求 f(a)=f(b) 且？",["处处可导即可","闭区间连续、开区间可导","二阶可导","导数连续"],1,"连续与可导条件缺一不可。"],
["专业","多元","二重积分交换次序前必须先？",["求导","画积分区域","取对数","用洛必达"],1,"先画区域再定新限。"],
["进阶","极限","lim(x→0)(eˣ−1)/x = ?",["0","1","e","不存在"],1,"等价无穷小 eˣ−1∼x。"],
["入门","应用","曲线 y=x² 在 x=1 处切线斜率？",["1","2","3","4"],1,"y′=2x，x=1 时为 2。"]];
var paper=[],picked={},timer=null,secondsLeft=0,graded=false;
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
function renderExam(){var box=$("#examBox");if(!paper.length){box.innerHTML='<p class="hint">选好层级、题量和时间，点“生成试卷”开始。交卷后自动判分，错题可一键进错题本。</p>';return}
box.innerHTML=paper.map(function(q,i){var opts=q[3].map(function(o,j){var cls="exam-opt"+(picked[i]===j?" picked":"")+(graded?(j===q[4]?" right":picked[i]===j?" wrong":""):"");return '<button class="'+cls+'" data-exam-q="'+i+'" data-exam-o="'+j+'" type="button">'+String.fromCharCode(65+j)+". "+o+"</button>"}).join("");var why=graded?'<p class="quiz-why">'+(picked[i]===q[4]?"✓ 答对。":"✗ 正确答案 "+String.fromCharCode(65+q[4])+"。")+q[5]+"</p>":"";return '<div class="exam-q"><h4><span class="qtag">'+q[0]+" · "+q[1]+"</span>"+(i+1)+". "+q[2]+'</h4><div class="exam-opts">'+opts+"</div>"+why+"</div>"}).join("")}
function stopTimer(){if(timer)clearInterval(timer);timer=null}
function tickText(){var m=Math.floor(secondsLeft/60),s=secondsLeft%60;setText("examTimer","剩余 "+m+":"+(s<10?"0":"")+s)}
function startExam(){var level=$("#examLevel").value,count=+$("#examCount").value,mins=+$("#examMinutes").value;var pool=BANK.filter(function(q){return level==="all"||q[0]===level});paper=shuffle(pool).slice(0,Math.min(count,pool.length));picked={};graded=false;secondsLeft=mins*60;stopTimer();tickText();timer=setInterval(function(){secondsLeft--;tickText();if(secondsLeft<=0){stopTimer();gradeExam()}},1000);setText("examResult","试卷已生成："+paper.length+" 题，限时 "+mins+" 分钟。");renderExam()}
function gradeExam(){if(!paper.length||graded)return;graded=true;stopTimer();var right=0,weak={};paper.forEach(function(q,i){if(picked[i]===q[4])right++;else weak[q[1]]=(weak[q[1]]||0)+1});var score=Math.round(right/paper.length*100);var weakList=Object.keys(weak);var history=load("calc_exam_history",[]);history.unshift({date:new Date().toLocaleString("zh-CN"),score:score,right:right,total:paper.length,weak:weakList});save("calc_exam_history",history.slice(0,20));$("#examResult").innerHTML="得分 <strong>"+score+"</strong> 分（"+right+"/"+paper.length+"）。"+(weakList.length?' 薄弱专题：<span class="weak-tags">'+weakList.map(function(w){return "<span>"+w+" × "+weak[w]+"</span>"}).join("")+"</span>":" 全部答对，状态很好。");renderExam()}
function saveWrong(){if(!graded){setText("examResult","先交卷判分，再把错题存入错题本。");return}var list=load("calc_mistakes",[]),added=0;paper.forEach(function(q,i){if(picked[i]!==q[4]){list.unshift({title:q[2],topic:["极限","导数","积分","级数","多元","微分方程"].indexOf(q[1])>=0?q[1]:"其他",wrong:"期末组卷答错（"+q[0]+"·"+q[1]+"）",right:q[5],date:new Date().toLocaleDateString("zh-CN")});added++}});save("calc_mistakes",list);setText("examResult","已把 "+added+" 道错题存入错题本，去“错题与复习”查看。")}
var examBox=$("#examBox");if(examBox)examBox.addEventListener("click",function(e){var b=e.target.closest("[data-exam-q]");if(!b||graded)return;picked[b.dataset.examQ]=+b.dataset.examO;renderExam()});
if($("#examStart"))$("#examStart").addEventListener("click",startExam);
if($("#examGrade"))$("#examGrade").addEventListener("click",gradeExam);
if($("#examSaveWrong"))$("#examSaveWrong").addEventListener("click",saveWrong);
renderExam();updateContinue();

/* 欢迎页微实验：拖 h，割线逼近切线（Brilliant 式先动手） */
var gateH=document.getElementById("gateH");
function drawGate(){if(!gateH)return;var h=parseFloat(gateH.value),m=2+h;
 var line=document.getElementById("gateTangent"),out=document.getElementById("gateSlope");
 if(line){var dx=150,dy=dx*Math.min(m,3.6)*0.16;line.setAttribute("x1",565-dx);line.setAttribute("y1",40+dy);line.setAttribute("x2",565+dx);line.setAttribute("y2",40-dy);}
 if(out)out.textContent=h<0.12?"斜率 ≈ 2.00 · 这就是导数":"斜率 "+m.toFixed(2);}
if(gateH){gateH.addEventListener("input",drawGate);drawGate();}
var initial=location.hash.replace("#/","")||"welcome";if(VIEWS.indexOf(initial)>=0)go(initial);
})();
