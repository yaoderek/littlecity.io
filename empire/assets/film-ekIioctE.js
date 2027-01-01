import{q as e}from"./mist-DjU-pOA0.js";import{r as t,t as n,y as r}from"./sound-CIIDhcuw.js";import{o as i,s as a}from"./firepool.system-DCt0lyDX.js";import{Z as o,it as s,ot as c,t as l}from"./beats-D4NiqFFL.js";import{a as u,i as d,r as f,t as p}from"./storm.system-CRzvLv16.js";import{A as m,B as h,C as g,D as _,E as v,F as y,I as b,L as x,M as S,N as C,O as w,P as T,R as E,S as D,T as O,V as k,_ as ee,a as te,b as A,c as j,d as M,f as N,g as ne,h as P,i as re,j as ie,k as ae,l as F,m as oe,n as se,o as ce,p as le,r as I,s as L,t as ue,u as de,v as fe,w as pe,x as R,y as me,z as he}from"./score-C5rFK7Xc.js";import{_ as ge,a as _e,b as z,c as B,d as V,f as H,g as ve,h as U,i as ye,l as be,m as W,n as xe,o as Se,p as Ce,r as we,s as Te,u as Ee,v as G,y as De}from"./crew-PRrryrbW.js";import{t as Oe}from"./first-corner-BC54bhyt.js";import{Ur as ke}from"./terrain-ChqinEtU.js";import{h as Ae}from"./houses-BYKg73yU.js";import{at as je,ct as Me,lt as Ne,nt as Pe,ot as Fe,st as Ie,tt as Le}from"./town-life-xOFy-Sqp.js";var Re={from:M.top+.2,whole:M.over+.55},K=M.broke,q=I.touch,ze=q+.95,J=(e,t)=>O(e,t,.12),Be=[[M.falls-.3,-1],[M.falls+.08,-.5],[M.falls+.42,0],[K-.35,.3],[K,1],[K+.6,2],[q+.2,3]],Ve=[[M.over,38],[M.falls-.4,23],[M.falls,16],[K-.2,12.5],[K+.4,9.2],[q-.4,3.2],[q,1.4],[q+.5,.95],[ze,.16],[ze+.4,.02]],He=[[K,1],[q-.4,1.4],[q,2],[ze,6]],Ue=[[M.over,.92],[M.over+.4,.71],[M.falls-.15,.49],[M.falls+.25,.36],[K-.4,.23],[K-.04,.06],[K+.35,.17],[q,.2]],We=[[M.top,-36],[M.over,-30.8],[M.over+.45,-21.6],[M.falls,-11.8],[M.falls+.5,-2.8],[K,8],[K+.42,14.8],[q-.4,19.4],[q-.05,22.9],[q+.3,23.4],[q+6,23.4]],Ge=[[M.over,54.4],[M.falls,56.6],[q,56.8],[q+6,56.8]],Ke=[[q-.1,0],[q+.5,1.6],[ze,2.2],[ze+1,2]],qe=R(Re.from).curl,Je=new Map;function Ye(e){if(e<Re.from||e>ze+.4)return null;let t=Je.get(e);if(t)return t;let n=G(Re.from,Re.whole,e),r=R(Math.min(e,M.falls)),i=J(Ge,e),a=J(Be,e),o=e*1.5,s=[a-.55*G(1.75,1.1,a),a,Math.min(3,a+W(.8,.45,G(.3,.9,a)))],c={face:C(qe),back:ae(qe)},l=[.55,1,.94].map((e,t)=>b(c,x(s[t],W(t?e:W(e,.27,G(.9,1.5,a)),.8,G(2.2,3,a))),n)),u=1.05*G(.5,1.4,a)*(1-G(q,ze,e));for(let e of[l[0].face,l[0].back])for(let t of e)t[0]-=u;let d=G(M.top,M.falls+.6,e),f=G(1.4,2.2,a),p={at:[r.at[0],W(r.at[1],-.15,n),0],yaw:0,tall:W(r.tall,J(Ve,e),n),long:340,fall:1,seed:.9,curl:qe,foam:.62,foot:W(W(r.foot??0,5,G(Re.from,M.over,e)),-9,G(M.over+.45,M.falls+.1,e)),over:(r.over??0)*(1-n),ragged:{k:W(r.ragged.k,.12,G(Re.from-.1,M.over+.2,e)),bend:W(r.ragged.bend,60,n),run:o},ages:{at:l,age:s,x:i-r.at[0],near:13,far:20,long:W(1,J(He,e),n),lobes:2.2*f*G(.1,3,J(Ve,e)),between:[35-r.at[0],65-r.at[0],0]},dawn:[1,.86,.5,.95*d*n]},m=J(Ue,e),h=T(p,[],(i-r.at[0])/340,m)[2],g=J(We,e)-h+J(Ke,e);return p.at=[p.at[0],p.at[1],W(r.at[2],g,n)],p.ages={...p.ages,between:[35-r.at[0],65-r.at[0],G(-13,-5,p.at[2]+.4*p.tall)]},Je.size>900&&Je.clear(),Je.set(e,p),p}function Xe(e){let t=Ye(Math.max(e,Re.from+.001)),n=G(Re.from,M.over+.35,e),r=J(Ge,e),i=J(We,e),a=me(Math.min(e,M.falls));if(!t)return{at:[r,0,i],yaw:0,pitch:0,roll:0};let o=(r-t.at[0])/t.long,s=J(Ue,e),c=T(t,[],o,s),l=Math.min(.08,1.2/Math.max(6,t.tall*2)),u=T(t,[],o,Te(s-l*1.4,0,1)),d=T(t,[],o,Te(s+l*1.4,0,1)),f=T(t,[],o-.8/340,s),p=T(t,[],o+.8/340,s),m=G(6,2.5,t.tall),h=[.16*Math.sin(e*2.1),(u[1]-d[1])*W(.8,.35,m),Math.max(.35,u[2]-d[2])+.25],_=[-(p[1]-f[1])*.6+.1*Math.sin(e*3.1),1.6,0],v=g(h,_),y=g(a.fwd,a.up);return{at:[W(a.at[0],c[0],n),W(a.at[1],c[1]-W(.12,-.05,G(K,K+.4,e)),n),W(a.at[2],c[2],n)],yaw:W(y.yaw,v.yaw,n),pitch:W(y.pitch,v.pitch,n),roll:W(y.roll,v.roll,n)}}var Ze=I.sand;function Qe(e){if(e<M.top-.4||e>=Ze)return null;let t=q;return{up:J([[t-.9,-9],[t-.35,-1],[t+.15,2.2],[t+.65,2.8],[t+.9,3],[t+1.15,2.8],[t+1.6,1.9],[t+2.1,-.4],[t+2.45,-1.6]],e),back:13*G(M.top-.4,M.over+.5,e)*(1-G(t-.9,t-.2,e)),wet:J([[t-1,.6],[t-.35,.8],[t+.15,2.4],[t+.65,2.9],[t+.9,3.1],[t+6,3.1]],e),sheet:G(t-.8,t-.1,e)*(1-G(Ze-.75,Ze-.1,e)),foam:G(t+.8,t+1.2,e)*(1-G(t+1.4,Ze-.1,e)),damp:1,torn:G(t-.4,t+.6,e)*.8+.2}}var $e=M.falls,Y=I.touch-$e,et=34,tt=e=>((e+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,nt=Math.PI/180;function rt(e,t){let n=e.her(F(I.touch));return{flip:t,from:[56.81,-10.59],to:[n.x-e.dir.x*et,n.z-e.dir.z*et],turn:Math.atan2(e.dir.x,e.dir.z),sea:e.sea}}function it(e){let t=e.eye(F(I.sand)).eye,n=e.her(F(I.sand));return(t[0]-n.x)*e.dir.z-(t[2]-n.z)*e.dir.x>0}function at(e,t,n,r){let i=t-e.to[0],a=r-e.to[1],o=Math.cos(e.turn),s=Math.sin(e.turn),c=i*o-a*s;return[e.from[0]+(e.flip?-c:c),n-e.sea,e.from[1]+i*s+a*o]}var X={x:26,z:-22,wide:48,long:56};function ot(e,t){let{wide:n,long:r}=X,i=Math.cos(e.turn),a=Math.sin(e.turn),o=new Uint8Array((n+32)*(r+32)),s=n+32,c=new Uint8Array(n*r);for(let n=0;n<r+32;n++)for(let r=0;r<s;r++){let c=(X.x+r-16+.5-e.from[0])*(e.flip?-1:1),l=X.z+n-16+.5-e.from[1];o[n*s+r]=t(e.to[0]+c*i+l*a,e.to[1]-c*a+l*i)}for(let e=0;e<r;e++)for(let t=0;t<n;t++){let r=o[(e+16)*s+t+16],i=r>0,a=16;for(let n=1;n<a+1&&n<=16;n++)for(let r=-n;r<=n;r++)for(let[c,l]of[[r,-n],[r,n],[-n,r],[n,r]])o[(e+16+l)*s+t+16+c]>0!==i&&(a=Math.min(a,Math.hypot(c,l)-.5));r===2&&(a=16),c[e*n+t]=Math.round(((i?a:-a)+16)*7.96875)}return c}var st=(e,t)=>at(e,t.x,t.y,t.z);function ct(e,t,n){let r=Math.cos(e.turn),i=Math.sin(e.turn),a=e.flip?-1:1,o=(t.eye[0]-e.from[0])*a,s=t.eye[2]-e.from[1],c=z([t.at[0]-t.eye[0],t.at[1]-t.eye[1],t.at[2]-t.eye[2]]),l=c[0]*a*r+c[2]*i,u=-c[0]*a*i+c[2]*r;return{eye:[e.to[0]+o*r+s*i,t.eye[1]+e.sea,e.to[1]-o*i+s*r],yaw:Math.atan2(-l,-u)/nt,pitch:Math.asin(Te(c[1],-1,1))/nt,fov:2*Math.atan(Math.tan(t.fov*nt/2)*lt(n))/nt,roll:-(t.roll??0)*a}}var lt=e=>e<1.15?Math.min(1.7,Math.sqrt(1.15/e)*1.06):1,ut=I.length-.32;function dt(e,t,n){let r=F(n),i=e.eye(Math.max(r,F(I.sand))),a=e.her(r),o=O([[I.touch,0],[I.down,1],[I.length-.9,0]],n,.4)*G(ut-.1,ut-1.7,n),s=o*.21*(t?1:-1),c=1-.14*o;if(o<1e-4)return i;let l=(i.eye[0]-a.x)*c,u=(i.eye[2]-a.z)*c,d=Math.cos(s),f=Math.sin(s);return{...i,eye:[a.x+l*d+u*f,i.eye[1]+.25*o,a.z-l*f+u*d],yaw:i.yaw+s/nt}}var ft={far:32,sky:.62},pt=6e3,mt=.35;function ht(e,t,n){if(!t||!n||e<I.under)return null;let r=st(n,t.her(F(I.touch))),i=G(I.under,M.top-.35,e);return{at:[r[0],r[2]+6],far:ft.far*i+pt*G(M.top-.35,M.over+.1,e)**3,sky:ft.sky*i+.26*G(M.top-.1,M.over+.3,e)}}function gt(e,t,n,r=0){let i=e-$e,a=Xe(Math.min(e,ze)),o=P(Math.min(e,$e),r),s=t&&n?t.her(F(e)):null,c=t&&n?st(n,t.her(F(I.touch))):[a.at[0],.1,a.at[2]],l=s&&n?st(n,s):c,u=G(Y-.3,Y+.15,i),d=i-Y,f=n?.flip?-1:1,p=s??{yaw:0,pitch:0,roll:.3},m=s&&n?tt((s.yaw-n.turn)*f):0,h=d>0?1-G(.9,1.25,d):0;return{her:{...o,at:[W(a.at[0],l[0],u),Math.max(W(a.at[1],l[1],u),l[1]-.4*(1-u)),W(a.at[2],l[2],u)],yaw:a.yaw+tt(m-a.yaw)*G(Y-.75,Y+.25,i),pitch:W(a.pitch,-p.pitch,u)+.2*Math.exp(-3.4*d)*Math.sin(7.5*d)*h,roll:W(a.roll,p.roll*f,u)+f*.34*Math.exp(-2.6*d)*Math.sin(5.4*d)*h,up:!1,fill:W(o.fill??.6,.4,G(0,1,i))},sands:Qe(e),clear:{at:[c[0],c[2]+6],far:ft.far+pt+1e4*G(Y-.6,Y-.15,i)**3,sky:W(ft.sky+.26,1,G(.4,Y-.2,i))},day:W(mt,1,G(.2,Y-.15,i))}}var _t=[[0,`M.462 -.875 .435 -.864Q.415 -.854 .408 -.842Q.4 -.829 .4 -.806V-.187Q.4 -.153 .415 -.139Q.43 -.124 .458 -.124H.543Q.578 -.124 .602 -.134Q.626 -.143 .644 -.166Q.661 -.188 .676 -.224L.706 -.296Q.719 -.327 .739 -.337Q.759 -.346 .784 -.341Q.81 -.335 .821 -.313Q.832 -.291 .824 -.258L.773 -.061Q.762 -.016 .744 .004Q.725 .025 .691 .025Q.669 .025 .65 .019Q.631 .012 .609 .006Q.588 0 .557 0H.105Q.072 0 .055 -.016Q.038 -.031 .038 -.06Q.038 -.105 .079 -.125L.107 -.136Q.126 -.146 .133 -.158Q.141 -.171 .141 -.194V-.806Q.141 -.829 .133 -.842Q.126 -.854 .107 -.864L.079 -.875Q.038 -.895 .038 -.94Q.038 -.969 .055 -.984Q.072 -1 .105 -1H.437Q.47 -1 .486 -.984Q.503 -.969 .503 -.94Q.503 -.896 .462 -.875Z`],[.836,`M.319 -.594V-.169Q.319 -.138 .324 -.126Q.329 -.114 .339 -.108L.35 -.102Q.365 -.091 .372 -.08Q.38 -.068 .38 -.05Q.38 -.026 .366 -.013Q.351 0 .327 0H.081Q.057 0 .043 -.013Q.029 -.026 .029 -.05Q.029 -.068 .036 -.08Q.044 -.091 .058 -.102L.07 -.108Q.08 -.114 .085 -.126Q.09 -.138 .09 -.169V-.42Q.09 -.446 .084 -.456Q.079 -.467 .066 -.474L.05 -.477Q.034 -.486 .028 -.497Q.021 -.507 .021 -.522Q.021 -.54 .032 -.554Q.043 -.567 .069 -.578L.186 -.624Q.218 -.637 .237 -.642Q.256 -.647 .271 -.647Q.295 -.647 .307 -.633Q.319 -.618 .319 -.594Z`],[1.225,`M.045 -.519 .025 -.526Q.007 -.534 .001 -.548Q-.004 -.561 -.004 -.58Q-.004 -.604 .013 -.619Q.029 -.634 .055 -.634H.075Q.087 -.634 .097 -.643Q.107 -.651 .124 -.676L.172 -.75Q.191 -.776 .21 -.79Q.23 -.803 .251 -.803Q.273 -.803 .287 -.789Q.3 -.775 .3 -.745V-.239Q.3 -.196 .315 -.175Q.33 -.155 .361 -.155Q.38 -.155 .393 -.163Q.407 -.171 .417 -.182Q.428 -.192 .437 -.2Q.447 -.209 .457 -.209Q.469 -.209 .475 -.199Q.481 -.189 .481 -.165Q.481 -.119 .454 -.078Q.426 -.037 .379 -.011Q.332 .014 .272 .014Q.172 .014 .121 -.037Q.071 -.088 .071 -.199V-.464Q.071 -.487 .067 -.499Q.063 -.511 .045 -.519ZM.218 -.517V-.634H.433Q.458 -.634 .472 -.623Q.486 -.612 .486 -.591Q.486 -.56 .46 -.538Q.434 -.517 .374 -.517Z`],[1.715,`M.045 -.519 .025 -.526Q.007 -.534 .001 -.548Q-.004 -.561 -.004 -.58Q-.004 -.604 .013 -.619Q.029 -.634 .055 -.634H.075Q.087 -.634 .097 -.643Q.107 -.651 .124 -.676L.172 -.75Q.191 -.776 .21 -.79Q.23 -.803 .251 -.803Q.273 -.803 .287 -.789Q.3 -.775 .3 -.745V-.239Q.3 -.196 .315 -.175Q.33 -.155 .361 -.155Q.38 -.155 .393 -.163Q.407 -.171 .417 -.182Q.428 -.192 .437 -.2Q.447 -.209 .457 -.209Q.469 -.209 .475 -.199Q.481 -.189 .481 -.165Q.481 -.119 .454 -.078Q.426 -.037 .379 -.011Q.332 .014 .272 .014Q.172 .014 .121 -.037Q.071 -.088 .071 -.199V-.464Q.071 -.487 .067 -.499Q.063 -.511 .045 -.519ZM.218 -.517V-.634H.433Q.458 -.634 .472 -.623Q.486 -.612 .486 -.591Q.486 -.56 .46 -.538Q.434 -.517 .374 -.517Z`],[2.205,`M.317 -1.017V-.169Q.317 -.138 .322 -.126Q.327 -.114 .337 -.108L.35 -.101Q.364 -.091 .371 -.08Q.378 -.068 .378 -.05Q.378 -.026 .364 -.013Q.35 0 .326 0H.08Q.055 0 .041 -.013Q.027 -.026 .027 -.05Q.027 -.068 .035 -.08Q.042 -.091 .056 -.101L.069 -.108Q.079 -.114 .084 -.126Q.088 -.138 .088 -.169V-.844Q.088 -.87 .083 -.881Q.077 -.891 .065 -.898L.049 -.901Q.032 -.91 .026 -.921Q.019 -.931 .019 -.946Q.019 -.964 .03 -.977Q.041 -.991 .068 -1.002L.185 -1.048Q.217 -1.061 .236 -1.066Q.254 -1.07 .27 -1.07Q.293 -1.07 .305 -1.056Q.317 -1.041 .317 -1.017Z`],[2.593,`M.641 -.407Q.641 -.354 .613 -.324Q.585 -.295 .534 -.295H.177V-.379H.368Q.409 -.379 .409 -.421Q.409 -.477 .385 -.505Q.362 -.534 .329 -.534Q.302 -.534 .28 -.517Q.258 -.5 .245 -.467Q.232 -.433 .232 -.381Q.232 -.266 .283 -.209Q.334 -.152 .418 -.152Q.462 -.152 .502 -.17Q.542 -.188 .569 -.218Q.584 -.232 .594 -.237Q.604 -.242 .613 -.242Q.624 -.242 .632 -.233Q.64 -.223 .639 -.203Q.638 -.147 .603 -.097Q.567 -.048 .503 -.017Q.439 .014 .352 .014Q.253 .014 .179 -.026Q.105 -.067 .065 -.14Q.025 -.214 .025 -.311Q.025 -.407 .063 -.484Q.102 -.56 .177 -.604Q.252 -.648 .361 -.648Q.448 -.648 .51 -.616Q.573 -.584 .607 -.529Q.641 -.474 .641 -.407Z`],[3.504,`M.278 -.563H.514Q.541 -.563 .555 -.577Q.569 -.59 .577 -.625Q.586 -.653 .599 -.664Q.613 -.675 .631 -.675Q.672 -.676 .683 -.627L.726 -.435Q.733 -.404 .725 -.385Q.716 -.366 .696 -.359Q.677 -.352 .657 -.36Q.637 -.368 .624 -.387Q.611 -.409 .598 -.421Q.585 -.433 .568 -.439Q.551 -.444 .523 -.444H.278ZM.038 -.94Q.038 -.969 .055 -.984Q.072 -1 .105 -1H.58Q.612 -1 .633 -1.007Q.654 -1.014 .672 -1.02Q.691 -1.026 .712 -1.026Q.748 -1.026 .766 -1.006Q.783 -.986 .796 -.94L.839 -.78Q.846 -.751 .834 -.732Q.822 -.714 .798 -.708Q.772 -.702 .751 -.711Q.73 -.72 .717 -.751Q.7 -.792 .685 -.818Q.671 -.843 .653 -.857Q.636 -.871 .614 -.875Q.592 -.88 .562 -.88H.4V-.226Q.4 -.173 .425 -.146Q.449 -.12 .494 -.12H.577Q.623 -.12 .653 -.131Q.682 -.143 .704 -.176Q.726 -.209 .747 -.27Q.758 -.301 .778 -.311Q.797 -.32 .824 -.314Q.852 -.308 .862 -.286Q.873 -.264 .864 -.231L.821 -.062Q.809 -.017 .791 .004Q.773 .025 .735 .025Q.715 .025 .697 .019Q.679 .012 .657 .006Q.636 0 .605 0H.105Q.072 0 .055 -.016Q.038 -.031 .038 -.06Q.038 -.105 .079 -.125L.107 -.136Q.126 -.146 .133 -.158Q.141 -.171 .141 -.194V-.806Q.141 -.829 .133 -.842Q.126 -.854 .107 -.864L.079 -.875Q.038 -.895 .038 -.94Z`],[4.385,`M.319 -.593V-.169Q.319 -.136 .323 -.122Q.326 -.109 .337 -.102L.351 -.094Q.374 -.077 .374 -.05Q.374 0 .327 0H.081Q.057 0 .043 -.013Q.029 -.026 .029 -.05Q.029 -.068 .036 -.08Q.044 -.091 .058 -.101L.07 -.108Q.081 -.114 .085 -.126Q.09 -.138 .09 -.169V-.42Q.09 -.446 .085 -.457Q.079 -.467 .066 -.474L.05 -.477Q.034 -.487 .027 -.497Q.021 -.507 .021 -.523Q.021 -.541 .031 -.554Q.042 -.567 .069 -.578L.186 -.624Q.219 -.637 .237 -.642Q.256 -.647 .271 -.647Q.295 -.647 .307 -.632Q.319 -.617 .319 -.593ZM.298 -.416 .256 -.468 .283 -.497Q.362 -.581 .426 -.615Q.489 -.648 .547 -.648Q.626 -.648 .672 -.594Q.718 -.54 .718 -.443V-.169Q.718 -.136 .722 -.122Q.725 -.109 .736 -.102L.75 -.094Q.773 -.077 .773 -.05Q.773 0 .726 0H.481Q.434 0 .434 -.05Q.434 -.077 .457 -.094L.471 -.102Q.481 -.109 .485 -.122Q.489 -.136 .489 -.169V-.385Q.489 -.431 .47 -.456Q.45 -.48 .416 -.48Q.392 -.48 .368 -.469Q.343 -.459 .32 -.436ZM.697 -.418 .654 -.47 .683 -.499Q.761 -.581 .82 -.615Q.878 -.648 .935 -.648Q1.011 -.648 1.048 -.603Q1.084 -.557 1.093 -.476L1.128 -.169Q1.131 -.138 1.134 -.126Q1.138 -.114 1.147 -.108L1.16 -.101Q1.174 -.091 1.181 -.079Q1.189 -.068 1.189 -.05Q1.189 -.026 1.175 -.013Q1.161 0 1.137 0H.89Q.843 0 .843 -.05Q.843 -.076 .866 -.094L.88 -.102Q.891 -.109 .896 -.121Q.902 -.133 .898 -.163L.87 -.384Q.864 -.432 .848 -.456Q.832 -.48 .799 -.48Q.781 -.48 .761 -.47Q.742 -.46 .719 -.439Z`],[5.576,`M.295 -.593V-.529L.305 -.506V.164Q.305 .196 .309 .208Q.314 .219 .324 .226L.341 .232Q.355 .242 .363 .254Q.37 .266 .37 .284Q.37 .307 .356 .32Q.342 .333 .318 .333H.067Q.043 .333 .029 .32Q.015 .307 .015 .284Q.015 .266 .022 .254Q.03 .243 .043 .232L.056 .226Q.066 .22 .071 .208Q.076 .196 .076 .164V-.42Q.076 -.446 .07 -.457Q.065 -.467 .052 -.474L.036 -.477Q.02 -.487 .013 -.497Q.006 -.507 .006 -.523Q.006 -.541 .017 -.554Q.028 -.566 .055 -.578L.157 -.621Q.19 -.636 .21 -.641Q.231 -.647 .246 -.647Q.27 -.647 .282 -.632Q.295 -.617 .295 -.593ZM.263 -.409 .223 -.459Q.274 -.548 .341 -.598Q.407 -.648 .494 -.648Q.568 -.648 .624 -.61Q.679 -.572 .711 -.501Q.742 -.431 .742 -.335Q.742 -.222 .703 -.143Q.664 -.064 .595 -.023Q.526 .018 .436 .018Q.362 .018 .306 -.017Q.25 -.052 .21 -.12L.271 -.199Q.297 -.149 .326 -.128Q.356 -.107 .391 -.107Q.424 -.107 .45 -.131Q.476 -.154 .491 -.199Q.506 -.244 .506 -.308Q.506 -.376 .49 -.419Q.474 -.463 .447 -.485Q.42 -.507 .385 -.507Q.347 -.507 .316 -.483Q.286 -.459 .263 -.409Z`],[6.347,`M.319 -.593V-.169Q.319 -.138 .324 -.126Q.328 -.114 .339 -.108L.351 -.101Q.365 -.092 .372 -.08Q.38 -.068 .38 -.05Q.38 -.026 .366 -.013Q.352 0 .328 0H.081Q.056 0 .043 -.013Q.029 -.026 .029 -.05Q.029 -.068 .036 -.08Q.044 -.092 .058 -.101L.07 -.108Q.081 -.114 .085 -.126Q.09 -.138 .09 -.169V-.42Q.09 -.446 .085 -.457Q.079 -.467 .066 -.474L.05 -.477Q.034 -.487 .027 -.497Q.021 -.507 .021 -.523Q.021 -.541 .031 -.554Q.042 -.567 .069 -.578L.186 -.624Q.219 -.637 .237 -.642Q.256 -.647 .271 -.647Q.295 -.647 .307 -.632Q.319 -.617 .319 -.593ZM.2 -.713Q.138 -.713 .101 -.748Q.065 -.782 .065 -.84Q.065 -.898 .101 -.932Q.138 -.967 .2 -.967Q.263 -.967 .299 -.932Q.336 -.898 .336 -.84Q.336 -.782 .299 -.748Q.263 -.713 .2 -.713Z`],[6.737,`M.292 -.348Q.292 -.452 .317 -.518Q.341 -.585 .383 -.616Q.425 -.648 .477 -.648Q.538 -.648 .572 -.608Q.605 -.568 .605 -.489Q.605 -.414 .577 -.379Q.549 -.344 .504 -.344Q.456 -.344 .431 -.367Q.407 -.39 .407 -.43V-.457Q.407 -.476 .4 -.485Q.393 -.494 .379 -.494Q.362 -.494 .348 -.479Q.335 -.465 .327 -.435Q.319 -.406 .319 -.362ZM.305 -.586 .319 -.453V-.169Q.319 -.14 .327 -.126Q.335 -.111 .354 -.108L.395 -.101Q.418 -.098 .428 -.084Q.438 -.07 .438 -.05Q.438 -.028 .424 -.014Q.411 0 .384 0H.081Q.057 0 .043 -.013Q.029 -.026 .029 -.05Q.029 -.068 .036 -.08Q.044 -.091 .058 -.101L.07 -.108Q.081 -.114 .085 -.126Q.09 -.138 .09 -.169V-.42Q.09 -.446 .085 -.457Q.079 -.467 .066 -.474L.05 -.477Q.034 -.487 .027 -.497Q.021 -.507 .021 -.523Q.021 -.541 .032 -.554Q.043 -.567 .069 -.578L.192 -.627Q.218 -.637 .236 -.642Q.255 -.647 .266 -.647Q.283 -.647 .292 -.634Q.301 -.622 .305 -.586Z`],[7.346,`M.641 -.407Q.641 -.354 .613 -.324Q.585 -.295 .534 -.295H.177V-.379H.368Q.409 -.379 .409 -.421Q.409 -.477 .385 -.505Q.362 -.534 .329 -.534Q.302 -.534 .28 -.517Q.258 -.5 .245 -.467Q.232 -.433 .232 -.381Q.232 -.266 .283 -.209Q.334 -.152 .418 -.152Q.462 -.152 .502 -.17Q.542 -.188 .569 -.218Q.584 -.232 .594 -.237Q.604 -.242 .613 -.242Q.624 -.242 .632 -.233Q.64 -.223 .639 -.203Q.638 -.147 .603 -.097Q.567 -.048 .503 -.017Q.439 .014 .352 .014Q.253 .014 .179 -.026Q.105 -.067 .065 -.14Q.025 -.214 .025 -.311Q.025 -.407 .063 -.484Q.102 -.56 .177 -.604Q.252 -.648 .361 -.648Q.448 -.648 .51 -.616Q.573 -.584 .607 -.529Q.641 -.474 .641 -.407Z`]],vt=8.01,yt=[_t[1][0]+.19,-1.02],bt=.4,xt={wide:2.1,up:1.6,down:.75},Z=null;function St(e,t){if(Z?.s===e)return Z;let n=Math.ceil(xt.wide*e),r=Math.ceil((xt.up+xt.down)*e),i=_t.length,a=document.createElement(`canvas`);[a.width,a.height]=[n*(i+1),r*2],Z={s:e,sheet:a,w:n,h:r};let o=a.getContext(`2d`);if(!o)return Z;let s=(t,i,a)=>{o.save(),o.beginPath(),o.rect(t*n,i*r,n,r),o.clip(),o.translate(t*n,i*r),o.scale(e,e),o.translate(bt,xt.up),o.lineJoin=`round`,a(),o.restore()};return _t.forEach(([,t],n)=>{let r=new Path2D(t);s(n,0,()=>{[o.shadowColor,o.shadowBlur,o.shadowOffsetY]=[`rgba(120,50,70,0.55)`,e*.2,e*.05],o.fillStyle=o.strokeStyle=`#6b3350`,o.lineWidth=.085,o.stroke(r),o.fill(r)}),s(n,1,()=>{let e=o.createLinearGradient(0,-1.15,0,.3);e.addColorStop(0,`#fffbe9`),e.addColorStop(.55,`#ffeec4`),e.addColorStop(1,`#ffc983`),o.fillStyle=e,o.fill(r)})}),s(i,0,()=>{o.translate(.6,-.4);let e=o.createRadialGradient(0,0,.02,0,0,.75);e.addColorStop(0,`rgba(255,236,170,0.95)`),e.addColorStop(.3,`rgba(255,214,130,0.45)`),e.addColorStop(1,`rgba(255,200,120,0)`),o.fillStyle=e,o.fillRect(-.8,-.8,1.6,1.6),o.strokeStyle=t,o.lineWidth=.035,o.fillStyle=`#ffe58a`,o.beginPath(),o.rect(-.1,-.1,.2,.22),o.fill(),o.stroke(),o.fillStyle=t,o.beginPath(),o.moveTo(-.16,-.1),o.lineTo(0,-.27),o.lineTo(.16,-.1),o.closePath(),o.fill(),o.stroke()}),Z}function Ct(){Z&&(Z.sheet.width=Z.sheet.height=0),Z=null}function wt(e,t,n,r,i,a,o,s){let c=i/vt,l=St(c*s,a),u=e.globalAlpha,d=G(0,.3,t)*(1-G(.6,1,o)),f=(t,a,o,d,f)=>{f<=0||(e.globalAlpha=u*f,e.drawImage(l.sheet,t*l.w,a*l.h,l.w,l.h,n-i/2+(o-bt)*c,r+(.5+d-xt.up)*c,l.w/s,l.h/s))};for(let e of[0,1])_t.forEach(([n],r)=>{let i=Math.abs(n-_t[1][0])/vt,a=G(.1+i*.65,.4+i*.65,t),s=G(i*.4,.6+i*.4,o);f(r,e,n,.12*(1-a)-.12*s,a*(1-s))});f(_t.length,0,yt[0]-.6,yt[1]+.4,d),e.globalAlpha=u}var Tt=Math.PI/180,Et=L.from-.3,Dt=class{canvas=document.createElement(`canvas`);g;yaw=null;tower=null;across=1;tried=0;placed=null;constructor(e){this.canvas.dataset.ui=`opening-morning`,this.canvas.style.cssText=`position:fixed;inset:0;width:100%;height:100%;z-index:2147482970;pointer-events:none;`,e.append(this.canvas),this.g=this.canvas.getContext(`2d`)}stand(e,t,n){if(this.tower)return;let r=document.createElement(`canvas`),i=r.getContext(`2d`);if([r.width,r.height,this.across]=[e.w,e.h,e.across],!i)return;let a=i.createImageData(e.w,e.h),o=[1,3,5].map(e=>parseInt(t.slice(e,e+2),16));for(let t=0;t<e.h;t++)for(let r=0;r<e.w;r++)e.on[t*e.w+r]&&a.data.set([...o,255*G(.97,.5,t/e.h)],(t*e.w+(n?e.w-1-r:r))*4);i.putImageData(a,0,0),this.tower=r}draw(e,t,n,r,i=e,a=1){let o=this.g,s=this.canvas.clientWidth,c=this.canvas.clientHeight,l=Math.min(2,window.devicePixelRatio||1);if(!o||!s)return;this.canvas.width!==Math.round(s*l)&&([this.canvas.width,this.canvas.height]=[Math.round(s*l),Math.round(c*l)]),o.setTransform(l,0,0,l,0,0),o.clearRect(0,0,s,c);let u=(e,t)=>wt(o,e,s*(s<c?.585:.53),c*.2,Math.min(s*(s<c?.74:.82),860,c*.95),n,t,l);if(e<Et&&this.tried<3&&(this.tried++,u(1,0)),e<Et||e>=L.gone||!t)return;this.yaw===null&&(this.yaw=t.yaw+r*-1);let d=c/2/Math.tan(t.fov*Tt/2),f=c/2+Math.tan(t.pitch*Tt)*d,p=1-G(L.go,L.gone,e),m=(this.yaw+r*(s<c?-8:-24)-t.yaw)*Tt,h=s/2-Math.tan(m)*d,g=Math.tan(11*Tt)*d;Math.abs(m)<1&&g<c*2&&(o.globalAlpha=.55*p*G(Et,Et+.8,e),this.tower&&o.drawImage(this.tower,h-g*this.across/2,f-g,g*this.across,g),o.globalAlpha=1);let _=Math.floor(e*12);o.globalAlpha=.85*p*G(Et+.2,Et+1,e),o.strokeStyle=n,o.lineCap=`round`;for(let t=0;t<6;t++){let n=(.012+.012*V(t,2))*Math.max(s,c)*.6,r=s*(.12+.13*t+.05*V(t,3))+(e-38.7)*s*.012*(1+V(t,4)),i=f-g*(.5+1.1*V(t,5))-4*Math.sin(e+t),a=i>c*.05&&i<c*.42?c*(.02+.045*V(t,7)):i,l=Math.sin(_*.9+t*2)*.35+.25;o.lineWidth=Math.max(1.4,n*.11),o.beginPath(),o.moveTo(r-n,a-n*l),o.quadraticCurveTo(r-n*.45,a-n*(l+.35),r,a),o.quadraticCurveTo(r+n*.45,a-n*(l+.35),r+n,a-n*l),o.stroke()}this.placed={title:[s*(s<c?.585:.53),c*.2,Math.min(s*(s<c?.74:.82),860,c*.95)],tower:[Math.round(h),Math.round(g)],horizon:Math.round(f)},o.globalAlpha=a;let v=Te((i-L.from)/(L.to-L.from));v>0&&a>0&&u(v,Te((i-L.go)/(L.gone-L.go))),o.globalAlpha=1}release(){Ct(),this.canvas.width=this.canvas.height=0,this.canvas.remove()}},Ot=`#version 300 es
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
precision highp sampler2DShadow;
uniform sampler3D tNoise;   // r, g: smooth chance, two grains; b, a: lumps (1 at a lump's middle, 0 between), two sizes
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uT, uTwo;
uniform vec3 uSun;          // toward the light
uniform vec3 uLit, uShade, uDeep, uRim;
uniform vec4 uRimK;         // x how much, y where the rim begins (0 the middle to 1 the edge), z lamplight in windows, w
uniform vec4 uAirA, uAirB;  // the far air toward the light and away from it; w: from this far, and over so far
uniform vec4 uAirC;         // rgb the air low over the sea; w how thick
uniform vec4 uEmber;        // a lantern: where, and how far it reaches
uniform vec3 uEmberC;
vec4 no3(vec3 p){ return texture(tNoise, p); }
float h1(float n){ return fract(sin(n * 127.1 + 74.7) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`,kt=Ot+`float cut(float x, float w){ float f = max(fwidth(x), w); return smoothstep(-f, f, x); }
`,At=`
/** How far inside a drawn, clawed edge a point lies (more than 0: inside). p.x runs along the edge, p.y out from it; one claw a unit, hooked by \`hook\`. */
float claws(vec2 p, float hook, float seed){
  float best = -p.y;
  float s = 1.0;
  for (int o = 0; o < 3; o++) {
    vec2 q = p * s; q.x += seed * 7.3 + float(o) * 3.7;
    float bend = hook * q.y * abs(q.y) * 0.5;
    float x = q.x + bend, c = floor(x);
    for (int i = -1; i <= 1; i++) {
      float id = c + float(i), r = h1(id + seed * 13.0 + float(o) * 51.0), r2 = h1(id * 1.7 + 9.0 + seed);
      float len = (0.35 + 1.25 * r * r) * (o == 0 ? 1.15 : 0.9);
      float w = (0.36 + 0.2 * r2) * pow(clamp(1.0 - max(q.y, 0.0) / len, 0.0, 1.0), 0.62);
      float in_ = w - abs(x - id - 0.5 - (r2 - 0.5) * 0.3);
      if (q.y < len) best = max(best, in_ / s * (o == 0 ? 1.0 : 0.95));
    }
    s *= 2.15;
  }
  return best;
}
`,jt=`
uniform vec4 uStars;                  // rgb, how many
vec3 stars(vec3 c, float az, float y){
  if (uStars.w <= 0.0) return c;
  for (int k = 0; k < 2; k++) {
    float sc = k == 0 ? 17.0 : 41.0;
    vec2 g = vec2(az * sc * sqrt(max(0.05, 1.0 - y * y)), asin(clamp(y, -1.0, 1.0)) * sc * 1.1), i = floor(g), f = fract(g) - 0.5;
    float r = h2(i + float(k) * 61.0); f -= (vec2(h2(i + 3.0), h2(i + 8.0)) - 0.5) * 0.6;
    float tw = 0.75 + 0.25 * sin(uTwo * 3.0 + r * 40.0), z = (0.035 + 0.085 * pow(h2(i + 5.0), 3.0)) * tw * (k == 0 ? 1.0 : 0.9);
    float st = max(1.0 - smoothstep(z * 0.55, z * 0.55 + 0.02, length(f)), (k == 0 ? 1.0 : 0.0) * (1.0 - smoothstep(0.0, 0.012, abs(f.x * f.y) * 6.0 + max(abs(f.x), abs(f.y)) * 0.2 - z * 0.42)));
    c = mix(c, uStars.rgb, st * step(1.0 - uStars.w, r) * smoothstep(0.01, 0.14, y));
  }
  return c;
}
`,Mt=At+`
uniform vec4 uGone;        // the dark running over the world: x, z of where it comes from, how far it has come, 1 on
uniform vec3 uGoneC, uGoneL;   // its own dark, and what is left of the light in it
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
uniform mat4 uShadowVP;
uniform sampler2DShadow tShadow;
uniform float uShadowOn;
float shadowAt(vec3 p, vec3 n){
  if (uShadowOn < 0.5) return 1.0;
  vec4 q = uShadowVP * vec4(p + n * 0.25, 1.0);
  vec3 s = q.xyz * 0.5 + 0.5;
  if (any(lessThan(s, vec3(0.0))) || any(greaterThan(s, vec3(1.0)))) return 1.0;
  vec2 px = vec2(1.0 / 2048.0);
  float v = texture(tShadow, vec3(s.xy, s.z - 0.0012)) + texture(tShadow, vec3(s.xy + px * vec2(1.2, 0.5), s.z - 0.0012)) + texture(tShadow, vec3(s.xy + px * vec2(-0.6, 1.1), s.z - 0.0012));
  return smoothstep(0.35, 0.65, v / 3.0);
}
uniform vec4 uBeam;        // a great lamp's beam going round: x, z of the lamp, where it points (0 along +z, toward +x), half its angle
uniform vec4 uBeamC;       // its colour, how strong
uniform float uBeamUp;     // how high the lamp stands
/** How much of the beam falls here: its hard edge, and what stands in its way. */
float beamOn(vec3 p){
  if (uBeamC.w <= 0.0) return 0.0;
  vec2 r = p.xz - uBeam.xy; float w = abs(mod(atan(r.x, r.y) - uBeam.z + 3.14159265, 6.2831853) - 3.14159265);
  return cut(uBeam.w - w + (no3(vec3(p.xz * 0.004, 0.3)).r - 0.5) * uBeam.w * 0.25, 0.0015) * uBeamC.w;
}
float beamAt(vec3 p, vec3 n){ float k = beamOn(p); return k > 0.0 ? k * shadowAt(p, n) : 0.0; }
vec3 lantern(vec3 c, vec3 a, vec3 p, vec3 n);
vec3 ember(vec3 c, vec3 a, vec3 p, vec3 n){
  float raw = beamOn(p);
  if (raw > 0.0) {
    float in_ = raw * shadowAt(p, n);
    vec3 l = normalize(vec3(uBeam.x, uBeamUp, uBeam.y) - p), v = normalize(uEye - p);
    float nd = dot(n, l) + (no3(p * 0.05).r - 0.5) * 0.2, e = 1.0 - abs(dot(n, v));
    c = mix(c, a * uBeamC.rgb, in_ * cut(nd - 0.3, 0.006));
    // (Its edge, where the light comes round it to the eye.)
    c = mix(c, uBeamC.rgb, raw * cut(e - 0.5 + (no3(p * 0.09).g - 0.5) * 0.3, 0.01) * cut(dot(n, l) + 0.56, 0.01));
  }
  return lantern(c, a, p, n);
}
vec3 lantern(vec3 c, vec3 a, vec3 p, vec3 n){
  if (uEmber.w <= 0.0) return c;
  vec3 d = uEmber.xyz - p; float l = length(d), k = 1.0 - l / uEmber.w;
  k *= 0.55 + 0.45 * dot(n, d / max(l, 1e-3));
  k += (no3(p * 0.11).r - 0.5) * 0.06;
  // (A lantern's light in three flat rings, as it is painted.)
  float s = cut(k - 0.08, 0.004) * 0.35 + cut(k - 0.34, 0.004) * 0.35 + cut(k - 0.62, 0.004) * 0.3;
  return mix(c, a * uEmberC * 1.25, s * 0.92);
}
/** ... and on water: broken strokes of amber lying along it, thick by her and few further off. */
vec3 onWater(vec3 c, vec3 p, vec3 n){
  if (uEmber.w <= 0.0) return c;
  vec3 d = uEmber.xyz - p, was = c; float l = length(d), k = 1.0 - l / uEmber.w, lum = dot(c, vec3(0.3, 0.5, 0.2)), in_ = smoothstep(0.0, 0.05, k);
  // (Left a little outside where it ends: at the very edge the card would draw the leaving as a ring.)
  if (k <= -0.08) return c;
  k *= 0.55 + 0.45 * dot(n, d / max(l, 1e-3));
  // (Seen from over it, a pool in flat rings, and no strokes: those are its light lying toward a low eye.)
  float steep = smoothstep(0.5, 0.86, normalize(uEye - p).y), rough = (no3(vec3(p.xz * 0.13, uTwo * 0.12)).r - 0.5) * 0.3;
  c = mix(c, vec3(0.5, 0.27, 0.08) + lum * 0.4, 0.4 * smoothstep(0.1, 0.9, k) * (1.0 - steep));
  c = mix(c, vec3(0.62, 0.36, 0.14), steep * (0.26 * cut(k + rough - 0.16, 0.01) + 0.3 * cut(k + rough - 0.42, 0.01)));
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1.5 : 2.7, y = p.z * s + 0.9 * sin(p.x * 0.55 + float(i) * 2.0) + 0.5 * sin(p.x * 1.3 + uT * 1.4), r = floor(y);
    float on = no3(vec3(p.x * 0.09 * s, r * 0.137, uTwo * 0.09 + float(i) * 0.4)).r + 0.75 * k - (i == 0 ? 0.78 : 0.92) - 0.8 * steep;
    c = mix(c, i == 0 ? vec3(0.78, 0.44, 0.13) : vec3(1.0, 0.72, 0.32), cut(on, 0.02) * cut(min(0.42, 0.12 + on * 1.3) - abs(fract(y) - 0.5), 0.05));
  }
  return mix(was, c, in_);
}
vec3 air(vec3 c, vec3 p, out float k){
  vec3 d = p - uEye; float l = length(d); d /= l;
  float to = pow(clamp(dot(d, uSun) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  k = 1.0 - exp(-max(0.0, l - uAirA.w) / uAirB.w);
  float low = (1.0 - exp(-max(0.0, l - uAirA.w * 0.5) / (uAirB.w * 0.55))) * exp(-max(p.y, 0.0) * 0.035) * uAirC.w;
  c = mix(c, mix(uAirB.rgb, uAirA.rgb, to), k);
  c = mix(c, uAirC.rgb, low);
  k = max(k, low);
  if (uGone.w > 0.0) {
    vec2 r = p.xz - uGone.xy; float o = length(r), an = atan(r.x, r.y);
    float m = claws(vec2(an * 22.0, (o - uGone.z) * 0.016 - 0.3), 0.6, 3.0);
    c = mix(c, mix(uGoneC, uGoneL, dot(c, vec3(0.35, 0.45, 0.2)) * 0.85), cut(m, 0.004));
  }
  return c;
}
/** Flat light: one hard edge between lit and shade, a deeper tone under, a rim on the side of the light. */
vec3 cel(vec3 a, vec3 n, vec3 p, float sh, float soft){
  vec3 v = normalize(uEye - p);
  float w = (no3(p * 0.045).r - 0.5) * 0.22 + (no3(p * 0.21).g - 0.5) * 0.07;
  float nd = dot(n, uSun) + w * soft;
  float lit = cut(nd - 0.06, 0.004) * sh;
  vec3 c = mix(a * uShade, a * uLit, lit);
  c = mix(c, a * uLit * 1.16 + 0.03, cut(nd - 0.72, 0.004) * sh * 0.5 * soft);
  c = mix(c, a * uDeep, cut(-n.y + w - 0.28, 0.004) * (1.0 - lit) * 0.75);
  float e = 1.0 - abs(dot(n, v));
  float rim = cut(e - uRimK.y + w * 0.5, 0.006) * cut(dot(n, normalize(uSun + vec3(0.0, 0.35, 0.0))) + 0.32, 0.01);
  c = mix(c, uRim, rim * uRimK.x * (0.35 + 0.65 * sh));
  return c;
}
void put(vec3 c, float ink, vec3 n, float id){
  oColor = vec4(c, ink);
  vec3 r = n;
  oId = vec4(r.xy * 0.5 + 0.5, floor(id / 256.0) / 255.0, mod(id, 256.0) / 255.0);
}
`,Nt=Ot+`
layout(location = 0) in vec4 aPos;    // xyz in the box, w the ink's low bits
layout(location = 1) in vec4 aNor;    // w the pattern
layout(location = 2) in vec4 aCol;
uniform mat4 uM;
uniform vec3 uLo, uSize;
uniform vec2 uSway;
uniform float uBend;           // 1: the drawing is laid along a spine (./arm.ts)
uniform vec4 uSpine[64], uUnder[64], uSmear;   // where, how thick; the way its under side faces; how far its own speed draws it out
flat out float vInk; flat out float vPat;
out vec3 vP, vN, vC, vL;
void main(){
  vec3 l = uLo + aPos.xyz * uSize;
  vec4 w = uM * vec4(l, 1.0); vec3 m = mat3(uM) * aNor.xyz;
  if (uBend > 0.5) {
    float s = clamp(l.y, 0.0, 1.0) * 63.0; int i = min(int(s), 62); float f = s - float(i);
    vec4 a = uSpine[max(i - 1, 0)], b = uSpine[i], c = uSpine[i + 1], d = uSpine[min(i + 2, 63)];
    vec4 q = 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f);
    vec3 t = normalize((c - a).xyz + (4.0 * a - 10.0 * b + 8.0 * c - 2.0 * d).xyz * f + (9.0 * b - 3.0 * a - 9.0 * c + 3.0 * d).xyz * f * f);
    vec3 u = mix(uUnder[i], uUnder[i + 1], f).xyz; u = normalize(u - t * dot(u, t)); vec3 z = cross(u, t);
    m = u * aNor.x + t * aNor.y + z * aNor.z;
    w = vec4(q.xyz + (u * l.x + z * l.z) * max(q.w, 0.0), 1.0);
    // (Drawn out behind it as it whips: its back edge torn in long strokes.)
    float back = max(0.0, -dot(m, normalize(uSmear.xyz + 1e-5))) * l.y * l.y;
    w.xyz -= uSmear.xyz * back * (0.35 + 1.3 * h1(floor(s * 1.7) + floor(uTwo * 12.0)));
  }
  w.x += aCol.a * uSway.x * sin(uT * 2.1 + w.x * 0.3 + w.z * 0.2) * 0.12;
  vP = w.xyz; vL = l; vN = normalize(m); vC = aCol.rgb;
  vInk = floor(aPos.w * 65535.0 + 0.5); vPat = floor(aNor.w * 127.0 + 0.5);
  gl_Position = uVP * w;
}
`,Pt=kt+Mt+`
flat in float vInk; flat in float vPat;
in vec3 vP, vN, vC, vL;
uniform vec4 uTint;      // rgb over its colour, w how much
uniform vec4 uGlowC;     // rgb of what glows in it, w how lit
uniform float uInkK, uInkAdd, uCut, uFlesh;   // uFlesh: her light comes round its edge and through it
// Rows a hand would draw: courses, shingles, boards. x across, y up.
float rows(vec2 p, vec2 s, float w){ vec2 q = p / s; float r = floor(q.y); q.x += 0.5 * mod(r, 2.0); vec2 f = abs(fract(q) - 0.5); vec2 d = (0.5 - f) * s; float a = fwidth(p.x) + fwidth(p.y);
  return (1.0 - smoothstep(w - a, w + a, min(d.x, d.y))) * (1.0 - smoothstep(0.06, 0.22, a / s.y)); }
void main(){
  if (vP.y < uCut) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 a = pow(vC, vec3(1.12));
  a = mix(a, uTint.rgb, uTint.w);
  float pat = vPat, up = step(0.6, abs(n.y));
  vec2 q = abs(n.x) > abs(n.z) ? vL.zy : vL.xy;
  float pen = 0.0;
  if (pat == 2.0) pen = rows(q, vec2(0.22, 0.16), 0.012) * 0.3;
  else if (pat == 4.0 || pat == 8.0) pen = rows(q, vec2(0.62, 0.4), 0.014) * 0.3 * (1.0 - up);
  else if (pat == 13.0) pen = rows(q, vec2(0.3, 0.14), 0.012) * 0.3 * (1.0 - up);
  else if (pat == 6.0 || pat == 26.0 || pat == 16.0) pen = rows(q, vec2(1.7, 0.2), 0.01) * 0.25;
  else if (pat == 3.0 || pat == 10.0 || pat == 42.0) pen = cut(no3(vec3(vL.xz * 0.05, vL.y * 0.42)).g - 0.62, 0.02) * 0.2 * (1.0 - up);
  else if (pat == 17.0 || pat == 1.0) a *= 0.9 + 0.22 * step(0.55, no3(vL * 0.16).b);
  a *= 1.0 - pen;
  float sh = shadowAt(vP, n);
  vec3 c = cel(a, n, vP, sh, 1.0);
  float k;
  c = ember(c, uFlesh > 0.0 ? mix(a, vec3(0.42, 0.3, 0.26), 0.55) : a, vP, n);
  float fl = min(uFlesh, 1.0);
  if (uFlesh > 1.0) {
    // (By the eye in the wave: its fire on them, in the same three tones as on the water about it.)
    float t = dot(n, normalize(vec3(-0.65, 0.35, 0.6))) + (no3(vP * vec3(0.16, 0.05, 0.16)).b - 0.5) * 1.5, f = uFlesh - 1.0;
    c = mix(c, vec3(0.3, 0.085, 0.115), f * cut(t + 0.45, 0.01)); c = mix(c, vec3(0.6, 0.19, 0.09), f * cut(t - 0.25, 0.01)); c = mix(c, vec3(0.88, 0.38, 0.13), f * cut(t - 0.78, 0.01));
    c = mix(c, vec3(0.95, 0.56, 0.3), f * step(0.44, dot(vC, vec3(0.34))) * cut(t + 0.2, 0.01) * 0.85);
  }
  if (uFlesh > 0.0 && uEmber.w > 0.0) {
    // (An arm between her lantern and the eye: the light runs along its edge and on its cups, and glows through it where the lantern is.)
    vec3 v = normalize(vP - uEye), h = uEmber.xyz - uEye; float far = dot(h, v), off = length(h - v * far) / max(1.0, far * 0.22), way = length(uEmber.xyz - vP) / uEmber.w, g = (no3(vP * 0.4).b - 0.5) * 0.5, g2 = (no3(vP * vec3(0.9, 0.16, 0.9)).b - 0.42) * 1.9 + (no3(vP * 1.7).g - 0.5) * 0.7;
    float e = 1.0 - abs(dot(n, v)), cup = step(0.44, dot(vC, vec3(0.34)));
    c = mix(c, vec3(1.0, 0.6, 0.24), fl * cut(e - 0.62 + g * 0.3, 0.01) * cut(1.5 - way + g, 0.01) * 0.95);
    if (distance(vP, uEye) < far) {
      c = mix(c, vec3(0.5, 0.13, 0.1), fl * cut(1.35 - off + g2, 0.01));
      c = mix(c, vec3(0.86, 0.34, 0.1), fl * cut(0.7 - off + g2, 0.01));
      c = mix(c, vec3(1.0, 0.74, 0.34), fl * cut(0.16 - off + g2 * 0.7, 0.01));
      c = mix(c, vec3(1.0, 0.7, 0.36), fl * cup * cut(2.6 - off + g, 0.01) * 0.8);
    }
  }
  c = air(c, vP, k);
  float lamp = (pat == 25.0 ? 1.0 : pat == 7.0 ? uRimK.z * step(0.35, h2(floor(vL.xz * 0.9) + floor(vL.y * 0.9))) : 0.0) * uGlowC.w;
  c = mix(c, uGlowC.rgb, lamp * (1.0 - 0.45 * k));
  put(c, uInkK, n, mod(vInk + uInkAdd, 65535.0) + 1.0);
}
`,Ft=`#version 300 es
precision mediump float; flat in float vInk; flat in float vPat; in vec3 vP, vN, vC, vL; void main(){}
`,It=Ot+`
layout(location = 0) in vec3 aBall;
layout(location = 1) in vec4 aPuff;
layout(location = 2) in vec4 aMore;
uniform vec3 uDrift;
out vec3 vP, vN; out vec4 vMore; out vec3 vQ;
void main(){
  vec3 s = vec3(1.0, aMore.x, 1.0), c = aPuff.xyz + uDrift;
  vec3 q = (c + aBall * aPuff.w) * 0.0085 / 1.0;
  float b = textureLod(tNoise, q + uT * vec3(0.0006, 0.0, 0.0004), 0.0).b;
  vec3 w = c + aBall * s * aPuff.w * (0.78 + 0.42 * b);
  vP = w; vN = normalize(aBall / s); vMore = aMore; vQ = q;
  gl_Position = uVP * vec4(w, 1.0);
}
`,Lt=kt+Mt+`
in vec3 vP, vN; in vec4 vMore; in vec3 vQ;
uniform vec3 uCloudLit, uCloudMid, uCloudShade, uCloudDeep;
uniform vec4 uCloudK;     // x the sea of cloud's top, y how far below it all is one tone, z how much the ember, w how torn
void main(){
  // The lumps on the lumps: the turn of the surface bent by them, so the edge of the light is scalloped as it is drawn.
  vec3 q = vP * 0.021; float e = 0.012;
  vec4 a = no3(q); float f0 = a.b;
  vec3 g = vec3(no3(q + vec3(e, 0, 0)).b, no3(q + vec3(0, e, 0)).b, no3(q + vec3(0, 0, e)).b) - f0;
  vec3 q2 = vP * 0.062; float f1 = no3(q2).b;
  vec3 g2 = vec3(no3(q2 + vec3(e, 0, 0)).b, no3(q2 + vec3(0, e, 0)).b, no3(q2 + vec3(0, 0, e)).b) - f1;
  float near = 1.0 - smoothstep(120.0, 420.0, length(vP - uEye));
  vec3 n = normalize(normalize(vN) - g * 6.5 - g2 * 3.0 * near);
  float d = dot(n, uSun) + (a.g - 0.5) * 0.12;
  float lo = smoothstep(uCloudK.x - uCloudK.y, uCloudK.x + uCloudK.y * 0.6, vP.y + (f0 - 0.5) * uCloudK.y * 0.6);
  vec3 c = mix(uCloudDeep, uCloudShade, cut(n.y + lo * 0.8 - 0.35, 0.01));
  c = mix(c, uCloudMid, cut(d + 0.18, 0.012) * (0.25 + 0.75 * lo));
  c = mix(c, uCloudLit, cut(d - 0.22, 0.012) * lo);
  float r = 1.0 - max(0.0, dot(n, normalize(uEye - vP)));
  c = mix(c, uRim, cut(r - 0.7, 0.01) * cut(d + 0.1, 0.01) * lo * 0.8);
  c = ember(c, c * 1.4 + 0.1, vP, n);
  float k; c = air(c, vP, k);
  put(c, 0.0, n, 0.0);
}
`,Rt=`#version 300 es
precision highp float; layout(location = 0) in vec2 aP; out vec2 vUv; void main(){ vUv = aP; gl_Position = vec4(aP, 0.99999, 1.0); }
`,zt=kt+At+jt+`
in vec2 vUv;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
uniform vec3 uRight, uUp, uFwd;       // times the lens's half width and height
uniform vec3 uSky[5];                 // the horizon, a little over it, low, high, the top
uniform vec4 uSkyAt;                  // where the middle three stand (the ray's rise)
uniform vec4 uDisc;                   // the sun: rgb, its size (radians; 0 none)
uniform vec4 uBank;                   // the cloud along the horizon: how high, how much, its size, its drift
uniform vec3 uBankLit, uBankShade;
uniform vec4 uStreak;                 // long brushed cloud: how much, how wide, its turn, how fast
uniform vec3 uStreakC;
uniform vec4 uGlow;                   // a light over the horizon's edge: where (az, rise), how far it spreads, how strong
uniform vec3 uGlowC, uGlowO;           // its colour at the middle, at its edge
uniform vec4 uMirror;                 // still water: 1 the sky again under the horizon, how dark, how it trembles
uniform vec4 uDark;                   // the dark coming over: how far over the sky (\u22121 none to 2 all), how big its claws, the way it comes (az), how torn
uniform vec3 uDarkC, uDarkEdge;
uniform vec4 uStorm;                  // how much of the storm's turning cloud, where its eye stands (az, rise), lightning in it
uniform vec3 uStormC[3];
uniform vec3 uFlashC;
uniform float uSeaLine;               // below this rise it is all the far sea's colour
uniform vec3 uFarSea;
float lumps(vec2 p){ return no3(vec3(p, 0.37)).b * 0.6 + no3(vec3(p * 2.1, 0.61)).b * 0.28 + no3(vec3(p * 4.7, 0.13)).a * 0.12; }
/** The storm's cloud, wound about its eye: th the angle, r how far out. */
float turning(float th, float r) {
  vec2 p = vec2(th * 1.1 + 2.6 * log(r + 0.12) - uTwo * 0.22, log(r + 0.1) * 1.9);
  p += (no3(vec3(p * 0.16, 0.8)).rg - 0.5) * 1.1;
  return lumps(vec2(p.x * 0.16, p.y * 0.42)) * 0.75 + no3(vec3(p.x * 0.12, p.y * 0.9, 0.44)).g * 0.35;
}
void main(){
  vec3 d = normalize(uFwd + uRight * vUv.x + uUp * vUv.y);
  float az = atan(d.x, -d.z), y = d.y;
  bool under = uMirror.x > 0.0 && y < 0.0;
  if (under) { float q = 1.0 / max(-y, 0.004); vec2 g = d.xz * q; y = -y + (no3(vec3(g * vec2(0.6, 1.3), uTwo * 0.05)).r - 0.5) * uMirror.z * min(1.0, -y * 6.0); az += (no3(vec3(g * vec2(0.9, 1.7) + 5.0, uTwo * 0.05)).g - 0.5) * uMirror.z * 0.6; }
  float br = (no3(vec3(az * 0.35, y * 1.6, 0.2)).r - 0.5) * 0.075 + (no3(vec3(az * 0.9, y * 5.0, 0.7)).g - 0.5) * 0.03;
  float yy = y + br * smoothstep(0.0, 0.25, y);
  vec3 c = uSky[0];
  c = mix(c, uSky[1], smoothstep(0.0, uSkyAt.x, yy));
  c = mix(c, uSky[2], smoothstep(uSkyAt.x, uSkyAt.y, yy));
  c = mix(c, uSky[3], smoothstep(uSkyAt.y, uSkyAt.z, yy));
  c = mix(c, uSky[4], smoothstep(uSkyAt.z, uSkyAt.w, yy));
  c = stars(c, az, y);
  // The sun, a flat disc with two flat rings of its own light round it.
  if (uDisc.w > 0.0) {
    float a = acos(clamp(dot(d, uSun), -1.0, 1.0)) / uDisc.w;
    a += (no3(vec3(az * 2.0, y * 2.0, 0.5)).r - 0.5) * 0.25 * smoothstep(1.0, 2.0, a);
    c = mix(c, uDisc.rgb, (1.0 - smoothstep(2.6, 9.0, a)) * 0.34 + (1.0 - cut(a - 2.3, 0.01)) * 0.2);
    c = mix(c, uDisc.rgb, 1.0 - cut(a - 1.0, 0.01));
  }
  // Long brushed cloud, drawn out toward one point as a wide lens sees it.
  if (uStreak.x > 0.0) {
    vec2 p = d.xz / (max(y, 0.0) + 0.16);
    float s = sin(uStreak.z), co = cos(uStreak.z); p = vec2(p.x * co - p.y * s, p.x * s + p.y * co);
    p += (no3(vec3(p * 0.06, 0.3)).rg - 0.5) * 1.4;
    float f = no3(vec3(p.x * 0.035 + uT * uStreak.w, p.y * 0.21, 0.55)).r * 0.62 + no3(vec3(p.x * 0.09, p.y * 0.7, 0.15)).g * 0.38;
    float m = cut(f - 1.0 + uStreak.y, 0.012) * smoothstep(0.02, 0.16, y);
    float m2 = cut(f - 1.05 + uStreak.y, 0.012) * smoothstep(0.02, 0.16, y);
    c = mix(c, uStreakC, m * uStreak.x * 0.55);
    c = mix(c, mix(uStreakC, uDisc.rgb, 0.45), m2 * uStreak.x * 0.6);
  }
  // Great heaped cloud along the horizon, three ranges deep.
  if (uBank.y > 0.0) for (int i = 2; i >= 0; i--) {
    float fi = float(i), sz = uBank.z * (1.0 + fi * 0.75);
    vec2 p = vec2(az * sz + fi * 3.1 + uT * uBank.w * (3.0 - fi), y * sz * 1.05);
    float top = uBank.x * (0.42 + 0.36 * fi) * (0.35 + 1.15 * no3(vec3(az * 0.55 + fi * 0.37, 0.11, fi * 0.23)).r);
    float f = lumps(p * 0.2), body = (top - y) / uBank.x + (f - 0.52) * 1.35;
    float m = cut(body, 0.012);
    float e = 0.03; vec2 g = vec2(lumps((p + vec2(e, 0.0)) * 0.2) - f, lumps((p + vec2(0.0, e)) * 0.2) - f) / e;
    float side = sin(atan(uSun.x, -uSun.z) - az);
    float l = dot(normalize(vec3(-g * 5.0, 0.8)), normalize(vec3(side, 0.42, 0.25))) - smoothstep(0.0, 1.1, body) * 0.55;
    vec3 k = mix(uBankShade, mix(uBankShade, uBankLit, 0.5), cut(l + 0.12, 0.015));
    k = mix(k, uBankLit, cut(l - 0.26, 0.015));
    k = mix(k, uDisc.w > 0.0 ? uDisc.rgb : uBankLit, (1.0 - cut(body - 0.1, 0.01)) * 0.7 * smoothstep(0.3, 1.0, dot(d, uSun)));
    k = mix(k, c, 0.22 + fi * 0.2);
    k = mix(k, uSky[0], (1.0 - smoothstep(0.0, uBank.x * 0.35, y)) * 0.75);
    c = mix(c, k, m * uBank.y);
  }
  if (uGlow.w > 0.0) {
    float o = length(vec2((az - uGlow.x) * 0.8, y - uGlow.y)) + (no3(vec3(az * 0.9, y * 2.2, 0.45)).r - 0.5) * 0.16 * uGlow.z;
    for (int k = 0; k < 4; k++) c = mix(c, mix(uGlowO, uGlowC, float(k) / 3.0), (1.0 - cut(o - uGlow.z * (1.0 - 0.24 * float(k)), 0.004)) * uGlow.w * (0.34 + 0.09 * float(k)));
  }
  // The storm: cloud turning about an eye in strokes as broad as hills, lit from within.
  if (uStorm.x > 0.0) {
    vec2 o = vec2(sin(az - uStorm.y) * 1.2, y - uStorm.z); float r = length(o * vec2(1.0, 1.7)), th = atan(o.y * 1.7, o.x);
    float f = turning(th, r);
    // (The angle leaps a whole turn on one side of the eye: over its last stretch the cloud goes over into what stands past the leap.)
    float s = smoothstep(2.2, 3.1, th);
    if (s > 0.0) f = mix(f, turning(th - 6.2831853, r), s);
    vec3 k = mix(uStormC[0], uStormC[1], cut(f - 0.44, 0.012));
    k = mix(k, uStormC[2], cut(f - 0.6, 0.012));
    float fl = uStorm.w * smoothstep(1.5, 0.1, r);
    k = mix(k, uFlashC, cut(f - 0.72 + fl * 0.42, 0.012) * min(1.0, fl * 1.4));
    // (It opens out from its eye, the first of its cloud clawing over the stars.)
    c = mix(c, k, uStorm.x >= 1.0 ? 1.0 : cut(uStorm.x * 3.6 - r - 0.3 + (f - 0.5) * 1.5, 0.015));
  }
  if (under) c = c * (1.0 - uMirror.y);
  if (y < uSeaLine) c = mix(c, uFarSea, cut(uSeaLine - y, 0.0005));
  // The dark: a stain that runs over the sky with a clawed edge.
  if (uDark.x > -0.99) {
    float a = az - uDark.z, el = asin(clamp(y, -1.0, 1.0));
    float o = length(vec2(a * 0.62, el - 0.02)) ;
    float th = atan(el - 0.02, a * 0.62);
    vec2 p = vec2(th * uDark.y, (o - uDark.x) * uDark.y / max(0.35, uDark.x + 0.35));
    p.x += (no3(vec3(th * 0.4, o * 0.6, 0.3 + floor(uT * 12.0) * 0.004)).r - 0.5) * 0.8;
    float m1 = claws(p, 0.55, 2.0), m0 = claws(p * vec2(0.8, 0.8) + vec2(0.4, -0.34), 0.5, 5.0);
    float st = no3(vec3(th * 1.9, o * 0.3, 0.42)).r;
    c = mix(c, uDarkEdge, cut(m0, 0.006));
    c = mix(c, mix(uDarkC, uDarkEdge, 0.45 * cut(st - 0.62, 0.01) * smoothstep(1.4, 0.0, -p.y)), cut(m1, 0.006));
  }
  oColor = vec4(c, 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`,Bt=`
uniform vec4 uWave[3];     // the way it runs (x, z), its length, its height
uniform vec4 uWaveM;       // how fast they run, how steep they peak, calm round this one's middle: how far (0 none), how much is left
uniform vec4 uHill;        // one great sea more: x, z, its half breadth, its height
uniform vec4 uHillD;       // the way it faces (x, z), how long its crest is, how far it leans
float crestOf(float th){ float s = 0.5 + 0.5 * cos(th + 0.55 * sin(th)); return mix(s, s * s * s, uWaveM.y); }
float seaAt(vec2 p, out float peak, out float run){
  float h = 0.0; peak = 0.0; run = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 w = uWave[i]; if (w.w <= 0.0) continue;
    float k = 6.2831853 / w.z, sp = sqrt(9.0 * w.z) * 0.4;
    float a = dot(p, w.xy), v = dot(p, vec2(-w.y, w.x));
    float th = k * (a - sp * uT * uWaveM.x) + 1.3 * sin(v * k * 0.33 + float(i) * 2.0) + 0.5 * sin(v * k * 0.81 + 1.0);
    float c = crestOf(th), set = 0.72 + 0.28 * sin(v * k * 0.22 + a * k * 0.09 + float(i) * 4.0);
    h += w.w * (c * set - 0.32);
    if (i == 0) { peak = c * set; run = th; }
  }
  if (uHill.w > 0.0) {
    vec2 q = p - uHill.xy; float a = dot(q, uHillD.xy), v = dot(q, vec2(-uHillD.y, uHillD.x));
    a += 0.0025 * v * v;
    float g = a > 0.0 ? exp(-a * a / (uHill.z * uHill.z * 0.22)) : exp(-a * a / (uHill.z * uHill.z * 1.4));
    g *= exp(-v * v / (uHillD.z * uHillD.z));
    h = mix(h, h * 0.35, g) + uHill.w * g; peak = max(peak, g * step(0.4, g));
  }
  return h;
}
`,Vt=Ot+Bt+`
layout(location = 0) in vec2 aRing;   // how far out (0 to 1), how far round (\u22121 to 1)
uniform vec4 uGrid;                   // the way it opens (x, z), half its angle, how near it begins
uniform float uGridFar;
out vec3 vP; out vec2 vPeak;
void main(){
  float r = aRing.x > 0.0 ? uGrid.w * pow(uGridFar / uGrid.w, aRing.x) : 0.0, a = aRing.y * uGrid.z;
  vec2 d = vec2(uGrid.x * cos(a) - uGrid.y * sin(a), uGrid.x * sin(a) + uGrid.y * cos(a));
  vec2 p = uEye.xz + d * r;
  float pk, th; float h = seaAt(p, pk, th) * (1.0 - smoothstep(uGridFar * 0.5, uGridFar * 0.9, r));
  vP = vec3(p.x, h, p.y); vPeak = vec2(pk, th);
  gl_Position = uVP * vec4(vP, 1.0);
}
`,Ht=kt+Mt+Bt+`
in vec3 vP; in vec2 vPeak;
uniform vec3 uSeaC[4];     // its deep, its body, its light, its foam
uniform vec4 uSeaK;        // x the light's path on it, y how much foam, z drawn lines, w how the sky shows in it
uniform vec3 uGlint;
uniform vec4 uHull;        // white water round a hull: x, z, its heading, how much
uniform vec4 uBeast;       // what goes by under it: x, z, its heading, its length (0 none)
uniform vec3 uBeastC;
void main(){
  vec2 p = vP.xz; float pk, th, a_, b_;
  float dist = length(vP - uEye), e = max(0.12, dist * 0.004);
  float h = seaAt(p, pk, th);
  vec3 n = normalize(vec3(h - seaAt(p + vec2(e, 0.0), a_, b_), e, h - seaAt(p + vec2(0.0, e), a_, b_)));
  vec3 v = normalize(uEye - vP);
  vec2 D = uWave[0].xy, Q = vec2(-D.y, D.x);
  float along = dot(p, Q), down = dot(p, D), L = uWave[0].z;
  vec2 warp = (no3(vec3(p * 0.012, uTwo * 0.004)).rg - 0.5);
  float steep = 1.0 - n.y;
  // Its tones, cut hard: deep in the troughs and on the faces turned from the light, its own colour, and the light through the tops.
  float t = dot(n, normalize(vec3(uSun.x, max(uSun.y, 0.25), uSun.z))) + warp.x * 0.35;
  vec3 c = mix(uSeaC[0], uSeaC[1], cut(t - 0.42, 0.01));
  float thin = pk + warp.y * 0.5;
  c = mix(c, uSeaC[2], cut(thin - 0.74, 0.012) * step(0.02, uWave[0].w) * 0.9);
  float fres = pow(1.0 - max(0.0, dot(n, v)), 4.0);
  c = mix(c, uAirC.rgb, cut(fres - 0.3 + warp.x * 0.3, 0.02) * uSeaK.w * 0.55);
  // The strokes the brush leaves: long lines that run down the falls and along the seas, each its own weight.
  if (uSeaK.z > 0.0) {
    float s = along * (13.0 / L) + warp.x * 5.0 + 0.6 * sin(down * 6.2831853 / L * 1.5);
    float i = floor(s), w = 0.05 + 0.2 * h1(i) * smoothstep(0.02, 0.35, steep);
    float br = no3(vec3(i * 0.17, down * 0.016 - uTwo * 0.02, 0.3)).g;
    float ln = (1.0 - cut(abs(fract(s) - 0.5) - w, 0.004)) * cut(br - 0.42, 0.03);
    float fd = 1.0 - smoothstep(0.12, 0.45, fwidth(s));
    c = mix(c, h1(i + 9.0) > 0.45 ? uSeaC[2] : uSeaC[0], ln * uSeaK.z * fd * smoothstep(0.01, 0.12, steep));
  }
  // A great lamp's beam on it: the falls toward the lamp take its colour, flat; the rest stays dark.
  float bm = beamAt(vP, vec3(0.0, 1.0, 0.0));
  if (bm > 0.0) {
    vec3 l = normalize(vec3(uBeam.x, uBeamUp, uBeam.y) - vP);
    float q = dot(n, l) + (no3(vec3(dot(p, vec2(0.96, -0.3)) * 0.016, dot(p, vec2(0.3, 0.96)) * 0.075, 0.6)).g - 0.5) * 0.34;
    c = mix(c, uSeaC[1] * 0.4 + uSeaC[2] * 0.6, bm * cut(q - 0.3, 0.012));
    c = mix(c, uSeaC[2], bm * cut(q - 0.5, 0.012));
  }
  float gl = uBeamC.w > 0.0 ? bm : 1.0;
  // The light's path: dashes of gold, longer the nearer, thronging under the sun.
  if (uSeaK.x > 0.0) {
    vec2 to = normalize(uSun.xz), r = p - uEye.xz; float q = dot(r, to), x = dot(r, vec2(-to.y, to.x));
    float wide = 0.13 + 0.05 * (no3(vec3(q * 0.01, 0.2, uTwo * 0.03)).r - 0.5), in_ = 1.0 - smoothstep(0.0, wide, abs(x) / max(q, 1.0));
    float lod = floor(log2(max(dist, 8.0) / 14.0)), sc = exp2(-lod);
    vec2 g = vec2(x * 0.11, q * 0.62) * sc; g.x += h1(floor(g.y)) * 7.0;
    float bit = no3(vec3(g.x * 0.33, floor(g.y) * 0.137, uTwo * 0.09 + lod * 0.2)).r;
    float dash = cut(bit - 0.86 + in_ * 0.52, 0.02) * (1.0 - cut(abs(fract(g.y) - 0.5) - 0.3 * in_ - 0.1, 0.02)) * step(0.0, q);
    c = mix(c, uGlint, dash * gl * uSeaK.x * smoothstep(0.0, 0.12, in_));
    vec2 g2 = p * 0.23 * sc; float b2 = no3(vec3(g2.x * 0.2, floor(g2.y * 2.0) * 0.171, 0.6 + uTwo * 0.03)).r;
    c = mix(c, uSeaC[2], cut(b2 - 0.78, 0.02) * (1.0 - cut(abs(fract(g2.y * 2.0) - 0.5) - 0.12, 0.03)) * 0.5);
  }
  float k0; float id = 9.0, ink = 0.75;
  // What goes by under it: a shape, longer than ships.
  if (uBeast.w > 0.0) {
    vec2 r = p - uBeast.xy; float s = sin(uBeast.z), co = cos(uBeast.z); r = vec2(r.x * co - r.y * s, r.x * s + r.y * co);
    // (Its long hood before, its head, and its arms trailing after it, each on its own wave.)
    float u = r.y / uBeast.w + 0.5, x = r.x / uBeast.w + warp.x * 0.012, in_ = -1.0;
    x -= sin(u * 5.0 - uT * 1.6) * 0.012;
    if (u > 0.0 && u < 1.0 && abs(x) < 0.4) {
    if (u > 0.56 && u < 1.0) { float q = (u - 0.56) / 0.44; in_ = 0.105 * pow(1.0 - q, 0.55) * (0.62 + 0.75 * sin(min(q * 3.4, 1.9))) - abs(x); }
    for (int k = 0; k < 7; k++) {
      float fk = float(k) - 3.0, back = 0.6 - u;
      float tip = 0.02 + 0.05 * abs(fk);
      if (back < 0.0 || u < tip) continue;
      float mid = fk * (0.017 + back * 0.075) + sin(u * 13.0 + uT * 2.4 + fk * 1.7) * back * 0.05;
      in_ = max(in_, 0.022 * pow(clamp((u - tip) / (0.6 - tip), 0.0, 1.0), 0.6) - abs(x - mid));
    }
    c = mix(c, uBeastC, cut(in_, 0.0006) * 0.94);
    // (One of its eyes, a long way down.)
    vec2 e = vec2(x - 0.063, u - 0.665) * 40.0; e.x += 0.22 * e.y;
    float lid = 0.42 * (1.0 - e.y * e.y) - abs(e.x), slit = 0.1 * (1.0 - e.y * e.y * 1.3) - abs(e.x);
    c = mix(c, mix(vec3(0.95, 0.34, 0.06), vec3(1.0, 0.72, 0.2), 1.0 - cut(length(e) - 0.42, 0.02)), cut(lid, 0.015) * (1.0 - cut(slit, 0.015)));
    }
  }
  c = onWater(c, vP, n);
  // White water: a claw of it over every crest that breaks, its lower edge hooked and fingered.
  if (uSeaK.y > 0.0) {
    float per = 6.2831853, past = th - per * floor(th / per + 0.5);           // radians past the crest, ahead of it +
    past = uHill.w > 0.0 ? past : past;
    float setn = no3(vec3(along / L * 0.31, floor(th / per + 0.5) * 0.21, 0.4)).r;
    float reach = (pk - 0.86 + (setn - 0.5) * 0.7) * 1.3 * uSeaK.y;
    vec2 q = vec2(along * 9.0 / L + warp.x, (past * 1.15 - 0.12 - max(0.0, reach) * 1.5) * 1.7);
    float m = reach > 0.0 ? claws(q, 0.6, floor(th / per + 0.5)) : -1.0;
    float back = cut(0.35 + reach + past, 0.02);
    float foam = cut(m, 0.01) * back;
    float lace = cut(no3(vec3(p * 0.05, 0.2)).b * 0.6 + no3(vec3(p * 0.13, 0.7)).b * 0.4 - 0.34 - smoothstep(0.0, 1.9, -past) * 0.5, 0.02) * step(past, 0.1) * smoothstep(-2.0, -0.3, past) * step(0.05, reach);
    if (foam > 0.5 || lace > 0.5) { c = mix(uSeaC[3] * mix(uShade, vec3(1.0), 0.35), uSeaC[3], cut(t - 0.3 + (no3(vP * 0.05).g - 0.5) * 0.9, 0.02)); id = 21.0; ink = 1.0; c = lantern(c, uSeaC[3], vP, n); }
  }
  if (uHull.w > 0.0) {
    vec2 r = p - uHull.xy; float s = sin(uHull.z), co = cos(uHull.z); r = vec2(r.x * co - r.y * s, r.x * s + r.y * co);
    float q = length(r / vec2(0.78, 1.9)) - 1.0 + (no3(vec3(p * 0.3, uTwo * 0.4)).b - 0.5) * 0.7;
    float wake = abs(r.x) - 0.35 - 0.24 * max(0.0, -r.y - 0.5) + (no3(vec3(p * 0.21, uTwo * 0.2)).b - 0.5) * 1.4;
    float w = max(1.0 - cut(q - 0.16 * uHull.w, 0.02), (1.0 - cut(wake, 0.02)) * step(r.y, -0.6) * cut(no3(vec3(p * 0.11, 0.5)).g - 0.42 - smoothstep(0.0, 11.0 * uHull.w, -r.y) * 0.6, 0.02));
    if (w > 0.5) { c = lantern(uSeaC[3] * mix(uShade, vec3(1.0), 0.45), uSeaC[3], vP, n); id = 22.0; }
  }
  c = air(c, vP, k0);
  put(c, ink * (1.0 - k0), vec3(n.x, n.z, n.y), id);
}
`,Ut=Ot+`
uniform vec2 uProf[42];   // its section, foot to lip to back: how far out, how high (its height 1); as it comes to land three of them, each its own age (./breaker.ts)
uniform vec4 uWallB;      // how ragged its lip is, how far its ends bend back, how far that has run along it, 1: this is its back
uniform vec4 uWall;       // how high, how long its crest is, how far its ends fall away, its chance
uniform vec4 uAges;       // where along it she is, how far it takes to be the first of the three, the last; 1: it has three
uniform vec4 uAgesK;      // how old each is; how far out it reaches for its height
uniform mat4 uM;
uniform vec4 uKeel;       // her on it: where (x, z), her heading, how much white water there is about her
uniform vec4 uLet;        // the land on either side of it (x, x), how much that takes of it, how torn its front
vec2 profOf(float v, int o){
  float s = clamp(v, 0.0, 1.0) * 13.0; int i = min(int(s), 12); float f = s - float(i);
  vec2 a = uProf[o + max(i - 1, 0)], b = uProf[o + i], c = uProf[o + i + 1], d = uProf[o + min(i + 2, 13)];
  return 0.5 * (2.0 * b + (c - a) * f + (2.0 * a - 5.0 * b + 4.0 * c - d) * f * f + (3.0 * b - a - 3.0 * c + d) * f * f * f);
}
vec2 ages(float x){ return uAges.w < 0.5 ? vec2(0.0) : vec2(smoothstep(0.0, uAges.y, uAges.x - x), smoothstep(0.0, uAges.z, x - uAges.x)); }
vec2 profAt(float v, vec2 w){
  vec2 q = profOf(v, 0);
  if (w.x > 0.0) q = mix(q, profOf(v, 14), w.x); else if (w.y > 0.0) q = mix(q, profOf(v, 28), w.y);
  return q;
}
float ageAt(float x){ vec2 w = ages(x); return mix(mix(uAgesK.y, uAgesK.x, w.x), uAgesK.z, w.y); }
float billow;   // how high it is heaved here, 0 in the crease between two to 1
vec3 wallAt(float u, float v){
  float w = 0.5 * sin(u * 3.1 + uWall.w) + 0.3 * sin(u * 7.3 + 2.0 * uWall.w);
  float tall = uWall.x * (1.0 - uWall.z * smoothstep(0.1, 1.0, abs(u))) * (1.0 + 0.07 * w);
  float x = u * uWall.y; vec2 q = profAt(v, ages(x));
  float up = uWallB.w > 0.5 ? 1.0 - 0.75 * v : smoothstep(0.35, 0.75, v), ph = uWallB.z;
  // (Heaps that run along the lip: great ones, and smaller on them; each stands higher and is thrown further.)
  float a = 0.5 * sin(x * 0.047 + ph * 0.6) + 0.3 * sin(x * 0.121 - ph * 0.9 + 1.7) + 0.2 * sin(x * 0.29 + ph * 1.4 + 0.6), b = 0.6 * sin(x * 0.083 - ph * 0.7 + 2.4) + 0.4 * sin(x * 0.21 + ph * 1.1);
  // (By her it is thrown no further than its section says: the eye is close to it there.)
  b *= smoothstep(4.0, 46.0, abs(x - 8.0));
  tall *= 1.0 + uWallB.x * 0.2 * a * up;
  if (uAges.w > 0.5) {
    q.x *= uAgesK.w; tall *= 1.0 - uLet.z * 0.97 * max(smoothstep(uLet.y, uLet.y + 9.0, x), 1.0 - smoothstep(uLet.x - 9.0, uLet.x, x));
    q.y *= 1.0 + 0.16 * uLet.w * (0.55 * sin(x * 0.67 + ph * 0.8 + 0.4) + 0.3 * sin(x * 1.43 - ph * 1.2 + 2.1) + 0.15 * sin(x * 2.9 + ph * 1.7)) * (uWallB.w > 0.5 ? 1.0 - v : 1.0);
    q.x += uLet.w / uWall.x * (0.5 * sin(x * 0.41 + ph * 0.5) + 0.3 * sin(x * 0.93 - ph * 0.8 + 1.7) + 0.2 * sin(x * 1.9 + ph + 0.6)) * (uWallB.w > 0.5 ? 0.0 : 1.0 - v);
  }
  float z = q.x * uWall.x * (1.0 + 0.12 * w * (uWallB.w > 0.5 ? 1.0 - v : v)) + uWallB.x * uWall.x * 0.13 * b * up - (uWallB.y > 0.0 ? uWallB.y : uWall.x * 0.35) * u * u;
  vec2 heap = vec2(0.0); billow = 0.5;
  if (uAges.w > 0.5) {
    // (Broken, it heaves up in billows, that come over its top and tumble down its front. Not under her.)
    float old = ageAt(x), on = smoothstep(0.45, 1.2, old) * smoothstep(1.2, 3.2, length(vec2(x - uAges.x, (v - 0.15) * 12.0))) * smoothstep(1.3, 3.4, length(vec2(x + uM[3].x, z + uM[3].z) - uKeel.xy)), run = uWallB.w > 0.5 ? 1.0 + v : v, big = clamp(tall, 0.6, 14.0);
    if (on > 0.0) {
      float s = 0.2 / (0.75 + big * 0.33), y = run * big * 2.2 + uT * big * 0.5, l = no3(vec3(x * s, y * s, 0.13)).b, m = no3(vec3(x * s * 2.3, y * s * 2.3 + uT * 0.05, 0.61)).b;
      billow = mix(0.5, clamp(l * 0.75 + m * 0.6 - 0.02, 0.0, 1.0), on);
      float puff = (sqrt(max(0.0, l)) - 0.4) * 0.34 + (sqrt(max(0.0, m)) - 0.4) * 0.15;
      heap = vec2(0.75, 0.9) * puff * on * big * (uWallB.w > 0.5 ? 1.0 - smoothstep(0.35, 0.8, v) : smoothstep(0.0, 0.24, v)) * mix(1.0, 0.75, smoothstep(2.0, 3.0, old));
    }
  }
  return vec3(x, q.y * tall + heap.y, z + heap.x);
}

layout(location = 0) in vec2 aUV;
out vec3 vP, vN; out vec2 vUV; out float vAge, vBillow;
void main(){
  // (Its rows closer together by us, when it is long.)
  float ux = uWallB.y > 0.0 ? aUV.x * mix(uAges.w > 0.5 ? 0.13 : 0.25, 1.0, aUV.x * aUV.x) : aUV.x;
  vec3 p = wallAt(ux, aUV.y); vBillow = billow; vec3 a = wallAt(ux + 0.002, aUV.y), b = wallAt(ux, min(aUV.y + 0.004, 1.0)), b0 = wallAt(ux, max(aUV.y - 0.004, 0.0));
  vN = normalize(mat3(uM) * cross(a - p, b - b0)); vP = (uM * vec4(p, 1.0)).xyz; vUV = vec2(ux, uWallB.w > 0.5 ? 1.0 - aUV.y : aUV.y);
  vAge = uAges.w > 0.5 ? ageAt(ux * uWall.y) : -1.0;
  gl_Position = uVP * vec4(vP, 1.0);
}
`,Wt=kt+Mt+`
in vec3 vP, vN; in vec2 vUV; in float vAge, vBillow;
uniform vec4 uWall, uWallB;
uniform vec4 uDawn;         // the morning through it where it is thin: its colour, how much
uniform vec4 uKeel; uniform float uKeelY;   // (and how high she is)
uniform vec3 uWallC[5];     // near black, deep, body, the light through it, foam
uniform vec4 uWallK;        // where the foam of the lip begins (of its section), how the strokes run up it, the light through its top, how much foam falls down it
uniform float uFoot;   // how high over the sea it begins: what is lower has run out on the water in foam (near only)
uniform float uNear;   // 1: she and we are on it: strokes of its own size by us, and no lantern's light on it
uniform vec4 uEyeAt;        // an eye in it: where (u, v), its half breadth (world), how far it is open (0 to 1)
uniform vec4 uEyeK;         // where it looks (x, y), how far its light carries, how much of the beast shows
uniform vec3 uEyeC[4];      // its white-hot, its iris, its rim, the light it throws in the water
const float PI = 3.14159265;
const vec3 SKIN = vec3(0.17, 0.075, 0.185);   // the one skin it has (./arm.ts), as the storm's light leaves it
float ell(vec2 p, vec2 r){ return (length(p / r) - 1.0) * min(r.x, r.y); }
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  float H = uWall.x;
  vec2 p = vec2(vUV.x * uWall.y, vUV.y * H * 1.75);       // the face laid flat, world units
  vec2 q = p; float lidk = 0.0, od = 1e3; vec2 ed = vec2(0.0);
  float open = uEyeAt.w, R = uEyeAt.z;
  if (R > 0.0) {
    // The strokes part and run round what is in the water: the wave's own lines are its lids and its brow.
    ed = p - vec2(uEyeAt.x * uWall.y, uEyeAt.y * H * 1.75);
    ed.y += ed.x * 0.16;
    od = length(ed / vec2(1.0, 0.72));
    float pull = exp(-pow(od / (R * 1.9), 2.0));
    q.x += ed.x * pull * -0.62; q.y += 0.0;
    lidk = pull;
  }
  float v = vUV.y;
  vec2 warp = no3(vec3(q * 0.006, 0.2)).rg - 0.5;
  float fine = no3(vec3(q * 0.03, uTwo * 0.03)).g - 0.5;
  // Strokes up the face, gathering toward the lip: broad bands of its three blues, a pale line down the side of some.
  float gather = mix(1.0, 0.55, smoothstep(0.1, 0.75, v));
  float sx = q.x / (H * 0.052) + warp.x * 2.3 + sin(q.y / H * 2.6 + q.x * 0.012) * 1.5 * uWallK.y;
  float i = floor(sx), f = fract(sx), r = h1(i), r2 = h1(i + 31.0);
  float flow = no3(vec3(i * 0.193, q.y * 0.007 - uTwo * 0.055 * (0.5 + r), 0.7)).r;
  float edge = 0.5 + (flow - 0.5) * 0.9;
  vec3 c = uWallC[1];
  float band = cut(edge * 0.86 - abs(f - 0.5) * 1.7 + 0.12 * fine, 0.01);
  c = mix(c, r > 0.62 ? uWallC[2] : r > 0.3 ? mix(uWallC[1], uWallC[2], 0.45) : uWallC[0], band);
  float hair = 1.0 - cut(abs(f - 0.12 - 0.72 * r2) - 0.045 * smoothstep(0.34, 0.62, flow), 0.006);
  c = mix(c, r2 > 0.5 ? uWallC[3] : uWallC[0], hair * cut(flow - 0.36, 0.02));
  // The foot of it in the dark; the light coming through where it is thin.
  c = mix(c, uWallC[0], (1.0 - cut(v - 0.1 - 0.12 * (flow - 0.4), 0.01)) * 0.4);
  float thin = cut(v - 0.52 - 0.2 * (flow - 0.5) + 0.04 * sin(sx * 2.0), 0.012) * uWallK.z;
  c = mix(c, mix(c, uWallC[3], 0.62), thin * (0.55 + 0.45 * band));
  // By us, its own water rushing up it, the way she goes.
  if (uNear > 0.5) {
    float by = 1.0 - smoothstep(8.0, 46.0, length(vP - uEye));
    if (by > 0.0) {
    vec2 s = vec2(q.x * 0.8 - q.y * 0.6, q.x * 0.6 + q.y * 0.8); s.x += 1.6 * sin(s.y * 0.11) + 5.0 * (no3(vec3(s * 0.012, 0.6)).r - 0.5);
    c = mix(c, uWallC[1], by * 0.85);
    for (int k = 0; k < 2; k++) {
      float w = k == 0 ? 0.8 : 0.3, x = s.x / w, j = floor(x), g = fract(x) - 0.5, a = h1(j + float(k) * 51.0), run = no3(vec3(j * 0.171, s.y * 0.02 - uTwo * 0.22 * (0.6 + a), 0.3 + float(k) * 0.4)).r;
      float on = step(a * 0.85, by) * cut((run - 0.3) * (k == 0 ? 1.8 : 0.8) - abs(g), 0.03);
      if (on > 0.0) c = mix(c, k == 0 ? (a > 0.5 ? mix(uWallC[2], uWallC[3], 0.18) : a > 0.25 ? uWallC[0] : mix(uWallC[1], uWallC[2], 0.7)) : (a > 0.93 ? uWallC[4] : a > 0.55 ? uWallC[3] : a > 0.3 ? mix(uWallC[2], uWallC[3], 0.4) : uWallC[2]), on);
    }
    }
  }
  float lo = 1.0 - v;
  c = mix(c, c * uShade, (1.0 - cut(dot(n, uSun) + 0.2 + fine * 0.3, 0.02)) * 0.35);
  float id = 31.0, ink = 1.0;
  // The beast in it: arms behind the water, their cups in rows; and its eye.
  if (uEyeK.w > 0.0 && R > 0.0) {
    float near = 1.0 - smoothstep(R * 1.2, R * 6.0, od);
    for (int k = 0; k < 4; k++) {
      float fk = float(k), side = k < 2 ? -1.0 : 1.0;
      vec2 a = ed / R; a.x *= side;
      float x = a.x - 1.1 - fk * 0.12, mid = -0.9 + 1.55 * mod(fk, 2.0) + 0.75 * sin(x * (0.8 + 0.13 * fk) + fk * 2.1 + uT * 0.7) + 0.13 * x * x * (mod(fk, 2.0) * 2.0 - 1.0);
      float w = 0.52 * exp(-max(x, 0.0) * 0.2) * smoothstep(-0.9, 0.4, x), d = w - abs(a.y - mid);
      float in_ = cut(d, 0.006) * smoothstep(-0.4, 0.2, x) * uEyeK.w;
      c = mix(c, SKIN, in_ * 0.94);
      c = mix(c, mix(SKIN * 1.7, uEyeC[2] * 0.62, near * near), in_ * (1.0 - cut(d - w * 0.16, 0.006)) * 0.8);
      float sx2 = x * 3.1, cu = length(vec2(fract(sx2) - 0.5, (a.y - mid + w * 0.42) * 3.1 / 1.0)) ;
      float cup = (1.0 - cut(cu - 0.34 * (0.4 + w), 0.02)) * step(0.0, x);
      float cup2 = 1.0 - cut(cu - 0.17 * (0.4 + w), 0.02);
      c = mix(c, mix(vec3(0.43, 0.27, 0.37), mix(uEyeC[2], uEyeC[1], 0.35) * 0.85, near * near), in_ * cup);
      c = mix(c, SKIN * 0.5, in_ * cup * cup2);
    }
  }
  if (R > 0.0 && open > 0.0) {
    vec2 a = ed / R;
    // Its light in the water: three flat rings, torn by the strokes.
    float g = od / R + (flow - 0.5) * 1.1 + (r - 0.5) * 0.35, car = uEyeK.z * open;
    // (Its head about the eye is the same dark skin; the eye's own fire lights it close by, and only there.)
    c = mix(c, SKIN * (0.8 + 0.45 * step(0.5, r)), (1.0 - cut(g - 4.1 * car, 0.02)) * 0.9 * uEyeK.w);
    c = mix(c, vec3(0.36, 0.1, 0.12), 1.0 - cut(g - 2.75 * car, 0.02));
    c = mix(c, vec3(0.62, 0.2, 0.09), 1.0 - cut(g - 2.05 * car, 0.02));
    c = mix(c, vec3(0.86, 0.36, 0.12), 1.0 - cut(g - 1.6 * car, 0.02));
    // The lids: two arcs, the upper heavier, drawn down at its inner end.
    float x = a.x, up = (0.66 * open) * sqrt(max(0.0, 1.0 - x * x)) * (1.0 + 0.3 * x) + 0.07 * x, dn = -(0.6 * open) * sqrt(max(0.0, 1.0 - x * x)) * (1.0 - 0.15 * x) + 0.07 * x;
    float in_ = min(up - a.y, a.y - dn);
    float wide = sqrt(max(0.0, 1.0 - x * x / 1.42)), rim = cut(min((0.68 * open + 0.15) * wide * (1.0 + 0.3 * x) + 0.07 * x - a.y, a.y + (0.62 * open + 0.08) * wide - 0.07 * x) - 0.006, 0.004);
    // The folds of the skin over it, three strokes of the brush, thick in their middles.
    for (int k = 0; k < 3; k++) {
      float fk = float(k), at = (0.98 + 0.25 * fk) * sqrt(max(0.0, 1.0 - x * x / (2.1 + fk))) * (1.0 + 0.28 * x) + 0.07 * x;
      c = mix(c, uWallC[0], (1.0 - cut(abs(a.y - at) - 0.045 * (1.0 - 0.22 * fk) * max(0.0, 1.0 - x * x / (1.5 + fk * 0.5)) + 0.006, 0.004)) * uEyeK.w * step(0.3, open));
    }

    c = mix(c, uWallC[0] * 0.55, rim);
    float glowRim = cut(in_ + 0.055, 0.004) * step(abs(x), 1.0);
    c = mix(c, uEyeC[2], glowRim);
    if (in_ > 0.0 && abs(x) < 1.0) {
      vec2 l = a - uEyeK.xy * 0.3; float rr = length(l * vec2(1.0, 1.0)), an = atan(l.y, l.x);
      c = mix(uEyeC[2] * 0.5, uEyeC[2], cut(0.86 - rr + 0.06 * (no3(vec3(l * 0.4, 0.1)).r - 0.5), 0.01));
      float ray = no3(vec3(cos(an) * 0.45, sin(an) * 0.45, 0.33)).g;
      c = mix(c, uEyeC[1], cut(0.62 + 0.22 * (ray - 0.5) - rr, 0.006));
      c = mix(c, uEyeC[0], cut(0.4 + 0.5 * (ray - 0.5) - rr, 0.006));
      c = mix(c, uEyeC[2] * 0.75, cut(ray - 0.6, 0.02) * cut(0.62 - rr, 0.01) * cut(rr - 0.2, 0.01) * 0.75);
      float slit = 0.115 * (1.35 - open * 0.5) * sqrt(max(0.0, 1.0 - pow(abs(l.y) / 0.56, 1.7))) - abs(l.x + 0.05 * l.y);
      c = mix(c, uWallC[0] * 0.3, cut(slit, 0.004) * step(abs(l.y), 0.56));
      c = mix(c, uWallC[0] * 0.5, (1.0 - cut(in_ - 0.11 - 0.05 * x, 0.006)) * step(0.0, a.y - 0.02));
      c = mix(c, vec3(1.0), 1.0 - cut(ell(l - vec2(-0.24, 0.24), vec2(0.1, 0.075)), 0.004));
      c = mix(c, vec3(1.0), 1.0 - cut(length(l - vec2(0.17, -0.2)) - 0.035, 0.004));
      id = 33.0;
    } else if (rim > 0.5) id = 32.0;
  }
  // White water: the lip's, clawing down over the face; and torn threads of it running down.
  float hang = uWallK.w;
  vec2 cp = vec2(p.x / (H * 0.085) + warp.x * 1.2, (uWallK.x - v) * 17.0 - 0.2 - hang * (0.6 + 1.5 * no3(vec3(p.x * 0.006, 0.3, 0.9)).r));
  float m = uNear > 0.5 ? -1.0 : claws(cp, 0.5, 7.0);
  float drip = no3(vec3(q.x * 0.022, q.y * 0.004 + uTwo * 0.03, 0.15)).b * 0.62 + no3(vec3(q.x * 0.06, q.y * 0.014 + uTwo * 0.05, 0.4)).b * 0.38;
  float thread = cut(drip - 0.72 + hang * 0.1 - 0.42 * smoothstep(uWallK.x, uWallK.x - 0.38, v), 0.01);
  float foam = max(cut(m, 0.008), thread * step(0.25, v) * step(R * 1.35, od));
  if (foam > 0.5 && uNear < 0.5) {
    float l = no3(vec3(p.x * 0.02, p.y * 0.009, 0.5)).b * 0.75 + no3(vec3(p * vec2(0.055, 0.03), 0.2)).b * 0.25 + (v - uWallK.x) * 1.1;
    vec3 low = uWallC[4] * vec3(0.4, 0.56, 0.84), fo = mix(low, mix(low, uWallC[4], 0.55), cut(l - 0.36, 0.012));
    fo = mix(fo, uWallC[4], cut(l - 0.5, 0.012));
    c = fo; id = 34.0;
  }
  if (uNear > 0.5) {
    // The morning comes through it where it is thin: green, and gold right under the lip.
    bool rear = uWallB.w > 0.5; foam = 0.0;
    if (uDawn.w > 0.0) {
      float up = v - 0.4 + 0.1 * (flow - 0.5) + 0.03 * sin(sx * 1.7), on = (rear ? 0.0 : 1.0) * uDawn.w * (1.0 - smoothstep(0.8, 1.6, vAge));
      c = mix(c, mix(c, uDawn.rgb * vec3(0.16, 0.66, 1.16), 0.7), on * cut(up, 0.01) * (0.55 + 0.45 * band));
      c = mix(c, uDawn.rgb * vec3(0.5, 0.99, 1.24), on * cut(up - 0.13, 0.01) * (0.3 + 0.5 * cut(flow - 0.45, 0.02)));
      c = mix(c, uDawn.rgb, on * cut(up - 0.27, 0.01) * 0.6 * cut(flow - 0.38, 0.02));
    }
    // (White water's own tones: bright on its billows, blue in the creases between them, and the sea's own blue at the very bottom of those.)
    float sun = dot(n, normalize(uSun * vec3(1.0, 1.0, 0.4) + vec3(-0.35, 0.5, 0.2)));
    float l = -0.07 + 0.52 * sqrt(max(0.0, vBillow)) + 0.24 * (sun - 0.5) + 0.5 * (no3(vec3(vP.x * 0.075, vP.y * 0.09, vP.z * 0.065 - uTwo * 0.07)).b - 0.44) + 0.2 * (no3(vec3(vP.x * 0.2, vP.y * 0.24, vP.z * 0.17 - uTwo * 0.18)).b - 0.44);
    vec3 low = uWallC[4] * vec3(0.6, 0.755, 0.94), froth = mix(low, mix(low, uWallC[4], 0.62), cut(l - 0.4, 0.012));
    froth = mix(froth, uWallC[4], cut(l - 0.5, 0.012)); froth = mix(froth, mix(uWallC[2], uWallC[3], 0.5), (1.0 - cut(l - 0.21, 0.012)) * 0.75);
    float old = clamp(vAge, 0.0, 3.0), shed = smoothstep(0.25, 1.9, old);
    if (vAge < 1.95) for (int k = 0; k < 5; k++) {
      float fk = float(k), at = -(rear ? 1.0 : 1.35) * shed + (rear ? 0.95 - fk * 0.13 : 0.93 - fk * 0.062) + (rear ? 0.12 : 0.05) * (no3(vec3(p.x * 0.013, fk * 0.37, uTwo * 0.02)).r - 0.5), y = (v - at) * H * (rear ? 3.6 : 1.75);
      // (Its torn edge is only so deep: past it, all of it or none.)
      if (y < -6.5) continue;
      if (y < 0.0 && claws(vec2(p.x * (0.27 + 0.07 * fk) + warp.x * 2.0, -y * (0.3 + 0.04 * fk) - 0.1), 0.6, fk * 5.0 + 3.0) <= 0.0) continue;
      float hole = no3(vec3(p.x * 0.11 + fk * 0.3, y * 0.03, 0.2 + fk * 0.17)).b * 0.55 + no3(vec3(p.x * 0.3, y * 0.08 + fk * 0.21, 0.6)).b * 0.45;
      if (hole < 0.24 + 0.07 * fk + 0.02 * min(y, 14.0)) continue;
      // (Bright at its torn edge, blue where the sheet before it hangs over.)
      float s = min(y * 0.13, mix(9.0, 0.3 + 0.03 * y, smoothstep(0.3, 1.2, old))) + (no3(vec3(p.x * 0.16, y * 0.06, fk * 0.2)).g - 0.5) * 1.6;
      c = mix(uWallC[4], vec3(0.5, 0.72, 0.9), cut(s - 0.35 + 0.05 * fk, 0.02)); c = mix(c, mix(uWallC[2], uWallC[3], 0.45), cut(s - 0.8, 0.02));
      if (vAge > 0.45) c = froth;
      foam = 1.0; id = 34.0 + fk; break;
    }
    if (vAge > 0.0) {
    // Broken, it is white water all through: lumps on lumps, blue in their hollows, and the sea seen in rents of it far behind.
    float whole = smoothstep(1.0, 1.95, vAge);
    // (Run out, it is white only at its front and in what that leaves: behind it the sea comes after, clear, foam drawn out on it.)
    float far = uWallB.w > 0.5 ? 1.0 + (1.0 - v) : v, rent = smoothstep(1.9, 2.8, vAge) * smoothstep(0.4, 0.8, far + 0.3 * (no3(vec3(vP.xz * 0.05, 0.4)).r - 0.5));
    // (Nearly gone, its front thins with the rest: the clear sheet runs on from there.)
    rent = max(rent, smoothstep(1.2, 0.5, H) * step(1.9, vAge));
    if (rent > 0.02) {
      float net = min(no3(vec3(vP.x * 0.2 + warp.x * 0.3, vP.z * 0.13, 0.35)).b, no3(vec3(vP.x * 0.44, vP.z * 0.3, 0.6)).b * 1.2);
      vec3 sea = mix(uWallC[2], uWallC[3], 0.55); sea = mix(sea, mix(uWallC[3], vec3(0.72, 0.92, 0.9), 0.35), cut(no3(vec3(vP.x * 0.11, vP.z * 0.3, 0.8)).g - 0.52, 0.02));
      // (As it goes down it opens, hole by hole between its foam, on the sea that is there; and far out it has done so already.)
      float full = smoothstep(0.1, 1.5, vP.y + 0.6 * (no3(vec3(vP.xz * 0.04, 0.9)).r - 0.5)) * (1.0 - smoothstep(12.0, 40.0, length(vP.xz - uKeel.xy)) * smoothstep(7.0, 2.5, H));
      if (net > mix(0.2, 1.05, full) || full < 0.03) discard;
      if (rent > 0.5 || net > 0.3) { c = mix(sea, uWallC[4], 1.0 - cut(net - 0.5 + 0.22 * rent, 0.015)); foam = 1.0; id = 34.0; ink = 0.2; whole = 0.0; }
    }
    if (whole > 0.0 && l + 0.6 > 1.6 - whole * 1.5) {
      c = froth; foam = 1.0; id = 34.0; ink = 0.6;
      }
  }
  }
  if (uNear > 0.5 && uKeel.w > 0.0 && uWallB.w < 0.5) {
    // White water she tears out of it: a collar at her waterline, and what streams from her back up the face.
    vec2 r = vP.xz - uKeel.xy; float s = sin(uKeel.z), o = cos(uKeel.z); r = vec2(r.x * o - r.y * s, r.x * s + r.y * o); 
    // (No water within her: over her deck it is cut out in her own shape.)
    if (length(r / vec2(0.5, 1.45)) < 1.0 && abs(vP.y - uKeelY) < 1.6) discard;
    r.y -= max(0.0, vP.y - uKeelY - 0.4) * step(r.y, 0.0);
    float torn = no3(vec3(vP.xz * 0.24, uTwo * 0.35)).b * 0.6 + no3(vec3(vP.zx * 0.62, uTwo * 0.5)).b * 0.4 - 0.42, q2 = 0.2 * uKeel.w - (length(r / vec2(0.72, 1.75)) - 1.0) + torn * 1.3;
    float wake = 0.22 + 0.34 * max(0.0, -r.y - 0.9) - abs(r.x) + torn * 1.7, far = no3(vec3(r.x * 0.34, r.y * 0.1 + uTwo * 0.3, 0.5)).b - 0.3 - 0.085 * max(0.0, -r.y - 1.0) - 0.5 * smoothstep(2.0, 9.0, -r.y);
    if (q2 > 0.0 || (wake > 0.0 && r.y < -0.5 && far > 0.0)) { c = mix(uWallC[4] * vec3(0.62, 0.78, 0.96), uWallC[4], cut(max(q2, min(wake, far * 2.0)) - 0.16, 0.02)); id = 34.0; ink = 0.25; }
  }
  if (uNear > 0.5 && uWallB.w > 0.5 && uDawn.w > 0.5 && vP.y < 0.05 * H) discard;
  if (uNear > 0.5 && uWallB.w < 0.5) {
    // Its foot: not a rim where it goes under, but white water run out in lobes.
    float low = vP.y - uFoot - min(1.0, H / 40.0) * (3.4 * (no3(vec3(vP.xz * 0.021, uTwo * 0.03)).r - 0.5) + 1.3 * (no3(vec3(vP.xz * 0.075, 0.4 + uTwo * 0.04)).g - 0.5));
    if (low < 0.0) discard;
    float lace = no3(vec3(vP.xz * 0.05, 0.8)).b;
    if (low < 0.9 * lace) { c = uWallC[4]; ink = 0.0; } else if (low < 1.9 * lace) { c = mix(uWallC[2], uWallC[3], 0.7); ink = 0.0; }
  }
  if (uNear < 0.5) c = foam > 0.5 ? ember(c, uWallC[4], vP, n) : onWater(c, vP, n);
  float k; c = air(c, vP, k);
  // (Its ends go into spray and the dark.)
  if (uWallB.y > 0.0) { float e = smoothstep(0.45, 0.92, abs(vUV.x) + 0.12 * (flow - 0.5)); c = mix(c, uAirB.rgb * 1.15, e); ink *= 1.0 - e; if (uNear > 0.5) { ink *= 1.0 - smoothstep(0.35, 0.8, k); if (max(e, k) > 0.95) id = 30.0; } }
  put(c, ink * (1.0 - 0.7 * k), n * 0.25, id);
}
`,Gt=Wt.replace(/uniform float uNear;/,`const float uNear = 0.0;`),Kt=Wt.replace(/uniform float uNear;/,`const float uNear = 1.0;`).replace(/uniform vec4 uEyeAt;/,`const vec4 uEyeAt = vec4(0.0);`).replace(/uniform vec4 uEyeK;/,`const vec4 uEyeK = vec4(0.0);`),qt=`
uniform sampler2D tShore;  // how far up from the water's edge a place is (-16 to 16 columns), over the bay
uniform vec4 uShoreAt;     // where that lies (x, z), one over how wide and how long it is
uniform vec4 uStrand;      // how high the strand lies over the sea
float shore(vec2 p){ return textureLod(tShore, (p - uShoreAt.xy) * uShoreAt.zw, 0.0).r * 32.0 - 16.0; }
`,Jt=Ot+qt+`
layout(location = 0) in vec2 aUV;
out vec3 vP;
void main(){
  vec2 p = uShoreAt.xy + vec2(aUV.x * 0.5 + 0.5, aUV.y) / uShoreAt.zw;
  vP = vec3(p.x, 0.02 + uStrand.x * smoothstep(-0.4, 0.5, shore(p)), p.y);
  gl_Position = uVP * vec4(vP, 1.0);
}
`,Yt=kt+Mt+qt+`
in vec3 vP;
uniform vec4 uWater;       // how far up the sand the sheet stands, how far out the bay is drawn off, how far up it has been wet, how much of the sheet is there
uniform vec4 uWaterK;      // how much foam lies where it was, how wet, the morning, how torn its edge is
void main(){
  vec2 q = vP.xz; float d = shore(q), n1 = no3(vec3(q * 0.05, 0.3)).r - 0.5, n2 = no3(vec3(q * 0.17, 0.7)).g - 0.5, n3 = no3(vec3(q * 0.42, 0.2)).g - 0.5, day = uWaterK.z;
  vec3 c = vec3(0.0); float al = 0.0;
  #define LAY(v, k) { float k_ = (k); c = mix(c, v, k_ / max(1e-4, k_ + al * (1.0 - k_))); al = k_ + al * (1.0 - k_); }
  vec3 sand = mix(vec3(0.5, 0.33, 0.36), vec3(0.71, 0.45, 0.4), day), wet = sand * vec3(0.84, 0.8, 0.86), sky = mix(vec3(0.62, 0.56, 0.68), vec3(0.96, 0.78, 0.72), day), pale = mix(vec3(0.78, 0.85, 0.97), vec3(1.0, 0.99, 0.96), day);
  float back = uWater.y;
  if (back > 0.05) {
    float in_ = d + back + (n1 * 6.0 + n2 * 2.0) * smoothstep(0.0, 4.0, back), on = 1.0 - smoothstep(-0.7, 0.5, d + n3);
    // (It ends nowhere on a line: out there the sea lies over it again.)
    vec2 rim = (q - uShoreAt.xy) * uShoreAt.zw; float room = min(min(rim.x, 1.0 - rim.x), min(rim.y, 1.0 - rim.y)); on *= smoothstep(0.02, 0.2, room + 0.12 * n1);
    LAY(mix(vec3(0.16, 0.34, 0.5), vec3(0.3, 0.62, 0.66), day), 0.8 * smoothstep(-8.0, -1.0, in_) * on)
    LAY(mix(vec3(0.36, 0.6, 0.66), vec3(0.62, 0.84, 0.78), day), 0.7 * cut(in_ + 1.6, 0.03) * on)
    // (Its last edge, going out: a pale line; then the floor, in ripples, with the sky lying in what is left between them.)
    LAY(pale, 0.9 * cut(in_ + 0.35, 0.03) * on)
    LAY(wet, cut(in_, 0.03) * on)
    float rip = sin(d * 5.2 + n1 * 14.0 + n2 * 7.0);
    LAY(wet * 0.9, cut(rip - 0.55, 0.05) * cut(in_ - 0.5, 0.05) * on * 0.5)
    // (Long films of water, along the way it went out: wide by the sea, few by the land.)
    float film = no3(vec3(q.x * 0.03 + n1 * 0.14, q.y * 0.05 + d * 0.03 + n2 * 0.05, 0.45)).g - 0.5;
    LAY(mix(sky, vec3(0.5, 0.7, 0.76), 0.35), cut(film + 0.1 * n2 + 0.05 - 0.014 * in_, 0.012) * cut(in_ - 0.3, 0.05) * on * 0.62)
  }
  // Wet: darker, and shining where it lies level.
  float been = uWater.z - d + n1 * 2.4 + n2 * 0.9;
  if (uWaterK.y > 0.0) {
    float k = uWaterK.y * smoothstep(-back - 1.2, -back + 0.2, d) * step(-1.0, d);
    LAY(vec3(0.33, 0.15, 0.2), 0.28 * cut(been, 0.02) * k)
    LAY(sky, 0.3 * k * cut(been - 0.5, 0.02) * cut(no3(vec3(q.x * 0.05, q.y * 0.21, 0.55)).g - 0.56 + 0.1 * n3, 0.02))
  }
  float f = uWater.x - d + (n1 * 5.0 + n2 * 2.2) * uWaterK.w + n3 * 0.5, on = uWater.w * smoothstep(-7.0, -1.0, d);
  float m = no3(vec3(q * 0.115 + n2 * 0.12, 0.35)).b, l = no3(vec3(q * 0.21 + n1 * 0.15, 0.6)).b, net = min(m, l * 1.15);
  if (f > 0.0 && on > 0.0) {
    LAY(mix(vec3(0.3, 0.46, 0.66), vec3(0.62, 0.82, 0.86), day), 0.42 * on)
    LAY(mix(vec3(0.2, 0.36, 0.6), vec3(0.36, 0.62, 0.78), day), 0.4 * on * smoothstep(1.0, -3.5, d))
    LAY(sky, 0.4 * on * cut(no3(vec3(q.x * 0.04, q.y * 0.19 + uT * 0.02, 0.85)).g - 0.6, 0.02))
    LAY(pale, on * (1.0 - cut(net - 0.24 + 0.022 * f, 0.012)) * 0.92)
    // Its edge: a lip of foam, and its own small shade on the sand.
    LAY(pale, on * (1.0 - cut(f - 0.26 - 0.5 * max(0.0, n2 + 0.2), 0.02)))
  } else if (uWaterK.x > 0.0) {
    if (f > -0.14) LAY(vec3(0.3, 0.14, 0.2), 0.4 * uWater.w)
    // What it leaves: threads of its lace, sinking in.
    LAY(pale, 0.85 * step(-0.5, d) * cut(been - 0.3, 0.02) * (1.0 - cut(net - 0.2 * uWaterK.x + 0.02, 0.01)) * step(0.02, uWaterK.x))
  }
  if (al < 0.01) discard;
  oColor = vec4(c, 0.0); oId = vec4(al, 0.0, 0.0, 50.0 / 255.0);
}
`,Xt=Ot+`
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec4 aAt;
layout(location = 3) in vec4 aTurn;
layout(location = 4) in vec4 aMore;
out vec3 vP, vN; flat out vec4 vMore; out vec3 vL;
vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
/** A billow of white water: no ball, but heads on heads, the most of them on its upper side. */
vec3 billowed(vec3 p, float seed){
  float a = no3(p * 0.17 + seed).b, b = no3(p * 0.4 + seed * 1.7).b;
  return p * (0.66 + 0.5 * sqrt(max(a, 0.0)) + 0.2 * (sqrt(max(b, 0.0)) - 0.5)) * vec3(1.12, 0.92, 1.0);
}
void main(){
  vec3 l = aPos, nor = aNor;
  if (aMore.x > 0.5) {
    vec3 s = normalize(cross(aPos, abs(aPos.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), q = cross(aPos, s); l = billowed(aPos, aMore.w);
    nor = normalize(cross(billowed(normalize(aPos + 0.14 * s), aMore.w) - l, billowed(normalize(aPos + 0.14 * q), aMore.w) - l)); if (dot(nor, aPos) < 0.0) nor = -nor;
    nor = normalize(nor + 0.5 * aPos);
  }
  l.y += aMore.z * abs(l.x) * abs(l.x) * 1.1;
  vP = aAt.xyz + turn(aTurn, l * aAt.w); vN = turn(aTurn, nor); vMore = aMore; vL = aPos;
  gl_Position = uVP * vec4(vP, 1.0);
}
`,Zt=kt+Mt+`
in vec3 vP, vN; flat in vec4 vMore; in vec3 vL;
uniform vec3 uManyC, uManyShade;
uniform float uManyInk;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  if (vMore.x > 0.5) {
    // White water in the mass: white on top, a pale side, and blue where it turns under into the next; hardly a line, and that broken.
    float grain = no3(vP * 0.045 / max(0.35, vMore.z + 0.35)).r - 0.5, l = 0.62 * n.y + 0.42 * dot(n, uSun) + grain * 1.1 - 0.05;
    // (Where it goes into the rest it has the tone of the rest: no shadow shuts it off.)
    l = mix(l, 0.2 + grain * 0.9, smoothstep(0.25, -0.45, vL.y));
    vec3 c = mix(uManyShade * vec3(0.86, 0.9, 0.97), uManyShade, cut(l + 0.22, 0.02)); c = mix(c, mix(uManyShade, uManyC, 0.62), cut(l - 0.1, 0.02)); c = mix(c, uManyC, cut(l - 0.34, 0.02));
    float k; c = air(c, vP, k);
    put(c, uManyInk * cut(no3(vP * 0.07 + 0.31).g - 0.5, 0.02) * (1.0 - 0.8 * k), n * 0.12, 34.0);
    return;
  }
  float d = dot(n, uSun) + (no3(vP * 0.06).b - 0.5) * 0.7;
  vec3 c = mix(uManyShade, mix(uManyShade, uManyC, 0.6), cut(d + 0.12, 0.01));
  c = mix(c, uManyC, cut(d - 0.2, 0.01));
  float k; c = air(c, vP, k);
  put(c, uManyInk * (1.0 - 0.8 * k), n * 0.5, 40.0 + vMore.y);
}
`,Qt=Ot+`
layout(location = 0) in vec4 aAt;     // where, and half how wide
layout(location = 1) in vec4 aDir;    // the way it runs, and which side (\u22121, 1)
layout(location = 2) in vec4 aCol;
layout(location = 3) in vec2 aUv;
out vec4 vC; out vec2 vUv; out vec3 vP;
uniform float uHalo;
void main(){
  vec3 p = aAt.xyz;
  if (uHalo > 0.5) { // a disc, turned to the eye
    vec3 f = normalize(uEye - p), r = normalize(cross(vec3(0.0, 1.0, 0.0), f)), u = cross(f, r);
    p += (r * aUv.x + u * aUv.y) * aAt.w + f * aDir.w;
  } else p += normalize(cross(normalize(aDir.xyz), uEye - p)) * aAt.w * aDir.w;
  vP = p; vC = aCol; vUv = aUv; gl_Position = uVP * vec4(p, 1.0);
}
`,$t=kt+`
in vec4 vC; in vec2 vUv; in vec3 vP;
layout(location = 0) out vec4 oColor;
uniform float uHalo, uKind;       // 0 a solid stroke, 1 a beam of light
void main(){
  float a = vC.a;
  if (uHalo > 0.5 && uKind > 0.5) {
    // (Soft: a small flame's own.)
    float r = 1.0 - min(1.0, length(vUv)); a *= 0.75 * r * r * r + 0.25 * smoothstep(0.62, 0.9, r);
  } else if (uHalo > 0.5) {
    float r = length(vUv), an = atan(vUv.y, vUv.x);
    r += (no3(vec3(cos(an) * 0.3, sin(an) * 0.3, uTwo * 0.05 + 0.2)).r - 0.5) * 0.16 * smoothstep(0.2, 0.7, r);
    a *= (1.0 - cut(r - 0.96, 0.004)) * 0.14 + (1.0 - cut(r - 0.6, 0.004)) * 0.24 + (1.0 - cut(r - 0.3, 0.004)) * 0.62;
  } else if (uKind > 0.5) {
    float e = 1.0 - abs(vUv.y), w = no3(vec3(vUv.x * 1.3, vUv.y * 0.3, 0.3 + uT * 0.01)).r - 0.5;
    a *= (cut(e - 0.05 + w * 0.12, 0.01) * 0.45 + cut(e - 0.46 + w * 0.3, 0.01) * 0.55) * (1.0 - smoothstep(0.1, 1.0, vUv.x));
  }
  if (a < 0.003) discard;
  oColor = vec4(vC.rgb * a, a);
}
`,en=`#version 300 es
precision highp float; precision highp sampler2D; precision highp sampler3D;
in vec2 vUv;
out vec4 oOut;
uniform sampler2D tColor, tId, tDepth;
uniform sampler3D tNoise;
uniform vec2 uPx;            // one texel of the pictures
uniform vec4 uLens;          // near, far, how thick the pen is (texels), aspect
uniform vec4 uInk;           // rgb, how dark
uniform vec4 uInkK;          // how far off lines inside a shape are drawn, how far off outlines, the wobble, boil
uniform vec4 uSpeed;         // speed lines: how much, toward x, y (\u22121 to 1), how near they come
uniform vec4 uSpeedC;        // rgb, 1 over dark
uniform vec4 uImpact;        // an impact frame: 0 none, else 1; where its tones part; toward x, y
uniform vec3 uImpactA, uImpactB, uImpactC;
uniform vec4 uBlow;          // the shape of the blow drawn over it: 0 none, 1 a stroke that comes down and bursts, 2 a fist that shuts, 3 water torn upward; its turn, its size, its chance
uniform vec4 uRain;          // how much, its slant, how fast, its size
uniform vec3 uRainC;
uniform vec4 uFade;          // rgb, how much
uniform vec4 uWash;          // the paper showing through: 0 whole to 1 all gone (washes), its size, , 
uniform vec3 uGrade[2];      // lift, gain
uniform float uTwo, uAspect, uPaper, uT;
uniform float uFlip;         // -1: the picture the other way round
uniform vec4 uOpen;          // what is under the canvas shows through: 1 on, how far round the landing, over how much of the sky, how much of her is still drawn
uniform vec3 uOpenAt;        // the landing (x, z), the eye's height
uniform vec3 uRay[3], uFrom; // the eye: right, up (times the lens), forward; where it stands
float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * uLens.x * uLens.y / (uLens.y + uLens.x - z * (uLens.y - uLens.x)); }
float h1(float n){ return fract(sin(n * 127.1 + 74.7) * 43758.5453); }
/** What of the drawn picture stands whatever has opened: 1 water of the wave (50: the thin water on the sand, only so much of it as it says),  her as long as she is drawn; 0 the sea and the sky. */
float stands(vec4 id, float d){ float n = floor(id.z * 255.0 + 0.5) * 256.0 + floor(id.w * 255.0 + 0.5); if (n == 50.0) return id.x; return d >= 0.99999 || n < 30.5 ? 0.0 : n < 56.5 ? 1.0 : uOpen.w; }
/**
 * Has it opened here (more than 0: how far inside its edge)? The cloud tears from over the landing outward; on the water the storm's dark
 * runs back from the landing toward us, and to both sides as the cloud's own edge does (a border of its own out there would lie as a ruled line).
 */
float opened(vec2 uv, out float lump){
  vec3 d = normalize(uRay[2] + uRay[0] * uv.x + uRay[1] * uv.y); vec2 to = uOpenAt.xy - uFrom.xz;
  float az = atan(d.x * to.y - d.z * to.x, dot(d.xz, to)), el = asin(clamp(d.y, -1.0, 1.0));
  vec2 q = vec2(az * 1.5, el * 2.6); float a = texture(tNoise, vec3(q * 0.42, uTwo * 0.012)).b, b = texture(tNoise, vec3(q * 1.15, 0.6)).b;
  lump = a * 0.65 + b * 0.35;
  float k = uOpen.z, side = 0.12 + 3.4 * k * k + 60.0 * pow(k, 9.0), over = 0.02 + 2.2 * k * k;
  float sky = 1.0 - length(vec2(az / side, max(el, 0.0) / over)) + (lump - 0.42) * 0.5;
  if (d.y >= -0.0008) return sky;
  vec2 p = uFrom.xz + d.xz * (uOpenAt.z / -d.y);   float n = texture(tNoise, vec3(p * 0.045, 0.3)).r - 0.5, near = length(to) - length(p - uFrom.xz), sea = 1.0 - near / max(uOpen.y, 0.01) + n * 0.2;
  return min(sea, 1.0 - abs(az) / side + (lump - 0.42) * 0.5);
}
void main(){
  vec2 sUv = vUv; if (uFlip < 0.0) sUv.x = -sUv.x;
  vec2 uv = sUv * 0.5 + 0.5;
  // (Where it has opened, and nothing that stands is within a pen's reach, there is nothing to draw.)
  float lump = 0.0, o = -1.0, px = 0.002;
  if (uOpen.x > 0.0) {
    o = opened(sUv, lump); px = max(fwidth(o), 0.002);
    if (o > 0.34 + px) {
      vec2 r = uPx * uLens.z * 1.35; float any = 0.0;
      for (int j = 0; j < 9; j++) {
        vec2 s = j == 0 ? vec2(0.0) : (j < 5 ? 1.0 : 0.5) * ((j & 3) == 1 ? vec2(r.x, 0.0) : (j & 3) == 2 ? vec2(-r.x, 0.0) : (j & 3) == 3 ? vec2(0.0, r.y) : vec2(0.0, -r.y));
        vec4 b = textureLod(tId, uv + s, 0.0); any = max(any, b.z * 65280.0 + b.w * 255.0);
      }
      if (any < 30.5) { oOut = vec4(0.0); return; }
    }
  }
  vec2 wob = (texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 1.9, floor(uTwo * 8.0) * 0.031 * uInkK.w)).rg - 0.5) * uInkK.z;
  vec3 c = texture(tColor, uv).rgb;
  float flat_ = texture(tColor, uv).a;
  float ink = 0.0, held = 0.0; bool miss = false;   // (miss: no line here: it need not look twice)
  float swell = 0.75 + 0.6 * texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 0.7, 0.3)).r;
  for (int k = 0; k < 2; k++) {
    if (k == 1 && miss) { held *= 2.0; break; }
    vec2 at = uv + (wob + (k == 0 ? vec2(0.25, 0.12) : vec2(-0.25, -0.12))) * uPx * 2.0;
    vec4 a0 = textureLod(tId, at, 0.0); float d0 = lin(textureLod(tDepth, at, 0.0).r), i0 = 1.0 / d0;
    vec2 pen = uPx * uLens.z * swell;
    float seam = 0.0, turn = 0.0, jump = 0.0, take = textureLod(tColor, at, 0.0).a, nearD = d0, own = uOpen.x > 0.0 ? stands(a0, textureLod(tDepth, at, 0.0).r) : 1.0; held += 0.5 * own;
    vec4 inv;
    for (int j = 0; j < 4; j++) {
      vec2 s = j == 0 ? vec2(pen.x, 0.0) : j == 1 ? vec2(-pen.x, 0.0) : j == 2 ? vec2(0.0, pen.y) : vec2(0.0, -pen.y);
      vec4 b = textureLod(tId, at + s * 0.62, 0.0); float z = textureLod(tDepth, at + s, 0.0).r, d = lin(z); if (uOpen.x > 0.0) own = max(own, stands(b, z));
      inv[j] = 1.0 / d; nearD = min(nearD, d);
      seam = max(seam, step(0.002, abs(b.z - a0.z) + abs(b.w - a0.w)));
      turn = max(turn, length(b.xy - a0.xy));
      take = d < d0 * 0.98 ? textureLod(tColor, at + s, 0.0).a : take;
    }
    jump = max(abs(inv.x + inv.y - 2.0 * i0), abs(inv.z + inv.w - 2.0 * i0)) * d0;
    float inner = 1.0 - smoothstep(uInkK.x * 0.4, uInkK.x, nearD), outer = 1.0 - smoothstep(uInkK.y * 0.3, uInkK.y, nearD);
    float e = max(smoothstep(0.045, 0.11, jump) * outer, max(seam * 0.85, smoothstep(0.24, 0.36, turn) * 0.5) * inner);
    ink += 0.5 * e * take * (uOpen.x > 0.0 ? max(own, 0.0) : 1.0);
    miss = max(seam * inner, max(jump - 0.03, turn - 0.18)) <= 0.0;
  }
  float al = 1.0;
  if (uOpen.x > 0.0) {
    // (It has no rim: the cloud thins out over what it uncovers in washes, each with a lumpy edge of its own, and the morning spills back over
    // the storm the same way. In the sky it is white cloud; on the water only light, or the land would lie in a ring.)
    float way = normalize(uRay[2] + uRay[0] * sUv.x + uRay[1] * sUv.y).y, wet = smoothstep(0.13, -0.17, way + (lump - 0.42) * 0.5), a = o + (lump - 0.42) * 0.3, b = o + (0.42 - lump) * 0.35;
    #define WASH(at, v) smoothstep((at) - px, (at) + px, v)
    if (held < 0.5) {
      vec3 far = mix(vec3(0.42, 0.62, 0.86), vec3(0.2, 0.33, 0.55), wet), mid = mix(vec3(0.72, 0.84, 0.96), vec3(0.33, 0.47, 0.68), wet), near = mix(vec3(0.97, 0.97, 0.96), vec3(0.5, 0.6, 0.76), wet);
      c = mix(c, far, 0.3 * WASH(-0.62, a)); c = mix(c, far, 0.4 * WASH(-0.36, b)); c = mix(c, mid, 0.7 * WASH(-0.17, a)); c = mix(c, near, 0.9 * WASH(-0.05, b));
    }
    float thin = 0.35 * WASH(0.0, a) + 0.35 * WASH(0.1, b) + 0.3 * WASH(0.2, a);
    al = max(1.0 - thin, max(held, ink));
  }
  c = mix(c, uInk.rgb, ink * uInk.w);
  // Rain, drawn: long strokes on a slant, that fall.
  if (uRain.x > 0.0) for (int k = 0; k < 2; k++) {
    float fk = float(k), z = uRain.w * (1.0 + fk * 1.1);
    vec2 p = vec2(uv.x * uAspect, uv.y); p.x += p.y * uRain.y;
    float x = p.x * z * 34.0, i = floor(x), r = h1(i + fk * 311.0);
    float y = fract(p.y * (0.55 + 0.3 * r) + r * 9.0 + uT * (2.6 + 1.6 * r));
    float len = 0.1 + 0.32 * r * r, w = (0.05 + 0.07 * h1(i + 3.0)) * sin(clamp(y / len, 0.0, 1.0) * 3.1416);
    float l = step(y, len) * step(1.0 - uRain.x * 0.62, h1(r * 91.0)) * smoothstep(w + 0.03, w, abs(fract(x) - 0.5));
    c = mix(c, uRainC, l * (0.62 - 0.25 * fk));
  }
  // Speed: strokes rushing in from the edge toward where it goes, cut afresh every drawing.
  if (uSpeed.x > 0.0) {
    vec2 p = vec2((sUv.x - uSpeed.y) * uAspect, sUv.y - uSpeed.z); float r = length(p), a = atan(p.y, p.x);
    for (int k = 0; k < 2; k++) {
      float n = k == 0 ? 46.0 : 104.0, s = a / 6.2831853 * n, i = floor(s), f = abs(fract(s) - 0.5) * 2.0, h = h1(i + floor(uTwo * 12.0) * 7.0 + float(k) * 99.0);
      float from = uSpeed.w * (0.8 + 1.1 * h1(h * 31.0)), w = (h - 0.35) * smoothstep(from, from + 1.0, r) * (k == 0 ? 0.9 : 0.75);
      c = mix(c, uSpeedC.rgb, smoothstep(0.03, 0.0, f - w) * step(1.0 - uSpeed.x, h1(h * 57.0)) * smoothstep(from, from + 0.12, r) * uSpeedC.a);
    }
  }
  c = uGrade[0] + c * (uGrade[1] - uGrade[0]);
  if (uImpact.x > 0.0) {
    float l = dot(c, vec3(0.3, 0.55, 0.15));
    vec2 p = vec2((sUv.x - uImpact.z) * uAspect, sUv.y - uImpact.w); float r = length(p), a = atan(p.y, p.x);
    float s = a / 6.2831853 * 38.0, i = floor(s), f = abs(fract(s) - 0.5) * 2.0, h = h1(i + floor(uTwo * 24.0) * 3.0 + uBlow.w);
    float ray = step(f, (h - 0.25) * smoothstep(0.25 + h * 0.6, 1.9, r) * 1.5);
    float m = step(uImpact.y, l + (texture(tNoise, vec3(uv * 0.7, 0.5)).b - 0.5) * 0.12);
    c = mix(uImpactA, uImpactB, abs(m - ray));
    c = mix(c, uImpactA, ink * m);
    if (uBlow.x > 0.5) {
      // The blow itself, in thick ink: jags as a brush throws them, a dark heart in them, and the way it came.
      vec2 q = p / uBlow.z, w = (texture(tNoise, vec3(p * 0.6, uBlow.w * 0.13)).rg - 0.5) * 0.1; q = vec2(q.x * cos(uBlow.y) + q.y * sin(uBlow.y), q.y * cos(uBlow.y) - q.x * sin(uBlow.y)); q += w;
      float qr = length(q), qa = atan(q.y, q.x), kind = uBlow.x, body = -1.0, heart = -1.0;
      for (int k = 0; k < 2; k++) {
        float n = k == 0 ? 11.0 : 23.0, t = (qa / 6.2831853 + 0.5) * n + uBlow.w * 0.37, j = mod(floor(t), n), g = h1(j + uBlow.w * 7.0 + float(k) * 40.0);
        float tri = 1.0 - abs(fract(t) - 0.5) * 2.0, far = (k == 0 ? 0.55 + 1.5 * g * g : 0.4 + 0.75 * g);
        if (kind > 2.5) far *= 0.35 + 1.15 * max(0.0, sin(qa));
        body = max(body, (0.3 + (far - 0.3) * pow(tri, 1.7)) - qr);
        heart = max(heart, (0.1 + (far * 0.62 - 0.1) * pow(tri, 2.6)) - qr);
      }
      if (kind < 1.5) {
        // (It came from behind it, wide and torn at the far end.)
        float back = q.x, tear = 0.3 * h1(floor(q.y * 9.0 + 40.0) + uBlow.w), band = (0.13 + 0.12 * smoothstep(0.0, 3.0, back)) * step(0.0, back) - abs(q.y);
        body = max(body, band * step(back, 3.4 + tear * 4.0)); heart = max(heart, (band - 0.07) * step(back, 2.6 + tear * 5.0) * step(0.06, abs(fract(q.y * 7.0) - 0.5)));
      } else if (kind < 2.5) {
        float jaw = 0.16 + 0.26 * abs(cos(qa)) + 0.1 * h1(floor(qa * 7.0) + uBlow.w);
        body = min(jaw - abs(qr - 0.95), 1.0); heart = min(jaw * 0.55 - abs(qr - 1.0), 1.0);
        float t = qa / 6.2831853 * 26.0, g = h1(floor(t) + uBlow.w * 3.0); body = max(body, (0.75 - abs(fract(t) - 0.5) * 2.4) * step(1.0, qr) * step(qr, 1.3 + g) * 0.3);
      }
      c = mix(c, uImpactC, step(0.0, body)); c = mix(c, uImpactA, step(0.0, heart));
      c = mix(c, uImpactA, step(abs(body), 0.02));
    }
  }
  c = mix(c, uFade.rgb, uFade.w);
  // The paper it is all on.
  // (Read on a slant through the block of chance, so that it never comes round to itself as a tile.)
  vec2 pg = uv * vec2(uAspect, 1.0);
  float g = texture(tNoise, vec3(pg * 9.0, dot(pg, vec2(2.37, 3.71)))).r + texture(tNoise, vec3(pg.yx * 23.0, dot(pg, vec2(7.13, -5.39)))).g - 1.0;
  c *= 1.0 + g * uPaper;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  if (uWash.x > 0.0) {
    float w = texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * uWash.y, 0.4)).r * 0.6 + texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * uWash.y * 2.7, 0.6)).r * 0.25 + (1.0 - uv.y) * 0.3;
    w += (texture(tNoise, vec3(uv * vec2(uAspect, 1.0) * 5.3, 0.8)).g - 0.5) * 0.09;
    // (A wash's edge: sharp, and a little darker where the water stopped.)
    float q = uWash.x * 1.35 - w;
    al *= 1.0 - smoothstep(0.0, 0.022, q);
    c *= 1.0 - 0.1 * smoothstep(-0.05, 0.0, q);
  }
  oOut = vec4(clamp(c, 0.0, 1.0) * al, al);
}
`,tn=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),nn=new Float32Array(256),rn=class{gl;p;at=new Map;constructor(e,t){this.gl=e,this.p=t;let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;r++){let n=e.getActiveUniform(t,r),i=n.name.replace(/\[0\]$/,``);this.at.set(i,{loc:e.getUniformLocation(t,n.name),type:n.type,n:n.size})}}told=new Set;begin(){let e=this.gl;for(let t of this.told){let{loc:n,type:r,n:i}=this.at.get(t);r===e.FLOAT?e.uniform1fv(n,nn,0,i):r===e.FLOAT_VEC2?e.uniform2fv(n,nn,0,i*2):r===e.FLOAT_VEC3?e.uniform3fv(n,nn,0,i*3):r===e.FLOAT_VEC4&&e.uniform4fv(n,nn,0,i*4)}this.told.clear()}set(e,t){let n=this.at.get(e);if(!n)return;this.told.add(e);let r=this.gl,i=typeof t==`number`?[t]:Array.isArray(t)&&Array.isArray(t[0])?t.flat():t;n.type===r.FLOAT?r.uniform1fv(n.loc,i):n.type===r.FLOAT_VEC2?r.uniform2fv(n.loc,i):n.type===r.FLOAT_VEC3?r.uniform3fv(n.loc,i):n.type===r.FLOAT_VEC4?r.uniform4fv(n.loc,i):n.type===r.FLOAT_MAT4?r.uniformMatrix4fv(n.loc,!1,i):r.uniform1i(n.loc,t)}all(e){for(let t in e)this.set(t,e[t])}},an={page:[Rt,en],sea:[Vt,Ht],sky:[Rt,zt],thing:[Nt,Pt],stroke:[Qt,$t],puff:[It,Lt],shade:[Nt,Ft],wall:[Ut,Gt],tide:[Ut,Kt],many:[Xt,Zt],strand:[Jt,Yt]};function on(e){let t=new Uint8Array(e*e*e*4),n=90210,r=()=>(n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296),i=e=>e*e*e*(e*(e*6-15)+10),a=t=>{let n=new Int32Array(e),r=new Float64Array(e),a=new Float64Array(e);for(let o=0;o<e;o++){let s=o/e*t;n[o]=Math.floor(s),r[o]=s,a[o]=i(s-n[o])}return{i:n,u:r,f:a}},o=e=>{let t=Float32Array.from({length:e*e*e},r),{i:n,f:i}=a(e);return(r,a,o)=>{let s=n[r],c=n[a],l=n[o],u=i[r],d=i[a],f=i[o],p=(s+1)%e,m=c*e,h=(c+1)%e*e,g=l*e*e,_=(l+1)%e*e*e;return t[s+m+g]*(1-u)*(1-d)*(1-f)+t[p+m+g]*u*(1-d)*(1-f)+t[s+h+g]*(1-u)*d*(1-f)+t[p+h+g]*u*d*(1-f)+t[s+m+_]*(1-u)*(1-d)*f+t[p+m+_]*u*(1-d)*f+t[s+h+_]*(1-u)*d*f+t[p+h+_]*u*d*f}},s=e=>{let t=Float32Array.from({length:e*e*e*3},r),{i:n,u:i}=a(e);return(r,a,o)=>{let s=n[r],c=n[a],l=n[o],u=i[r],d=i[a],f=i[o],p=u-s,m=d-c,h=f-l,g=9;for(let n=0;n<3;n++){let r=n===2?-1:n,i=r<0?h:r>0?1-h:0;if(i*i>=g)continue;let a=(l+r+e)%e*e*e;for(let n=0;n<3;n++){let o=n===2?-1:n,h=o<0?m:o>0?1-m:0;if(i*i+h*h>=g)continue;let _=a+(c+o+e)%e*e;for(let n=0;n<3;n++){let a=n===2?-1:n,m=a<0?p:a>0?1-p:0;if(i*i+h*h+m*m>=g)continue;let v=(_+(s+a+e)%e)*3,y=s+a+t[v]-u,b=c+o+t[v+1]-d,x=l+r+t[v+2]-f,S=y*y+b*b+x*x;S<g&&(g=S)}}}return Math.max(0,1-Math.sqrt(g))}},c=o(5),l=o(11),u=o(13),d=o(16),f=s(5),p=s(9),m=e=>Math.max(0,Math.min(255,(.5+(e-.5)*1.7)*255)),h=0;for(let n=0;n<e;n++)for(let r=0;r<e;r++)for(let i=0;i<e;i++)t[h++]=m(c(i,r,n)*.66+l(i,r,n)*.34),t[h++]=m(u(i,r,n)*.6+d(i,r,n)*.4),t[h++]=Math.min(255,f(i,r,n)*255),t[h++]=Math.min(255,p(i,r,n)*255);return t}var sn=3e5,cn=e=>Math.max(2,Math.round(e*Math.min(2,window.devicePixelRatio||1)));function ln(){let e=document.createElement(`canvas`),t=document.documentElement;[e.width,e.height]=[t.clientWidth,t.clientHeight].map(cn);let n=e.getContext(`webgl2`,{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:`high-performance`});if(!n)throw Error(`ink: no webgl2`);n.getExtension(`KHR_parallel_shader_compile`),n.getExtension(`WEBGL_provoking_vertex`);let r=new Map;for(let e of Object.keys(an)){let[t,i]=an[e],a=n.createProgram(),o=(e,t)=>{let r=n.createShader(e);return n.shaderSource(r,t),n.compileShader(r),n.attachShader(a,r),r},s=o(n.VERTEX_SHADER,t),c=o(n.FRAGMENT_SHADER,i);n.linkProgram(a),r.set(e,{p:a,v:s,f:c})}return n.flush(),{canvas:e,gl:n,pending:r}}var un=null;function dn(){try{un??=ln()}catch{}}var fn=class{canvas;gl;progs=new Map;pending;noise;lump;color;id;depth;target;shadow;shadowTo;quad;grid;sheet;strokes;made=[];w=0;h=0;scale=1.25;lens;look;t=0;shadowVP=null;constructor(e,t=2147482980){let{canvas:n,gl:r,pending:i}=un??ln();un=null,this.canvas=n,this.gl=r,this.pending=i,n.style.cssText=`position:fixed;inset:0;width:100%;height:100%;z-index:${t};pointer-events:none;`,n.dataset.ui=`ink`,e.append(n),Oe(r),this.noise=r.createTexture(),r.bindTexture(r.TEXTURE_3D,this.noise);let a=on(48);this.lump=a.filter((e,t)=>t%4==2),r.texImage3D(r.TEXTURE_3D,0,r.RGBA8,48,48,48,0,r.RGBA,r.UNSIGNED_BYTE,a),r.texParameteri(r.TEXTURE_3D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_3D,r.TEXTURE_MAG_FILTER,r.LINEAR);for(let e of[r.TEXTURE_WRAP_S,r.TEXTURE_WRAP_T,r.TEXTURE_WRAP_R])r.texParameteri(r.TEXTURE_3D,e,r.REPEAT);this.shadowTo=r.createFramebuffer(),this.shadow=this.shadowOf(this.high*this.w<12e5?1024:2048),this.quad=this.layout([[0,2,new Float32Array([-1,-1,3,-1,-1,3])]]),this.grid=this.fan(260,220),this.sheet=this.uvSheet(260,150);let o=r.createVertexArray(),s=r.createBuffer();r.bindVertexArray(o),r.bindBuffer(r.ARRAY_BUFFER,s),[4,4,4,2].forEach((e,t)=>{r.enableVertexAttribArray(t),r.vertexAttribPointer(t,e,r.FLOAT,!1,56,t*16)}),r.bindVertexArray(null),this.strokes={vao:o,buf:s},this.made.push(s)}shadowOf(e){let t=this.gl,n=t.createTexture();return this.shadowSize=e,t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n),t.texStorage2D(t.TEXTURE_2D,1,t.DEPTH_COMPONENT24,e,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_COMPARE_MODE,t.COMPARE_REF_TO_TEXTURE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.bindFramebuffer(t.FRAMEBUFFER,this.shadowTo),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,n,0),t.drawBuffers([t.NONE]),n}shadowSize=0;noShadows(){this.gl.deleteTexture(this.shadow),this.shadow=this.shadowOf(1)}ready(e){let t=this.gl,n=t.getExtension(`KHR_parallel_shader_compile`);for(let[e,{p:r,v:i,f:a}]of this.pending)if(!n||t.getProgramParameter(r,n.COMPLETION_STATUS_KHR)){if(!t.getProgramParameter(r,t.LINK_STATUS))throw Error(`ink ${e}: ${t.getShaderInfoLog(i)??``}${t.getShaderInfoLog(a)??``}${t.getProgramInfoLog(r)??``}`);t.deleteShader(i),t.deleteShader(a),this.progs.set(e,new rn(t,r)),this.pending.delete(e)}return e?e.every(e=>this.progs.has(e)):this.pending.size===0}layout(e){let t=this.gl,n=t.createVertexArray();t.bindVertexArray(n);for(let[n,r,i]of e){let e=t.createBuffer();this.made.push(e),t.bindBuffer(t.ARRAY_BUFFER,e),t.bufferData(t.ARRAY_BUFFER,i,t.STATIC_DRAW),t.enableVertexAttribArray(n),t.vertexAttribPointer(n,r,t.FLOAT,!1,0,0)}return t.bindVertexArray(null),n}indexed(e,t,n){let r=new Float32Array((e+1)*(t+1)*2),i=new Uint32Array(e*t*6),a=0;for(let i=0;i<=t;i++)for(let t=0;t<=e;t++){let[e,o]=n(t,i);r[a++]=e,r[a++]=o}a=0;for(let n=0;n<t;n++)for(let t=0;t<e;t++){let r=n*(e+1)+t,o=r+1,s=r+e+1,c=s+1;i.set([r,o,c,r,c,s],a),a+=6}let o=this.gl,s=this.layout([[0,2,r]]),c=o.createBuffer();return this.made.push(c),o.bindVertexArray(s),o.bindBuffer(o.ELEMENT_ARRAY_BUFFER,c),o.bufferData(o.ELEMENT_ARRAY_BUFFER,i,o.STATIC_DRAW),o.bindVertexArray(null),{vao:s,n:i.length}}fan(e,t){return this.indexed(t,e,(n,r)=>[r/e,n/t*2-1])}uvSheet(e,t){return this.indexed(e,t,(n,r)=>[n/e*2-1,r/t])}thing(e){let t=this.gl,n=t.createVertexArray(),r=t.createBuffer();return t.bindVertexArray(n),t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,e.bytes,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.UNSIGNED_SHORT,!0,16,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.BYTE,!0,16,8),t.enableVertexAttribArray(2),t.vertexAttribPointer(2,4,t.UNSIGNED_BYTE,!0,16,12),t.bindVertexArray(null),{vao:n,corners:e.corners,lo:e.lo,size:e.size,buffers:[r]}}drop(e){for(let t of e.buffers)this.gl.deleteBuffer(t);this.gl.deleteVertexArray(e.vao)}many(e,t,n){let r=this.gl,i=r.createVertexArray(),a=[];r.bindVertexArray(i);let o=(e,t)=>{let n=r.createBuffer();a.push(n),r.bindBuffer(r.ARRAY_BUFFER,n),r.bufferData(r.ARRAY_BUFFER,t,r.STATIC_DRAW),r.enableVertexAttribArray(e),r.vertexAttribPointer(e,3,r.FLOAT,!1,0,0)};o(0,e),t&&o(1,t);let s=r.createBuffer(),c=t?2:1;a.push(s),r.bindBuffer(r.ARRAY_BUFFER,s);for(let e=0;e<n/4;e++)r.enableVertexAttribArray(c+e),r.vertexAttribPointer(c+e,4,r.FLOAT,!1,n*4,e*16),r.vertexAttribDivisor(c+e,1);return r.bindVertexArray(null),{vao:i,corners:e.length/3,each:s,buffers:a,floats:n,count:0}}place(e,t,n,r=!1){let i=this.gl;i.bindBuffer(i.ARRAY_BUFFER,e.each),i.bufferData(i.ARRAY_BUFFER,t.subarray(0,n*e.floats),r?i.DYNAMIC_DRAW:i.STATIC_DRAW),e.count=n}get small(){return Math.min(this.canvas.clientWidth,this.canvas.clientHeight)<520}eased=!1;size(){let e=this.gl,t=Math.min(2,window.devicePixelRatio||1),n=cn(this.canvas.clientWidth),r=cn(this.canvas.clientHeight);(this.canvas.width!==n||this.canvas.height!==r)&&([this.canvas.width,this.canvas.height]=[n,r]);let i=t>1.4?Math.min(1,this.scale)*Math.min(1,1.6/t):this.scale*(r>1200?this.eased?.64:.8:1),a=Math.max(2,Math.round(n*i)),o=Math.max(2,Math.round(r*i));if(a===this.w&&o===this.h)return;if([this.w,this.h]=[a,o],this.target){e.deleteFramebuffer(this.target);for(let t of[this.color,this.id,this.depth])e.deleteTexture(t)}let s=(t,n)=>{let r=e.createTexture();return e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,t,a,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,n),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),r};e.activeTexture(e.TEXTURE0),this.color=s(e.RGBA8,e.LINEAR),this.id=s(e.RGBA8,e.NEAREST),this.depth=s(e.DEPTH_COMPONENT24,e.NEAREST),this.target=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.target),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,this.color,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT1,e.TEXTURE_2D,this.id,0),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,this.depth,0)}get high(){return this.size(),this.h}get aspect(){return this.canvas.clientWidth/Math.max(1,this.canvas.clientHeight)}use(e){let t=this.gl,n=this.progs.get(e),r=this.look,i=this.lens;return t.useProgram(n.p),n.begin(),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,this.noise),n.set(`tNoise`,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.shadow),n.set(`tShadow`,1),n.all({uVP:i.vp,uEye:i.eye,uT:this.t,uTwo:Math.floor(this.t*12)/12,uSun:r.sun,uLit:r.lit,uShade:r.shade,uDeep:r.deep,uRim:r.rim,uRimK:[...r.rimK,0],uAirA:[...r.airA,r.airFrom],uAirB:[...r.airB,r.airOver],uAirC:[...r.airC,r.airLow],uEmber:r.ember?[...r.ember.at,r.ember.reach]:[0,0,0,0],uEmberC:r.ember?.colour??[0,0,0],uShadowOn:+!!this.shadowVP,uGone:r.gone?[...r.gone.from,r.gone.far,1]:[0,0,0,0],uGoneC:r.gone?.dark??[0,0,0],uGoneL:r.gone?.left??[0,0,0],uBeam:r.beam?[r.beam.at[0],r.beam.at[2],r.beam.yaw,r.beam.half]:[0,0,0,0],uBeamC:r.beam?[...r.beam.colour,r.beam.k]:[0,0,0,0],uBeamUp:r.beam?.at[1]??0}),this.shadowVP&&n.set(`uShadowVP`,this.shadowVP),n}shadows(e,t,n){let r=this.gl,i=this.look.sun,a=[e[0]+i[0]*t*2,e[1]+i[1]*t*2,e[2]+i[2]*t*2],o=Ce({eye:a,at:e,fov:40},1),s=new Float32Array([o.right[0],o.up[0],-o.fwd[0],0,o.right[1],o.up[1],-o.fwd[1],0,o.right[2],o.up[2],-o.fwd[2],0,0,0,0,1]);for(let e=0;e<3;e++)s[12+e]=-(s[e]*a[0]+s[4+e]*a[1]+s[8+e]*a[2]);let c=t*4,l=new Float32Array([1/t,0,0,0,0,1/t,0,0,0,0,-2/c,0,0,0,-1,1]),u=this.lens;this.lens={...u,vp:ve(l,s)},this.shading=!0,this.shadowVP=null,r.bindFramebuffer(r.FRAMEBUFFER,this.shadowTo),r.viewport(0,0,this.shadowSize,this.shadowSize),this.sent=0,r.clear(r.DEPTH_BUFFER_BIT),r.activeTexture(r.TEXTURE1),r.bindTexture(r.TEXTURE_2D,null),n(),this.shading=!1,this.shadowVP=this.lens.vp,this.lens=u,this.toPicture()}shading=!1;sent=0;sparing=!1;sends(e){this.sparing&&(this.sent&&this.sent+e>sn&&(this.gl.flush(),this.sent=0),this.sent+=e)}toPicture(){let e=this.gl;this.sent=0,e.bindFramebuffer(e.FRAMEBUFFER,this.target),e.viewport(0,0,this.w,this.h),e.drawBuffers([e.COLOR_ATTACHMENT0,e.COLOR_ATTACHMENT1])}lumps(e,t,n){let r=e=>{let t=(e-Math.floor(e))*48-.5,n=Math.floor(t);return[(n+48)%48,(n+1)%48,t-n]},[i,a,o]=r(e),[s,c,l]=r(t),[u,d,f]=r(n),p=this.lump,m=(e,t)=>{let n=(t*48+e)*48;return p[n+i]*(1-o)+p[n+a]*o};return((m(s,u)*(1-l)+m(c,u)*l)*(1-f)+(m(s,d)*(1-l)+m(c,d)*l)*f)/255}begin(e,t,n){let r=this.gl;return this.size(),this.t=n,this.look=t,this.shadowVP=null,this.sparing=this.small,this.lens=Ce(e,this.aspect),this.toPicture(),r.disable(r.BLEND),r.enable(r.DEPTH_TEST),r.depthFunc(r.LEQUAL),r.depthMask(!0),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT|r.DEPTH_BUFFER_BIT),this.lens}things(e,t={}){if(!e.length||!this.progs.has(this.shading?`shade`:`thing`))return;let n=this.gl,r=this.use(this.shading?`shade`:`thing`);r.all({uTint:[...t.tint??[0,0,0],t.tintK??0],uGlowC:[...t.glow??[1,.86,.5],t.glowK??1],uInkK:t.ink??1,uInkAdd:t.inkAdd??0,uSway:[t.sway??0,0],uCut:t.cut??-1e6,uFlesh:t.flesh??0}),t.bend&&r.all({uBend:1,uSpine:t.bend.spine,uUnder:t.bend.under,uSmear:[...t.bend.smear??[0,0,0],0]});for(let[t,i]of e)r.set(`uM`,i),r.set(`uLo`,t.lo),r.set(`uSize`,t.size),n.frontFace(i[0]*(i[5]*i[10]-i[6]*i[9])-i[4]*(i[1]*i[10]-i[2]*i[9])+i[8]*(i[1]*i[6]-i[2]*i[5])<0?n.CW:n.CCW),n.bindVertexArray(t.vao),this.sends(t.corners),n.drawArrays(n.TRIANGLES,0,t.corners);n.frontFace(n.CCW)}bent(e,t,n={}){for(let r of t)this.things([[e,tn]],{...n,bend:r,inkAdd:r.ink})}drawMany(e,t,n){if(!t.count||this.shading||!this.progs.has(e))return;let r=this.gl;this.use(e).all(n),r.bindVertexArray(t.vao),this.sends(t.corners*t.count),r.drawArraysInstanced(r.TRIANGLES,0,t.corners,t.count)}puffs(e,t){this.drawMany(`puff`,e,t)}crowd(e,t){this.drawMany(`many`,e,t)}sea(e,t=.6,n=4e3){if(!this.progs.has(`sea`))return;let r=this.gl,i=this.lens,a=this.use(`sea`),o=Math.hypot(i.fwd[0],i.fwd[2]),s=Math.atan2(Math.hypot(i.tanX,i.tanY),1)*1.15+(1-o)*2.2,c=Math.abs(i.fwd[1])+Math.atan(i.tanY)*.9>.95?Math.PI:Math.min(Math.PI,s);a.all({uGrid:[i.fwd[0]/(o||1),i.fwd[2]/(o||1),c,t],uGridFar:n}),a.all(e),r.bindVertexArray(this.grid.vao),this.sends(this.grid.n),r.drawElements(r.TRIANGLES,this.grid.n,r.UNSIGNED_INT,0)}wall(e,t,n=!1){if(!this.progs.has(n?`tide`:`wall`))return;let r=this.gl,i=this.use(n?`tide`:`wall`);i.set(`uM`,e),i.all(t),r.bindVertexArray(this.sheet.vao),this.sends(this.sheet.n),r.drawElements(r.TRIANGLES,this.sheet.n,r.UNSIGNED_INT,0)}bay=null;shore(e,t,n){let r=this.gl;this.bay&&r.deleteTexture(this.bay),this.bay=r.createTexture(),r.activeTexture(r.TEXTURE5),r.bindTexture(r.TEXTURE_2D,this.bay),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.R8,t,n,0,r.RED,r.UNSIGNED_BYTE,e),r.pixelStorei(r.UNPACK_ALIGNMENT,4);for(let e of[r.TEXTURE_MIN_FILTER,r.TEXTURE_MAG_FILTER])r.texParameteri(r.TEXTURE_2D,e,r.LINEAR);for(let e of[r.TEXTURE_WRAP_S,r.TEXTURE_WRAP_T])r.texParameteri(r.TEXTURE_2D,e,r.CLAMP_TO_EDGE)}strand(e){if(!this.progs.has(`strand`)||!this.bay)return;let t=this.gl,n=this.use(`strand`);t.activeTexture(t.TEXTURE5),t.bindTexture(t.TEXTURE_2D,this.bay),n.set(`tShore`,5),n.all(e),t.bindVertexArray(this.sheet.vao),this.sends(this.sheet.n),t.drawElements(t.TRIANGLES,this.sheet.n,t.UNSIGNED_INT,0)}sky(e){if(!this.progs.has(`sky`))return;let t=this.gl,n=this.lens,r=this.use(`sky`),i=(e,t)=>[e[0]*t,e[1]*t,e[2]*t];r.all({uRight:i(n.right,n.tanX),uUp:i(n.up,n.tanY),uFwd:n.fwd,uDark:[-1,1,0,0],uSeaLine:-2,uGlow:[0,0,0,0],uMirror:[0,0,0,0]}),r.all(e),t.depthMask(!1),t.bindVertexArray(this.quad),t.drawArrays(t.TRIANGLES,0,3),t.depthMask(!0)}light(e,t,n={}){if(!t||!this.progs.has(`stroke`))return;let r=this.gl;this.use(`stroke`).all({uHalo:+!!n.halo,uKind:n.kind??0}),r.drawBuffers([r.COLOR_ATTACHMENT0,r.NONE]),r.depthMask(!1),r.enable(r.BLEND),r.blendFuncSeparate(r.ONE,r.ONE_MINUS_SRC_ALPHA,r.ZERO,r.ONE),r.bindVertexArray(this.strokes.vao),r.bindBuffer(r.ARRAY_BUFFER,this.strokes.buf),r.bufferData(r.ARRAY_BUFFER,e.subarray(0,t*14),r.STREAM_DRAW),r.drawArrays(r.TRIANGLES,0,t),r.disable(r.BLEND),r.depthMask(!0),r.drawBuffers([r.COLOR_ATTACHMENT0,r.COLOR_ATTACHMENT1])}end(e={}){let t=this.gl,n=this.use(`page`),r=this.h/900;t.bindFramebuffer(t.FRAMEBUFFER,null),t.viewport(0,0,this.canvas.width,this.canvas.height),t.disable(t.DEPTH_TEST),[this.color,this.id,this.depth].forEach((e,n)=>{t.activeTexture(t.TEXTURE2+n),t.bindTexture(t.TEXTURE_2D,e)});let i=e.speed,a=e.impact,o=e.rain,s=e.open,c=this.lens,l=(e,t)=>[e[0]*t,e[1]*t,e[2]*t];n.all({tColor:2,tId:3,tDepth:4,uPx:[1/this.w,1/this.h],uLens:[this.lens.near,this.lens.far,(e.pen??1.5)*r,this.aspect],uAspect:this.aspect,uInk:[...e.ink??[.2,.12,.16],e.inkDark??.9],uInkK:[e.inner??160,e.outer??1400,.9*r,1],uSpeed:[i?.k??0,i?.x??0,i?.y??0,i?.near??.7],uSpeedC:[...i?.colour??[1,1,1],i?.a??.8],uImpact:[+!!a,a?.cut??.5,a?.x??0,a?.y??0],uImpactA:a?.a??[0,0,0],uImpactB:a?.b??[1,1,1],uImpactC:a?.c??[1,1,1],uBlow:a?.blow??[0,0,1,0],uRain:[o?.k??0,o?.slant??.35,1,o?.size??1],uRainC:o?.colour??[.8,.86,1],uFade:[...e.fade?.colour??[0,0,0],e.fade?.k??0],uWash:[e.wash?.k??0,e.wash?.size??.8,0,0],uGrade:[e.lift??[0,0,0],e.gain??[1,1,1]],uPaper:e.paper??.07,uFlip:e.flip?-1:1,uOpen:s?[1,s.far,s.sky,s.her]:[0,0,0,1],uOpenAt:s?[s.at[0],s.at[1],c.eye[1]]:[0,0,1],uRay:[l(c.right,c.tanX),l(c.up,c.tanY),c.fwd],uFrom:c.eye}),t.bindVertexArray(this.quad),t.drawArrays(t.TRIANGLES,0,3),t.bindVertexArray(null)}release(){let{gl:e,canvas:t}=this,n=(...t)=>t.forEach(t=>e.deleteTexture(t));t.style.visibility=`hidden`,[()=>(e.deleteFramebuffer(this.target),n(this.color)),()=>n(this.id,this.depth),()=>n(this.shadow,this.noise,this.bay),()=>t.remove(),()=>e.getExtension(`WEBGL_lose_context`)?.loseContext(),()=>void([t.width,t.height]=[1,1])].forEach((t,n)=>setTimeout(()=>(t(),e.flush()),150*(n+1)+(n>2?6500:0)))}};function pn(e,t,n,r={},i=0){let a=Me(Ae(e,`settler`,t)*1e9>>>0,!1),o=Ne(a),s=Pe(a,{...Le(n,i),...r},new Float32Array(80),0,o),c=new ke({ink:`opening-${t}`});return Fe(Ie(a,`opening-${t}`),je.map((e,t)=>s.subarray(t*16,t*16+16)),c),c.build()}function mn(){let e=d(),t=f,n=.064;return{hull:k([e]),mast:k([u()]),sail:k([c()]),lamp:k([s()]),mastAt:[0,t.breakY,t.mastZ],sailAt:[0,t.breakY+t.yardUp,t.mastZ+n],lampAt:[0,t.breakY+t.headUp,t.mastZ+n]}}var hn=()=>[0,1].map(e=>[0,o.seat.y+.02,o.seat.z+e*.95]),gn=(e,t,n={})=>[0,1].map(r=>k([pn(e,r,t,n)]));function _n(){let e=new ke({ink:`torn`});return e.setColor(`#8a5a35`).box([-.09,-.02,-.5],[.09,.02,.32]),e.setColor(`#a8713f`).box([-.07,-.018,.3],[.01,.018,.5]),k([e.build()])}var vn=`/empire/assets/tower-BwyvcwoE.bin`,yn={at:[-330,-14,-1500],size:13.5,turn:.42},bn=16;function xn(e){let t=new DataView(e.buffer,e.byteOffset).getUint32(0,!0),n=JSON.parse(new TextDecoder().decode(e.subarray(4,4+t))),{corners:r,kinds:i,w:a,h:o}=n,s=4+t,c=e.slice(s,s+=a*o),l=e.subarray(s,s+=i*bn),u=e.subarray(s,s+r*3),d=new Uint8Array(i*bn);for(let e=0;e<bn;e++)for(let t=0,n=0;t<i;t++)d[t*bn+e]=n=n+l[e*i+t]&255;let f=new Uint32Array(d.buffer),p=new Uint32Array(r*4);for(let e=0,t=0;e<r;e++){let n=u[e]|u[r+e]<<8|u[2*r+e]<<16,i=(t-n)*4;n||t++,p[e*4]=f[i],p[e*4+1]=f[i+1],p[e*4+2]=f[i+2],p[e*4+3]=f[i+3]}return{packed:{bytes:p.buffer,corners:r,lo:n.lo,size:n.size},at:n.at,outline:{w:a,h:o,across:n.across,on:c}}}var Sn=null;function Cn(){return Sn??=fetch(vn).then(async e=>{if(!e.ok||!e.body)throw Error(`the lighthouse: ${e.status}`);return new Uint8Array(await new Response(e.body.pipeThrough(new DecompressionStream(`deflate-raw`))).arrayBuffer())})}async function wn(){let e=await Cn();return Sn=null,xn(e)}var Tn=14,En=class{data=new Float32Array(21504);corners=0;clear(){return this.corners=0,this}put(e,t,n,r,i,a,o,s){if((this.corners+1)*Tn>this.data.length){let e=new Float32Array(this.data.length*2);e.set(this.data),this.data=e}this.data.set([e[0],e[1],e[2],t,n[0],n[1],n[2],r,i[0],i[1],i[2],a,o,s],this.corners++*Tn)}line(e,t,n,r,i,a=1,o=0,s=1){let c=[t[0]-e[0],t[1]-e[1],t[2]-e[2]];this.put(e,n,c,-1,i,a,o,-1),this.put(t,r,c,-1,i,a,s,-1),this.put(t,r,c,1,i,a,s,1),this.put(e,n,c,-1,i,a,o,-1),this.put(t,r,c,1,i,a,s,1),this.put(e,n,c,1,i,a,o,1)}halo(e,t,n,r=1,i=0){for(let[a,o]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])this.put(e,t,[0,0,0],i,n,r,a,o)}bolt(e,t,n,r,i,a=0,o=2,s=0){let c=7+Math.floor(V(i,77)*4),l=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],u=Math.hypot(...l),d=z(B(l,[0,0,1])),f=[0];for(let e=1;e<=c;e++)f.push(f[e-1]+.35+V(i,e));let p=e,m=0;for(let t=1;t<=c;t++){let h=f[t]/f[c],g=f[t-1]/f[c];m=t===c?0:m*.35+(V(i+5,t)-.5+(t%2?.28:-.28))*u*.13;let _=[e[0]+l[0]*h+d[0]*m,e[1]+l[1]*h+d[1]*m,e[2]+l[2]*h],v=(e,t)=>(n*(1-.86*t)*(.35+.95*V(i+9,e))+s*(1-.7*t))*(1-a),y=.35*n/Math.max(1,Math.hypot(_[0]-p[0],_[1]-p[1])),b=[_[0]+(_[0]-p[0])*y,_[1]+(_[1]-p[1])*y,_[2]];if(this.line(p,b,v(t-1,g),v(t,h),r),o>0&&t<c&&V(i+21,t)>.48){let e=m>=0?1:-1,c=u*(.2+.28*V(i+41,t))*(1-.5*h);this.bolt(_,[_[0]+(d[0]*e*.75+l[0]/u*.8)*c,_[1]+(d[1]*e*.75+l[1]/u*.8)*c,_[2]],n*.4*(1-h*.5),r,i*3+t,a,o-1,s*.6)}p=_}}},Dn=class{out=[];add(e,t,n,r,i=.8,a=0){this.out.push(e,t,n,r,i,a,0,0)}get count(){return this.out.length/8}heap(e,t,n,r,i=46){let a=3+Math.floor(V(r,1)*3);for(let o=0;o<i;o++){let i=o%a,s=(V(r,10+i)-.5)*1.3*t,c=(V(r,20+i)-.5)*.9*t,l=n*(.5+.5*V(r,30+i))*(i===0?1:.78),u=V(r+o,40)**.8,d=V(r+o,50)*6.283,f=1-.72*u**1.3,p=Math.sqrt(V(r+o,60))*t*.62*f,m=t*(.44-.2*u)*(.7+.6*V(r+o,70));this.add(e[0]+s*(1-u*.25)+Math.cos(d)*p,e[1]+u*l,e[2]+c*(1-u*.25)+Math.sin(d)*p*.8,m,.86,r+o)}}floor(e,t,n,r,i,a,o=0){for(let s=t;s<r;s+=i)for(let t=e;t<n;t+=i){let e=t*.731+s*1.377,n=t+(V(e,1)-.5)*i,r=s+(V(e,2)-.5)*i,c=a(n,r);if(c<=V(e,3)*.5)continue;let l=i*(.62+.62*V(e,4))*(.55+.45*c);this.add(n,o-l*.42+5*c*V(e,5),r,l,.62,e)}}},On=H(`#ffb04a`),kn=H(`#fff0b8`),An={sun:z([.35,.62,-.7]),look:{lit:[.62,.72,.98],shade:[.2,.25,.48],deep:[.1,.13,.3],rim:H(`#dfe9ff`),rimK:[.9,.7,0],airA:H(`#2b3a63`),airB:H(`#10182f`),airC:H(`#1b2747`),airFrom:60,airOver:420,airLow:.3},sky:{uSky:[H(`#30406b`),H(`#1f2c50`),H(`#141d38`),H(`#0c1226`),H(`#070b18`)],uSkyAt:[.06,.2,.5,1],uDisc:[1,1,1,0],uBank:[0,0,1,0],uBankLit:[0,0,0],uBankShade:[0,0,0],uStreak:[0,0,0,0],uStreakC:[0,0,0],uStars:[0,0,0,0],uStorm:[1,0,.5,0],uStormC:[H(`#0a1022`),H(`#172243`),H(`#2a3a66`)],uFlashC:H(`#f3f6ff`),uFarSea:H(`#0d1530`)},sea:{uSeaC:[H(`#081026`),H(`#132650`),H(`#2f5c8c`),H(`#f2f6ff`)],uSeaK:[0,1,.85,.5],uGlint:[1,1,1]},ink:H(`#04060f`),white:H(`#f4f7ff`),hot:H(`#ff6a1f`)},jn={core:H(`#fffef4`),edge:H(`#8f7bff`)},Mn=Math.PI/180,Nn=[[0,26,37,4.4,-.1,-.44,50,0],[M.pass[0],21.5,33,4,-.06,-.48,53,0],[M.pass[1],17.5,28.5,3.6,0,-.5,57,-1],[M.pass[2],13.5,24,3.4,.03,-.5,62,-2],[M.out,9.5,19,3.1,-.02,-.48,64,-4],[M.sail-.6,6.5,11.5,2,-.06,-.4,64,-7],[M.sail,3.5,6.9,1.2,-.08,-.32,65,-11],[M.sail+.75,.5,7,3.4,-.05,-.22,67,-4],[M.bow,-2.5,7.8,4,.02,-.12,70,5],[M.bow+.45,-5,10,6,.04,-.22,71,6],[M.bolt,-6.5,16,12,.04,-.4,70,4],[M.speck,-9.5,20,27,0,-.24,62,0],[M.under-.3,-13.5,17.5,31,-.03,-.14,58,4],[M.under+.25,-17.5,16.5,25,-.07,-.24,58,6],[M.eye-.45,-22,16,10,-.13,-.44,60,2],[M.eye,-24,15,3.6,-.15,-.5,62,-3],[M.arm,-27.5,12.6,1.7,-.16,-.46,66,-3],[M.blow-.35,-31,10,1.2,-.16,-.44,74,2],[M.blow,-33.5,8.6,1.2,-.155,-.34,74,-1],[M.blow+.5,-37,6.6,1.3,-.14,-.24,69,3],[M.grip,-41.5,6,.6,-.125,-.13,65,-2],[M.grip+.4,-45,9.5,-2,-.11,-.08,66,2],[M.draw+.05,-51,11.5,-3.4,-.08,0,67,4],[M.thrown,-56,11,-3,-.05,.04,68,-6],[M.thrown+.35,-60,8.8,-1.4,-.02,0,69,-13],[M.lands,-61.5,7,0,0,-.1,70,-16],[M.lands+.5,-66.5,5.7,1.7,0,-.2,72,-17],[M.top-.8,-72,7.6,5.4,0,-.22,74,-14],[M.top-.25,-76,8.6,9,0,-.28,77,-9],[M.top+.2,-95,9,9.4,-.08,-.16,78,-4],[M.over,-110,9.6,9.6,-.2,-.06,77,0],[M.over+.25,-100,11,7.6,-.16,-.12,77,1],[M.over+.55,-60,14.5,2,-.05,-.42,76,1],[M.falls-.1,-46,18,-2,0,-.5,73,2],[M.falls+.35,-42,20,0,.08,-.6,70,1],[K,-45,14,0,.12,-.55,62,0],[K+.7,-70,10,0,.05,-.4,60,0],[I.touch,-118,8.8,3,0,-.3,56,0],[I.sand,-120,9,3,0,-.24,54,0]].map(([e,t,n,...r])=>({t:e,v:[t,Math.log(n),...r]})),Pn=[[M.grip-.5,0],[M.grip-.15,.06],[M.thrown,.075],[M.lands,.1],[I.touch,.12],[I.hers-.25,0]],Fn=[[M.wind,.4],[M.sail,.26],[M.eye,.3],[M.blow,.2],[M.thrown,.15],[M.lands,.16],[M.top,.2],[M.falls,.24],[I.touch,.3],[I.sand-.4,.02]],In=[[M.wind,0],[M.sail,.08],[M.grip,.12],[M.draw,.16],[M.lands,.07],[M.falls,.08],[I.touch,0]],Ln=[[M.sail,.05],[M.bolt,.05],[M.blow,.2],[M.grip,.08],[M.thrown,.07],[M.lands,.22],[K,.12],[I.touch,.1]],Rn=60,zn=e=>{let t=ge(0,0,0,e.yaw,e.pitch??0,e.roll??0);return{fwd:[t[8],t[9],t[10]],up:[t[4],t[5],t[6]]}};function Bn(e,t,n,r,i,a,o){let s=Ce({eye:e,at:t,fov:i},o),c=a*Mn,l=n*s.tanX,u=r*s.tanY,d=l*Math.cos(c)-u*Math.sin(c),f=l*Math.sin(c)+u*Math.cos(c),p=s.fwd,m=Math.hypot(d,f,1),h=Math.asin(Te(p[1]*m/Math.hypot(1,f),-1,1))-Math.atan(f),g=Math.atan2(p[0],-p[2])-Math.atan2(d,Math.cos(h)-f*Math.sin(h)),_=Math.cos(h);return[Math.sin(g)*_,Math.sin(h),-Math.cos(g)*_]}var Vn=(e,t)=>Ln.reduce((n,[r,i],a)=>e<=r||e>r+1.6?n:n+i*Math.exp(-(e-r)*5.5)*Math.sin((e-r)*(38+7*t)+(t?a*2.1:0))*G(0,.03,e-r),0),Hn=(e,t)=>.6*Math.sin(e*2.3+t*2)+.4*Math.sin(e*3.9+t*5);function Un(e,t){let n=0,r=0;for(let i=-4;i<=4;i++){let a=Ye(e+i*.09)??R(e+i*.09),o=a?S(a,t[0],t[2]):-1e3,s=Math.exp(-.5*(i/2)**2);n+=s*(o<-100?t[1]-8:o),r+=s}return n/r}var Wn=class{rock;shore;laid;kept=new Map;constructor(e=0,t=null,n=null){this.rock=e,this.shore=t,this.laid=n}raw(e){return e<M.over?P(e,this.rock):gt(e,this.shore,this.laid,this.rock).her}told(e){let t=this.kept.get(e);if(!t){let n=this.raw(Math.max(0,e/Rn));this.kept.set(e,t={at:n.at,...zn(n)})}return t}mean(e,t,n){let r=[0,0,0],i=0;for(let a=Math.ceil((e-3*t)*Rn);a<=(e+3*t)*Rn;a++){let o=(a/Rn-e)/t,s=Math.max(0,Math.exp(-.5*o*o)-.0111),c=this.told(a)[n];i+=s;for(let e of[0,1,2])r[e]+=s*c[e]}return[r[0]/i,r[1]/i,r[2]/i]}her(e){let t=this.raw(e),n=O(Pn,e,.1);if(n<.02)return t;let r=G(.02,.05,n),i=zn(t);return{...t,at:U(t.at,this.mean(e,n,`at`),r),...g(U(i.fwd,this.mean(e,n,`fwd`),r),U(i.up,this.mean(e,n,`up`),r))}}eye(e,t){let n=O(In,e,.15),r=this.mean(e-n,Math.max(.02,O(Fn,e,.2)),`at`),[i,a,o,s,c,l,u]=v(Nn,e,O([[M.out,.55],[M.sail,.3],[M.speck,.34],[M.arm,.3],[M.blow,.17],[M.grip,.24],[M.thrown,.18],[M.top,.32],[I.sand,.4]],e,.3)),{shore:d,laid:f}=this,p=d&&f?G(I.touch-.5,I.sand-.6,e):0,h=1-p,g=null,y=null;if(d&&f&&p>0){let n=dt(d,f.flip,e),r=n.yaw*Mn,i=n.pitch*Mn,a=at(f,...n.eye);y=a,g=z(De(at(f,n.eye[0]-Math.sin(r)*Math.cos(i),n.eye[1]+Math.sin(i),n.eye[2]-Math.cos(r)*Math.cos(i)),a)),u*=h,l=W(l,t<1.15?2*Math.atan(Math.tan(n.fov*Mn/2)/Math.min(1.7,Math.sqrt(1.15/t)*1.06))/Mn:n.fov,p)}let b=O([[M.wind,0],[M.sail,.35],[M.bolt,.2],[M.grip,.15],[M.lands,.8],[M.top,.6],[M.falls,.8],[I.touch,0]],e,.25),x=Math.exp(a),S=Se(r,[Math.sin(i*Mn)*x+.25*b*Hn(e,0),o+.3*b*Hn(e,1),Math.cos(i*Mn)*x]),w=G(M.falls-.45,K-.1,e);w>0&&(S=U(S,[46,3.5,21.6],w)),y&&(S=U(S,y,p));let T=G(M.lands-.35,M.lands,e)*(1-G(M.top,M.over,e));if(T>0){let t=ne(e),n=be(De(S,r),t);S=Se(S,t,T*_(0,O([[M.lands,1.6],[M.top-1.5,2.8],[M.top-.4,14],[M.top+.2,3.4]],e,.28)-n,.8))}let D=S[1],k=pe(e),ee=R(e),te=0,j=-1e3;for(let t=-4;t<=4;t++){let n=E(A(e+t*.08,this.rock),fe(e+t*.08)+this.rock,S[0],S[2]);te+=n/9,j=_(j,n,.12)}if(te=W(te,j,G(M.sail-.1,M.bow-.35,e)*(1-G(M.bow+.2,M.bow+.8,e))),h>0&&e<M.falls+.6&&(D=W(D,_(D,te+1,1.6),h*(1-G(M.falls-.6,M.falls,e)))),k&&e<M.thrown&&(D=_(D,Math.max(0,ie(k,C(k.curl),S[0],S[2]).y)*G(2,20,k.tall)+.6,.7)),ee&&e>M.top-.7&&e<M.falls+.3&&(D=W(D,_(D,Un(e,S)+3.2+4*G(M.top,M.over,e),1.6),G(M.top-.7,M.top-.15,e)*(1-G(M.over+.35,M.over+.8,e)))),e>M.over+.1){let t=0;for(let n=-3;n<=3;n++){let r=Ye(e+n*.06);t+=Math.max(0,r?m(r,S[0],S[2]):0)/7}D=W(D,_(D,t+1.1,.8),G(M.over+.4,M.falls-.1,e))}S=[S[0],D,S[2]];let N=Bn(S,r,s,c,l,u,t),P=g?z(U(N,g,p)):N,re=z(B(P,[0,1,0]));return S=Se(Se(S,re,Vn(e,0)*h),[0,1,0],Vn(e,1)*h),{eye:S,at:Se(S,P,10),fov:l,roll:u+1.4*b*Hn(e,2)+7*Vn(e,2)*h,near:.08,far:5e3}}},Q=[-321,679,-1497],Gn=Math.atan2(-Q[0],-Q[2]),Kn=1.1,qn=.125,Jn=H(`#ffe9b0`),Yn=H(`#d6b3a4`),Xn=H(`#7a4636`);function Zn(e){let t=M.pass[2],n=Math.PI/2/Kn,r=(e-M.pass[0])*n;return e>t-.35&&(r=(t-.35-M.pass[0])*n+.35*n*Ee((e-t+.35)/.65,2)),r=((r+Math.PI/4)%(Math.PI/2)+Math.PI/2)%(Math.PI/2)-Math.PI/4,r}function Qn(e){let t=[[M.falter,1],[M.falter+.11,.3],[M.falter+.25,.92],[M.falter+.4,.18],[M.falter+.51,.5],[M.out,0]];if(e<=M.falter)return G(M.lit[0],M.lit[1],e);for(let n=1;n<t.length;n++)if(e<t[n][0])return W(t[n-1][1],t[n][1],(e-t[n-1][0])/(t[n][0]-t[n-1][0]));return 0}var $n=e=>e<M.bolt||e>M.bolt+.75?0:1-.75*G(M.bolt+.15,M.bolt+.75,e),er=[{at:M.blow,kind:1,turn:-.62,size:.8,x:0,y:0},{at:M.lands,kind:3,turn:-.25,size:.95,x:0,y:-.1}],tr=H(`#04060f`),nr=H(`#f4f7ff`),rr=H(`#ff6a1f`),ir=H(`#2f5c9c`);function ar(e,t,n,r){for(let i of er){let a=Math.floor((e-i.at)*24+1e-4);if(a<0||a>1)continue;let o={x:t+i.x,y:n+i.y},s=i.kind*11,c=i.size*Math.min(1,.3+.45*r);return a<1?{...o,cut:.34,a:tr,b:nr,c:nr,blow:[i.kind,i.turn,c*.8,s]}:a<3?{...o,cut:.42,a:tr,b:rr,c:nr,blow:[i.kind,i.turn,c*1.12,s+4]}:{...o,cut:.3,a:H(`#070d22`),b:ir,c:H(`#a9cdf5`),blow:[i.kind,i.turn,c*1.3,s+7]}}return null}var or=[],sr=[[13,-6],[-9,-10],[24,-9],[-17,-8],[4,-4]],cr=z(Q),lr=z([-.25,.62,-.74]),ur=z([-.42,.6,.68]),dr=(e,t,n)=>e.map((e,r)=>U(e,t[r],n)),fr=class{ink;props;rock=0;tower=[];outline=null;mist;strokes=new En;water;constructor(e,t){this.ink=e,this.props=t,this.water=new w(e);let n=y(2),r=new Dn;for(let e=0;e<150;e++){let t=e%3,n=V(e,1)*2-1,i=[0,150,300][t]+26*V(e,2),a=[900,420,260][t];r.add(Q[0]+n*a,i,Q[2]+150+240*V(e,3),[80,52,34][t]*(.6+.8*V(e,4)),.34,e)}this.mist=e.many(n.position,null,8),e.place(this.mist,new Float32Array(r.out),r.count)}take(e){this.outline=e.outline;let t=ge(...yn.at,yn.turn,0,0,yn.size),n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++)n[r*4+i]=t[i]*e.at[r*4]+t[4+i]*e.at[r*4+1]+t[8+i]*e.at[r*4+2]+t[12+i]*e.at[r*4+3];this.tower=[[this.ink.thing(e.packed),n]]}get has(){return this.outline!==null}spent(){if(this.tower.length){for(let[e]of this.tower)this.ink.drop(e);this.tower=[],this.ink.noShadows()}}light={x:0,y:0,far:10};going=null;way(e=this.going?.shore??null,t=this.going?.laid??null){let n=this.going;return n&&n.rock===this.rock&&n.shore===e&&n.laid===t?n:this.going=new Wn(this.rock,e,t)}landing(e,t,n){let r=this.way(t,n);return e<M.over?null:{...gt(e,t,n,this.rock),her:r.her(e),eye:r.eye(e,this.ink.aspect)}}eye(e){return this.way().eye(e,this.ink.aspect)}draw(e,t=null,n=!1,r=null,i=null){let a=this.ink,o=this.props,s=this.rock,c=fe(e)+s,l=A(e,s),u=pe(e),d=Ye(e),f=d??R(e),p={...t?.her??this.way().her(e),mirror:n&&e>=M.lands},m=ye(p,o),h=t?.day??.35*G(M.top-.3,M.falls,e),g=G(I.touch-.3,I.hers,e),_=t?.eye??this.eye(e),v=Math.hypot(m[0]-_.eye[0],m[1]-_.eye[1],m[2]-_.eye[2]),y=e>=M.blow&&e<M.lands+.21?ar(e,0,0,a.aspect):null,b=Zn(e),x=Qn(e),S=Math.exp(-((b/(qn*1.25))**2))*x,C=Math.exp(-((b/(qn*3))**2))*x,w=G(M.out-.25,M.sail-.2,e),T=$n(e),E=G(M.eye-.9,M.eye+.1,e),O=G(M.lantern,M.lantern+.5,e)*(e<M.lantern+.25&&V(Math.floor(e*12),9)>.6?.4:1),k=H(`#0a1626`),te=H(`#2c6f78`),j=An.look,N=G(M.top-.55,M.top+.05,e),ne=W(3.8,7.5,G(4,12,v))+8*G(40,85,v)-.6*G(M.lands,M.lands+.3,e)*G(M.broke+.4,M.falls,e),P={sun:z(U(U(cr,lr,w),ur,E)),lit:U(U(U([.2,.26,.4],j.lit,w),[1.5,1.5,1.7],T),[1.04,1.02,.97],h),shade:U(U(U([.09,.12,.21],[.1,.1,.17],S),j.shade,w),[.5,.63,.86],h),deep:U([.03,.04,.09],j.deep,w),rim:U(H(`#22304a`),j.rim,w),rimK:[W(.5,.9,w),W(.74,.7,w),0],airA:U(U(U(k,U(te,Jn,.22),S),H(`#141d38`),w),Yn,N),airB:U(U(U(H(`#0b1a2c`),H(`#123a4c`),S),H(`#0a1122`),w),Yn,N),airC:U(U(U(k,H(`#3b7f84`),S),H(`#141e3a`),w),Yn,N),airFrom:W(W(W(46,60,w),190,E),34,N),airOver:W(W(W(300,190,S),420,w),95,N),airLow:W(.55,.3,w),ember:{at:m,reach:ne*O*(1-.45*h)*(1-.7*g)+.01,colour:[1.3,.77,.36]},beam:x>0?{at:Q,yaw:Gn+b,half:qn,colour:[1.35,1.2,.86],k:x}:null};y&&([P.lit,P.shade,P.deep,P.rimK]=[[2.4,2.4,2.4],[.12,.12,.12],[0,0,0],[1.4,.55,0]]);let re=a.begin(_,P,c),ie=ee(e,p),ae=()=>a.bent(o.arm,ie,{flesh:w*(1+G(M.eye,M.arm-.5,e)),tint:An.ink,tintK:.3*w+.35*T});x>0&&C>.02&&a.shadows([0,30,-45],150,()=>(ae(),we(a,o,p,c))),(!u||u.tall<30)&&e<M.arm&&a.things(this.tower,{glow:Jn,glowK:.9*x,ink:0}),ae(),we(a,o,p,c,g>0?{glowK:O,tint:Xn,tintK:.6*g}:{glowK:O}),u&&this.water.wall(u,c,G(M.eye-.4,M.eye+.2,e));let F=i?Qe(e):null;if(F&&a.strand({uShoreAt:[X.x,X.z,1/X.wide,1/X.long],uStrand:[i.strand-i.sea,0,0,0],uWater:[F.up,F.back,F.wet,F.sheet],uWaterK:[F.foam,F.damp,h,F.torn]}),f&&d){let t=p.at,n=G(M.over,M.over+.4,e)*(1-G(I.touch,I.touch+.5,e)),r={...d,keel:[t[0],t[2],p.yaw,n,t[1]]};this.water.wall(r,c,1,!0,!0),this.water.breaker(r,c,h,_.eye,p.at);let i=xe(p),a=U(H(`#9fb4dc`),H(`#c4dbf5`),h);for(let t=0;t<4;t++){let r=e/.4+t/4,o=Math.floor(r),s=r-o;if(n>0)for(let e of[-1,1])this.water.spray(_e(i,[.45*e,0,1.25]),[.7*e,.15,-.1],s*.42,18,.11*n*(1-s*.6),60+o%7*5+t+e,a,.3)}let o=e-I.touch+.05;if(o>0&&o<1)for(let e of[-1,1])this.water.spray(_e(i,[.7*e,0,-.4]),[.7*e,.3,.2],o*.7,50,.13*(1-G(.6,1,o)),90+e,a,.3)}else f&&this.water.wall(f,c,1,!1,!0);let se=oe(e),ce=G(M.sail-.4,M.sail+.6,e)*G(8,16,v)*(1-G(M.grip+.1,M.grip+.6,e))*.8,le=[H(`#050c1a`),H(`#0b1b31`),U(H(`#1f3f5c`),H(`#34777c`),C),H(`#cfe0e0`)];(!t||t.clear.far<5e3)&&a.sea({uSeaC:dr(le,An.sea.uSeaC,w),uSeaK:[x,W(0,D([[M.speck,1],[M.under,.55],[M.lands,.55],[M.top,1]],e),w)*G(M.wind+.4,M.wind+.9,e),W(.5,.85,w),W(.2,.5,w)],uGlint:Jn,...he(l),uHull:[p.at[0],p.at[2],p.yaw,ce],uBeast:se,uBeastC:H(`#02040c`)}),(!u||u.tall<30)&&e<M.arm&&a.puffs(this.mist,{uCloudLit:U(U(H(`#0b1322`),H(`#b9c3a8`),C),H(`#22305a`),w),uCloudMid:U(U(H(`#080e1b`),H(`#6f8a8a`),C),H(`#17213f`),w),uCloudShade:U(U(H(`#060a14`),H(`#36505c`),C),H(`#0e152b`),w),uCloudDeep:H(`#04070f`),uCloudK:[60,200,1,0],uDrift:[e*2,0,0]}),this.sprays(e,p,h);let L=[Q[0]-_.eye[0],Q[1]-_.eye[1],Q[2]-_.eye[2]],ue=Math.atan2(L[0],-L[2]),de=L[1]/Math.hypot(...L),me=Math.max(T*.6,D([[M.wind,0],[M.sail,.35],[M.bolt,.3],[M.speck,.1],[M.under,.1],[M.eye,.5],[M.arm,.75],[M.blow,.6],[M.hang,.4],[M.thrown,.7],[M.lands+1,.4],[M.top,.6],[M.broke,.4]],e)),ge=[U(H(`#1a3550`),H(`#4c9090`),S),U(H(`#10243c`),H(`#256873`),S),U(H(`#091528`),H(`#123f52`),S),U(H(`#04070f`),H(`#0a2236`),S),H(`#03050b`)];(!t||t.clear.sky<1||t.clear.far<5e3)&&a.sky({...An.sky,uSky:dr(ge,An.sky.uSky,w),uSkyAt:[.07,.22,.5,1],uStars:[...U(H(`#8fa3b8`),H(`#3f8088`),S),.16],uStorm:[G(M.out-.15,M.sail+.4,e),ue,de,me],uFarSea:U(H(`#060b16`),An.sky.uFarSea,w),uGlow:[ue,de,W(.26,.8,S),(.22+.5*S)*x],uGlowC:U(H(`#5b8f8a`),H(`#ffd67a`),.2+.8*S),uGlowO:U(H(`#1b4a58`),H(`#2f8088`),S)});let B=this.strokes.clear();if(x>0)for(let e=0;e<4;e++){let t=Gn+b+e*Math.PI/2,n=2600,r=[Q[0]+Math.sin(t)*n,Q[1]-.17*n,Q[2]+Math.cos(t)*n],i=Math.exp(-(((e===0?b:1)/.2)**2));B.line(Q,r,7,300,Jn,.42*x*(1-.75*i),.02,1)}a.light(B.data,B.corners,{kind:1}),T>0&&this.bolt([p.at[0]+50,470,-300],[p.at[0]-46,4,-240],15,4+Math.floor((e-M.bolt)*5),G(.35,.75,e-M.bolt)),this.pours(e,p),this.flung(e),B.clear(),x>0&&B.halo(Q,W(46,190,S)*(.97+.03*Math.sin(e*9)),Jn,x,60);let ve=O*(1-G(I.hers,I.hers+.3,e));a.light(B.data,B.corners,{halo:!0}),B.clear(),ve>0&&B.halo(m,1.5*Math.max(.62,v*.04)*(.94+.06*Math.sin(c*17+e*6)),U(On,kn,.35),.95*ve*(1-.35*h),.2),a.light(B.data,B.corners,{halo:!0,kind:1});let be=D([[M.lands+.15,0],[M.lands+.3,.9],[M.top-.4,.45],[M.over,0],[M.over+.4,.5],[M.falls+.5,.6],[M.falls+1.2,0]],e);for(let[t,n,r,i,o,s]of or)this.water.sheet(_,(e-t)/n,[r,i],a.aspect,t*10,o,s);return be>0&&this.water.lens(_,e,be),this.seen(re.vp,m,v),{ink:U(H(`#010208`),An.ink,w),pen:W(W(1.8,W(2.6,2.1,G(4,14,v)),w),1.2,g),inner:W(140,120,w),outer:W(2200,900,w),paper:W(W(.06,.09,w),.012,h),inkDark:.96,rain:{k:D([[M.wind,0],[M.sail,.8],[M.bow,.8],[M.bolt,.7],[M.speck,.5],[M.under,.3],[M.eye,.5],[M.blow,.8],[M.hang,.45],[M.lands,.7],[M.top,.5],[M.falls+.6,.35],[M.falls+1.3,0]],e),slant:.42,size:.95},speed:{k:Math.max(0,D([[M.sail-.05,0],[M.sail+.1,.5],[M.sail+.8,0],[M.bow-.2,0],[M.bow,.45],[M.bow+.7,0],[M.blow-.2,0],[M.blow,.9],[M.blow+.45,0],[M.thrown-.15,0],[M.thrown+.05,.8],[M.lands,.5],[M.lands+.7,.25],[M.top-.4,.1],[M.over,0],[M.over+.5,.35],[M.falls+.4,0]],e)),x:0,y:.1,near:.85},impact:y?ar(e,this.light.x,this.light.y,a.aspect):null,fade:{k:1-G(0,.5,e),colour:H(`#010208`)},open:t&&e>=I.under?{...t.clear,her:1-G(I.hers,I.hers+.08,e)}:r?{...r,her:1}:null}}seen(e,t,n){let r=e[3]*t[0]+e[7]*t[1]+e[11]*t[2]+e[15];this.light={x:(e[0]*t[0]+e[4]*t[1]+e[8]*t[2]+e[12])/r,y:(e[1]*t[0]+e[5]*t[1]+e[9]*t[2]+e[13])/r,far:n}}sprays(e,t,n){let r=(t,n,r,i,a,o,s)=>{e>t&&e<t+n&&this.water.spray(r(),i,(e-t)*.8,a,o,s)},i=xe(t),a=e;r(M.bow-.3,1.1,()=>_e(i,[0,-1.2,-1.4]),[-.3,.5,.3],160,.12,3);let o=P(M.lands);if(r(M.lands+.12,.9,()=>[o.at[0]+1,o.at[1]-.6,o.at[2]+.4],[.9,.7,.5],170,.2,47),e>M.lands+.2&&e<M.falls+.2)for(let t=0;t<3;t++){let n=(e-M.lands)/.36+t/3,r=Math.floor(n),a=n-r;this.water.spray(_e(i,[.35,-.1,1.5]),[-.5,.25,.75],a*.4,18,.1*(1-a*.6),60+r%7*5+t)}if(e>M.top-.9&&e<M.over){let r=R(e),i=C(r.curl);for(let a=0;a<9;a++){let o=(e-M.top+.9)/.62+a*.383,s=Math.floor(o),c=5+26*V(a,s+3),l=T(r,i,(t.at[0]-r.at[0]+(V(a,s)>.5?c:-c))/r.long,1),u=G(M.top-.9,M.top-.4,e)*G(M.falls-.1,M.falls-.6,e);this.water.spray([l[0],l[1]+.4,l[2]],[.25,.35,1.5],(o-s)*.62,22,.24*u*Math.sin(Math.PI*(o-s))**.5,210+a+s%5*11,U(H(`#6f8fc4`),H(`#c4dbf5`),n))}}if(e>M.coil&&e<M.lands){let[n,,i]=P(M.grip-.13).at;for(let[t,[r,a]]of sr.entries()){let o=(e-M.coil)/.8+t*.37,s=Math.floor(o);s>0&&this.water.spray([n+r,.4,i+a],[0,.55,.15],(o-s)*.75,46,.42,130+s%5*9+t,H(`#6f8fc4`),1)}for(let[e,a,o,,,s]of N)r(s-.02,.7,()=>[n+e,t.at[1]+.1,i+a],[.1,1,.1],40,.02*o,170+o);for(let[t,r,a]of le)if(e>t&&e<t+1.1)for(let o of[-1,1])this.water.spray([n+r+o,.5,i+a],[.5*o,1.25,.35],(e-t)*.8,110,.55,150+o,H(`#6f8fc4`),1)}let s=a-M.blow+1/12;if(s>0&&s<1.7){let e=P(M.blow).at,t=[];for(let n=0;n<13;n++){let r=[(V(n,1)-.55)*9,3.5+6.5*V(n,2),1.5+6*V(n,3)*(n%4?1:-.6)],i=.35+.75*V(n,4)**2;t.push([this.props.plank,ge(e[0]+.4+r[0]*s,e[1]+1+r[1]*s-8*s*s,e[2]+r[2]*s,n*2+s*5*(V(n,5)-.5),n+s*9*(V(n,6)-.3),s*7*V(n,7),i)])}this.ink.things(t,{tint:An.ink,tintK:.12})}}flung(e){let t=this.strokes.clear(),n=Math.floor(e*24),r=H(`#eaf2ff`),i=H(`#6d9ad0`),a=H(`#c79a5c`);if(e>M.thrown-.12&&e<M.lands)for(let a=0;a<30;a++){let o=V(a,1)*6.283,s=.25+1.5*V(a,2),c=.03+.06*V(a,n),l=.04+.08*V(a,n+3),u=[Math.cos(o)*s,Math.sin(o)*s,0],d=[c,c+l*.5,c+l].map(t=>P(Math.max(M.thrown-.24,e-t)).at).map(e=>[e[0]+u[0],e[1]+u[1],e[2]]),f=.012+.045*V(a,5)**3,p=a%3?r:i;t.line(d[0],d[1],f*.7,f,p,.95),t.line(d[1],d[2],f,.004,p,.95)}let o=Math.floor((e-M.blow)*12)/12+1/12;if(e>M.blow+.17&&o<1.5){let e=P(M.blow).at;for(let n=0;n<2;n++){let r=t=>{let r=t/12,i=5+3*r;return[e[0]+(n?3.5:-3)*o+(n?1:-1)*2.4*r*Math.min(1,o*3)+.4*Math.sin(r*9+o*8),e[1]+1.4+i*o-8*o*o+.55*Math.sin(r*7-o*9+n),e[2]+2.5*o+.5*Math.cos(r*8+o*5)]};for(let e=0;e<12;e++)t.line(r(e),r(e+1),.022,.022,a,1)}}t.corners&&this.ink.light(t.data,t.corners)}pours(e,t){let n=G(M.grip+.2,M.grip+.45,e)*(1-G(M.hang,M.draw+.2,e)*.85)*(e<M.thrown);if(n<=0)return;let r=xe(t),i=this.strokes.clear(),a=Math.floor(e*12),o=H(`#cfe2fb`),s=H(`#5d8cc4`);for(let t=0;t<46;t++){if(V(t,3)>n)continue;let c=t%2?1:-1,l=-1.45+2.9*V(t,1),u=_e(r,t%5?[c*.55*(1-.3*Math.abs(l)),.05,l]:[0,-.28,l]),d=(e*(.9+.7*V(t,5))+V(t,2))%1,f=(.025+.06*V(t,4)**2)*(.6+.4*n),p=7*d*d,m=.5+3.4*d*(.4+V(t,6)),h=u[0]+(V(a,t)-.5)*.08,g=t%3?o:s;i.line([h,u[1]-p,u[2]],[h+.05,u[1]-p-m,u[2]],f,.006,g,.95),d<.35&&i.line([u[0],u[1],u[2]],[h,u[1]-1.1-1.8*V(t,8),u[2]],f*1.25,.01,g,.95)}this.ink.light(i.data,i.corners)}bolt(e,t,n,r,i){let a=this.strokes.clear();a.bolt(e,t,n,jn.edge,r,i,2,n*.3),a.bolt(e,t,n,jn.core,r,i,2),this.ink.light(a.data,a.corners)}},pr=[`page`,`sea`,`sky`,`thing`,`stroke`,`puff`],mr=[M.pass[0],M.pass[2],M.sail,M.bolt+.05,M.under,M.eye,M.blow+.01,M.blow+.3,M.grip+.5,M.thrown+.4,M.lands+.4,M.over+.4,M.falls+.5,M.broke+.2,I.touch,I.hers+.3],hr=class{ink;world;props;tower=null;missing=!1;constructor(e,t){this.ink=new fn(e);let n=e=>this.ink.thing(e),r=mn();this.props={boat:{hull:n(r.hull),mast:n(r.mast),sail:n(r.sail),lamp:n(r.lamp),at:r},two:gn(t,`sit`).map(n),up:gn(t,`look`).map(n),arm:n(h()),plank:n(_n()),seats:hn()},this.world=new fr(this.ink,this.props),wn().then(e=>this.tower=e,e=>{this.missing=!0,console.warn(`the opening film has no lighthouse`,e)})}first(){return this.ink.ready(pr)}whole(){return this.ink.ready()&&(this.world.has||this.missing)&&this.shots===mr.length}behind(){this.tower&&=(this.world.take(this.tower),null),this.shots<mr.length&&this.ink.ready()&&this.turn++%2==0&&this.draw(mr[this.shots++])}shots=0;turn=0;lost(){return this.ink.gl.isContextLost()}land(e,t){if(this.shore=e,e&&(t<M.lit[0]+.1||!this.laid)&&t<M.falls){let t=rt(e,it(e));this.laid&&t.to[0]===this.laid.to[0]&&t.to[1]===this.laid.to[1]&&t.flip===this.laid.flip||this.ink.shore(ot(t,e.ground),X.wide,X.long),this.laid=t}}shore=null;laid=null;get flip(){return this.laid?.flip??!1}view(e){return e<I.under||e>=I.sand||!this.laid||!this.shore?null:ct(this.laid,this.world.landing(e,this.shore,this.laid)?.eye??this.world.eye(e),this.ink.aspect)}draw(e){this.ink.eased=e>=I.under;let t=this.world.draw(e,this.world.landing(e,this.shore,this.laid),this.flip,ht(e,this.shore,this.laid),this.shore);t.flip=this.flip,this.ink.end(t)}pace(e){if(e>250||(this.took+=(e-this.took)*.08,++this.frames<40||this.took<21))return;let t=this.took>30?.5:.75;this.ink.scale<=t||(this.ink.scale=Math.max(t,this.ink.scale*(this.took>40?.65:.82)),this.frames=0)}took=12;frames=0;release(){this.ink.release()}},gr=[`pointerdown`,`pointerup`,`pointermove`,`mousedown`,`mouseup`,`mousemove`,`click`,`dblclick`,`contextmenu`,`wheel`,`keydown`,`keyup`],_r=[`pointerup`,`click`,`pointerdown`],vr=.3,$={begin:8,held:40,dark:2,beach:3,programs:33,game:3},yr=.35,br=.15,xr=M.lit[0]-.1,Sr=e=>e<M.lit[0]||e>M.out+.1&&e<M.wind,Cr=12,wr={under:13e5,sand:24e5},Tr=[242,237,227],Er=[1,2,8],Dr=[255,253,246],Or=(e,t)=>!!e&&e.seen>=t;function kr(o){let s=new URLSearchParams(window.location.search),c=o.view.stage,u=[],d=null,f=null,m=null,h={t:0,over:!1,get skipped(){return!!x},worst:0,who:()=>a(c)?.settlers??null,boat:()=>p(c)?.boat??null,left:()=>u.filter(e=>e.isConnected).length,up:()=>(!d||d.whole())&&!!p(c)?.eye,get placed(){return f?.placed??null},get scale(){return d?.ink.scale??0},get lod(){return p(c)?.lod??0}};window.__lcOpening=h;let g=o.view.getCamera(),_=s.get(`opening`)===`0`||s.get(`ready`)===`landfall`,v=s.has(`openingAt`)?Number(s.get(`openingAt`)):null;v!==null&&(h.seek=e=>{v=e});let y=typeof document.querySelector==`function`?document.querySelector(`.lc-loading`):null,b=!1,x=null,S=!1,C=e=>{let t=0,n=()=>{if(++t<3)return void requestAnimationFrame(n);let r=e.ink.canvas.animate?.([{opacity:1},{opacity:0}],{duration:180,fill:`forwards`});r?r.onfinish=()=>e.release():e.release()};requestAnimationFrame(n)},w=(n,a=!1)=>{if(h.over)return;let s=a&&d?d:null;s&&u.splice(u.indexOf(s.ink.canvas),1);let _=!x&&h.t>I.length-1;h.over=!0,h.t=I.length,e(!1),s?C(s):d?.release(),f?.release(),d=f=null,m?.release(!_),m=null,y?.remove(),t(c,!1,_?7:1),p(c)?.end();let v=i(c);v?.sky(l),v?.done(),o.view.setCamera(g);for(let e of u)e.remove();u.length=0;for(let e of gr)window.removeEventListener(e,T,!0);window.removeEventListener(`pagehide`,E),r(!1),o.view.setFilmPixels?.(null),o.hud?.hidden||o.parent.classList.remove(`lc-hud-hidden`),o.parent.style.visibility=``,n&&o.parent.animate?.([{opacity:0,transform:`translateY(28px)`},{opacity:1,transform:`none`}],{duration:600,easing:`cubic-bezier(0.2, 0.8, 0.2, 1)`})},T=e=>{if(!h.over&&(e.stopImmediatePropagation(),(e.type===`pointerdown`||e.type===`keydown`)&&!(h.t<I.noSkip||v!==null))){if(e.type===`pointerdown`){e.preventDefault();let t=e=>{if(e.type!==`pointerdown`&&e.stopImmediatePropagation(),e.type!==`pointerup`)for(let e of _r)window.removeEventListener(e,t,!0)};for(let e of _r)window.addEventListener(e,t,!0)}e.repeat||(x?S=!0:(h.t<I.sand&&m?.still(ce.over),x={at:performance.now(),from:h.t}))}},E=()=>{b=!0,m?.release(!0),m=null,e(!1)},D=typeof document.querySelector==`function`?document.querySelector(`[data-ui="opening-veil"]`):null;if(_){D?.remove();let e=t=>{i(c)?.beach||t>600?w(!1):requestAnimationFrame(()=>e(t+1))};e(0);return}o.parent.style.visibility=`hidden`,o.parent.classList.add(`lc-hud-hidden`),r(!0);for(let e of gr)window.addEventListener(e,T,!0);window.addEventListener(`pagehide`,E,{once:!0});let O=()=>!y||y.dataset.state===`done`,k=D??document.createElement(`div`);k.dataset.ui=`opening-veil`,k.style.cssText=`position:fixed;inset:0;z-index:2147482990;pointer-events:none;background:#f2ede3;opacity:1;`,document.body.append(k),u.push(k);try{d=new hr(document.body,s.has(`seed`)?Number(s.get(`seed`)):7),u.push(d.ink.canvas)}catch(e){console.warn(`the opening film cannot be drawn here`,e)}f=new Dt(document.body),u.push(f.canvas),m=new n(ue),t(c,!0);let ee=window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,A=performance.now(),N=d?0:I.sand,ne=A,P=!1,ie=!1,ae=!1,oe=!1,le=!1,L=0,fe=A,pe=0,R=0,me=0,he=0,ge=!1,_e=t=>{console.warn(`the opening film goes straight to its morning`);let n=d;d=null,e(!1),A=t,x||(N=I.sand),m?.still();try{n?.release()}catch{}},z=0,B=0,V=!1,H=(e,t)=>{e?.beach&&(ie||(ie=!0,e.hold()),!P&&t&&(P=!0,t.begin(o.view,g)))},ve=(e=1/0)=>{if(!(b||h.over)){try{U(e)}catch(e){console.warn(`the opening film`,e),z++>1?w(!0):_e(performance.now())}!b&&!h.over&&requestAnimationFrame(ve)}},U=t=>{let n=performance.now(),r=i(c),a=p(c),s=n-fe;ge&&o.view.drew?.()===!1&&he--,ge=!1;let l=!!r?.beach&&!!a&&a.ready!==!1,u=ee||v!==null;if(d?.land(a?.shore??null,h.t),d&&(d.lost()||!le&&!L&&n-ne>(v===null?$.begin:$.held)*1e3)&&_e(n),!le){d&&(u||L)&&d.behind(),d?.first()&&(L||=n);let e=v!==null||!!x||!!L&&n-L>$.game*1e3||O()&&(ae||=o.view.drawRest?.()??!0);if(le=d?e&&(u?d.whole()||v===null&&n-ne>$.dark*1e3&&d.first():d.first()):l||n-ne>($.begin+$.beach)*1e3,A=n,!le){fe=n,H(r,a);return}B=n}!ae&&d&&v===null&&!x&&O()&&n-B>yr*1e3&&Sr(h.t)&&(ae=o.view.drawRest?.()??!0),d&&pe<$.dark*1e3&&(!d.whole()||!O()||!d.shore||he<Cr||!ae)&&!x&&!u&&n-A>xr*1e3&&n-A<M.lit[0]*1e3+s&&(A+=s,d.world.rock+=s/1e3,pe+=s);let g=(O()&&a?.ready!==!1?$.beach:$.programs)*1e3,_=()=>{let e=(n-A)/1e3;return v===null?x?de(x.from,(n-x.at)/1e3):N>0?{t:N+e,white:0}:ee?j(e):{t:e,white:0}:{t:v,white:0}};ee&&d&&v===null&&!l&&!x&&n-A>se.hold*1e3&&R<$.beach*1e3&&(R+=s,A+=s);let{t:b,white:C}=_();v===null&&(!l||!O()||d&&!d.shore)&&(C>0||!d?b<I.sand+.1:b>=I.under-.1&&b<I.under)&&R<g&&(R+=s,d&&!x&&(d.world.rock+=s/1e3),A+=s,x&&(x.at+=s),{t:b,white:C}=_()),h.t=b,H(r,a);let T=C>0&&b<I.sand,E=T?I.sand:b,D=v===null&&!ee&&!x&&!!d?.shore&&O();ge=D&&Sr(b)&&he<Cr;let P=ge?I.under+(I.sand-.1-I.under)*he++/11:D&&b>=M.lands&&b<M.lands+.08?I.under+.05:null;if(r?.beach&&(a?.at(F(P??E),!0),a?.tell({eye:T||!a.shore?null:d?.view(P??b)??((P??b)>=I.sand?dt(a.shore,V,P??b):null),hers:(P??E)>=I.hers,out:[0,1].map(e=>C>0?1:(E-te.from-(1-e)*te.each)/te.long),light:Math.max(0,Math.min(1,(E-I.hers)/.4)),come:(E-I.touch)*5}),!oe&&b>=re&&(oe=!0,a?.leave(),r.ashore(a?.stand))),b>=I.length||S&&l&&O()){w(!0,b<I.length);return}let ie=(n-B)/1e3,ce=d||N===0?Er:Dr,ue=Math.min(1,ie/yr);y?.isConnected&&(y.style.opacity=String(v===null?Math.max(0,1-ue*1.3):0),(ue>=1||v!==null)&&O()&&y.remove()),k.style.background=`rgb(${Tr.map((e,t)=>Math.round(e+(ce[t]-e)*ue)).join()})`,k.style.opacity=String(v===null?Math.max(0,Math.min(1,1-(ie-yr)/br)):0),o.view.setFilmPixels?.((b<I.hers&&d?wr.under:wr.sand)*(a?.lod?.5:1));let z=!!d&&b<I.sand&&C<1;V=d?.flip??V,d?.world.outline&&(b>=M.falls||C>0)&&f?.stand(d.world.outline,`#46284a`,V),e(z&&O()&&ie>yr&&b<(ee?se.hold:I.under)&&P===null&&!x),d&&z?(v!==null&&(d.ink.canvas.style.visibility=``),!d.whole()&&(u||Sr(b))&&d.behind(),d.ink.canvas.style.opacity=String(1-C),d.draw(b>=I.under&&Or(a,t)?me:b),me=b,v===null&&b>M.falls&&!x&&d.world.spent(),v===null&&b>M.lit[0]&&d.pace(n-fe)):d&&v===null?(d.release(),d=null):d&&(d.ink.canvas.style.visibility=`hidden`);let ve=x?Math.max(0,1-(n-x.at)/1e3/vr):1;f?.draw(E<I.under?0:E,a?.eye??null,`#46284a`,V?1:-1,x?.from??b,ve),v===null&&m?.at(b,b<I.sand?1-C:1,!x),fe=n,b>1&&(h.worst=Math.max(h.worst,performance.now()-n))};requestAnimationFrame(ve)}export{kr as playOpening,dn as sendForInk,Cn as sendForTower};