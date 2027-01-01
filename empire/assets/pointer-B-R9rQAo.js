import{Bt as e,Dt as t,Ft as n,Lt as r,Q as i,Rt as a,Tt as o,Zt as s,_t as c,at as l,d as u,f as d,h as f,ot as p,qt as m,r as h,st as g,v as _,vt as v,x as y,xt as b,y as x,yt as S,zt as C}from"./houses-BYKg73yU.js";import{Gn as w,Kn as T,Un as E,Wn as D,dn as O,er as k,ln as A}from"./builder-DzzhBE0Z.js";import{Dn as j,En as M,Sn as N,a as P,ci as ee,cn as F,d as te,fi as ne,i as I,lr as re,mr as ie,n as ae,ni as L,rr as oe,s as se,t as ce,u as le,un as ue,v as de,xn as fe}from"./air-E20fbiEY.js";import{A as pe,E as me,h as he}from"./land-rgal0m6i.js";import{Jr as ge,Kn as _e,Lr as ve,Qr as ye,Ur as be,Wr as R,Zn as xe,cr as Se,ei as Ce,jn as z,lr as we,qr as B}from"./terrain-ChqinEtU.js";import{B as V,F as Te,I as Ee,R as De,_ as Oe,b as ke,c as Ae,f as je,g as Me,h as Ne,i as Pe,m as Fe,n as Ie,o as Le,p as Re,t as ze,u as Be,v as Ve,y as He,z as Ue}from"./eyecam-CdbCbz4l.js";import{a as We,f as Ge,i as Ke,l as qe,m as Je,n as Ye,p as Xe,r as Ze,s as Qe,t as $e,u as et}from"./plan-CnhWbywm.js";import{$ as tt,Z as nt,a as rt,c as it,d as at,et as ot,i as st,l as ct,n as lt,o as ut,r as dt,s as ft,t as pt,u as mt}from"./worldmap-DvxTVzwZ.js";import{c as ht}from"./discover-BAt_sGAr.js";import{i as gt,t as _t}from"./steep-DJ4038P7.js";import{_ as vt,c as yt,d as bt,g as xt,h as St,i as Ct,l as wt,m as Tt,n as Et,r as Dt,s as Ot,t as kt}from"./terrain.gen-MSKpZ3D_.js";import{l as At}from"./townmaker-dJSYPN8q.js";import{b as H,c as jt,d as Mt,f as Nt,h as Pt,l as Ft,m as It,r as Lt,s as Rt,t as zt,v as Bt,x as Vt,y as Ht}from"./sea-wild-Dn9DPHB4.js";import{i as Ut,t as Wt}from"./input-DeXZqX_Y.js";import{$ as Gt,$t as Kt,A as qt,An as Jt,B as Yt,Bn as Xt,C as Zt,Cn as Qt,D as U,Dn as $t,E as en,En as tn,F as nn,Fn as rn,G as an,H as on,Hn as sn,I as cn,In as ln,J as un,K as dn,L as fn,Ln as pn,M as mn,Mn as hn,N as gn,Nn as _n,O as vn,On as W,P as yn,Pn as bn,Q as xn,Qt as Sn,R as Cn,Rn as wn,S as Tn,St as En,T as Dn,Tn as On,U as kn,Un as G,V as An,Vn as jn,W as Mn,Wn as Nn,X as Pn,Y as Fn,Z as In,_ as Ln,_n as Rn,_t as zn,at as Bn,b as Vn,ct as Hn,dn as Un,dt as Wn,en as Gn,et as Kn,f as qn,fn as Jn,ft as Yn,g as Xn,gn as Zn,h as Qn,hn as $n,ht as er,in as tr,it as nr,j as rr,jn as ir,k as ar,kn as K,ln as or,lt as sr,mn as cr,mt as lr,nn as ur,nt as dr,ot as fr,pt as pr,q as mr,rn as hr,rt as gr,st as _r,tn as vr,tt as yr,u as br,un as xr,ut as Sr,v as Cr,vn as wr,w as q,wn as Tr,xn as Er,xt as Dr,yn as Or,z as kr,zn as Ar}from"./maplabels-CQQXSZil.js";import{_ as jr,g as Mr,l as Nr,p as Pr,r as Fr,s as Ir,v as Lr,y as Rr}from"./mapmarks-6EtBRy3b.js";import{$ as zr,A as Br,B as Vr,D as J,E as Hr,G as Ur,H as Wr,K as Gr,M as Kr,N as qr,P as Jr,Q as Yr,R as Xr,U as Zr,V as Qr,Z as $r,b as ei,c as ti,d as ni,et as ri,f as ii,g as ai,j as oi,k as si,l as ci,tt as li,u as ui,w as di,z as fi}from"./mist-DjU-pOA0.js";import{t as pi}from"./first-corner-BC54bhyt.js";import{_ as mi,a as hi,c as gi,d as _i,g as vi,i as yi,l as bi,m as xi,o as Si,p as Ci,r as wi,s as Ti,t as Ei,u as Di}from"./stream-Btab7_vX.js";import{t as Oi}from"./warmth-CWpN6Mdb.js";import{i as ki,n as Ai,t as ji}from"./cloud-AOHdqtaH.js";var Mi=.3,Ni=12,Pi=32,Fi=10,Ii=class{real;m=null;visible=null;params=null;constructor(e){this.real=e}get base(){return this.real.base}setMatrix(e){let t=this.m??=Array(16);for(let n=0;n<16;n++)t[n]=e[n];this.real.setMatrix(e)}setVisible(e){this.visible=e,this.culled||this.real.setVisible(e)}setParams(e,t=0,n=0,r=0){this.params=[e,t,n,r],this.real.setParams(e,t,n,r)}release(){}culled=!1;cull(e){e!==this.culled&&(this.culled=e,this.real.setVisible(e?!1:this.visible??!0))}posedAt(){return this.m?[this.m[12],this.m[14]]:[NaN,NaN]}rebind(e){this.real=e,this.m&&e.setMatrix(this.m),this.visible!==null&&e.setVisible(this.visible),this.params&&e.setParams(...this.params)}},Li=e=>e===Ri?[NaN,NaN]:[e.base[12],e.base[14]],Ri={base:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],setMatrix(){},setVisible(){},setParams(){},release(){}},zi=e=>(...t)=>f(e,...t),Bi=24;function Vi(e,t){let n=t.at;return n&&`socket`in n?`${e}:${t.type}@${n.socket}`:`${e}:${t.id}`}function Hi(e,t,n={}){let r=new Map;for(let e of n.behaviours??Xe())r.set(`${e.category}:${e.type}`,e);let i=(e,t)=>t.flatMap(t=>{let n=r.get(`${e}:${t.type}`);return n?[{category:e,item:t,behaviour:n,key:Vi(e,t)}]:[]}),a=T(e=>i(`prop`,e.props)),o=T(e=>i(`actor`,e.actors)),s=0,c=[...n.systems??Je()],l=new Map,d=new Map,f=[],p=null,m=new Map,h=new Set,g=new Map,_=null,v=[],y=0,b=(e,t)=>{let n=performance.now();try{l.set(e,e.create(t))}catch(t){S(`system '${e.id}' (create)`,t);return}if(_){try{e.sync?.(l.get(e),_,null,t)}catch(t){S(`system '${e.id}' (sync)`,t)}g.set(e,_),h.add(e)}let r=e.order??0,i=c.findIndex(t=>(t.order??0)>r||(t.order??0)===r&&t.id>e.id);c=i<0?[...c,e]:[...c.slice(0,i),e,...c.slice(i)],y=Math.min(30,Math.floor(performance.now()-n))},x=new Set,S=(e,t)=>{x.has(e)||(x.add(e),n.onError?n.onError(e,t):console.error(`life: ${e} failed and was switched off`,t))},C=e=>{try{e.behaviour.hooks.dispose?.(e.state,e.ctx)}catch(t){S(`${e.behaviour.category} '${e.behaviour.type}' (dispose)`,t)}},E=e=>{let t=!1;for(let[n,r]of d)e.has(r.ctx.item)&&(C(r),d.delete(n),t=!0);t&&(f=[...d.values()])};function*D(t){let n=t.dressing;if(!n)return;let r=++s,i=new Set,c=!1,l=({category:a,item:o,behaviour:s,key:l})=>{if(e.detached?.(o))return;let f=l;(d.get(f)?.told===r||i.has(f))&&(f=`${a}:${o.id}`);let p=e.instance(o.id)??Ri,m=d.get(f);if(m&&m.behaviour===s){if(m.told=r,m.ctx.item=o,m.ctx.shape=t.shape,m.ctx.dressing=n,m.ctx.instance.rebind(p),m.itemId=o.id,[m.x,m.z]=Li(p),m.hash!==o.hash){m.hash=o.hash;try{s.hooks.changed?.(m.state,m.ctx)}catch(e){S(`${a} '${o.type}' (changed)`,e),d.delete(f),i.add(f),c=!0}}return}m&&(C(m),d.delete(f),c=!0);let h=u(t.shape.world.seed,o.id),g={item:o,seed:h,rand:zi(h),shape:t.shape,dressing:n,instance:new Ii(p),stage:e};try{let[e,t]=Li(p);d.set(f,{behaviour:s,state:s.hooks.create(o,g),ctx:g,hash:o.hash,itemId:o.id,x:e,z:t,told:r})}catch(e){d.delete(f),i.add(f),S(`${a} '${o.type}' (create)`,e)}},p=0;for(let e of[a,o])for(let t of w(n))for(let n of e(t))l(n),++p%Bi===0&&(c&&(f=f.filter(e=>d.get(Vi(e.behaviour.category,e.ctx.item))===e||d.get(`${e.behaviour.category}:${e.itemId}`)===e)),c=!1,yield 0);for(let[e,t]of d)t.told!==r&&(C(t),d.delete(e));f=[...d.values()]}let O=0,k=new Map,A=[],j=[],M=null,N=0,P={x:0,z:0,reach:1/0},ee={x:0,z:0,reach:1/0},te=()=>{if(ue(ee),M===f&&(ee.reach===1/0?P.reach===1/0:Math.hypot(ee.x-P.x,ee.z-P.z)+Math.abs(ee.reach-P.reach)<=Ni))return;if(M=f,[P.x,P.z,P.reach]=[ee.x,ee.z,ee.reach],j=[],ee.reach===1/0){A=f;return}A=[];let e=(ee.reach+Ni)**2;for(let t of f){let n=t.x-ee.x,r=t.z-ee.z;t.ctx.item.at===null||!(n*n+r*r>e)?A.push(t):Te[t.behaviour.type]!==void 0&&j.push(t)}},ne=new Map,I=(t,n)=>{if(Ee(t.behaviour.type,t.ctx.seed))return t.ctx.instance instanceof Ii&&t.ctx.instance.cull(!0),!0;let r=Te[t.behaviour.type];if(r===void 0)return t.ctx.instance instanceof Ii&&t.ctx.instance.cull(!1),!1;let i=n.get(t.behaviour.type);if(i===void 0&&n.set(t.behaviour.type,i=V(e,r)),i===null){let n=t.ctx.instance,[a,o]=t.ctx.item.at===null&&n instanceof Ii?n.posedAt():[t.x,t.z];i=Number.isFinite(a)&&De(e,r,a,1,o)}return t.ctx.instance instanceof Ii&&t.ctx.instance.cull(i),i},re=()=>{for(let e of f)e.ctx.instance.rebind(e.ctx.instance.real)};function*ie(n,r=!1){if(_=n,!p){p={stage:e,signals:t,seed:n.shape.world.seed,letGo:E};let r=[];for(let e of c)try{l.set(e,e.create(p)),r.push(e)}catch(t){S(`system '${e.id}' (create)`,t)}c=r}n.dressing&&!r&&re();let i=0;for(let e of c){try{e.sync?.(l.get(e),n,g.get(e)??null,p)}catch(t){S(`system '${e.id}' (sync)`,t)}g.set(e,n),h.add(e),i+=m.get(e)??Mi,(e.order??0)<=Fi||(yield i,i=0)}yield*D(n)}return{get counts(){return{behaviours:f.length,systems:c.length}},sync(e){let t=ie(e);for(;!t.next().done;);},syncSteps:ie,posed:re,add(e){let t=new Set([...c,...v].map(e=>e.id));v.push(...e.filter(e=>!t.has(e.id)))},update(e){let n=e;oe();let r=globalThis.__lcCensus;if(p){v.length>0&&y--<=0&&b(v.shift(),p);let n=L()?.turns??1;O++;for(let i=0;i<c.length;i++){let a=c[i],o=0;if(Ut(a.id)){if(o=k.get(a)??0,n>1&&(O+i)%n!==0&&o+e<.2&&!h.has(a)){k.set(a,o+e);continue}o>0&&k.set(a,0)}let s=e+o;try{if(r||h.delete(a)){let e=performance.now();a.update(l.get(a),s,t,p);let n=performance.now()-e;r?r.sys(a.id,n):m.set(a,((m.get(a)??n)+n)/2)}else a.update(l.get(a),s,t,p)}catch(e){S(`system '${a.id}' (update)`,e),c=c.filter(e=>e!==a),i--}}}let i=!1,a=Ue()?ne:null;if(ne.clear(),te(),a&&j.length>0)for(let e=Math.ceil(j.length/Pi);e>0;e--)I(j[N=(N+1)%j.length],a);for(let e=0;e<A.length;e++){let o=A[e];if(!(a&&I(o,a))){if(o.ctx.item.at===null){let[e,t]=o.ctx.instance.posedAt();if(F(e,t))continue}else if(F(o.x,o.z))continue;try{if(r){let e=performance.now();o.behaviour.hooks.update(o.state,n,t,o.ctx),r.sys(`each ${o.behaviour.type}`,performance.now()-e)}else o.behaviour.hooks.update(o.state,n,t,o.ctx)}catch(e){S(`${o.behaviour.category} '${o.behaviour.type}' (update)`,e);for(let[e,t]of d)t===o&&d.delete(e);i=!0}}}i&&(f=[...d.values()])},dispose(){for(let e of d.values())C(e);if(d.clear(),f=[],p)for(let e of c)try{e.dispose?.(l.get(e),p)}catch(t){S(`system '${e.id}' (dispose)`,t)}A=j=[],M=null,l.clear(),p=null,g.clear(),v=[],_=null}}}function Ui(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function Wi(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var Gi={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Y={common:{diffuse:{value:new Zt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new dr},alphaMap:{value:null},alphaMapTransform:{value:new dr},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new dr}},envmap:{envMap:{value:null},envMapRotation:{value:new dr},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new dr}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new dr}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new dr},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new dr},normalScale:{value:new $t(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new dr},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new dr}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new dr}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new dr}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Zt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Zt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new dr},alphaTest:{value:0},uvTransform:{value:new dr}},sprite:{diffuse:{value:new Zt(16777215)},opacity:{value:1},center:{value:new $t(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new dr},alphaMap:{value:null},alphaMapTransform:{value:new dr},alphaTest:{value:0}}},Ki={basic:{uniforms:jn([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.fog]),vertexShader:Gi.meshbasic_vert,fragmentShader:Gi.meshbasic_frag},lambert:{uniforms:jn([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Zt(0)},envMapIntensity:{value:1}}]),vertexShader:Gi.meshlambert_vert,fragmentShader:Gi.meshlambert_frag},phong:{uniforms:jn([Y.common,Y.specularmap,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,Y.lights,{emissive:{value:new Zt(0)},specular:{value:new Zt(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Gi.meshphong_vert,fragmentShader:Gi.meshphong_frag},standard:{uniforms:jn([Y.common,Y.envmap,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.roughnessmap,Y.metalnessmap,Y.fog,Y.lights,{emissive:{value:new Zt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Gi.meshphysical_vert,fragmentShader:Gi.meshphysical_frag},toon:{uniforms:jn([Y.common,Y.aomap,Y.lightmap,Y.emissivemap,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.gradientmap,Y.fog,Y.lights,{emissive:{value:new Zt(0)}}]),vertexShader:Gi.meshtoon_vert,fragmentShader:Gi.meshtoon_frag},matcap:{uniforms:jn([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,Y.fog,{matcap:{value:null}}]),vertexShader:Gi.meshmatcap_vert,fragmentShader:Gi.meshmatcap_frag},points:{uniforms:jn([Y.points,Y.fog]),vertexShader:Gi.points_vert,fragmentShader:Gi.points_frag},dashed:{uniforms:jn([Y.common,Y.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Gi.linedashed_vert,fragmentShader:Gi.linedashed_frag},depth:{uniforms:jn([Y.common,Y.displacementmap]),vertexShader:Gi.depth_vert,fragmentShader:Gi.depth_frag},normal:{uniforms:jn([Y.common,Y.bumpmap,Y.normalmap,Y.displacementmap,{opacity:{value:1}}]),vertexShader:Gi.meshnormal_vert,fragmentShader:Gi.meshnormal_frag},sprite:{uniforms:jn([Y.sprite,Y.fog]),vertexShader:Gi.sprite_vert,fragmentShader:Gi.sprite_frag},background:{uniforms:{uvTransform:{value:new dr},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Gi.background_vert,fragmentShader:Gi.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new dr}},vertexShader:Gi.backgroundCube_vert,fragmentShader:Gi.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Gi.cube_vert,fragmentShader:Gi.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Gi.equirect_vert,fragmentShader:Gi.equirect_frag},distance:{uniforms:jn([Y.common,Y.displacementmap,{referencePosition:{value:new W},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Gi.distance_vert,fragmentShader:Gi.distance_frag},shadow:{uniforms:jn([Y.lights,Y.fog,{color:{value:new Zt(0)},opacity:{value:1}}]),vertexShader:Gi.shadow_vert,fragmentShader:Gi.shadow_frag}};Ki.physical={uniforms:jn([Ki.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new dr},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new dr},clearcoatNormalScale:{value:new $t(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new dr},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new dr},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new dr},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new dr},sheen:{value:0},sheenColor:{value:new Zt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new dr},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new dr},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new dr},transmissionSamplerSize:{value:new $t},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new dr},attenuationDistance:{value:0},attenuationColor:{value:new Zt(0)},specularColor:{value:new Zt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new dr},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new dr},anisotropyVector:{value:new $t},anisotropyMap:{value:null},anisotropyMapTransform:{value:new dr}}]),vertexShader:Gi.meshphysical_vert,fragmentShader:Gi.meshphysical_frag};var qi={r:0,b:0,g:0},Ji=new gr,Yi=new dr;Yi.set(-1,0,0,0,1,0,0,0,1);function Xi(e,t,n,r,i,a){let o=new Zt(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new nr(new Xn(1,1,1),new Jn({name:`BackgroundCubeMaterial`,uniforms:_n(Ki.backgroundCube.uniforms),vertexShader:Ki.backgroundCube.vertexShader,fragmentShader:Ki.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(Ji.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Yi),l.material.toneMapped=q.getTransfer(i.colorSpace)!==xr,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new nr(new lr(2,2),new Jn({name:`BackgroundMaterial`,uniforms:_n(Ki.background.uniforms),vertexShader:Ki.background.vertexShader,fragmentShader:Ki.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=q.getTransfer(i.colorSpace)!==xr,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(qi,Ar(e)),n.buffers.color.setClear(qi.r,qi.g,qi.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function Zi(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Qi(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function $i(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(G(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),f=n.logarithmicDepthBuffer===!0&&d===!1;n.reversedDepthBuffer===!0&&d===!1&&G(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&d===!0&&G(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:f,reversedDepthBuffer:d,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function ea(e){let t=this,n=null,r=0,i=!1,a=!1,o=new pr,s=new dr,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var ta=class extends ir{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new U(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Xn(5,5,5),i=new Jn({name:`CubemapFromEquirect`,uniforms:_n(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new nr(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=In),new Dn(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},na=256,ra=3,ia=20,aa=256,oa=16,sa=3,ca=new W,la=new Zt,ua=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new Dn(1,10,null),this._boxMesh=new nr(new Xn(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=ca}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(la));let h=new Dn(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=_a(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ga(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(na,pn(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?na:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=da(e,!1,!1),n=Math.log2(e)-ra;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=da(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=_a()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ga()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=pa(),this._integrationMaterial=ma());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/oa);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-sa)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(aa*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=ha());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function da(e,t,n){return new ta(e,{minFilter:xn,generateMipmaps:t,type:Mn,colorSpace:Kn,depthBuffer:n})}function fa(e,t,n){return new Jn({name:e,uniforms:t,vertexShader:Gi.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function pa(){return fa(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${aa}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function ma(){return fa(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:oa}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function ha(){return fa(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${ia}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function ga(){return fa(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function _a(){return fa(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function va(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}{let r=n.image;if(r&&r.height>0){let i=new ta(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}return null}}}return n}function o(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new ua(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new ua(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function ya(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Nn(`WebGLRenderer: `+e+` extension not supported.`),t}}}function ba(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t}function u(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function d(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?Rn:Zn)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}function f(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&d(e)}else d(e);return a.get(e)}function p(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}return{get:l,update:u,getWireframeAttribute:f,dispose:p}}function xa(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function Sa(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:ln(`WebGLInfo: Unknown draw mode:`,r)}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function Ca(e,t,n){let r=new WeakMap,i=new K;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new ar(h,p,m,u);g.type=Cn,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new $t(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function wa(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var Ta={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function Ea(e,t,n,r,i,a){let o=new ir(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new Cr;u.setAttribute(`position`,new fn([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new fn([0,2,0,0,2,0],2));let d=new Gn({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new nr(u,d),p=new Wn(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new ir(t,n,{type:Mn,depthBuffer:!1,stencilBuffer:!1}),c=new ir(t,n,{type:Mn,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new gn(t,n),a===!0&&(l.format=mn,l.type=Er)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},q.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=Ta[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var Da=new $n,Oa=new gn(1,1),ka=new en(1),Aa=new ar,ja=new vn,Ma=new U,Na=[],Pa=[],Fa=new Float32Array(16),Ia=new Float32Array(9),La=new Float32Array(4);function Ra(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=Na[i];if(a===void 0&&(a=new Float32Array(i),Na[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function za(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function Ba(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function Va(e,t){let n=Pa[t];n===void 0&&(n=new Int32Array(t),Pa[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function Ha(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function Ua(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(za(n,t))return;e.uniform2fv(this.addr,t),Ba(n,t)}}function Wa(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(za(n,t))return;e.uniform3fv(this.addr,t),Ba(n,t)}}function Ga(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(za(n,t))return;e.uniform4fv(this.addr,t),Ba(n,t)}}function Ka(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(za(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),Ba(n,t)}else{if(za(n,r))return;La.set(r),e.uniformMatrix2fv(this.addr,!1,La),Ba(n,r)}}function qa(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(za(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),Ba(n,t)}else{if(za(n,r))return;Ia.set(r),e.uniformMatrix3fv(this.addr,!1,Ia),Ba(n,r)}}function Ja(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(za(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),Ba(n,t)}else{if(za(n,r))return;Fa.set(r),e.uniformMatrix4fv(this.addr,!1,Fa),Ba(n,r)}}function Ya(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Xa(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(za(n,t))return;e.uniform2iv(this.addr,t),Ba(n,t)}}function Za(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(za(n,t))return;e.uniform3iv(this.addr,t),Ba(n,t)}}function Qa(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(za(n,t))return;e.uniform4iv(this.addr,t),Ba(n,t)}}function $a(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function eo(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(za(n,t))return;e.uniform2uiv(this.addr,t),Ba(n,t)}}function to(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(za(n,t))return;e.uniform3uiv(this.addr,t),Ba(n,t)}}function no(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(za(n,t))return;e.uniform4uiv(this.addr,t),Ba(n,t)}}function ro(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function io(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_2D_SHADOW?ro(Oa):Da,n.setTexture2D(t||a,i)}function ao(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||ja,i)}function oo(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;a=this.type===e.SAMPLER_CUBE_SHADOW?ro(ka):Ma,n.setTextureCube(t||a,i)}function X(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||Aa,i)}function so(e){switch(e){case 5126:return Ha;case 35664:return Ua;case 35665:return Wa;case 35666:return Ga;case 35674:return Ka;case 35675:return qa;case 35676:return Ja;case 5124:case 35670:return Ya;case 35667:case 35671:return Xa;case 35668:case 35672:return Za;case 35669:case 35673:return Qa;case 5125:return $a;case 36294:return eo;case 36295:return to;case 36296:return no;case 35678:case 36198:case 36298:case 36306:case 35682:return io;case 35679:case 36299:case 36307:return ao;case 35680:case 36300:case 36308:case 36293:return oo;case 36289:case 36303:case 36311:case 36292:return X}}function co(e,t){e.uniform1fv(this.addr,t)}function lo(e,t){let n=Ra(t,this.size,2);e.uniform2fv(this.addr,n)}function uo(e,t){let n=Ra(t,this.size,3);e.uniform3fv(this.addr,n)}function fo(e,t){let n=Ra(t,this.size,4);e.uniform4fv(this.addr,n)}function po(e,t){let n=Ra(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function mo(e,t){let n=Ra(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function ho(e,t){let n=Ra(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function go(e,t){e.uniform1iv(this.addr,t)}function _o(e,t){e.uniform2iv(this.addr,t)}function vo(e,t){e.uniform3iv(this.addr,t)}function yo(e,t){e.uniform4iv(this.addr,t)}function bo(e,t){e.uniform1uiv(this.addr,t)}function xo(e,t){e.uniform2uiv(this.addr,t)}function So(e,t){e.uniform3uiv(this.addr,t)}function Co(e,t){e.uniform4uiv(this.addr,t)}function wo(e,t,n){let r=this.cache,i=t.length,a=Va(n,i);za(r,a)||(e.uniform1iv(this.addr,a),Ba(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?ro(Oa):Da;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function To(e,t,n){let r=this.cache,i=t.length,a=Va(n,i);za(r,a)||(e.uniform1iv(this.addr,a),Ba(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||ja,a[e])}function Eo(e,t,n){let r=this.cache,i=t.length,a=Va(n,i);za(r,a)||(e.uniform1iv(this.addr,a),Ba(r,a));let o;o=this.type===e.SAMPLER_CUBE_SHADOW?ro(ka):Ma;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function Do(e,t,n){let r=this.cache,i=t.length,a=Va(n,i);za(r,a)||(e.uniform1iv(this.addr,a),Ba(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||Aa,a[e])}function Oo(e){switch(e){case 5126:return co;case 35664:return lo;case 35665:return uo;case 35666:return fo;case 35674:return po;case 35675:return mo;case 35676:return ho;case 5124:case 35670:return go;case 35667:case 35671:return _o;case 35668:case 35672:return vo;case 35669:case 35673:return yo;case 5125:return bo;case 36294:return xo;case 36295:return So;case 36296:return Co;case 35678:case 36198:case 36298:case 36306:case 35682:return wo;case 35679:case 36299:case 36307:return To;case 35680:case 36300:case 36308:case 36293:return Eo;case 36289:case 36303:case 36311:case 36292:return Do}}var ko=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=so(t.type)}},Ao=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Oo(t.type)}},jo=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},Z=/(\w+)(\])?(\[|\.)?/g;function Mo(e,t){e.seq.push(t),e.map[t.id]=t}function No(e,t,n){let r=e.name,i=r.length;for(Z.lastIndex=0;;){let a=Z.exec(r),o=Z.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){Mo(n,l===void 0?new ko(s,e,t):new Ao(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new jo(s),Mo(n,e)),n=e}}}var Po=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);No(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function Fo(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var Io=37297,Lo=0;function Ro(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var zo=new dr;function Bo(e){q._getMatrix(zo,q.workingColorSpace,e);let t=`mat3( ${zo.elements.map(e=>e.toFixed(4))} )`;switch(q.getTransfer(e)){case yr:return[t,`LinearTransferOETF`];case xr:return[t,`sRGBTransferOETF`];default:return G(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function Vo(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+Ro(e.getShaderSource(t),r)}return i}function Ho(e,t){let n=Bo(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}var Uo={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function Wo(e,t){let n=Uo[t];return n===void 0?(G(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var Go=new W;function Ko(){return q.getLuminanceCoefficients(Go),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${Go.x.toFixed(4)}, ${Go.y.toFixed(4)}, ${Go.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function qo(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Xo).join(`
`)}function Jo(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Yo(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Xo(e){return e!==``}function Zo(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function Qo(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var $o=/^[ \t]*#include +<([\w\d./]+)>/gm;function es(e){return e.replace($o,ts)}function ts(e,t){let n=Gi[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return es(n)}var ns=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function rs(e){return e.replace(ns,is)}function is(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function as(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var os={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function ss(e){return os[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var cs={302:`ENVMAP_MODE_REFRACTION`};function ls(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:cs[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var us={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function ds(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:us[e.combine]||`ENVMAP_BLENDING_NONE`}function fs(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=ss(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=ls(n),d=ds(n),f=qo(n),p=Jo(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Xo).join(`
`),h.length>0&&(h+=`
`),g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(Xo).join(`
`),g.length>0&&(g+=`
`)):(h=[as(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Xo).join(`
`),g=[as(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:Gi.tonemapping_pars_fragment,n.toneMapping===0?``:Wo(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,Gi.colorspace_pars_fragment,Ho(`linearToOutputTexel`,n.outputColorSpace),Ko(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Xo).join(`
`)),o=es(o),o=Zo(o,n),o=Qo(o,n),s=es(s),s=Zo(s,n),s=Qo(s,n),o=rs(o),s=rs(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=Fo(i,i.VERTEX_SHADER,v),x=Fo(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=Vo(i,b,`vertex`),n=Vo(i,x,`fragment`);ln(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):G(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new Po(i,m),w=Yo(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,Io)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=Lo++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var ps=0,ms=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new hs(e),t.set(e,n)),n}},hs=class{constructor(e){this.id=ps++,this.code=e,this.usedTimes=0}};function gs(e){return e===1030||e===37490||e===36285}function Q(e,t,n,r,i,a){let o=new Pn,s=new ms,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(i,o,l,u,m,h){let g=u.fog,_=m.geometry,v=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,b=t.get(i.envMap||v,y),x=f[i.type],S=r.precision;i.precision!==null&&(S=r.getMaxPrecision(i.precision),S!==i.precision&&G(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,S,`instead.`));let C=_.morphAttributes.position||_.morphAttributes.normal||_.morphAttributes.color,w=C===void 0?0:C.length,T=0;_.morphAttributes.position!==void 0&&(T=1),_.morphAttributes.normal!==void 0&&(T=2),_.morphAttributes.color!==void 0&&(T=3);let E,D,O,k;if(x){let e=Ki[x];E=e.vertexShader,D=e.fragmentShader}else{E=i.vertexShader,D=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),O=e.id,k=t.id}let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,N=m.isBatchedMesh===!0,P=!!i.map,ee=!!i.matcap,F=!!b,te=F&&b.isPMREMTexture===!0,ne=!!i.aoMap,I=!!i.lightMap,re=!!i.bumpMap&&i.wireframe===!1,ie=!!i.normalMap,ae=!!i.displacementMap,L=!!i.emissiveMap,oe=!!i.metalnessMap,se=!!i.roughnessMap,ce=i.anisotropy>0,le=i.clearcoat>0,ue=i.diffuseRoughness>0,de=i.dispersion>0,fe=i.retroreflectivity>0,pe=i.iridescence>0,me=i.sheen>0,he=i.transmission>0,ge=ce&&!!i.anisotropyMap,_e=le&&!!i.clearcoatMap,ve=le&&!!i.clearcoatNormalMap,ye=le&&!!i.clearcoatRoughnessMap,be=ue&&!!i.diffuseRoughnessMap,R=pe&&!!i.iridescenceMap,xe=pe&&!!i.iridescenceThicknessMap,Se=me&&!!i.sheenColorMap,Ce=me&&!!i.sheenRoughnessMap,z=!!i.specularMap,we=!!i.specularColorMap,B=!!i.specularIntensityMap,V=he&&!!i.transmissionMap,Te=he&&!!i.thicknessMap,Ee=!!i.gradientMap,De=!!i.alphaMap,Oe=i.alphaTest>0,ke=!!i.alphaHash,Ae=!!i.extensions,je=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(je=e.toneMapping);let Me=te?b.isCompressedCubeTexture?b.image[0].mipmaps:b.mipmaps:null,Ne={shaderID:x,shaderType:i.type,shaderName:i.name,vertexShader:E,fragmentShader:D,defines:i.defines,customVertexShaderID:O,customFragmentShaderID:k,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:S,batching:N,batchingColor:N&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:q.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:P,matcap:ee,envMap:F,envMapMode:F&&b.mapping,envMapPMREM:te,envMapMaxLod:te?Me.length-1:null,envMapSize:te?Me[0].width:null,aoMap:ne,lightMap:I,bumpMap:re,normalMap:ie,displacementMap:ae,emissiveMap:L,normalMapObjectSpace:ie&&i.normalMapType===1,normalMapTangentSpace:ie&&i.normalMapType===0,packedNormalMap:ie&&i.normalMapType===0&&gs(i.normalMap.format),metalnessMap:oe,roughnessMap:se,anisotropy:ce,anisotropyMap:ge,clearcoat:le,clearcoatMap:_e,clearcoatNormalMap:ve,clearcoatRoughnessMap:ye,diffuseRoughness:ue,diffuseRoughnessMap:be,dispersion:de,retroreflection:fe,iridescence:pe,iridescenceMap:R,iridescenceThicknessMap:xe,sheen:me,sheenColorMap:Se,sheenRoughnessMap:Ce,specularMap:z,specularColorMap:we,specularIntensityMap:B,transmission:he,transmissionMap:V,thicknessMap:Te,gradientMap:Ee,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:De,alphaTest:Oe,alphaHash:ke,combine:i.combine,mapUv:P&&p(i.map.channel),aoMapUv:ne&&p(i.aoMap.channel),lightMapUv:I&&p(i.lightMap.channel),bumpMapUv:re&&p(i.bumpMap.channel),normalMapUv:ie&&p(i.normalMap.channel),displacementMapUv:ae&&p(i.displacementMap.channel),emissiveMapUv:L&&p(i.emissiveMap.channel),metalnessMapUv:oe&&p(i.metalnessMap.channel),roughnessMapUv:se&&p(i.roughnessMap.channel),anisotropyMapUv:ge&&p(i.anisotropyMap.channel),clearcoatMapUv:_e&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:ve&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ye&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:be&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:R&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:xe&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Se&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:Ce&&p(i.sheenRoughnessMap.channel),specularMapUv:z&&p(i.specularMap.channel),specularColorMapUv:we&&p(i.specularColorMap.channel),specularIntensityMapUv:B&&p(i.specularIntensityMap.channel),transmissionMapUv:V&&p(i.transmissionMap.channel),thicknessMapUv:Te&&p(i.thicknessMap.channel),alphaMapUv:De&&p(i.alphaMap.channel),vertexTangents:!!_.attributes.tangent&&(ie||ce),vertexNormals:!!_.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!_.attributes.color&&_.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!_.attributes.uv&&(P||De),fog:!!g,useFog:i.fog===!0,fogExp2:!!g&&g.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||_.attributes.normal===void 0&&ie===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:_.attributes.position!==void 0,morphTargets:_.morphAttributes.position!==void 0,morphNormals:_.morphAttributes.normal!==void 0,morphColors:_.morphAttributes.color!==void 0,morphTargetsCount:w,morphTextureStride:T,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:je,decodeVideoTexture:P&&i.map.isVideoTexture===!0&&q.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:L&&i.emissiveMap.isVideoTexture===!0&&q.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:Ae&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(Ae&&i.extensions.multiDraw===!0||N)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return Ne.vertexUv1s=c.has(1),Ne.vertexUv2s=c.has(2),Ne.vertexUv3s=c.has(3),c.clear(),Ne}function h(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(g(n,t),_(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function g(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function _(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}function v(e){let t=f[e.type],n;if(t){let e=Ki[t];n=wr.clone(e.uniforms)}else n=e.uniforms;return n}function y(t,n){let r=u.get(n);return r===void 0?(r=new fs(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function b(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function x(e){s.remove(e)}function S(){s.dispose()}return{getParameters:m,getProgramCacheKey:h,getUniforms:v,acquireProgram:y,releaseProgram:b,releaseShaderCache:x,programs:l,dispose:S}}function _s(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function vs(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function ys(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function bs(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l,u){u.reversedDepth===!0&&(c=-c);let d=s(e,t,a,o,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||vs),r.length>1&&r.sort(t||ys),i.length>1&&i.sort(t||ys)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function xs(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new bs,e.set(t,[i])):n>=r.length?(i=new bs,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function Ss(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new W,color:new Zt};break;case`SpotLight`:n={position:new W,direction:new W,color:new Zt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new W,color:new Zt,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new W,skyColor:new Zt,groundColor:new Zt};break;case`RectAreaLight`:n={color:new Zt,position:new W,halfWidth:new W,halfHeight:new W}}return e[t.id]=n,n}}}function Cs(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new $t};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new $t};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new $t,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var ws=0;function Ts(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function Es(e){let t=new Ss,n=Cs(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new W);let i=new W,a=new gr,o=new gr;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(Ts);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Y.LTC_FLOAT_1,r.rectAreaLTC2=Y.LTC_FLOAT_2):(r.rectAreaLTC1=Y.LTC_HALF_1,r.rectAreaLTC2=Y.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=ws++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}}return{setup:s,setupView:c,state:r}}function Ds(e){let t=new Es(e),n=[],r=[],i=[];function a(e){u.camera=e,n.length=0,r.length=0,i.length=0}function o(e){e.isLightProbeGrid?i.push(e):n.push(e)}function s(e){r.push(e)}function c(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)}function l(e){t.setupView(n,e)}let u={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:u,setupLights:c,setupLightsView:l,pushLight:o,pushShadow:s}}function Os(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new Ds(e),t.set(n,[a])):r>=i.length?(a=new Ds(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var ks=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,As=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,js=[new W(1,0,0),new W(-1,0,0),new W(0,1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1)],Ms=[new W(0,-1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1),new W(0,-1,0),new W(0,-1,0)],Ns=new gr,Ps=new W,Fs=new W;function Is(e,t,n){let r=new kr,i=new $t,a=new $t,o=new K,s=new Bn,c=new fr,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new Jn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new $t},radius:{value:4}},vertexShader:ks,fragmentShader:As}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Cr;m.setAttribute(`position`,new Ln(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new nr(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(G(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){G(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){G(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new ir(i.x,i.y,{format:Sn,type:Mn,minFilter:In,magFilter:In,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new gn(i.x,i.y,Cn),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=rr,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Hn,d.map.depthTexture.magFilter=Hn}else l.isPointLight?(d.map=new ta(i.x),d.map.depthTexture=new en(i.x,Qt)):(d.map=new ir(i.x,i.y),d.map.depthTexture=new gn(i.x,i.y,Qt)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=rr,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=In,d.map.depthTexture.magFilter=In):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Hn,d.map.depthTexture.magFilter=Hn);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&4294967294?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Ps.setFromMatrixPosition(l.matrixWorld),e.position.copy(Ps),Fs.copy(e.position),Fs.add(js[t]),e.up.copy(Ms[t]),e.lookAt(Fs),e.updateMatrixWorld(),n.makeTranslation(-Ps.x,-Ps.y,-Ps.z),Ns.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(Ns,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new ir(i.x,i.y,{format:Sn,type:Mn}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Ls(e,t){function n(){let t=!1,n=new K,r=null,i=new K(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?oe(e.DEPTH_TEST):se(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=tr[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?oe(e.STENCIL_TEST):se(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c={},l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new Zt(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,M=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),N=!1,P=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(P=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),N=P>=2):(P=parseFloat(/^WebGL (\d)/.exec(ee)[1]),N=P>=1);let F=null,te={},ne=e.getParameter(e.SCISSOR_BOX),I=e.getParameter(e.VIEWPORT),re=new K().fromArray(ne),ie=new K().fromArray(I);function ae(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let L={};L[e.TEXTURE_2D]=ae(e.TEXTURE_2D,e.TEXTURE_2D,1),L[e.TEXTURE_CUBE_MAP]=ae(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),L[e.TEXTURE_2D_ARRAY]=ae(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),L[e.TEXTURE_3D]=ae(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),oe(e.DEPTH_TEST),o.setFunc(3),he(!1),ge(1),oe(e.CULL_FACE),pe(0);function oe(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function se(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function ce(t,n){return f[t]!==n&&(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function le(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function ue(t){return h!==t&&(e.useProgram(t),h=t,!0)}let de={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};de[103]=e.MIN,de[104]=e.MAX;let fe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function pe(t,n,r,i,a,o,s,c,l,u){if(t===0)g===!0&&(se(e.BLEND),g=!1);else if(g===!1&&(oe(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:ln(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:ln(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:ln(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:ln(`WebGLState: Invalid blending: `,t)}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}}else a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(de[n],de[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(fe[r],fe[i],fe[o],fe[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function me(t,n){t.side===2?se(e.CULL_FACE):oe(e.CULL_FACE);let r=t.side===1;n&&(r=!r),he(r),t.blending===1&&t.transparent===!1?pe(0):pe(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),ve(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?oe(e.SAMPLE_ALPHA_TO_COVERAGE):se(e.SAMPLE_ALPHA_TO_COVERAGE)}function he(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ge(t){t===0?se(e.CULL_FACE):(oe(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function _e(t){t!==k&&(N&&e.lineWidth(t),k=t)}function ve(t,n,r){t?(oe(e.POLYGON_OFFSET_FILL),(A!==n||j!==r)&&(A=n,j=r,o.getReversed()&&(n=-n,r=-r),e.polygonOffset(n,r))):se(e.POLYGON_OFFSET_FILL)}function ye(t){t?oe(e.SCISSOR_TEST):se(e.SCISSOR_TEST)}function be(t){t===void 0&&(t=e.TEXTURE0+M-1),F!==t&&(e.activeTexture(t),F=t)}function R(t,n,r){r===void 0&&(r=F===null?e.TEXTURE0+M-1:F);let i=te[r];i===void 0&&(i={type:void 0,texture:void 0},te[r]=i),(i.type!==t||i.texture!==n)&&(F!==r&&(e.activeTexture(r),F=r),e.bindTexture(t,n||L[t]),i.type=t,i.texture=n)}function xe(){let t=te[F];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function Se(){try{e.compressedTexImage2D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function Ce(){try{e.compressedTexImage3D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function z(){try{e.texSubImage2D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function we(){try{e.texSubImage3D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function B(){try{e.compressedTexSubImage2D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function V(){try{e.compressedTexSubImage3D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function Te(){try{e.texStorage2D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function Ee(){try{e.texStorage3D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function De(){try{e.texImage2D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function Oe(){try{e.texImage3D(...arguments)}catch(e){ln(`WebGLState:`,e)}}function ke(t){return d[t]===void 0?e.getParameter(t):d[t]}function Ae(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function je(t){re.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),re.copy(t))}function Me(t){ie.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ie.copy(t))}function Ne(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))}function Pe(t,n,r){let i=l.get(n).get(t);c[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),c[i]=r)}function Fe(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},F=null,te={},f={},c={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new Zt(0,0,0),T=0,E=!1,D=null,O=null,k=null,A=null,j=null,re.set(0,0,e.canvas.width,e.canvas.height),ie.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:oe,disable:se,bindFramebuffer:ce,drawBuffers:le,useProgram:ue,setBlending:pe,setMaterial:me,setFlipSided:he,setCullFace:ge,setLineWidth:_e,setPolygonOffset:ve,setScissorTest:ye,activeTexture:be,bindTexture:R,unbindTexture:xe,compressedTexImage2D:Se,compressedTexImage3D:Ce,texImage2D:De,texImage3D:Oe,pixelStorei:Ae,getParameter:ke,updateUBOMapping:Ne,uniformBlockBinding:Pe,texStorage2D:Te,texStorage3D:Ee,texSubImage2D:z,texSubImage3D:we,compressedTexSubImage2D:B,compressedTexSubImage3D:V,scissor:je,viewport:Me,reset:Fe}}function Rs(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new $t,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):rn(`canvas`)}function v(e,t,n){let r=1,i=Te(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),G(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&G(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];G(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||G(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?yr:q.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,G(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),M(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),P(e)}function j(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}function M(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&N(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function N(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function P(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let ee=0;function F(){ee=0}function te(){return ee}function ne(e){ee=e}function I(){let e=ee;return e>=i.maxTextures&&G(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),ee+=1,e}function re(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ie(t,i){let a=r.get(t);if(t.isVideoTexture&&B(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)G(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)G(`WebGLRenderer: Texture marked for update but image is incomplete`);else{me(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function ae(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?me(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))}function L(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?me(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function oe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?he(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let se={[hr]:e.REPEAT,[Tn]:e.CLAMP_TO_EDGE,[_r]:e.MIRRORED_REPEAT},ce={[Hn]:e.NEAREST,[Sr]:e.NEAREST_MIPMAP_NEAREST,[sr]:e.NEAREST_MIPMAP_LINEAR,[In]:e.LINEAR,[Gt]:e.LINEAR_MIPMAP_NEAREST,[xn]:e.LINEAR_MIPMAP_LINEAR},le={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ue(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&G(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,se[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,se[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,se[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,ce[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,ce[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,le[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function de(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=re(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&N(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function fe(e,t,n){return Math.floor(Math.floor(e/n)/t)}function pe(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=fe(n.start,r.width,4),c=fe(t.start,r.width,4);n.start<=i+1&&a===c&&fe(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function me(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=de(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=q.getPrimaries(q.workingColorSpace),r=o.colorSpace===``?null:q.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=V(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);ue(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===mn,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&pe(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=wn(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=wn(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=Te(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=Te(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function he(t,o,s){if(o.image.length!==6)return;let c=de(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=q.getPrimaries(q.workingColorSpace),r=o.colorSpace===``?null:q.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=V(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h);ue(e.TEXTURE_CUBE_MAP,o);let k;if(o.isDepthTexture){if(x=C(o.format===mn,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?G(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=Te(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ge(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),we(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,z(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function _e(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;we(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,z(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,z(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);we(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,z(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,z(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ve(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?oe(i.depthTexture,0):ie(i.depthTexture,0);let u=c.__webglTexture,d=z(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)we(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)we(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function ye(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ve(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ve(i.__webglFramebuffer[0],t,0):ve(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),_e(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),_e(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}function be(t,n,i){let a=r.get(t);n!==void 0&&ge(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&ye(t)}function R(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&we(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=z(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),_e(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),ue(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ge(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ge(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),ue(c,a),ge(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),ue(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ge(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ge(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&ye(t)}function xe(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}}let Se=[];function Ce(t){if(t.samples>0){if(we(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(Se.length=0,Se.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&Se.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,Se))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function z(e){return Math.min(i.maxSamples,e.samples)}function we(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function B(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function V(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(q.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&G(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):ln(`WebGLTextures: Unsupported texture color space:`,n)),t}function Te(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=I,this.resetTextureUnits=F,this.getTextureUnits=te,this.setTextureUnits=ne,this.setTexture2D=ie,this.setTexture2DArray=ae,this.setTexture3D=L,this.setTextureCube=oe,this.rebindTextures=be,this.setupRenderTarget=R,this.updateRenderTargetMipmap=xe,this.updateMultisampleRenderTarget=Ce,this.setupDepthRenderbuffer=ye,this.setupFrameBufferTexture=ge,this.useMultisampledRTT=we,this.dispose=j}function zs(e,t){function n(n,r=``){let i,a=q.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var Bs=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Vs=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Hs=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new cn(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new Jn({vertexShader:Bs,fragmentShader:Vs,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new nr(new lr(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Us=class extends nn{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new Hs,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new $t,C=null,w=null,T=new Yn;T.viewport=new K;let E=new Yn;E.viewport=new K;let D=[T,E],O=new Qn,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new hn,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new hn,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new hn,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,N);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,ne.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&G(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&G(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,N),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?mn:rr,a=_.stencil?Er:Qt);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new ir(d.textureWidth,d.textureHeight,{format:Dr,type:Or,depthTexture:new gn(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new ir(f.framebufferWidth,f.framebufferHeight,{format:Dr,type:Or,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),ne.setContext(r),ne.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function N(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function P(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;P(O,i);for(let e=0;e<a.length;e++)P(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),ee(e,O,i)};function ee(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=zn*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let F=null;function te(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new Yn,o.layers.enable(n),o.viewport=new K,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new cn,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}F&&F(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let ne=new Ui;ne.setAnimationLoop(te),this.setAnimationLoop=function(e){F=e},this.dispose=function(){}}},Ws=new gr,Gs=new dr;Gs.set(-1,0,0,0,1,0,0,0,1);function Ks(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,Ar(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Ws.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Gs),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function qs(e,t,n,r){let i={},a={};function o(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])}function s(e,n){let o=i[e.id];o===void 0&&(m(e),o=c(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let u=t.render.frame;a[e.id]!==u&&(l(e),a[e.id]=u)}function c(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}function l(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)u(t[n],e,n,a);else u(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function u(t,n,r,i){if(f(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=h(i,!0);d(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else d(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function d(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function f(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)p(i[n],e,n)===!0&&(t=!0);return t}return p(i,r,a)}function p(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=o[e],r=h(t,s),i=n%16,a=i%r.boundary,l=i+a;n+=a,l!==0&&16-l<r.storage&&(n+=16-l),e===0&&(c=n),n+=r.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?G(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):G(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function g(t){let n=t.target;n.removeEventListener(`dispose`,g),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}return{bind:o,update:s,dispose:_}}var Js=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Ys=null;function Xs(){return Ys===null&&(Ys=new qt(Js,16,16,Sn,Mn),Ys.name=`DFG_LUT`,Ys.minFilter=In,Ys.magFilter=In,Ys.wrapS=Tn,Ys.wrapT=Tn,Ys.generateMipmaps=!1,Ys.needsUpdate=!0),Ys}var Zs=class{constructor(e={}){let{canvas:t=bn(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=Or}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([En,Kt,ur]),g=new Set([Or,Qt,tn,Er,Tr,On]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=or;let j=0,M=0,N=null,P=-1,ee=null,F=new K,te=new K,ne=null,I=new Zt(0),re=0,ie=t.width,ae=t.height,L=1,oe=null,se=null,ce=new K(0,0,ie,ae),le=new K(0,0,ie,ae),ue=!1,de=new kr,fe=new Yt,pe=!1,me=!1,he=new gr,ge=new W,_e=new K,ve={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ye=!1;function be(){return N===null?L:1}let R=n;function xe(e,n){return t.getContext(e,n)}let Se,Ce,z,we,B,V,Te,Ee,De,Oe,ke,Ae,je,Me,Ne,Pe,Fe,Ie,Le,Re,ze,Be,Ve;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,We,!1),t.addEventListener(`webglcontextrestored`,Ge,!1),t.addEventListener(`webglcontextcreationerror`,Ke,!1),R===null){let t=`webgl2`;if(R=xe(t,e),R===null)throw xe(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}He()}catch(e){throw t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,Ke,!1),ln(`WebGLRenderer: `+e.message),e}function He(){Se=new ya(R),Se.init(),ze=new zs(R,Se),Ce=new $i(R,Se,e,ze),z=new Ls(R,Se),Ce.reversedDepthBuffer&&d&&z.buffers.depth.setReversed(!0),O=R.createFramebuffer(),k=R.createFramebuffer(),A=R.createFramebuffer(),we=new Sa(R),B=new _s,V=new Rs(R,Se,z,B,Ce,ze,we),Te=new va(T),Ee=new Wi(R),Be=new Zi(R,Ee),De=new ba(R,Ee,we,Be),Oe=new wa(R,De,Ee,Be,we),Ie=new Ca(R,Ce,V),Ne=new ea(B),ke=new Q(T,Te,Se,Ce,Be,Ne),Ae=new Ks(T,B),je=new xs,Me=new Os(Se),Fe=new Xi(T,Te,z,Oe,p,s),Pe=new Is(T,Oe,Ce),Ve=new qs(R,we,Ce,z),Le=new Qi(R,Se,we),Re=new xa(R,Se,we),we.programs=ke.programs,T.capabilities=Ce,T.extensions=Se,T.properties=B,T.renderLists=je,T.shadowMap=Pe,T.state=z,T.info=we}m!==1009&&(w=new Ea(m,t.width,t.height,o,r,i));let Ue=new Us(T,R);this.xr=Ue,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){let e=Se.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=Se.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return L},this.setPixelRatio=function(e){e!==void 0&&(L=e,this.setSize(ie,ae,!1))},this.getSize=function(e){return e.set(ie,ae)},this.setSize=function(e,n,r=!0){Ue.isPresenting?G(`WebGLRenderer: Can't change size while VR device is presenting.`):(ie=e,ae=n,t.width=Math.floor(e*L),t.height=Math.floor(n*L),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ie*L,ae*L).floor()},this.setDrawingBufferSize=function(e,n,r){ie=e,ae=n,L=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)ln(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){G(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(F)},this.getViewport=function(e){return e.copy(ce)},this.setViewport=function(e,t,n,r){e.isVector4?ce.set(e.x,e.y,e.z,e.w):ce.set(e,t,n,r),z.viewport(F.copy(ce).multiplyScalar(be()).round())},this.getScissor=function(e){return e.copy(le)},this.setScissor=function(e,t,n,r){e.isVector4?le.set(e.x,e.y,e.z,e.w):le.set(e,t,n,r),z.scissor(te.copy(le).multiplyScalar(be()).round())},this.getScissorTest=function(){return ue},this.setScissorTest=function(e){z.setScissorTest(ue=e)},this.setOpaqueSort=function(e){oe=e},this.setTransparentSort=function(e){se=e},this.getClearColor=function(e){return e.copy(Fe.getClearColor())},this.setClearColor=function(){Fe.setClearColor(...arguments)},this.getClearAlpha=function(){return Fe.getClearAlpha()},this.setClearAlpha=function(){Fe.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=Fe.getClearColor(),r=Fe.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,R.clearBufferuiv(R.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,R.clearBufferiv(R.COLOR,0,v))}else r|=R.COLOR_BUFFER_BIT}t&&(r|=R.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&R.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,We,!1),t.removeEventListener(`webglcontextrestored`,Ge,!1),t.removeEventListener(`webglcontextcreationerror`,Ke,!1),Fe.dispose(),je.dispose(),Me.dispose(),V.dispose(),B.dispose(),Te.dispose(),Oe.dispose(),De.dispose(),Be.dispose(),Ve.dispose(),ke.dispose(),Ue.dispose(),Ue.removeEventListener(`sessionstart`,$e),Ue.removeEventListener(`sessionend`,et),tt.stop()};function We(e){e.preventDefault(),Xt(`WebGLRenderer: Context Lost.`),E=!0}function Ge(){Xt(`WebGLRenderer: Context Restored.`),E=!1;let e=we.autoReset,t=Pe.enabled,n=Pe.autoUpdate,r=Pe.needsUpdate,i=Pe.type;He(),we.autoReset=e,Pe.enabled=t,Pe.autoUpdate=n,Pe.needsUpdate=r,Pe.type=i}function Ke(e){ln(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function qe(e){let t=e.target;t.removeEventListener(`dispose`,qe),Je(t)}function Je(e){Ye(e),B.remove(e)}function Ye(e){let t=B.get(e).programs;t!==void 0&&(t.forEach(function(e){ke.releaseProgram(e)}),e.isShaderMaterial&&ke.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=ve);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=ft(e,t,n,r,i);z.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=De.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Be.setup(i,r,s,n,c);let h,g=Le;if(c!==null&&(h=Ee.get(c),g=Re,g.setIndex(h)),i.isMesh)r.wireframe===!0?(z.setLineWidth(r.wireframeLinewidth*be()),g.setMode(R.LINES)):g.setMode(R.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),z.setLineWidth(e*be()),i.isLineSegments?g.setMode(R.LINES):i.isLineLoop?g.setMode(R.LINE_LOOP):g.setMode(R.LINE_STRIP)}else i.isPoints?g.setMode(R.POINTS):i.isSprite&&g.setMode(R.TRIANGLES);if(i.isBatchedMesh){if(Se.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Ee.get(c).bytesPerElement:1,o=B.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(R,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function Xe(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),pe===!0&&Ne.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,ct(e,t,r),e.side=0,e.needsUpdate=!0,ct(e,t,r),e.side=2):ct(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=Me.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),me=this.localClippingEnabled,pe=Ne.init(this.clippingPlanes,me),pe===!0&&Ne.setGlobalState(this.clippingPlanes,t),D!==null&&Pe.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];Xe(o,n,t,e),r.add(o)}else Xe(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=B.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}Se.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let Ze=null;function Qe(e){Ze&&Ze(e)}function $e(){tt.stop()}function et(){tt.start()}let tt=new Ui;tt.setAnimationLoop(Qe),typeof self<`u`&&tt.setContext(self),this.setAnimationLoop=function(e){Ze=e,Ue.setAnimationLoop(e),e===null?tt.stop():tt.start()},Ue.addEventListener(`sessionstart`,$e),Ue.addEventListener(`sessionend`,et),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){ln(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=Ue.enabled===!0&&Ue.isPresenting===!0,r=w!==null&&(N===null||n)&&w.begin(T,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Ue.enabled===!0&&Ue.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(Ue.cameraAutoUpdate===!0&&Ue.updateCamera(t),t=Ue.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,N),x=Me.get(e,C.length),x.init(t),x.state.textureUnits=V.getTextureUnits(),C.push(x),he.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?fe.setFromArrayCamera(t):de.setFromProjectionMatrix(he,Jt,t.reversedDepth),me=this.localClippingEnabled,pe=Ne.init(this.clippingPlanes,me),b=je.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,Ue.enabled===!0&&Ue.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&nt(e,t,-1/0,T.sortObjects)}nt(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(oe,se),ye=Ue.enabled===!1||Ue.isPresenting===!1||Ue.hasDepthSensing()===!1,ye&&Fe.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),pe===!0&&Ne.beginShadows();let i=x.state.shadowsArray;if(Pe.render(i,e,t),pe===!0&&Ne.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];it(n,r,e,a)}ye&&Fe.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];rt(b,e,n,n.viewport)}}else r.length>0&&it(n,r,e,t),ye&&Fe.render(e),rt(b,e,t)}N!==null&&M===0&&(V.updateMultisampleRenderTarget(N),V.updateRenderTargetMipmap(N)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),Be.resetDefaultState(),P=-1,ee=null,C.pop(),C.length>0?(x=C[C.length-1],V.setTextureUnits(x.state.textureUnits),pe===!0&&Ne.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function nt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?fe:de;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&_e.setFromMatrixPosition(e.matrixWorld).applyMatrix4(he);let i=Oe.update(e),a=e.material;a.visible&&b.push(e,i,a,n,_e.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?fe:de;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=Oe.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),_e.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),_e.copy(e.boundingSphere.center)),_e.applyMatrix4(e.matrixWorld).applyMatrix4(he)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,_e.z,s,t)}}else a.visible&&b.push(e,i,a,n,_e.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)nt(i[e],t,n,r)}function rt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),pe===!0&&Ne.setGlobalState(T.clippingPlanes,n),r&&z.viewport(F.copy(r)),i.length>0&&at(i,t,n),a.length>0&&at(a,t,n),o.length>0&&at(o,t,n),z.buffers.depth.setTest(!0),z.buffers.depth.setMask(!0),z.buffers.color.setMask(!0),z.setPolygonOffset(!1)}function it(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=Se.has(`EXT_color_buffer_half_float`)||Se.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new ir(1,1,{generateMipmaps:!0,type:e?Mn:Or,minFilter:xn,samples:Math.max(4,Ce.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:q.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||F;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(I),re=T.getClearAlpha(),re<1&&T.setClearColor(16777215,.5),T.clear(),ye&&Fe.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),pe===!0&&Ne.setGlobalState(T.clippingPlanes,r),at(e,n,r),V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a),Se.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,ot(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(I,re),d!==void 0&&(r.viewport=d),T.toneMapping=u}function at(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&ot(o,t,n,s,l,c)}}function ot(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function st(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function ct(e,t,n){t.isScene!==!0&&(t=ve);let r=B.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=ke.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=ke.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Te.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,qe),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return dt(e,s),d}else s.uniforms=ke.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=ke.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Ne.uniform),dt(e,s),r.needsLights=mt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=st(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function lt(e,t,n,r,i){let a=B.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=ct(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function ut(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=Po.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function dt(e,t){let n=B.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function ft(e,t,n,r,i){t.isScene!==!0&&(t=ve),V.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?T.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:q.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Te.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=B.get(r),b=x.state.lights;if(pe===!0&&(me===!0||e!==ee)){let t=e===ee&&r.id===P;Ne.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==Ne.numPlanes||v.numIntersection!==Ne.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===st(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?lt(r,t,i,s,h):ct(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(z.useProgram(w.program)&&(E=!0,O=!0,k=!0),r.id!==P&&(P=r.id,O=!0),E||ee!==e){z.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(R,`projectionMatrix`,e.projectionMatrix),A.setValue(R,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(R,ge.setFromMatrixPosition(e.matrixWorld)),Ce.logarithmicDepthBuffer&&A.setValue(R,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(R,`isOrthographic`,e.isOrthographicCamera===!0),ee!==e&&(ee=e,O=!0,k=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(R,`sunShadowMap`,b.state.sunShadowMap,V),b.state.directionalShadowMap.length>0&&A.setValue(R,`directionalShadowMap`,b.state.directionalShadowMap,V),b.state.spotShadowMap.length>0&&A.setValue(R,`spotShadowMap`,b.state.spotShadowMap,V),b.state.pointShadowMap.length>0&&A.setValue(R,`pointShadowMap`,b.state.pointShadowMap,V)),i.isSkinnedMesh){A.setOptional(R,i,`bindMatrix`),A.setOptional(R,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(R,`boneTexture`,e.boneTexture,V))}i.isBatchedMesh&&(A.setOptional(R,i,`batchingTexture`),A.setValue(R,`batchingTexture`,i._matricesTexture,V),A.setOptional(R,i,`batchingIdTexture`),A.setValue(R,`batchingIdTexture`,i._indirectTexture,V),A.setOptional(R,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(R,`batchingColorTexture`,i._colorsTexture,V));let M=n.morphAttributes;if((M.position!==void 0||M.normal!==void 0||M.color!==void 0)&&Ie.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(R,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=Xs()),O){if(A.setValue(R,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&pt(j,k),a&&r.fog===!0&&Ae.refreshFogUniforms(j,a),Ae.refreshMaterialUniforms(j,r,L,ae,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}Po.upload(R,ut(v),j,V)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(Po.upload(R,ut(v),j,V),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(R,`center`,i.center),A.setValue(R,`modelViewMatrix`,i.modelViewMatrix),A.setValue(R,`normalMatrix`,i.normalMatrix),A.setValue(R,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Ve.update(n,w),Ve.bind(n,w)}}return w}function pt(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function mt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=B.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),B.get(e.texture).__webglTexture=t,B.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=B.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,j=t,M=n;let r=null,i=!1,a=!1;if(e){let o=B.get(e);if(o.__useDefaultFramebuffer!==void 0){z.bindFramebuffer(R.FRAMEBUFFER,o.__webglFramebuffer),F.copy(e.viewport),te.copy(e.scissor),ne=e.scissorTest,z.viewport(F),z.scissor(te),z.setScissorTest(ne),P=-1;return}if(o.__webglFramebuffer===void 0)V.setupRenderTarget(e);else if(o.__hasExternalTextures)V.rebindTextures(e,B.get(e.texture).__webglTexture,B.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&B.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);V.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=B.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&V.useMultisampledRTT(e)===!1?B.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,F.copy(e.viewport),te.copy(e.scissor),ne=e.scissorTest}else F.copy(ce).multiplyScalar(L).floor(),te.copy(le).multiplyScalar(L).floor(),ne=ue;if(n!==0&&(r=O),z.bindFramebuffer(R.FRAMEBUFFER,r)&&z.drawBuffers(e,r),z.viewport(F),z.scissor(te),z.setScissorTest(ne),i){let r=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=B.get(e.textures[t]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=B.get(e.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,t.__webglTexture,n)}P=-1};function ht(e){let t=B.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Ce.textureFormatReadable(e.format),t.__typeReadable=Ce.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){ln(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){z.bindFramebuffer(R.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let u=ht(o);if(u.__formatReadable===!1){ln(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){ln(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&R.readPixels(t,n,r,i,ze.convert(c),ze.convert(l),a)}finally{let e=N===null?null:B.get(N).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){z.bindFramebuffer(R.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+s);let d=ht(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.bufferData(R.PIXEL_PACK_BUFFER,a.byteLength,R.STREAM_READ),R.readPixels(t,n,r,i,ze.convert(l),ze.convert(u),0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null);let p=N===null?null:B.get(N).__webglFramebuffer;z.bindFramebuffer(R.FRAMEBUFFER,p);let m=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await sn(R,m,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,f),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,a),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.deleteBuffer(f),R.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;V.setTexture2D(e,0),R.copyTexSubImage2D(R.TEXTURE_2D,n,0,0,o,s,i,a),z.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=ze.convert(t.format),_=ze.convert(t.type),v;t.isData3DTexture?(V.setTexture3D(t,0),v=R.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(V.setTexture2DArray(t,0),v=R.TEXTURE_2D_ARRAY):(V.setTexture2D(t,0),v=R.TEXTURE_2D),z.activeTexture(R.TEXTURE0),z.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,t.flipY),z.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),z.pixelStorei(R.UNPACK_ALIGNMENT,t.unpackAlignment);let y=z.getParameter(R.UNPACK_ROW_LENGTH),b=z.getParameter(R.UNPACK_IMAGE_HEIGHT),x=z.getParameter(R.UNPACK_SKIP_PIXELS),S=z.getParameter(R.UNPACK_SKIP_ROWS),C=z.getParameter(R.UNPACK_SKIP_IMAGES);z.pixelStorei(R.UNPACK_ROW_LENGTH,h.width),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,h.height),z.pixelStorei(R.UNPACK_SKIP_PIXELS,l),z.pixelStorei(R.UNPACK_SKIP_ROWS,u),z.pixelStorei(R.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=B.get(e),r=B.get(t),h=B.get(n.__renderTarget),g=B.get(r.__renderTarget);z.bindFramebuffer(R.READ_FRAMEBUFFER,h.__webglFramebuffer),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(e).__webglTexture,i,d+n),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,B.get(t).__webglTexture,a,m+n)),R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.DEPTH_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||B.has(e)){let n=B.get(e),r=B.get(t);z.bindFramebuffer(R.READ_FRAMEBUFFER,k),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,n.__webglTexture,i),T?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,r.__webglTexture,a),i===0?T?R.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):R.copyTexSubImage2D(v,a,f,p,l,u,o,s):R.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,R.COLOR_BUFFER_BIT,R.NEAREST);z.bindFramebuffer(R.READ_FRAMEBUFFER,null),z.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?R.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):R.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):R.texSubImage2D(R.TEXTURE_2D,a,f,p,o,s,g,_,h);z.pixelStorei(R.UNPACK_ROW_LENGTH,y),z.pixelStorei(R.UNPACK_IMAGE_HEIGHT,b),z.pixelStorei(R.UNPACK_SKIP_PIXELS,x),z.pixelStorei(R.UNPACK_SKIP_ROWS,S),z.pixelStorei(R.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&R.generateMipmap(v),z.unbindTexture()},this.initRenderTarget=function(e){B.get(e).__webglFramebuffer===void 0&&V.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?V.setTextureCube(e,0):e.isData3DTexture?V.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?V.setTexture2DArray(e,0):V.setTexture2D(e,0),z.unbindTexture()},this.resetState=function(){j=0,M=0,N=null,z.reset(),Be.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return Jt}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=q._getDrawingBufferColorSpace(e),t.unpackColorSpace=q._getUnpackColorSpace()}},Qs=class{same;all=new Map;constructor(e){this.same=e}get(e){return this.all.get(e)}drop(e){for(let t of e){let e=this.all.get(t.id);e&&(e===t||this.same(e,t))&&this.all.delete(t.id)}}add(e){for(let t of e)this.all.set(t.id,t)}clear(){this.all.clear()}},$s=(e,t)=>e.hash===t.hash&&e.id===t.id,ec=(e,t)=>e.cell===t.cell&&e.dir===t.dir&&e.id===t.id&&e.type===t.type&&e.owner===t.owner&&e.name===t.name,tc=24;function nc(e,t,n){let r=[],i=[],a=0,o=0;for(;a<e.length&&o<t.length;){let s=e[a],c=t[o];if(s===c||n(s,c)){a++,o++;continue}let l=1;for(;l<=tc;l++){if(o+l<t.length&&n(s,t[o+l])){for(;l-->0;)i.push(t[o++]);break}if(a+l<e.length&&n(e[a+l],c)){for(;l-->0;)r.push(e[a++]);break}}l>tc&&(r.push(e[a++]),i.push(t[o++]))}for(;a<e.length;)r.push(e[a++]);for(;o<t.length;)i.push(t[o++]);return{gone:r,come:i}}function rc(e,t,n,...r){let i=[...e].filter(e=>!t.has(e)),a=[...t].filter(t=>!e.has(t)),o=i.flatMap(e=>r.map(t=>t(e))),s=a.flatMap(e=>r.map(t=>t(e)));if(i.length===e.size)n.clear();else{o.length===s.length&&o.forEach((e,t)=>({gone:o[t],come:s[t]}=nc(e,s[t],n.same)));for(let e of o)n.drop(e)}for(let e of s)n.add(e)}function ic(e){let t=e.anchors instanceof Map?t=>e.anchors.get(t):t=>e.anchors[t],n=new Qs(ec),r=new Qs(ec),i=new Qs($s),a=new Qs($s),o=new Set,s=new Set,c=e=>{rc(s,e,r,e=>e.sockets),rc(s,e,a,e=>e.props),rc(s,e,i,e=>e.props,e=>e.actors),s=e},l=(e,t)=>{let r=new Set(k(e));rc(o,r,n,e=>e.sockets),o=r,c(new Set(t?D(t,e).map(e=>e.dressing):[]))};l(e.shape,e.dressing);let u=new Map,d=new Map,f=new Set,p=new Set,m=i=>{let o=u.get(i);if(o!==void 0)return o;let s=r.get(i)??n.get(i),c=null;if(s&&!f.has(i)){f.add(i);let n=t(i);if(n)c=Array.from(n);else{let t=s.owner===void 0?void 0:a.get(s.owner);if(t){let n=h(t.id),r=n?e.propOutput?.(t,n.span)?.anchors?.[s.name??s.type]:void 0;n&&r&&(c=Ce(n.frame,r))}c??=xe(s)}f.delete(i)}return u.set(i,c),c},h=e=>{let t=d.get(e);if(t!==void 0)return t;let n=i.get(e),r=null;return n&&n.at&&!p.has(e)&&(p.add(e),r=_e(n.at,m),p.delete(e)),d.set(e,r),r},g=(e,t)=>{for(let t of e)u.delete(t);for(let e of t)d.delete(e)};return{socket:m,item:h,forget:g,change:(e,t)=>{let n=new Set(s);for(let e of t)n.delete(e);for(let t of e)n.add(t);c(n);for(let n of[...t,...e])g(n.sockets.map(e=>e.id),[...n.props,...n.actors].map(e=>e.id))},again:(e,t)=>{l(e,t),u.clear(),d.clear()}}}var ac=6;function oc(e){let t=e.getExtension(`EXT_disjoint_timer_query_webgl2`);if(!t)return null;let n=[],r=[],i=0;return{begin(){if(i++%ac||n.length>3)return!1;let a=r.pop()??e.createQuery();return a?(e.beginQuery(t.TIME_ELAPSED_EXT,a),n.push(a),!0):!1},end(){e.endQuery(t.TIME_ELAPSED_EXT)},take(i){for(;n.length&&e.getQueryParameter(n[0],e.QUERY_RESULT_AVAILABLE);){let a=n.shift(),o=e.getQueryParameter(a,e.QUERY_RESULT)/1e6;o>0&&o<1e3&&!e.getParameter(t.GPU_DISJOINT_EXT)&&i(o),r.push(a)}}}}function sc(e,t=!1){let n=Math.max(1,Math.min(3,e||1));if(t)return cc(n);if(n<1.5)return[{pixelRatio:n,superSample:2,halfInk:!1},{pixelRatio:n,superSample:1.5,halfInk:!1},{pixelRatio:n,superSample:1,halfInk:!1},{pixelRatio:n,superSample:1,halfInk:!0},{pixelRatio:n*.75,superSample:1,halfInk:!1,rough:!0},{pixelRatio:n*.5,superSample:1,halfInk:!1,rough:!0}];let r=[{pixelRatio:n,superSample:1,halfInk:!1}];for(let e of[2.5,2])e<n-.25&&r.push({pixelRatio:e,superSample:1,halfInk:!1});let i=Math.min(n,2);r.push({pixelRatio:i,superSample:1,halfInk:!0}),i>1.5&&r.push({pixelRatio:1.5,superSample:1,halfInk:!0});for(let e of[1,.7])r.push({pixelRatio:e,superSample:1,halfInk:!1,rough:!0});return r}function cc(e){let t=e=>({pixelRatio:e,superSample:1,halfInk:!1,rough:!0});return e<1.5?[...[2,1.5,1.25,1].map(t=>({pixelRatio:e,superSample:t,halfInk:!1})),{pixelRatio:e,superSample:1,halfInk:!0},t(e*.75),t(e*.5)]:[...[e,...[2.5,2,1.75,1.5].filter(t=>t<e-.2)].map(e=>({pixelRatio:e,superSample:1,halfInk:!1})),{pixelRatio:1.5,superSample:1,halfInk:!0},t(1),t(.7)]}function lc(e,t,n){let r=e[0],i=e[1];if(!r||!i||r.superSample<=1||i.superSample>=r.superSample)return 0;let a=r.pixelRatio*r.superSample;return+(t*a*n*a>1e7)}var uc=/swiftshader|llvmpipe|softpipe|basic render|software/i,dc=/intel.*\bu?hd graphics|intel.*\bgma\b|mali-(4|t|g31|g5[127]\b|g68)|adreno[^0-9]*([2-5]\d\d|6[01]\d)\b|powervr|videocore|radeon.*\br[2-5]\b/i;function fc(e,t){if(uc.test(t.gpu))return e.length-1;if(!dc.test(t.gpu)&&!(t.memory!==void 0&&t.memory<=2))return 0;let n=e.findIndex(e=>e.superSample===1&&e.pixelRatio<=2);return Math.max(0,n)}function pc(e){return Math.max(0,e.findIndex(e=>e.superSample===1&&e.pixelRatio<=2))}var $={window:2e3,settle:1500,pause:250,slowMedian:21,slowShare:.1,longFrame:34,longRatio:1.6,verySlow:30,crawl:50,stall:100,clear:.6,heldClear:.75,heldRoom:.3,heldSoft:.55,roughAt:36,worth:.85,worthLong:.5,ownPace:1.2,fewest:5,busySlow:60,fastMedian:17.5,fastP90:20,fastShare:.08,trial:12e3,slowWindows:2,fastWindows:5,spareWindows:15,backoff:3e4,waitForMotion:3e3};function mc(e){let t=t=>e[Math.floor((e.length-1)*t)]??0;return t(.05)>=.9*t(.5)&&t(.95)<=1.1*t(.5)}function hc(e){return e!==void 0&&(e.rough===!0||e.halfInk&&e.pixelRatio<1.5)}function gc(e){return e!==void 0&&!e.halfInk&&!e.rough&&(e.pixelRatio>=1.5||e.superSample>=1.25)}function _c(e,t=0,n=()=>!1,r={}){let i=r.sharpest??0,a=Math.max(i,Math.min(e-1,t)),o=0,s=$.settle,c=[],l=[],u=0,d=0,f=0,p=null,m=0,h=$.backoff,g=!1,_=null,v=null,y=null,b=null,x=t>0,S=e=>[...e].sort((e,t)=>e-t)[e.length>>1]??0,C=e=>{let t={verdict:`ok`,median:0,long:0};if(c.length<$.fewest){let e=S(l);return l.length>=$.fewest&&e>$.busySlow?{verdict:`slow`,median:e,long:0}:t}let r=(c.filter(e=>e>$.pause).length*2>=c.length?[...c]:c.filter(e=>e<=$.pause)).sort((e,t)=>e-t);if(r.length<$.fewest)return t;let i=r[r.length>>1],o=r[Math.floor(r.length*.9)];if(y&&i<=y.median*$.ownPace){let e=r.filter(e=>e>y.median*$.longRatio).length/r.length;if(e<=Math.max($.slowShare,y.long*1.5))return{verdict:`fast`,median:i,long:e}}let s=Math.min($.longFrame,i*$.longRatio),u=r.filter(e=>e>s).length/r.length;return e>0&&i>$.slowMedian&&e<=$.heldClear*i&&mc(r)?{verdict:e<=(n(a)?$.heldSoft:$.heldRoom)*i?`fast`:`ok`,median:i,long:u}:e>0&&e<=$.clear*i&&(i>$.slowMedian||u>=$.slowShare)?{...t,median:i,long:u}:i>$.slowMedian||u>=$.slowShare?{verdict:`slow`,median:i,long:u}:{verdict:i<=$.fastMedian&&o<=$.fastP90&&u<=$.fastShare?`fast`:`ok`,median:i,long:u}},w=t=>{let r=t>$.stall?e-1:Math.min(e-1,a+(t>$.crawl?2:1));if(t<=$.roughAt)for(;r>a&&n(r);)r--;return r},T=e=>v?v.median>$.slowMedian?e.median<=v.median*$.worth:e.median<=v.median*1.1&&e.long<=v.long*$.worthLong:!0;return{get level(){return a},frame(e,t,S=!1,E=0,D=!1,O=0){if(o+=Math.min(e,$.window/2),_){if(_.up&&r.calmUp!==void 0?D||o-_.since>=r.calmUp:t||_.now||o-_.since>=$.waitForMotion){let{to:e,up:t}=_;return t&&(p={from:a,until:o+$.settle+$.trial}),g=t,_=null,a=e,s=o+$.settle,c=[],l=[],u=o,e}return null}if(o<s)return u=o,null;if(S?l.push(Math.max(0,e-E)):c.push(e),o-u<$.window||c.length+l.length<$.fewest)return null;let k=C(O),{verdict:A,median:j}=k,M=A===`slow`&&j>$.verySlow;if(c=[],l=[],u=o,A===`slow`){if(f=0,d++,p&&o<=p.until)return n(p.from)&&j<=$.roughAt?(p=null,null):(_={to:p.from,since:o,up:!1},p=null,y=null,m=o+h,h*=2,d=0,null);let e=w(j);if(r.roughWindows!==void 0&&d<r.roughWindows)for(;e>a&&n(e);)e--;return(j>$.crawl?d>=2:d>=$.slowWindows||M)&&(e>a?(x=!1,v??={from:a,median:j,long:k.long},_={to:e,since:o,up:!1,now:j>$.crawl},d=0,g&&(m=o+h,h*=2)):v?(T(k)||(y={median:Math.max(j,v.median),long:Math.max(k.long,v.long)},v.from<a&&(_={to:v.from,since:o,up:!0})),v=null,d=0):x&&(x=!1,y={median:j,long:k.long},d=0)),null}y&&j>0&&j<y.median*.7&&(y=null),v&&A!==`ok`&&(j>0&&a>v.from&&v.median>$.crawl&&(b=v.from),v=null),d=0,p&&o>p.until&&(p=null);let N=r.climbFromRough===!0&&n(a)&&A===`ok`;if(A===`fast`||N){let e=r.spare!==void 0&&!n(a)&&a>i;if(e&&!r.spare(a,b!==null&&b<a?b:a-1,O))return f=0,null;f++;let t=e?$.spareWindows:n(a)&&r.climbWindows!==void 0?r.climbWindows:$.fastWindows;f>=t&&a>i&&o>=m&&(_={to:b!==null&&b<a?b:a-1,since:o,up:!0},b=null,f=0)}else f=0;return null}}}function vc(e,t){let n=new Set(t);return[...new Set([...e,...t])].filter(e=>n.has(e))}function yc(e,t){if(e===t)return!0;if(e.length!==t.length)return!1;for(let n=0;n<e.length;n++)if(e[n]!==t[n])return!1;return!0}function bc(e,t){let n=Object.keys(e);if(n.length!==Object.keys(t).length)return!1;for(let r of n){let n=t[r];if(!n||!yc(e[r],n))return!1}return!0}function xc(e,t,n,r=()=>performance.now()){let i=r();for(let a=0;a<e.length;a++)if(t(e[a]),r()-i>=n)return e.slice(a+1);return[]}function Sc(e,t,n,r=()=>performance.now()){let i=r();for(let a=0;a<e.length;a++){if(!t(e[a],i+n))return e.slice(a);if(r()-i>=n)return e.slice(a+1)}return[]}var Cc=e=>{let t=Math.min(1,Math.max(0,e));return t*t*(3-2*t)};function wc(e,t){let n=e.weights,r=n.winter*Cc((e.cold-.6)/.3),i=n.winter*M.frostMix*(1-.5*t.cover),a={on:!1,season:[n.spring,n.summer,n.autumn,n.winter],trees:[e.turn,e.bare,e.blossom,e.cold],snow:[t.cover,t.thaw,t.snow,r],wet:[t.wet,t.rain,t.cloud,i],fog:t.fog,flash:t.flash};return a.on=n.summer<1||e.turn>0||e.bare>0||e.blossom>0||[...a.snow,...a.wet,a.fog,a.flash].some(e=>e>0),a}var Tc=(e,t)=>typeof t==`number`?[e[0]*t,e[1]*t,e[2]*t]:[e[0]*t[0],e[1]*t[1],e[2]*t[2]],Ec=(e,t,n)=>e+(t-e)*n,Dc=(e,t,n)=>[Ec(e[0],t[0],n),Ec(e[1],t[1],n),Ec(e[2],t[2],n)];function Oc(e,t){if(!t.on)return e;let[n,,r,i]=t.season,[a,o,s]=t.wet,c=Tc(e.tint,Dc([1,1,1],[.965,.985,1.03],i));c=Tc(c,Dc([1,1,1],[1.025,1,.945],r)),c=Tc(c,1-.07*s-.06*o);let l=Tc(e.shade,Dc([1,1,1],[.96,.98,1.04],i)),u=e.sat*(1+.05*n-.1*i-.28*s),d=e.chroma*(1+.07*r),f=e.cast*(1-.75*s),p=Dc(e.lift,[e.lift[0]+.035,e.lift[1]+.035,e.lift[2]+.045],s*.6+a*.1),m=t.flash;return{...e,tint:Dc(c,[1.25,1.25,1.32],m*.6),shade:Dc(l,[1.1,1.1,1.2],m*.6),lift:Dc(p,[.12,.12,.16],m),sat:u,chroma:d,cast:f}}function kc(e){let t=e=>{let[t,n,r]=B(e);return[t/255,n/255,r/255]},n=t(_.paper);if(!e.on)return n;let[,,r,i]=e.season;return n=Dc(n,t(M.paperAutumn),r),n=Dc(n,t(M.paperWinter),i),Dc(n,t(M.paperGrey),Math.min(1,e.wet[2]*.6+e.wet[1]*.4))}var Ac=65535,jc=1536,Mc=32,Nc=class{capacity=0;count=0;garbage=0;position=new Float32Array;normal=new Int8Array;color=new Uint8Array;ink=new Uint16Array;slot=new Uint16Array;entries=new Map;generation=0;min=[1/0,1/0,1/0];max=[-1/0,-1/0,-1/0];beamEntries=0;solidEntries=0;edits=0;slotted=0;changes=null;reuse=!1;holes=[];woke=null;order=null;flat={n:0,ball:new Float64Array,what:new Int32Array};flatIs=!1;dirty=[];slotDirty=[];cardPlans=!1;plan=[];planned=!1;put(e,t,n,r){let i=n.position.length/3,[a,o]=this.admit(e,i,r),s=Lc(this,a,n,o),{min:c,max:l}=Pc(n.position);return this.enter(e,t,a,i,o,s,c,l)}putPacked(e,t,n,r){let i=n.count,[a,o]=this.admit(e,i,r);return this.position.set(n.position,a*3),this.normal.set(n.normal,a*4),this.color.set(n.color,a*4),this.ink.set(n.ink,a*2),this.slot.fill(o,a,a+i),this.enter(e,t,a,i,o,n.mist,n.min,n.max)}admit(e,t,n){let r=this.entries.get(e),i=n??r?.slot??0;this.edits++,this.woke?.(),r&&(this.retire(r),r.slot!==0&&this.slotted--,this.entries.delete(e),this.unlist(r),this.flatIs=!1);let a=this.takeHole(t);return a>=0?[a,i]:(this.reserve(t),[this.count,i])}takeHole(e){let t=-1,n=1/0;for(let r=0;e>0&&r<this.holes.length;r++){let i=this.holes[r][1]-this.holes[r][0];i<e||i>=n||(t=r,n=i)}if(t<0)return-1;let r=this.holes[t],i=r[0];return r[0]+=e,r[0]===r[1]&&this.holes.splice(t,1),i}addHole(e,t){let n=this.holes,r=n.length;for(;r>0&&n[r-1][0]>e;)r--;let i=r>0&&n[r-1][1]===e?n[r-1]:null,a=r<n.length&&n[r][0]===t?n[r]:null;i&&a?(i[1]=a[1],n.splice(r,1)):i?i[1]=t:a?a[0]=e:n.splice(r,0,[e,t]);let o=n.at(-1);o[1]===this.count&&(n.pop(),this.count=o[0],this.garbage-=o[1]-o[0])}enter(e,t,n,r,i,a,o,s){let c=a>0,l=a<r;n===this.count?this.count+=r:this.garbage-=r;let u={key:e,hash:t,offset:n,count:r,slot:i,beams:c,solid:l,x:0,y:0,z:0,r:0};return this.entries.set(e,u),this.order?.splice(this.placeOf(n),0,u),this.flatIs=!1,i!==0&&this.slotted++,c&&this.beamEntries++,l&&this.solidEntries++,r>0&&(this.mark(this.dirty,n,n+r),this.mark(this.slotDirty,n,n+r),this.growTo(u,o,s)),u}growTo(e,t,n){let{min:r,max:i}=this;for(let e=0;e<3;e++)t[e]<r[e]&&(r[e]=t[e]),n[e]>i[e]&&(i[e]=n[e]);e.x=(t[0]+n[0])/2,e.y=(t[1]+n[1])/2,e.z=(t[2]+n[2])/2,e.r=Math.hypot(n[0]-t[0],n[1]-t[1],n[2]-t[2])/2,this.note(e)}note(e){e.count>0&&this.changes?.push({slot:e.slot,x:e.x,y:e.y,z:e.z,r:e.r})}placeOf(e){let t=this.order,n=0,r=t.length;for(;n<r;){let i=n+r>>1;t[i].offset<e?n=i+1:r=i}return n}unlist(e){if(!this.order)return;let t=this.placeOf(e.offset);for(;t<this.order.length&&this.order[t]!==e;)t++;this.order.splice(t,1)}inOrder(){return this.order??=[...this.entries.values()].sort((e,t)=>e.offset-t.offset)}laid(){let e=this.flat;if(this.flatIs)return e;let t=this.inOrder();if(e.what.length<t.length*4){let n=Math.ceil(t.length*1.25)*4;e.ball=new Float64Array(n),e.what=new Int32Array(n)}let n=0;for(let r of t){if(r.count===0)continue;let t=4*n++;e.ball[t]=r.x,e.ball[t+1]=r.y,e.ball[t+2]=r.z,e.ball[t+3]=r.r,e.what[t]=r.offset,e.what[t+1]=r.count,e.what[t+2]=r.slot,e.what[t+3]=+!!r.solid|(r.beams?2:0)}return e.n=n,this.flatIs=!0,e}remove(e){let t=this.entries.get(e);return t?(this.edits++,this.retire(t),t.slot!==0&&this.slotted--,this.entries.delete(e),this.unlist(t),this.flatIs=!1,this.maybeCompact(),!0):!1}setSlot(e,t){e.slot!==t&&(this.edits++,this.entries.get(e.key)===e&&(this.slotted+=(t===0?0:1)-(e.slot===0?0:1)),this.note(e),e.slot=t,this.flatIs=!1,this.note(e),this.slot.fill(t,e.offset,e.offset+e.count),this.mark(this.slotDirty,e.offset,e.offset+e.count))}hasDirty(){return this.dirty.length>0||this.slotDirty.length>0}takeDirty(){let e={data:this.dirty,slots:this.slotDirty};return this.dirty=[],this.slotDirty=[],this.plan=[],this.planned=!1,e}compact(){if(this.garbage===0)return;this.flatIs=!1,this.holes=[];let e=[...this.entries.values()].sort((e,t)=>e.offset-t.offset),t=0,n=-1,r=[];for(let i of e){if(i.offset!==t){n<0&&(n=t),this.position.copyWithin(t*3,i.offset*3,(i.offset+i.count)*3),this.normal.copyWithin(t*4,i.offset*4,(i.offset+i.count)*4),this.color.copyWithin(t*4,i.offset*4,(i.offset+i.count)*4),this.ink.copyWithin(t*2,i.offset*2,(i.offset+i.count)*2),this.slot.copyWithin(t,i.offset,i.offset+i.count);let e=r.length;e>0&&r[e-3]+r[e-1]===i.offset&&r[e-2]+r[e-1]===t?r[e-1]+=i.count:i.count>0&&r.push(i.offset,t,i.count),i.offset=t}t+=i.count}let i=this.count;if(this.count=t,this.garbage=0,this.planMoves(r,n,i))return;let a=n>=0?n:t,o=e=>{let r=e.filter(e=>e[0]<a).map(e=>[e[0],Math.min(e[1],a)]);return n>=0&&n<t&&r.push([n,t]),r};this.dirty=o(this.dirty),this.slotDirty=o(this.slotDirty)}planMoves(e,t,n){let r=this.plan,i=r!==null&&(!this.planned||r.length===3&&r[0]===0&&r[1]===0);if(!this.cardPlans||!i||t<0)return!1;let a=this.planned?r[2]:n,o=[0,0,Math.min(t,a)];for(let t=0;t<e.length;t+=3){let n=Math.min(e[t+2],a-e[t]);n>0&&o.push(e[t],e[t+1],n)}this.plan=o,this.planned=!0;let s=n=>{let r=[];for(let i of n){i[0]<t&&r.push([i[0],Math.min(i[1],t)]);for(let t=0;t<e.length;t+=3){let n=Math.max(i[0],e[t]),a=Math.min(i[1],e[t]+e[t+2]);a>n&&r.push([n-e[t]+e[t+1],a-e[t]+e[t+1]])}}let i=[];for(let e of r)this.mark(i,e[0],e[1]);return i};return this.dirty=s(this.dirty),this.slotDirty=s(this.slotDirty),!0}keepPlace(){this.plan&&!this.planned&&(this.plan=[0,0,this.count]),this.planned=!0}clear(){if(this.changes)for(let e of this.entries.values())this.note(e);this.entries.clear(),this.order=null,this.flatIs=!1,this.slotted=0,this.holes=[],this.count=0,this.garbage=0,this.beamEntries=0,this.solidEntries=0,this.dirty=[],this.slotDirty=[],this.min.fill(1/0),this.max.fill(-1/0)}fit(e=.1){this.compact();let t=this.capacity-this.count;if(t<=1536||t<=this.count*e)return;let n=this.count,r=(e,t)=>e.slice(0,n*t);this.position=r(this.position,3),this.normal=r(this.normal,4),this.color=r(this.color,4),this.ink=r(this.ink,2),this.slot=r(this.slot,1),this.capacity=n,this.generation++,this.keepPlace()}*fitSteps(e=.1,t=131072){let n=this.edits,r=this.generation,i=this.count-this.garbage,a=()=>this.edits!==n||this.generation!==r||this.count-this.garbage!==i,o=this.capacity-i;if(o<=1536||o<=i*e)return!1;let s=[...this.entries.values()].sort((e,t)=>e.offset-t.offset),c=[],l=0;for(let e of s)c.push(l),l+=e.count;let u=function*(e,n){let r=new e.constructor(i*n),o=0;for(let i=0;i<s.length;i++){let l=s[i];for(let s=0;s<l.count;){let u=Math.min(l.count-s,Math.max(1,t-o));if(r.set(e.subarray((l.offset+s)*n,(l.offset+s+u)*n),(c[i]+s)*n),s+=u,o+=u,o>=t&&(o=0,yield,a()))return r}}return yield,r},d=yield*u(this.position,3);if(a())return!1;let f=yield*u(this.normal,4);if(a())return!1;let p=yield*u(this.color,4);if(a())return!1;let m=yield*u(this.ink,2);if(a())return!1;let h=yield*u(this.slot,1);if(a())return!1;let g=[],_=-1;s.forEach((e,t)=>{let n=c[t],r=g.length;e.offset!==n&&(_<0&&(_=n),r>0&&g[r-3]+g[r-1]===e.offset&&g[r-2]+g[r-1]===n?g[r-1]+=e.count:e.count>0&&g.push(e.offset,n,e.count)),e.offset=n}),this.flatIs=!1;let v=this.count;return this.position=d,this.normal=f,this.color=p,this.ink=m,this.slot=h,this.count=l,this.garbage=0,this.holes=[],this.capacity=l,this.generation++,_<0?this.keepPlace():this.planMoves(g,_,v)||(this.dirty=[],this.slotDirty=[],this.plan=null,this.planned=!0),!0}release(){this.clear(),this.position=new Float32Array,this.normal=new Int8Array,this.color=new Uint8Array,this.ink=new Uint16Array,this.slot=new Uint16Array,this.capacity=0,this.generation++,this.plan=null,this.planned=!0}retire(e){this.note(e),e.count>0&&(this.position.fill(0,e.offset*3,(e.offset+e.count)*3),this.mark(this.dirty,e.offset,e.offset+e.count),this.garbage+=e.count,this.reuse&&this.addHole(e.offset,e.offset+e.count)),e.beams&&this.beamEntries--,e.solid&&this.solidEntries--}maybeCompact(){this.garbage>4096&&this.garbage>this.count*.4&&this.compact()}reserve(e){if(this.count+e<=this.capacity){this.maybeCompact();return}if((!this.reuse||this.garbage>this.count*.25)&&this.compact(),this.count+e<=this.capacity)return;let t=Math.max(jc,Math.ceil((this.count+e)*1.5)),n=(e,n)=>{let r=new e.constructor(t*n);return r.set(e.subarray(0,this.count*n)),r};this.position=n(this.position,3),this.normal=n(this.normal,4),this.color=n(this.color,4),this.ink=n(this.ink,2),this.slot=n(this.slot,1),this.capacity=t,this.generation++,this.keepPlace()}mark(e,t,n){for(let r of e)if(t<=r[1]&&n>=r[0]){r[0]=Math.min(r[0],t),r[1]=Math.max(r[1],n);return}if(e.push([t,n]),e.length<=Mc)return;e.sort((e,t)=>e[0]-t[0]);let r=1,i=1/0;for(let t=1;t<e.length;t++){let n=e[t][0]-e[t-1][1];n<i&&(r=t,i=n)}e[r-1][1]=Math.max(e[r-1][1],e[r][1]),e.splice(r,1)}};function Pc(e){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let s=0;s<e.length;s+=3){let c=e[s],l=e[s+1],u=e[s+2];c<t&&(t=c),c>i&&(i=c),l<n&&(n=l),l>a&&(a=l),u<r&&(r=u),u>o&&(o=u)}return{min:[t,n,r],max:[i,a,o]}}function Fc(e){return e.pattern.some(Ic)}var Ic=e=>(e&127)===R.beam||(e&127)==28;function Lc(e,t,n,r){let i=n.position.length/3;e.position.set(n.position,t*3);let a=Rc(e,t,n,0,i);return e.slot.fill(r,t,t+i),a}function Rc(e,t,n,r,i){let{normal:a,color:o,ink:s}=e,c=n.normal,l=n.color,u=n.pattern,d=n.inkId,f=n.edge,p=n.sway,m=0;for(let e=r;e<i;e++){let n=(t+e)*4;a[n]=Math.round(c[e*3]*127),a[n+1]=Math.round(c[e*3+1]*127),a[n+2]=Math.round(c[e*3+2]*127),a[n+3]=Math.round(p[e]*127),o[n]=l[e*3],o[n+1]=l[e*3+1],o[n+2]=l[e*3+2];let r=u[e];o[n+3]=r,Ic(r)&&m++;let i=(t+e)*2;s[i]=d[e];let h=f[e]*256;s[i+1]=h>=Ac?Ac:h<=0?0:Math.round(h)}return m}function zc({count:e,normal:t,color:n,ink:r}){let i={normal:new Float32Array(e*3),color:new Uint8Array(e*3),pattern:new Uint8Array(e),inkId:new Uint16Array(e),edge:new Float32Array(e),sway:new Float32Array(e)};for(let a=0;a<e;a++){for(let e=0;e<3;e++)i.normal[a*3+e]=t[a*4+e]/127,i.color[a*3+e]=n[a*4+e];i.sway[a]=t[a*4+3]/127,i.pattern[a]=n[a*4+3],i.inkId[a]=r[a*2],i.edge[a]=r[a*2+1]/256}return i}var Bc=32768;function*Vc(e,t=Bc){let n=e.position.length/3,r={count:n,position:e.position,normal:new Int8Array(n*4),color:new Uint8Array(n*4),ink:new Uint16Array(n*2),mist:0,min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]};for(let i=0;i<n;i+=t){let a=Math.min(n,i+t);r.mist+=Rc(r,0,e,i,a);let o=e.position,{min:s,max:c}=r;for(let e=i*3;e<a*3;e+=3){let t=o[e],n=o[e+1],r=o[e+2];t<s[0]&&(s[0]=t),t>c[0]&&(c[0]=t),n<s[1]&&(s[1]=n),n>c[1]&&(c[1]=n),r<s[2]&&(s[2]=r),r>c[2]&&(c[2]=r)}a<n&&(yield)}return r}var Hc=16;function Uc(e,t=new Float64Array(16)){for(let n=0;n<4;n++){let r=n>>1,i=n&1?-1:1,a=e[3]+i*e[r],o=e[7]+i*e[r+4],s=e[11]+i*e[r+8],c=e[15]+i*e[r+12],l=Math.hypot(a,o,s)||1;t[n*4]=a/l,t[n*4+1]=o/l,t[n*4+2]=s/l,t[n*4+3]=c/l}return t}var Wc=(e,t,n,r)=>Math.min(e[0]*t+e[1]*n+e[2]*r+e[3],e[4]*t+e[5]*n+e[6]*r+e[7],e[8]*t+e[9]*n+e[10]*r+e[11],e[12]*t+e[13]*n+e[14]*r+e[15]),Gc=class{starts=new Int32Array(16);counts=new Int32Array(16);n=0;total=0;clear(){this.n=0,this.total=0}add(e,t){let n=this.n;if(n>0){let r=this.starts[n-1]+this.counts[n-1];if(e-r<=768){this.total+=e+t-r,this.counts[n-1]=e+t-this.starts[n-1];return}}if(n===this.starts.length){let e=e=>{let t=new Int32Array(e.length*2);return t.set(e),t};this.starts=e(this.starts),this.counts=e(this.counts)}this.starts[n]=e,this.counts[n]=t,this.n=n+1,this.total+=t}},Kc=()=>({solid:new Gc,beams:new Gc,cut:new Gc});function qc(e,t,n){if(e.slot===0)return n[0]=e.x,n[1]=e.y,n[2]=e.z,n[3]=e.r,!0;let r=e.slot*Hc,{x:i,y:a,z:o}=e,s=t[r],c=t[r+1],l=t[r+2],u=t[r+4],d=t[r+5],f=t[r+6],p=t[r+8],m=t[r+9],h=t[r+10],g=s*s+u*u+p*p,_=c*c+d*d+m*m,v=l*l+f*f+h*h,y=g+_+v;if(y===0)return!1;n[0]=s*i+c*a+l*o+t[r+3],n[1]=u*i+d*a+f*o+t[r+7],n[2]=p*i+m*a+h*o+t[r+11];let b=Math.max(g,_,v);return n[3]=e.r*(3*b-y<.001*y?Math.sqrt(b)*1.001:Math.sqrt(y)),!0}function Jc(e,t,n,r,i){let{solid:a,beams:o,cut:s}=i;a.clear(),o.clear(),s.clear();let{n:c,ball:l,what:u}=e.laid(),d=t[0],f=t[1],p=t[2],m=t[3]+r,h=t[4],g=t[5],_=t[6],v=t[7]+r,y=t[8],b=t[9],x=t[10],S=t[11]+r,C=t[12],w=t[13],T=t[14],E=t[15]+r;for(let e=0;e<4*c;e+=4){let t=l[e],r=l[e+1],i=l[e+2],c=l[e+3],D=u[e+2],O=D*Hc;if(D!==0){let e=n[O],a=n[O+1],o=n[O+2],s=n[O+4],l=n[O+5],u=n[O+6],d=n[O+8],f=n[O+9],p=n[O+10],m=e*e+s*s+d*d,h=a*a+l*l+f*f,g=o*o+u*u+p*p,_=m+h+g;if(_===0)continue;let v=t,y=r,b=i;t=e*v+a*y+o*b+n[O+3],r=s*v+l*y+u*b+n[O+7],i=d*v+f*y+p*b+n[O+11];let x=m>h?m>g?m:g:h>g?h:g;c*=3*x-_<.001*_?Math.sqrt(x)*1.001:Math.sqrt(_)}if(d*t+f*r+p*i+m<-c||h*t+g*r+_*i+v<-c||y*t+b*r+x*i+S<-c||C*t+w*r+T*i+E<-c)continue;let k=u[e],A=u[e+1],j=u[e+3];j&1&&a.add(k,A),j&2&&o.add(k,A),D>0&&n[O+15]<-1.5&&s.add(k,A)}}function Yc(e,t,n,r,i){return Wc(e,t,n,r)>=i}var Xc=class{x0;z0;size;all=!0;n;at;cells=[];constructor(e,t,n){this.x0=e,this.z0=t,this.size=n,this.n=Math.ceil(n/8),this.at=new Uint8Array(this.n*this.n)}mark(e,t,n,r){if(this.all||!(n>=e&&r>=t))return;let i=this.n,a=Math.floor((e-this.x0)/8),o=Math.floor((t-this.z0)/8),s=Math.floor((n-this.x0)/8),c=Math.floor((r-this.z0)/8);if(!(s<0||c<0||a>=i||o>=i))for(let e=Math.max(0,o);e<=Math.min(i-1,c);e++)for(let t=Math.max(0,a);t<=Math.min(i-1,s);t++){let n=e*i+t;this.at[n]||(this.at[n]=1,this.cells.push(n))}}markBall(e,t,n){this.mark(e-n,t-n,e+n,t+n)}get clean(){return!this.all&&this.cells.length===0}take(){let{n:e,at:t,cells:n}=this;if(this.all){this.all=!1;for(let e of n)t[e]=0;return this.cells=[],null}let r=[],i=[];for(let a of n){if(t[a]!==1)continue;let n=e,o=e,s=0,c=0;for(t[a]=2,i.push(a);i.length>0;){let r=i.pop(),a=r%e,l=(r-a)/e;a<n&&(n=a),a>=s&&(s=a+1),l<o&&(o=l),l>=c&&(c=l+1);for(let n=-1;n<=1;n++)for(let r=-1;r<=1;r++){let o=a+r,s=l+n;o<0||s<0||o>=e||s>=e||t[s*e+o]!==1||(t[s*e+o]=2,i.push(s*e+o))}}r.push([n,o,s,c])}for(let e of n)t[e]=0;this.cells=[];let a=e=>(e[2]-e[0])*(e[3]-e[1])*8*8,o=(e,t)=>[Math.min(e[0],t[0]),Math.min(e[1],t[1]),Math.max(e[2],t[2]),Math.max(e[3],t[3])];for(;;){let e=1/0,t=-1,n=-1;for(let i=0;i<r.length;i++)for(let s=i+1;s<r.length;s++){let c=a(o(r[i],r[s]))-a(r[i])-a(r[s]);c<e&&([e,t,n]=[c,i,s])}if(t<0||e>1024&&r.length<=4)break;r[t]=o(r[t],r[n]),r.splice(n,1)}return r.reduce((e,t)=>e+a(t),0)>.4*this.size*this.size?null:r.map(e=>[this.x0+e[0]*8,this.z0+e[1]*8,Math.min(this.x0+this.size,this.x0+e[2]*8),Math.min(this.z0+this.size,this.z0+e[3]*8)])}};function Zc(e,t,n,r,i,a){let o=i/r,s=e=>Math.min(i,Math.max(0,e)),c=s(Math.floor((e[0]-a-t)*o)),l=s(Math.floor((e[1]-a-n)*o));return[c,l,s(Math.ceil((e[2]+a-t)*o))-c,s(Math.ceil((e[3]+a-n)*o))-l]}var Qc=5e5,$c=new WeakMap,el=[`normal`,`color`,`pattern`,`inkId`,`edge`,`sway`];function tl(e,t){if(!Object.isExtensible(e))return;let n=()=>{let n=zc(t);for(let t of el)Object.defineProperty(e,t,{value:n[t],writable:!0,enumerable:!0,configurable:!0})};for(let t of el)Object.defineProperty(e,t,{enumerable:!0,configurable:!0,get:()=>(n(),e[t]),set:r=>(n(),void(e[t]=r))})}function nl(e){let t=$c.get(e);return t?t.mist>0:Fc(e)}var rl=new Map,il=typeof FinalizationRegistry==`function`?new FinalizationRegistry(e=>void(rl.get(e)?.deref()??rl.delete(e))):null;function al(e){if(!il||e.length===0||e.byteOffset%4!=0||e.byteLength%4!=0)return e;let t=new Int32Array(e.buffer,e.byteOffset,e.byteLength/4),n=t.length;for(let e=0;e<t.length;e++)n=Math.imul(n^t[e],16777619)^n>>>15;let r=rl.get(n)?.deref();if(r===e)return e;if(r&&r.constructor===e.constructor&&r.byteLength===e.byteLength){let e=new Int32Array(r.buffer,r.byteOffset,t.length),n=0;for(;n<t.length&&e[n]===t[n];)n++;if(n===t.length)return r}return r||(rl.set(n,new WeakRef(e)),il.register(e,n)),e}var ol=class extends Nc{keeps;kept;waiting=new Map;begun=null;begunTo=0;lies=new Map;turned=new Set;gone=[];moved=!1;constructor(e=!1){super(),this.keeps=e,this.kept=e?new Map:null}put(e,t,n,r){return this.putPacked(e,t,this.pack(n,this.keepsOne(e)),r)}keepsOne(e){return typeof this.keeps==`function`?this.keeps(e):this.keeps}madeOf(e){return this.kept?.get(e)}pack(e,t=this.kept!==null){let n=this.kept?$c.get(e):void 0;if(n)return n;let r=e.position.length/3,{min:i,max:a}=Pc(e.position),o={count:r,position:e.position,normal:new Int8Array(r*4),color:new Uint8Array(r*4),ink:new Uint16Array(r*2),mist:0,min:[...i],max:[...a]};if(o.mist=Rc(o,0,e,0,r),t){let t=al(o.position);t!==o.position&&Object.isExtensible(e)&&(e.position=o.position=t),o.normal=al(o.normal),$c.set(e,o),tl(e,o)}return o}putPacked(e,t,n,r){let i=n.count,[a,o]=this.admit(e,i,r),s=this.enter(e,t,a,i,o,n.mist,n.min,n.max);return i>0&&(this.waiting.set(s,n),this.keepsOne(e)&&this.kept?.set(s,n)),s}setSlot(e,t){e.slot!==t&&(super.setSlot(e,t),this.lies.has(e)&&this.turned.add(e))}hasDirty(){return this.moved||this.waiting.size>0||this.turned.size>0||this.gone.length>0}get toSend(){let e=this.begun?-this.begunTo:0;for(let t of this.waiting.keys())e+=t.count;return e}sent(e,t=e.count){this.lies.set(e,e.offset),t<e.count?(this.begun=e,this.begunTo=t):(this.waiting.delete(e),this.begun===e&&this.forget())}forget(){this.begun=null,this.begunTo=0}settled(){this.turned.clear(),this.gone=[],this.moved=!1,this.takeDirty()}again(){if(!this.kept)return this.clear();for(let e of[...this.entries.values()])e.count>0&&!this.kept.has(e)&&this.remove(e.key);this.forget(),this.lies.clear(),this.turned.clear(),this.gone=[];for(let[e,t]of this.kept)this.waiting.set(e,t);this.moved=!0}compact(){if(this.garbage===0)return;this.flatIs=!1,this.holes=[];let e=0;for(let t of this.inOrder())t.offset!==e&&(t.offset=e,this.moved=!0),e+=t.count;this.count=e,this.garbage=0,this.gone=[]}fit(e=.1){this.compact();let t=this.capacity-this.count;t<=1536||t<=this.count*e||this.setRoom(this.count)}*fitSteps(e=.1){let t=this.capacity;return this.fit(e),this.capacity!==t}clear(){super.clear(),this.forget(),this.waiting.clear(),this.lies.clear(),this.turned.clear(),this.gone=[],this.kept?.clear()}release(){this.clear(),this.setRoom(0)}retire(e){if(this.note(e),e.count>0){let t=this.gone.at(-1);t&&t[1]===e.offset?t[1]+=e.count:this.gone.push([e.offset,e.offset+e.count]),this.garbage+=e.count,this.reuse&&this.addHole(e.offset,e.offset+e.count)}e.beams&&this.beamEntries--,e.solid&&this.solidEntries--,this.begun===e&&this.forget(),this.waiting.delete(e),this.lies.delete(e),this.turned.delete(e),this.kept?.delete(e)}reserve(e){if(this.count+e<=this.capacity)return this.maybeCompact();(!this.reuse||this.garbage>this.count*.25)&&this.compact(),this.count+e>this.capacity&&this.setRoom(Math.max(jc,Math.ceil((this.count+e)*(this.count>Qc?1.25:1.5))))}setRoom(e){this.capacity=e,this.generation++,this.moved=!0}},sl=null,cl=new Map;function ll(e){return(!sl||sl.count<e)&&(sl=new Ln(new Uint16Array(Math.max(e,1536,(sl?.count??0)*2)),1,!1)),cl.set(sl,(cl.get(sl)??0)+1),sl}function ul(e,t){let n=(cl.get(t)??1)-1;(n>0||t===sl)&&e.deleteAttribute(`slot`),n>0?cl.set(t,n):cl.delete(t)}var dl={position:{size:3,bytes:12,type:5126,normalized:!1},normal:{size:4,bytes:4,type:5120,normalized:!0},color:{size:4,bytes:4,type:5121,normalized:!0},ink:{size:2,bytes:4,type:5123,normalized:!1},slot:{size:1,bytes:2,type:5123,normalized:!1}},fl=e=>e,pl=e=>Object.assign(e,{gpuType:un}),ml=[`position`,`normal`,`color`,`ink`],hl=new WeakMap;function gl(e){let t=hl.get(e);return t||hl.set(e,t={now:null,users:new Map}),t}function _l(e,t,n){let r=gl(e);if(!r.now||r.now.count<t){let i=Math.max(t,1536,(r.now?.count??0)*2);r.now&&!r.users.has(r.now)&&e.deleteBuffer(r.now.buffer);let a=e.createBuffer();e.bindBuffer(e.COPY_WRITE_BUFFER,a),e.bufferData(e.COPY_WRITE_BUFFER,i*dl.slot.bytes,e.STATIC_DRAW),e.bindBuffer(e.COPY_WRITE_BUFFER,null),r.now=new An(a,dl.slot.type,1,dl.slot.bytes,i,!1),n&&pl(r.now)}return r.users.set(r.now,(r.users.get(r.now)??0)+1),r.now}function vl(e,t,n){let r=gl(e);t.deleteAttribute(`slot`);let i=(r.users.get(n)??1)-1;if(i>0)return void r.users.set(n,i);r.users.delete(n),n!==r.now&&e.deleteBuffer(n.buffer)}function yl(e,t,n,r,i,a){let o=a*r.BYTES_PER_ELEMENT;if(t<bl||o>t/4)return e.bufferSubData(e.COPY_WRITE_BUFFER,n,r,i,a);let s=xl.get(e);s||xl.set(e,s=e.createBuffer()),e.bindBuffer(e.COPY_READ_BUFFER,s),e.bufferData(e.COPY_READ_BUFFER,r,e.STREAM_DRAW,i,a),e.copyBufferSubData(e.COPY_READ_BUFFER,e.COPY_WRITE_BUFFER,0,n,o)}var bl=4e6,xl=new WeakMap,Sl=new WeakMap;function Cl(e){let t=Sl.get(e);return t===void 0&&Sl.set(e,t=e.getExtension(`WEBGL_multi_draw`)),t}var wl=new Float32Array(12288),Tl=new ArrayBuffer(1<<18),El=32768,Dl=8,Ol=class{cull;gl;wholes;pool;mesh;overlay;geometry=new Cr;generation=-1;seen=Kc();culled=!1;shown=!1;shownOver=!1;grounds=null;views=[];inUse=!1;held=!1;veiled=!1;off=!1;zero=null;cardBufs=[null,null,null,null];cardSlot=null;cardRoom=0;cardZero=null;constructor(e,t,n,r=null,i=!1,a=!1,o=!1){this.cull=n,this.gl=r,this.wholes=o,this.pool=i&&r?new ol(a):new Nc,this.mesh=new nr(this.geometry,e),this.overlay=new nr(this.geometry,t);for(let e of[this.mesh,this.overlay])e.matrixAutoUpdate=!1,e.frustumCulled=n,e.visible=!1;this.only(this.mesh,this.seen.solid),this.only(this.overlay,this.seen.beams)}only(e,t){e.onBeforeRender=()=>{this.culled&&this.geometry.setDrawRange(t.starts[0],t.n>0?t.counts[0]:0)},e.onAfterRender=e=>{if(!this.culled||(this.geometry.setDrawRange(0,this.pool.count),t.n<2))return;let n=e.getContext(),r=Cl(n);if(r)r.multiDrawArraysWEBGL(n.TRIANGLES,t.starts,1,t.counts,1,t.n-1);else for(let e=1;e<t.n;e++)n.drawArrays(n.TRIANGLES,t.starts[e],t.counts[e]);e.info.update(t.total-t.counts[0],n.TRIANGLES,1)}}see(e,t,n=0){if(!this.mesh.visible&&!this.overlay.visible)return;let r=this.geometry.boundingSphere;this.cull&&r&&this.pool.beamEntries===0&&this.pool.garbage===0&&Yc(e,r.center.x,r.center.y,r.center.z,r.radius)||(Jc(this.pool,e,t,2+n,this.seen),this.culled=!0,this.shown=this.mesh.visible,this.shownOver=this.overlay.visible,this.mesh.visible&&=this.seen.solid.n>0,this.overlay.visible&&=this.seen.beams.n>0)}covers(e,t,n,r,i){let a=this.gl,o=this.pool.count,s=[];if(!a||!this.cardBufs[0]||o===0)return s;let c=new Float32Array(o*3),l=new Uint8Array(o*4),u=new Uint16Array(this.cardSlot?o:0);for(let[e,t]of[[this.cardBufs[0],c],[this.cardBufs[2],l],[this.cardSlot,u]])e&&(a.bindBuffer(a.COPY_READ_BUFFER,e),a.getBufferSubData(a.COPY_READ_BUFFER,0,t));a.bindBuffer(a.COPY_READ_BUFFER,null);let d=[0,0,0,0,0,0,0,0,0];for(let a=0;a+2<o;a+=3){for(let e=0;e<3;e++){let t=(a+e)*3,n=u.length?u[a+e]*16:0,r=c[t],o=c[t+1],s=c[t+2];for(let a=0;a<3;a++)d[e*3+a]=n>0?i[n+a*4]*r+i[n+a*4+1]*o+i[n+a*4+2]*s+i[n+a*4+3]:c[t+a]}let o=(d[1]+d[4]+d[7])/3;if(!(o>n&&o<r))continue;let f=(n,r)=>(d[r]-d[n])*(t-d[n+2])-(d[r+2]-d[n+2])*(e-d[n]),p=[f(0,3),f(3,6),f(6,0)];if(!(p.every(e=>e>0)||p.every(e=>e<0)))continue;let m=`nobody`,h=0;for(let e of this.pool.entries.values())a>=e.offset&&a<e.offset+e.count&&([m,h]=[e.key,e.count]);let g=u.length?u[a]:0;if(s.push({key:m,y:o,slot:g,pattern:l[a*4+3]&127,colour:[...l.subarray(a*4,a*4+3)],vertices:h,face:[...d],matrix:g>0?[...i.subarray(g*16,g*16+12)]:[]}),s.length>40)break}return s}get idle(){return this.cull&&this.pool.count===0&&!this.pool.hasDirty()&&this.grounds===null&&!this.pool.changes?.length}get cutSeen(){return this.seen.cut.total}whole(){this.culled&&(this.culled=!1,this.mesh.visible=this.shown,this.overlay.visible=this.shownOver)}addView(e,t=`whole`){let n=new nr(this.geometry,e);return n.matrixAutoUpdate=!1,n.frustumCulled=!1,t===`cut`&&this.only(n,this.seen.cut),this.views.push(n),n}syncHeld(e,t){let n=this.pool,r=this.mesh.visible||this.overlay.visible;return!(n instanceof ol)||n.entries.size===0?this.sync()||r:(this.mesh.visible=this.overlay.visible=!1,this.quietAt===n.edits?this.quiet++:(this.quietAt=n.edits,this.quiet=0),e.left<=0||t===`later`||t===`quiet`&&this.quiet<Dl||(n.lies.size===0&&n.fit(),this.sync(e)),r)}quiet=0;quietAt=-1;onCard(e,t){let n=dl[e],r=new An(t,n.type,n.size,n.bytes/n.size,this.pool.capacity,n.normalized);return fl(this.wholes&&n.type===dl.slot.type?pl(r):r)}sync(e=null){let t=this.pool,n=!0;if(this.gl)n=t instanceof ol?this.syncAlone(this.gl,t,e):this.syncCard(this.gl);else if(t.generation!==this.generation){this.generation=t.generation,this.zero&&ul(this.geometry,this.zero),this.zero=null,this.geometry.dispose();let e=new Cr,n=(e,t,n)=>{let r=new Ln(e,t,n);return r.setUsage(yn),r};e.setAttribute(`position`,n(t.position,3,!1)),e.setAttribute(`normal`,n(t.normal,4,!0)),e.setAttribute(`color`,n(t.color,4,!0)),e.setAttribute(`ink`,n(t.ink,2,!1)),t.slotted>0?e.setAttribute(`slot`,n(t.slot,1,!1)):e.setAttribute(`slot`,this.zero=ll(t.capacity)),this.cull||(e.boundingSphere=new cr(new W(v/2,0,S/2),v)),this.geometry=e,this.mesh.geometry=e,this.overlay.geometry=e;for(let t of this.views)t.geometry=e;t.takeDirty()}else if(!t.hasDirty()&&!(this.zero&&t.slotted>0))n=!1;else{let{data:e,slots:r}=t.takeDirty();if(n=e.length>0||r.length>0,this.mark(`position`,3,e),this.mark(`normal`,4,e),this.mark(`color`,4,e),this.mark(`ink`,2,e),!this.zero)this.mark(`slot`,1,r);else if(t.slotted>0){ul(this.geometry,this.zero),this.zero=null;let e=new Ln(t.slot,1,!1);e.setUsage(yn),this.geometry.setAttribute(`slot`,e),n=!0}}this.geometry.setDrawRange(0,t.count);let r=t.count-t.garbage>0;if(this.mesh.visible=r&&!this.held&&!this.veiled&&!this.off&&t.solidEntries>0,this.overlay.visible=r&&!this.held&&!this.veiled&&!this.off&&t.beamEntries>0,this.cull&&r){let{min:e,max:n}=t,r=this.bounds,i=this.geometry.boundingSphere;i&&i===this.sphereOf&&r[0]===e[0]&&r[1]===e[1]&&r[2]===e[2]&&r[3]===n[0]&&r[4]===n[1]&&r[5]===n[2]||(i??=this.geometry.boundingSphere=new cr,i.center.set((e[0]+n[0])/2,(e[1]+n[1])/2,(e[2]+n[2])/2),i.radius=Math.hypot(n[0]-e[0],n[1]-e[1],n[2]-e[2])/2+2,this.sphereOf=i,r[0]=e[0],r[1]=e[1],r[2]=e[2],r[3]=n[0],r[4]=n[1],r[5]=n[2])}return n}bounds=new Float64Array(6);sphereOf=null;mark(e,t,n){if(n.length===0)return;let r=this.geometry.getAttribute(e);for(let e=0;e<n.length;e++)r.addUpdateRange(n[e][0]*t,(n[e][1]-n[e][0])*t);r.needsUpdate=!0}dispose(){this.mesh.removeFromParent(),this.overlay.removeFromParent();for(let e of this.views)e.removeFromParent();this.zero&&ul(this.geometry,this.zero),this.zero=null,this.gl&&this.cardZero&&vl(this.gl,this.geometry,this.cardZero),this.cardZero=null,this.geometry.dispose(),this.gl&&this.dropCard(this.cardBufs.slice(),this.cardSlot),this.cardBufs.fill(null),this.cardSlot=null,this.cardRoom=0}restored(){this.pool instanceof ol&&this.pool.again(),this.cardBufs.fill(null),this.cardSlot=null,this.cardRoom=0,this.cardZero=null,this.gl&&(hl.delete(this.gl),xl.delete(this.gl),Sl.delete(this.gl)),this.generation=-1}syncCard(e){let t=this.pool;if(t.cardPlans=!0,t.generation!==this.generation||t.planned){this.generation=t.generation;let n=this.cardRoom>0&&this.cardBufs[0]?t.plan:null,r=n!==null&&n.length>0,{data:i,slots:a}=t.takeDirty(),o=new Cr,s=this.cardBufs.slice(),c=this.cardSlot;for(let a=0;a<ml.length;a++){let c=ml[a],l=dl[c],u=this.cardBuffer(e,l.bytes,r?s[a]:null,n);r?this.send(e,t[c],l.size,l.bytes,i):this.sendWhole(e,t[c],l.size,t.count),this.cardBufs[a]=u,o.setAttribute(c,this.onCard(c,u))}if(this.cardSlot=null,t.slotted>0){let i=r&&c!==null;this.cardSlot=this.cardBuffer(e,dl.slot.bytes,i?c:null,n),i?this.send(e,t.slot,1,dl.slot.bytes,a):this.sendWhole(e,t.slot,1,t.count),o.setAttribute(`slot`,this.onCard(`slot`,this.cardSlot))}else o.setAttribute(`slot`,fl(_l(e,t.capacity,this.wholes)));e.bindBuffer(e.COPY_READ_BUFFER,null),e.bindBuffer(e.COPY_WRITE_BUFFER,null),this.cardZero&&vl(e,this.geometry,this.cardZero),this.cardZero=t.slotted>0?null:o.getAttribute(`slot`),this.geometry.dispose(),this.dropCard(s,c),this.cardRoom=t.capacity,this.cull||(o.boundingSphere=new cr(new W(v/2,0,S/2),v)),this.geometry=o,this.mesh.geometry=o,this.overlay.geometry=o;for(let e of this.views)e.geometry=o;return!0}if(!t.hasDirty()&&!(this.cardZero&&t.slotted>0))return!1;let{data:n,slots:r}=t.takeDirty(),i=n.length>0||r.length>0;for(let r=0;r<ml.length&&n.length!==0;r++){let i=ml[r],a=dl[i];e.bindBuffer(e.COPY_WRITE_BUFFER,this.cardBufs[r]),this.send(e,t[i],a.size,a.bytes,n)}return this.cardZero?t.slotted>0&&(vl(e,this.geometry,this.cardZero),this.cardZero=null,this.cardSlot=this.cardBuffer(e,dl.slot.bytes,null,null),this.sendWhole(e,t.slot,1,t.count),this.geometry.setAttribute(`slot`,this.onCard(`slot`,this.cardSlot)),i=!0):r.length>0&&this.cardSlot&&(e.bindBuffer(e.COPY_WRITE_BUFFER,this.cardSlot),this.send(e,t.slot,1,dl.slot.bytes,r)),e.bindBuffer(e.COPY_READ_BUFFER,null),e.bindBuffer(e.COPY_WRITE_BUFFER,null),i}syncAlone(e,t,n){let r=this.cardBufs[0]===null;if(!r&&!t.hasDirty()&&!(this.cardZero&&t.slotted>0))return!1;let i=[],a=!r&&t.capacity===this.cardRoom;if(t.moved||r)for(let e of t.inOrder()){let n=t.lies.get(e);if(n===void 0||r)continue;n!==e.offset&&(a=!1);let o=i.length;o>0&&i[o-3]+i[o-1]===n&&i[o-2]+i[o-1]===e.offset?i[o-1]+=e.count:i.push(n,e.offset,e.count),t.lies.set(e,e.offset)}let o=t.slotted>0,s=!1;if(a){for(let[n,r]of t.gone)wl.length<(r-n)*3&&(wl=new Float32Array((r-n)*3)),e.bindBuffer(e.COPY_WRITE_BUFFER,this.cardBufs[0]),yl(e,t.capacity*dl.position.bytes,n*dl.position.bytes,wl,0,(r-n)*3);this.cardZero&&o&&(vl(e,this.geometry,this.cardZero),this.cardZero=null,this.cardSlot=this.cardBuffer(e,dl.slot.bytes,null,null),this.geometry.setAttribute(`slot`,this.onCard(`slot`,this.cardSlot)),s=!0)}else{let n=new Cr,r=this.cardBufs.slice(),a=this.cardSlot,c=(t,r)=>{let a=dl[t],o=this.cardBuffer(e,a.bytes,r,i);return n.setAttribute(t,this.onCard(t,o)),o};for(let e=0;e<ml.length;e++)this.cardBufs[e]=c(ml[e],r[e]);s=o&&!a,this.cardSlot=o?c(`slot`,a):null,o||n.setAttribute(`slot`,fl(_l(e,t.capacity,this.wholes))),this.cardZero&&vl(e,this.geometry,this.cardZero),this.cardZero=o?null:n.getAttribute(`slot`),this.geometry.dispose(),this.dropCard(r,a),this.cardRoom=t.capacity,this.cull||(n.boundingSphere=new cr(new W(v/2,0,S/2),v)),this.geometry=n,this.mesh.geometry=n,this.overlay.geometry=n;for(let e of this.views)e.geometry=n}if(this.cardSlot){e.bindBuffer(e.COPY_WRITE_BUFFER,this.cardSlot);let n=n=>{Tl.byteLength<n.count*2&&(Tl=new ArrayBuffer(n.count*2)),n.count>0&&yl(e,t.capacity*2,n.offset*2,new Uint16Array(Tl,0,n.count).fill(n.slot),0,n.count)};if(s){let n=new Uint16Array(t.count);for(let e of t.entries.values())n.fill(e.slot,e.offset,e.offset+e.count);this.sendWhole(e,n,1,t.count)}else{for(let e of t.waiting.keys())n(e);for(let e of t.turned)n(e)}}return this.sendWaiting(e,t,n),e.bindBuffer(e.COPY_READ_BUFFER,null),e.bindBuffer(e.COPY_WRITE_BUFFER,null),t.settled(),!0}sendWaiting(e,t,n){let r=[...t.waiting];for(let i=0;i<r.length&&!(n&&n.left<=0);){let[a,o]=r[i],s=t.begun===a?t.begunTo:0,c=i+1,l=a.count-s;if(n&&l>El)l=Math.min(l,Math.max(El,n.left));else for(;s===0&&c<r.length&&r[c][0].offset===a.offset+l&&l+r[c][0].count<=El;)l+=r[c++][0].count;n&&(n.left-=l);for(let n=0;n<ml.length;n++){let u=ml[n],d=dl[u],f=o[u];if(c>i+1){Tl.byteLength<l*d.bytes&&(Tl=new ArrayBuffer(l*d.bytes)),f=new f.constructor(Tl,0,l*d.size);for(let e=i,t=0;e<c;t+=r[e++][0].count)f.set(r[e][1][u],t*d.size)}e.bindBuffer(e.COPY_WRITE_BUFFER,this.cardBufs[n]),yl(e,t.capacity*d.bytes,(a.offset+s)*d.bytes,f,s*d.size,l*d.size)}if(c>i+1)for(let e=i;e<c;e++)t.sent(r[e][0]);else t.sent(a,s+l);i=c}}cardBuffer(e,t,n,r){let i=e.createBuffer();if(e.bindBuffer(e.COPY_WRITE_BUFFER,i),e.bufferData(e.COPY_WRITE_BUFFER,this.pool.capacity*t,e.DYNAMIC_DRAW),n&&r){e.bindBuffer(e.COPY_READ_BUFFER,n);for(let n=0;n<r.length;n+=3){let i=Math.min(r[n+2],this.cardRoom-r[n],this.pool.capacity-r[n+1]);i>0&&e.copyBufferSubData(e.COPY_READ_BUFFER,e.COPY_WRITE_BUFFER,r[n]*t,r[n+1]*t,i*t)}}return i}send(e,t,n,r,i){for(let a=0;a<i.length;a++){let o=i[a][0],s=Math.min(i[a][1],this.pool.capacity);s>o&&yl(e,this.pool.capacity*r,o*r,t,o*n,(s-o)*n)}}sendWhole(e,t,n,r){r>0&&e.bufferSubData(e.COPY_WRITE_BUFFER,0,t,0,r*n)}dropCard(e,t){let n=this.gl;for(let t of e)t&&n.deleteBuffer(t);t&&n.deleteBuffer(t)}},kl=`
precision highp float;
precision highp int;
precision highp sampler2D;

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uZOrigin;
uniform vec3 uZAxis;
uniform sampler2D tHeight;
uniform vec4 uMap;
uniform float uMapRange;
uniform vec2 uBase;      // the first tile of the square of tiles drawn
uniform float uTiles;    // tiles a side
uniform float uPer;      // particles a tile
uniform float uTile;     // tile size, world units
uniform float uKeep;     // the share of particles shown (intensity, the cap, the zoom)
uniform float uTime;
uniform float uTop;
uniform float uFloor;
uniform float uSpeed;    // units a second, falling
uniform vec2 uDrift;     // the wind, units a second
uniform float uSnow;     // 0 rain, 1 snow
uniform vec2 uView;      // drawing buffer size, pixels
uniform float uPR;       // device pixels per CSS pixel
uniform float uLen;      // a rain streak's length, world units
uniform float uWorld;    // the world's columns a side (48: the island; the one world is wider)
uniform float uWide;     // strokes and flakes this many times as wide (The Lights: bolder over the cloud; 1 as ever)
in float position;       // the vertex's number (gl_VertexID is not dependable on every GPU)

out vec2 vC;
out float vA;
#ifdef PERSP
// Fly mode: uZOrigin is the eye and uZAxis the unit way it looks; vLin is the distance along it.
uniform float uFocal;    // CSS pixels per world unit at a distance of one
uniform vec2 uClip;      // near, far
out float vLin;
#endif

uvec3 pcg3d(uvec3 v){
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec4 rnd(ivec2 tile, int j){
  uvec3 a = pcg3d(uvec3(uint(tile.x + 4096), uint(tile.y + 4096), uint(j)));
  uvec3 b = pcg3d(a ^ uvec3(0x9e3779b9u));
  return vec4(vec3(a & 0xffffu) / 65536.0, float(b.x & 0xffffu) / 65536.0);
}
float heightOver(vec2 xz){ return uMap.w - textureLod(tHeight, (xz - uMap.xy) * uMap.z, 0.0).x * uMapRange; }

void main(){
  int id = int(position + 0.5);
  int slot = id / 6, c = id - slot * 6;
  const vec2 CORNERS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
  vec2 corner = CORNERS[c];
  int per = int(uPer + 0.5), tiles = int(uTiles + 0.5);
  int t = slot / per, j = slot - t * per;
  ivec2 tile = ivec2(uBase + 0.5) + ivec2(t - (t / tiles) * tiles, t / tiles);
  vec4 r = rnd(tile, j);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vC = corner;
  vA = 0.0;
  if (r.w >= uKeep) return;
  float H = uTop - uFloor;
  float speed = uSpeed * (0.8 + 0.4 * r.z);
  float fall = H / speed;
  float age = fract(uTime / fall + r.y);
  vec2 at = (vec2(tile) + r.xz) * uTile;
  vec3 p = vec3(at.x, uTop - age * H, at.y);
  p.xz += uDrift * age * fall;
  if (uSnow > 0.5) {
    // A flake flutters: a slow swing across its fall.
    float s = sin(uTime * (0.9 + 0.8 * r.x) + r.z * 40.0);
    p.xz += vec2(s, cos(uTime * 0.7 + r.x * 30.0)) * 0.12;
  }
  // Only over the world's square, and only in the open: not under a roof, an arch or a crown, and
  // not below the ground (where it has landed). (The one world is wider than the island: on it the rain
  // was kept to the island's 48 columns in the corner, and fell nowhere the player was looking.)
  if (p.x < -1.0 || p.z < -1.0 || p.x > uWorld + 1.0 || p.z > uWorld + 1.0) return;
  if (p.y < heightOver(p.xz) + 0.02) return;
  vec4 head = projectionMatrix * viewMatrix * vec4(p, 1.0);
  float z = dot(p - uZOrigin, uZAxis);
  vec2 px = 2.0 * uPR / uView;     // one CSS pixel in clip space
#ifdef PERSP
  // Fly mode. Nothing at or behind the eye; nearer than the builder ever comes, a particle grows
  // with its nearness (to a few times its page size), so the near ones read as nearer.
  vLin = z;
  if (z < uClip.x + 0.04) return;
  float grow = clamp(uFocal / z / 40.0, 1.0, 4.0);
  if (uSnow > 0.5) {
    float size = (1.2 + 1.8 * r.x * r.x * r.x) * grow;
    gl_Position = head + vec4(corner * px * size * head.w, 0.0, 0.0);
  } else {
    vec3 vel = vec3(uDrift.x, -speed, uDrift.y);
    vec3 q = p - normalize(vel) * uLen * (0.7 + 0.6 * r.x);
    float zq = dot(q - uZOrigin, uZAxis);
    if (zq < uClip.x + 0.04) return;
    vec4 tail = projectionMatrix * viewMatrix * vec4(q, 1.0);
    // Across the stroke on the page: its direction on the screen (in pixels), turned a quarter.
    vec2 seen = (head.xy / head.w - tail.xy / tail.w) / px;
    vec2 dir = normalize(seen + vec2(1e-5, 0.0));
    vec2 side = vec2(-dir.y, dir.x) * px;
    float k = corner.y * 0.5 + 0.5;
    vec4 mid = mix(tail, head, k);
    gl_Position = mid + vec4(side * corner.x * 0.75 * grow * mid.w, 0.0, 0.0);
    vLin = mix(zq, z, k);
  }
  vA = 0.55 + 0.45 * r.y;
  return;
#endif
  vec2 off;
  if (uSnow > 0.5) {
    float size = (1.2 + 1.8 * r.x * r.x * r.x) * uWide;
    off = corner * px * size;
    gl_Position = vec4(head.xy + off, z, 1.0);
  } else {
    vec3 vel = vec3(uDrift.x, -speed, uDrift.y);
    vec3 q = p - normalize(vel) * uLen * (0.7 + 0.6 * r.x);
    vec4 tail = projectionMatrix * viewMatrix * vec4(q, 1.0);
    // Across the stroke on the page: the fall's direction seen by the camera (orthographic, so the
    // view's x and y are the page's), turned a quarter.
    vec3 seen = mat3(viewMatrix) * vel;
    vec2 dir = normalize(seen.xy + vec2(1e-5, 0.0));
    vec2 side = vec2(-dir.y, dir.x) * px;
    vec2 mid = mix(tail.xy, head.xy, corner.y * 0.5 + 0.5);
    gl_Position = vec4(mid + side * corner.x * 0.75 * uWide, mix(dot(q - uZOrigin, uZAxis), z, corner.y * 0.5 + 0.5), 1.0);
  }
  vA = 0.55 + 0.45 * r.y;
}
`,Al=`
precision highp float;
precision highp sampler2D;
in vec2 vC;
in float vA;
out vec4 oColor;
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform float uSnow;
uniform vec3 uRainCol;     // sRGB, already graded
uniform vec3 uFlakeCol;
uniform vec3 uRimCol;
uniform float uRainInk;
uniform float uFlakeInk;
uniform float uAmount;
#ifdef PERSP
in float vLin;
uniform vec2 uClip;        // near, far
#endif
void main(){
#ifdef PERSP
  // Fly mode: hidden by the drawing in front, compared as distances along the view (index.ts: a
  // reversed floating-point depth buffer with REVZ, the straight distance written by the surfaces without).
  float dz = texture(tDepth, gl_FragCoord.xy / uCanvas).x;
#ifdef REVZ
  float lz = uClip.x * uClip.y / (dz * (uClip.y - uClip.x) + uClip.x);
#else
  float lz = uClip.x + dz * (uClip.y - uClip.x);
#endif
  if (vLin > lz * 1.002) discard;
#else
  if (gl_FragCoord.z > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
#endif
  if (uSnow > 0.5) {
    float d = length(vC);
    float fill = 1.0 - smoothstep(0.55, 0.85, d);
    float rim = smoothstep(0.45, 0.7, d) * (1.0 - smoothstep(0.8, 1.0, d));
    float a = max(fill, rim * uFlakeInk) * vA * uAmount;
    vec3 c = mix(uFlakeCol, uRimCol, rim * uFlakeInk * (1.0 - fill * 0.6));
    oColor = vec4(c * a, a);
  } else {
    // A pencil stroke: heavier in the middle, lifting at both ends, soft across.
    float across = 1.0 - smoothstep(0.35, 1.0, abs(vC.x));
    float along = smoothstep(-1.0, -0.4, vC.y) * (1.0 - smoothstep(0.5, 1.0, vC.y));
    float a = across * along * uRainInk * vA * uAmount;
    oColor = vec4(uRainCol * a, a);
  }
}
`,jl=3,Ml=128,Nl=18,Pl=12,Fl=.3,Il=11,Ll=e=>{let[t,n,r]=B(e);return[t/255,n/255,r/255]};function Rl(e,t,n){let r=t?Pl:Nl,i=r*r*Ml,a=new Cr,o=new Float32Array(i*6);for(let e=0;e<o.length;e++)o[e]=e;a.setAttribute(`position`,new Ln(o,1)),a.boundingSphere=new cr(new W,1/0);let s=Lr(),c=t=>{let r={...e,uBase:{value:new $t},uTiles:{value:1},uPer:{value:Ml},uTile:{value:jl},uKeep:{value:0},uTime:{value:0},uTop:{value:Il},uFloor:{value:Fl},uSpeed:{value:t?.85:9},uDrift:{value:new $t},uSnow:{value:+!!t},uView:{value:new $t(1,1)},uPR:{value:n},uLen:{value:.85},uWide:{value:1},uWorld:{value:48},uRainCol:{value:new W},uFlakeCol:{value:new W},uRimCol:{value:new W},uRainInk:{value:.4},uFlakeInk:{value:.3},uAmount:{value:1}},i=new Gn({glslVersion:on,vertexShader:kl,fragmentShader:Al,uniforms:r,transparent:!0,side:2,depthTest:!1,depthWrite:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205}),o=new nr(a,i);return o.frustumCulled=!1,o.matrixAutoUpdate=!1,s.add(o),{mesh:o,u:r,material:i,twin:null}},l=c(!1),u=c(!0),d={rain:[0,0],snow:[0,0]},f=0,p=new Cr;return p.setAttribute(`position`,new Ln(new Float32Array(3),1)),p.boundingSphere=a.boundingSphere,{scene:s,few:p,materials(e){return e?(this.perspective(e),this.perspective(null),[l.material,l.twin]):[l.material]},get shown(){return f},perspective(e){for(let t of[l,u])e?(t.twin||(t.twin=t.material.clone(),t.twin.uniforms=t.u,t.twin.defines={...e}),t.mesh.material=t.twin):t.mesh.material=t.material},update(n){f=0;let{frame:a}=n,o,s,c,p=n.bold??0,m=jl;if(n.eye){let{at:e,forward:t}=n.eye,i=Math.hypot(t[0],t[2])||1,a=t[1]<-.05?e[1]/-t[1]*i:20;c=r,p>0&&(m=jl*2.2);let l=c*m/2,u=n.world??48,d=e=>2*l>=u+2?u/2:Math.min(u+1-l,Math.max(l-1,e));o=d(e[0]+t[0]/i*a),s=d(e[2]+t[2]/i*a)}else{let e=Math.max(.17,-a.forward[1]),t=10.7*Math.sqrt(1-e*e)/e,n=a.forward[0],i=a.forward[2],l=Math.hypot(n,i)||1,u=Math.max(a.halfW,a.halfH/e)+t*.5+jl;o=a.target[0]-n/l*t*.5,s=a.target[2]-i/l*t*.5;let d=Math.ceil(2*u/jl)+1;c=Math.min(r,d),p>0&&d>r&&(m=jl*d/r)}let h=Math.floor(o/m-c/2),g=Math.floor(s/m-c/2),v=t&&!L()?j.capPhone:j.capDesktop,[y,b,x]=n.grade.tint,[S,C,w]=n.grade.lift,T=e=>[e[0]*y+S,e[1]*b+C,e[2]*x+w],E=Ll(_.ink),D=Ll(_.white),O=!1;for(let[t,r]of[[`rain`,n.rain],[`snow`,n.snow]]){let a=t===`rain`?l:u,o=r>.01;if(a.mesh.visible=o,!o)continue;O=!0;let s=c*c*Ml,_=Math.min(v,s)*Math.min(1,r*1.25)*(t===`snow`?1-.5*p:1),S=Math.min(1,_/s)*(L()?.rain??1);f+=Math.round(s*S);let C=d[t],w=t===`rain`?2.6:.8,k=[n.wind.dirX*n.wind.strength*w,n.wind.dirZ*n.wind.strength*w],A=1-Math.exp(-n.dt/(t===`rain`?.6:3));C[0]+=(k[0]-C[0])*A,C[1]+=(k[1]-C[1])*A;let M=a.u;M.uBase.value.set(h,g),M.uTile.value=m,M.uTiles.value=c,M.uKeep.value=S,M.uTime.value=n.seconds,M.uDrift.value.set(C[0],C[1]),M.uView.value.copy(e.uCanvas.value),n.pixelRatio!==void 0&&(M.uPR.value=n.pixelRatio),M.uAmount.value=Math.min(1,.6+r*.5+.1*p),M.uRainInk.value=j.rainInk*(1-.35*n.night)*(1-.4*p),M.uFlakeInk.value=j.flakeInk*(1-p),M.uLen.value=.85*(1+.1*p),M.uWide.value=t===`snow`?1-.3*p:1+.2*p,M.uWorld.value=n.world??48;let N=[y,b,x],P=E.map((e,t)=>e*.55+[.42,.48,.62][t]*.45),ee=[.82,.86,.98];M.uRainCol.value.set(...T(P.map((e,t)=>e+(ee[t]/Math.max(.2,N[t])-e)*n.night))),M.uFlakeCol.value.set(...T(D.map(e=>Math.min(1.25,e/Math.max(.35,1-.55*n.night))))),M.uRimCol.value.set(...T(E.map((e,t)=>e+([.5,.55,.7][t]-e)*.35))),a.mesh.geometry.setDrawRange(0,Math.min(i,s)*6)}return O},dispose(){a.dispose();for(let e of[l,u])e.material.dispose(),e.twin?.dispose()}}}var zl=e=>e.toFixed(4),Bl=`
uniform vec4 uSheet;     // the storm's middle (x, z), its radius, how far it has come (0: none told)
uniform vec4 uSheetWay;  // the way the sheets glide (x, z); the middle along it from the first front, and across it
float sheetAt(vec2 xz){
  vec2 v = xz - uSheet.xy;
  float rim = 1.0 - smoothstep(uSheet.z - 4.0, uSheet.z + ${zl(le.past)}, length(v));
  float aside = v.y * uSheetWay.x - v.x * uSheetWay.y + uSheetWay.w;
  float q = -(dot(v, uSheetWay.xy) + uSheetWay.z + 2.2 * sin(aside * 0.13 + 0.7) + 1.1 * sin(aside * 0.31 + 2.1));
  if (q <= 0.0 || rim <= 0.0) return 0.0;
  float i = floor(q / ${zl(le.every)}), d = q - i * ${zl(le.every)};
  float body = smoothstep(0.0, 1.6, d) * (1.0 - smoothstep(${zl(le.long*.5)}, ${zl(le.long)}, d));
  return uSheet.w * rim * body * (0.6 + 0.4 * smoothstep(-0.5, 0.4, sin(aside * 0.17 + i * 2.4)));
}`,Vl=`
float lineOf(float dz){
#ifdef REVZ
  return uClip.x * uClip.y / (dz * (uClip.y - uClip.x) + uClip.x);
#else
  return uClip.x + dz * (uClip.y - uClip.x);
#endif
}`,Hl=`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uZOrigin;
uniform vec3 uZAxis;
uniform sampler2D tHeight;
uniform sampler2D tDepth;
uniform vec4 uMap;
uniform float uMapRange;
uniform vec2 uView;      // drawing buffer size, pixels
uniform float uPR;
uniform float uTime;
uniform float uLean;     // columns a second the wind carries the rain
uniform vec2 uHer;
uniform float uSea;      // the waterline
uniform vec4 uCount;     // curtains, strokes, drops; strokes a tile
uniform vec4 uTiles;     // the strokes' first tile (x, z), tiles a side, a tile's side
uniform vec4 uCards;     // the curtains: the first sheet (from the front), sheets, cards along one, the first of them
in float position;
flat out float vKind;    // 0 a curtain, 1 a stroke, 2 a drop
out vec2 vC;
out vec2 vS;             // a curtain: columns along it (its own places), columns up it
out float vA;
out float vTone;
#ifdef PERSP
uniform float uFocal;
uniform vec2 uClip;
out float vLin;
${Vl}
#endif
${Bl}

uvec3 pcg3d(uvec3 v){
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec4 rnd(ivec2 at, int j){
  uvec3 a = pcg3d(uvec3(uint(at.x + 4096), uint(at.y + 4096), uint(j)));
  uvec3 b = pcg3d(a ^ uvec3(0x9e3779b9u));
  return vec4(vec3(a & 0xffffu) / 65536.0, float(b.x & 0xffffu) / 65536.0);
}
float heightOver(vec2 xz){ return uMap.w - textureLod(tHeight, (xz - uMap.xy) * uMap.z, 0.0).x * uMapRange; }

const float SPEED = 15.0;
const float TALL = 12.5;    // a curtain's height
const float WIDE = 5.6;     // half its width

void main(){
  int id = int(position + 0.5);
  int slot = id / 6, c = id - slot * 6;
  const vec2 CORNERS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
  vec2 corner = CORNERS[c];
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vC = corner; vS = vec2(0.0); vA = 0.0; vKind = 0.0; vTone = 0.0;
#ifdef PERSP
  vLin = 0.0;
#endif
  vec2 way = uSheetWay.xy, side = vec2(-way.y, way.x);
  vec2 px = 2.0 * uPR / uView;
  int curtains = int(uCount.x + 0.5), strokes = int(uCount.y + 0.5);

  if (slot < curtains) {
#ifdef PERSP
    int across = int(uCards.z + 0.5);
    int k = slot / across, j = slot - k * across;
    if (k >= int(uCards.y + 0.5)) return;
    float n = uCards.x + float(k);
    vec4 r = rnd(ivec2(int(n), int(uCards.w) + j), 7);
    // Its place in the sheet, from the first front (back) and the first line across (aside); then in the world.
    float aside = (uCards.w + float(j) + 0.5 * r.x) * WIDE;
    float back = n * ${zl(le.every)} + 3.5 + r.y * 5.0
               + 2.2 * sin(aside * 0.13 + 0.7) + 1.1 * sin(aside * 0.31 + 2.1);
    vec2 at = uSheet.xy + way * (-back - uSheetWay.z) + side * (aside - uSheetWay.w);
    float thick = sheetAt(at);
    if (thick < 0.02) return;
    vec2 to = at - uZOrigin.xz;
    float far = length(to);
    float seen = smoothstep(13.0, 27.0, far);
    if (seen <= 0.0) return;
    vec2 wide = vec2(-to.y, to.x) / max(far, 1e-3);
    float up = corner.y * 0.5 + 0.5;
    vec3 p = vec3(at.x, uSea + up * TALL, at.y);
    p.xz += wide * corner.x * WIDE * 1.15 - way * (uLean / SPEED) * up * TALL;
    vLin = dot(p - uZOrigin, uZAxis);
    if (vLin < uClip.x + 0.1) return;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vS = vec2(aside * 1.7 + corner.x * WIDE * 1.15, up * TALL);
    vA = thick * seen;
    vTone = r.z;
#endif
    return;
  }

  slot -= curtains;
  if (slot >= strokes) {
    // A drop: bursting where it lands, somewhere new each time.
    slot -= strokes;
    vKind = 2.0;
    vec4 r = rnd(ivec2(slot, 0), 3);
    float t = uTime * (2.4 + r.x) + r.y * 7.0, turn = floor(t);
    vec4 q = rnd(ivec2(slot, int(turn) & 4095), 5);
    vec2 at = uHer + (q.xy + q.zw - 1.0) * 9.0;
    if (r.z > 0.12 + 0.88 * sheetAt(at)) return;
    // It bursts on what is drawn there: only where that stands well before the sea (a deck, a sail, a whale's back).
    vec4 on = projectionMatrix * viewMatrix * vec4(at.x, uSea, at.y, 1.0);
    float z = dot(vec3(at.x, uSea, at.y) - uZOrigin, uZAxis);
#ifdef PERSP
    if (z < 3.0) return;
    vec2 uv = on.xy / on.w * 0.5 + 0.5;
    if (uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0) return;
    float lz = lineOf(texelFetch(tDepth, ivec2(uv * vec2(textureSize(tDepth, 0))), 0).x);
    if (lz > z - 0.45 || lz < z - 7.0) return;
    vLin = 0.0;
    vec2 half2 = px * clamp((0.1 + 0.08 * q.w) * uFocal / lz, 2.0, 6.0);
    gl_Position = on + vec4((corner + vec2(0.0, 0.6)) * half2 * on.w, 0.0, 0.0);
    vA = 1.0;
#endif
    vTone = t - turn;
    return;
  }

  // A stroke of rain.
  vKind = 1.0;
  int per = int(uCount.w + 0.5), tiles = int(uTiles.z + 0.5);
  int t = slot / per, j = slot - t * per;
  ivec2 tile = ivec2(floor(uTiles.xy + 0.5)) + ivec2(t - (t / tiles) * tiles, t / tiles);
  vec4 r = rnd(tile, j);
  vec2 at = (vec2(tile) + r.xz) * uTiles.w;
  float rim = uSheet.w * (1.0 - smoothstep(uSheet.z - 4.0, uSheet.z + ${zl(le.past)}, length(at - uSheet.xy)));
  if (r.w >= rim) return;
  float thick = sheetAt(at);
  if (r.w >= max(thick, 0.1 * rim)) return;
  const float TOP = 11.0;
  float H = TOP - uSea;
  float speed = SPEED * (0.85 + 0.3 * r.z);
  float age = fract(uTime * speed / H + r.y);
  vec3 p = vec3(at.x, TOP - age * H, at.y);
  p.xz += way * uLean * (age - 0.5) * H / speed;
  if (p.y < heightOver(p.xz) + 0.02) return;
  vec3 vel = vec3(way.x * uLean, -speed, way.y * uLean);
  vec3 q = p - normalize(vel) * mix(0.8, 1.9 + 1.1 * r.x, thick);
  vec4 head = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vec4 tail = projectionMatrix * viewMatrix * vec4(q, 1.0);
  float z = dot(p - uZOrigin, uZAxis), zq = dot(q - uZOrigin, uZAxis);
  float along = corner.y * 0.5 + 0.5;
  vA = 0.6 + 0.4 * r.y;
#ifdef PERSP
  if (min(z, zq) < 5.0) return;
  vA *= smoothstep(5.0, 13.0, min(z, zq));
  float grow = clamp(uFocal / z / 40.0, 1.0, 1.8);
  vec2 dir = normalize((head.xy / head.w - tail.xy / tail.w) / px + vec2(1e-5, 0.0));
  vec4 mid = mix(tail, head, along);
  gl_Position = mid + vec4(vec2(-dir.y, dir.x) * px * corner.x * 0.95 * grow * mid.w, 0.0, 0.0);
  vLin = mix(zq, z, along);
#else
  vec2 dir = normalize((mat3(viewMatrix) * vel).xy + vec2(1e-5, 0.0));
  gl_Position = vec4(mix(tail.xy, head.xy, along) + vec2(-dir.y, dir.x) * px * corner.x * 0.9, mix(zq, z, along), 1.0);
#endif
  vTone = step(0.45, fract(r.z * 7.0));   // some strokes catch the light, some are graphite
}
`,Ul=`
precision highp float;
precision highp sampler2D;
flat in float vKind;
in vec2 vC;
in vec2 vS;
in float vA;
in float vTone;
out vec4 oColor;
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform float uTime;
uniform float uFlash;
uniform sampler2D tStreaks;   // (../sheet-rain.ts) a curtain's washes and strokes along it, 32 columns round
uniform vec3 uVeil;        // a curtain's colour (sRGB, already graded)
uniform vec3 uPale;        // a stroke in the light, a drop
uniform vec3 uGraphite;
#ifdef PERSP
in float vLin;
uniform vec2 uClip;
${Vl}
#endif
void main(){
#ifdef PERSP
  float lz = lineOf(texelFetch(tDepth, ivec2(gl_FragCoord.xy / uCanvas * vec2(textureSize(tDepth, 0))), 0).x);
  if (vLin > lz * 1.002) discard;
  if (vKind < 0.5) {
    // A curtain: washes of rain side by side, each its own strength, a few strokes running down it; the rain's own
    // unevenness falling through. Thin before what is near behind it, thicker the farther that is.
    float behind = 0.14 + 0.86 * smoothstep(0.0, 28.0, lz - vLin);
    vec2 streak = texture(tStreaks, vec2(vS.x * 0.03125, 0.25)).rg;   // how strong its wash is here, and its strokes
    float fall = texture(tStreaks, vec2(vS.y * 0.011 + uTime * 0.09 + streak.r * 0.4, 0.25)).r;
    float wash = streak.r * (0.76 + 0.24 * fall);
    float a = vA * behind * (1.0 - vC.x * vC.x) * (1.0 - smoothstep(-0.2, 1.0, vC.y)) * (wash * 1.25 + streak.g * 0.3) * (1.0 + 0.6 * uFlash);
    a = min(a, 0.66);
    float thread = streak.g;
    oColor = vec4(mix(uVeil * (0.96 + 0.08 * vTone), uPale, max(thread * 0.5, uFlash * 0.8)) * a, a);
    return;
  }
#else
  if (vKind < 0.5) discard;
  if (gl_FragCoord.z > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
#endif
  if (vKind > 1.5) {
    // A drop bursting: two little strokes flung up and out, white with the pencil round them, so they show on canvas too.
    float open = 0.25 + 0.5 * vTone, y = vC.y * 0.5 + 0.5;
    float off = abs(abs(vC.x) - open * (0.2 + 0.8 * y));
    float ends = 1.0 - smoothstep(0.6, 0.95, y);
    float white = (1.0 - smoothstep(0.1, 0.2, off)) * ends, line = (1.0 - smoothstep(0.26, 0.4, off)) * ends * 0.55;
    float a = max(white, line) * (1.0 - vTone * vTone) * vA;
    oColor = vec4(mix(uGraphite, uPale, white) * a, a);
    return;
  }
  // A pencil stroke, lifting at both ends, soft across.
  float a = (1.0 - smoothstep(0.35, 1.0, abs(vC.x))) * smoothstep(-1.0, -0.3, vC.y) * (1.0 - smoothstep(0.6, 1.0, vC.y));
  a *= vA * mix(0.4, 0.5 + 0.3 * uFlash, vTone);
  oColor = vec4(mix(uGraphite, uPale, vTone) * a, a);
}
`,Wl={per:42,drops:520},Gl={per:16,drops:160},Kl=17,ql=5,Jl=4,Yl=16,Xl=5.6,Zl=170,Ql=(e=>{let[t,n,r]=B(e);return[t/255,n/255,r/255]})(_.ink),$l=[.71,.74,.83],eu=[.95,.97,1],tu=Ql.map((e,t)=>e*.6+[.42,.48,.62][t]*.4);function nu(){let e=new Uint8Array(2048),t=(e,t,n)=>{let r=e/512*t,i=Math.floor(r),a=r-i;return f(7,`sheet`,n,i)+(f(7,`sheet`,n,(i+1)%t)-f(7,`sheet`,n,i))*a*a*(3-2*a)},n=(e,t,n)=>Math.min(1,Math.max(0,(n-e)/(t-e)));for(let r=0;r<512;r++)e[r*4]=255*(.45+.55*n(.38,.58,t(r,29,1)*.6+t(r,86,2)*.4)),e[r*4+1]=255*n(.7,.82,t(r,220,3)),e[r*4+3]=255;let r=new qt(e,512,1,Dr,Or);return r.wrapS=hr,r.magFilter=In,r.minFilter=xn,r.generateMipmaps=!0,r.needsUpdate=!0,r}function ru(e,t,n){let{per:r,drops:i}=t?Gl:Wl,a=289*r,o=new Float32Array((64+a+i)*6);for(let e=0;e<o.length;e++)o[e]=e;let s=new Cr;s.setAttribute(`position`,new Ln(o,1)),s.boundingSphere=new cr(new W,1/0);let l={...e,uSheet:{value:new K},uSheetWay:{value:new K(1,0,0,0)},uView:e.uCanvas,uPR:{value:n},uTime:{value:0},uLean:{value:0},uHer:{value:new $t},uSea:{value:c},uCount:{value:new K(64,a,i,r)},uTiles:{value:new K(0,0,Kl,ql)},uCards:{value:new K(0,Jl,Yl,0)},tStreaks:{value:nu()},uFlash:{value:0},uVeil:{value:new W},uPale:{value:new W},uGraphite:{value:new W}},u=new Gn({glslVersion:on,vertexShader:Hl,fragmentShader:Ul,uniforms:l,transparent:!0,side:2,depthTest:!1,depthWrite:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205}),d=null,f=e=>(d||(d=u.clone(),d.uniforms=l,d.defines={...e}),d),p=new nr(s,u);p.frustumCulled=!1,p.matrixAutoUpdate=!1;let m=Lr();m.add(p);let h=(e,t,n)=>void e.set(t[0]*n.tint[0]+n.lift[0],t[1]*n.tint[1]+n.lift[1],t[2]*n.tint[2]+n.lift[2]);return{scene:m,update(e,t,n,r,i,a){if(e.k<=.01||Math.hypot(t-e.x,n-e.z)>e.r+Zl)return!1;let o=e.r+le.past;return l.uSheet.value.set(e.x,e.z,e.r,e.k),l.uSheetWay.value.set(e.dirX,e.dirZ,e.along,e.aside),l.uPR.value=a,l.uTime.value=i,l.uLean.value=e.lean,l.uHer.value.set(e.herX,e.herZ),l.uTiles.value.set(Math.floor(e.x/ql-Kl/2),Math.floor(e.z/ql-Kl/2),Kl,ql),l.uCards.value.set(Math.max(0,Math.floor((-e.along-o)/le.every)),Jl,Yl,Math.floor((e.aside-o)/Xl)),l.uFlash.value=Math.min(1,e.flash),h(l.uVeil.value,$l,r),h(l.uPale.value,eu,r),h(l.uGraphite.value,tu,r),!0},perspective(e){p.material=e?f(e):u},materials:e=>[u,f(e)],dispose(){s.dispose(),u.dispose(),d?.dispose(),l.tStreaks.value.dispose()}}}function iu(e,t=()=>!0){let n=[];return{add(t){let r=e.getRenderTarget();for(let r of t){let t={draw:r,linked:!1};n.push(t),e.setRenderTarget(r.target);let i=()=>void(t.linked=!0);e.compileAsync(r.scene,r.camera).then(i,i)}e.setRenderTarget(r)},step(){let r=n.findIndex(e=>e.linked&&!e.draw.later),i=r>=0?r:n.findIndex(e=>e.linked);if(i<0)return n.length===0;if(!t(n[i].draw.scene))return!1;let{draw:a}=n.splice(i,1)[0];performance.mark(`lc:first:${a.name}`);let o=e.getRenderTarget(),s=e.state.buffers.depth;return e.setRenderTarget(a.target),a.reversed&&s.setReversed(!0),e.render(a.scene,a.camera),a.reversed&&s.setReversed(!1),e.setRenderTarget(o),n.length===0},get left(){return n.length},ready:()=>n.some(e=>e.linked&&!e.draw.later),done:(e=!1)=>e?n.every(e=>e.draw.later):n.length===0}}var au=48,ou=12,su=30,cu=6,lu=class{pool;away=new Map;unseen=new Map;ball=new Float64Array(4);frames=0;roomy=0;constructor(e){this.pool=e}get held(){let e=0;for(let t of this.away.values())e+=t.packed.count;return{n:this.away.size,vertices:e}}put(e,t,n,r){if(this.remove(e),n.count<300)return void this.pool.putPacked(e,t,n,r);this.pool.remove(e),this.note(e,t,n,r)}remove(e){this.away.delete(e),this.unseen.delete(e)}frame(e,t){for(let[n,r]of this.away)this.near(r,e,t,ou)&&(this.away.delete(n),this.pool.putPacked(n,r.hash,r.packed,r.slot));if(++this.frames%su!==0)return;let n=new Map;for(let r of this.pool.inOrder()){if(r.count<300||this.near(r,e,t,au))continue;let i=(this.unseen.get(r.key)??0)+1,a=i>=cu?this.pool.madeOf(r):void 0;a?(this.pool.remove(r.key),this.note(r.key,r.hash,a,r.slot)):n.set(r.key,i)}this.unseen=n;let r=this.pool.count-this.pool.garbage;this.roomy=this.pool.capacity>1.5*r+6e4?this.roomy+1:0,this.roomy<cu||(this.roomy=0,this.pool.fit())}note(e,t,n,r){let{min:i,max:a}=n;this.away.set(e,{hash:t,slot:r,packed:n,x:(i[0]+a[0])/2,y:(i[1]+a[1])/2,z:(i[2]+a[2])/2,r:Math.hypot(a[0]-i[0],a[1]-i[1],a[2]-i[2])/2})}near(e,t,n,r){let i=this.ball;if(!qc(e,n,i))return!1;let a=i[3]+2+r;for(let e=0;e<16;e+=4)if(t[e]*i[0]+t[e+1]*i[1]+t[e+2]*i[2]+t[e+3]<-a)return!1;return!0}},uu=(e,t)=>e?[Math.min(e[0],t[0]),Math.min(e[1],t[1]),Math.max(e[2],t[2]),Math.max(e[3],t[3])]:t,du=(e,t,n)=>t>=e[0]&&n>=e[1]&&t<e[2]&&n<e[3];function fu(e,t,n){let[r,i,a,o]=n,s=(a-r)*4,c=new Uint8Array(s*(o-i));for(let n=i;n<o;n++)c.set(t.subarray((n*e+r)*4,(n*e+a)*4),(n-i)*s);return c}function pu(e,t,n){let[r,i,a,o]=n.rect,s=a-r,c=t[2]-t[0],l=Math.max(r,t[0]),u=Math.min(a,t[2]);if(l<u)for(let a=Math.max(i,t[1]);a<Math.min(o,t[3]);a++)e.set(n.data.subarray(((a-i)*s+l-r)*4,((a-i)*s+u-r)*4),((a-t[1])*c+l-t[0])*4);return e}var mu=class{size;field;bytes;spread=null;before=null;apart=null;lights;shows=null;stale=null;constructor(e,t,n=[]){this.size=e,this.field=J(e,t),this.bytes=t.slice(),this.lights=n.map(e=>({...e}))}get old(){return this.oldOf([0,0,this.size,this.size])}get differs(){return this.before?.rect??null}oldOf(e){let t=fu(this.size,this.field,e);return this.before?pu(t,e,this.before):t}nowOf(e){return fu(this.size,this.field,e)}settled(){this.spread=this.before=null}change(e,t,n){let{size:r}=this,i=Hr(r,this.bytes,e),a=this.lights;if(this.lights=t.map(e=>({...e})),!i)return null;this.spread||(this.before=null);let o=i.clear?this.lit(e,a,n,i.lit):this.explored(e,i.rect);if(i.clear&&(i.rect[0]<i.lit[0]||i.rect[1]<i.lit[1]||i.rect[2]>i.lit[2]||i.rect[3]>i.lit[3])){let t=qr(r,e,this.field,i.rect),n=this.before;if(n){let[e,i,a,o]=n.rect,s=Math.max(e,t[0]),c=Math.min(a,t[2]);for(let l=Math.max(i,t[1]);l<Math.min(o,t[3]);l++)for(let t=s;t<c;t++)n.data[((l-i)*(a-e)+t-e)*4+1]=this.field[(l*r+t)*4+1]}o={light:!0,field:uu(o.field,t),old:uu(o.old,t)}}let[s,c,l,u]=i.rect;for(let t=c;t<u;t++)this.bytes.set(e.subarray(t*r+s,t*r+l),t*r+s);return this.stale=uu(uu(this.stale,o.field),o.old),o}showing(e){let{size:t,field:n,before:r}=this,i=Math.ceil(t/e);this.shows?.chunk!==e&&(this.shows={chunk:e,on:new Uint8Array(i*i)},this.stale=[0,0,t,t]);let{on:a}=this.shows;if(!this.stale)return a;let o=(t,n,r,i)=>{let a=n[2]-n[0],o=Math.max(r,n[0]),s=Math.min(n[2],r+e);for(let r=Math.max(i,n[1]),c=Math.min(n[3],i+e);r<c;r++)for(let e=((r-n[1])*a+o-n[0])*4,i=((r-n[1])*a+s-n[0])*4;e<i;e+=4)if(t[e+1]>0||t[e+3]>0||t[e]<255)return!0;return!1},[s,c,l,u]=this.stale,d=[0,0,t,t];for(let t=Math.floor(c/e);t*e<u;t++)for(let c=Math.floor(s/e);c*e<l;c++)a[t*i+c]=o(n,d,c*e,t*e)||r!==null&&o(r.data,r.rect,c*e,t*e)?1:0;return this.stale=null,a}explored(e,t){let{size:n,field:r,before:i}=this,[a,o,s,c]=Jr(n,t),l=new Uint8Array((s-a)*(c-o));for(let e=o,t=0;e<c;e++)for(let i=a;i<s;i++)l[t++]=r[(e*n+i)*4+1];let u=qr(n,e,r,t);i&&qr(n,e,i.data,t,i.rect);let d=this.spread?u:uu(this.apart,u);return this.spread||(this.apart=null),{light:!1,field:u,old:d,was:l}}lit(e,t,n,r){let{size:i,field:a,spread:o,before:s}=this,c=Kr(i,this.bytes,e,t,this.lights,r);s&&o&&this.blend(s,o.r,di(o.r,n-o.from).radius);let l=oi(i,r),u=uu(s?.rect??null,l),d=this.oldOf(u);Br(i,e,r,a);for(let e=u[1],t=1;e<u[3];e++)for(let n=u[0];n<u[2];n++,t+=4)d[t]=a[(e*i+n)*4+1];this.before={rect:u,data:d};let f=uu(this.apart,u);return this.apart=u,this.spread={r:c,from:n},c.grow&&jr(c.x,c.z,c.reach,c.seconds),{light:!0,field:l,old:f}}blend({rect:[e,t,n,r],data:i},a,o){for(let s=t,c=0;s<r;s++)for(let t=e;t<n;t++,c+=4){let e=si(a,o,Math.hypot(t+.5-a.x,s+.5-a.z)),n=(s*this.size+t)*4;if(e>0)for(let t=0;t<4;t++)i[c+t]=Math.round(i[c+t]+(this.field[n+t]-i[c+t])*e)}}},hu=class{of;at=null;constructor(e){this.of=e}get rect(){return this.at?.rect??null}from(e){let{field:t,size:n}=this.of,r=this.at,i=uu(r?.rect??null,e.field),[a,o,s,c]=i,l=new Uint8Array((s-a)*(c-o)),u=(e,t,n)=>(n-e[1])*(e[2]-e[0])+t-e[0];for(let i=o,d=0;i<c;i++)for(let o=a;o<s;o++,d++)l[d]=r&&du(r.rect,o,i)?r.g[u(r.rect,o,i)]:e.was&&du(e.field,o,i)?e.was[u(e.field,o,i)]:t[(i*n+o)*4+1];this.at={rect:i,g:l}}step(e){if(!this.at)return null;let{field:t,size:n}=this.of,{rect:[r,i,a,o],g:s}=this.at,c=o,l=i,u=!1;for(let d=i,f=0;d<o;d++)for(let i=r;i<a;i++,f++){let r=t[(d*n+i)*4+1]-s[f];r!==0&&(s[f]=s[f]+Math.max(-e,Math.min(e,r)),c=Math.min(c,d),l=d+1,Math.abs(r)>e&&(u=!0))}return u||(this.at=null),c<l?[r,c,a,l]:null}end(){let e=this.rect;return this.at=null,e}shownOf(e){let t=this.of.nowOf(e),n=this.at;if(n)for(let r=e[1],i=1;r<e[3];r++)for(let a=e[0];a<e[2];a++,i+=4)du(n.rect,a,r)&&(t[i]=n.g[(r-n.rect[1])*(n.rect[2]-n.rect[0])+a-n.rect[0]]);return t}},gu=`
#ifdef BARE
out vec3 vRest;
#endif
`,_u=`
uniform float uSeasonOn;
uniform vec4 uSeason;       // weights: spring, summer, autumn, winter
uniform vec4 uWet;          // wet, rain, cloud, frost (grass where no snow lies)
uniform vec3 uGrassRef;
uniform vec3 uSpringGreen;
uniform float uSpringMix;
uniform vec3 uAutumnGrass;
uniform float uAutumnGrassMix;
uniform vec3 uFrost;
uniform vec3 uSnowCol;
uniform vec3 uWetTint;`,vu=`
float lumOf(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 ratio(vec3 a, vec3 b){ return a / max(b, vec3(1e-3)); }
vec3 seasonGrass(vec3 g){
  float spots = smoothstep(0.35, 0.65, n2(vW.xz * 0.37 + 21.0));
  g = mix(g, g * ratio(uSpringGreen, uGrassRef), uSeason.x * uSpringMix);
  g = mix(g, g * ratio(uAutumnGrass, uGrassRef), uSeason.z * uAutumnGrassMix * (0.5 + 0.5 * spots));
  g = mix(g, g * ratio(uFrost, uGrassRef), uWet.w * (0.75 + 0.25 * spots));
  if (uSeason.x > 0.0) {
    // Spring meadows: many more flowers, in drifts.
    vec2 fp = vW.xz * 3.1 + 5.7; vec2 fc = floor(fp); vec2 ff = fract(fp) - 0.5;
    float r = h1(fc + 31.0);
    ff -= (vec2(h1(fc + 6.4), h1(fc + 2.2)) - 0.5) * 0.7;
    float drift = smoothstep(0.4, 0.7, n2(vW.xz * 0.27 + 61.0));
    float bloom = DOT_AA(ff, vec2(3.1), max(0.075, 1.0 / PX)) * step(1.0 - uSeason.x * (0.08 + 0.3 * drift), r);
    g = mix(g, r > 0.97 ? uFlowerB : (r > 0.93 ? uFlowerA : uFlowerC), bloom);
  }
  return g;
}
/** Winter and a grey sky take the summer out of the sea. */
vec3 greySea(vec3 c){
  c = mix(c, vec3(lumOf(c)) * vec3(0.9, 0.96, 1.04), uSeason.w * 0.32 + uWet.z * 0.22);
  return c * (1.0 - 0.08 * uSeason.w);
}
// How many of the squares have a ring, and how white. (Look 09: on the open sea of the Empire they covered all the water, and read as white circles, not rain.)
#if defined(SEA_DEPTH) || defined(PAGE_GROUND)
const vec2 RAIN_RINGS = vec2(0.35, 0.4);
#else
const vec2 RAIN_RINGS = vec2(0.85, 0.75);
#endif
vec3 rainOnWater(vec3 c){
  // Rain on the water: little rings that open and fade, each at its own place and moment.
  vec2 p = vW.xz * 2.2; vec2 ci = floor(p); vec2 f = fract(p) - 0.5;
  float r = h1(ci + 7.3);
  f -= (vec2(h1(ci + 1.1), h1(ci + 2.9)) - 0.5) * 0.5;
  float age = fract(uTime * (0.9 + 0.5 * r) + r * 13.0);
  float ring = RING_AA(f * vec2(1.0, 1.3), vec2(2.2, 2.86), age * 0.32, 0.022) * (1.0 - age) * step(1.0 - uWet.y * RAIN_RINGS.x, h1(ci + floor(uTime * (0.9 + 0.5 * r) + r * 13.0)));
  c = mix(c, uSnowCol, ring * RAIN_RINGS.y * fade(0.3));
  return c;
}`,yu=`
#ifdef BARE
in vec3 vRest;
#endif
${_u}
uniform vec4 uTrees;        // turn, bare, blossom, cold
uniform vec4 uSnow;         // cover, thaw, falling, ice
uniform vec3 uLeafRef;      // the greens the pieces were built in (linear)
uniform vec3 uLeafA;
uniform vec3 uLeafB;
uniform vec3 uLeafC;
uniform vec3 uLeafD;
uniform vec3 uSnowShade;
uniform float uSnowEdge;
uniform vec3 uIce;
uniform vec3 uTwig;
uniform vec3 uBlossomA;
uniform vec3 uBlossomB;

// The foliage code (0 for anything else).
float foliageOf(){ return (vEdge > 200.5 && vEdge < 206.5) ? floor(vEdge - 199.5) : 0.0; }
// A tree's own numbers, from its crown's ink id.
float treeSeed(float k){ return h1(vId * 255.0 + k); }
// Each tree turns, and drops its leaves, at its own time: the early ones first on both counts.
float treeTurn(){ float o = treeSeed(0.71) * 0.45; return smoothstep(o, o + 0.45, uTrees.x); }
float treeBare(){ float o = treeSeed(0.71) * 0.38; return smoothstep(o, o + 0.6, uTrees.y); }

#ifdef BARE
// A falling leaf: the crown dissolves in blobs (fixed to the tree at rest, so they do not crawl as it
// sways), the early trees first.
bool bareCut(){
  float fol = foliageOf();
  if (fol < 0.5 || (fol > 1.5 && fol < 2.5) || fol > 3.5) return false;
  float tb = treeBare();
  if (tb <= 0.0) return false;
  float nz = 0.6 * n2(vRest.xy * 6.5 + treeSeed(2.3) * 40.0) + 0.4 * n2(vRest.zy * 11.0 + 5.0);
  return nz < tb * 1.2 - 0.08;
}
#endif

${vu}

vec3 seasonLeaves(vec3 col, float fol){
  float L = lumOf(col) / max(lumOf(uLeafRef), 1e-3);
  if (fol > 1.5 && fol < 2.5) {
    // Evergreens keep their green, a little darker and bluer in winter.
    return col * mix(vec3(1.0), vec3(0.86, 0.9, 0.98), uSeason.w);
  }
  if (fol > 5.5) return col;                                   // branches
  if (fol > 2.5 && fol < 3.5) {
    // Fruit and blossom: white or pink blossom in spring, the fruit in summer and autumn.
    vec3 bl = treeSeed(6.1) < 0.55 ? uBlossomA : uBlossomB;
    return mix(col, bl, uTrees.z);
  }
  // Spring: a fresher, lighter green.
  col = mix(col, col * ratio(uSpringGreen, uLeafRef), uSeason.x * uSpringMix);
  if (uTrees.z > 0.0 && fol > 0.5 && fol < 1.5 && treeSeed(8.2) < 0.38) {
    // About a third of the broadleaves flower: a pale wash over the crown, thick with blossom.
    vec3 bl = treeSeed(6.1) < 0.5 ? uBlossomA : mix(uBlossomB, uBlossomA, 0.35);
    vec2 bp = vW.xz * 11.0 + vW.y * 7.0; vec2 bc = floor(bp); vec2 bf = fract(bp) - 0.5;
    bf -= (vec2(h1(bc + 1.3), h1(bc + 4.1)) - 0.5) * 0.5;
    float flower = lineAA(length(bf), 0.2) * step(0.35, h1(bc + 2.7)) * fade(0.09);
    col = mix(col, bl * mix(0.82, 1.0, step(0.9, lumOf(col) / max(lumOf(uLeafRef), 1e-3))), uTrees.z * (0.45 + 0.5 * flower));
    return col;
  }
  float turn = treeTurn();
  if (fol > 3.5 && fol < 4.5) {
    // A willow: yellow in autumn, then bare golden whips through winter.
    col = mix(col, uLeafA * L, turn * 0.85);
    return mix(col, uTwig * mix(0.8, 1.15, step(0.9, L)), treeBare());
  }
  if (fol > 0.5 && fol < 1.5) {
    // A broadleaf: one of four colours, mottled with a second, green lingering in flecks.
    float pick = treeSeed(4.13);
    vec3 t = pick < 0.3 ? uLeafA : (pick < 0.55 ? uLeafB : (pick < 0.8 ? uLeafC : uLeafD));
    vec3 t2 = pick < 0.3 ? uLeafB : (pick < 0.55 ? uLeafC : (pick < 0.8 ? uLeafD : uLeafB));
    t = mix(t, t2, smoothstep(0.5, 0.75, n2(vW.xz * 2.1 + vW.y * 1.7 + pick * 20.0)) * 0.55);
    float fleck = n2(vW.xz * 3.3 + vW.y * 2.9 + 11.0);
    float k = clamp(turn * 1.3 - (1.0 - turn) * (fleck - 0.3), 0.0, 1.0);
    return mix(col, t * L, k);
  }
  // Shrubs and hedges: a touch of autumn, duller in winter.
  col = mix(col, uLeafC * L * 0.9, turn * 0.22);
  return mix(col, vec3(lumOf(col)) * vec3(0.95, 1.0, 0.95), uSeason.w * 0.25);
}

vec3 seasonWater(vec3 c, float sd, float riv, bool inland, inout float pen){
  c = greySea(c);
  if (uSnow.w > 0.0) {
    // Ice: ponds and basins freeze over; the sea and the rivers freeze only along a sheltered rim.
    float e = inland ? uSnow.w * 1.6 - 0.6 : uSnow.w * (riv > 0.5 ? 0.32 : 0.36) - sd;
    e += (n2(vW.xz * 2.7) - 0.5) * 0.14 + (n2(vW.xz * 9.0) - 0.5) * 0.04;
    float fw = max(fwidth(e), 1e-4);
    float frozen = smoothstep(-fw, fw, e);
    vec3 ice = uIce * (0.97 + 0.05 * n2(vW.xz * 1.6));
    // Cracks, and settled snow lying on it.
    float cr = abs(fract(vW.x * 0.9 + vW.z * 0.6 + n2(vW.xz * 1.3) * 1.5) - 0.5);
    float crack = lineAA(cr, 0.012) * smoothstep(0.5, 0.7, n2(vW.xz * 0.8 + 3.0)) * fade(0.4);
    ice = mix(ice, uSnowCol, smoothstep(0.35, 0.6, uSnow.x + (n2(vW.xz * 1.9) - 0.5) * 0.5) * 0.85);
    c = mix(c, ice, frozen);
    pen += frozen * crack * 0.25 + (1.0 - smoothstep(0.7, 1.7, abs(e) / fw)) * 0.4;
  }
  if (uWet.y > 0.0) c = rainOnWater(c);
  return c;
}

vec3 seasonSurface(vec3 col, vec3 n, float s, int pat, bool top, inout float pen, inout float hatchable, out float snowAmt){
  snowAmt = 0.0;
  float fol = foliageOf();
  bool leafy = fol > 0.5 && fol < 5.5 || pat == 17;
  if (leafy) col = seasonLeaves(col, fol);
  if (pat == 20 && top) {
    // Crops: cut to pale stubble in autumn, the soil showing through in winter.
    col = mix(col, col * vec3(1.12, 1.0, 0.72), uSeason.z * 0.55);
    col = mix(col, col * vec3(0.82, 0.74, 0.66), uSeason.w * 0.6);
  }
  if (pat == 7 || pat == 25 || pat == 24) return col;     // glass, lamps and foam: never wet or snowed on
  vec2 jit = (vec2(n2(vW.xz * 2.3), n2(vW.xz * 2.3 + 9.0)) - 0.5) * 0.09;
  float over = heightOver(vW.xz + jit) - vW.y;
  // Under something (an eave, an arch, an awning, a crown in leaf): no rain and no snow. Crowns and
  // branches are what is over everything else, so they always count as open.
  float open = (leafy || fol > 5.5) ? 1.0 : 1.0 - smoothstep(0.03, 0.16, over);
  if (uWet.x > 0.0) {
    float up = smoothstep(0.2, 0.7, n.y);
    float w = uWet.x * mix(0.3, 1.0, up * open) * (leafy ? 0.45 : 1.0);
    col *= mix(vec3(1.0), uWetTint, w);
    if (top && open > 0.5 && (pat == 5 || pat == 14 || pat == 23 || pat == 0)) {
      // Puddles in the low spots of paving, cobbles and trails: dark, with a pale streak of sky.
      float pd = n2(vW.xz * 0.9 + 17.0) + (n2(vW.xz * 3.7) - 0.5) * 0.18;
      float pfw = max(fwidth(pd), 1e-4);
      float puddle = smoothstep(0.69 - pfw, 0.69 + pfw, pd + uWet.x * 0.06 - 0.06) * smoothstep(0.3, 0.8, uWet.x);
      float sky = smoothstep(0.62, 0.8, fract((vW.x - vW.z) * 1.4 + n2(vW.xz * 2.0) * 0.4));
      col = mix(col, mix(col * vec3(0.62, 0.66, 0.78), uSnowCol * 0.92, sky * 0.45), puddle);
      pen += (1.0 - smoothstep(0.7, 1.7, abs(pd + uWet.x * 0.06 - 0.06 - 0.69) / pfw)) * 0.3 * smoothstep(0.3, 0.8, uWet.x);
      if (uWet.y > 0.0 && puddle > 0.5) {
        vec2 p = vW.xz * 3.0; vec2 ci = floor(p); vec2 f = fract(p) - 0.5;
        float r = h1(ci + 3.3);
        float age = fract(uTime * (1.1 + 0.5 * r) + r * 7.0);
        pen += lineAA(abs(length(f) - age * 0.36), 0.03) * (1.0 - age) * step(0.4, r) * uWet.y * 0.5 * fade(0.3);
      }
    }
  }
  if (uSnow.x > 0.0) {
    // Settled snow. Crowns are lit by tone, not by their true slope: their lit lumps carry it.
    float face = leafy ? smoothstep(0.12, 0.26, n.y) : smoothstep(0.3, 0.72, n.y);
    // Evergreens hold it in clumps on their sunny boughs, green showing between.
    if (fol > 1.5 && fol < 2.5) face *= 0.6;
    if (face > 0.0 && open > 0.0) {
      float corner = smoothstep(0.1, 0.5, texture(tShade, (vW.xz + jit - uMap.xy) * uMap.z).r);
      float eave = 0.0, lip = 0.0;
      if (n.y > 0.3 && n.y < 0.95) {
        vec2 down = normalize(n.xz);
        eave = smoothstep(0.2, 0.5, vW.y - heightOver(vW.xz + down * 0.16));
        // The very edge of a roof keeps a thin strip of its own colour under the snow's lip, so the
        // eave line still draws the house.
        lip = smoothstep(0.25, 0.45, vW.y - heightOver(vW.xz + down * 0.045));
      }
      float drift = n2(vW.xz * 1.1 + vW.y * 0.7) * 0.6 + n2(vW.xz * 4.3 + vW.y * 2.0 + 3.0) * 0.4;
      // Melting: the sunny faces first.
      float sun = uSnow.y * smoothstep(0.85, 1.0, s) * 0.25;
      // Streets and squares are trodden and swept: the paving shows down the middle, the snow banked
      // against the walls and kerbs (the contact shade says where they are) and in a few heaps.
      bool paved = top && (pat == 5 || pat == 14 || pat == 23);
      float swept = paved ? (0.92 + 0.3 * n2(vW.xz * vec2(0.7, 2.3) + 7.0)) * smoothstep(0.15, 0.6, uSnow.x) : 0.0;
      float e = uSnow.x * 1.3 * face * open + (drift - 0.5) * 0.45 + corner * (paved ? 0.62 : 0.22) + eave * 0.18 - sun - swept - lip * 0.7;
      float fw = max(fwidth(e), 1e-4);
      float cov = smoothstep(0.5 - fw, 0.5 + fw, e);
      // Before it lies, a dusting: flecks that thicken.
      vec2 dp = vW.xz * 8.0 + vW.y * 3.0; vec2 dc = floor(dp); vec2 df = fract(dp) - 0.5;
      df -= (vec2(h1(dc + 2.0), h1(dc + 9.0)) - 0.5) * 0.6;
      float dust = lineAA(length(df), 0.16) * step(1.0 - smoothstep(0.0, 0.6, uSnow.x) * 0.8, h1(dc + 5.0)) * face * open * fade(0.12);
      snowAmt = max(cov, dust * 0.85);
      // Swept paving is wet and dark with slush.
      if (paved) col *= mix(vec3(1.0), vec3(0.86, 0.88, 0.94), swept * (1.0 - cov));
      // The paper, toned like any surface but cooler in the shade.
      float st = mix(s, 1.0, 0.55);
      vec3 cool = uSnowShade / max(uSnowCol, vec3(1e-3));
      vec3 sc = uSnowCol * st * mix(vec3(1.0), cool, clamp((1.0 - s) * 2.6, 0.0, 1.0));
      // Form: the drifts rise and fall, their hollows a little cool, and the snow thins to blue at its edge.
      sc *= mix(vec3(1.0), cool, (1.0 - drift) * 0.32 + (1.0 - smoothstep(0.5, 0.75, e)) * 0.35);
      col = mix(col, sc, snowAmt);
      pen *= 1.0 - cov * 0.85;
      // A soft inked edge where the snow ends, and faint drift lines on wide snow.
      pen += (1.0 - smoothstep(0.7, 1.7, abs(e - 0.5) / fw)) * uSnowEdge * face * open;
      pen += lineAA(abs(fract(drift * 4.0 + vW.y) - 0.5), 0.02) * cov * 0.07 * fade(0.25) * step(0.9, n.y);
      hatchable = mix(hatchable, hatchable * 0.7, cov);
    }
  }
  return col;
}
`,bu=1392,xu=`
#ifdef SEA
uniform vec4 uOffset;     // xyz: this drawing's region corner in render space (0: the focus); w: it shows once the sea has run this far (\u22121: the open sea itself)
uniform vec4 uWindMap;    // the wind texture this drawing reads: its corner (x, z) and 1 / its size
uniform vec4 uSlabInk;    // the slab's three ink ids, and its corner radius
uniform vec4 uReveal;     // x: how much of the slab's sides is left (1 to 0), y: how far the sea has run out past the slab's edge, z: the sea's level
out float vFront;         // columns behind the front of the water running out (the open sea while it is revealed)
float seaHash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float seaNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(seaHash(i), seaHash(i + vec2(1.0, 0.0)), f.x), mix(seaHash(i + vec2(0.0, 1.0)), seaHash(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
`,Su=`
#ifdef SEA
  vFront = 1e4;
  {
    float id0 = ink.x;
    bool slab = abs(id0 - uSlabInk.x) < 0.5 || abs(id0 - uSlabInk.y) < 0.5 || abs(id0 - uSlabInk.z) < 0.5;
    if (slab) {
      // (Only the focus has a lip to wash away: another region's slab is never drawn.)
      if (uReveal.x <= 0.0 || uOffset.w >= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      // The sides shrink up to the waterline as the sea comes in over them.
      p.y = mix(uReveal.z, p.y, uReveal.x);
    }
    // The water as the sea first opens: the open sea, and a region's own water, are drawn only as far as
    // the front of the water running out; past it every point is drawn back onto the front, a wandering
    // line like the edge of a wash.
    float patv = color.a * 255.0;
    if (patv > 127.5) patv -= 128.0;
    bool wet = (abs(patv - 11.0) < 0.5 || abs(patv - 40.0) < 0.5) && n.y > 0.9;
    if (uReveal.y < 1e5 && (uOffset.w < -0.5 || (uOffset.w >= 0.0 && wet))) {
      vec2 q = p.xz + (uOffset.w >= 0.0 ? uOffset.xz : vec2(0.0));
      float r = uSlabInk.w;
      vec2 c = clamp(q, vec2(r), vec2(48.0 - r));
      vec2 away = q - c;
      vec2 fromMid = q - vec2(24.0);
      // The slab's rounded square at first, rounding out into a wide pool as the water runs on.
      float round = smoothstep(0.0, 60.0, uReveal.y);
      float d = mix(length(away) - r, length(fromMid) - 24.0, round);
      vec2 grad = normalize(mix(normalize(away + 1e-6), normalize(fromMid + 1e-6), round));
      float ang = atan(fromMid.y, fromMid.x + 1e-4);
      float front = uReveal.y + (seaNoise(vec2(ang * 2.6, 3.0)) - 0.5) * min(16.0, uReveal.y * 0.4) + (seaNoise(vec2(ang * 9.0, 7.0)) - 0.5) * min(3.0, uReveal.y * 0.12);
      vFront = max(front - d, 0.0);
      if (d > front) p.xz -= grad * (d - max(front, 0.0));
    } else if (uOffset.w > uReveal.y) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
  }
#endif
`,Cu=`
#ifdef SEA
uniform vec4 uOffset;
uniform vec4 uSea4;       // xy: the render-space corner of region 0; zw: the focus region's corner on the sea, modulo 240
uniform float uChart;     // 0 the sea, to 1 the chart over it
uniform sampler2D tChart; // the chart (sRGB): the whole sea and a margin round it (sea/chart.ts CHART_MARGIN)
uniform sampler2D tNames; // the chart's names: r, g the near names' ink and halo; b, a the far names'
uniform float uFar;       // 0 the near names, to 1 the far ones (the view drawn right back)
uniform sampler2D tInked; // the mist on the water (sea/chart.ts mistField): 1 over the inked regions, falling to 0 past them
uniform vec3 uMist;       // the mist's colour (linear): the paper's
in float vFront;
uniform vec4 uReveal;
uniform vec4 uSlabInk;
uniform float uIdSalt;    // added to the ink ids of this drawing's land and buildings (not its water), so the pen draws between neighbouring regions
bool seaPaper = false;    // this fragment is the chart's paper: no ink id of its own
bool seaWet = false;      // this fragment is the sea's surface: its ink id is the sea's everywhere

// Turned lattices for the water's blooms and mist, so nothing of them lines up with the columns.
const mat2 SEA_ROT_A = mat2(0.8, -0.6, 0.6, 0.8);
const mat2 SEA_ROT_B = mat2(0.28, 0.96, -0.96, 0.28);
const mat2 SEA_ROT_C = mat2(-0.71, 0.70, -0.70, -0.71);
float seaChartOn(){ return uChart; }
/** Watercolour blooms at three sizes on the sea's own positions: 0 to 1, soft. */
float bloomAt(vec2 sea){
  vec2 t = vec2(uTime * 0.02, uTime * 0.011);
  return n2(SEA_ROT_A * sea * 0.022 + t) * 0.5 + n2(SEA_ROT_B * sea * 0.061 + 5.3 - t) * 0.32 + n2(SEA_ROT_C * sea * 0.17 + 2.1) * 0.18;
}

// Value noise that repeats every P cells of its lattice: the water's marks repeat every 240 columns of
// the sea, a whole number of regions, so they run on unbroken from region to region whichever region
// is the focus.
float h1p(vec2 i, float P){ return h1(mod(i, P)); }
float n2p(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1p(i, P), h1p(i + vec2(1.0, 0.0), P), f.x), mix(h1p(i + vec2(0.0, 1.0), P), h1p(i + vec2(1.0, 1.0), P), f.x), f.y); }
// waveMarks (surface.ts) on the periodic lattice: C must divide 240.
float waveMarksP(vec2 p, vec2 r, float C, float j, float seed, float lenA, float lenB, float taper,
                 float wFreq, float wAmp, float wSpeed, float lifeSpeed, float keep, float w, float fw){
  vec2 id = mod(floor(p / C), 240.0 / C);
  vec2 cellAt = floor(p / C);
  float rr = h1(id + seed);
  if (rr < keep) return 0.0;
  vec2 d = p - (cellAt + 0.5) * C - (vec2(h1(id + seed + 1.7), h1(id + seed + 5.3)) - 0.5) * 2.0 * j;
  vec2 lp = vec2(dot(d, r), dot(d, vec2(-r.y, r.x)));
  float len = lenA + rr * lenB;
  float wav = sin(lp.x * wFreq + rr * 6.0 + uTime * wSpeed) * wAmp;
  float life = 0.5 + 0.5 * sin(uTime * lifeSpeed + rr * 40.0);
  return (1.0 - smoothstep(w - fw, w + fw, abs(lp.y - wav))) * smoothstep(len, len - taper, abs(lp.x)) * smoothstep(0.25, 0.7, life);
}

/** The water of the open sea at this fragment (pattern 11 or 40, a top): surface.ts's water, on the sea's own lattice. */
vec3 seaWater(vec3 n, int pat, inout float pen){
  seaWet = true;
  vec2 wxz = vW.xz + uOffset.xz + uSea4.zw;            // the sea position, modulo 240
  vec2 sea = vW.xz + uOffset.xz - uSea4.xy;            // the sea position
  float riv = 0.0;
  vec2 flow = vec2(1.0, 0.0);
  if (pat == 40) {
    vec3 raw = pow(max(vCol, vec3(0.0)), vec3(1.0 / 2.2));
    riv = clamp(raw.r, 0.0, 1.0);
    vec2 fd = raw.gb * 2.0 - 1.0;
    flow = length(fd) > 0.08 ? normalize(fd) : vec2(1.0, 0.0);
  }
  float inRiver = smoothstep(0.55, 0.95, riv);
  float fan = riv * (1.0 - inRiver);
  vec3 c = uSea;
  // Watercolour blooms: three sizes of soft patch, each on its own turned lattice, laid on the sea's own
  // positions (so they neither line up with columns or regions nor move when the focus does).
  float bloom = bloomAt(sea);
  c = mix(c, uSeaDeep, smoothstep(0.38, 0.86, bloom) * 0.42);
  c = mix(c, uShallow, smoothstep(0.62, 0.95, n2(SEA_ROT_B * sea * 0.06 + 11.0 - uTime * vec2(0.004, 0.0))) * 0.16);
  // The channels: the outer three columns of every region, deep water, a shade deeper, the edge wandering.
  vec2 rq = mod(wxz, 48.0);
  vec2 rd = min(rq, 48.0 - rq);
  float dch = min(rd.x, rd.y);
  // The channels: deeper toward the middle of each, over a breadth of some ten columns that wanders, so
  // a player senses deep water between the islands rather than sees a band.
  float chan = 1.0 - smoothstep(0.0, 11.0, dch + (n2(SEA_ROT_A * sea * 0.03) - 0.5) * 9.0);
  // (Fainter drawn back: from far off a deeper band round every region would draw the lattice.)
  c = mix(c, uSeaDeep, chan * chan * 0.2 * (1.0 - inRiver));
  c = mix(c, uSeaDeep * vec3(0.66, 0.9, 0.76), inRiver * 0.85);
  float sd = vEdge + (n2p(wxz * 2.3 + uTime * 0.05, 552.0) - 0.5) * 0.09;
  float sd2 = vEdge + (n2p(wxz * 0.8 + 4.0, 192.0) - 0.5) * 0.6 + (n2p(wxz * 3.1, 744.0) - 0.5) * 0.1;
  float fw2 = max(fwidth(sd2), 1e-4);
  float chartC = 1.0 - inRiver;
  c = mix(c, uShallow, (1.0 - smoothstep(1.3 - fw2, 1.3 + fw2, sd2)) * 0.3 * chartC);
  c = mix(c, uSeaDeep, (1.0 - smoothstep(0.5, 1.5, abs(sd2 - 1.3) / fw2)) * 0.55 * step(vEdge, 3.0) * chartC);
  c = mix(c, uShallow, (1.0 - smoothstep(0.0, mix(0.62, 0.2, inRiver), sd)) * 0.7);
  c = mix(c, uShallow, fan * 0.45 * (0.8 + 0.2 * n2p(wxz * 1.4, 336.0)));
  c *= uSeaKeep;
  vec2 r2 = normalize(uCamRight.xz);
  float fwq = fwidth(dot(wxz, vec2(-r2.y, r2.x))) * 1.2;
  float open = smoothstep(0.25, 0.5, sd) * (1.0 - inRiver);
  float near = fade(0.2) * open;
  if (near > 0.0) c = mix(c, uFoam, waveMarksP(wxz - uTime * 0.07, r2, 0.5, 0.1, 0.0, 0.11, 0.08, 0.05, 26.0, 0.014, 1.5, 0.7, 0.45, 0.011, fwq) * 0.85 * near);
  float far = (1.0 - fade(0.2)) * open;
  if (far > 0.0) c = mix(c, uFoam, waveMarksP(wxz - uTime * 0.155, r2, 2.0, 0.12, 31.0, 0.4, 0.4, 0.2, 5.5, 0.05, 0.9, 0.45, 0.34, max(0.03, 0.75 / PX), fwq) * 0.7 * far);
#ifdef PERSP
  // From the helm: the swell drawn in ink close by, short curved strokes that come and go, thinning
  // with distance (beyond about forty columns the foam marks carry it alone).
  {
    float dist = length(vW + uOffset.xyz - uZOrigin);
    float close = 1.0 - smoothstep(10.0, 42.0, dist);
    if (close > 0.0 && open > 0.0) {
      float ink = waveMarksP(wxz - uTime * vec2(0.11, 0.05), r2, 1.0, 0.25, 17.0, 0.22, 0.3, 0.12, 8.0, 0.035, 1.1, 0.5, 0.5, max(0.012, 0.9 / PX), fwq);
      pen = max(pen, ink * 0.55 * close * open);
    }
  }
#endif
  if (riv > 0.0) {
    float fwf = fwidth(dot(wxz, vec2(-flow.y, flow.x))) * 1.2;
    float wet = smoothstep(0.12, 0.3, sd) * riv;
    float fm = waveMarksP(wxz - flow * uTime * 0.22, flow, 0.5, 0.09, 53.0, 0.12, 0.12, 0.06, 14.0, 0.012, 1.1, 0.8, 0.4, 0.011, fwf) * fade(0.2)
             + waveMarksP(wxz - flow * uTime * 0.3, flow, 1.2, 0.14, 71.0, 0.32, 0.3, 0.14, 4.0, 0.03, 0.8, 0.5, 0.45, max(0.026, 0.8 / PX), fwf) * (1.0 - fade(0.2));
    c = mix(c, uFoam, clamp(fm, 0.0, 1.0) * 0.8 * wet);
    c = mix(c, uShallow, smoothstep(0.35, 0.75, sd) * inRiver * 0.16 * (0.6 + 0.4 * n2p(wxz * 0.9 - flow * uTime * 0.1, 216.0)));
  }
  float rw = max(0.024, 0.9 / PX);
  float ring1 = band(sd - 0.1 - 0.035 * sin(uTime * 1.1), rw);
  float ring2 = band(sd - 0.34 - 0.06 * sin(uTime * 1.1 + 1.4), 0.014) * step(0.42, n2p(wxz * 2.5 + uTime * 0.2, 600.0)) * fade(0.12) * (1.0 - inRiver);
  c = mix(c, uFoam, clamp(ring1 * 0.95 + ring2 * 0.7, 0.0, 1.0));
  // (No pencilled lane down the channels: it ran exactly where two regions meet, a line ruled across
  // the sea at every region's edge.)
  if (uSeasonOn > 0.5) c = seasonWater(c, sd, riv, pat == 11 && vW.y > uSeaY + 0.05, pen);
  // (Nothing stands in a channel; there each region's grounding picture runs out at its own edge, and
  // the two would draw a band where they meet.)
  c *= mix(vec3(1.0), vec3(0.8, 0.84, 0.93), grounding(n) * uGround * smoothstep(0.15, 0.4, sd) * smoothstep(1.5, 2.6, dch));
  // Regions not inked lie under the sea's mist: one soft, still gradient from the water to the paper,
  // thin at its near edge and thickening as it goes. Nothing in it moves and it has no edge: no drifting
  // banks, no pencilled outline (both read as restless clutter on a calm sea).
  {
    float dens = 1.0 - texture(tInked, (sea + 96.0) / ${bu}.0).r;
    c = mix(c, uMist * vec3(0.96, 0.975, 1.0), dens * 0.92);
  }
  // The water running out over the paper as the sea first opens: a dark wet line at its front, a
  // ruffle of foam just behind it.
  if (uReveal.y < 1e5 && uOffset.w != -0.25) {
    // Worked out here, not interpolated: the sea's big far triangles would smear it.
    vec2 q = vW.xz + (uOffset.w >= 0.0 ? uOffset.xz : vec2(0.0));
    float r = uSlabInk.w;
    vec2 away = q - clamp(q, vec2(r), vec2(48.0 - r));
    vec2 fromMid = q - vec2(24.0);
    float round = smoothstep(0.0, 60.0, uReveal.y);
    float d = mix(length(away) - r, length(fromMid) - 24.0, round);
    float ang = atan(fromMid.y, fromMid.x + 1e-4);
    float front = uReveal.y + (n2(vec2(ang * 2.6, 3.0)) - 0.5) * min(16.0, uReveal.y * 0.4) + (n2(vec2(ang * 9.0, 7.0)) - 0.5) * min(3.0, uReveal.y * 0.12);
    float f = front - d + (n2(sea * 0.7) - 0.5) * 0.25;
    if (f < 0.0) {
      // Not reached yet: still the paper.
      seaPaper = true;
      pen = 0.0;
      return uMist;
    }
    c = mix(c, uSeaDeep * vec3(0.78, 0.86, 0.95), 1.0 - smoothstep(0.15, 0.7, f));
    c = mix(c, uFoam, (1.0 - smoothstep(0.0, 0.6, abs(f - 1.2))) * 0.75 * (0.6 + 0.4 * n2(sea * 2.1 + uTime)));
    pen = max(pen, (1.0 - smoothstep(0.0, 0.3, f)) * 0.65);
  }
  // The chart: drawn back far enough, the sea is the sheet of paper it was, inked as a sea chart.
  if (uChart > 0.0) {
    vec2 cuv = (sea + 96.0) / ${bu}.0;
    vec4 ch = texture(tChart, cuv);
    vec3 paperC = mix(uMist, toLinear(ch.rgb), ch.a);
    vec4 nm = texture(tNames, cuv);
    float ink = mix(nm.r, nm.b, uFar), halo = mix(nm.g, nm.a, uFar);
    paperC = mix(paperC, uMist, halo * 0.75);
    paperC = mix(paperC, uInk, ink);
    c = mix(c, paperC, uChart);
    pen *= 1.0 - uChart;
    seaPaper = uChart > 0.5;
  }
  return c;
}
#endif
`,wu=e=>Number.isInteger(e)?e.toFixed(1):e.toFixed(5),Tu=`
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
uniform vec4 uWhirl;
// How far the water stands under the sea's level (../whirl.ts whirlDrop, the same sum).
float whirlDrop(vec2 xz){
  if (uWhirl.z <= 0.0) return 0.0;
  float s = 1.0 - length(xz - uWhirl.xy) / uWhirl.z, q = 1.0 + s / ${wu(jt.out-1)};
  if (q <= 0.0) return 0.0;
  return -uWhirl.z * (s >= 0.0 ? ${wu(jt.dip)} + ${wu(Ft)} * s + ${wu(jt.wall)} * s * s : ${wu(jt.dip)} * q * q);
}
#endif
`,Eu=`
uniform vec4 uWhirl;
vec3 whirlSea(vec3 c, vec2 xz){
  if (uWhirl.z <= 0.0) return c;
  float k = 1.0 - smoothstep(0.92, ${wu(jt.out+.15)}, length(xz - uWhirl.xy) / uWhirl.z);
  return c * mix(vec3(1.0), vec3(0.4, 0.66, 0.82), k * k);
}`,Du=`
#ifdef SEA_FLOAT
  if (uWhirl.z > 0.0 && s > 0 && abs(pat - 44.0) > 0.5 && abs(vOrigin.y - uSeaY) < 0.25) {
    float sunk = whirlDrop(vOrigin.xz);
    if (sunk < -0.3 && vOrigin.y - uSeaY > sunk * 0.5) p.y += whirlDrop(p.xz);
  }
#endif
`,Ou=`
#if defined(SEA_DEPTH) && (defined(PERSP) || defined(BARE))
  if (uWhirl.z > 0.0 && vPat > 10.5 && vPat < 11.5) {
    vec2 hole = vW.xz - uWhirl.xy;
    if (dot(hole, hole) < uWhirl.z * uWhirl.z * ${wu((jt.out-.012)**2)} && abs(vW.y - uSeaY) < 0.1) discard;
  }
#endif
`,ku=`
#ifdef SEA_FLOAT
// Strokes of one size, n of them round: x how much of one is here, y the pen's line down its lower side. psi: which path of the
// water; run: how long it has been on it; g: how fast psi goes by a pixel; most: the widest, of its room.
vec2 whirlStrokes(float psi, float run, float g, float n, float seed, float len, float bare, float most, float pen){
  float q = psi * n / 6.2831853, id = mod(floor(q), n), wide = g * n / 6.2831853;
  float h = h1(vec2(id, seed)), h2 = h1(vec2(id + 0.5, seed + 3.0));
  float fine = 1.0 - smoothstep(0.3, 0.75, wide);
  if (fine <= 0.0) return vec2(0.0);
  float along = run * len + h * 37.0;
  float body = smoothstep(bare, bare + 0.34, n2(vec2(along, h2 * 91.0)));
  if (body <= 0.0) return vec2(0.0);
  float at = fract(q) - 0.5 - (h - 0.5) * 0.3 - 0.1 * sin(along * 2.1 + h2 * 6.0);
  float w = most * body * (0.45 + 0.55 * h2);
  float soft = max(wide * 0.7, 1e-4);
  float in_ = (1.0 - smoothstep(w - soft, w + soft, abs(at))) * min(1.0, w / soft);
  float line = max(pen, wide * 0.8);
  float ink = (1.0 - smoothstep(line * 0.5, line * 0.5 + soft, abs(at - w - line * 0.5))) * smoothstep(0.0, 0.35, body);
  return vec2(in_, ink * (1.0 - in_)) * fine;
}
// The water at vW. lit: its light by the hour that is its own (the foam a little, the throat a cold glow); under 0, the sea's.
vec3 whirlWater(vec3 n, vec3 part, out float lit){
  vec2 v = vW.xz - uWhirl.xy;
  float d = max(length(v), 1e-3), r = uWhirl.z, e = d / r, s = 1.0 - e, off = clamp(-s / ${wu(jt.out-1)}, 0.0, 1.0);
  vec2 R = v / d, T = vec2(-R.y, R.x);
  float psi = atan(v.y, v.x) - ${wu(jt.wind)} * log(e);
  float run = e * e * r / ${wu(2*jt.pace)} + uTime;
  vec2 way = (T - ${wu(jt.wind)} * R) / d;
  float g = abs(dot(way, dFdx(vW.xz))) + abs(dot(way, dFdy(vW.xz)));
  float down = max(fwidth(s), 1e-4), tone = toneOf(n);
  vec3 night = vec3(0.004, 0.012, 0.035);
  // The foam: one stroke from far outside to the throat, outside fewer and thinner the further off.
  vec2 foam = whirlStrokes(psi, run, g, 21.0, 37.0, 0.42, 0.38 + 0.36 * off, 0.26 * (1.0 - 0.65 * off), 0.05);
  vec2 thin = FINE > 0.5 ? whirlStrokes(psi, run, g, 47.0, 53.0, 0.6, 0.36 + 0.4 * off, 0.2 * (1.0 - 0.5 * off), 0.0) : vec2(0.0);
  float laid = max(foam.x, thin.x * 0.9);
  // The lip where it is torn: white where it breaks over, its back the sea heaved up; white water running down from it in tongues.
  float torn = part.r, up = part.b, hollow = step(0.5, part.g);
  vec2 curl = torn > 0.0 ? whirlStrokes(psi, run * 1.2, g, 38.0, 29.0, 0.7, 0.34, 0.34, 0.05) : vec2(0.0);
  float breaks = torn > 0.0 ? smoothstep(-down, down, (up - 0.62 + 0.3 * curl.x + 0.35 * foam.x) * 0.05) * (1.0 - hollow) : 0.0;
  if (s < 0.0) {
    float white = max(breaks, laid);
    lit = white < 0.5 ? -1.0 : 0.42 * uGlow;
    return uFoam * mix(1.0, 0.86, breaks * curl.x) * mix(0.8, 1.0, tone);
  }
  vec2 bands = whirlStrokes(psi, run, g, 9.0, 11.0, 0.16, 0.22, 0.44, 0.02);
  vec2 pales = whirlStrokes(psi, run, g, 13.0, 23.0, 0.24, 0.42, 0.3, 0.025);
  vec2 inks = FINE > 0.5 ? whirlStrokes(psi, run, g, 34.0, 71.0, 0.5, 0.4, 0.11, 0.0) : vec2(0.0);
  // Over the rim it is the sea still, down to where the wall's own strands begin, each at its own depth.
  float pours = 0.025 + 0.05 * (0.5 + 0.5 * sin(psi * 4.0 + 1.0)) + 0.07 * (1.0 - bands.x) + 0.03 * inks.x;
  float tongue = torn * (0.03 + 0.05 * foam.x + 0.05 * thin.x + 0.035 * bands.x);
  if (s < pours && s > tongue && hollow < 0.5 && breaks < 0.5 && max(laid, pales.x * step(0.03, s)) < 0.5) {
    lit = -1.0;
    return uSea;
  }
  // The wall in flat steps, each a deeper blue than the one over it, their edges wandering with the water.
  float st = s + (n2(vec2(run * 0.7, 3.0)) - 0.5) * 0.02 + 0.03 * sin(psi * 2.0) + 0.018 * sin(psi * 5.0 + 1.0);
  vec3 deep = uSeaDeep * vec3(0.42, 0.62, 0.86);
  vec3 c = uSeaDeep * vec3(0.62, 0.8, 0.92);
  c = mix(c, deep, smoothstep(0.15 - down, 0.15 + down, st));
  c = mix(c, deep * vec3(0.42, 0.5, 0.62), smoothstep(0.33 - down, 0.33 + down, st));
  c = mix(c, deep * vec3(0.16, 0.2, 0.32), smoothstep(0.52 - down, 0.52 + down, st));
  float far = smoothstep(0.22, 0.72, s);
  vec3 teal = mix(vec3(0.03, 0.36, 0.45), vec3(0.008, 0.09, 0.16), far), pale = mix(vec3(0.33, 0.72, 0.62), vec3(0.03, 0.24, 0.31), far);
  c = mix(c, teal, bands.x);
  c = mix(c, pale, pales.x * 0.95);
  c *= mix(0.8, 1.0, tone);
  vec3 white = mix(uFoam, vec3(0.2, 0.55, 0.62), smoothstep(0.35, 0.8, s));
  c = mix(c, night, max(max(bands.y * 0.5, pales.y * 0.6), max(foam.y, inks.x * 0.85)) * 0.88);
  c = mix(c, white, laid);
  float lip = torn > 0.0 ? max(breaks, 1.0 - smoothstep(tongue - down, tongue + down, s)) : 0.0;
  if (lip > 0.0) {
    c = mix(c, mix(uFoam, vec3(0.3, 0.68, 0.72), curl.x * 0.7) * mix(0.8, 1.0, tone), lip);
    laid = max(laid, lip);
  }
  // (The hollow under a crest: one flat shade.)
  if (hollow > 0.5) { c = vec3(0.045, 0.3, 0.41); laid = 0.0; }
  // Down the throat, nothing.
  float gone = smoothstep(0.48, 0.76, s);
  c = mix(c, night, gone * (1.0 - 0.3 * laid * (1.0 - smoothstep(0.7, 0.86, s))));
  float cold = smoothstep(0.5, 0.9, s) * uGlow;
  c = mix(c, vec3(0.03, 0.5, 0.62) * (0.5 + 0.7 * laid) * (1.0 - 0.6 * smoothstep(0.9, 1.0, s)), cold * 0.85);
  lit = max(laid * 0.42 * uGlow, cold * 0.9);
  return c;
}
// Pattern 44, whole: what it leaves for the page.
void whirlOut(vec3 n, out vec4 colour, out vec4 id){
  float lit;
  vec3 c = whirlWater(n, toSrgb(vCol), lit);
  id = vec4(normalize(vVN).xy * 0.5 + 0.5, vId);
  if (lit < 0.0) {
    colour = vec4(0.0, 0.0, 0.0, 1.0 / 255.0);
    return;
  }
  // (By night what lies at the sea's level is lit by the moon on the page; a crest over it takes as much here.)
  lit = max(lit, uGlow * 0.85 * smoothstep(0.1, 0.35, vW.y - uSeaY) * step(0.3, lit));
  // (Never less than a tenth its own light: so the page knows it from the open sea, whose ink it shares.)
  colour = vec4(toSrgb(c * uSeaKeep), max(lit, 0.11));
}
#endif
`,Au=`
uniform sampler2D tSeaDepth;  // r: how shallow (0 the deep, 1 the surface), g: how warm (0 cold, 0.5 mild, 1 warm)
uniform vec2 uSeaDepth;       // x: 1 / the chart's columns, y: 1 once the chart's depths are handed
uniform vec3 uSeaRamp[18];    // the bands, deep to shoal (linear): six cold, six mild, six warm
uniform vec4 uSeaBands;       // where the 2nd to 5th bands begin (the 6th: uSeaBand6)
uniform float uSeaBand6;
vec3 seaRampAt(int o, float band){
  int i = min(int(band), 4);
  return mix(uSeaRamp[o + i], uSeaRamp[o + i + 1], band - float(i));
}
// The sea's own colour at a point of the chart, or c where the chart has no depths.
vec3 seaByDepth(vec3 c, vec2 xz){
  if (uSeaDepth.y < 0.5) return c;
  vec2 dw = texture(tSeaDepth, xz * uSeaDepth.x).rg;
  float s = dw.r, w = dw.g * 2.0 - 1.0;
  // Soft-edged steps, as a chart's soundings: each band a flat wash, a narrow blend between.
  float band = clamp((s - uSeaBands.x) / 0.03 + 0.5, 0.0, 1.0) + clamp((s - uSeaBands.y) / 0.03 + 0.5, 0.0, 1.0)
             + clamp((s - uSeaBands.z) / 0.03 + 0.5, 0.0, 1.0) + clamp((s - uSeaBands.w) / 0.03 + 0.5, 0.0, 1.0)
             + clamp((s - uSeaBand6) / 0.03 + 0.5, 0.0, 1.0);
  vec3 mild = seaRampAt(6, band);
  vec3 other = w < 0.0 ? seaRampAt(0, band) : seaRampAt(12, band);
  return mix(mild, other, min(1.0, abs(w)));
}`,ju=`vec3(0.6, 0.71, 0.86)`,Mu=`
// Grounding (shaders/ground.ts): the town's heights seen from above, and the shade baked from them.
uniform sampler2D tHeight;
uniform sampler2D tShade;
uniform vec4 uMap;        // x0, z0, 1 / size, top
uniform float uMapRange;
uniform float uGround;    // strength of the whole effect
uniform float uSlope;     // how steeply the light falls: lower is a longer cast shadow
uniform float uCast;      // strength of the cast shadow`,Nu=`
float heightOver(vec2 xz){ return uMap.w - texture(tHeight, (xz - uMap.xy) * uMap.z).x * uMapRange; }
#ifdef SEA_DEPTH
// (Home 14) How far the opening's storm has lifted the sea at this fragment (./storm.ts sets it; 0 elsewhere): the
// grounding below reads the sea where it lies at rest, or every trough would be in shade.
float gStormLifted = 0.0;
#endif

// How much this point is grounded: 0 open, toward 1 in the deepest contact shade. The lookups are
// nudged by a slow noise, so the edge of the shade wanders like a pencilled one instead of being ruled.
float grounding(vec3 n){
  if (uGround <= 0.0) return 0.0;
  vec2 xz = vW.xz + (vec2(n2(vW.xz * 2.3), n2(vW.xz * 2.3 + 9.0)) - 0.5) * 0.09;
  if (n.y > 0.5) {
    vec4 sh = texture(tShade, (xz - uMap.xy) * uMap.z);
    float contact = smoothstep(0.06, 0.45, sh.r) * 0.72;
    float thrown = smoothstep(uSlope - 0.1, uSlope + 0.1, sh.g * 3.0) * uCast;
#ifdef SEA_DEPTH
    float cover = smoothstep(0.22, 0.5, heightOver(xz) - (vW.y - gStormLifted)) * 0.8;
#else
    float cover = smoothstep(0.22, 0.5, heightOver(xz) - vW.y) * 0.8;       // under a crown, an arch, a deck
#endif
    return max(max(contact, thrown), cover);
  }
  if (abs(n.y) < 0.5 && length(n.xz) > 0.1) {
    vec2 away = normalize(n.xz);
    float up = vW.y - heightOver(xz + away * 0.27);                          // height above the ground at the wall's foot
    float foot = (1.0 - smoothstep(0.0, 0.26, up)) * step(-0.04, up) * 0.7;
    float under = heightOver(vW.xz + away * 0.05) - vW.y;                    // just under an eave or a ledge
    float eave = (1.0 - smoothstep(0.02, 0.2, under)) * step(0.025, under) * 0.7;
    return max(foot, eave);
  }
  return 0.0;
}

// One layer of pencil strokes on a surface. p is a position in the surface's own plane (world
// units) and dir the direction the strokes run in that plane, so the strokes belong to the surface
// and do not slide over it when the view moves. Their spacing on the page still stays near
// uHatchSpacing at every zoom: each time the zoom doubles the spacing halves, and the new strokes
// fade in between the old ones, which stay exactly where they were.
float hatchLayer(vec2 p, vec2 dir, float seed){
  float lod = log2(max(CSS, 1.0) / 32.0);
  float o = floor(lod), fr = lod - o, scr = exp2(fr);
  vec2 q = p * (32.0 * exp2(o) / uHatchSpacing);          // in stroke spacings
  float hv = dot(q, vec2(-dir.y, dir.x)) + (mix(n2(q * 0.16 + seed), n2(q * 0.32 + seed), fr) - 0.5) * 1.1 / scr;
  float ha = dot(q, dir);
  float d = abs(fract(hv) - 0.5);
  float stroke = 1.0 - smoothstep(0.14 / scr, 0.36 / scr, d);
  float between = (1.0 - smoothstep(0.14 / scr, 0.36 / scr, 0.5 - d)) * smoothstep(0.1, 0.9, fr);
  // The pencil lifts here and there: patches of strokes, not a ruled screen.
  float lifted = mix(n2(vec2(hv * 0.9 + seed, ha * 0.2)), n2(vec2(hv * 1.8 + seed, ha * 0.4)), fr);
  return max(stroke, between) * smoothstep(0.3, 0.62, lifted);
}

// One layer of wave marks on the water: a short dash along r (level on the page) in a cell of the
// water C wide in the world, its centre moved by up to j. Only the cell the point is in is read: a
// dash reaches no more than its taper's length past the cell (one cell is a quarter of the cost of
// four, over the whole sea).
float waveMarks(vec2 p, vec2 r, float C, float j, float seed, float lenA, float lenB, float taper,
                float wFreq, float wAmp, float wSpeed, float lifeSpeed, float keep, float w, float fw){
  vec2 id = floor(p / C);
  float rr = h1(id + seed);
  if (rr < keep) return 0.0;
  vec2 d = p - (id + 0.5) * C - (vec2(h1(id + seed + 1.7), h1(id + seed + 5.3)) - 0.5) * 2.0 * j;
  vec2 lp = vec2(dot(d, r), dot(d, vec2(-r.y, r.x)));
  float len = lenA + rr * lenB;
  float wav = sin(lp.x * wFreq + rr * 6.0 + uTime * wSpeed) * wAmp;
  float life = 0.5 + 0.5 * sin(uTime * lifeSpeed + rr * 40.0);
  return (1.0 - smoothstep(w - fw, w + fw, abs(lp.y - wav))) * smoothstep(len, len - taper, abs(lp.x)) * smoothstep(0.25, 0.7, life);
}`,Pu=`
// (Sea 30) A hostile sea (render/sea-wild.ts): each patch of rough water's middle, radius and
// strength (w 0: none). Drawn in the sea's own colours: it heaves in long swells, darker in the troughs, spindrift torn
// off the crests, and lays its own foam; the sea's usual small marks give way to it. (Look 12: a whirlpool is a hole in
// the sea with its own water: ./whirl.ts.)
uniform vec4 uSeaRough[4];
${Bl}
// What seaWild found at the last point: foam to lay (0 to 1), and how much of the sea's usual marks to keep.
float gWildFoam;
float gWildCalm;
vec3 seaWild(vec3 c, vec2 xz){
  gWildFoam = 0.0;
  gWildCalm = 1.0;
  // Rough water: long swells rolling with the wind's way, whitecaps on their crests.
  float rough = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 p = uSeaRough[i];
    if (p.w <= 0.0) continue;
    rough = max(rough, p.w * (1.0 - smoothstep(p.z * 0.5, p.z, length(xz - p.xy))));
  }
  if (rough > 0.001) {
    vec2 dir = vec2(0.844, 0.537), across = vec2(-dir.y, dir.x);
    float along = dot(xz, dir), aside = dot(xz, across);
    // (The crests bend and wander a little along their length, as swells do.)
    float ph = along * 0.5 - uTime * 1.1 + n2(xz * 0.045) * 3.5 + sin(aside * 0.08) * 1.2;
    float sw = sin(ph);
    float crest = pow(0.5 + 0.5 * sw, 3.0), trough = pow(0.5 - 0.5 * sw, 2.0);
    c = mix(c, c * (uSeaDeep / uSea), rough * 0.6);
    c *= 1.0 - rough * 0.36 * trough * vec3(1.0, 0.72, 0.36);   // (Look 09: deeper blue. Darkened evenly it was soot on the water.)
    c = mix(c, c * 1.32, rough * 0.55 * crest);
    // Spindrift: the wind tears the crests into fine broken streaks that run off them its own way, each coming and going
    // at its own time. (Sea 41c: they were long solid strokes along each crest, pointed at both ends; from the helm's
    // high view they lay on the water like blades. In a storm the wind is its sheets' own.)
    float blown = smoothstep(-0.1, 0.85, sw) * rough * fade(0.25);
    if (blown > 0.0) {
      vec2 way = uSheetWay.xy * (dot(uSheetWay.xy, dir) < 0.0 ? -1.0 : 1.0);
      way = normalize(mix(dir, way, uSheet.w));
      vec2 run = xz - dir * uTime * 1.3;
      float fine = max(0.016, 0.55 / PX), soft = 0.9 / PX;
      float torn = waveMarks(run, way, 2.1, 0.22, 83.0, 0.3, 0.55, 0.45, 5.0, 0.03, 0.8, 0.9, 0.3, fine * 1.3, soft)
                 + waveMarks(run + 7.3, way, 1.2, 0.14, 97.0, 0.14, 0.32, 0.25, 9.0, 0.02, 1.1, 1.3, 0.35, fine, soft) * 0.8;
      gWildFoam = max(gWildFoam, blown * min(torn, 1.0) * 0.6);
    }
    gWildCalm = 1.0 - rough * 0.6;
  }
  // (Sea 41) Under a sheet of rain the water is beaten pale, and white with drops: small bursts, each somewhere new.
  vec2 inStorm = xz - uSheet.xy;
  if (uSheet.w > 0.0 && dot(inStorm, inStorm) < (uSheet.z + 12.0) * (uSheet.z + 12.0)) {
    float mottled = n2(xz * 0.7 + 3.0);
    float wet = sheetAt(xz + (mottled - 0.5) * 2.6);
    if (wet > 0.01) {
      float thickly = smoothstep(0.35, 0.65, mottled);
      c = mix(c, dot(uFoam, vec3(0.3333)) * vec3(0.46, 0.68, 0.98), wet * (0.4 + 0.26 * thickly));
      float plain = fade(0.27);
      if (plain > 0.0) {
        vec2 dp = xz * 3.7, di = floor(dp);
        float beat = uTime * 3.1 + fract(dot(di, vec2(0.7548, 0.5698))) * 9.0, now = floor(beat), gone = beat - now;
        float who = h1(di + now * 1.7);
        if (who > 1.0 - wet * (0.3 + 0.6 * thickly)) {
          vec2 df = dp - di - 0.5 - (vec2(fract(who * 57.0), fract(who * 131.0)) - 0.5) * 0.5;
          float drop = 1.0 - smoothstep(0.05, 0.13, abs(length(df * vec2(1.0, 1.5)) - 0.26 * gone));
          gWildFoam = max(gWildFoam, drop * (1.0 - gone * gone) * plain * 0.95);
        }
      }
      gWildCalm *= 1.0 - 0.7 * wet;
    }
  }
  return c;
}`,Fu=`
// The stepped tone for a normal: 1 lit, down to 0.66 facing away.
float toneOf(vec3 n){
  float d = dot(n, uLight);
  return d > 0.75 ? 1.0 : (d > 0.35 ? 0.9 : (d > -0.1 ? 0.79 : (d > -0.42 ? 0.71 : 0.66)));
}
vec3 shade(vec3 c, float s){
  // Shadows drift slightly cool and violet rather than just darker: it reads as paint, not plastic.
  return c * s * mix(vec3(1.0), vec3(0.93, 0.92, 1.06), (1.0 - s) * 3.0);
}`,Iu=`
// (Platform 36) How much of the fine pencil is drawn (../levels.ts: marks); the Free game draws it all.
#ifdef PAGE_GROUND
uniform float uFine;
#define FINE uFine
#else
#define FINE 1.0
#endif
vec3 grassLook(vec3 col, float sandy){
  vec3 grass = col * (0.965 + 0.07 * n2(vW.xz * 0.45 + 3.0));
  // Meadow: wide patches of longer, deeper grass with a wandering edge, so open ground is not one flat green.
  float mfw;
  float meadow = meadowAt(vW.xz, mfw);
  float deep = smoothstep(0.56 - mfw, 0.56 + mfw, meadow);
  grass *= mix(vec3(1.0), vec3(0.93, 0.965, 0.9), deep);
  grass = mix(grass, grass * vec3(0.78, 0.88, 0.74), (1.0 - smoothstep(0.6, 1.6, abs(meadow - 0.56) / mfw)) * 0.5);
  if (FINE > 0.0) {
  vec2 p = vW.xz * 3.6; vec2 c = floor(p); vec2 f = fract(p) - 0.5;
  float r = h1(c);
  f -= (vec2(h1(c + 3.1), h1(c + 7.7)) - 0.5) * 0.5;
  vec2 dir = normalize(vec2(1.0, -1.0) + (r - 0.5) * 1.1);
  float t = clamp(dot(f, dir), -0.15, 0.15);
  float m = STROKE_AA(f - dir * t, vec2(3.6), 0.042) * step(0.34, r);
  // a second, sparser layer: two-stroke tufts
  vec2 p2 = vW.xz * 1.7 + 5.3; vec2 c2 = floor(p2); vec2 f2 = fract(p2) - 0.5;
  float r2 = h1(c2 + 11.0);
  f2 -= (vec2(h1(c2 + 2.3), h1(c2 + 8.9)) - 0.5) * 0.6;
  vec2 d1 = normalize(vec2(0.55, -1.0)), d2 = normalize(vec2(1.0, -0.4));
  float tuft = max(STROKE_AA(f2 - d1 * clamp(dot(f2, d1), 0.0, 0.1), vec2(1.7), 0.016), STROKE_AA(f2 - d2 * clamp(dot(f2, d2), 0.0, 0.085), vec2(1.7), 0.016)) * step(0.5, r2);
  grass = mix(grass, grass * vec3(0.54, 0.73, 0.5), max(m * fade(0.28), tuft * fade(0.5)) * FINE);
  }
  if (uSeasonOn > 0.5) grass = seasonGrass(grass);   // Seasons
  if (FINE <= 0.0) return grass;
  // flowers: rare specks of palette colour
  vec2 p3 = vW.xz * 2.3 + 1.7; vec2 c3 = floor(p3); vec2 f3 = fract(p3) - 0.5;
  float r3 = h1(c3 + 4.0);
  f3 -= (vec2(h1(c3 + 6.1), h1(c3 + 9.7)) - 0.5) * 0.7;
  float dotm = DOT_AA(f3, vec2(2.3), 0.085) * step(0.93, r3) * fade(0.2);
  vec3 fl = r3 > 0.977 ? uFlowerA : (r3 > 0.953 ? uFlowerB : uFlowerC);
  grass = mix(grass, fl, dotm * FINE);
  // From far off single flowers vanish, so they gather into drifts: looser, bigger specks where a slow noise says so.
  float drift = smoothstep(0.55, 0.75, n2(vW.xz * 0.33 + 41.0));
  vec2 p4 = vW.xz * 1.15 + 7.3; vec2 c4 = floor(p4); vec2 f4 = fract(p4) - 0.5;
  float r4 = h1(c4 + 17.0);
  f4 -= (vec2(h1(c4 + 3.3), h1(c4 + 8.1)) - 0.5) * 0.7;
  float speck = DOT_AA(f4, vec2(1.15), max(0.07, 1.25 / PX)) * step(1.0 - 0.55 * drift, r4) * (1.0 - fade(0.2)) * (1.0 - sandy);
  grass = mix(grass, r4 > 0.85 ? uFlowerA : (r4 > 0.7 ? uFlowerB : uFlowerC), speck * 0.8 * FINE);
  // ... and the deeper meadow carries a few darker tussocks.
  vec2 p5 = vW.xz * 0.9 + 3.1; vec2 c5 = floor(p5); vec2 f5 = fract(p5) - 0.5;
  f5 -= (vec2(h1(c5 + 5.3), h1(c5 + 1.1)) - 0.5) * 0.7;
  float tussock = DOT_AA(f5 * vec2(1.0, 1.7), vec2(0.9, 1.53), max(0.09, 1.4 / PX)) * step(0.62, h1(c5 + 23.0)) * deep * (1.0 - fade(0.3));
  grass = mix(grass, grass * vec3(0.8, 0.9, 0.76), tussock * 0.8 * FINE);
  return grass;
}`,Lu=`
uniform vec3 uLight;
uniform float uPx;        // the town's own pixels a world unit (at an eye, a CSS pixel)
uniform float uHatch;
uniform float uHatchSpacing;
uniform float uPencil;
uniform vec3 uCamRight;
uniform vec3 uInkFlat;    // the ink before the grade (linear)
uniform vec3 uSand;
uniform vec3 uSea;
uniform vec3 uSeaDeep;
uniform vec3 uFoam;
uniform vec3 uSeaKeep;
uniform float uSeaY;
uniform vec3 uFlowerA;
uniform vec3 uFlowerB;
uniform vec3 uFlowerC;
${Au}
${Mu}
${_u}
vec3 vW;                  // the point shaded, on the ground under the pixel's middle
vec2 gJx, gJy;            // how far a pixel's step to the right, and up, moves it over the ground (columns)
float cssNow = 1.0, pxNow = 1.0;
float gLine = 1.0;        // a pencilled border's width, of a pixel: as fine as the town's own pixels drew it
#define CSS cssNow
#define PX pxNow
float fade(float period){ return clamp((period * PX - 2.5) / 4.0, 0.0, 1.0); }
// How much a pixel spans of something that rises by g a column (the shader's fwidth, and a little wider).
float span(vec2 g){ return abs(dot(g, gJx)) + abs(dot(g, gJy)); }
// A mark's edge is softened over about a pixel, and a mark thinner than that is drawn that wide: the more so the bigger
// the pixel. So that the page's pixels lay the ink the town's finer ones did, a mark is lighter by as much as it is
// wider: \`inkOf\` is the ink across a stroke of half width w, softened over fw; gFine the town's pixel, of the page's.
float gFine = 1.0;
float inkOf(float w, float fw){
  if (w >= fw) return w;
  float t = 0.5 - 0.5 * w / fw;
  return 2.0 * fw * (0.5 - t + t * t * t - 0.5 * t * t * t * t);
}
float lighter(float w, float fw){ return inkOf(w, fw * gFine) / inkOf(w, fw); }
float markFw(vec2 g){ return max(span(g) * 1.2, 1e-5); }
float strokeAA(vec2 v, vec2 k, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k);
  return (1.0 - smoothstep(w - fw, w + fw, d)) * lighter(w, fw);
}
float dotAA(vec2 v, vec2 k, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k), l = lighter(w, fw);
  return (1.0 - smoothstep(w - fw, w + fw, d)) * l * l;
}
float ringAA(vec2 v, vec2 k, float r, float w){
  float d = length(v), fw = markFw(v / max(d, 1e-4) * k);
  return (1.0 - smoothstep(w - fw, w + fw, abs(d - r))) * lighter(w, fw);
}
#define DOT_AA(v, k, w) dotAA(v, k, w)
#define STROKE_AA(v, k, w) strokeAA(v, k, w)
#define RING_AA(v, k, r, w) ringAA(v, k, r, w)
// The noise and its slope.
vec3 n2g(vec2 p){
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  vec4 c = texelFetch(tHash, ivec2(i) & ${Vr-1}, 0);
  float a = c.y - c.x, b = c.z - c.x, k = c.x - c.y - c.z + c.w;
  return vec3(c.x + a * u.x + b * u.y + k * u.x * u.y, du * vec2(a + k * u.y, b + k * u.x));
}
float meadowAt(vec2 xz, out float fw){
  vec3 a = n2g(xz * 0.21 + 13.0), b = n2g(xz * 1.7 + 5.0);
  fw = max(span(a.yz * 0.21 + b.yz * 0.272) * gLine, 1e-4);
  return a.x + (b.x - 0.5) * 0.16;
}
${Nu}
${Pu}
${Fu}
${vu}
${Iu}

${Eu}
// (Look 11) Whether ./sea-look.ts lays its own patches and swells over this water: then it needs neither the old ones nor the far dashes.
#if defined(LIGHT_MIST) && defined(MIST_LOW)
uniform vec2 uSeaLook;
#define SEA_PLAIN true
#else
#define SEA_PLAIN false
#endif
/** Open water at vW: surface.ts's, away from any shore. */
vec3 openWater(bool plain){
  vec3 c = seaByDepth(uSea, vW.xz);
  if (plain) return c * uSeaKeep;
  if (!SEA_PLAIN) c = mix(c, c * (uSeaDeep / uSea), smoothstep(0.5, 0.8, n2(vW.xz * 0.32 + vec2(uTime * 0.03, 0.0))) * 0.45);
  c = whirlSea(seaWild(c, vW.xz), vW.xz);
  c *= uSeaKeep;
  vec2 r2 = normalize(uCamRight.xz);
  float fw = span(vec2(-r2.y, r2.x)) * 1.2;
  float near = fade(0.2), far = 1.0 - near, wide = max(0.03, 0.75 / PX);
  if (near * gWildCalm > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.07, r2, 0.55, 0.1, 0.0, 0.11, 0.08, 0.05, 26.0, 0.014, 1.5, 0.7, 0.45, 0.011, fw) * lighter(0.011, fw) * 0.85 * near * gWildCalm);
  if (!SEA_PLAIN && far * gWildCalm > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.155, r2, 1.9, 0.12, 31.0, 0.4, 0.4, 0.2, 5.5, 0.05, 0.9, 0.45, 0.34, wide, fw) * lighter(wide, fw) * 0.7 * far * gWildCalm);
  c = mix(c, uFoam, clamp(gWildFoam, 0.0, 1.0) * 0.9);
  if (uSeasonOn > 0.5) {
    c = greySea(c);
    if (uWet.y > 0.0) c = rainOnWater(c);
  }
  return c * mix(vec3(1.0), ${ju}, grounding(vec3(0.0, 1.0, 0.0)) * uGround);
}

/** Open grass at vW: surface.ts's, lying flat and clear of sand, storm and snow. \`tone\` its colour in the light, id its ink. */
vec3 openGrass(vec3 tone, vec2 id, bool land){
  float sandy = 0.0, pen = 0.0;
  float s = toneOf(vec3(0.0, 1.0, 0.0));
  if (land) {
    // (The strand's border, a column off: seen from far enough back it reaches here, as it does in surface.ts.)
    vec3 a = n2g(vW.xz * 1.9), b = n2g(vW.xz * 6.3);
    float e = 1.0 + (a.x - 0.5) * 0.55 + (b.x - 0.5) * 0.14;
    float fw = max(span(a.yz * 1.045 + b.yz * 0.882) * gLine, 1e-4);
    sandy = 1.0 - smoothstep(0.5 - fw, 0.5 + fw, e);
    pen = (1.0 - smoothstep(0.7, 1.6, abs(e - 0.5) / fw)) * 0.32;
  }
  vec3 col = grassLook(tone, sandy);
  if (sandy > 0.0) col = mix(col, shade(uSand, s) * (0.975 + 0.05 * n2(vW.xz * 0.7)), sandy);
  if (uSeasonOn > 0.5 && uWet.x > 0.0) {
    vec2 jit = (vec2(n2(vW.xz * 2.3), n2(vW.xz * 2.3 + 9.0)) - 0.5) * 0.09;
    float open = 1.0 - smoothstep(0.03, 0.16, heightOver(vW.xz + jit) - vW.y);
    col *= mix(vec3(1.0), uWetTint, uWet.x * mix(0.3, 1.0, open));
  }
  float ang = 0.35 + (h1(id * 91.7) - 0.5) * 0.4;
  float depth = s > 0.95 ? 0.22 : (s > 0.85 ? 0.5 : (s > 0.75 ? 0.8 : 1.0));
  float gnd = grounding(vec3(0.0, 1.0, 0.0)) * uGround;
  col *= mix(vec3(1.0), vec3(0.76, 0.77, 0.9), gnd);
  depth = max(depth, gnd * 1.15);
  if (FINE > 0.0) col *= 1.0 - uHatch * hatchLayer(vW.xz, vec2(cos(ang), sin(ang)), 0.0) * depth * 0.17 * FINE;
  return mix(col, uInkFlat, clamp(pen * uPencil, 0.0, 1.0));
}

/** Puts vW where the pixel's ray (from o along d) meets the level y, and says how far a pixel reaches there. */
void groundUnder(vec3 o, vec3 d, float y){
  float t = (y - o.y) / d.y;
  vec3 p = o + d * t;
  vW = vec3(p.x, y, p.z);
  // (A hair under a whole pixel: the town's finer pixels, averaged, drew a mark's edge that sharp.)
  vec3 sx = uRight * (1.84 / uOut.x), sy = uUp * (1.84 / uOut.y);
#ifdef PERSP
  sx *= t; sy *= t;
  cssNow = uFocal / max(t, 1e-3);
  pxNow = cssNow * uPx;
#else
  cssNow = uCss;
  pxNow = uPx;
#endif
  gJx = sx.xz - d.xz * (sx.y / d.y);
  gJy = sy.xz - d.xz * (sy.y / d.y);
}

#ifdef PAGE_GROUND
// (Platform 36) Where the ground marked for the page meets ground of the same piece that shaded itself, a pixel here and there
// is shaded wrong (its neighbours in the card's block of four had left the shader: it knows no slope), a row of dots with no
// grass drawn over it. Such a one, unlike the shaded one beyond it and marked on its other side, is drawn as that one.
ivec2 seamStep(ivec2 p, ivec2 by, vec3 c, vec2 own){
  vec4 a = texelFetch(tColor, p + by, 0), b = texelFetch(tColor, p - by, 0);
  bool m = a.a > 0.0 && a.a < 3.5 / 255.0, n = b.a > 0.0 && b.a < 3.5 / 255.0;
  if (m == n) return ivec2(0);
  ivec2 to = m ? -by : by;
  vec3 d = abs((m ? b.rgb : a.rgb) - c);
  if (max(d.r, max(d.g, d.b)) < 0.03) return ivec2(0);
  return own == texelFetch(tId, p + by, 0).zw && own == texelFetch(tId, p - by, 0).zw ? to : ivec2(0);
}
#endif

vec4 pageGround(vec2 uv, bool hidden){
  ivec2 size = textureSize(tColor, 0);
#ifdef PAGE_GROUND
  if (FINE <= 0.0) {
    ivec2 p = clamp(ivec2(floor(uv * vec2(size))), ivec2(1), size - 2);
    vec4 c = texelFetch(tColor, p, 0);
    if (c.a <= 0.0) {
      vec2 own = texelFetch(tId, p, 0).zw;
      ivec2 to = seamStep(p, ivec2(0, 1), c.rgb, own);
      if (to == ivec2(0)) to = seamStep(p, ivec2(1, 0), c.rgb, own);
      uv += vec2(to) / vec2(size);
    }
  }
#endif
  vec2 st = uv * vec2(size) - 0.5;
  ivec2 b = ivec2(floor(st));
  vec2 f = st - vec2(b);
  vec4 sum = vec4(0.0);
  vec3 tone = vec3(0.0);
  float sea = 0.0, grass = 0.0;
  ivec2 at = b;
  bool land = false;
  gFine = uOut.x / float(size.x) / 0.92;
  gLine = max(gFine, 0.7);
  // One look at the four together settles most pixels: none of them marked (their alphas nothing), or all of them open
  // sea (the least mark, and it leaves no colour: nothing else drawn is wholly black).
  vec4 four = texture(tColor, uv);
  if (four.a <= 0.0) return four;
  if (four.a < 1.5 / 255.0 && four.r + four.g + four.b <= 0.0) sea = 1.0;
  else {
    // The rest read in one go, with no loop and no branch for each: the reading was dearer than the water's shading.
    vec4 w = vec4(1.0 - f.x, f.x, 1.0 - f.x, f.x) * vec4(1.0 - f.y, 1.0 - f.y, f.y, f.y);
    w *= step(0.0011, w);
    ivec2 q0 = clamp(b, ivec2(0), size - 1), q3 = clamp(b + 1, ivec2(0), size - 1), q1 = ivec2(q3.x, q0.y), q2 = ivec2(q0.x, q3.y);
    vec4 c0 = texelFetch(tColor, q0, 0), c1 = texelFetch(tColor, q1, 0), c2 = texelFetch(tColor, q2, 0), c3 = texelFetch(tColor, q3, 0);
    vec4 kind = floor(vec4(c0.a, c1.a, c2.a, c3.a) * 255.0 + 0.5);
    vec4 isSea = vec4(equal(kind, vec4(1.0))) * w;
    vec4 isGrass = (vec4(equal(kind, vec4(2.0))) + vec4(equal(kind, vec4(3.0)))) * w;
    vec4 own = w - isSea - isGrass;
    sea = dot(isSea, vec4(1.0));
    grass = dot(isGrass, vec4(1.0));
    sum = c0 * own.x + c1 * own.y + c2 * own.z + c3 * own.w;
    if (grass > 0.0) {
      tone = c0.rgb * isGrass.x + c1.rgb * isGrass.y + c2.rgb * isGrass.z + c3.rgb * isGrass.w;
      float best = max(max(isGrass.x, isGrass.y), max(isGrass.z, isGrass.w)), its = kind.x;
      at = q0;
      if (isGrass.x < best) {
        if (isGrass.y == best) { at = q1; its = kind.y; }
        else if (isGrass.z == best) { at = q2; its = kind.z; }
        else { at = q3; its = kind.w; }
      }
      land = its == 2.0;
    }
  }
  if (sea + grass <= 0.0) return sum;
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
  vec3 o = uEye, d = uForward + uRight * ndc.x + uUp * ndc.y;
#else
  vec3 o = uEye + uRight * ndc.x + uUp * ndc.y, d = uForward;
#endif
  d.y = min(d.y, -1e-5);
  if (sea > 0.0) {
    groundUnder(o, d, uSeaY);
    sum.rgb += toSrgb(openWater(hidden)) * sea;
  }
  if (grass > 0.0) {
    if (hidden) sum.rgb += tone;
    else {
      // (Its level, from the depth of the grass in the pixel; then the pixel's own ray down to that level.)
      vec2 nq = (vec2(at) + 0.5) / vec2(size) * 2.0 - 1.0;
      float dg = texelFetch(tDepth, at, 0).x;
#ifdef PERSP
      float y = uEye.y + (uForward.y + uRight.y * nq.x + uUp.y * nq.y) * linZ(dg);
#else
      float y = uEye.y + uRight.y * nq.x + uUp.y * nq.y + uForward.y * (uNear + dg * uDepthRange);
#endif
      groundUnder(o, d, y);
      sum.rgb += toSrgb(openGrass(toLinear(tone / grass), texelFetch(tId, at, 0).zw, land)) * grass;
    }
  }
  return sum;
}`,Ru=`uLight.uPx.uHatch.uHatchSpacing.uPencil.uSand.uCamRight.uSea.uSeaDeep.uFoam.uSeaKeep.uSeaY.uFlowerA.uFlowerB.uFlowerC.tSeaDepth.uSeaDepth.uSeaRamp.uSeaBands.uSeaBand6.uSeaRough.uSheet.uSheetWay.tHeight.tShade.uMap.uMapRange.uGround.uSlope.uCast.uWhirl.uFine.uSeaLook.uSeasonOn.uSeason.uWet.uGrassRef.uSpringGreen.uSpringMix.uAutumnGrass.uAutumnGrassMix.uFrost.uSnowCol.uWetTint`.split(`.`),zu=e=>`#define PAGE_GROUND 1\n${e}`,Bu=`
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
#ifdef BAKED_NOISE
${Wr(`n2`,`tHash`,Vr)}
#else
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
#endif
`,Vu=`
vec3 toLinear(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
vec3 toSrgb(vec3 c){ c = max(c, vec3(0.0)); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
`,Hu=`
precision highp float;
precision highp int;
precision highp sampler2D;

in vec3 position;
in vec4 normal;   // xyz, sway in w
in vec4 color;    // rgb (sRGB), pattern id / 255 in a
in vec2 ink;      // ink id, edge distance * 256
in float slot;    // 0 = fixed; otherwise a row of the slot table

uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform sampler2D uSlots;
uniform sampler2D uWind;
uniform float uTime;
uniform float uSway;
uniform float uZStep;     // the coplanar tie-break: one level, in clip-space depth
uniform vec3 uZOrigin;    // depth, worked out near the numbers it works on: the camera's target ...
uniform vec3 uZAxis;      // ... and the way it looks, over half the depth range
uniform float uBulbCss;   // Seasons: CSS pixels per world unit, for the bulbs' least size
#ifdef PERSP
uniform float uFocal;     // fly mode: CSS pixels per world unit at a distance of one
#endif

out vec3 vW;
out vec3 vN;
out vec3 vVN;
out vec3 vCol;
out float vEdge;
flat out vec4 vParams;
flat out float vPat;
flat out vec2 vId;
flat out vec3 vOrigin;   // the slot's origin in the world (a glow centre)
flat out float vCut;     // EDGECUT: 1 if this is cut off at the edge of the map (2: and its cross-section filled)
#ifdef PERSP
// Fly mode: the distance along the view (uZOrigin is the eye, uZAxis the unit forward), interpolated
// exactly (it is affine in the world) and written as the fragment's depth; and the tie-break level.
out float vLin;
flat out float vTie;
#endif

${gu}
${xu}
${Vu}
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
uniform float uSeaY;   // (Home 14) the waterline, for the storm's sea (./storm.ts)
#endif
#ifdef SEA_FLOAT
flat out vec2 vFloat;  // (Home 14) how far the storm's sea has lifted this floating thing, and 1 if it floats by its own reckoning
#endif
${zr}
${Tu}

void main(){
  vec3 p = position;
  vec3 n = normal.xyz;
  vec4 params = vec4(1.0, 0.0, 0.0, 0.0);
  vOrigin = vec3(0.0);
  int s = int(slot + 0.5);
  if (s > 0) {
    ivec2 at = ivec2((s & 63) * 4, s >> 6);
    vec4 r0 = texelFetch(uSlots, at, 0);
    vec4 r1 = texelFetch(uSlots, at + ivec2(1, 0), 0);
    vec4 r2 = texelFetch(uSlots, at + ivec2(2, 0), 0);
    params = texelFetch(uSlots, at + ivec2(3, 0), 0);
    vOrigin = vec3(r0.w, r1.w, r2.w);
    p = vec3(dot(r0.xyz, position) + r0.w, dot(r1.xyz, position) + r1.w, dot(r2.xyz, position) + r2.w);
    n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n));
  }
${Su}
  float pat = color.a * 255.0;
  // The AIRBORNE bit (src/gen/airborne.ts) only matters to the grounding picture.
  bool aloft = pat > 127.5;
  if (aloft) pat -= 128.0;
  // The edge of the map is a wall things pass through (EDGECUT, the movers): anything that moves on the
  // water is cut off there; things in the air only when their instance asks (params.w < 0: escort gulls),
  // and an instance with params.w < -1.5 (a ship crossing the edge) has its cross-section filled.
  vCut = s > 0 && (!aloft || params.w < -0.5) ? (params.w < -1.5 ? 2.0 : 1.0) : 0.0;
#if defined(CAP)
  if (vCut < 1.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#endif
  // Three passes share this shader and each draws its own triangles: the page (everything solid),
  // OVERLAY (light beams and mist) and GHOST (the preview: slots whose glow is negative).
  bool beam = abs(pat - 27.0) < 0.5 || abs(pat - 28.0) < 0.5;
  bool ghost = params.x < -0.5;
#if defined(GHOST)
  if (!ghost || beam) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#elif defined(OVERLAY)
  if (!beam || ghost) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#else
  if (beam || ghost) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
#endif
${li}
${Du}
  float len = length(n);
  n = len > 0.0 ? n / len : vec3(0.0, 1.0, 0.0);

#ifdef BARE
  vRest = p;   // Seasons: where the point is at rest, for the falling leaves' dissolve
#endif
  // Seasons: a festival bulb (edge 207, src/gen/foliage.ts) never draws smaller than a couple of pixels.
#ifdef PERSP
  // (Fly mode: the scale of the page at the bulb's own distance from the eye.)
#ifdef SEA
  float bulbCss = uFocal / max(dot(p + uOffset.xyz - uZOrigin, uZAxis), 1e-3);
#else
  float bulbCss = uFocal / max(dot(p - uZOrigin, uZAxis), 1e-3);
#endif
#else
  float bulbCss = uBulbCss;
#endif
  if (abs(ink.y / 256.0 - 207.0) < 0.5) p += n * max(0.0, 2.2 / max(bulbCss, 1.0) - 0.04);
  // Wind: the same field every behaviour samples, so a gust crosses baked trees and moving flags together.
  float sway = max(normal.w, 0.0);
  if (sway > 0.0) {
#ifdef SEA
    vec2 w = (textureLod(uWind, (p.xz + uOffset.xz - uWindMap.xy) * uWindMap.z, 0.0).rg * 2.0 - 1.0) * 1.25;
#else
    vec2 w = (textureLod(uWind, (p.xz + 8.0) / 64.0, 0.0).rg * 2.0 - 1.0) * 1.25;
#endif
    float st = length(w);
    // A fixed rate: a rate that followed the strength would spin the phase (uTime is large) and make
    // everything shiver as a gust arrived, instead of leaning into it.
    float ph = uTime * 2.1 + p.x * 0.9 + p.z * 1.3 + params.y;
    vec2 d = w * (0.55 + 0.45 * sin(ph)) + vec2(-w.y, w.x) * 0.25 * sin(ph * 1.7 + 1.3);
    p.xz += d * sway * uSway;
    p.y -= st * sway * uSway * 0.15 * (0.5 + 0.5 * sin(ph));
  }

  vW = p;
  vN = n;
  vVN = mat3(viewMatrix) * n;
  vCol = toLinear(color.rgb);
  vEdge = ink.y / 256.0;
  vParams = params;
  vPat = pat;
  float id = ink.x;
  vId = vec2(floor(id / 256.0), mod(id, 256.0)) / 255.0;
#ifdef SEA
  // (vW stays in the region's own space; the drawing is put at its place on the sea here.)
  p += uOffset.xyz;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
#ifdef PERSP
  vLin = dot(p - uZOrigin, uZAxis);
  vTie = floor(fract(id * 0.6180339) * 24.0);
#ifdef REVZ
  // A reversed depth buffer in floating point (index.ts): depth is relatively as fine near as far,
  // and the coplanar tie-break is relative too: each ink id a few float steps nearer the eye.
  gl_Position.z += vTie * uZStep * gl_Position.z;
#endif
  return;
#endif
  // The same depth as the matrices give (the camera is orthographic), but measured from the target
  // rather than from the eye 200 units away, where a float's rounding is a whole step of the depth
  // buffer: two surfaces in one plane then come out equal, not a step apart one way or the other.
  gl_Position.z = dot(p - uZOrigin, uZAxis) * gl_Position.w;
  // Two surfaces in the same plane (a coping flush with a wall top, a floor laid on a terrace) would
  // otherwise trade pixels as the view turns, and where their ink ids differ every traded pixel draws
  // a seam: a scribble that flickers over the face. Each ink id is nudged toward the eye by its own
  // few depth steps (index.ts, Z_STEP), so one of the two always wins, whichever way the camera looks.
  gl_Position.z -= floor(fract(id * 0.6180339) * 24.0) * uZStep * gl_Position.w;
}
`,Uu=`
precision highp float;
precision highp int;
precision highp sampler2D;

in vec3 vW;
in vec3 vN;
in vec3 vVN;
in vec3 vCol;
in float vEdge;
flat in vec4 vParams;
flat in float vPat;
flat in vec2 vId;
flat in vec3 vOrigin;
flat in float vCut;
#ifdef SEA_FLOAT
flat in vec2 vFloat;
#endif
#ifdef PERSP
in float vLin;
flat in float vTie;
uniform float uFocal;     // CSS pixels per world unit at a distance of one
uniform vec2 uClip;       // near, far
uniform float uZStep;
uniform vec3 uZOrigin;    // the eye
#endif

uniform vec3 uLight;
uniform float uSlab;      // the slab's corner radius: the map's edge is a rounded square
uniform float uMapHalf;   // half the map's width (24 on the island; one world)
#ifdef LIGHT_MIST
${ci}
#endif
uniform float uTime;
uniform float uPx;        // device pixels per world unit in the render target
uniform float uCss;       // CSS pixels per world unit
uniform vec3 uCamRight;
uniform vec3 uCamUp;
uniform float uPencil;
uniform float uHatch;
uniform float uHatchSpacing;
uniform float uGlow;      // 0 by day to 1 at night
// Palette colours the patterns need (linear).
uniform vec3 uInk;
uniform vec3 uSand;
uniform vec3 uDirt;
uniform vec3 uSea;
uniform vec3 uSeaDeep;
uniform vec3 uShallow;
uniform vec3 uFoam;
uniform vec3 uSeaKeep;    // multiplies the sea: undoes most of a warm tint's pull toward grey
uniform float uSeaY;      // the waterline
#ifdef SEA_DEPTH
// (World 10) Empire's sea by its depth (index.ts, the chart's shelf): deep water darker, the shelves blue-green, the
// shoals pale, in bands, each region's water its own (cold, mild, warm). Compiled only into the Empire's materials.
${Au}
#endif
uniform vec3 uWhite;
uniform vec3 uTimber;
uniform vec3 uLamp;
uniform vec3 uFlowerA;
uniform vec3 uFlowerB;
uniform vec3 uFlowerC;
${Mu}
#if defined(OVERLAY) || defined(GHOST)
uniform sampler2D tDepth;
uniform vec2 uCanvas;
uniform vec3 uStar;
uniform vec3 uMagic;
uniform vec3 uRed;
uniform vec3 uTint;
uniform vec3 uLift;
#endif
#ifdef OVERLAY
out vec4 oColor;
#else
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
#endif

${Bu}
${Vu}

// The scale of the page at this fragment. The orbit camera has one for the whole picture; the fly
// camera's falls off with distance, so patterns, hatching and fading follow each surface's own size on screen.
#ifdef PERSP
float cssNow = 1.0;
float pxNow = 1.0;
#define CSS cssNow
#define PX pxNow
#else
#define CSS uCss
#define PX uPx
#endif

${Nu}
float lineAA(float d, float w){ float fw = fwidth(d) * 1.2; return 1.0 - smoothstep(w - fw, w + fw, d); }
#define DOT_AA(v, k, w) lineAA(length(v), w)
#define STROKE_AA(v, k, w) lineAA(length(v), w)
#define RING_AA(v, k, r, w) lineAA(abs(length(v) - (r)), w)
float fadeAt(float period);

// Earth: speckles and strata. Returns the toned colour; the pencil marks come back in pen.
vec3 earthLook(vec3 c, out float pen){
  vec2 p = vec2(vW.x + vW.z, vW.y) * vec2(5.0, 7.0); vec2 ci = floor(p); vec2 f = fract(p) - 0.5;
  float r = h1(ci);
  pen = lineAA(length(f - (vec2(h1(ci + 2.0), h1(ci + 9.0)) - 0.5) * 0.6), 0.07) * step(0.62, r) * 0.35 * fadeAt(0.14);
  pen += lineAA(abs(fract(vW.y * 2.2 + sin((vW.x + vW.z) * 1.3) * 0.08) - 0.5), 0.012) * 0.25;
  return c * (0.97 + 0.06 * n2(vec2(vW.x + vW.z, vW.y * 3.0)));
}

// Rock. Everything is a function of the world position alone (no "along the wall" coordinate), so
// beds and cracks carry on unbroken round the curve of a cliff.
vec3 rockLook(vec3 c, bool top, out float pen){
  if (top) {
    // a flat of bare rock: blotchy, with a few wandering cracks
    vec2 p = vW.xz;
    c *= 0.95 + 0.1 * n2(p * 1.3);
    float v = abs(fract(p.x * 0.7 + p.y * 0.45 + n2(p * 0.9) * 1.4) - 0.5);
    pen = lineAA(v, 0.012) * smoothstep(0.45, 0.7, n2(p * 0.5 + 7.0)) * 0.3 * fadeAt(0.5);
    return c;
  }
  // Beds: tilted a few degrees, sagging a little, each of its own thickness and tone.
  float bed = vW.y * 2.2 + vW.x * 0.15 + vW.z * 0.1 + 0.4 * n2(vec2(vW.x + vW.z * 0.7, vW.y * 0.6) * 0.5);
  bed += 0.5 * n2(vec2(bed * 0.85, 3.7));
  float row = floor(bed), f = fract(bed);
  c *= 0.925 + 0.12 * h1(vec2(row, 5.0));
  c *= 1.0 - 0.06 * smoothstep(0.7, 1.0, f);                       // each bed darkens toward its underside
  c *= 0.97 + 0.06 * n2(vec2(vW.x * 0.8 + vW.z, vW.y * 2.0) * 1.6);
  float ax = vW.x * 0.83 + vW.z * 0.61;                            // runs along any face
  float lifted = smoothstep(0.3, 0.5, n2(vec2(ax * 0.9 + row * 3.1, row * 1.7)));   // the pencil lifts along a bed line
  float line = lineAA(0.5 - abs(f - 0.5), 0.02) * lifted;
  // Cracks: three or four to a face, each wandering down part of it.
  float cx = ax * 0.72;
  float ci = floor(cx), cr = h1(vec2(ci, 9.0));
  float wob = (n2(vec2(vW.y * 1.6 + ci * 5.0, ci)) - 0.5) * 0.34 + (n2(vec2(vW.y * 6.0, ci * 3.0)) - 0.5) * 0.07 + (cr - 0.5) * 0.3;
  float d = abs(fract(cx) - 0.5 - wob) / 0.72;
  float fwc = fwidth(cx) / 0.72 * 1.2 + 1e-4;                      // from the unbroken coordinate: no hairline between cells
  float reach = smoothstep(0.34, 0.52, n2(vec2(ci * 7.0, vW.y * 0.5 + cr * 9.0)));
  float crack = (1.0 - smoothstep(0.017 - fwc, 0.017 + fwc, d)) * step(0.28, cr) * reach;
  // and a short scratch here and there off a bed line
  vec2 sp = vec2(ax * 2.3, bed * 1.0); vec2 si = floor(sp); vec2 sf = fract(sp) - 0.5;
  float scratch = lineAA(abs(sf.x * 0.5 + sf.y * 0.25), 0.02) * step(abs(sf.y), 0.32) * step(0.8, h1(si + 3.0));
  pen = max(max(line * 0.4, crack * 0.5), scratch * 0.26 * fadeAt(0.3)) * fadeAt(0.25);
  return c;
}
#ifdef SEA_DEPTH
// (World 19) The stone of a place: blue-grey slate in the cold, rosy granite between, buff sandstone in the warm, wandering a little.
vec3 stoneTint(){
  float warm = uSeaDepth.y > 0.5 ? texture(tSeaDepth, vW.xz * uSeaDepth.x).g : 0.5;
  float k = clamp(smoothstep(0.0, 0.5, warm) + (n2(vW.xz * 0.013 + 31.0) - 0.5) * 0.36, 0.0, 1.0);
  return k < 0.5 ? mix(vec3(0.80, 0.93, 1.13), vec3(1.045, 0.965, 0.95), k * 2.0) : mix(vec3(1.045, 0.965, 0.95), vec3(1.1, 0.985, 0.81), k * 2.0 - 1.0);
}
// (World 19) The upright faces of steep rock (src/gen/terrain/crag.ts): square columns of stone, no two as wide, each broken
// across at its own heights, so no line runs along a level. \`under\`: how far under the lip; \`green\`: grass hangs over it.
vec3 cragLook(vec3 c, vec3 turf, vec2 across, float under, float green, out float pen){
  float a = dot(vW.xz, across), plane = floor(dot(vW.xz, vec2(across.y, -across.x)) * 2.0 + 0.5);
  c *= stoneTint();
  // Which column: joints about 0.8 apart, each moved by its own amount.
  float u = a / 0.8, i = floor(u);
  float j0 = i + 0.5 * h1(vec2(i, plane)), j1 = i + 1.0 + 0.5 * h1(vec2(i + 1.0, plane));
  if (u < j0) { j1 = j0; i -= 1.0; j0 = i + 0.5 * h1(vec2(i, plane)); }
  float l = (u - j0) * 0.8, r = (j1 - u) * 0.8;                    // to its two sides
  float id = h1(vec2(i * 1.7 + 3.0, plane + 11.0)), idL = h1(vec2((i - 1.0) * 1.7 + 3.0, plane + 11.0)), idR = h1(vec2((i + 1.0) * 1.7 + 3.0, plane + 11.0));
  // Its stones: each 1 to 2 tall, the breaks a little out of level.
  float tall = 1.0 + id * 1.1, v = (vW.y + id * 7.0 + (l - 0.4) * (idL - 0.5) * 0.25) / tall, row = floor(v), f = fract(v);
  float stone = h1(vec2(i + row * 5.3, plane + row));
  c *= 0.915 + 0.1 * id + 0.075 * stone;
  c *= 0.965 + 0.07 * n2(vec2(a * 1.4, vW.y * 1.1) + plane);
  // The column beside it stands out: its shadow falls along the joint; else this one's edge catches the light.
  float soft = max(fwidth(a), 0.02);
  c *= 1.0 - 0.15 * step(0.12, idL - id) * (1.0 - smoothstep(0.1 - soft, 0.1 + soft, l));
  c *= 1.0 + 0.07 * step(0.12, id - idR) * (1.0 - smoothstep(0.07 - soft, 0.07 + soft, r));
  c *= 1.0 - 0.09 * smoothstep(0.86, 1.0, f);
  c *= 1.0 + 0.07 * (1.0 - smoothstep(0.1, 0.5, under));           // the lip in the light
  // Ink: the joints, lifting here and there; the breaks across, on some; a crack in a stone or two.
  float w = fwidth(a) * 1.2 + 1e-4;
  float joint = (1.0 - smoothstep(0.013 - w, 0.013 + w, min(l, r))) * smoothstep(0.3, 0.5, n2(vec2((l < r ? i : i + 1.0) * 3.7, vW.y * 0.8 + plane)));
  float across1 = lineAA(min(f, 1.0 - f) * tall, 0.013) * step(0.35, h1(vec2(i, row + step(0.5, f) + plane * 3.0)));
  float cw = l - 0.38 - (n2(vec2(vW.y * 2.6, i * 3.0 + row)) - 0.5) * 0.42;
  float crack = lineAA(abs(cw), 0.009) * step(0.66, stone) * smoothstep(0.42, 0.55, n2(vec2(vW.y * 1.3 + stone * 9.0, i)));
  pen = max(max(joint * 0.55, across1 * 0.42) * fadeAt(0.4), crack * 0.38 * fadeAt(0.3));
  // Moss in the damp of it, and the grass of the ledge hanging over the lip in tufts.
  float moss = smoothstep(0.62, 0.74, n2(vec2(a * 0.8, vW.y * 0.55) + plane * 1.7) + 0.12 * (n2(vec2(a, vW.y) * 5.0) - 0.5)) * green;
  c = mix(c, c * vec3(0.86, 0.98, 0.74), moss * 0.75);
  float hang = 0.09 + 0.1 * n2(vec2(a * 7.0, plane)) + 0.5 * smoothstep(0.62, 0.95, n2(vec2(a * 1.7, plane + 5.0))) * (0.5 + 0.5 * n2(vec2(a * 11.0, 3.0)));
  float hw = max(fwidth(under), 1e-3), grass = (1.0 - smoothstep(hang - hw, hang + hw, under)) * green;
  c = mix(c, turf, grass);
  pen = mix(pen, 0.0, grass) + (1.0 - smoothstep(0.7, 1.7, abs(under - hang) / hw)) * green * 0.3 * fadeAt(0.3);
  return c;
}
#endif
float band(float d, float w){ float fw = fwidth(d) * 1.2; return 1.0 - smoothstep(w - fw, w + fw, abs(d)); }
// Marks whose period shrinks to a couple of pixels fade out instead of turning to noise.
float fade(float period){ return clamp((period * PX - 2.5) / 4.0, 0.0, 1.0); }
float fadeAt(float period){ return fade(period); }
${zr}
${Tu}
${Yr}
#ifdef SEA_DEPTH
${Pu}
#endif

${Fu}
${yu}
float meadowAt(vec2 xz, out float fw){
  float meadow = n2(xz * 0.21 + 13.0) + (n2(xz * 1.7 + 5.0) - 0.5) * 0.16;
  fw = max(fwidth(meadow), 1e-4);
  return meadow;
}
${Iu}
${ku}

/** Signed distance from the map's edge (a rounded square 48 across): negative inside, positive beyond. */
float mapEdge(vec2 p) {
  vec2 q = abs(p - vec2(uMapHalf)) - vec2(uMapHalf - uSlab);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uSlab;
}
${Cu}
#if defined(PERSP) && (defined(SEA_DEPTH) || defined(SEA_FLOAT))
// (Fighting 25) Seeing into a walled water from the helm (the Drowned Cathedral's nave), as into a doll's house: what
// stands between the eye and the water's box is not drawn above a low stub. uInto: the box (x0, z0, x1, z1); uIntoBy: how
// far round it that holds, the stub's height, how much (0: off), the height things that move are cut from.
uniform vec4 uInto;
uniform vec4 uIntoBy;
// (World 24) Or a round wall instead of a box's front: uIntoRing: its middle and two radii (0: a box); uIntoHer: her place, how far past her.
uniform vec4 uIntoRing;
uniform vec4 uIntoHer;
bool between(vec3 p, float least){
  if (p.y < least) return false;
  if (uIntoRing.w > 0.0) {
    float r = length(p.xz - uIntoRing.xy);
    if (r < uIntoRing.z || r > uIntoRing.w) return false;
    vec2 to = uIntoHer.xy - uZOrigin.xz;
    float l = max(length(to), 0.01);
    if (dot(p.xz - uZOrigin.xz, to) / l > l + uIntoHer.z) return false;
    return uIntoBy.z >= 1.0 || fract(dot(floor(gl_FragCoord.xy), vec2(0.7548777, 0.5698403))) < uIntoBy.z;
  }
  vec2 c = clamp(p.xz, uInto.xy, uInto.zw), off = abs(p.xz - c);
  float far = max(off.x, off.y);
  if (far <= 0.0 || far > uIntoBy.x) return false;
  // On from the eye through this point: does the way cross the box?
  vec2 d = p.xz - uZOrigin.xz;
  d = mix(d, vec2(1e-4), vec2(lessThan(abs(d), vec2(1e-4))));
  vec2 a = (uInto.xy - p.xz) / d, b = (uInto.zw - p.xz) / d, lo = min(a, b), hi = max(a, b);
  float from = max(max(lo.x, lo.y), 0.0), to = min(hi.x, hi.y);
  if (to <= from) return false;
  return uIntoBy.z >= 1.0 || fract(dot(floor(gl_FragCoord.xy), vec2(0.7548777, 0.5698403))) < uIntoBy.z;
}
#endif

void main(){
${Ou}
#if defined(PERSP) && (defined(SEA_DEPTH) || defined(SEA_FLOAT))
  if (uIntoBy.z > 0.0) {
#ifdef SEA
    vec3 at = vW + uOffset.xyz;
#else
    vec3 at = vW;
#endif
#ifdef EDGECUT
    if (between(at, uIntoBy.w)) discard;
#else
    if (between(at, uIntoBy.y)) discard;
#endif
  }
#endif
#ifdef PERSP
  cssNow = uFocal / max(vLin, 1e-3);
  pxNow = cssNow * uPx;   // uPx is the target's device pixels per CSS pixel here
#ifndef REVZ
  // Without a reversed float depth buffer (no EXT_clip_control): depth is the distance along the view,
  // straight, written here, so the near plane can sit at arm's length without costing the far town its
  // precision; the coplanar tie-break is the orbit camera's. It costs the early depth test.
  float lin01 = (vLin - uClip.x) / (uClip.y - uClip.x);
  gl_FragDepth = clamp(lin01 - vTie * uZStep * 0.5, 0.0, 1.0);
#endif
#ifdef NEAR_FADE
  // Things that move (people, birds) are gone when within arm's length, so nobody flies through the
  // flyer's face. They go over a few centimetres (a quick stipple as they cross the line, never a
  // standing one). uZOrigin is the eye; vOrigin the thing's own origin.
  {
#ifdef SEA
    vec3 origin = vOrigin + uOffset.xyz;
#else
    vec3 origin = vOrigin;
#endif
    float away = length(origin.xz - uZOrigin.xz);
    float keep = smoothstep(0.27, 0.31, away) + step(0.9, abs(origin.y + 0.25 - uZOrigin.y));
    vec2 q = floor(gl_FragCoord.xy);
    float dither = fract(dot(q, vec2(0.7548777, 0.5698403)));
    if (keep < 1.0 && dither > keep) discard;
  }
#endif
#endif
#if defined(EDGECUT)
  // The edge of the map is a wall: what crosses it is cut off there, bow first, and shown again bow first.
#ifndef SEA
  if (vCut > 0.5 && mapEdge(vW.xz) > 0.0) discard;
#else
  // Empire: past its region's edge a ship sails on over the open sea, but into the mist of the sea not yet
  // known it goes as into a bank of fog (drawn whole, it hung over the mist like a ship in the sky).
  if (vCut > 0.5 && mapEdge(vW.xz) > 0.0 && texture(tInked, (vW.xz + uOffset.xz - uSea4.xy + 96.0) / ${bu}.0).r < 0.4) discard;
#endif
  // And the sea is a floor they pass through: nothing that moves on the water is drawn below its surface
  // (the sea is opaque, so this hides nothing that could be seen; but a ship going down, a capsized boat or a
  // wreck sinking near the slab's edge would otherwise show through it and hang under the map).
#ifdef SEA_FLOAT
  // (Home 14: ... the floor being the sea at rest, wherever the opening's storm has lifted what floats on it.)
  if (vCut > 0.5 && vFloat.y < 0.5 && vW.y - vFloat.x < uSeaY - 0.015 && whirlDrop(vW.xz) == 0.0) discard;
#else
  if (vCut > 0.5 && vW.y < uSeaY - 0.015) discard;
#endif
#endif
#if defined(CAP)
  // The cut face of a ship crossing the edge: its back faces, seen through the cut, drawn as a flat dark
  // section, with its own ink id so the pen draws a line round the cut.
  oColor = vec4(toSrgb(mix(vCol * 0.32, uInk, 0.35)), 0.0);
  oId = vec4(0.5, 0.5, vId.y, 1.0 - vId.x);
  return;
#endif
${ri}
  vec3 n = normalize(vN);
  int pat = int(vPat + 0.5);
  float s = toneOf(n);
  bool top = n.y > 0.9;
  bool side = abs(n.y) < 0.5;
  // The horizontal direction along this face, and the coordinate along it.
  vec2 tang = length(n.xz) > 0.05 ? normalize(vec2(-n.z, n.x)) : vec2(1.0, 0.0);
  float along = abs(n.x) > abs(n.z) ? vW.z : vW.x;
  if (!side && !top) along = dot(vW.xz, tang);
  vec2 wall = vec2(along, vW.y);

  vec3 base = vCol;
  float pen = 0.0;      // pencil mark, drawn toward the ink colour
  float glow = 0.0;     // self-lit amount, kept out of the night grade
  float hatchable = 1.0;
  vec3 col;

#if defined(OVERLAY)
  // A shaft of light, drawn over the finished page: edge runs 0 at the source to 1 at the tip.
#if defined(PERSP) && defined(REVZ)
  // (Relative: a thousandth of the distance, the orbit camera's allowance at about ten units.)
  if (gl_FragCoord.z < texture(tDepth, gl_FragCoord.xy / uCanvas).x * 0.999) discard;
#elif defined(PERSP)
  if (lin01 > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
#else
  if (gl_FragCoord.z > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
  // A soft patch lying flat (a cloud's shadow, param d below) leaves no depth behind. Two clouds' shadows
  // lie in one plane, and where they cross each would otherwise hide the other wherever its own triangles
  // (a fan of twenty) round a hair nearer: a dark star of streaks over the sea that flickers as they drift.
  // Written as the far plane it passes the overlay's depth test wherever nothing nearer has been drawn,
  // as before, and never stops another from drawing. Puffs and beams keep their depth.
#ifdef LIGHT_MIST
  // (Look 09) Nor does an Empire's smoke: each puff cut off the one behind it at its own rim, a pile of see-through discs.
  gl_FragDepth = pat == 28 && (vParams.w > 0.0 || vParams.z <= 0.5) ? 1.0 : gl_FragCoord.z;
#else
  gl_FragDepth = pat == 28 && vParams.w > 0.0 ? 1.0 : gl_FragCoord.z;
#endif
#endif
#if defined(LIGHT_MIST) && defined(PERSP)
  // (Lighthouses 10) A lit lighthouse's beam and its lamp's glow leave no depth either: the glow's round would cut the
  // beam off behind it, and the shaft's near wall hide its far one in patches. (Fighting 27b: nor do the black fog
  // the Harpooners bring and their lanterns' red in it, a mist wash with param c -4 and -5: each roll lies over the last.)
#if defined(REVZ)
  gl_FragDepth = (pat != 28 && vParams.z < -0.5) || (pat == 28 && vParams.z <= 0.5) ? 0.0 : gl_FragCoord.z;
#else
  gl_FragDepth = (pat != 28 && vParams.z < -0.5) || (pat == 28 && vParams.z <= 0.5) ? 1.0 : gl_FragCoord.z;
#endif
#endif
  vec3 vn = normalize(vVN);
  if (pat == 28) {
    // Mist (smoke, cloud): a watercolour wash, thick where the puff faces you and thinning to
    // nothing at its rim, so it has no edge to ink; a slow grain breaks it up like pigment on paper.
    // Graded like the page (it is drawn after the grade). Param a is its opacity.
#ifdef PERSP
    // Fly mode: the page's own pixels (the scale of the page changes across a puff seen in perspective).
    vec2 spx = gl_FragCoord.xy / uPx;
#else
    vec2 spx = vec2(dot(vW, uCamRight), dot(vW, uCamUp)) * CSS;
#endif
#ifdef LIGHT_MIST
    float face = smoothstep(0.0, vParams.z > 0.5 ? 0.5 : 0.85, abs(vn.z));   // (Look 09: a puff has no level middle)
#else
    float face = smoothstep(0.0, 0.5, abs(vn.z));
#endif
    // Param d > 0: a soft round patch lying flat (a cloud's shadow), d its radius in world units.
    // It has no flat middle: it fades from its centre all the way out, so it reads as a passing shade.
    if (vParams.w > 0.0) face = 1.0 - smoothstep(0.0, 1.0, length(vW.xz - vOrigin.xz) / vParams.w);
#ifdef LIGHT_MIST
    // (Look 09) A wash lying flat has no face to turn away at its rim: it is as strong there as in its middle, and ends in a
    // cut edge. One whose outline is marked (its edge 0 there, 1 inside: parts/lights/art.ts lyingSoft) thins to nothing at it.
    face *= smoothstep(0.0, 1.0, vEdge);
#endif
#ifdef PERSP
    // In perspective a cloud's shadow is what it is, a sheet hanging in the air (from below a dark
    // shape in the sky, from above a smudge floating over the town): it is not drawn.
    if (vParams.w > 0.0) discard;
#endif
    float grain = 0.8 + 0.2 * n2(spx * 0.09 + vParams.y * 17.0) + 0.1 * (n2(spx * 0.33) - 0.5);
    float a = clamp(max(vParams.x, 0.0) * face * grain, 0.0, 1.0);
    vec3 c = toSrgb(base) * uTint + uLift;
#ifdef LIGHT_MIST
    // (Look 09) By night a white wash (a chimney's smoke, a shoal) took the night's blue whole and lay brighter than what it
    // was over, a blue lump in the firelight. It is thinner then, and greyer. (A lamp's or a coin's warm light is not.)
    float pale = vParams.w > 0.0 ? 0.0 : uGlow * (1.0 - smoothstep(0.03, 0.15, toSrgb(base).r - toSrgb(base).b));
    c = mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))) * vec3(1.12, 1.0, 1.08), 0.6 * pale);
    a *= 1.0 - 0.4 * pale;
#endif
    // A cloud's shadow darkens what it falls on and cools it a little, keeping each surface's own
    // colour (warm stone stays warm stone): nearly black, so the wash scales the page down rather
    // than mixing grey into it.
    if (vParams.w > 0.0) c = toSrgb(base) * uTint * 0.18;
    // Param c > 0.5: a cloud, whose wash is edged with a soft graphite line where it thins.
    if (vParams.z > 0.5 && vParams.w <= 0.0) {
      float rim = smoothstep(0.04, 0.16, face) * (1.0 - smoothstep(0.18, 0.42, face));
      float line = rim * (0.55 + 0.45 * n2(spx * 0.05 + 3.0));
      c = mix(c, toSrgb(uInk) * uTint, line * 0.55);
      a = max(a, line * 0.5 * max(vParams.x, 0.0) * 1.6);
    }
    oColor = vec4(c * a, a);
  } else if (vParams.w < -0.5) {
    // A tractor beam (the UFO, param d = -1): a wash of turquoise light painted over the finished page,
    // ink and all, as the mist is (no pen line of its own, the paper's grain through it). Its vertex colour
    // is not a colour but where the fragment is: param c < 0.5, the beam, a flat shape the UFO turns to
    // face the camera, r across it (0 one edge, 1 the other) and g down it (0 at the hatch, 1 at the
    // ground); param c >= 0.5, the pool of light on the ground, r out from its middle (1 at its outer
    // edge). Param a is how far on it is, b the phase of the bands travelling along it; c 0.25 leaves
    // the sparkles out (a weak device). By day a pale, see-through wash that also lifts what is under
    // it (the town's ink turns a pale turquoise line, not black); at night it glows and lights the page.
#ifdef PERSP
    vec2 spx = gl_FragCoord.xy / uPx;
#else
    vec2 spx = vec2(dot(vW, uCamRight), dot(vW, uCamUp)) * CSS;
#endif
    float grain = 0.8 + 0.2 * n2(spx * 0.09) + 0.12 * (n2(spx * 0.31) - 0.5);
    vec3 tint = vec3(0.13, 0.8, 0.78), pale = vec3(0.78, 1.0, 0.97);
    float m = clamp(vParams.x, 0.0, 1.0);
    float a, lift, add;
    vec3 c;
    if (vParams.z < 0.5) {
      float u = vCol.r * 2.0 - 1.0, g = clamp(vCol.g, 0.0, 1.0);
      // Its edges drawn by hand: they waver a little down their length (and drift slowly).
      float wob = 0.09 * (n2(vec2(spx.y * 0.035, uTime * 0.35)) - 0.5) + 0.05 * (n2(vec2(spx.y * 0.11, 7.0 + u)) - 0.5);
      float x = abs(u) / 0.86 + wob;
      float body = 1.0 - smoothstep(0.7, 1.0, x);
      // Brighter soft walls (you look through more of it there) and a soft core.
      float walls = smoothstep(0.35, 0.85, x) * body;
      float core = exp(-x * x * 5.0);
      // Strong under the hatch, thinning toward the ground; melting into the pool at its foot.
      float along = mix(1.0, 0.52, smoothstep(0.0, 1.0, g)) * (1.0 - 0.6 * smoothstep(0.86, 1.0, g));
      // Bands of slightly deeper turquoise travelling along it, curved like rings seen from above.
      float gg = fract(g * 4.0 + vParams.y + 0.05 * sqrt(max(0.0, 1.0 - u * u)));
      float band = smoothstep(0.0, 0.05, gg) * (1.0 - smoothstep(0.06, 0.2, gg)) * body;
      float wash = body * along * (0.55 + 0.25 * core + 0.35 * walls);
      // A little more body than at first (Derek, 2026-11-25: "slightly more opaque, it's a bit thin").
      a = m * grain * (wash * 0.66 + band * 0.14);
      c = mix(pale, tint, 0.72 + 0.25 * band + 0.03 * walls);
      lift = m * wash * 0.1;
      add = m * wash * (0.04 + 0.5 * uGlow) * grain;
      // Sparkles: small soft glints rising in it (page pixels, so the same size at every zoom).
      if (vParams.z < 0.1) {
        vec2 q = vec2(spx.x, spx.y - uTime * 26.0) / 13.0;
        vec2 cell = floor(q), f = fract(q) - 0.5;
        float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        vec2 at = vec2(fract(h * 7.13), fract(h * 3.71)) - 0.5;
        float d = length(f - at * 0.6) * 13.0;
        float tw = 0.5 + 0.5 * sin(uTime * 6.0 + h * 40.0);
        add += m * body * along * step(0.72, h) * (1.0 - smoothstep(0.4, 1.8, d)) * tw * (0.5 + 0.6 * uGlow);
      }
    } else {
      // The pool: a soft glow fading out from its middle, a pale soft rim (pulsing a little) where the
      // beam's foot meets the ground, the whole edge wavering by hand.
      float r = clamp(vCol.r, 0.0, 1.0) * 1.6 + 0.07 * (n2(spx * 0.045 + 5.0) - 0.5);
      float glow = 1.0 - smoothstep(0.15, 1.35, r);
      float ring = exp(-pow((r - 1.0 - 0.04 * sin(uTime * 7.0)) / 0.09, 2.0));
      a = m * grain * (0.38 * glow + 0.18 * ring);
      c = mix(tint, pale, 0.45 + 0.5 * ring);
      lift = m * (0.12 * glow + 0.12 * ring);
      add = m * (glow * 0.7 + ring * 0.5) * (0.03 + 0.55 * uGlow);
    }
    a = clamp(a, 0.0, 0.7);
    oColor = vec4(c * a + pale * lift + tint * add + vec3(add * 0.35), a);
  } else {
    // A shaft of light. Seen end on (pointing at you) its walls are edge-on: it fades away there,
    // instead of laying a flat sheet of light over the lighthouse it comes out of.
    float faces = abs(vn.z);
#if defined(PERSP) && defined(LIGHT_MIST)
    // (Look 09, the Empire's: in perspective its sides turn away from the eye itself, not from the way the view looks.)
    faces = abs(dot(normalize(vN), normalize(vW - uZOrigin)));
#endif
    float side = smoothstep(0.15, 0.55, faces);
    {
      // Turned toward you, the shaft runs down over the tower it stands on: there it fades in only
      // well clear of the lantern on the page. Seen across, it starts at the lamp.
      vec3 off = vW - vOrigin;
      float onPage = length(vec2(dot(off, uCamRight), dot(off, uCamUp)));
      float across = onPage / max(length(off), 1e-3);
      side *= mix(smoothstep(0.2, 4.5, onPage), 1.0, smoothstep(0.62, 0.95, across));
    }
    float a = pow(clamp(1.0 - vEdge, 0.0, 1.0), 1.4) * (0.10 + 0.42 * uGlow) * max(vParams.x, 0.0) * side;
#ifdef LIGHT_MIST
    // (Look 09: soft at its sides too: from a helm, near and above, it lay on the water as a pane with a ruled edge.)
    a *= smoothstep(0.12, 0.9, faces);
    // (And gone before it goes under the sea, which cut it off in a line. Its pool lies level on the water, and stays.)
    a *= mix(smoothstep(uSeaY + 0.05, uSeaY + 1.7, vW.y), 1.0, step(fwidth(vW.y), 1e-5));
#endif
    oColor = vec4(uStar * a, 0.0);
  }
#ifdef LIGHT_MIST
  // (Lighthouses 10) An empire's lit lighthouse is seen from very far, by day too, over the mist: param c < -0.5 its
  // beam, a warm wash of light by day (light alone cannot show on a bright page) and light by night; c < -1.5 the
  // lamp's round glow, turned to the eye.
  if (pat != 28 && vParams.z < -0.5) {
    float k = max(vParams.x, 0.0), e = clamp(1.0 - vEdge, 0.0, 1.0);
    vec3 warm = mix(vec3(1.0, 0.83, 0.47), vec3(1.0, 0.95, 0.78), e * e);
    if (vParams.z < -2.5) {
      // (Fighting 55) c < -2.5: the shield over the Great Lighthouse's inner city, a bubble of amber light: clear where it faces
      // the eye, bright along its rim and at its foot on the water, slow veins of light climbing it. Param b: how squat it is, squared.
      vec3 sp = vW - vOrigin;
#ifdef PERSP
      float rim = 1.0 - abs(dot(normalize(vec3(sp.x, sp.y * vParams.y, sp.z)), normalize(vW - uZOrigin)));
#else
      float rim = 1.0 - abs(vn.z);
#endif
      vec2 way = normalize(sp.xz + 1e-4) * 7.0;
      float vein = n2(way * 1.2 + vec2(sp.y * 0.1 - uTime * 0.22, sp.y * 0.06)) + 0.5 * n2(way * 2.9 + vec2(sp.y * 0.07, uTime * 0.35 - sp.y * 0.2));
      vein = smoothstep(0.09, 0.0, abs(vein - 0.75));
      float foot = exp(-max(sp.y, 0.0) * 0.16);
      float a = min(0.88, (0.09 + 0.72 * rim * rim * rim + 0.5 * foot + vein * (0.16 + 0.3 * rim)) * k);
      vec3 amber = mix(vec3(1.0, 0.72, 0.26), vec3(1.0, 0.95, 0.72), clamp(0.7 * foot + 0.6 * vein + 0.35 * rim * rim * rim * rim, 0.0, 1.0)) * mix(uTint, vec3(1.0), 0.5);
      oColor = vec4(amber * a, a * mix(1.0, 0.4, uGlow));
    } else if (vParams.z < -1.5) {
      float halo = e * e * 0.55, core = smoothstep(0.62, 0.95, e);
      float a = min(0.95, (halo + core) * k);
      oColor = vec4(warm * a, a * mix(1.0, 0.45, uGlow));
    } else {
      // Soft at its sides (its walls thin where they turn away), long, dying toward its tip.
      float a = pow(e, mix(0.6, 1.15, uGlow)) * smoothstep(0.0, mix(0.95, 0.7, uGlow), abs(vn.z)) * k;
      a *= smoothstep(0.3, 2.4, length(vW.xz - vOrigin.xz));
      // (Both its walls are drawn: each is half of it.)
      // By day it is painted, a pale bright yellow the page and the sea are both darker than; by night it is light.
      a = min(a, 1.4);
      // (Under the evening's light as everything is.)
      vec3 day = mix(vec3(1.0, 0.94, 0.6), vec3(1.0, 0.98, 0.78), e) * mix(uTint, vec3(1.0), 0.35);
      oColor = vec4(mix(day * 0.5, warm * 0.2, uGlow) * a, a * mix(0.5, 0.035, uGlow));
    }
  }
  else
  // The Lights: what is drawn over the finished page (smoke, beams, spray) is gone into the mist with the rest,
  // but for a survivor town's smoke told of over the mist (Towns, Stage 3: a mist wash with param c < -0.5).
  if (pat == 28 && vParams.z < -4.5) {
    // (Fighting 27b) A lantern's light in black fog: its own colour whatever the hour, brightest in its middle.
    float e = abs(vn.z);
    float a = clamp(vParams.x, 0.0, 1.0) * e * e * e * e * e;
    oColor = vec4(toSrgb(base) * a, a * 0.25);
  }
  else if (pat == 28 && vParams.z < -1.5) {
    // (Lighthouses 05b: a mist wash with param c < -1.5) The watch smoke at a contested lighthouse's foot is told
    // of over the mist too, but as it is: its own warm colour, half graded so it shows by night, and thinning from
    // each puff's middle all the way out, so a column of them runs together and no puff has a rim.
    float soft = oColor.a * smoothstep(0.05, 0.95, abs(vn.z));
    if (vParams.z < -3.5) soft *= vn.z * vn.z;
    oColor = vec4(toSrgb(base) * mix(vec3(1.0), uTint, 0.55) * soft, soft);
  }
  else if (!(pat == 28 && vParams.z < -0.5)) {
    oColor *= max(mistAt(vW.xz).r, mistLampSeen(vW.xz) * 0.9);
  }
  else {
    // ... and drawn so a player sees it from their own shore by day (art-3 fix 8): a warm grey-violet thread
    // (#9a8fa6) at about 45%, over the cloud, rather than the page's pale wash at 6 to 8%.
    float a2 = clamp(oColor.a * 2.4, 0.0, 0.5);
    oColor = vec4(vec3(0.604, 0.561, 0.651) * mix(vec3(1.0), uTint, 0.5) * a2, a2);
  }
#endif
#elif defined(GHOST)
  // The ghost preview, into a buffer of its own (colour with its opacity, and normal + ink id), which
  // the ghost composite then outlines in pencil. Anything hidden behind the finished drawing is left out.
  // (World 19: but not a piece over steep rock, params.w 1: the rock drawn there gives way to its ledge.)
  if (vParams.w < 0.5 && gl_FragCoord.z > texture(tDepth, gl_FragCoord.xy / uCanvas).x + 0.00003) discard;
  vec2 spx = vec2(dot(vW, uCamRight), dot(vW, uCamUp)) * CSS;
  vec4 fill;
  if (vParams.z > 2.5) {            // Empire: a cell the mist refuses, while pressed: a soft tint
    fill = vec4(uRed, 0.3);
  } else if (vParams.z > 1.5) {     // an illegal target
    fill = vec4(uRed, 0.88);
  } else if (vParams.z > 0.5) {     // an Auto neighbour that would change: a travelling glint
    float g = smoothstep(0.7, 1.0, sin((spx.x + spx.y) * 0.07 - uTime * 5.0));
    fill = vec4(mix(uMagic, vec3(1.0), g * 0.6), 0.16 + 0.4 * g);
  } else {
    // The piece itself as a wash of its own colours, thinned with white and laid in loose strokes.
    vec3 g = mix(toSrgb(shade(base, s)), vec3(1.0), 0.42);
    float strokes = smoothstep(0.28, 0.5, abs(fract((spx.x - spx.y) / 6.0 + n2(spx * 0.05) * 0.6) - 0.5));
    fill = vec4(g, 0.3 + 0.24 * strokes);
  }
  oColor = fill;
  oId = vec4(normalize(vVN).xy * 0.5 + 0.5, vId);
#else
#ifdef BARE
  if (bareCut()) discard;   // Seasons: a broadleaf losing its leaves
#endif
#ifdef PAGE_GROUND
  // (Platform 33) Open grass and open water are only marked here; the page shades them (./page-ground.ts says why).
  if (n.y > 0.999 && vParams.w == 0.0) {
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
    bool calm = !stormOn();
#else
    bool calm = true;   // a ground with no sea depth has no storm code either (./storm.ts STORM_SHARED)
#endif
    bool openSea = pat == 11 && calm && vW.y <= uSeaY + 0.05 && vEdge > 3.5;
    bool openGrass = pat == 1 && vEdge >= 0.98 && vW.y < 6.0 && (uSeasonOn < 0.5 || uSnow.x <= 0.0);
    if (openSea || openGrass) {
      oColor = openSea ? vec4(0.0, 0.0, 0.0, 1.0 / 255.0) : vec4(toSrgb(shade(base, s)), (vEdge < 1.5 ? 2.0 : 3.0) / 255.0);
      oId = vec4(normalize(vVN).xy * 0.5 + 0.5, vId);
      return;
    }
  }
#endif

#ifdef SEA_FLOAT
  if (pat == 44) {
    // (Look 12) A whirlpool's funnel: ./whirl.ts.
    whirlOut(n, oColor, oId);
    return;
  }
#endif
  if ((pat == 11 || pat == 40) && top) {
#ifdef SEA
    hatchable = 0.0;
    col = seaWater(n, pat, pen);
    col = mix(col, uInk, clamp(pen * uPencil, 0.0, 1.0));
  } else if (false) {
#endif
    // \u2500\u2500 water: flat colour, deeper patches, a pale shallow band, little wave marks, foam at the shore.
    //    Pattern 40 is river water (src/gen/terrain): the vertex colour carries how much river it is (r,
    //    0 out at sea to 1 in the channel) and the way it flows (g, b), not a colour.
    hatchable = 0.0;
    float riv = 0.0;
    vec2 flow = vec2(1.0, 0.0);
    if (pat == 40) {
      vec3 raw = pow(max(vCol, vec3(0.0)), vec3(1.0 / 2.2));
      riv = clamp(raw.r, 0.0, 1.0);
      vec2 fd = raw.gb * 2.0 - 1.0;
      flow = length(fd) > 0.08 ? normalize(fd) : vec2(1.0, 0.0);
    }
    float inRiver = smoothstep(0.55, 0.95, riv);   // the channel itself
    float fan = riv * (1.0 - inRiver);              // the shallows off the mouth
    vec3 c = uSea;
    float m = n2(vW.xz * 0.32 + vec2(uTime * 0.03, 0.0));
#ifdef SEA_DEPTH
    c = seaByDepth(c, vW.xz);
    c = mix(c, c * (uSeaDeep / uSea), smoothstep(0.5, 0.8, m) * 0.45);
    c = seaWild(c, vW.xz);
    c = stormSea(c, vW.xz, vEdge);   // (Home 14) the opening's storm: ./storm.ts
#else
    c = mix(c, uSeaDeep, smoothstep(0.5, 0.8, m) * 0.45);
#endif
    // A river is a touch greener and deeper than the sea, with a darker thread down the middle.
    c = mix(c, uSeaDeep * vec3(0.66, 0.9, 0.76), inRiver * 0.85);
    float sd = vEdge + (n2(vW.xz * 2.3 + uTime * 0.05) - 0.5) * 0.09;
    // Round the island the water pales in two steps, like the contours of a chart: a wide lazy
    // shelf with a pencilled edge, then the pale shallows at the shore itself. Not in a river.
    float sd2 = vEdge + (n2(vW.xz * 0.8 + 4.0) - 0.5) * 0.6 + (n2(vW.xz * 3.1) - 0.5) * 0.1;
    float fw2 = max(fwidth(sd2), 1e-4);
    float chart = 1.0 - inRiver;
    c = mix(c, uShallow, (1.0 - smoothstep(1.3 - fw2, 1.3 + fw2, sd2)) * 0.3 * chart);
    c = mix(c, uSeaDeep, (1.0 - smoothstep(0.5, 1.5, abs(sd2 - 1.3) / fw2)) * 0.55 * step(vEdge, 3.0) * chart);
    // The pale shallows: a narrow band along a river's banks, a fan of them off its mouth.
    c = mix(c, uShallow, (1.0 - smoothstep(0.0, mix(0.62, 0.2, inRiver), sd)) * 0.7);
    c = mix(c, uShallow, fan * 0.45 * (0.8 + 0.2 * n2(vW.xz * 1.4)));
    c *= uSeaKeep;       // the sea keeps its blue through a warm dusk (index.ts)
    // Wave marks lie level on the page whichever way the island is turned, each at its own place on
    // the water (waveMarks), so turning the view turns no mark out of its place.
    vec2 r2 = normalize(uCamRight.xz);
    float fwq = fwidth(dot(vW.xz, vec2(-r2.y, r2.x))) * 1.2;   // from the unbroken coordinate: no hairline between cells
    float open = smoothstep(0.25, 0.5, sd) * (1.0 - inRiver);
    // Each layer is read only where it shows: near the shore neither, and at most zooms only one.
    float near = fade(0.2) * open;
#ifdef SEA_DEPTH
    near *= gWildCalm;
#endif
    if (near > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.07, r2, 0.55, 0.1, 0.0, 0.11, 0.08, 0.05, 26.0, 0.014, 1.5, 0.7, 0.45, 0.011, fwq) * 0.85 * near);
    // Seen from far off the small marks are too fine to draw, so longer, lazier swells take over.
    float far = (1.0 - fade(0.2)) * open;
#ifdef SEA_DEPTH
    far *= gWildCalm;
#endif
    if (far > 0.0) c = mix(c, uFoam, waveMarks(vW.xz - uTime * 0.155, r2, 1.9, 0.12, 31.0, 0.4, 0.4, 0.2, 5.5, 0.05, 0.9, 0.45, 0.34, max(0.03, 0.75 / PX), fwq) * 0.7 * far);
#ifdef SEA_DEPTH
    c = mix(c, uFoam, clamp(gWildFoam, 0.0, 1.0) * 0.9 * open);
#endif
    if (riv > 0.0) {
      // Flow marks: the same hand as the wave marks, laid along the current and drifting down it, each at
      // its own place on the water. Long and close in the channel; seen from far off, fewer and bolder.
      float fwf = fwidth(dot(vW.xz, vec2(-flow.y, flow.x))) * 1.2;
      float wet = smoothstep(0.12, 0.3, sd) * riv;
#ifdef SEA_DEPTH
      // (Look 09) In the Empire only where the river runs straight: the marks are laid along the flow by the world's own
      // numbers, hundreds of columns, so where it turns a little from spot to spot, off a mouth, they swelled into pale discs.
      wet *= inRiver * (1.0 - smoothstep(0.002, 0.012, length(fwidth(flow)) * PX));
#endif
      float fm = waveMarks(vW.xz - flow * uTime * 0.22, flow, 0.42, 0.09, 53.0, 0.12, 0.12, 0.06, 14.0, 0.012, 1.1, 0.8, 0.4, 0.011, fwf) * fade(0.2)
               + waveMarks(vW.xz - flow * uTime * 0.3, flow, 1.1, 0.14, 71.0, 0.32, 0.3, 0.14, 4.0, 0.03, 0.8, 0.5, 0.45, max(0.026, 0.8 / PX), fwf) * (1.0 - fade(0.2));
      c = mix(c, uFoam, clamp(fm, 0.0, 1.0) * 0.8 * wet);
      // and the water catches the light down the middle of the channel
      c = mix(c, uShallow, smoothstep(0.35, 0.75, sd) * inRiver * 0.16 * (0.6 + 0.4 * n2(vW.xz * 0.9 - flow * uTime * 0.1)));
    }
    float rw = max(0.024, 0.9 / PX);     // the foam line never thins below a pixel
    float ring1 = band(sd - 0.1 - 0.035 * sin(uTime * 1.1), rw);
    float ring2 = band(sd - 0.34 - 0.06 * sin(uTime * 1.1 + 1.4), 0.014) * step(0.42, n2(vW.xz * 2.5 + uTime * 0.2)) * fade(0.12) * (1.0 - inRiver);
    c = mix(c, uFoam, clamp(ring1 * 0.95 + ring2 * 0.7, 0.0, 1.0));
#ifdef SEA_DEPTH
    // (Home 14) The storm's white water and the pencil along its crests; the sea lifted by a swell is still the sea.
    c = mix(c, uFoam, gStormFoam * 0.97);
    c = mix(c, uInk, gStormInk * uPencil);
    if (uSeasonOn > 0.5) c = seasonWater(c, sd, riv, pat == 11 && vW.y - gStormLifted > uSeaY + 0.05, pen);
#else
    // Seasons: winter's grey sea, ice, rain rings.
    if (uSeasonOn > 0.5) c = seasonWater(c, sd, riv, pat == 11 && vW.y > uSeaY + 0.05, pen);
#endif
    // Things standing in the water (a dock, a hull) darken it a little where they meet it.
#ifdef SEA_DEPTH
    c *= mix(vec3(1.0), ${ju}, grounding(n) * uGround * smoothstep(0.15, 0.4, sd));
#else
    c *= mix(vec3(1.0), vec3(0.8, 0.84, 0.93), grounding(n) * uGround * smoothstep(0.15, 0.4, sd));
#endif
    col = c;
  } else {
    col = shade(base, s);

    if (pat == 1) {
      if (top) {
        // \u2500\u2500 grass: ticks, the odd tuft and flower, soft uneven tone. Terrain passes "distance from sand"
        //    in edge (0 sand to 1 grass; anything else leaves it at EDGE_FAR), so beaches get a drawn border.
        float sandy = 0.0;
        if (vEdge < 1.5) {
          float e = vEdge + (n2(vW.xz * 1.9) - 0.5) * 0.55 + (n2(vW.xz * 6.3) - 0.5) * 0.14;
          float fw = max(fwidth(e), 1e-4);
          sandy = 1.0 - smoothstep(0.5 - fw, 0.5 + fw, e);
          pen += (1.0 - smoothstep(0.7, 1.6, abs(e - 0.5) / fw)) * 0.32;
        }
        vec3 grass = grassLook(col, sandy);
        // sand: stipple
        vec3 sand = shade(uSand, s) * (0.975 + 0.05 * n2(vW.xz * 0.7));
        vec2 ps = vW.xz * 9.0; vec2 cs = floor(ps); vec2 fs = fract(ps) - 0.5;
        float rs = h1(cs);
        float st = lineAA(length(fs - (vec2(h1(cs + 2.0), h1(cs + 9.0)) - 0.5) * 0.6), 0.09) * step(0.74, rs);
        pen += st * 0.3 * fade(0.11) * sandy;
        col = mix(grass, sand, sandy);
      } else {
        col *= 0.97 + 0.05 * n2(wall * 3.0);
      }
    } else if (pat == 2) {
      // \u2500\u2500 shingles: rows down the slope, short joints, each shingle a hair different
      if (n.y > 0.15 && n.y < 0.985) {
        float y = vW.y * 11.0;
        float row = floor(y);
        float x = dot(vW.xz, tang) * 6.0 + row * 0.5 + h1(vec2(row, 1.0)) * 0.3;
        col *= 0.955 + 0.09 * h1(vec2(floor(x), row));
        pen = lineAA(abs(fract(y) - 0.5), 0.05) * 0.22;
        pen += lineAA(abs(fract(x) - 0.5), 0.03) * (1.0 - step(0.35, fract(y + 0.5))) * 0.14;
        pen *= fade(0.09);
      }
    } else if (pat == 3) {
      // \u2500\u2500 earth: speckles and strata on slab and bank sides
      if (side) col = earthLook(col, pen);
    } else if (pat == 4) {
      // \u2500\u2500 stone courses
      float y = vW.y * 6.0; float row = floor(y);
      float a = side ? along : vW.x + vW.z;
      float x = a * 3.2 + row * 0.5;
      float m = lineAA(abs(fract(y) - 0.5), 0.04);
      if (side) {
        m = max(m, lineAA(abs(fract(x) - 0.5), 0.025));
        col *= 0.965 + 0.07 * h1(vec2(floor(x + 0.5), row));
      }
      pen = m * 0.22 * fade(0.16);
    } else if (pat == 5) {
      // \u2500\u2500 paving: one tile per grid cell (it shows the build grid), quartered faintly
      if (top) {
        vec2 f = abs(fract(vW.xz) - 0.5);
        pen = lineAA(0.5 - max(f.x, f.y), 0.012) * 0.28 * fade(1.0);
        vec2 g = abs(fract(vW.xz * 2.0) - 0.5);
        pen += lineAA(0.5 - max(g.x, g.y), 0.008) * 0.08 * fade(0.5);
        col *= 0.975 + 0.05 * h1(floor(vW.xz * 2.0));
      }
    } else if (pat == 6 || pat == 26) {
      // \u2500\u2500 planks: boards along x (6) or along z (26) on tops, level boards on sides
      float across = top ? (pat == 6 ? vW.z : vW.x) : vW.y;
      float run = top ? (pat == 6 ? vW.x : vW.z) : along;
      float b = across * 9.0;
      float board = floor(b + 0.5);
      col *= 0.955 + 0.09 * h1(vec2(board, 7.0));
      pen = lineAA(abs(fract(b) - 0.5), 0.05) * 0.25;
      float jr = run * 1.6 + h1(vec2(board, 2.0)) * 5.0;
      pen += lineAA(abs(fract(jr) - 0.5), 0.012) * 0.2 * step(abs(fract(b + 0.5) - 0.5), 0.42);
      pen *= fade(0.11);
    } else if (pat == 7) {
      // \u2500\u2500 glass: a diagonal glint by day; at dusk the windows come on one by one
      hatchable = 0.0;
      float g = fract((vW.x - vW.z) * 2.2 + vW.y * 2.6);
      float glint = smoothstep(0.02, 0.0, abs(g - 0.35) - 0.06) * 0.45;
      col = mix(col, vec3(1.0), glint);
      float hsh = h1(vId * 255.0 + 0.37);
      // Param c of the slot brings the panes forward (a shop lights before the street: L07).
      float at = hsh * 0.75 - vParams.z;
      // Param d of the slot: panes below this height are dark (downstairs has gone to bed: L07). Every
      // pane of a lit house lights in the end (a silhouette in a window must be in a lit one).
      float upstairs = vParams.w > 0.0 ? step(vParams.w, vW.y) : 1.0;
      float on = smoothstep(at, at + 0.12, uGlow) * upstairs * vParams.x * step(0.001, uGlow);
      vec3 lit = mix(uLamp, uWhite, glint * 0.5) * (0.9 + 0.1 * h1(vId * 91.0));
      col = mix(col, lit, on);
      glow = on;
    } else if (pat == 8) {
      // \u2500\u2500 marble: soft tone drift, faint veins, and a bevel under marked top edges
      vec2 p = abs(n.y) > 0.5 ? vW.xz : (abs(n.x) > abs(n.z) ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y));
      col *= 0.955 + 0.08 * n2(p * 0.8 + 7.0);
      float warp = n2(p * 1.3) * 1.8 + n2(p * 3.1) * 0.6;
      float v = abs(fract((p.x * 0.6 + p.y * 0.4) + warp) - 0.5);
      float fd = smoothstep(0.25, 0.7, n2(p * 0.6 + 3.0));
      col = mix(col, col * vec3(0.9, 0.9, 0.96), lineAA(v, 0.05) * fd * 0.5);
      col = mix(col, col * vec3(0.7, 0.72, 0.84), lineAA(v, 0.007) * fd * 0.8);
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
      // (Look 09) Ice, the one thing whiter than any stone: by night it burned violet on the dark sea.
      col *= 1.0 - 0.42 * uGlow * smoothstep(0.94, 0.96, base.g);
#endif
      if (abs(n.y) < 0.5) {
        col = mix(col, base * 1.02, lineAA(abs(vEdge - 0.032), 0.032));
        pen = lineAA(abs(vEdge - 0.07), 0.006) * 0.5;
      }
    } else if (pat == 9) {
      // \u2500\u2500 sand: stipple
      vec2 p = (top ? vW.xz : wall) * 9.0; vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float r = h1(c);
      pen = lineAA(length(f - (vec2(h1(c + 2.0), h1(c + 9.0)) - 0.5) * 0.6), 0.09) * step(0.74, r) * 0.3 * fade(0.11);
      col *= 0.975 + 0.05 * n2(p * 0.08);
      if (!top) {
        // Wet sand: a darker band where the beach slopes into the water, with an uneven upper edge.
        float wet = 1.0 - smoothstep(0.03, 0.06, vW.y - uSeaY - 0.07 - 0.05 * n2(vW.xz * 2.1));
        col *= mix(vec3(1.0), vec3(0.84, 0.86, 0.9), wet);
      }
    } else if (pat == 10) {
      // \u2500\u2500 rock: beds of stone lying a few degrees off level, a few long cracks. The terrain passes
      //    "how rocky" in edge (0 earth to 1 rock; anything else leaves it at EDGE_FAR and gets plain
      //    rock), so earth banks and cliffs interleave along a drawn, wandering border.
      float penR;
      vec3 rc = rockLook(col, top, penR);
#ifdef SEA_DEPTH
      rc *= stoneTint();
#endif
      col = rc;
      pen = penR;
      if (side && vEdge < 1.5) {
        float e = vEdge + (n2(vec2(vW.x * 0.9 + vW.z * 0.6, vW.y * 1.5 + vW.z * 0.5 - vW.x * 0.3) * 1.15 + 2.0) - 0.5) * 0.78
                        + (n2(vec2(vW.x * 0.7 - vW.z, vW.y * 1.2) * 4.3) - 0.5) * 0.14;
        float fw = max(fwidth(e), 1e-4);
        float rk = smoothstep(0.5 - fw, 0.5 + fw, e);
        float penE;
        vec3 ec = earthLook(shade(uDirt, s), penE);
        col = mix(ec, rc, rk);
        pen = mix(penE, penR, rk) + (1.0 - smoothstep(0.7, 1.7, abs(e - 0.5) / fw)) * 0.42;
      }
#ifdef SEA_DEPTH
    } else if (pat == 42) {
      // \u2500\u2500 steep rock (World 19); the turf is PALETTE.grassSide
      col = cragLook(col, shade(vec3(0.366, 0.624, 0.216), s), tang, mod(vEdge, 32.0), step(31.9, vEdge), pen);
      hatchable = 0.6;
#endif
    } else if (pat == 12) {
      // \u2500\u2500 plaster: almost flat, a few flecks
      vec2 p = wall * vec2(4.0, 7.0); vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float r = h1(c);
      f -= (vec2(h1(c + 2.0), h1(c + 9.0)) - 0.5) * 0.6;
      pen = lineAA(abs(f.y), 0.035) * step(abs(f.x), 0.16) * step(0.84, r) * 0.2 * fade(0.14);
      col *= 0.98 + 0.04 * n2(wall * 1.3);
    } else if (pat == 13) {
      // \u2500\u2500 brick: running bond
      float y = (top ? vW.z : vW.y) * 10.0; float row = floor(y);
      float x = (top ? vW.x : along) * 4.0 + mod(row, 2.0) * 0.5;
      col *= 0.94 + 0.12 * h1(vec2(floor(x), row));
      pen = max(lineAA(abs(fract(y) - 0.5), 0.05), lineAA(abs(fract(x) - 0.5), 0.02) * step(abs(fract(y + 0.5) - 0.5), 0.4)) * 0.2 * fade(0.1);
    } else if (pat == 14) {
      // \u2500\u2500 cobbles: rounded stones
      vec2 p = (top ? vW.xz : wall) * 5.0; vec2 c = floor(p); vec2 f = fract(p);
      float f1 = 9.0, f2 = 9.0; vec2 who = vec2(0.0);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j));
        vec2 pt = o + 0.5 + (vec2(h1(c + o + 1.3), h1(c + o + 7.1)) - 0.5) * 0.7;
        float d = length(pt - f);
        if (d < f1) { f2 = f1; f1 = d; who = c + o; } else if (d < f2) { f2 = d; }
      }
      col *= 0.94 + 0.12 * h1(who + 3.0);
      pen = (1.0 - smoothstep(0.05, 0.13, f2 - f1)) * 0.26 * fade(0.2);
    } else if (pat == 15) {
      // \u2500\u2500 thatch: layers of straw strokes with a ragged lower edge
      float u = dot(vW.xz, tang) * 20.0;
      float v = vW.y * 3.4 + 0.22 * n2(vec2(u * 0.35, 0.0));
      float row = floor(v);
      col *= 0.9 + 0.12 * fract(v);
      float stroke = lineAA(abs(fract(u + h1(vec2(row, 2.0)) * 0.7) - 0.5), 0.1) * step(0.4, h1(vec2(floor(u), row)));
      pen = stroke * 0.14 * fade(0.05) + lineAA(abs(fract(v) - 0.5) - 0.48, 0.02) * 0.3 * fade(0.29);
    } else if (pat == 16) {
      // \u2500\u2500 half-timber: posts at the cell lines and mid-cell, rails at each storey, a brace here and there
      if (side) {
        vec2 f = vec2(fract(along), fract(vW.y / 0.8));
        vec2 c = vec2(floor(along), floor(vW.y / 0.8));
        float post = max(lineAA(0.5 - abs(f.x - 0.5), 0.05), lineAA(abs(f.x - 0.5), 0.035));
        float rail = lineAA(0.5 - abs(f.y - 0.5), 0.07);
        float half_ = step(0.5, f.x);
        vec2 g = vec2(fract(f.x * 2.0), f.y);
        float lean = h1(c + half_ * 3.0 + 1.0) > 0.5 ? g.x : 1.0 - g.x;
        float brace = lineAA(abs(lean - g.y) * 0.7, 0.04) * step(0.55, h1(c + half_ * 7.0));
        float beam = max(max(post, rail), brace);
        float rim = max(max(lineAA(abs(0.5 - abs(f.x - 0.5) - 0.05), 0.008), lineAA(abs(abs(f.x - 0.5) - 0.035), 0.008)), lineAA(abs(0.5 - abs(f.y - 0.5) - 0.07), 0.01));
        col = mix(col, shade(uTimber, s), beam);
        pen = rim * 0.4 * fade(0.1);
      }
    } else if (pat == 17) {
      // \u2500\u2500 leaves: scallops and blotches
      vec2 p = (abs(n.y) > 0.8 ? vW.xz : vec2(vW.x + vW.z * 0.6, vW.y * 1.15)) * 5.5;
      vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float r = h1(c);
      f -= (vec2(h1(c + 3.1), h1(c + 7.7)) - 0.5) * 0.45;
      float arc = lineAA(abs(length(f) - 0.2), 0.035) * step(f.y, 0.03) * step(0.5, r);
      col = shade(base, mix(s, 1.0, 0.3)) * (0.95 + 0.1 * n2(p * 0.33 + 2.0));
      col = mix(col, col * vec3(0.62, 0.78, 0.6), arc * fade(0.18));
#ifdef SEA_DEPTH
      // (Look 09) The moon on the crowns: by night each keeps a lit head and a dark foot, so a wood is trees, not one mass.
      col *= 1.0 + uGlow * (0.12 + 0.38 * smoothstep(0.1, 0.9, n.y));
#endif
    } else if (pat == 18) {
      // \u2500\u2500 bark: broken upright strokes
      float x = along * 18.0 + sin(vW.y * 9.0) * 0.6;
      pen = lineAA(abs(fract(x) - 0.5), 0.12) * step(0.4, h1(vec2(floor(x), floor(vW.y * 3.0)))) * 0.24 * fade(0.055);
    } else if (pat == 19) {
      // \u2500\u2500 stripes: awning bands of the surface colour and white
      float a = (top ? vW.x : dot(vW.xz, tang)) * 4.0;
      float bandm = smoothstep(0.5 - fwidth(a), 0.5 + fwidth(a), abs(fract(a) - 0.5) * 2.0);
      col = mix(col, shade(uWhite, s), bandm);
      pen = lineAA(abs(abs(fract(a) - 0.5) - 0.25), 0.012) * 0.22 * fade(0.125);
    } else if (pat == 20) {
      // \u2500\u2500 crops: furrows with a row of plants in each
#ifdef SEA_DEPTH
      // (Look 09) Standing corn: straight pale and dark boards made a deck of it. One gold with no long line in it: ears lying
      // every way but the wind's, each with its shade, and wide patches where the wind has been; stalks down its cut sides.
      bool corn = base.g > 0.2;
      if (corn && top) {
        float near = fade(0.16);
        vec2 q = vW.xz * 5.6 + 0.8 * vec2(n2(vW.xz * 1.3), n2(vW.xz * 1.3 + 31.0)), at = floor(q);
        float r = h1(at), r2 = h1(at + 5.0);
        vec2 f = fract(q) - 0.5 - 0.42 * (vec2(r, r2) - 0.5);
        f = mat2(0.77, 0.64, -0.64, 0.77) * f;
        vec2 e = vec2(0.17, 0.33);
        float ear = 1.0 - smoothstep(0.75, 1.1, length(f / e)), under = 1.0 - smoothstep(0.75, 1.1, length((f - vec2(0.1, 0.05)) / e));
        col = shade(base, 1.0) * (0.8 + 0.26 * smoothstep(0.25, 0.75, n2(vW.xz * 0.5 + 3.0)));
        col = mix(col, col * vec3(0.72, 0.64, 0.5), under * near);
        col = mix(col, shade(base, 1.0) * vec3(1.1, 1.08, 0.95), ear * step(0.18, r2) * near);
      } else if (corn) {
        float a = dot(vW.xz, tang) * 9.0, c = floor(a);
        col *= 0.88 + 0.16 * h1(vec2(c, 4.0));
        pen = lineAA(abs(fract(a) - 0.5) - 0.44, 0.05) * step(0.4, h1(vec2(c, 9.0))) * 0.35 * fade(0.11);
      } else
#endif
      if (top) {
        float z = vW.z * 5.0; float row = floor(z);
        col *= 0.95 + 0.05 * mod(row, 2.0);
        pen = lineAA(abs(fract(z) - 0.5) - 0.46, 0.03) * 0.22 * fade(0.2);
        vec2 p = vec2(vW.x * 7.0 + h1(vec2(row, 1.0)), z); vec2 f = fract(p) - 0.5;
        float r = h1(floor(p));
        float tick = lineAA(length(vec2(f.x, f.y * 0.55) - vec2(0.0, (r - 0.5) * 0.1)), 0.13) * step(0.25, r) * fade(0.14);
        col = mix(col, col * vec3(0.66, 0.82, 0.6), tick);
      }
    } else if (pat == 21) {
      // \u2500\u2500 cloth: soft folds
      float a = top ? vW.x : dot(vW.xz, tang);
      col *= 0.96 + 0.05 * sin(a * 16.0 + vW.y * 3.0 + n2(wall * 2.0) * 3.0);
      pen = lineAA(abs(fract(a * 4.0 + 0.3 * sin(vW.y * 5.0)) - 0.5), 0.015) * step(0.6, h1(vec2(floor(a * 4.0), 1.0))) * 0.14 * fade(0.25);
    } else if (pat == 22) {
      // \u2500\u2500 metal: one soft streak of light, no pencil
      hatchable = 0.3;
      float g = fract((vW.x - vW.z) * 1.3 + vW.y * 1.7);
      col = mix(col, col * 1.45 + 0.03, smoothstep(0.09, 0.0, abs(g - 0.3)) * 0.5);
    } else if (pat == 23) {
      // \u2500\u2500 dirt: speckles and scuffs
      vec2 p = (top ? vW.xz : wall) * 6.0; vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float r = h1(c);
      f -= (vec2(h1(c + 2.0), h1(c + 9.0)) - 0.5) * 0.6;
      pen = lineAA(length(f), 0.08) * step(0.66, r) * 0.3 * fade(0.16);
      pen += lineAA(abs(f.y + f.x * 0.3), 0.03) * step(abs(f.x), 0.2) * step(r, 0.16) * 0.22 * fade(0.16);
      col *= 0.95 + 0.09 * n2(p * 0.12);
    } else if (pat == 24) {
      // \u2500\u2500 foam: churned white water, little rings
      hatchable = 0.0;
      vec2 p = vW.xz * 7.0 + vec2(uTime * 0.15, uTime * 0.07); vec2 c = floor(p); vec2 f = fract(p) - 0.5;
      float r = h1(c);
      f -= (vec2(h1(c + 2.0), h1(c + 9.0)) - 0.5) * 0.4;
      float ring = lineAA(abs(length(f) - 0.2 - 0.06 * sin(uTime * 2.0 + r * 30.0)), 0.05) * step(0.45, r);
      col = mix(col, shade(uSea, s), ring * 0.55 * fade(0.14));
    } else if (pat == 25) {
      // \u2500\u2500 glow: lamp glass, lanterns. Unshaded by day, radiant at night.
      hatchable = 0.0;
      col = shade(base, mix(s, 1.0, 0.7));
      float on = uGlow * vParams.x;
      col = mix(col, base * 1.04, on);
      glow = on;
#ifdef SEA_DEPTH
      glow = max(glow, min(vParams.y, 0.99));   // (Look 09: param b: what it keeps at any hour, a coin on the water.)
#endif
    } else if (pat == 11) {
      // water on a side face (a fall, a basin wall): falling streaks
      hatchable = 0.0;
      float x = along * 9.0 + sin(vW.y * 6.0 - uTime * 3.0) * 0.25;
      col = mix(col, shade(uFoam, s), lineAA(abs(fract(x) - 0.5), 0.08) * step(0.5, h1(vec2(floor(x), 0.0))) * 0.5 * fade(0.11));
    }

#ifdef SEA_DEPTH
    // (World 10b) The Empire's highest ground wears snow all year: the ground's own tops and cliffs (grass, earth,
    // rock; never a piece) over a snow line that wanders about level 10.5 in the cold north and east and level 12 in
    // mild water; in the warm south none, its towers and hills green to their tops. The tops lie white under a soft
    // inked edge, as the season's snow does; the cliffs between are plastered pale in streaks, so a snowy range reads
    // from the helm, where mostly its faces are seen. (Worked out before any branch: a derivative is only sure in
    // uniform flow.)
    float snowWarm = uSeaDepth.y > 0.5 ? texture(tSeaDepth, vW.xz * uSeaDepth.x).g : 1.0;
    float hs = (vW.y - 7.8 - 3.6 * min(snowWarm, 0.5) - (n2(vW.xz * 0.045) - 0.5) * 1.9 - (n2(vW.xz * 0.19 + 5.0) - 0.5) * 0.55) / 0.7
             + (n2(vW.xz * 1.7) - 0.5) * 0.5 * step(0.6, n.y) - 6.0 * smoothstep(0.55, 0.7, snowWarm);
    float hfw = max(fwidth(hs), 1e-4);
    // (World 19) On square rock it lies on the ledges and hangs over their lips; the faces stand bare, dusted here and there.
    float crUnder = mod(vEdge, 32.0), crAlong = dot(vW.xz, tang);
    float crHang = 0.16 + 0.16 * n2(vec2(crAlong * 3.1, 7.0)) + 0.55 * smoothstep(0.5, 0.95, n2(vec2(crAlong * 1.3, 2.0)));
    float crW = max(fwidth(crUnder), 1e-3);
    if (pat == 42 && snowWarm < 0.7 && vW.y > 5.5) {
      vec3 cool = uSnowShade / max(uSnowCol, vec3(1e-3));
      vec3 white = uSnowCol * mix(s, 1.0, 0.45) * mix(vec3(1.0), cool, clamp((1.0 - smoothstep(0.0, 1.0, s)) * 2.6, 0.0, 1.0));
      float high = smoothstep(0.35, 0.65, hs + crUnder / 0.7);
      float cov = (1.0 - smoothstep(crHang - crW, crHang + crW, crUnder)) * high;
      float dust = smoothstep(0.66, 0.8, n2(vec2(crAlong * 1.1, vW.y * 0.7))) * smoothstep(0.5, 2.5, hs) * 0.6;
      col = mix(col, white, max(cov, dust));
      pen = pen * (1.0 - cov) + (1.0 - smoothstep(0.7, 1.7, abs(crUnder - crHang) / crW)) * high * uSnowEdge * fade(0.4);
      hatchable *= 1.0 - 0.5 * cov;
    }
    if ((pat == 1 || pat == 3 || pat == 10) && snowWarm < 0.7 && vW.y > 6.8) {
      float sc0 = smoothstep(0.0, 1.0, s);
      vec3 cool = uSnowShade / max(uSnowCol, vec3(1e-3));
      vec3 white = uSnowCol * mix(s, 1.0, 0.55) * mix(vec3(1.0), cool, clamp((1.0 - sc0) * 2.6, 0.0, 1.0));
      if (n.y > 0.6) {
        float cov = smoothstep(0.5 - hfw, 0.5 + hfw, hs);
        col = mix(col, white, cov);
        pen = pen * (1.0 - cov * 0.85) + (1.0 - smoothstep(0.7, 1.7, abs(hs - 0.5) / hfw)) * uSnowEdge;
        hatchable = mix(hatchable, hatchable * 0.7, cov);
      } else if (side) {
        // Streaks down the cliffs: snow caught on the ledges of the beds, thinning down the face.
        float streak = n2(vec2(along * 1.3, vW.y * 0.35)) * 0.7 + n2(vec2(along * 4.1, vW.y * 1.2)) * 0.3;
        float cov = smoothstep(0.25, 0.6, streak + hs * 0.25) * smoothstep(-0.5, 0.4, hs) * 0.95;
        col = mix(col, white, cov);
        pen *= 1.0 - cov * 0.6;
      }
    }
#endif
#ifdef SEA_DEPTH
    // (Home 14) The opening's white water running up the sand (./storm.ts).
    if (stormOn()) col = stormWash(col, n, pen);
#endif
    // Seasons: autumn leaves, wet ground, settled snow.
    float snowAmt = 0.0;
    if (uSeasonOn > 0.5) col = seasonSurface(col, n, s, pat, top, pen, hatchable, snowAmt);

    // \u2500\u2500 pencil hatching in the shade, laid on the surface itself (see hatchLayer): it stays put when
    //    the view pans, orbits or zooms.
    bool flatish = abs(n.y) > 0.7;
    vec2 hp = flatish ? vW.xz : vec2(dot(vW.xz, tang), vW.y);
    float ang = (flatish ? 0.35 : 0.95) + (h1(vId * 91.7) - 0.5) * 0.4;
    vec2 hd = vec2(cos(ang), sin(ang));
    float depth = s > 0.95 ? 0.22 : (s > 0.85 ? 0.5 : (s > 0.75 ? 0.8 : 1.0));
    // Grounding: a cooler, darker tone, and the pencil pressed harder there.
    float gnd = hatchable > 0.5 ? grounding(n) * uGround : 0.0;
    col *= mix(vec3(1.0), vec3(0.76, 0.77, 0.9), gnd);
    depth = max(depth, gnd * 1.15);
    float amount = FINE > 0.0 ? hatchLayer(hp, hd, 0.0) * depth * FINE : 0.0;
    if (FINE > 0.0 && s < 0.75) {
      // the darkest faces get a second, crossing layer
      amount = max(amount, hatchLayer(hp / 1.3, vec2(-hd.y, hd.x), 9.0) * 0.6 * FINE);
    }
    col *= 1.0 - uHatch * hatchable * amount * 0.17;
    col = mix(col, uInk, clamp(pen * uPencil, 0.0, 1.0));
  }

#ifdef SEA
  // A region the opening sea has just reached inks itself in: pencil first, then its colours.
  if (uOffset.w >= 0.0 && uReveal.y < 1e5 && !seaWet) {
    float k = clamp((uReveal.y - uOffset.w) / 34.0, 0.0, 1.0);
    vec3 pencil = mix(uMist, vec3(dot(col, vec3(0.3, 0.59, 0.11))) * 0.92, 0.22);
    col = mix(pencil, col, smoothstep(0.3, 1.0, k));
  }
#endif
  // Lights (art-1 fix 3): a token flying to the interface (its instance's params.w = 2: a coin, a card, a
  // star) is self-lit, full: it keeps its own colours by night, and the mist never covers it (composite).
  if (vParams.w > 1.5) glow = 1.0;
#ifdef SEA_DEPTH
  else glow = min(glow, 0.99);   // (Look 09: a lamp is no token; from above the cloud lies over it.)
#endif
#if defined(SEA_DEPTH) || defined(SEA_FLOAT)
  // (Look 11) A lamp's glow is an even step of the picture's 255, a coin's and a token's an odd one: the first lays its light on
  // the water, the others do not (./sea-look.ts).
  glow = (floor(clamp(glow, 0.0, 1.0) * 127.5) * 2.0 + (vParams.w > 1.5 || (pat == 25 && vParams.y > 0.0) ? 1.0 : 0.0)) / 255.0;
#endif
#ifdef PAGE_GROUND
  if (glow < 3.5 / 255.0) glow = 0.0;   // (The least glows are the page's marks.)
#endif
  oColor = vec4(toSrgb(col), glow);
  oId = vec4(normalize(vVN).xy * 0.5 + 0.5, vId);
#ifdef SEA
  if (seaPaper) oId = vec4(0.5, 0.5, 0.0, 0.0);
  else if (!seaWet) oId.w = fract(oId.w + uIdSalt);
#endif
#endif
}
`,Wu=`
uniform float uSkyOn;    // 1: this sky (an Empire's, from an eye); 0: the page as it was
uniform float uSkyWarm;  // 0 full day, 1 the middle of dawn or dusk
uniform float uSkyDim;   // the light going, as night comes: 1 gone
uniform float uSunAz;
vec3 going(vec3 c){ return c * mix(vec3(1.0), vec3(0.36, 0.34, 0.58), uSkyDim); }
vec3 skyTop(){ return going(mix(vec3(0.27, 0.58, 0.86), vec3(0.45, 0.55, 0.86), uSkyWarm)); }
vec3 skyMid(){ return going(mix(vec3(0.56, 0.80, 0.95), vec3(0.76, 0.70, 0.92), uSkyWarm)); }
vec3 skyLow(){ return going(mix(vec3(0.90, 0.95, 0.97), vec3(1.00, 0.83, 0.80), uSkyWarm)); }
vec3 puffLit(){ return going(mix(vec3(1.00, 0.99, 0.96), vec3(1.00, 0.93, 0.87), uSkyWarm)); }
vec3 puffShade(){ return going(mix(vec3(0.70, 0.79, 0.93), vec3(0.75, 0.62, 0.86), uSkyWarm)); }
vec3 sunGlow(){ return going(mix(vec3(1.00, 0.97, 0.86), vec3(1.00, 0.86, 0.62), uSkyWarm)); }
// The height of the mist's billows over a place: round heaps with creases between them, small ones on large.
float heap(vec2 p){
  p += 5.0 * (vec2(n2(p * 0.07 + 11.0), n2(p * 0.07 + 23.0)) - 0.5);
  return 0.62 * abs(2.0 * n2(p * 0.085) - 1.0) + 0.38 * abs(2.0 * n2(p * 0.21 + 5.0) - 1.0);
}
// The mist from an eye by day: its own billows, in the sky's light; far off it goes to the sky's own foot. \`cpp\`: how much of
// the world a pixel spans there.
vec3 daySkyMist(vec3 c, float far, float night, vec3 dir, vec2 at, float cpp){
  if (uSkyOn < 0.5) return c;
  float k = smoothstep(0.62, 0.95, dot(c, vec3(0.299, 0.587, 0.114)));
  vec3 lit = mix(puffLit(), skyLow(), 0.25), shade = mix(puffShade(), skyLow(), 0.45);
  // (Its far banks lie one behind another: long low billows, each lit along its top and in shade under it.)
  // (Folded: the angle jumps a whole turn at due one way, and stood there as a seam down the mist.)
  float az = abs(atan(dir.x, dir.z)), dn = max(-dir.y, 0.0);
  float row = log2(dn + 0.012) * 3.4 + 0.9 * n2(vec2(az * 9.0, dn * 14.0)) + 0.35 * n2(vec2(az * 34.0, dn * 40.0 + 3.0));
  float bank = fract(row), some = 0.45 + 0.55 * n2(vec2(az * 5.0, floor(row) * 3.7));
  float fold = smoothstep(0.0, 0.12, bank) * (1.0 - smoothstep(0.12, 0.85, bank)) * some;
  // (Near by, heaps of cloud seen from over them, lit from the sun's side.)
  float near = (1.0 - far) * (1.0 - smoothstep(1.2, 5.0, cpp));
  if (near > 0.0) {
    float h = heap(at), away = heap(at + 2.2 * vec2(sin(uSunAz), cos(uSunAz)));
    k = mix(k, clamp(0.3 + 0.75 * h + 1.5 * (h - away), 0.0, 1.0), near);
  }
  k = mix(k, 1.0 - fold, far);
  vec3 m = mix(mix(shade, lit, k), skyLow(), far * 0.35 * smoothstep(0.12, 0.0, dn));
  return mix(c, m, 1.0 - night);
}
`,Gu=`
uniform sampler2D tClouds;   // light, openness, how far off, there
// The clouds at a place on the page over the sky's own colour there: white in the sun, blue where the sky alone lights them, deeper
// where they are shut in; far ones flat and pale, one shade of the distance, as the wonders far off are; a soft line round each.
vec3 skyClouds(vec3 sky, vec2 uv, vec2 px, float sunward){
  vec4 c = texture(tClouds, uv), l = texture(tClouds, uv - vec2(px.x, 0.0)), r = texture(tClouds, uv + vec2(px.x, 0.0)), d = texture(tClouds, uv - vec2(0.0, px.y)), u = texture(tClouds, uv + vec2(0.0, px.y));
  float there = (c.a * 2.0 + l.a + r.a + d.a + u.a) / 6.0;
  if (there <= 0.0) return sky;
  if (c.a < 0.5) c = l.a > 0.5 ? l : r.a > 0.5 ? r : d.a > 0.5 ? d : u;
  float far = c.b;
  vec3 deep = mix(puffShade() * 0.86, skyMid(), 0.3), soft = mix(puffShade(), puffLit(), 0.5);
  vec3 col = mix(deep, soft, smoothstep(0.22, 0.72, c.g));
  col = mix(col, mix(mix(puffShade(), puffLit(), 0.62), puffLit(), smoothstep(0.42, 0.78, c.g)), smoothstep(0.1, 0.42, c.r));
  // (Before the sun the light comes through its thin places.)
  col = mix(col, sunGlow(), sunward * smoothstep(0.35, 0.8, c.g) * 0.6);
  vec3 flat_ = mix(skyMid(), puffLit(), 0.42 + 0.3 * c.r);
  col = mix(col, flat_, smoothstep(0.25, 0.75, far));
  float line = max(max(abs(l.b - r.b), abs(d.b - u.b)) * 5.0, max(abs(l.a - r.a), abs(d.a - u.a)));
  col = mix(col, puffShade() * 0.72, smoothstep(0.25, 0.8, line) * 0.5 * (1.0 - smoothstep(0.15, 0.6, far)));
  return mix(sky, col, there * (1.0 - smoothstep(0.72, 1.0, far)));
}
vec3 daySky(vec3 dir, float px, vec2 uv, vec2 step_){
  float el = asin(clamp(dir.y, -1.0, 1.0)), az = atan(dir.x, dir.z);
  float y = max(el, 0.0);
  vec3 col = mix(skyLow(), skyMid(), smoothstep(0.0, 0.24, y));
  col = mix(col, skyTop(), smoothstep(0.14, 0.85, y));
  // (Washes laid by a wide brush.)
  col *= 1.0 + 0.035 * (n2(vec2(abs(az) * 5.0, y * 16.0)) - 0.5) + 0.02 * (n2(vec2(abs(az) * 17.0, y * 60.0)) - 0.5);
  // The sun, low: its disc, its glow.
  float sunEl = mix(0.42, 0.13, uSkyWarm) - 0.22 * uSkyDim;
  vec2 s = vec2(uSunAz, sunEl), ds = vec2(mod(az - s.x + 3.14159, 6.28318) - 3.14159, el - s.y);
  float sd = length(ds * vec2(cos(el), 1.0));
  float wide = mix(0.8, 1.3, uSkyWarm);
  col = mix(col, sunGlow(), 0.75 * exp(-sd * sd / (0.09 * wide)) + 0.25 * exp(-sd / (0.5 * wide)));
  col = mix(col, mix(vec3(1.0, 0.995, 0.96), vec3(1.0, 0.7, 0.5), uSkyDim), 1.0 - smoothstep(0.034, 0.034 + 2.0 * px, sd));
  // High wisps, combed by the wind.
  vec2 h = dir.xz / max(dir.y + 0.12, 0.05);
  vec2 hw = vec2(dot(h, vec2(0.86, 0.5)), dot(h, vec2(-0.5, 0.86)));
  float wisp = n2(vec2(hw.x * 0.55 + 2.0 * n2(hw * 0.35), hw.y * 3.2)) * 0.6 + n2(vec2(hw.x * 1.6, hw.y * 9.0)) * 0.4;
  col = mix(col, puffLit(), smoothstep(0.56, 0.82, wisp) * 0.55 * smoothstep(0.1, 0.35, y));
  col = skyClouds(col, uv, step_, exp(-sd / 0.35));
  col = mix(col, skyLow(), (1.0 - smoothstep(0.0, 0.055, y)) * 0.85);
  // Light gathers in the haze under the sun.
  col = mix(col, sunGlow(), 0.4 * exp(-ds.x * ds.x / 0.12) * (1.0 - smoothstep(0.0, 0.2, y)));
  return col;
}
`,Ku={tone:.035,cover:.05,edge:.6,seen:.12,lamps:.3},qu=`
// Further inside the light than this (columns) there is no cloud at all; further outside it than that, nothing tells the edge.
#define MIST_LIT -2.0
#define MIST_OUT ${ui.toFixed(1)}
#define MIST_SKY -1.0       // the sky's place (composite.ts placeOf)
#ifdef MIST_LOW
uniform sampler2D tMistTone;   // the cloud's tone; how much of it
uniform sampler2D tMistField;  // the light's edge, explored, the ships' clearings, the place read at (placeOf)
// (Look 11) Both are the mist's in their lower half and the sea's in their upper (./sea-look.ts); half a block kept from the line between.
vec2 halfOf(vec2 uv, float up){ float h = 1.0 / float(textureSize(tMistField, 0).y); return vec2(uv.x, clamp(uv.y * 0.5, 0.5 * h, 0.5 - 0.5 * h) + up); }
#define MIST_HALF(uv) halfOf(uv, 0.0)
#define SEA_HALF(uv) halfOf(uv, 0.5)
uniform sampler2D tMottle;     // r, g the paper's slow mottling (mottleFragment); b 1 where a cell's four corners say the same or nearly
#endif
`,Ju=`
precision highp float;
precision highp sampler2D;
uniform sampler2D tMistTone;
uniform sampler2D tMistField;
out vec4 oColor;
void main(){
  ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(tMistField, 0) / ivec2(1, 2) - 1;
  vec4 a0 = vec4(1e4), a1 = vec4(-1e4), b0 = a0, b1 = a1;
  for (int i = 0; i < 4; i++) {
    ivec2 p = min(at + ivec2(i & 1, i >> 1), last);
    vec4 a = texelFetch(tMistTone, p, 0), b = texelFetch(tMistField, p, 0);
    a0 = min(a0, a); a1 = max(a1, a);
    b0 = min(b0, b); b1 = max(b1, b);
  }
  vec4 a = a1 - a0, b = b1 - b0;
  // (The light's edge is told exactly only near it: far inside and far out it is all one.)
  bool edge = b1.x < -2.1 || b0.x > ${(ui+.1).toFixed(1)} || b.x < ${Ku.edge};
  bool lit = b1.x < -2.1;
  bool cloud = max(a.r, max(a.g, a.b)) < ${Ku.tone} && a.a < ${Ku.cover} && b.y < ${Ku.seen} && b.z < ${Ku.lamps};
  oColor = vec4(0.0, 0.0, edge && (lit || cloud) ? 1.0 : 0.0, 0.0);   // (Added to the mottling's picture: a page may read sixteen and no more.)
}
`,Yu=`
float mottleAt(vec2 p){ return (n2(p * 0.011) - 0.5) + 0.6 * (n2(p * 0.032 + 5.0) - 0.5); }
`,Xu=`
precision highp float;
precision highp sampler2D;
in vec2 vUv;
uniform vec2 uOut;
uniform float uPR;
uniform vec2 uOrigin;
out vec4 oColor;
${Bu}
${Yu}
void main(){
  vec2 fc = vUv * uOut / uPR;
  oColor = vec4(vec2(mottleAt(fc), mottleAt(fc - uOrigin)) / 1.6 + 0.5, 0.0, 1.0);
}
`,Zu=`
// uSeaLook: x 1: all of it, 0: the colour, the patches and the swells (../levels.ts: sea); y: how far it is night (0 to 1)
float seaEven(){ return smoothstep(0.1, 0.8, (uTint.r - uTint.b) * 3.2) * (1.0 - uSeaLook.y); }
float seaShoal(vec2 p){ return smoothstep(uSeaBands.y, uSeaBand6, uSeaDepth.y > 0.5 ? texture(tSeaDepth, p * uSeaDepth.x).r : 0.3); }
vec3 seaShine(float dusk){ return mix(mix(vec3(1.0, 0.98, 0.90), vec3(1.0, 0.76, 0.42), dusk), vec3(0.80, 0.90, 1.0), uSeaLook.y); }
`,Qu=`
uniform vec2 uSeaLook;    // (the page's has it from ./page-ground.ts)
${Zu}
#ifdef PERSP
// The swells run with the light, the sun's and the moon's (they stand nearly across the sky from each other): run across it,
// neither side of a swell was lit.
const vec2 SWELL = vec2(-0.62, 0.785), SECOND = vec2(-0.97, 0.243);
// A set of swells along d, k radians a column: its height (about -0.7 to 1, times its strength) and its slope. Broad in the
// trough, sharper at the crest, as a sea's are; the crests bend. strong: how much of it is here (groupOf).
float swellAt(vec2 p, vec2 d, float k, float pace, float bend, float wander, float seed, float strong, inout vec2 slope){
  vec3 w = n2g(p * bend + seed);
  float ph = dot(p, d) * k - uTime * pace + wander * w.x, s = sin(ph);
  slope += (d + wander * bend / k * w.yz) * strong * cos(ph) * 1.15 / (1.7 - s);
  return strong * (1.57 / (1.7 - s) - 1.24);
}
// How strong a set is at p: by dusk and night they run on, stronger here and weaker there. In full day the light shows each of them
// plainly, and that was stripes from edge to edge: so then (day 1) they come in short groups, \`size\` the least of one along
// its way and along its crest (1 / columns), with calm water between.
float groupOf(vec2 p, vec2 d, float bend, float seed, vec2 size, float day){
  float on = day < 1.0 ? 0.5 + 0.5 * smoothstep(0.28, 0.64, n2(p * bend * 0.55 + seed + 7.0)) : 0.0;
  if (day <= 0.0) return on;
  return mix(on, smoothstep(0.50, 0.78, n2(vec2(dot(p, d), dot(p, vec2(-d.y, d.x))) * size + seed * 3.0)), day);
}
#endif

// What lays its light on the water: a lamp, a lit window, a lighthouse. Not a coin or a token on its way to the count (./surface.ts
// gives those an odd glow), nor the white sparks on the sea itself.
bool lampLit(vec4 c){ return c.a > 0.1 && c.b < 0.86 * c.r && mod(floor(c.a * 255.0 + 0.5), 2.0) < 0.5; }
float farOff(ivec2 px){
  float d = texelFetch(tDepth, px, 0).x;
#ifdef PERSP
  return linZ(d);
#else
  return uNear + d * uDepthRange;
#endif
}
// Whether there is water here to lay anything on (a block and a half each way, for the page reads between blocks).
bool waterBy(){
  vec2 size = vec2(textureSize(tDepth, 0)), o = vec2(1.5 * uBlockPx, 0.0);
  float sea = dot(vW - uEye, uForward);
  ivec2 at = ivec2(vUv * size);
  return max(farOff(at), max(farOff(at + ivec2(o.x)), farOff(at - ivec2(o.x)))) > sea - 0.35;
}
// What stands over the water, seen in it from P along R: its colour (rgb) and how much (a); \`lamps\`: the light it gives.
vec4 mirrored(vec3 P, vec3 R, out float lamps){
  lamps = 0.0;
  vec4 hit = vec4(0.0);
  float s = 0.4;
  bool dark = uGlow > 0.02;
  int most = dark ? 6 : 5;          // (by night as far up as a lighthouse's lamp)
  vec2 size = vec2(textureSize(tColor, 0));
  float side = 1.3 * uBlockPx;
  for (int i = 0; i < most; i++) {
    vec3 q = P + R * s - uEye;
    float z = dot(q, uForward);
    vec2 at = vec2(dot(q, uRight) / dot(uRight, uRight), dot(q, uUp) / dot(uUp, uUp));
#ifdef PERSP
    at /= z;
#endif
    if (at.y > 0.99 || abs(at.x) > 0.995) break;
    ivec2 px = ivec2((at * 0.5 + 0.5) * size);
    vec4 c = texelFetch(tColor, px, 0);
    float reach = 0.6 + s * 0.6;
    // (Marked ground, open water with it, has next to no alpha and no colour of its own: it is not a thing standing there, and
    // most of what is looked at is that. Only for the rest is it asked how far off it is.)
    if (hit.a < 0.95 && (c.a > 3.5 / 255.0 || c.r + c.g + c.b > 0.0)) {
      float behind = z - farOff(px);
      // (Laid by how squarely the look meets it, the next step's over it: all or nothing, each block flickered between a hit and
      // a miss as she sailed. Derek, 2026-12-30: "water shadow recalculation flickers while sailing".)
      float by = smoothstep(0.0, 0.3 * reach, behind) * (1.0 - smoothstep(0.55 * reach, 1.15 * reach, behind)) * (1.0 - smoothstep(3.0, 11.0, s)) * (1.0 - hit.a);
      hit += vec4(c.rgb * by, by);
    }
    // A light is drawn out down the water toward her, in broken bars: near its place in the mirror is near enough. Looked for to
    // one side as well, the left and the right by turns: a lamp is a few pixels wide, and its light a dash, not a dot.
    if (dark) for (int k = 0; k < 2; k++) {
      ivec2 to = ivec2(px.x + (k == 0 ? 0 : (i & 1) == 0 ? int(side) : -int(side)), px.y);
      vec4 l = k == 0 ? c : texelFetch(tColor, to, 0);
      if (!lampLit(l)) continue;
      float behind = z - farOff(to);
      if (behind > -1.0 - s && behind < 2.0 * reach) lamps = max(lamps, smoothstep(0.1, 0.8, l.a) * (k == 0 ? 1.0 : 0.8) * (1.0 - 0.75 * smoothstep(1.0, 28.0, s)));
    }
    s *= dark ? 2.05 : 1.8;
  }
  return vec4(hit.rgb / max(hit.a, 1e-3), hit.a);
}

/**
 * form: how far the water here leans to the light (x), the patch it lies in, pale -0.5 to deep 0.5, or over a shoal the net of light
 * on its bottom (y), how far over a crest's dab of light it is (z), and over a glint's (w). laid: what lies over its colour, the sky
 * and the things mirrored in it, and how much of the water they hide.
 */
void seaFields(vec3 ray, out vec4 form, out vec4 laid){
  form = vec4(0.0, 0.0, -1.0, -1.0);
  laid = vec4(0.0);
#ifdef PERSP
  if (ray.y > -1e-3 * length(ray)) return;
  groundUnder(uEye, ray, uSeaY);
#else
  vec2 ndcL = vUv * 2.0 - 1.0;
  groundUnder(uEye + uRight * ndcL.x + uUp * ndcL.y, ray, uSeaY);
#endif
  gJx *= uBlockPx;
  gJy *= uBlockPx;
  float night = uSeaLook.y, dusk = seaEven();
  bool all_ = uSeaLook.x > 0.5;
  vec2 p = vW.xz;

  // The light: the sun of the sky she sees, or the moon; over the town the drawing's own.
#ifdef PERSP
  vec2 way = night > 0.5 ? normalize(uMoon.xz) : uSkyOn > 0.5 ? vec2(sin(uSunAz), cos(uSunAz)) : normalize(uLight.xz);
#else
  vec2 way = normalize(uLight.xz);
#endif

  // \u2500\u2500 the patches: depth and wind, each size turned its own way and all of them bent out of true by a slower one
  vec2 bent = p + 26.0 * (vec2(n2(p * 0.017 + 4.0), n2(p * 0.017 + 71.0)) - 0.5);
  float big = n2(mat2(0.94, 0.34, -0.34, 0.94) * bent * 0.021 + 13.0), mid = n2(mat2(0.42, -0.91, 0.91, 0.42) * bent * 0.055 + vec2(uTime * 0.008, 29.0));
  float small = n2(mat2(0.77, 0.64, -0.64, 0.77) * p * 0.15 + vec2(-uTime * 0.02, 53.0));
  float deep = 0.50 * big + 0.32 * mid + 0.18 * small;
  float patch_ = 0.6 * smoothstep(0.28, 0.72, deep) + 0.4 * smoothstep(0.47, 0.545, deep) - 0.5;   // (a wash with an edge here and there)
#ifdef PERSP
  float wind = smoothstep(0.50, 0.72, mid);
#else
  float wind = smoothstep(0.50, 0.72, 0.6 * mid + 0.4 * n2(mat2(0.17, 0.98, -0.98, 0.17) * bent * 0.034 + vec2(uTime * 0.015, 90.0)));
#endif

  // \u2500\u2500 form
  vec2 wave = vec2(0.0), chop = vec2(0.0);
#ifdef PERSP
  float away = length(ray) * (uSeaY - uEye.y) / ray.y;
  // (Swells live near the eye. Far off, and from high up, they would lie in lines.)
  float near1 = (1.0 - smoothstep(45.0, 150.0, away)) * (1.0 - uFlat), near2 = (1.0 - smoothstep(22.0, 70.0, away)) * (1.0 - uFlat);
  // (Look 12) Round a whirlpool the water bends down to its rim: no swell crosses that.
  if (uWhirl.z > 0.0) {
    float calm = smoothstep(1.15, 2.1, length(p - uWhirl.xy) / uWhirl.z);
    near1 *= calm;
    near2 *= calm;
  }
  if (near1 > 0.0) {
    // Where the pixel's ray meets the swell itself: a crest stands before the water behind it.
    vec2 none = vec2(0.0), back = ray.xz / min(ray.y, -0.22 * length(ray));
    float day = 1.0 - smoothstep(0.0, 0.6, max(dusk, night));
    float g1 = groupOf(p, SWELL, 0.041, 3.0, vec2(0.070, 0.060), day), g2 = near2 > 0.0 ? groupOf(p, SECOND, 0.083, 19.0, vec2(0.100, 0.125), day) : 0.0;
    vec2 q = p;
    if (g1 > 0.0) q += back * swellAt(p, SWELL, 0.36, 0.80, 0.041, 5.0, 3.0, g1, none) * 0.85 * near1;
    vec3 hand = n2g(q * 0.9 + 5.0);
    q += vec2(hand.x - 0.5, hand.y * 0.3) * 0.7;   // (a hand's edge, not a ruler's)
    vec2 s1 = vec2(0.0), s2 = vec2(0.0);
    float high = g1 > 0.0 ? swellAt(q, SWELL, 0.36, 0.80, 0.041, 5.0, 3.0, g1, s1) * near1 : 0.0;
    if (g2 > 0.0) high += 0.35 * swellAt(q, SECOND, 0.83, 1.25, 0.083, 2.6, 19.0, g2, s2) * near2;
    wave = s1 * 0.62 * near1 + s2 * mix(0.30, 0.50, day) * near2;   // (the shorter ones by day more their own)
    // The light caught along the top of a swell, in dabs that ride with it.
    if (high * near1 > 0.3) {
    vec2 r = p - SWELL * uTime * 2.2;
    vec2 rs = vec2(dot(r, SWELL) * 2.6, dot(r, vec2(-SWELL.y, SWELL.x)) * 0.9);
    float dab = 0.65 * n2(rs + 37.0) + 0.35 * n2(rs * 2.3 + 11.0);
    // (Here and there along it, never the whole length of one.)
    form.z = (high * near1 - 0.86) * 0.6 - 1.1 * (0.60 - dab) - 0.6 * smoothstep(0.62, 0.40, n2(rs * vec2(0.10, 0.22) + 71.0)) - 0.35 * (1.0 - smoothstep(20.0, 42.0, away));   // (nor hard by the eye, where a dab is a sheet)
    }
  }
#endif
  // (The fine ripples: only in the light's road and out where things are mirrored, not under the eye, where they said little.)
  float road = 0.0, ripple = 1.0;
#ifdef PERSP
  vec3 v = normalize(ray);
  float low = clamp(1.0 + v.y, 0.0, 1.0);    // 1 looking level over the water
  float off = acos(clamp(dot(normalize(v.xz), way), -1.0, 1.0));
  float wide = mix(0.42, 0.15, smoothstep(0.35, 0.97, low));
  road = exp(-off * off / (wide * wide)) * smoothstep(0.42, 0.62, low);   // (it ends short of her, where the gun's ring lies)
  ripple = max(smoothstep(0.0, 0.1, road), smoothstep(0.28, 0.45, low));
#endif
  if (all_ && ripple > 0.0) {
    vec2 cp = vec2(dot(p, vec2(0.8, 0.6)) * 1.9, dot(p, vec2(-0.6, 0.8)) * 0.95);
    float fine = 1.0 - smoothstep(0.7, 1.8, max(span(vec2(1.52, 1.14)), span(vec2(-0.57, 0.76))));
    if (fine > 0.0) {
      vec2 a = n2g(cp + uTime * vec2(-0.42, 0.11)).yz + n2g(cp * 1.7 + 31.0 + uTime * vec2(0.35, 0.23)).yz * 0.7;
      chop = (a.x * vec2(0.8, 0.6) + a.y * 0.6 * vec2(-0.6, 0.8)) * fine * ripple * (0.55 + 0.45 * wind);
    }
  }
  float toSun = -dot(wave + chop * 0.2, way);            // above 0: this face looks toward the light
  form.x = toSun;

  // \u2500\u2500 over the shoals the bottom shows: dark weed on it, and the light the ripples gather, in a slow net
  float shoal = seaShoal(p), seen = shoal * clamp((PX - 7.0) / 12.0, 0.0, 1.0);
  float net = 0.0;
  if (all_ && seen > 0.02) {
    vec2 b = p + wave * 0.35;
    float line = abs(n2(b * 1.05 + vec2(uTime * 0.13, 0.0)) - n2(mat2(0.6, 0.8, -0.8, 0.6) * b * 1.2 + vec2(8.0, -uTime * 0.11)));
    net = (0.5 * (1.0 - smoothstep(0.0, 0.10, line)) - 0.4 * smoothstep(0.60, 0.72, n2(b * 0.62 + 61.0))) * seen;
  }
  form.y = mix(patch_, net, shoal);

  // \u2500\u2500 light on it: the sky in the faces that lean away, the road, the glints
  vec3 shine = seaShine(dusk);
#ifdef PERSP
  float sheen = pow(low, 4.0) * clamp(0.7 + 0.8 * dot(wave, normalize(v.xz)), 0.0, 1.0) * 0.55;
  vec3 sky = uSkyOn > 0.5 ? mix(skyMid(), skyLow(), 0.35) : vec3(0.62, 0.78, 0.90);
  sky = mix(mix(sky, vec3(0.46, 0.50, 0.54), dusk), vec3(0.15, 0.27, 0.46), night);
  laid = vec4(sky * sheen, sheen);
  laid.rgb += shine * road * (0.06 + 0.16 * smoothstep(0.0, 0.4, toSun)) * (all_ ? 1.0 : 0.6);
#else
  // (From above there is no road: a little of the light lies where the wind ruffles the water.)
  road = 0.34 * wind;
#endif
  if (!all_) return;
  form.w = 0.45 * toSun + 0.62 * dot(chop, way) + 0.24 - mix(1.0, 0.24, road);

  // \u2500\u2500 what stands in it, broken by the swell. (Not from a height: it is too small there to be missed, and dear.)
#ifndef PERSP
  float close_ = 1.0 - smoothstep(26.0, 34.0, length(uUp));   // (half the columns the page is high)
#else
  // (Steeply down into it one sees the water, not what stands over it: least of all her own mast and lamp, under her stern.)
  float close_ = smoothstep(0.28, 0.52, low);
#endif
  if (close_ <= 0.0) return;
  if (!waterBy()) return;
  vec3 n = normalize(vec3(-wave.x * 0.045 - chop.x * 0.012, 1.0, -wave.y * 0.045 - chop.y * 0.012));
  vec3 r = reflect(normalize(ray), n);
  r.y = max(r.y, 0.05);
  float lamps;
  vec4 m = mirrored(vW, r, lamps);
  m.a *= 0.32 * close_;
  // (Seen in the water a thing is darker than it is, and its colour half the water's.)
  vec3 its = mix(m.rgb, vec3(dot(m.rgb, vec3(0.3, 0.6, 0.1))), 0.5);
  its *= mix(mix(vec3(0.42, 0.62, 0.80), vec3(0.16, 0.34, 0.44), dusk), vec3(0.14, 0.22, 0.40), night);
  laid = vec4(its * m.a + laid.rgb * (1.0 - m.a), m.a + laid.a * (1.0 - m.a));
  float lamp = lamps * uGlow * 0.72 * close_;
  laid = vec4(vec3(1.0, 0.76, 0.42) * lamp + laid.rgb * (1.0 - lamp), lamp + laid.a * (1.0 - lamp));
}`,$u=`
${Zu}
#ifdef PERSP
#define SPARK 0.92
#else
#define SPARK 0.4
#endif
// col: the drawing there before the grade (its depth, its shoals, its marks); g: graded; fire: what a flame near by adds to it.
vec3 seaLook(vec3 col, vec3 g, vec3 fire, vec2 at, vec4 form, vec4 laid){
  float night = uSeaLook.y, dusk = seaEven(), shoal = seaShoal(at), patch_ = form.y * (1.0 - shoal), net = form.y * shoal * 2.0;
  float lit = 0.65 * smoothstep(0.0, 0.46, form.x) + 0.35 * smoothstep(0.17, 0.23, form.x);
  float shade_ = 0.65 * smoothstep(0.0, 0.46, -form.x) + 0.35 * smoothstep(0.19, 0.25, -form.x);
  // By day the drawing's own, teal in the pale and blue in the deep; by dusk teal to ink; by night a deep clear blue.
  float l = dot(col, vec3(0.299, 0.587, 0.114)), k = clamp((l - 0.55) / 0.45, 0.0, 1.0), mark = smoothstep(0.88, 1.0, l) * 0.6;
  vec3 sea = g;
  if (night < 1.0) {
    sea *= mix(vec3(0.70, 0.90, 0.97), vec3(0.98, 1.05, 1.0), shoal);
    sea *= 1.0 - patch_ * vec3(0.40, 0.23, 0.10);
    sea = sea * (1.0 - shade_ * vec3(0.22, 0.13, 0.055)) + (1.0 - sea) * lit * vec3(0.085, 0.15, 0.21);   // (half of what dusk and night have: more drew the eye off the ships)
  }
  if (dusk > 0.0) {
    vec3 even = mix(mix(vec3(0.065, 0.225, 0.360), vec3(0.180, 0.480, 0.540), k), vec3(1.0, 0.80, 0.56), mark);
    even *= 1.0 - patch_ * vec3(0.50, 0.38, 0.24);
    sea = mix(sea, even * (1.0 - shade_ * vec3(0.48, 0.42, 0.28)) + lit * vec3(0.085, 0.150, 0.110), dusk);
  }
  if (night > 0.0) {
    vec3 dark = mix(mix(vec3(0.090, 0.195, 0.405), vec3(0.20, 0.39, 0.58), k), vec3(0.50, 0.65, 0.84), mark);
    dark *= 1.0 - patch_ * vec3(0.44, 0.33, 0.20);
    sea = mix(sea, dark * (1.0 - shade_ * vec3(0.48, 0.40, 0.28)) + lit * vec3(0.065, 0.125, 0.175), night);
  }
  sea = net < 0.0 ? sea * (1.0 + 0.24 * net * (1.0 - 0.7 * night)) : sea + (1.0 - sea) * net * 0.26 * (1.0 - 0.6 * max(night, dusk));
  sea = sea * (1.0 - laid.a) + laid.rgb;
  // (A glint is pale in its middle and deeper round it: by dusk gold round a bright heart, not one flat tan.)
  vec3 rim = mix(mix(vec3(0.80, 0.92, 1.0), vec3(1.0, 0.60, 0.20), dusk), vec3(0.52, 0.70, 0.95), night), heart = mix(mix(vec3(1.0), vec3(1.0, 0.90, 0.58), dusk), vec3(0.88, 0.95, 1.0), night);
  sea = mix(sea, mix(rim, heart, smoothstep(0.05, 0.22, form.w)) * (1.0 + 0.12 * dusk), smoothstep(0.0, 0.06, form.w) * SPARK);
#ifdef PERSP
  // The crests: dabs of light, gold by dusk.
  float cap = smoothstep(0.0, 0.05, form.z);
  sea = mix(sea, mix(rim, heart, smoothstep(0.02, 0.16, form.z)), cap * 0.8);
#endif
  // A fire's light lies on the water by it, on the faces turned up to it.
  return sea + max(fire, vec3(0.0)) * max(night, dusk) * (0.55 + 0.45 * lit - 0.25 * shade_);
}`,ed=`
precision highp float;
in vec3 position;
out vec2 vUv;
void main(){
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`,td=e=>ed.replace(`0.0, 1.0)`,`${e}.0, 1.0)`),nd=`
precision highp float;
in vec2 vUv;
uniform vec3 uPaper;        // sRGB
uniform vec3 uInk;          // sRGB
uniform vec3 uEye;          // centre of the camera plane
uniform vec3 uRight;        // camera right * half width
uniform vec3 uUp;           // camera up * half height
uniform vec3 uForward;
uniform vec4 uSlab;         // centre x, centre z, half size x, half size z
uniform float uShadowY;
uniform float uShadow;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y;
  // Where this pixel's ray meets the sheet of paper the island floats above.
  float t = (uShadowY - p.y) / min(uForward.y, -0.01);
  vec3 hit = p + uForward * t;
  float d = sdRound(hit.xz - uSlab.xy - vec2(-0.5, -0.9), uSlab.zw, 3.4);
  float sh = uShadow * (1.0 - smoothstep(-1.4, 2.6, d));
  oColor = vec4(mix(uPaper, uInk, sh), 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`,rd=`
precision highp float;
in vec2 vUv;
uniform vec3 uPaper;        // sRGB
uniform vec3 uInk;          // sRGB
uniform vec3 uSeaWash;      // sRGB
uniform vec3 uEye;
uniform vec3 uRight;        // right * tan(half fov across)
uniform vec3 uUp;           // up * tan(half fov up)
uniform vec3 uForward;
uniform vec4 uSlab;         // centre x, centre z, half size x, half size z
uniform float uSeaY;
uniform float uPxAngle;     // the height of a CSS pixel, as a tangent, at the screen's centre
uniform float uFlat;        // 0 the sky, to 1 the builder's paper (a narrow field of view: eyecam.ts)
uniform float uShadowY;     // the builder's paper: the sheet under the slab, and its shadow's strength
uniform float uShadow;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
${Bu}
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 dir = normalize(uForward + uRight * ndc.x + uUp * ndc.y);
  float az = atan(dir.x, dir.z);
  vec3 col = uPaper;
  // A wash low in the sky, its upper edge wandering as a brush's does.
  float reach = 0.16 + 0.05 * (n2(vec2(az * 3.0, 1.0)) - 0.5) + 0.03 * (n2(vec2(az * 11.0, 4.0)) - 0.5);
  float sky = 1.0 - smoothstep(0.0, reach, max(dir.y, 0.0));
  col = mix(col, uSeaWash, sky * 0.32 * step(0.0, dir.y));
  if (dir.y < 0.0) {
    // The far sea: where this ray meets the water's level, outside the slab.
    float t = (uSeaY - uEye.y) / dir.y;
    vec2 hit = uEye.xz + dir.xz * max(t, 0.0);
    vec2 q = abs(hit - uSlab.xy) - uSlab.zw;
    float out_ = length(max(q, 0.0));
    float fadeAway = 1.0 - smoothstep(4.0, 70.0 + 30.0 * n2(vec2(az * 2.0, 7.0)), out_);
    float wash = (0.55 + 0.45 * fadeAway) * fadeAway * smoothstep(0.0, 0.004, -dir.y);
    wash *= 0.92 + 0.16 * n2(hit * 0.05);
    col = mix(col, uSeaWash, clamp(wash, 0.0, 1.0) * 0.9);
    // A few long swells in pencil, lying on the water, thinning out with the wash.
    float w = hit.y * 0.35 + 0.6 * n2(hit * 0.04);
    float fw = max(fwidth(w), 1e-4);
    float line = 1.0 - smoothstep(0.0, fw * 1.4, abs(fract(w) - 0.5) - 0.0);
    float broken = smoothstep(0.55, 0.7, n2(vec2(hit.x * 0.08, floor(w) * 3.1)));
    col = mix(col, mix(uSeaWash, uInk, 0.35), line * broken * fadeAway * 0.5 * step(fw, 0.4));
  }
  // The horizon, pencilled lightly where the sea wash has thinned away.
  float hz = abs(dir.y) / max(uPxAngle, 1e-5);
  col = mix(col, uInk, (1.0 - smoothstep(0.3, 1.1, hz)) * 0.18 * (0.6 + 0.4 * n2(vec2(az * 40.0, 2.0))));
  if (uFlat > 0.0) {
    // Seen down a narrow field of view from far off, the picture is the orbit camera's, and so is the
    // page behind it: paper, with the slab's shadow where this ray meets the sheet under it (paperFragment).
    float sh = 0.0;
    if (dir.y < -1e-4) {
      vec3 hit = uEye + dir * ((uShadowY - uEye.y) / dir.y);
      sh = uShadow * (1.0 - smoothstep(-1.4, 2.6, sdRound(hit.xz - uSlab.xy - vec2(-0.5, -0.9), uSlab.zw, 3.4)));
    }
    col = mix(col, mix(uPaper, uInk, sh), uFlat);
  }
  oColor = vec4(col, 0.0);
  oId = vec4(0.5, 0.5, 0.0, 0.0);
}
`,id=`
precision highp float;
precision highp sampler2D;
precision highp sampler3D;
in vec2 vUv;
#ifdef MIST_PASS
layout(location = 0) out vec4 oTone;
layout(location = 1) out vec4 oField;
#else
out vec4 oColor;
#endif

uniform sampler2D tColor;
uniform sampler2D tId;
uniform sampler2D tDepth;
uniform sampler3D tNoise;
#ifdef INK_TEX
uniform sampler2D tInk;
#endif
uniform vec2 uOut;         // this pass's target size, device pixels
uniform float uPR;         // device pixels per CSS pixel in this target
uniform vec2 uOrigin;      // the world origin on screen, CSS pixels from the bottom left
uniform float uTime;
uniform vec3 uEye;         // the camera: centre of its plane, right and up times the half size,
uniform vec3 uRight;       // the way it looks, and the near plane's distance (world units)
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uCss;        // CSS pixels per world unit
uniform float uThick;      // line width of a silhouette, CSS pixels
uniform float uInner;      // width of seams and creases, as a share of it
uniform float uDepthRange; // far - near, world units
uniform float uDepthT;     // depth jump threshold, world units
uniform vec3 uWeights;     // ink strength of a silhouette, a seam, a crease
uniform float uWobble;
uniform float uBoil;
uniform float uPaperAmt;
uniform vec3 uInk;
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform vec3 uShadeTint;   // the tint of faces turned away from the light
uniform vec3 uLightView;   // the light's direction in view space
uniform float uChroma;
uniform float uContrast;
uniform vec3 uLampWarm;
uniform vec3 uStar;
uniform float uGlow;
uniform float uStars;
uniform float uHalo;
uniform float uFestive;
uniform float uFog;        // Seasons: mist, 0 to 1 (lying low, by the water)
uniform vec3 uFogCol;      // its colour, graded (the paper's)
uniform float uFogY;       // the waterline
#ifdef LIGHT_MIST
// The Lights (one world): the mist over what no light reaches (render/mist.ts): r clear, g seen, soft.
${ci}
${H}
${qu}
${Pr}
uniform vec3 uMistCol;     // the mist's grey (sRGB, before the grade)
uniform vec3 uLampCol;     // the lamplight at the edge of the light (sRGB)
uniform float uMistSnow;   // settled snow, 0 to 1: the mist a step cooler and darker, so white land stands off it
uniform vec4 uWarmAt[3];   // Home 05b, a flame's light (warmlight.ts): where it burns (world) and its reach, columns
uniform vec4 uWarmCol[3];  // ... its colour by the flame, and its strength (0: none)
uniform vec3 uLeaf;        // Home 05d, the Empire's dusk and dawn: green things' own share of the light (1: none)
uniform vec3 uStormSea;    // Home 14, the opening's storm (sea-storm.ts): the sea's ink id as the id buffer holds it, and 1 while the storm lifts the sea
#endif    // Seasons: festival lights up; halos take each light's own colour
float gInkAway = 0.0;      // (Empire, seen from an eye) how far toward the paper distance lightens the ink
#ifdef PERSP
// Fly mode. uEye is the eye, uRight and uUp are the screen's right and up times the tangent of the
// half field of view, so a pixel's ray is uForward + uRight * ndc.x + uUp * ndc.y. linZ() turns a
// depth sample into the distance along the view: from a reversed floating-point buffer (REVZ, 1 at
// the near plane, 0 at the far one) or from the straight distance the surface wrote itself.
uniform float uFocal;      // CSS pixels per world unit at a distance of one
uniform vec4 uInkW;        // line widths: far, near outline, inner; and the far detail share
uniform vec2 uInkPx;       // the zooms (CSS pixels per unit) called far and near
uniform float uFlat;       // 0 stars on the sky, to 1 stars on the page (a narrow field of view: eyecam.ts)
uniform vec3 uMoon;        // the moon's direction
uniform vec4 uHaze;        // Empire's open sea: the haze at the horizon (rgb, as the sky's colour) and how much (0 or 1)
uniform vec2 uHazeAt;      // ... from this distance along the ray to this one, everything is gone into it
float gInner = 1.0;
vec3 gWeights = vec3(1.0);
#define INNER gInner
#define WEIGHTS gWeights
float linZ(float d){
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}
#else
#define INNER uInner
#define WEIGHTS uWeights
#endif
// Of two depth samples, the nearer.
#if defined(PERSP) && defined(REVZ)
#define NEARER max
#else
#define NEARER min
#endif

${Bu}
${Yu}
${Vu}
#ifdef LIGHT_MIST
${Wu}
#endif
#if defined(PERSP) && defined(LIGHT_MIST)
${Gu}
#endif
#if defined(PAGE_GROUND) && !defined(INK_ONLY) && !defined(GHOST)
#define PAGE_LOOK
${Lu}
#ifdef SEA_PASS
uniform float uBlockPx;
${Qu}
#elif defined(MIST_LOW)
${$u}
#endif
#undef PX
#undef CSS
#endif

// Value noise in 3D, four channels at once: a 32-cube of random values (index.ts) read with the
// hardware's filtering at smoothed coordinates, so it is as smooth as computed value noise for one
// texture read instead of eight hashes.
vec4 n3(vec3 p){
  vec3 i = floor(p), f = p - i;
  return texture(tNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 32.0);
}

// The pen at this pixel: x, y the line's wobble (-0.5 to 0.5, CSS pixels), z its weight and w its
// ink density (0 to 1, slow). The noise is read at the world point under the pixel, so it travels
// with the drawing. Across an outline the two sides lie far apart, so it is read at the nearest
// surface within two pixels: both sides of a line, and the line itself, share one point. Its scale
// follows the zoom in powers of two, blended (as the hatching's spacing is), so the wobble stays
// about five pixels long at every zoom and nothing jumps while zooming.
vec4 penAt(vec2 uv, float t){
  vec2 r = 2.0 * uPR / uOut;
  float d = texture(tDepth, uv).x;
#ifndef INK_TEX
  // (Where the lines came from the half-resolution ink pass only the density is read here, and a
  // density that differs either side of an outline does not show.)
  d = NEARER(d, NEARER(texture(tDepth, uv + vec2(r.x, 0.0)).x, texture(tDepth, uv - vec2(r.x, 0.0)).x));
  d = NEARER(d, NEARER(texture(tDepth, uv + vec2(0.0, r.y)).x, texture(tDepth, uv - vec2(0.0, r.y)).x));
#endif
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
  float z = linZ(d);
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z + t;
  float lod = log2(max(uFocal / z, 1e-3));
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + d * uDepthRange) + t;
  float lod = log2(max(uCss, 1e-3));
#endif
  float o = floor(lod), fr = lod - o, s = exp2(o);
  // Each pair of octaves spans a factor of two on the page around the pen's own scale: about five
  // pixels for the wobble (0.21 a pixel) and a few dozen for weight and density (0.04).
  // The finer octave of one zoom is the coarser of the next, offset and all, so there is no seam.
  vec2 slow = mix(n3(p * s * 0.04 + 41.0).zw, n3(p * s * 0.08 + 41.0).zw, fr);
#ifdef INK_TEX
  return vec4(0.0, 0.0, slow);          // the lines were found in the ink pass; only the density is left
#else
  vec2 wob = mix(n3(p * s * 0.21).xy, n3(p * s * 0.42).xy, fr);
  return vec4(wob - 0.5, slow);
#endif
}

vec3 decN(vec4 s){ vec2 xy = s.xy * 2.0 - 1.0; return vec3(xy, sqrt(max(0.0, 1.0 - dot(xy, xy)))); }

// px is the pen's half-width for silhouettes; seams and creases, the lines inside a shape, are
// drawn with a finer one (uInner of it), so a close-up keeps a delicate interior and a firm outline.
// Seams and creases: the ink id changes or the normal turns between a point and its four neighbours.
float surfaceEdgeAt(vec2 uv, vec2 px){
  vec4 s0 = texture(tId, uv);
  vec3 n0 = decN(s0);
  vec2 ox = vec2(px.x * INNER, 0.0), oy = vec2(0.0, px.y * INNER);
  vec4 sa = texture(tId, uv + ox), sb = texture(tId, uv - ox), sc = texture(tId, uv + oy), sd = texture(tId, uv - oy);
  float eId = step(0.5 / 255.0, abs(sa.z - s0.z) + abs(sa.w - s0.w));
  eId = max(eId, step(0.5 / 255.0, abs(sb.z - s0.z) + abs(sb.w - s0.w)));
  eId = max(eId, step(0.5 / 255.0, abs(sc.z - s0.z) + abs(sc.w - s0.w)));
  eId = max(eId, step(0.5 / 255.0, abs(sd.z - s0.z) + abs(sd.w - s0.w)));
  float turn = min(min(dot(n0, decN(sa)), dot(n0, decN(sb))), min(dot(n0, decN(sc)), dot(n0, decN(sd))));
  float eN = 1.0 - smoothstep(0.8, 0.9, turn);
  return max(eId * WEIGHTS.y, eN * WEIGHTS.z);
}

// Silhouettes: the depth jumps. Depth is read at whole texels, the same distance either side of the
// centre, so that the second difference is exactly zero across a flat surface at any slant and any
// zoom, and large across a jump. At the frame's edge the centre is pulled in until both sides exist: a
// missing side would read as a jump on any sloping surface (the sea running off the top of the
// picture) and draw a row of scribble.
float depthEdgeAt(vec2 uv, vec2 px){
  ivec2 size = textureSize(tDepth, 0);
  ivec2 o = min(max(ivec2(1), ivec2(px * vec2(size) + 0.5)), (size - 1) / 2);
  ivec2 c = clamp(ivec2(floor(uv * vec2(size))), o, size - 1 - o);
  float dm = texelFetch(tDepth, c, 0).x;
  float da = texelFetch(tDepth, c + ivec2(o.x, 0), 0).x, db = texelFetch(tDepth, c - ivec2(o.x, 0), 0).x;
  float dc = texelFetch(tDepth, c + ivec2(0, o.y), 0).x, dd = texelFetch(tDepth, c - ivec2(0, o.y), 0).x;
#ifdef PERSP
  // In perspective a flat surface's depth is not linear across the screen, its reciprocal is: the
  // second difference of 1 / depth is zero on any flat face, and times depth squared it is the jump
  // in world units again, so the threshold means what it means to the orbit camera.
  float zm = linZ(dm);
  float im = 1.0 / zm;
  float ia = 1.0 / linZ(da), ib = 1.0 / linZ(db);
  float ic = 1.0 / linZ(dc), id = 1.0 / linZ(dd);
  float jump = max(abs(ia + ib - 2.0 * im), abs(ic + id - 2.0 * im)) * zm * zm;
#else
  float jump = max(abs(da + db - 2.0 * dm), abs(dc + dd - 2.0 * dm)) * uDepthRange;
#endif
  vec4 s0 = texture(tId, uv);
  float drawn = step(0.5 / 255.0, s0.z + s0.w);   // bare paper has ink id 0 and no depth of its own
  return smoothstep(uDepthT, uDepthT * 2.0, jump) * drawn * WEIGHTS.x;
}

// Four rotated sub-samples, a pixel's width apart: cheap anti-aliasing for the ink. With fewer (there
// used to be two where the picture is not super-sampled: phones, and screens of 1.5x and up) a seam or
// crease a pixel or less wide popped on and off as it crossed pixel centres while the camera moved.
// Where the picture is not super-sampled, silhouettes (the wider outline) keep two: the other two
// would read the same depth texels. Where it is (FINE_DEPTH), each tap has depth texels of its own.
#ifdef FINE_ASK
uniform float uFineInk;   // 1: the town is drawn finer than the page
#endif
float edge(vec2 uv, float thick){
  vec2 px = thick * uPR * 0.5 / uOut;
  vec2 q = 0.5 / uOut;
  vec2 t1 = vec2(q.x, 0.5 * q.y), t2 = vec2(-0.5 * q.x, q.y), t3 = vec2(-q.x, -0.5 * q.y), t4 = vec2(0.5 * q.x, -q.y);
#ifdef FINE_ASK
  // (Platform 44) Either, as the page is told: the one program for both, where another takes seconds to build (../packed.ts).
  vec4 surf = vec4(surfaceEdgeAt(uv + t1, px), surfaceEdgeAt(uv + t2, px), surfaceEdgeAt(uv + t3, px), surfaceEdgeAt(uv + t4, px));
  float d1 = depthEdgeAt(uv + t1, px), d3 = depthEdgeAt(uv + t3, px);
  if (uFineInk < 0.5) return max(dot(surf, vec4(0.25)), 0.5 * (d1 + d3));
  return 0.25 * (max(surf.x, d1) + max(surf.y, depthEdgeAt(uv + t2, px)) + max(surf.z, d3) + max(surf.w, depthEdgeAt(uv + t4, px)));
#elif defined(FINE_DEPTH)
  return 0.25 * (max(surfaceEdgeAt(uv + t1, px), depthEdgeAt(uv + t1, px)) + max(surfaceEdgeAt(uv + t2, px), depthEdgeAt(uv + t2, px))
               + max(surfaceEdgeAt(uv + t3, px), depthEdgeAt(uv + t3, px)) + max(surfaceEdgeAt(uv + t4, px), depthEdgeAt(uv + t4, px)));
#else
  float surf = 0.25 * (surfaceEdgeAt(uv + t1, px) + surfaceEdgeAt(uv + t2, px) + surfaceEdgeAt(uv + t3, px) + surfaceEdgeAt(uv + t4, px));
  float depth = 0.5 * (depthEdgeAt(uv + t1, px) + depthEdgeAt(uv + t3, px));
  return max(surf, depth);
#endif
}

#ifdef LIGHT_MIST
#ifdef PERSP
// (Slice 03c) The cloud's billows over a point of the sea seen from an eye, 0.5 their mean; cpp is how many
// columns one pixel spans there. Toward the horizon they settle to the mean slowly, over many rows, the small
// billows before the big ones, so the far cloud has no edge.
float mistMottEye(vec2 xz, float cpp, float fine){
  float farA = 1.0 - smoothstep(0.5, 6.0, cpp), farB = 1.0 - smoothstep(1.0, 14.0, cpp);
  return 0.5 + (0.55 * (n2(xz * 0.045) - 0.5) + 0.35 * fine) * farA + 0.45 * (n2(xz * 0.013 + 7.0) - 0.5) * farB;
}
// ... and the columns one pixel spans where a ray from the eye meets the sea, t along it (rayY: its rise).
float mistCppEye(float t, float rayY){
  return t / max(uFocal * uPR, 1e-3) / max(-rayY, 1e-3);
}
#endif
// The point of the world under a pixel (where nothing was drawn, where its ray meets the sea; the sky: far off), the
// ray to it and the ray's rise.
vec3 pagePoint(vec2 uv, float bg, out vec3 ray, out float up){
  vec2 ndc = uv * 2.0 - 1.0;
  float d = texture(tDepth, uv).x;
#ifdef PERSP
  ray = uForward + uRight * ndc.x + uUp * ndc.y;
  up = ray.y / length(ray);
  if (bg > 0.5) return ray.y < -1e-4 ? uEye + ray * ((uFogY - uEye.y) / ray.y) : vec3(-1e5);
  return uEye + ray * linZ(d);
#else
  vec3 o = uEye + uRight * ndc.x + uUp * ndc.y;
  ray = uForward;
  up = -1.0;
  return bg > 0.5 ? o + uForward * ((uFogY - o.y) / min(uForward.y, -1e-4)) : o + uForward * (uNear + d * uDepthRange);
#endif
}
#ifdef LIGHT_MIST
// What is wholly its own light is drawn over the cloud. (Look 09) From above only a coin or a card on its way to the count
// (glow 1): a lamp or a lit window (0.99, ./surface.ts) lies under it as its house does, and stood there as loose yellow
// specks by night. At an eye a far lamp still shows.
#ifdef PERSP
#define OWN_LIGHT 0.985
#else
#define OWN_LIGHT 0.996
#endif
#endif
#if defined(PERSP) && defined(LIGHT_MIST)
// How far off a thing looks, for the sky's haze: a narrow lens stands far back to see the same town as large, and laid the haze of
// a thousand columns over all that no light reaches, gone at once in the builder's view it ends on.
float skyAway(vec3 wp){ return length(wp - uEye) * min(1.0, length(uUp) / 0.36); }
#endif
// Where along its ray a point lies, told so that it is level over any flat face of the page, however it slants: from
// above, its height; at an eye, one over its distance.
float placeOf(vec3 wp, vec3 ray){
#ifdef PERSP
  return wp.x < -1e4 ? MIST_SKY : dot(ray, ray) / max(dot(wp - uEye, ray), 1e-3);
#else
  return wp.y;
#endif
}
// A block's place, laid between its neighbours', is this pixel's: the same face of the same thing, within a tenth of a column
// (and a little more far off).
bool samePlace(float block, vec3 wp, vec3 ray){
  float here = placeOf(wp, ray);
#ifdef PERSP
  if (wp.x < -1e4 || block < 0.0) return abs(block - here) < 0.01;
  return abs(block / here - 1.0) < 0.1 * here + 0.003;
#else
  return abs(block - here) < 0.05;
#endif
}
// How much a point is the sea's (0 to 1). (Home 14: a swell of the opening's storm stands above the sea's level and is
// the sea still: known by its ink.)
#ifdef PERSP
#define SEA_COARSE 0.002 * max(0.0, length(wpM - uEye) - 150.0)
#else
#define SEA_COARSE 0.0
#endif
float seaHere(vec3 wp, vec4 sid){
  if (uStormSea.z > 0.5 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002) return 1.0;
  return (1.0 - smoothstep(uFogY + 0.1, uFogY + 0.35, wp.y)) * step(-1e4, wp.x);
}
// (Look 12) From high up the world's square end would show as a ruled line across the sea: there the cloud comes in over it in a
// wide soft bank that wanders. (From a helm it is far too low to be seen, and is as it was.) After mistAt(xz).
void worldEnd(vec2 xz, inout vec4 m){
#ifdef PERSP
  if (uEye.y < 24.0 || xz.x < -1e4) return;
  vec2 inner = min(xz, uMistSize.x - xz);
  float high = smoothstep(24.0, 58.0, uEye.y), end = min(inner.x, inner.y);
  if (end > 30.0) return;
  float open = mix(1.0, smoothstep(0.0, 9.0, end - 14.0 * n2(xz * 0.035) - 5.0 * n2(xz * 0.13)), high);
  gMistEdge = mix(8.0, max(gMistEdge, -3.0), open);
  m = vec4(mistLit(gMistEdge), m.g * open, m.ba);
#endif
}
// (Platform 33) The slow part of the mist over a point: its tone, how much of it lies there, what is explored there and
// how far a ship's clearing opens it. After mistAt(wp.xz), whose edge and field it reads. \`spans\`: how far a pixel of the
// page reaches over the world there (fwidth of wp.xz).
struct Cloud { vec3 tone; float cover; float seen; float lamps; float tall; };
Cloud cloudAt(vec3 wp, float bg, vec3 rayM, float upM, vec4 m, float water, float night, vec2 spans){
#ifdef PERSP
    // (Sea 03e: from the water the far cloud is sunlit where the look passes over lit water.)
    gSeaCalm = seaAcross(uEye.xz, rayM.xz);
    // (Slice 03d) From an eye in lit water the explored dark water past it is light warm cloud. By where the eye is,
    // not where it looks: from out in the dark the veil round her must not open and close as the view turns.
    gSeaFair = seaOn() * (1.0 - smoothstep(-1.0, 3.0, seaEdge(uEye.xz)));
    // (Look 09) The sky's foot, and water farther off than a thousand columns, take the cloud's tone from the farthest water under
    // them. The sky has no place on the sea and read as the deep dark, while a great light's water reached to the horizon under
    // it: a ruled line across the page, by night.
    if (bg > 0.5 && (wp.x < -1e4 || dot(wp.xz - uEye.xz, wp.xz - uEye.xz) > 1e6)) {
      gSeaEdge = seaEdge(uEye.xz + rayM.xz * (1000.0 / max(length(rayM.xz), 1e-4)));
      gSeaPool = 0.0;
      water = 0.0;
    }
#endif
    float lit = m.r, seen = m.g;
    vec2 inner = min(wp.xz, uMistSize.x - wp.xz);
    seen *= smoothstep(0.5, 2.5, min(inner.x, inner.y));
    // Warm cloud (Derek, 2026-12-09: cosy, never grey; Sky's clouds), its colours following the day
    // (render/cloud.ts), billows laid on the world (still when the camera is still); the bank at the light's
    // edge lit from above.
#ifdef PERSP
    float cpp = wp.x < -1e4 ? 1e4 : length(spans);   // (the sky: no world point, no mottle)
    // (Slice 03c) On the water the columns a pixel spans are worked out from the ray, not from fwidth: far out the
    // depth's steps made fwidth jump from row to row, and the mottle stopped along a hard line across the sea.
    float atSea = (1.0 - smoothstep(uFogY + 0.1, uFogY + 0.35, wp.y)) * step(-1e4, wp.x);
    cpp = mix(cpp, mistCppEye(length(wp - uEye), upM), atSea);
#else
    float cpp = 1.0 / max(uCss, 1e-3);
#endif
    vec2 at = wp.xz;
#ifndef PERSP
    // (Look 09) From above the cloud is read where the look through it meets the sea, not at what stands under it: read at each
    // roof's and treetop's own place, its light and shade broke along their outlines, and they stood in it as torn scraps.
    at += rayM.xz * ((uFogY - wp.y) / min(rayM.y, -1e-4));
#endif
    float fine = (n2(at * 0.19 + 3.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, cpp * 0.19));
    // (Toward an eye's horizon the world's points race away: there the mottle settles to its mean.)
#ifdef PERSP
    vec3 mc = mistTone(mistMottEye(wp.xz, cpp, fine));
#else
    float mott = n2(at * 0.045) * 0.55 + n2(at * 0.013 + 7.0) * 0.45;
    float far_ = 1.0 - smoothstep(0.15, 0.45, cpp * 0.045);
    vec3 mc = mistTone(0.5 + (mott - 0.5 + 0.35 * fine) * far_);
#endif
    float lampSeen = mistLampSeen(wp.xz);
    float tall = 0.0;
#ifdef PERSP
    // Sea 03e, the banks. Land nobody has seen, standing in whole cloud, was the cloud's colour read at its own
    // place: near lit water that is pale, the bank behind it deep, so each hill stood as a flat pale cut-out
    // with the terrain's square steps for its outline. It takes the tone of the bank behind it instead (where
    // its ray would have met the sea), by its height over the water: a hill goes into the bank.
    {
      tall = (1.0 - bg) * (1.0 - seen) * (1.0 - lit) * (1.0 - lampSeen) * smoothstep(uFogY + 0.1, uFogY + 0.7, wp.y);
      if (tall > 0.0) {
        float tB = rayM.y < -1e-4 ? (uFogY - uEye.y) / rayM.y : -1.0;
        vec2 behind = tB > 0.0 ? (uEye + rayM * tB).xz : vec2(-1e5);
        // (Slice 03c: with the billows the water behind it has there, so the hill does not stand as a flat block.)
        float mB = tB > 0.0 ? mistMottEye(behind, mistCppEye(tB * length(rayM), upM), 0.0) : 0.5;
        mc = mix(mc, mistToneBehind(behind, mB), tall);
      }
    }
#endif
#ifdef PERSP
    mc = daySkyMist(mc, smoothstep(60.0, 420.0, bg > 0.5 ? 1e4 : skyAway(wp)), night, normalize(rayM), wp.xz, cpp);
#else
    // (From over the town: the same heaps of cloud in the sky's light, never the page's peach.)
    mc = daySkyMist(mc, 0.0, night, vec3(0.0, -1.0, 1.0), at, cpp);
#endif
    return Cloud(mc, mistCover(wp.xz, seen, night, water, lampSeen), seen, lampSeen, tall);
}
#endif

#ifdef MIST_PASS
// (Platform 33) The cloud worked out once a block of MIST_BLOCK pixels of the page (./mist-page.ts says why): its tone and how
// much of it lies there; the light's edge, what is explored, the ships' clearings and where along its ray it was read.
#ifdef SEA_PASS
// (Look 11) The sea's fields, once a block (./sea-look.ts).
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
  seaFields(uForward + uRight * ndc.x + uUp * ndc.y, oTone, oField);
#else
  seaFields(uForward, oTone, oField);
#endif
}
#else
uniform float uBlockPx;
void main(){
  vec4 sid = texture(tId, vUv);
  float bg = 1.0 - step(0.5 / 255.0, sid.z + sid.w);
  vec3 rayM;
  float upM;
  vec3 wp = pagePoint(vUv, bg, rayM, upM);
  vec2 spans = fwidth(wp.xz) / uBlockPx;
  vec4 m = mistAt(wp.xz);
  worldEnd(wp.xz, m);
  Cloud c = Cloud(vec3(0.0), 0.0, 1.0, 0.0, 0.0);
  if (gMistEdge >= MIST_LIT || bg > 0.5) c = cloudAt(wp, bg, rayM, upM, m, seaHere(wp, sid), clamp(uGlow, 0.0, 1.0), spans);
  oTone = vec4(c.tone, c.cover);
  oField = vec4(gMistEdge, c.seen, c.lamps, placeOf(wp, rayM));
}
#endif
#else
void main(){
  vec2 fc = gl_FragCoord.xy / uPR;     // CSS pixels, so grain and wobble do not depend on the pixel ratio
  vec2 fw = fc - uOrigin;              // ... and these follow the world when the view pans
  float t = uBoil * floor(uTime * 2.0) * 17.31;
  float steady = min(uWobble, 1.0);

#if defined(LIGHT_MIST) && !defined(INK_ONLY) && !defined(GHOST)
#define CLOUDED
  // The point of the world under this pixel, for the mist; and the cloud there where its block has it (./mist-page.ts).
  vec4 sidM = texture(tId, vUv);
  float bgM = 1.0 - step(0.5 / 255.0, sidM.z + sidM.w);
  vec3 rayM;
  float upM;
  vec3 wpM = pagePoint(vUv, bgM, rayM, upM);
  bool easy = false;
  vec4 toneM = vec4(0.0), fieldM = vec4(0.0);
  float wonderM = -1.0;   // (how much of a wonder shows here through the cloud, once it is asked)
#ifdef MIST_LOW
  {
    ivec2 cells = textureSize(tMottle, 0);
    if (texelFetch(tMottle, clamp(ivec2(floor(vUv * vec2(cells) - 0.5)), ivec2(0), cells - 1), 0).b > 0.5) {
      fieldM = texture(tMistField, MIST_HALF(vUv));
      easy = samePlace(fieldM.w, wpM, rayM);
    }
  }
#endif
#endif
  // (Platform 33) Whole cloud over this pixel: no line of what is under it is looked for, none of its ground shaded.
  bool whole = false;
#ifdef PAGE_LOOK
#ifdef CLOUDED
  whole = easy ? fieldM.x >= MIST_OUT && fieldM.y <= 0.02 && fieldM.z <= 0.001 : mistWhole(wpM.xz);
#ifdef PERSP
  whole = whole && bgM < 0.5;
  if (whole) wonderM = mistWonder(wpM, uEye.xz, uFogY);
  whole = whole && wonderM <= 0.0;
#else
  whole = whole || bgM > 0.5;
#endif
#endif
  vec4 town = pageGround(vUv, whole);
#ifndef OWN_LIGHT
#define OWN_LIGHT 0.985   // (no mist over the world: the survey)
#endif
  whole = whole && town.a < OWN_LIGHT;   // (what is wholly its own light is drawn over the cloud, its lines with it)
#endif

  vec4 pen = vec4(0.5);
  float e = 0.0;
  if (!whole) {
#ifdef PAGE_LOOK
  // (Platform 36) At the lowest graphics level the pen is steady and the paper smooth (../levels.ts: marks).
  if (FINE > 0.0) pen = mix(pen, penAt(vUv, t), FINE);
#else
  pen = penAt(vUv, t);
#endif
  float thick = uThick;
#ifdef PERSP
  // Line weight by distance, as the orbit camera's is by zoom (index.ts): the scale of the page is
  // read at the nearest surface round this pixel, so both sides of an outline agree.
  {
    vec2 r = 2.0 * uPR / uOut;
    float d = texture(tDepth, vUv).x;
    d = NEARER(d, NEARER(texture(tDepth, vUv + vec2(r.x, 0.0)).x, texture(tDepth, vUv - vec2(r.x, 0.0)).x));
    d = NEARER(d, NEARER(texture(tDepth, vUv + vec2(0.0, r.y)).x, texture(tDepth, vUv - vec2(0.0, r.y)).x));
    float css = uFocal / linZ(d);
    float nearPx = max(uInkPx.x + 1.0, uInkPx.y);
    float closeness = clamp((css - uInkPx.x) / (nearPx - uInkPx.x), 0.0, 1.0);
    float beyond = clamp(css / max(1.0, uInkPx.x), 0.3, 1.0);
    float detail = (uInkW.w + (1.0 - uInkW.w) * closeness) * beyond;
    float outline = (uInkW.x + (uInkW.y - uInkW.x) * closeness) * max(0.7, beyond);
    // Closer than the builder can ever zoom (a door at arm's length), the outline keeps growing a
    // little, as a pen drawing's does round the thing in front: a thin line round a huge shape reads as
    // a rendering, not a drawing.
    outline *= 1.0 + 0.5 * smoothstep(150.0, 600.0, css);
    float ease = clamp((closeness - 0.25) / 0.6, 0.0, 1.0);
    float inner = outline + (min(outline, uInkW.z) - outline) * ease * ease * (3.0 - 2.0 * ease);
    thick = outline;
    gInner = inner / max(1e-3, outline);
    gWeights = vec3(uWeights.x, uWeights.y * detail, uWeights.z * detail);
#if defined(LIGHT_MIST) || defined(INK_AWAY)
    // (INK_AWAY: the Empire's world with no mist over it, the survey.)
    // (2026-12-15, Derek: "line thickness is still a bit too harsh\u2026 its constant\u2026 faraway things dont look very
    // good".) Aerial perspective for the pen, as a painter keeps it: what is far gives up its detail first (the
    // lines inside a shape go by 160 columns), then its outline thins below the near pen's floor and lightens
    // toward the paper, so a far island is a soft shape and only what is near her stands in firm ink.
    // (Home 15: by how far it looks, not how far it is. Through a narrow lens, a glide's eye on its way out to the
    // builder's picture, the eye stands hundreds of columns back from what it shows as near as ever: the ink there
    // went, and came back at a blow when the builder's camera took over. A lens of 40 degrees or wider is as it was.)
    float away = linZ(d) * min(1.0, 0.5 * uOut.y / (uPR * uFocal) / 0.364);
    gWeights.yz *= 1.0 - smoothstep(25.0, 160.0, away);
    thick *= mix(1.0, 0.55, smoothstep(30.0, 200.0, away));
    gInkAway = smoothstep(30.0, 280.0, away);
#endif
  }
#endif
#ifndef INK_TEX
  float weight = mix(1.0, 0.72 + 0.56 * pen.z, steady);
  e = edge(vUv + pen.xy * uWobble * uPR / uOut, thick * weight);
#else
  e = texture(tInk, vUv).r;
#endif
#ifndef INK_ONLY
  e *= 1.0 - 0.7 * gInkAway;   // (the ink pass leaves it to the page that reads it)
#endif
  }

#if defined(INK_ONLY)
  oColor = vec4(e, e, e, 1.0);
#elif defined(GHOST)
  // The ghost preview over the finished page: its wash, graded like the page, outlined in pencil
  // (graphite: lighter than the pen, and the pressure comes and goes along the stroke).
  vec4 c0 = texture(tColor, vUv);
  vec3 wash = c0.rgb * uTint;
  wash = mix(vec3(dot(wash, vec3(0.299, 0.587, 0.114))), wash, uSat) + uLift;
  float pencil = clamp(e * 1.15, 0.0, 1.0) * (0.55 + 0.45 * n2(fw * 0.13 + 5.0 + t));
  vec3 lead = mix(uInk, uTint * 0.7, 0.28);
  oColor = vec4(mix(wash * c0.a, lead, pencil), 1.0 - (1.0 - c0.a) * (1.0 - pencil));
#if defined(LIGHT_MIST) && !defined(PERSP)
  // The Lights: over the unknown there is nothing to hang a ghost on (seen or lit ground keeps it).
  {
    vec2 ndcG = vUv * 2.0 - 1.0;
    vec3 wpG = uEye + uRight * ndcG.x + uUp * ndcG.y + uForward * (uNear + texture(tDepth, vUv).x * uDepthRange);
    vec4 mg = mistAt(wpG.xz);
    oColor *= smoothstep(0.05, 0.6, max(mg.r, mg.g));
  }
#endif
#else
#ifdef PAGE_LOOK
  // (Platform 33) The town with its open grass and water shaded here, once a pixel (page-ground.ts).
  vec4 c0 = town;
#else
  vec4 c0 = texture(tColor, vUv);
#endif
  vec4 sid = texture(tId, vUv);
  float bg = 1.0 - step(0.5 / 255.0, sid.z + sid.w);     // bare paper
  vec3 col = c0.rgb;
  float glow = c0.a;

#ifdef LIGHT_MIST
  // (Look 12) What the ring of light has not reached is dark: no window, no lamp (../light-ring.ts).
  float ringDark = uRingHeld > 0.0 && bg < 0.5 ? ringHeld(wpM.xz) : 0.0;
  col *= 1.0 - 0.72 * ringDark * smoothstep(0.1, 0.5, glow);
  glow *= 1.0 - ringDark;
#endif
  // The dusk grade: the whole page is tinted, paper included. Lit glass keeps its own colour.
  // (grade.ts has the same arithmetic as gradeColor(); change both together.)
  //   chroma    materials are pushed apart in hue first, so a strong tint cannot merge them;
  //   contrast  pale things keep their brightness and mid-tones drop;
  //   tint      warm (or moonlit) on faces turned to the light, cool on faces turned away.
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  vec3 g = mix(vec3(dot(col, LUM)), col, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  float facing = mix(dot(decN(sid), uLightView), 1.0, bg);
#ifdef LIGHT_MIST
  // Home 05d: at the half of the Empire's dusk and dawn grass stays green under the apricot light
  // (grade.ts, leafy() and gradeColor(): the same arithmetic; change both together).
  g *= mix(vec3(1.0), uLeaf, smoothstep(0.03, 0.12, (col.g - max(col.r, col.b)) / max(col.g, 1e-3)));
#endif
  g *= mix(uShadeTint, uTint, smoothstep(-0.15, 0.35, facing));
  g = mix(vec3(dot(g, LUM)), g, uSat) + uLift;
#ifdef LIGHT_MIST
  vec3 unlit = g;
  // Home 05b: a flame lights what is round it (warmlight.ts has the same arithmetic as warmAt(); change
  // both together). At the world point under the pixel, by how near the flame is and how the surface faces
  // it, the thing's own colours come back out of the night, warmed: amber by the flame, rose where the
  // light gives out into the plum. The falloff ends level, so there is no edge, and it breathes a little.
  if (uWarmCol[0].a + uWarmCol[1].a + uWarmCol[2].a > 0.0) {
    vec2 ndcW = vUv * 2.0 - 1.0;
    float dW = texture(tDepth, vUv).x;
#ifdef PERSP
    vec3 rayW = uForward + uRight * ndcW.x + uUp * ndcW.y;
    vec3 pW = uEye + rayW * linZ(dW);
    if (bg > 0.5) pW = rayW.y < -1e-4 ? uEye + rayW * ((uFogY - uEye.y) / rayW.y) : vec3(-1e5);
#else
    vec3 oW = uEye + uRight * ndcW.x + uUp * ndcW.y;
    vec3 pW = oW + uForward * (uNear + dW * uDepthRange);
    if (bg > 0.5) pW = oW + uForward * ((uFogY - oW.y) / min(uForward.y, -1e-4));
#endif
    vec3 nV = decN(sid);
    vec3 nW = bg > 0.5 ? vec3(0.0, 1.0, 0.0) : normalize(normalize(uRight) * nV.x + normalize(uUp) * nV.y - normalize(uForward) * nV.z);
    for (int i = 0; i < 3; i++) {
      float a = uWarmCol[i].a;
      if (a <= 0.0) continue;
      float breath = 1.0 + 0.03 * sin(uTime * 7.3 + float(i) * 2.1) + 0.022 * sin(uTime * 12.9 + 1.7 + float(i)) + 0.014 * sin(uTime * 23.1 + float(i) * 0.7);
      vec3 toL = uWarmAt[i].xyz - pW;
      float dL = length(toL);
      float fall = 1.0 - smoothstep(0.0, uWarmAt[i].w * breath, dL);
      float k = a * breath * pow(fall, 1.2) * (0.16 + 0.84 * smoothstep(-0.35, 0.5, dot(nW, toL / max(dL, 1e-3))));
      // (Its own colour in the flame's light, greens and blues drawn toward gold as a fire draws them; a
      // touch brighter than by day close in, as things by a fire are.)
      vec3 warm = mix(vec3(1.08, 0.56, 0.58), uWarmCol[i].rgb, smoothstep(0.05, 0.6, fall));
      vec3 lit = mix(col, vec3(dot(col, LUM)), 0.6) * warm * (1.0 + 0.1 * fall);
      // (Look 09: a flame never darkens. In the dusk's gold the rose at its reach was duller than the grass it fell on, and
      // drew a grey-green ring round every fire.)
      lit *= max(1.0, dot(g, LUM) / max(dot(lit, LUM), 1e-3));
      // (Never a level patch by the flame: the share only nears one.)
      g = mix(g, lit, 1.0 - exp(-1.5 * k));
    }
  }
#endif
#ifdef LIGHT_MIST
  // Sea 03e, by night. What the sea lights for itself (a whitecap, a glint, spray: white and self-lit, so the
  // night's grade passes it by) is not a white lamp on a dark sea: down at the water it keeps only a fifth of
  // its own white and takes the night's grade for the rest, as a white sail does, moonlit. Only while a sea is
  // told (uSeaHeavy.y: never in Free build, nor an Empire before its sea is up), only by night (uGlow), only
  // what is white (a fire and a lit window keep their own colour) and lies at the water.
  float seaMark = 0.0;
  if (uGlow > 0.01 && glow > OWN_LIGHT && uSeaHeavy.y > 0.5 && min(col.r, min(col.g, col.b)) > 0.85) {
    vec2 ndcS = vUv * 2.0 - 1.0;
    float dS = texture(tDepth, vUv).x;
#ifdef PERSP
    float yS = (uEye + (uForward + uRight * ndcS.x + uUp * ndcS.y) * linZ(dS)).y;
#else
    float yS = (uEye + uRight * ndcS.x + uUp * ndcS.y + uForward * (uNear + dS * uDepthRange)).y;
#endif
    seaMark = clamp(uGlow, 0.0, 1.0) * (1.0 - smoothstep(uFogY + 0.8, uFogY + 1.3, yS));
  }
  g = mix(g, col, glow * (1.0 - 0.8 * seaMark));
#else
  g = mix(g, col, glow);
#endif
  // (Look 11) The sea with its swells, its depth and the light on it, by night in its own blue (./sea-look.ts): what carries the
  // sea's ink at the sea's level, and nothing that lies on it.
  float seaK = 0.0;
#if defined(PAGE_LOOK) && defined(CLOUDED) && defined(MIST_LOW)
  // (Look 12: from far off its height is read a little coarsely, and the water lay in stripes.)
  if (!whole && bg < 0.5 && glow < 0.1 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002 && (uStormSea.z > 0.5 || wpM.y < uFogY + 0.1 + SEA_COARSE)) {
    seaK = 1.0;
    g = seaLook(col, g, g - unlit, wpM.xz, texture(tMistTone, SEA_HALF(vUv)), texture(tMistField, SEA_HALF(vUv)));
  } else if (uSeaLook.y > 0.0 && uWhirl.z > 0.0 && !whole && glow >= 0.1 && abs(sid.z - uStormSea.x) + abs(sid.w - uStormSea.y) < 0.002 && length(wpM.xz - uWhirl.xy) < uWhirl.z * 2.0) {
    // (A whirlpool's own water, by night in the sea's blue as well: it stood in it purple.)
    g = mix(g, mix(col * vec3(0.38, 0.54, 0.82) + vec3(0.015, 0.045, 0.10), col, glow), uSeaLook.y);
  }
#endif
  if (uGlow > 0.01 && uHalo > 0.0) {
    // A warm halo round anything lit: two rings of taps on the glow channel.
    float h = 0.0;
    vec3 hc = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.7854;
      vec2 d = vec2(cos(a), sin(a)) * uPR / uOut;
      vec4 t1 = texture(tColor, vUv + d * 4.5), t2 = texture(tColor, vUv + d * 10.0);
      h += t1.a + 0.6 * t2.a;
      hc += t1.rgb * t1.a + 0.6 * t2.rgb * t2.a;
    }
    // Seasons: while the festival's lights are up, a halo takes the colour of what glows.
    vec3 warm = uFestive > 0.0 ? mix(uLampWarm, hc / max(h, 1e-3), uFestive * 0.7) : uLampWarm;
    h = clamp(h / 8.0, 0.0, 1.0);
#ifdef LIGHT_MIST
    h *= 1.0 - ringDark;
#endif
    g += warm * h * uHalo * uGlow * (1.0 - glow) * 0.55;
  }

#ifdef PERSP
  // Fly mode: the stars and the moon belong to the sky, not to the screen. A pixel's direction is
  // laid flat (seen from straight below, so the sky's every direction has one place) and the same
  // stars are drawn there at the same size in pixels as on the orbit camera's page. Down a narrow
  // field of view (uFlat, a dolly zoom out to the builder's view) they give way to the page's own.
  vec2 ndcS = vUv * 2.0 - 1.0;
  vec3 dirS = normalize(uForward + uRight * ndcS.x + uUp * ndcS.y);
  float skyUp = smoothstep(0.0, 0.08, dirS.y);
  vec3 gSky = g;
  if (uStars > 0.0 && skyUp > 0.0 && uFlat < 1.0) {
    vec2 fs = dirS.xz / (1.0 + dirS.y) * 640.0;
    vec2 sc = fs / 27.0; vec2 ci = floor(sc); vec2 f = fract(sc) - 0.5;
    float r = h1(ci);
    vec2 d = (f - (vec2(h1(ci + 1.7), h1(ci + 5.3)) - 0.5) * 0.7) * 27.0;
    float size = 0.7 + 1.5 * h1(ci + 9.1);
    float twinkle = 0.7 + 0.3 * sin(uTime * (0.8 + r * 2.0) + r * 40.0);
    float star = 1.0 - smoothstep(size * 0.55, size, length(d));
    star = max(star, (1.0 - smoothstep(0.0, 0.5, min(abs(d.x), abs(d.y)))) * (1.0 - smoothstep(size, size * 2.6, length(d))) * step(1.6, size));
    gSky = mix(gSky, uStar, star * step(0.82, r) * twinkle * uStars * bg * skyUp);
    // The moon: the orbit camera's drawing, laid on the sky in the moon's direction.
    vec3 mr = normalize(cross(uMoon, vec3(0.0, 1.0, 0.0)));
    vec3 mu = cross(mr, uMoon);
    float facing = dot(dirS, uMoon);
    vec2 q = vec2(dot(dirS, mr), dot(dirS, mu)) / max(facing, 0.05) * 560.0 * step(0.0, facing);
    q += vec2(1e4) * (1.0 - step(0.0, facing));
    float md = length(q);
    float moon = 1.0 - smoothstep(26.0, 27.5, md);
    float bite = 1.0 - smoothstep(24.0, 25.5, length(q - vec2(11.0, 6.0)));
    float lit = moon * (1.0 - bite * 0.85);
    float mrim = (1.0 - smoothstep(0.0, 1.2, abs(md - 26.5))) * 0.5;
    gSky = mix(gSky, uStar * 1.04, lit * uStars * bg * (0.8 + 0.2 * n2(q * 0.12)));
    gSky = mix(gSky, uInk, mrim * uStars * bg * 0.5);
  }
#define PAGE_STARS (uFlat > 0.0)
#else
#define PAGE_STARS true
#endif
  if (uStars > 0.0 && PAGE_STARS) {
    vec2 sc = fc / 27.0; vec2 ci = floor(sc); vec2 f = fract(sc) - 0.5;
    float r = h1(ci);
    vec2 d = (f - (vec2(h1(ci + 1.7), h1(ci + 5.3)) - 0.5) * 0.7) * 27.0;
    float size = 0.7 + 1.5 * h1(ci + 9.1);
    float twinkle = 0.7 + 0.3 * sin(uTime * (0.8 + r * 2.0) + r * 40.0);
    float star = 1.0 - smoothstep(size * 0.55, size, length(d));
    // the bigger ones are drawn as a little four-point sparkle
    star = max(star, (1.0 - smoothstep(0.0, 0.5, min(abs(d.x), abs(d.y)))) * (1.0 - smoothstep(size, size * 2.6, length(d))) * step(1.6, size));
    g = mix(g, uStar, star * step(0.82, r) * twinkle * uStars * bg);
    // L10: the moon, a pale disc with a pencilled rim, high on the page's right, on bare paper only.
    vec2 mc = vec2(uOut.x / uPR - 120.0, uOut.y / uPR - 110.0);
#ifdef LIGHT_MIST
    mc = vec2(uOut.x / uPR - 160.0, uOut.y / uPR - 175.0);   // (Empire: clear of the people strip under the top bar)
#endif
    float md = length(fc - mc);
    float moon = 1.0 - smoothstep(26.0, 27.5, md);
    float bite = 1.0 - smoothstep(24.0, 25.5, length(fc - mc - vec2(11.0, 6.0)));
    float lit = moon * (1.0 - bite * 0.85);
    float mrim = (1.0 - smoothstep(0.0, 1.2, abs(md - 26.5))) * 0.5;
    g = mix(g, uStar * 1.04, lit * uStars * bg * (0.8 + 0.2 * n2(fc * 0.12)));
    g = mix(g, uInk, mrim * uStars * bg * 0.5);
    // L10: rarely, a shooting star: in one window of ~23 s in four, a short bright streak across the
    // paper that draws itself and is gone in under a second.
    float win = floor(uTime / 23.0);
    float tw = uTime - win * 23.0;
    if (h1(vec2(win, 7.7)) > 0.75 && tw < 0.9) {
      vec2 s0 = vec2(h1(vec2(win, 1.3)), 0.55 + 0.4 * h1(vec2(win, 2.9))) * uOut / uPR;
      vec2 sd = normalize(vec2(-1.0, -0.45 - 0.3 * h1(vec2(win, 4.1))));
      float len = 140.0 * tw / 0.9;
      vec2 rel = fc - s0;
      float along = dot(rel, sd), off = abs(dot(rel, vec2(-sd.y, sd.x)));
      float trail = step(0.0, along) * step(along, len) * (along / max(len, 1.0));
      float fadeOut = 1.0 - smoothstep(0.6, 0.9, tw);
      g = mix(g, uStar, (1.0 - smoothstep(0.4, 1.4, off)) * trail * fadeOut * uStars * bg);
    }
  }
#ifdef PERSP
  g = mix(gSky, g, uFlat);
#endif

  // Seasons: mist. It lies low, thickest at the water and thinning up the hills, in slow banks that
  // drift; it is read at the world point under the pixel, so it stays put when the view turns.
  float mist = 0.0;
  if (uFog > 0.0) {
    float dd = texture(tDepth, vUv).x;
    vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
    // (Fly mode: along the pixel's ray. Bare sky has no point under it; the far plane stands in.)
    vec3 wp = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * linZ(dd);
#else
    vec3 wp = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + dd * uDepthRange);
#endif
    float banks = n2(wp.xz * 0.13 + uTime * vec2(0.025, 0.01)) * 0.65 + n2(wp.xz * 0.41 - uTime * 0.02) * 0.35;
    float low = 1.0 - smoothstep(uFogY + 0.05, uFogY + 2.8, wp.y + (banks - 0.5) * 1.6);
    mist = uFog * mix(low * (0.45 + 0.55 * banks), 0.35, bg) * (1.0 - glow * 0.7);
    g = mix(g, uFogCol, clamp(mist, 0.0, 0.85));
  }
#ifdef PERSP
  // Empire's open sea, seen from an eye: the sea runs into a haze at the horizon and the sky comes down
  // into the same haze, so they meet softly with no ruled line and no gap of bare paper. Far things fade
  // into it with their ink, and below the horizon the bare page is far sea in the haze.
  if (uHaze.w > 0.0) {
    vec2 ndcH = vUv * 2.0 - 1.0;
    vec3 rayH = uForward + uRight * ndcH.x + uUp * ndcH.y;
    float dirY = rayH.y / length(rayH);
    float along = bg > 0.5 ? 1e9 : linZ(texture(tDepth, vUv).x) * length(rayH);
    float away = smoothstep(uHazeAt.x, uHazeAt.y, along);
    float band = 1.0 - smoothstep(0.003, 0.045, abs(dirY));   // a few degrees either side of the horizon, at any height
    float below = bg * (1.0 - smoothstep(-0.004, 0.012, dirY));
    float k = max(away, max(below, band * max(bg, smoothstep(24.0, 90.0, along)))) * uHaze.w * (1.0 - uFlat);
    vec3 hz = mix(vec3(dot(uHaze.rgb, LUM)), uHaze.rgb, uChroma);
    hz *= pow(max(dot(hz, LUM), 1e-3), uContrast - 1.0);
    hz *= uTint;
    hz = mix(vec3(dot(hz, LUM)), hz, uSat) + uLift;
    g = mix(g, hz, k);
    e *= 1.0 - k;
  }
#endif
#ifdef LIGHT_MIST
  // The Lights: everything no light reaches lies under one still, soft grey, over land and sea alike and
  // past the world's edge. Read at the world point under the pixel (where nothing was drawn, where the
  // pixel's ray meets the sea), so it stays put on the world as the view moves. What has been seen shows
  // through it in pencil: its tones as graphite on the grey, its outlines faint. Where the light ends the
  // mist is lit warm, like the edge of lamplight.
  float fogged = 0.0, mistGrain = 0.0;
  {
    vec3 wp = wpM;
    // (Past the world's edge, mist as deep as it gets: mistAt gives nothing there, and within a few
    // columns of the edge no light clears it, along a bank that wanders: the edge is never seen.)
    vec2 spans = fwidth(wp.xz);
    vec4 m = vec4(0.0);
    if (easy) gMistEdge = fieldM.x;
    else {
      m = mistAt(wp.xz);
      worldEnd(wp.xz, m);
    }
    float water = seaHere(wp, sid);
    float night = clamp(uGlow, 0.0, 1.0);
    // (Platform 33) Well inside the light there is no cloud, no bank and no rim: only the moon on the water.
    float claimSeen = 1.0, claimLit = 1.0;
    if (gMistEdge < MIST_LIT && bg < 0.5) g += night * water * (1.0 - seaK) * (g * 0.35 + vec3(0.02, 0.04, 0.09));
    else {
    Cloud c;
#ifdef MIST_LOW
    if (easy) {
      toneM = texture(tMistTone, MIST_HALF(vUv));
      m.r = mistLit(gMistEdge);
      c = Cloud(toneM.rgb, toneM.a, fieldM.y, fieldM.z, 0.0);
#ifdef PERSP
      c.tall = (1.0 - bg) * (1.0 - c.seen) * (1.0 - m.r) * (1.0 - c.lamps) * smoothstep(uFogY + 0.1, uFogY + 0.7, wp.y);
#endif
    }
    else
#endif
    c = cloudAt(wp, bg, rayM, upM, m, water, night, spans);
    vec3 mc = c.tone;
    float lit = m.r, seen = c.seen, lampSeen = c.lamps, tall = c.tall;
    vec3 mc0 = uMistCol * uTint + uLift;
    float dusk = smoothstep(0.015, 0.06, mc0.r - mc0.b) * (1.0 - night);
#ifdef PERSP
    // (Slice 01c) The wonders stand over the mist: a wonder's pieces within its sight of the eye show through the
    // cloud, softened by distance but plain as a shape, never gone into the bank.
    float wonder = bg > 0.5 ? 0.0 : wonderM < 0.0 ? mistWonder(wp, uEye.xz, uFogY) : wonderM;
    tall *= 1.0 - wonder;
#else
    float wonder = 0.0;
#endif
    // Explored ground (Derek, 2026-12-09: "boats should blaze a path outwards"): the mist lifted to a thin
    // veil, so the sea, the coasts and what stands there show in their own colours, a little paler and
    // cooler; the unexplored under the whole mist; the boat's lamp the clearest spot round her.
    // (Under the whole cloud what lies there is only hinted: its tones as soft variations of the cloud's own
    // colour, pale shapes through cloud; no lines.)
    float rel = smoothstep(0.15, 0.9, dot(g, LUM) / max(dot(mc, LUM), 1e-3));
    // (Sea 03e: ... but for such a hill from the water, which is the bank and nothing else: its hint was the
    // same stepped outline, a shade off the cloud.)
    rel = mix(rel, 1.0, tall);
#ifndef PERSP
    // (Look 09) From above, no more than a breath of it under cloud nothing has opened: roofs and trees stood in it as pale torn scraps.
    rel = mix(rel, 0.6, 0.85 * (1.0 - seen) * (1.0 - lampSeen));
#endif
    vec3 under = mc * mix(0.95, 1.035, rel);
    float low = 1.0 - smoothstep(0.02, 0.3, upM);
    // (Lights, art-1 fix 3: a token flying to the interface, written fully self-lit by the surface shader, is
    // drawn over the mist, never in it.)
    // Open water (the point is at the sea's level): explored, it is all but clear (her track a road of open sea).
    fogged = (1.0 - lit) * c.cover * low * (1.0 - step(OWN_LIGHT, glow));
    fogged *= 1.0 - wonder;
    // (Look 11: over the deeper sea even that thin veil stood as a grey band across the water she has sailed.)
    fogged *= 1.0 - 0.85 * seaK * seen;
    // (Look 09: nor is what gives its own light under the thin veil of water once sailed: that greyed a coin's upper half, down to
    // a level line at the sea's own height. In whole cloud it lies as before.)
    fogged *= 1.0 - seen * smoothstep(0.05, 0.3, glow);
#ifdef PERSP
    // (Look 11: nor over what flies close before the eye, a missile or a plane: it took the veil of whatever sea it was over.)
    fogged *= 1.0 - (1.0 - smoothstep(6.0, 10.0, length(wp - uEye))) * smoothstep(uFogY + 1.5, uFogY + 2.5, wp.y);
#endif
    // (Nor so thick by night on land once seen: its brown over moonlit grass split an island in two along the light's edge.)
    fogged *= 1.0 - 0.6 * night * seen * (1.0 - water);
    // (2026-12-15, Derek: the far wonder fading into its silhouette "reminds me of dune", the near one's lines and
    // colours "break immersion".) A wonder's piece standing in whole cloud (nothing has seen it, no light or lamp on
    // it) is drawn as its silhouette: one warm shade of the bank, deeper the nearer it stands, with only a breath of
    // its own light and shade for form, and no ink. Its own colours and lines come through only as she sails in close
    // (from SIL_CLOSE to SIL_CLOSE + 30 columns), and wholly once its water is seen or lit.
    float silK = 0.0;
    vec3 silC = mc;
#ifdef PERSP
    {
      float dW = length(wp.xz - uEye.xz);
      // (World 24: the last ring wholly so, its far side as its near one, or its inner ring stood in colours over a grey wall.)
      float ring = greatDeep(wp, uEye.xz);
      silK = clamp(wonder * (ring >= 0.0 ? 12.0 : 2.0), 0.0, 1.0) * (1.0 - lit) * (1.0 - seen) * (1.0 - lampSeen) * smoothstep(SIL_CLOSE, SIL_CLOSE + 30.0, dW);
      float form = clamp(dot(g, LUM) / max(dot(mc, LUM), 1e-3), 0.5, 1.3);
      if (uSkyOn > 0.5) silC = mix(mix(skyMid(), puffShade(), 0.5) * mix(0.72, 0.95, smoothstep(40.0, 420.0, dW)) * mix(1.0, form, 0.12), mc, night);
      else silC = mc * mix(0.74, 0.9, smoothstep(40.0, 260.0, dW)) * mix(1.0, form, 0.06);
      // (World 24) The last ring is read in depth: its near wall deep, its far one pale, more of its form in each.
      if (ring >= 0.0) silC *= mix(mix(0.74, 1.1, ring) * mix(1.0, form, 0.42), 1.0, night * 0.6);
      // (Look 09) Its foot goes into the haze on the water: a far city on pillars too thin to be drawn hung there with a ruled underside.
      silC = mix(silC, uSkyOn > 0.5 ? mix(skyLow(), mc, night) : mc, 0.85 * smoothstep(90.0, 190.0, dW) * (1.0 - smoothstep(6.0, 30.0, wp.y - uFogY)));
    }
#endif
    // (By night open water is moonlit: lighter and bluer than the night's cloud.)
    g += night * water * (1.0 - seaK) * (1.0 - fogged) * (g * 0.35 + vec3(0.02, 0.04, 0.09));
    // The light's rim: the mist just past its edge is lit warm, strongest at the edge and gone within a
    // few columns. By day a faint warm wash; by night the lamp yellow of a house window, thinned, the one
    // warm thing in a dark world.
    // (Read outside the border from its distance, so the clear land inside is never tinted.)
    // (Only at night, as firelight on the bank's near edge: by day the mist is grey through and through.)
    float rim = (1.0 - smoothstep(0.2, 2.6, gMistEdge)) * smoothstep(-0.3, 0.3, gMistEdge) * low;
    vec3 lampNight = uLampCol * vec3(0.8, 0.74, 0.62);
    under = mix(under, lampNight, rim * rim * 0.32 * night);
    // Explored land under the veil: its own colours, muted.
    // Explored land under the veil: its own colours, muted, so it never reads as the player's own (art-3 fix 15).
    g = mix(g, vec3(dot(g, LUM)), 0.28 * (1.0 - water) * smoothstep(0.0, 0.25, fogged) * (1.0 - lit));
    // In snow (art-3 fix 7) a soft blue shadow lies at the bank's foot on the player's side, so white land and
    // pale cloud do not run together.
    float foot = smoothstep(-1.5, -0.3, gMistEdge) * (1.0 - smoothstep(-0.3, 0.5, gMistEdge)) * low;
    g *= mix(vec3(1.0), vec3(0.88, 0.91, 0.99), foot * uMistSnow * (1.0 - night));
    g = mix(g, under, fogged);
    g = mix(g, silC, silK);
#ifdef PERSP
    // By day from the water there is a sky over the mist, as dusk and night have (art-2 fix 2): at 60% at the
    // top, grading down into the cloud at the horizon.
    // (Sea 03e: a warm cream, the cloud's own sunlit top. The day's pale blue laid over an amber bank was lilac.)
    {
      float day = (1.0 - night) * (1.0 - dusk);
      vec3 skyDay = mix(vec3(1.0, 0.95, 0.86), vec3(0.8, 0.92, 1.1), uMistStorm.w) * uTint + uLift;
      g = mix(g, mix(mc, skyDay, 0.6), bg * smoothstep(0.0, 0.03, upM) * smoothstep(-0.02, 0.3, upM) * day * (1.0 - step(OWN_LIGHT, glow)));
    }
#endif
#ifdef PERSP
    if (uSkyOn > 0.5) {
      float day = (1.0 - night) * (1.0 - uMistStorm.w);
      if (bg > 0.5 && upM > -0.02) g = mix(g, daySky(normalize(rayM), 1.0 / max(uFocal * uPR, 1.0), vUv, 1.0 / uOut), day * smoothstep(-0.02, 0.0, upM) * (1.0 - step(OWN_LIGHT, glow)));
      // The far land and sea go into the sky's own foot.
      else if (bg < 0.5) g = mix(g, skyLow(), day * 0.55 * smoothstep(90.0, 520.0, skyAway(wp)) * (1.0 - step(OWN_LIGHT, glow)));
    }
#endif
    // Outlines: faint pencil over seen ground, none in the unknown (fading a little ahead of the colour,
    // so nothing stands in ink on ground already gone to pencil).
    e *= mix(1.0, 0.75 * seen, pow(fogged, 0.6));
    e *= 1.0 - silK;
    mistGrain = fogged;
    claimSeen = seen;
    claimLit = lit;
    }
#ifndef PERSP
    // (Home 36) Her land and the dark beyond it (../claim.ts). (A coin flying to the count is over it all.)
    if (bg < 0.5 && glow < OWN_LIGHT) g = claimLook(g, wp.xz, 1.0 - water, claimSeen, claimLit, night);
#else
    // (... and from an eye whose lens narrows into that view, by as much: it comes to it without a step.)
    if (uFlat > 0.0 && bg < 0.5 && glow < OWN_LIGHT) g = mix(g, claimLook(g, wp.xz, 1.0 - water, claimSeen, claimLit, night), uFlat);
#endif
  }
#endif
#ifdef LIGHT_MIST
  // (Look 12) The ring of light itself, on whatever lies under it: the water, a wall, a hill, the cloud.
  if (uRing.w > 0.0 && (bg < 0.5 || upM < 0.0)) {
    g = ringOn(wpM.xz, n2(wpM.xz * 0.045 + uTime * 0.2), ringWarm(wpM.xz, g));
  }
#endif
  float dens = mix(1.0, 0.8 + 0.2 * pen.w, steady);
  dens *= 1.0 - 0.55 * clamp(mist, 0.0, 1.0);
  // Seasons: a small light glowing is not swallowed by its own outline.
  if (uFestive > 0.0) dens *= 1.0 - glow * uFestive * 0.6;
  g = mix(g, uInk, clamp(e * 1.15, 0.0, 1.0) * dens);

  // Paper grain, after everything: per-pixel tooth, short fibres, soft mottling, the odd fleck.
#ifdef PAGE_LOOK
  float speck = 0.0, fibre = 0.0, fleck = 0.0;
  if (FINE > 0.0) {
    speck = (h1(floor(fc)) - 0.5) * FINE;
    fibre = (n2(vec2(fc.x * 0.08 + fc.y * 0.03, fc.y * 0.9 - fc.x * 0.25)) - 0.5) * FINE;
    fleck = step(0.9965, h1(floor(fc * 0.5) + 3.1)) * FINE;
  }
#else
  float speck = h1(floor(fc)) - 0.5;
  float fibre = n2(vec2(fc.x * 0.08 + fc.y * 0.03, fc.y * 0.9 - fc.x * 0.25)) - 0.5;
  float fleck = step(0.9965, h1(floor(fc * 0.5) + 3.1));
#endif
  // (In the mist the paper's mottling is the world's: it slides with the ground as the view pans.)
#ifdef MIST_LOW
  vec2 mottles = (texture(tMottle, vUv).rg - 0.5) * 1.6;
  float mott = mix(mottles.x, mottles.y, mistGrain);
#else
  float mott = mottleAt(fc);
#ifdef LIGHT_MIST
  mott = mix(mott, mottleAt(fw), mistGrain);
#endif
#endif
  float grain = speck * 0.05 + fibre * 0.04 + mott * 0.05 - fleck * 0.06;
  float page = 0.4 + 0.6 * dot(uTint, vec3(0.3333));     // darker paper shows less tooth
#ifdef LIGHT_MIST
  // (The mist takes the paper's tooth whatever is under it: no edge where the world's sea ends.)
  bg = max(bg, fogged);
#endif
  g += uPaperAmt * grain * mix(0.36, 1.0, bg) * page * (1.0 - glow);
  oColor = vec4(g, 1.0);
#endif
}
#endif
`;function ad(e){let t=e.getExtension(`WEBGL_debug_renderer_info`);return[e.getParameter(e.RENDERER),t&&e.getParameter(t.UNMASKED_RENDERER_WEBGL)].some(e=>typeof e==`string`&&e.includes(`Direct3D`))}var od=`layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;`,sd=`void main(){`,cd=`
void main(){
  lcMain();
  oPacked = (uvec4(floor(clamp(oColor, 0.0, 1.0) * 255.0 + 0.5)) << 8u) | uvec4(floor(clamp(oId, 0.0, 1.0) * 255.0 + 0.5));
}
`;function ld(e){if(e.split(od).length!==2||e.split(sd).length!==2)throw Error(`packOutputs: not a shader with the two outputs and one main`);return e.replace(od,`vec4 oColor;
vec4 oId;
layout(location = 0) out highp uvec4 oPacked;`).replace(sd,`void lcMain(){`)+cd}var ud=e=>e.replace(`in vec2 ink;`,`in uvec2 ink;
#define ink vec2(ink)`).replace(`in float slot;`,`in uint slot;
#define slot float(slot)`),dd=`
precision highp float;
uniform highp usampler2D tPacked;
layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;
void main(){
  uvec4 p = texelFetch(tPacked, ivec2(gl_FragCoord.xy), 0);
  oColor = vec4(p >> 8u) / 255.0;
  oId = vec4(p & 255u) / 255.0;
}
`,fd={x0:-2,z0:-2,size:52,top:56,range:58};function pd(){return{...fd,size:Math.max(v,S)+4}}var md=`
precision highp float;
precision highp int;
precision highp sampler2D;
in vec3 position;
in vec4 color;
in float slot;
in vec2 ink;
uniform sampler2D uSlots;
uniform vec4 uMap;        // x0, z0, 1 / size, top
uniform float uMapRange;
uniform float uBare;      // Seasons: how far the broadleaves have lost their leaves (src/render/shaders/season.ts)
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  // Seasons: a broadleaf that has dropped most of its leaves no longer shelters the ground under it
  // (the same per-tree timing as the surface shader's treeBare).
  if (uBare > 0.0) {
    float e = ink.y / 256.0;
    if ((e > 200.5 && e < 201.5) || (e > 202.5 && e < 203.5)) {
      vec2 id = vec2(floor(ink.x / 256.0), mod(ink.x, 256.0));
      float o = h1(id + 0.71) * 0.38;
      if (smoothstep(o, o + 0.6, uBare) > 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    }
  }
  vec3 p = position;
  float glow = 1.0;
  int s = int(slot + 0.5);
  if (s > 0) {
    ivec2 at = ivec2((s & 63) * 4, s >> 6);
    vec4 r0 = texelFetch(uSlots, at, 0);
    vec4 r1 = texelFetch(uSlots, at + ivec2(1, 0), 0);
    vec4 r2 = texelFetch(uSlots, at + ivec2(2, 0), 0);
    glow = texelFetch(uSlots, at + ivec2(3, 0), 0).x;
    p = vec3(dot(r0.xyz, position) + r0.w, dot(r1.xyz, position) + r1.w, dot(r2.xyz, position) + r2.w);
  }
  // Light beams, mist, things in the air (src/gen/airborne.ts) and ghosts are not there as far as
  // the ground is concerned.
  float pat = color.a * 255.0;
  if (pat > 127.5 || abs(pat - 27.0) < 0.5 || abs(pat - 28.0) < 0.5 || glow < -0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec2 uv = (p.xz - uMap.xy) * uMap.z;
  gl_Position = vec4(uv * 2.0 - 1.0, (uMap.w - p.y) / uMapRange * 2.0 - 1.0, 1.0);
}
`,hd=`
precision highp float;
out vec4 oColor;
void main(){ oColor = vec4(0.0); }
`,gd=`
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 oColor;
uniform sampler2D tHeight;
uniform vec4 uMap;
uniform float uMapRange;
uniform vec2 uToLight;    // unit vector on the ground, toward the light
float heightAt(vec2 xz){ return uMap.w - texture(tHeight, (xz - uMap.xy) * uMap.z).x * uMapRange; }
void main(){
  vec2 p = vUv / uMap.z + uMap.xy;
  float h0 = heightAt(p);
  // Contact: two rings of taps; anything a hand's width taller than here counts.
  float contact = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    vec2 d = vec2(cos(a), sin(a));
    contact += smoothstep(0.1, 0.45, heightAt(p + d * 0.13) - h0) * 0.6;
    contact += smoothstep(0.1, 0.45, heightAt(p + vec2(d.x * 0.9239 - d.y * 0.3827, d.x * 0.3827 + d.y * 0.9239) * 0.3) - h0) * 0.4;
  }
  contact /= 8.0;
  // Cast: walk toward the light and remember the steepest thing in the way.
  float horizon = 0.0;
  for (int i = 0; i < 32; i++) {
    float t = 0.05 + 2.4 * pow(float(i) / 31.0, 1.3);
    horizon = max(horizon, (heightAt(p + uToLight * t) - h0 - 0.06) / t);
  }
  oColor = vec4(contact, clamp(horizon / 3.0, 0.0, 1.0), 0.0, 1.0);
}
`,_d={surface:e=>e?{SEA_DEPTH:1,SEA_STORM:1}:{},bare:e=>({BARE:1,...e?{SEA_DEPTH:1,SEA_STORM:1}:{}}),movers:e=>({EDGECUT:1,...e?{SEA_FLOAT:1,SEA_STORM:1}:{}}),cap:e=>({EDGECUT:1,CAP:1})},vd={overlay:{OVERLAY:1},ghost:{GHOST:1}},yd=e=>({...e.halfInk?{INK_TEX:1}:e.fine===`asked`?{FINE_ASK:1}:e.fine?{FINE_DEPTH:1}:{},...e.mist?{LIGHT_MIST:1,...e.blocks?{MIST_LOW:1}:{}}:e.big?{INK_AWAY:1}:{}}),bd={LIGHT_MIST:1,MIST_PASS:1},xd={LIGHT_MIST:1,MIST_PASS:1,SEA_PASS:1},Sd={INK_ONLY:1},Cd=e=>e?{GHOST:1,LIGHT_MIST:1}:{GHOST:1},wd=(e,t,n=!1)=>({...e,PERSP:1,...t?{REVZ:1}:{},...n?{NEAR_FADE:1}:{}}),Td=(e,t)=>{let n={...e};return t?n.SEA_STORM=1:delete n.SEA_STORM,n},Ed=e=>e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`);function Dd(e,t){let n={depthBuffer:!1,stencilBuffer:!1,generateMipmaps:!1,colorSpace:``},r=new ir(4,4,{...n,count:2,type:Mn,format:Dr,minFilter:In,magFilter:In}),i=new ir(4,4,{...n,type:Or,format:Dr,minFilter:In,magFilter:In}),{uniforms:a}=t;a.tMistTone.value=r.textures[0],a.tMistField.value=r.textures[1],a.tMottle.value=i.texture;let o=(e,n,r={})=>new Gn({glslVersion:on,vertexShader:t.vertex,fragmentShader:e,uniforms:n,defines:r,depthTest:!1,depthWrite:!1}),s=o(t.fragment,a,bd),c=o(t.fragment,a,wd(bd,t.reversed)),l=o(t.fragment,a,xd),u=o(t.fragment,a,wd(xd,t.reversed)),d=o(Ju,{tMistTone:a.tMistTone,tMistField:a.tMistField});d.blending=5,d.blendSrc=d.blendDst=201,d.transparent=!0;let f=o(t.mottle,{uOut:a.uOut,uPR:a.uPR,uOrigin:a.uOrigin,...a.tHash?{tHash:a.tHash}:{}}),p=new Vn,m=e=>{let n=new nr(t.geometry,e),r=new Un;return n.frustumCulled=n.matrixAutoUpdate=r.matrixAutoUpdate=r.matrixWorldAutoUpdate=!1,r.add(n)},h={above:m(s),eyed:m(c),seaAbove:m(l),seaEyed:m(u),cells:m(d),waves:m(f)};return{resize(e,t,n){let o=4*Math.max(1,Math.round(n)),s=Math.max(1,Math.ceil(e/o)),c=Math.max(1,Math.ceil(t/o));r.setSize(s,c*2),r.scissorTest=!0,i.setSize(s,c),a.uBlockPx.value=e/s},draw(t){let n=r.width,a=r.height/2;for(let[i,o]of[[0,t?h.eyed:h.above],[a,t?h.seaEyed:h.seaAbove]])r.viewport.set(0,i,n,a),r.scissor.set(0,i,n,a),e.setRenderTarget(r),e.render(o,p);e.setRenderTarget(i),e.render(h.waves,p),e.render(h.cells,p)},above:[s,l,d,f],eyed:[c,u,d,f],passes:e=>[{scene:e?h.eyed:h.above,target:r},{scene:e?h.seaEyed:h.seaAbove,target:r},{scene:h.waves,target:i},{scene:h.cells,target:i}],compile(t){return Promise.all([e.compileAsync(t?h.eyed:h.above,p),e.compileAsync(t?h.seaEyed:h.seaAbove,p),e.compileAsync(h.cells,p),e.compileAsync(h.waves,p)])},dispose(){r.dispose(),i.dispose();for(let e of[s,c,l,u,d,f])e.dispose()}}}var Od=`float H(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,kd=`float H(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 19.19); return fract(p.x * p.y); }`,Ad=(e,t)=>`
precision highp float;
out vec4 oColor;
${e}
void main(){
  vec2 i = floor(gl_FragCoord.xy), j = mod(i + 1.0, ${t.toFixed(1)});
  oColor = vec4(H(i), H(vec2(j.x, i.y)), H(vec2(i.x, j.y)), H(j));
}
`;function jd(e,t,n){let r=e=>new ir(e,e,{type:Or,format:Dr,minFilter:Hn,magFilter:Hn,depthBuffer:!1,stencilBuffer:!1,generateMipmaps:!1,colorSpace:``}),i=r(Vr),a=r(Qr),o=new Wn(-1,1,1,-1,0,1),s=()=>{let r=e.getRenderTarget();for(let[r,s]of[[i,Ad(Od,Vr)],[a,Ad(kd,Qr)]]){let i=new Gn({glslVersion:on,vertexShader:t,fragmentShader:s,depthTest:!1,depthWrite:!1}),a=new nr(n,i);a.frustumCulled=!1,e.setRenderTarget(r),e.render(new Un().add(a),o),i.dispose()}e.setRenderTarget(r)};return s(),{hash:i.texture,mist:a.texture,bake:s,dispose:()=>{i.dispose(),a.dispose()}}}var Md=16,Nd=[1,0,0,0],Pd=class{rows=4;data=new Float32Array(this.rows*256*4);generation=0;dirty=!0;rowLo=new Int32Array(this.rows).fill(-1);rowHi=new Int32Array(this.rows).fill(-1);rowsDirty=[];moved=!0;urgent=!0;touched=null;free=[];next=1;matrix=new Float32Array(this.rows*64*12);hidden=new Uint8Array(this.rows*64);aloof=new Uint8Array(this.rows*64);kind=new Uint8Array(this.rows*64);constructor(){this.reset(0)}get capacity(){return this.rows*64}get used(){return this.next-1-this.free.length}alloc(e=!1){let t=this.free.pop()??this.next++;return t>=this.capacity&&this.grow(),this.aloof[t]=+!!e,this.reset(t),t}release(e){e<=0||(this.reset(e),this.free.push(e))}matrixOf(e){let t=e*12,n=this.matrix;return[n[t],n[t+4],n[t+8],0,n[t+1],n[t+5],n[t+9],0,n[t+2],n[t+6],n[t+10],0,n[t+3],n[t+7],n[t+11],1]}setMatrix(e,t){let n=e*12,r=this.matrix;(r[n]!==t[0]||r[n+1]!==t[4]||r[n+2]!==t[8]||r[n+3]!==t[12]||r[n+4]!==t[1]||r[n+5]!==t[5]||r[n+6]!==t[9]||r[n+7]!==t[13]||r[n+8]!==t[2]||r[n+9]!==t[6]||r[n+10]!==t[10]||r[n+11]!==t[14])&&(r[n]=t[0],r[n+1]=t[4],r[n+2]=t[8],r[n+3]=t[12],r[n+4]=t[1],r[n+5]=t[5],r[n+6]=t[9],r[n+7]=t[13],r[n+8]=t[2],r[n+9]=t[6],r[n+10]=t[10],r[n+11]=t[14],this.hidden[e]||this.write(e))}setKind(e,t){this.kind[e]=t}setVisible(e,t){!!this.hidden[e]!=!t&&(this.hidden[e]=+!t,t?this.write(e):(this.data.fill(0,e*Md,e*Md+12),this.mark(e),this.touch(e)))}isVisible(e){return!this.hidden[e]}setParams(e,t,n=0,r=0,i=0){let a=e*Md+12,o=this.data;(o[a]!==t||o[a+1]!==n||o[a+2]!==r||o[a+3]!==i)&&(o[a]=t,o[a+1]=n,o[a+2]=r,o[a+3]=i,this.mark(e))}write(e){let t=this.matrix,n=this.data;for(let r=0,i=e*12,a=e*Md;r<12;r++)n[a+r]=t[i+r];this.mark(e),this.touch(e)}mark(e){this.dirty=!0;let t=e/64|0;t>=this.rowLo.length||(this.rowLo[t]<0?(this.rowLo[t]=this.rowHi[t]=e,this.rowsDirty.push(t)):e<this.rowLo[t]?this.rowLo[t]=e:e>this.rowHi[t]&&(this.rowHi[t]=e))}takeRanges(e){let t=this.rowsDirty,n=t.length*2>this.rows;for(let r of t)n||e(this.rowLo[r]*Md,(this.rowHi[r]-this.rowLo[r]+1)*Md),this.rowLo[r]=this.rowHi[r]=-1;return t.length=0,!n}touch(e){if(this.aloof[e])return;let t=this.kind[e];t!==1&&(this.moved=!0,this.touched?.add(e),t===2&&(this.urgent=!0))}reset(e){let t=e*12;this.matrix.fill(0,t,t+12),this.matrix[t]=1,this.matrix[t+5]=1,this.matrix[t+10]=1,this.hidden[e]=0,this.kind[e]=0,this.write(e),this.data.set(Nd,e*Md+12)}grow(){this.rows*=2;let e=new Float32Array(this.rows*256*4);e.set(this.data),this.data=e;let t=new Float32Array(this.capacity*12);t.set(this.matrix),this.matrix=t;let n=new Uint8Array(this.capacity);n.set(this.hidden),this.hidden=n;let r=new Uint8Array(this.capacity);r.set(this.aloof),this.aloof=r;let i=new Uint8Array(this.capacity);i.set(this.kind),this.kind=i;for(let e of this.rowsDirty)this.rowLo[e]=this.rowHi[e]=-1;this.rowsDirty.length=0,this.rowLo=new Int32Array(this.rows).fill(-1),this.rowHi=new Int32Array(this.rows).fill(-1),this.generation++,this.dirty=!0}},Fd=c-.3,Id=new be({ink:`far`}),Ld=new be({ink:`terrain`}),Rd=(t,n)=>{let r=t.cells[0];if(r===void 0)return!1;let i=a(r),o=e(r);return n.some(e=>i>=e[0]&&o>=e[1]&&i<e[2]&&o<e[3])};function zd(e,n,r,i,a,o,s=[]){let u=Ld.reset(),d=Math.min(v,e+r),f=Math.min(S,n+r),p=Math.ceil((d-e)/i),m=Math.ceil((f-n)/i),h=!1,g=(e,n,r)=>{let o=e*i,s=n*i;if(o<0||s<0||o>=v||s>=S)return 0;let c=Math.min(v,o+i),l=Math.min(S,s+i),u=0,d=0,f=0,p=0,m=-1,g=!1;for(let e=s;e<l;e++)for(let n=o;n<c;n++){let r=t(n,e),i=a.height[r],o=a.material[r],s=i<=0?0:o===pe.sand?1:o===pe.rock?2:3,c=i*4+s;m<0?m=c:c!==m&&(g=!0),i>u&&(u=i,d=f=p=0),i===u&&i>0&&(s===1?d++:s===2?f++:p++)}if(r&&g&&(h=!0),u<=0)return 0;let _=p>=d&&p>=f?3:f>=d?2:1;return u*4+_},y=Math.floor(e/i),b=Math.floor(n/i),x=new Int32Array(p*m);for(let e=0;e<m;e++)for(let t=0;t<p;t++)x[t+e*p]=g(y+t,b+e,!0);let C=(e,t)=>e>=0&&t>=0&&e<p&&t<m?x[e+t*p]>>2:g(y+e,b+t,!1)>>2,w=e=>{let t=e>>2,n=e&3;n===1?u.setColor(_.sand).setPattern(R.sand):n===2?u.setColor(_.rock).setPattern(R.rock):u.setColor(we(t)).setPattern(R.grass),u.setEdge(9).setInk(`ground${t}`)},T=t=>Math.min(d,e+t*i),E=e=>Math.min(f,n+e*i),D=new Uint8Array(p*m);for(let e=0;e<m;e++)for(let t=0;t<p;t++){let n=x[t+e*p];if(n===0||D[t+e*p])continue;let r=t;for(;r+1<p&&x[r+1+e*p]===n&&!D[r+1+e*p];)r++;let i=e;for(;!(i+1>=m);){let e=!0;for(let a=t;a<=r&&e;a++)e=x[a+(i+1)*p]===n&&!D[a+(i+1)*p];if(!e)break;i++}for(let n=e;n<=i;n++)D.fill(1,t+n*p,r+1+n*p);w(n),u.box([T(t),Fd,E(e)],[T(r+1),(n>>2)*l,E(i+1)],{only:[`top`]})}let O=(e,t,n,r)=>{let i=x[e+t*p];if(i===0)return 0;let a=i>>2;return C(e+n,t+r)<a?a*2+ +((i&3)==2):0},k=(e,t,n,r)=>{let i=e>>1,a=(e&1)==1;u.setColor(a?_.rock:_.dirt).setPattern(a?R.rock:R.earth),u.setEdge(9).setInk(`ground${i}`),u.box(t,n,{only:[r]})};for(let[e,t]of[[`n`,-1],[`s`,1]])for(let n=0;n<m;n++)for(let r=0;r<p;){let i=O(r,n,0,t);if(i===0){r++;continue}let a=r;for(;a+1<p&&O(a+1,n,0,t)===i;)a++;k(i,[T(r),Fd,E(n)],[T(a+1),(i>>1)*l,E(n+1)],e),r=a+1}for(let[e,t]of[[`e`,1],[`w`,-1]])for(let n=0;n<p;n++)for(let r=0;r<m;){let i=O(n,r,t,0);if(i===0){r++;continue}let a=r;for(;a+1<m&&O(n,a+1,t,0)===i;)a++;k(i,[T(n),Fd,E(r)],[T(n+1),(i>>1)*l,E(a+1)],e),r=a+1}Bd(u,e,n,d,f,i,a,o,s,e=>Math.max(0,x[e]>>2)*.8)&&(h=!0);let A=.02;u.setColor(_.sea).setPattern(R.water).setEdge(4).setInk(`sea`),u.box([e-A,c,n-A],[d+A,c,f+A],{only:[`top`]});let j={cx:Math.floor(e/16),cz:Math.floor(n/16),x0:e,z0:n,x1:d-1,z1:f-1};return Et(u,j),{mesh:u.build(),error:h?(i-1)*Math.SQRT2:0}}function Bd(t,n,r,o,s,c,u,d,f,p){let m=f.length>0?d.filter(e=>Rd(e,f)):[],h=Math.ceil((o-n)/c),g=Math.ceil((s-r)/c),_=e=>Math.min(o,n+e*c),v=e=>Math.min(s,r+e*c),b=new Float32Array(h*g),S=new Int32Array(h*g).fill(-1);d.forEach((t,u)=>{if(!(i(t.kind)||m.length>0&&Rd(t,f)))for(let i of t.cells){let t=a(i),d=e(i);if(t<n||d<r||t>=o||d>=s)continue;let f=Math.floor((t-n)/c)+Math.floor((d-r)/c)*h,p=(C(i)+1)*l;p>b[f]&&(b[f]=p,S[f]=u)}});let w=new Map;for(let e=0;e<g;e++)for(let n=0;n<h;){let r=n+e*h,i=S[r],a=p(r);if(i<0||b[r]<=a){n++;continue}let o=n;for(;o+1<h;){let t=o+1+e*h;if(S[t]!==i||b[t]!==b[r]||p(t)!==a)break;o++}let s=w.get(i);if(!s){let e=d[i];w.set(i,s=[y(e.kind,e.color),Id.inkOf(e.id),bi(e)?x.roof[bi(e)-1]:``])}t.setColor(s[0]).setPattern(R.none).setEdge(9).setInkId(s[1]),t.box([_(n),a,v(e)],[_(o+1),b[r],v(e+1)],{skip:s[2]?[`bottom`,`top`]:[`bottom`]}),s[2]&&t.setColor(s[2]).box([_(n),a,v(e)],[_(o+1),b[r],v(e+1)],{only:[`top`]}),n=o+1}return m.length>0&&Ci(t,m,u,!0),d.length>0}function Vd(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=Hd(e,0,i,n,!0),o=[];if(!a||a.next===a.prev)return o;let s,c,l;if(r&&(a=Yd(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return Wd(a,o,n,s,c,l,0),o}function Hd(e,t,n,r,i){let a;if(i===bf(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=_f(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=_f(i/r|0,e[i],e[i+1],a);return a&&lf(a,a.next)&&(vf(a),a=a.next),a}function Ud(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(lf(n,n.next)||cf(n.prev,n,n.next)===0)){if(vf(n),n=t=n.prev,n===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function Wd(e,t,n,r,i,a,o){if(!e)return;!o&&a&&ef(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?Kd(e,r,i,a):Gd(e))t.push(c.i,e.i,l.i),vf(e),e=l.next,s=l.next;else if(e=l,e===s){o?o===1?(e=qd(Ud(e),t),Wd(e,t,n,r,i,a,2)):o===2&&Jd(e,t,n,r,i,a):Wd(Ud(e),t,n,r,i,a,1);break}}}function Gd(e){let t=e.prev,n=e,r=e.next;if(cf(t,n,r)>=0)return!1;let i=t.x,a=n.x,o=r.x,s=t.y,c=n.y,l=r.y,u=Math.min(i,a,o),d=Math.min(s,c,l),f=Math.max(i,a,o),p=Math.max(s,c,l),m=r.next;for(;m!==t;){if(m.x>=u&&m.x<=f&&m.y>=d&&m.y<=p&&of(i,s,a,c,o,l,m.x,m.y)&&cf(m.prev,m,m.next)>=0)return!1;m=m.next}return!0}function Kd(e,t,n,r){let i=e.prev,a=e,o=e.next;if(cf(i,a,o)>=0)return!1;let s=i.x,c=a.x,l=o.x,u=i.y,d=a.y,f=o.y,p=Math.min(s,c,l),m=Math.min(u,d,f),h=Math.max(s,c,l),g=Math.max(u,d,f),_=nf(p,m,t,n,r),v=nf(h,g,t,n,r),y=e.prevZ,b=e.nextZ;for(;y&&y.z>=_&&b&&b.z<=v;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&of(s,u,c,d,l,f,y.x,y.y)&&cf(y.prev,y,y.next)>=0||(y=y.prevZ,b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&of(s,u,c,d,l,f,b.x,b.y)&&cf(b.prev,b,b.next)>=0))return!1;b=b.nextZ}for(;y&&y.z>=_;){if(y.x>=p&&y.x<=h&&y.y>=m&&y.y<=g&&y!==i&&y!==o&&of(s,u,c,d,l,f,y.x,y.y)&&cf(y.prev,y,y.next)>=0)return!1;y=y.prevZ}for(;b&&b.z<=v;){if(b.x>=p&&b.x<=h&&b.y>=m&&b.y<=g&&b!==i&&b!==o&&of(s,u,c,d,l,f,b.x,b.y)&&cf(b.prev,b,b.next)>=0)return!1;b=b.nextZ}return!0}function qd(e,t){let n=e;do{let r=n.prev,i=n.next.next;!lf(r,i)&&uf(r,n,n.next,i)&&mf(r,i)&&mf(i,r)&&(t.push(r.i,n.i,i.i),vf(n),vf(n.next),n=e=i),n=n.next}while(n!==e);return Ud(n)}function Jd(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&sf(o,e)){let s=gf(o,e);o=Ud(o,o.next),s=Ud(s,s.next),Wd(o,t,n,r,i,a,0),Wd(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function Yd(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=Hd(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(rf(o))}i.sort(Xd);for(let e=0;e<i.length;e++)n=Zd(i[e],n);return n}function Xd(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y,n===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x))),n}function Zd(e,t){let n=Qd(e,t);if(!n)return t;let r=gf(n,e);return Ud(r,r.next),Ud(n,n.next)}function Qd(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(lf(e,n))return n;do{if(lf(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&af(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);mf(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&$d(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}function $d(e,t){return cf(e.prev,e,t.prev)<0&&cf(t.next,e,e.next)<0}function ef(e,t,n,r){let i=e;do i.z===0&&(i.z=nf(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,tf(i)}function tf(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ,o);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}function nf(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&16711935,e=(e|e<<4)&252645135,e=(e|e<<2)&858993459,e=(e|e<<1)&1431655765,t=(t|t<<8)&16711935,t=(t|t<<4)&252645135,t=(t|t<<2)&858993459,t=(t|t<<1)&1431655765,e|t<<1}function rf(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function af(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function of(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&af(e,t,n,r,i,a,o,s)}function sf(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!pf(e,t)&&(mf(e,t)&&mf(t,e)&&hf(e,t)&&(cf(e.prev,e,t.prev)||cf(e,t.prev,t))||lf(e,t)&&cf(e.prev,e,e.next)>0&&cf(t.prev,t,t.next)>0)}function cf(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function lf(e,t){return e.x===t.x&&e.y===t.y}function uf(e,t,n,r){let i=ff(cf(e,t,n)),a=ff(cf(e,t,r)),o=ff(cf(n,r,e)),s=ff(cf(n,r,t));return!!(i!==a&&o!==s||i===0&&df(e,n,t)||a===0&&df(e,r,t)||o===0&&df(n,e,r)||s===0&&df(n,t,r))}function df(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function ff(e){return e>0?1:e<0?-1:0}function pf(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&uf(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}function mf(e,t){return cf(e.prev,e,e.next)<0?cf(e,t,e.next)>=0&&cf(e,e.prev,t)>=0:cf(e,t,e.prev)<0||cf(e,e.next,t)<0}function hf(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}function gf(e,t){let n=yf(e.i,e.x,e.y),r=yf(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function _f(e,t,n,r){let i=yf(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function vf(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function yf(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}function bf(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}var xf=class{static triangulate(e,t,n=2){return Vd(e,t,n)}},Sf=e=>e===pe.sand?1:e===pe.rock?2:3,Cf=[1,0,-1,0],wf=[0,1,0,-1],Tf=null;function Ef(e,t){let n=(e+1)*(t+1);return(!Tf||Tf.n<n)&&(Tf={n,mask:new Uint8Array(n),label:new Int32Array(n),stack:new Int32Array(n),out:new Uint8Array(n),orig:new Uint8Array(n)}),Tf}function Df(e,n,r,i,a){let o=i-n,s=a-r;if(o<=0||s<=0)return[];let{mask:c,label:l,stack:u,out:d,orig:f}=Ef(o,s),p=new Uint8Array(o*s),m=new Uint8Array(o*s),h=new Int32Array(1024);for(let e=0;e<256;e++)h.set([o,s,-1,-1],e*4);let g=0;for(let i=0;i<s;i++)for(let a=0;a<o;a++){let s=t(n+a,r+i),c=e.height[s];p[a+i*o]=c,m[a+i*o]=Sf(e.material[s]),c>g&&(g=c);let l=c*4;a<h[l]&&(h[l]=a),i<h[l+1]&&(h[l+1]=i),a>h[l+2]&&(h[l+2]=a),i>h[l+3]&&(h[l+3]=i)}for(let e=g-1;e>=1;e--){let t=e*4,n=t+4;h[t]=Math.min(h[t],h[n]),h[t+1]=Math.min(h[t+1],h[n+1]),h[t+2]=Math.max(h[t+2],h[n+2]),h[t+3]=Math.max(h[t+3],h[n+3])}let _=[],v=o+1;for(let e=1;e<=g;e++){let t=h[e*4],i=h[e*4+1],a=h[e*4+2],s=h[e*4+3];if(a<t)continue;for(let n=i;n<=s;n++)for(let r=n*o+t,i=n*o+a;r<=i;r++)c[r]=+(p[r]>=e),l[r]=-1;let g=[],y=0;for(let n=i;n<=s;n++)for(let r=n*o+t,d=n*o+a;r<=d;r++){if(!c[r]||l[r]>=0)continue;let n=y++;g.push(0,0,0,0);let d=0;for(u[d++]=r,l[r]=n;d>0;){let r=u[--d];p[r]===e&&g[n*4+m[r]]++;let f=r%o,h=(r-f)/o;f>t&&c[r-1]&&l[r-1]<0&&(l[r-1]=n,u[d++]=r-1),f<a&&c[r+1]&&l[r+1]<0&&(l[r+1]=n,u[d++]=r+1),h>i&&c[r-o]&&l[r-o]<0&&(l[r-o]=n,u[d++]=r-o),h<s&&c[r+o]&&l[r+o]<0&&(l[r+o]=n,u[d++]=r+o)}}let b=[];for(let e=0;e<y;e++){let t=g[e*4+1],n=g[e*4+2],r=g[e*4+3];b.push(t+n+r===0?0:r>=t&&r>=n?3:n>=t?2:1)}for(let e=i;e<=s+1;e++)d.fill(0,e*v+t,e*v+a+2);let x=(e,n)=>e>=t&&n>=i&&e<=a&&n<=s&&c[e+n*o]===1;for(let e=i;e<=s;e++)for(let n=t;n<=a;n++)c[n+e*o]&&b[l[n+e*o]]!==0&&(x(n,e-1)||(d[n+e*v]|=1),x(n+1,e)||(d[n+1+e*v]|=2),x(n,e+1)||(d[n+1+(e+1)*v]|=4),x(n-1,e)||(d[n+(e+1)*v]|=8));for(let e=i;e<=s+1;e++)f.set(d.subarray(e*v+t,e*v+a+2),e*v+t);let S=[],C=[],w=[],T=(e,t,n)=>n===0?e+t*o:n===1?e-1+t*o:n===2?e-1+(t-1)*o:e+(t-1)*o;for(let e=i;e<=s+1;e++)for(let i=e*v+t,o=e*v+a+1;i<=o;i++)for(;d[i];){let e=31-Math.clz32(d[i]&-d[i]),t=i%v,a=(i-t)/v,o=[],s=t,c=a,u=e,p=-1,h=0,g=0,_=l[T(t,a,e)];for(;;){let e=s+c*v;d[e]&=~(1<<u),u!==p&&o.push(n+s,r+c),m[T(s,c,u)]===2&&h++,g++,p=u,s+=Cf[u],c+=wf[u];let t=f[s+c*v],i=u+1&3,a=u+3&3,l=t&1<<i?i:t&1<<u?u:a;if(!(d[s+c*v]&1<<l))break;u=l}p===e&&o.length>2&&o.splice(0,2),S.push(o),C.push(_),w.push(h*2>g)}_.push({level:e,rings:S,piece:C,rock:w,ground:b})}return _}function Of(e){let t=0,n=e.length;for(let r=0;r<n;r+=2){let i=(r+2)%n;t+=e[r]*e[i+1]-e[i]*e[r+1]}return t}var kf=c-.3,Af=new be({ink:`terrain`}),jf=new be({ink:`far`});function Mf(e,t,n,r,i){let a=Af.reset(),o=Math.min(v,e+n),s=Math.min(S,t+n),u=(n,r)=>n===e||n===o||r===t||r===s,d=(n,r,i,a)=>n===i&&(n===e||n===o)||r===a&&(r===t||r===s),f=0,p=0,m=[],h=[];for(let n of Df(i,e,t,o,s)){let e=n.level*l,t=Ge(n.rings,r,u);f=Math.max(f,t.dev),p+=t.retried;let i=new Map,o=new Map;t.rings.forEach((e,t)=>{if(e.length<6)return;let r=n.piece[t];if(Of(n.rings[t])>0)i.set(r,t);else{let e=o.get(r);e||o.set(r,e=[]),e.push(t)}});for(let[r,s]of i){let i=n.ground[r];if(i===0)continue;i===1?a.setColor(_.sand).setPattern(R.sand):i===2?a.setColor(_.rock).setPattern(R.rock):a.setColor(we(n.level)).setPattern(R.grass),a.setEdge(9).setInk(`ground${n.level}`),m.length=0,h.length=0;for(let e of t.rings[s])m.push(e);for(let e of o.get(r)??[]){h.push(m.length>>1);for(let n of t.rings[e])m.push(n)}let c=xf.triangulate(m,h.length>0?h:void 0,2);for(let t=0;t<c.length;t+=3){let n=c[t]*2,r=c[t+1]*2,i=c[t+2]*2,o=m[n],s=m[n+1],l=m[r],u=m[r+1],d=m[i],f=m[i+1],p=(l-o)*(f-s)-(u-s)*(d-o);Math.abs(p)<1e-9||(p<0?a.tri([o,e,s],[l,e,u],[d,e,f]):a.tri([o,e,s],[d,e,f],[l,e,u]))}}t.rings.forEach((t,r)=>{let o=n.piece[r];if(t.length<6||n.ground[o]===0||!i.has(o))return;let s=n.rock[r];a.setColor(s?_.rock:_.dirt).setPattern(s?R.rock:R.earth).setEdge(9).setInk(`ground${n.level}`);let c=t.length>>1;for(let n=0;n<c;n++){let r=t[2*n],i=t[2*n+1],o=(n+1)%c,s=t[2*o],l=t[2*o+1];d(r,i,s,l)||a.quad([s,kf,l],[r,kf,i],[r,e,i],[s,e,l])}})}Nf(a,e,t,o,s,i);let g=.02;a.setColor(_.sea).setPattern(R.water).setEdge(4).setInk(`sea`),a.box([e-g,c,t-g],[o+g,c,s+g],{only:[`top`]});let y={cx:Math.floor(e/16),cz:Math.floor(t/16),x0:e,z0:t,x1:o-1,z1:s-1};return Et(a,y),{mesh:a.build(),error:f,retried:p}}function Nf(e,n,r,i,a,o){let s=(e,n)=>e>=0&&n>=0&&e<v&&n<S?o.height[t(e,n)]:0,c=(e,n,r,i)=>{let a=s(e,n);return a<=0||s(e+r,n+i)>=a?0:a*2+ +(Sf(o.material[t(e,n)])===2)},u=(t,n,r,i)=>{let a=t>>1,o=(t&1)==1;e.setColor(o?_.rock:_.dirt).setPattern(o?R.rock:R.earth),e.setEdge(9).setInk(`ground${a}`),e.box(n,r,{only:[i]})};for(let[e,t,o]of[[r,-1,`n`],[a-1,1,`s`]])for(let r=n;r<i;){let n=c(r,e,0,t);if(n===0){r++;continue}let a=r;for(;a+1<i&&c(a+1,e,0,t)===n;)a++;u(n,[r,kf,e],[a+1,(n>>1)*l,e+1],o),r=a+1}for(let[e,t,o]of[[i-1,1,`e`],[n,-1,`w`]])for(let n=r;n<a;){let r=c(e,n,t,0);if(r===0){n++;continue}let i=n;for(;i+1<a&&c(e,i+1,t,0)===r;)i++;u(r,[e,kf,n],[e+1,(r>>1)*l,i+1],o),n=i+1}}function Pf(e,n,r,i,a,o,s=[]){if(o.length===0)return{mesh:null,error:0};let c=Math.min(v,e+r),u=Math.min(S,n+r),d=Math.ceil((c-e)/i),f=Math.ceil((u-n)/i),p=new Float32Array(d*f);for(let r=n;r<u;r++)for(let o=e;o<c;o++){let s=Math.floor((o-e)/i)+Math.floor((r-n)/i)*d,c=a.height[t(o,r)]*l;c>p[s]&&(p[s]=c)}let m=jf.reset(),h=Bd(m,e,n,c,u,i,a,o,s,e=>p[e]),g=m.build();return{mesh:g.position.length>0?g:null,error:h?(i-1)*Math.SQRT2:0}}function Ff(e,t,n,r,i,a,o,s=[]){let c=Mf(e,t,n,r,a),l=Pf(e,t,n,i,a,o,s);return{land:c,pieces:l.mesh,error:Math.max(c.error,l.error)}}var If=(e,t,n)=>e<<20|n<<10|t,Lf=e=>e>>>20,Rf=e=>e&1023,zf=e=>e>>>10&1023,Bf=e=>16<<e,Vf=1.5,Hf=1.33,Uf=(e,t,n)=>e<=0?0:n<=1e-6?1/0:e*t/n,Wf=(e,t)=>e*t;function Gf(e,t,n,r,i,a,o,s,c){let l=Math.max(r-e,0,e-o),u=Math.max(i-t,0,t-s),d=Math.max(a-n,0,n-c);return Math.sqrt(l*l+u*u+d*d)}var Kf=2,qf=2e8,Jf=1e8,Yf=1e7,Xf=1e3,Zf=class{chunksX;chunksZ;yLo;yHi;levels;side;offset;nx;nz;off;levelIdx=new Int8Array(32).fill(-1);total;keys;refined;memo;memoVal;memo2;asked;askedAt;stamp=0;src=null;view=null;drawn;drawnCount=0;wanted;priority;wantedCount=0;holes=0;missing=[];constructor(e,t,n,r=0,i=16){if(this.chunksX=t,this.chunksZ=n,this.yLo=r,this.yHi=i,e.length===0||e[e.length-1]!==0)throw Error(`the last level must be 0`);for(let t=1;t<e.length;t++)if(e[t]>=e[t-1])throw Error(`levels go coarsest first`);this.levels=e;let a=[],o=[],s=0;for(let r of e){let e=Math.ceil(t/(1<<r)),i=Math.ceil(n/(1<<r));a.push(Math.max(e,i)),o.push(s),s+=e*i}this.side=a,this.offset=o,this.total=s,this.nx=new Int32Array(e.map(e=>Math.ceil(t/(1<<e)))),this.nz=new Int32Array(e.map(e=>Math.ceil(n/(1<<e)))),this.off=new Int32Array(o),e.forEach((e,t)=>this.levelIdx[e]=t),this.keys=new Int32Array(s);for(let t=0;t<e.length;t++){let n=e[t],r=this.countX(t),i=this.countZ(t);for(let e=0;e<i;e++)for(let i=0;i<r;i++)this.keys[o[t]+e*r+i]=If(n,i,e)}this.refined=new Uint8Array(s),this.memo=new Uint32Array(s),this.memoVal=new Uint8Array(s),this.memo2=new Uint32Array(s),this.asked=new Uint32Array(s),this.askedAt=new Int32Array(s),this.drawn=new Int32Array(s),this.wanted=new Int32Array(s),this.priority=new Float64Array(s)}countX(e){return this.nx[e]??Math.ceil(this.chunksX/(1<<this.levels[e]))}countZ(e){return this.nz[e]??Math.ceil(this.chunksZ/(1<<this.levels[e]))}levelIndex(e){return e>=0&&e<32?this.levelIdx[e]:-1}index(e){let t=this.levelIdx[Lf(e)&31];if(t<0)return-1;let n=Rf(e),r=zf(e),i=this.nx[t];return n>=i||r>=this.nz[t]?-1:this.off[t]+r*i+n}parent(e){let t=Lf(e),n=this.levelIndex(t);if(n<=0)return-1;let r=this.levels[n-1],i=r-t;return If(r,Rf(e)>>i,zf(e)>>i)}ancestorAt(e,t){let n=t-Lf(e);return n<=0?e:If(t,Rf(e)>>n,zf(e)>>n)}bounds(e,t){let n=Bf(Lf(e));t[0]=Rf(e)*n,t[1]=zf(e)*n,t[2]=Math.min(t[0]+n,this.chunksX*16),t[3]=Math.min(t[1]+n,this.chunksZ*16)}rho(e,t,n,r=this.index(e)){let i=t.error(e,r);return n.perspective?Uf(i,n.focal,this.distance(e,n)):Wf(i,n.pxPerCol)}distance(e,t){let n=Bf(Lf(e)),r=Rf(e)*n,i=zf(e)*n;return t.perspective?Gf(t.x,t.y,t.z,r,this.yLo,i,r+n,this.yHi,i+n):Gf(t.x,0,t.z,r,0,i,r+n,0,i+n)}select(e,t){this.stamp=this.stamp+1>>>0||1,this.src=e,this.view=t,this.drawnCount=0,this.wantedCount=0,this.holes=0;let n=this.countX(0),r=this.countZ(0);for(let e=0;e<r;e++)for(let t=0;t<n;t++)this.visit(0,t,e);this.missing.length=this.holes,this.src=null,this.view=null}kids(e,t,n,r){let i=1<<this.levels[e]-this.levels[e+1];r[0]=t*i,r[1]=n*i,r[2]=Math.min(t*i+i,this.nx[e+1])-1,r[3]=Math.min(n*i+i,this.nz[e+1])-1}range=[];rangeAt(e){for(;this.range.length<=e;)this.range.push(new Int32Array(4));return this.range[e]}canShow(e,t,n){let r=this.off[e]+n*this.nx[e]+t;if(this.memo[r]===this.stamp)return this.memoVal[r]===1;let i=this.src,a=this.keys[r],o;return o=i.visible(a,r)?e===this.levels.length-1?i.ready(a,r):i.ready(a,r)&&!i.mustRefine(a,r)?!0:this.kidsShow(e,t,n):!0,this.memo[r]=this.stamp,this.memoVal[r]=+!!o,o}kidsShow(e,t,n){let r=this.rangeAt(e);this.kids(e,t,n,r);let i=r[0],a=r[1],o=r[2],s=r[3];for(let t=a;t<=s;t++)for(let n=i;n<=o;n++)if(!this.canShow(e+1,n,t))return!1;return!0}coarse=1;wantRho=0;wants(e,t){let n=this.src;if(n.mustRefine(t,e))return this.wantRho=1/0,!0;let r=this.wantRho=this.rho(t,n,this.view,e),i=Vf*this.coarse;return r>(this.refined[e]?i/Hf:i)}visit(e,t,n){let r=this.off[e]+n*this.nx[e]+t,i=this.src,a=this.keys[r];if(!i.visible(a,r))return;if(e===this.levels.length-1){this.draw(e,a,r,t,n);return}let o=i.mustRefine(a,r),s=this.wants(r,a),c=this.wantRho,l=i.ready(a,r);if(s){if(this.kidsShow(e,t,n)){this.refined[r]=1,this.visitKids(e,t,n);return}if(this.need(e,t,n,c),l&&!o){this.refined[r]=0,this.draw(e,a,r,t,n);return}this.refined[r]=1,this.visitKids(e,t,n)}else this.refined[r]=0,l?this.draw(e,a,r,t,n):(this.ask(e,a,r,c,!1),this.visitKids(e,t,n))}visitKids(e,t,n){let r=this.rangeAt(e);this.kids(e,t,n,r);let i=r[0],a=r[1],o=r[2],s=r[3];for(let t=a;t<=s;t++)for(let n=i;n<=o;n++)this.visit(e+1,n,t)}need(e,t,n,r){let i=this.rangeAt(e);this.kids(e,t,n,i);let a=i[0],o=i[1],s=i[2],c=i[3],l=e+1,u=this.nx[l];for(let e=o;e<=c;e++)for(let t=a;t<=s;t++){if(this.canShow(l,t,e))continue;let n=this.off[l]+e*u+t,i=this.keys[n];l===this.levels.length-1?this.ask(l,i,n,r,!1):this.wants(n,i)?this.need(l,t,e,this.wantRho):this.ask(l,i,n,this.wantRho,!1)}}draw(e,t,n,r,i){let a=this.src;if(this.drawn[this.drawnCount++]=t,e===this.levels.length-1&&!a.ready(t,n)&&(this.missing[this.holes++]=t),a.stale(t,n)&&this.ask(e,t,n,0,!1,Jf),e>0){let t=this.levels[e-1]-this.levels[e],n=r>>t,o=i>>t,s=this.off[e-1]+o*this.nx[e-1]+n;if(this.memo2[s]===this.stamp)return;this.memo2[s]=this.stamp;let c=this.keys[s];if(!a.ready(c,s)&&a.visible(c,s)&&!a.mustRefine(c,s)){let t=this.rho(c,a,this.view,s);t<=Kf*1.5*this.coarse&&this.ask(e-1,c,s,t,!0)}}}ask(e,t,n,r,i,a=qf){if(n<0)return;let o=this.view,s=1-Math.min(1,this.distance(t,o)/4096),c=(this.levels.length-e)*Yf+(i?0:a)+Math.min(99,Number.isFinite(r)?r/Vf:99)*Xf+s*999;if(this.asked[n]===this.stamp){let e=this.askedAt[n];e>=0&&e<this.wantedCount&&this.wanted[e]===t&&c>this.priority[e]&&(this.priority[e]=c)}else this.asked[n]=this.stamp,this.askedAt[n]=this.wantedCount,this.wanted[this.wantedCount]=t,this.priority[this.wantedCount]=c,this.wantedCount++}takeBest(){let e=-1,t=-1/0;for(let n=0;n<this.wantedCount;n++)this.priority[n]>t&&(t=this.priority[n],e=n);if(e<0)return-1;let n=this.wanted[e];this.wantedCount--;let r=this.wanted[this.wantedCount];this.wanted[e]=r,this.priority[e]=this.priority[this.wantedCount];let i=this.index(r);i>=0&&(this.askedAt[i]=e);let a=this.index(n);return a>=0&&(this.askedAt[a]=-1),n}},Qf=.02;function $f(e){let t=new be({ink:`terrain`});t.setColor(_.sea).setPattern(R.water).setEdge(4).setInk(`sea`);let n=[...e].sort((e,t)=>e-t);for(let e=0;e<n.length;){let r=e+1;for(;r<n.length&&n[r]===n[r-1]+1&&zf(n[r])===zf(n[e]);)r++;let i=Rf(n[e])*16,a=Math.min(v,(Rf(n[r-1])+1)*16),o=zf(n[e])*16,s=Math.min(S,o+16);t.box([i,c-Qf,o],[a,c-Qf,s],{only:[`top`]}),e=r}return t.build()}var ep={absent:0,queued:1,building:2,ready:3,stale:4},tp=class{total;indexOf;keys;state;bytes;hash;used;error;pinned;held=0;evictions=0;version=0;constructor(e,t,n){this.total=e,this.indexOf=t,this.keys=n,this.state=new Uint8Array(e),this.bytes=new Float64Array(e),this.hash=new Float64Array(e).fill(NaN),this.used=new Uint32Array(e),this.error=new Float32Array(e).fill(NaN),this.pinned=new Uint32Array(e)}stateOf(e){let t=this.indexOf(e);return t<0?ep.absent:this.state[t]}ready(e){let t=this.indexOf(e);return t>=0&&this.state[t]>=ep.ready}isStale(e){let t=this.indexOf(e);return t>=0&&this.state[t]===ep.stale}queue(e){let t=this.indexOf(e);t>=0&&this.state[t]===ep.absent&&(this.state[t]=ep.queued,this.version++)}set(e,t,n,r){let i=this.indexOf(e);i<0||(this.state[i]>=ep.ready&&(this.held-=this.bytes[i]),this.state[i]=ep.ready,this.bytes[i]=t,this.hash[i]=n,this.error[i]=r,this.held+=t,this.version++)}stale(e){let t=this.indexOf(e);t>=0&&this.state[t]===ep.ready&&(this.state[t]=ep.stale,this.version++)}drop(e){let t=this.indexOf(e);t<0||(this.state[t]>=ep.ready&&(this.held-=this.bytes[t]),this.state[t]!==ep.absent&&this.version++,this.state[t]=ep.absent,this.bytes[t]=0,this.hash[t]=NaN,this.error[t]=NaN)}touch(e,t){let n=this.indexOf(e);n>=0&&(this.used[n]=t)}pin(e,t){let n=this.indexOf(e);n>=0&&(this.pinned[n]=t)}evict(e,t,n,r){if(this.held<=e)return 0;let i=this.order??=new Int32Array(this.total),a=this.spare??=new Int32Array(this.total),o=0;for(let e=0;e<this.total;e++)this.state[e]<ep.ready||this.used[e]===t||this.pinned[e]===t||r&&r(this.keys[e])||(i[o++]=e);let s=mi(i,o,this.used,a),c=0;for(let t=0;t<o&&!(this.held<=e);t++){let e=s[t],r=this.keys[e],i=this.bytes[e];this.drop(r),c+=i,this.evictions++,n(r)}return c}order=null;spare=null},np=6;function rp(e){let t=0;for(let n=0;n<e.length;n++)t+=e[n].cells.length+e[n].edges.length;let n=new Float64Array(e.length*np),r=new Int32Array(t),i=[],a=0;for(let t=0;t<e.length;t++){let o=e[t],s=i.indexOf(o.kind);s<0&&(s=i.length,i.push(o.kind));let c=t*np,l=o.cells,u=o.edges;n[c]=o.id,n[c+1]=s,n[c+2]=o.color,n[c+3]=l.length,n[c+4]=u.length,n[c+5]=bi(o);for(let e=0;e<l.length;e++)r[a++]=l[e];for(let e=0;e<u.length;e++)r[a++]=u[e]}return{meta:n,keys:r,kinds:i}}function ip(e,t){let n=Math.ceil((e.z1-e.z0+1)/4),r=e.z0+t*n;return[r,Math.min(e.z1,r+n-1)]}function ap(e,t,i){let a=[],o=[],s=[],c=(e,r)=>n(e,r)?t.height[e+r*v]:0;for(let l=e.z0-5;l<=e.z1+5;l++)for(let u=e.x0-5;u<=e.x1+5;u++){if(!n(u,l))continue;i.terrainEdits?.has(u+l*v)&&s.push(u+l*v);let e=c(u,l),d=e,f=e;for(let e=-1;e<=1;e++)for(let t=-1;t<=1;t++){let n=c(u+t,l+e);n>d&&(d=n),n<f&&(f=n)}if(d!==f||gt(t,u,l))for(let t=e;t<=d;t++){let e=r(u,t,l);i.blocks.has(e)&&a.push(e),i.floors.has(e)&&o.push(e)}}return{blocks:Int32Array.from(a),floors:Int32Array.from(o),dug:Int32Array.from(s)}}function op(e,t,n){return{position:new Float32Array(e,t,n*3),normal:new Int8Array(e,t+n*12,n*4),color:new Uint8Array(e,t+n*16,n*4),ink:new Uint16Array(e,t+n*20,n*2)}}function sp(){return m().map(e=>[e.name,{...e.values}])}var cp=2;function lp(e){return Math.max(1,Math.min(4,(e??4)-1-3))}var up=class e{workers=[];load=[];transfer=[];done=[];terrain=null;size=0;style=-1;posted=0;arrived=0;workMs=0;constructor(e,t){for(let n=0;n<e;n++){let e=t();e.onmessage=e=>{this.load[n]--,this.arrived++,this.workMs+=e.data.ms,e.data.from=n,this.done.push(e.data)},this.workers.push(e),this.load.push(0)}}static create(t=lp(typeof navigator<`u`?navigator.hardwareConcurrency:void 0)){if(typeof Worker>`u`)return null;try{return new e(t,()=>new Worker(new URL(`/empire/assets/tile-build.worker-DzGE77vL.js`,``+import.meta.url),{type:`module`}))}catch{return null}}get count(){return this.workers.length}free(){let e=0;for(let t of this.load)e+=Math.max(0,cp-t);return e}busy(){let e=0;for(let t of this.load)e+=t;return e}has(e){return e===this.terrain}syncTerrain(e){if(e===this.terrain)return;let t=this.terrain,n=t===null||this.size!==v||t.height.length!==e.height.length;if(this.terrain=e,this.size=v,n){for(let t of this.workers){let n=e.height.slice(),r=e.material.slice();t.postMessage({t:`terrain`,size:v,seed:e.seed,height:n,material:r},[n.buffer,r.buffer])}return}let r=he(t,e),i=r?dp(r):fp(t.height,e.height,fp(t.material,e.material,null));if(!i)return;let[a,o,s,c]=i,l=s-a,u=c-o,d=new Uint8Array(l*u),f=new Uint8Array(l*u);for(let t=0;t<u;t++){let n=(o+t)*v+a;d.set(e.height.subarray(n,n+l),t*l),f.set(e.material.subarray(n,n+l),t*l)}for(let e of this.workers)e.postMessage({t:`patch`,x0:a,z0:o,w:l,d:u,height:d,material:f})}syncStyle(){let e=s();if(e===this.style)return;this.style=e;let t=sp();for(let e of this.workers)e.postMessage({t:`style`,values:t})}post(e,t=-1){let n=-1;if(t>=0&&t<this.load.length)n=this.load[t]<cp?t:-1;else for(let e=0;e<this.load.length;e++)this.load[e]<cp&&(n<0||this.load[e]<this.load[n])&&(n=e);if(n<0)return!1;this.load[n]++,this.posted++;let r=this.transfer;return r.length=0,e.structures.meta.byteLength>0&&r.push(e.structures.meta.buffer),e.structures.keys.byteLength>0&&r.push(e.structures.keys.buffer),this.workers[n].postMessage({t:`job`,job:e},r),!0}recycle(e){e.buffer.byteLength!==0&&this.workers[e.from]?.postMessage({t:`recycle`,buffer:e.buffer},[e.buffer])}terminate(){for(let e of this.workers)e.terminate();this.workers.length=0,this.load.length=0,this.done.length=0}};function dp(e){if(e.length===0)return null;let t=e.map(e=>e%v),n=e.map(e=>e/v|0);return[Math.min(...t),Math.min(...n),Math.max(...t)+1,Math.max(...n)+1]}function fp(e,t,n){let r=v,i=Math.floor(Math.min(e.length,t.length)/r),a=n?n[0]:1/0,o=n?n[1]:1/0,s=n?n[2]:-1/0,c=n?n[3]:-1/0,l=r%4==0&&e.byteOffset%4==0&&t.byteOffset%4==0,u=l?new Uint32Array(e.buffer,e.byteOffset,i*r>>2):null,d=l?new Uint32Array(t.buffer,t.byteOffset,i*r>>2):null,f=l?4:1,p=r/f;for(let n=0;n<i;n++){let i=n*r/f,l=0;if(u)for(;l<p&&u[i+l]===d[i+l];)l++;else for(;l<p&&e[i+l]===t[i+l];)l++;if(l===p)continue;let m=p-1;if(u)for(;m>l&&u[i+m]===d[i+m];)m--;else for(;m>l&&e[i+m]===t[i+m];)m--;let h=l*f,g=m*f+f-1;for(;h<g&&e[n*r+h]===t[n*r+h];)h++;for(;g>h&&e[n*r+g]===t[n*r+g];)g--;h<a&&(a=h),g+1>s&&(s=g+1),n<o&&(o=n),n+1>c&&(c=n+1)}return Number.isFinite(a)&&a<s?[a,o,s,c]:null}var pp=t=>{let n=t.cells[0]??t.edges[0]>>1;return`${Math.floor(a(n)/16)}:${Math.floor(e(n)/16)}`},mp=T(e=>{let t=new Map;return e.forEach(e=>{let n=pp(e),r=t.get(n);r?r.push(e):t.set(n,[e])}),t});function hp(e){let t=new Map;for(let n of A(e.structures))mp(n).forEach((e,n)=>{let r=t.get(n);t.set(n,r?[...r,...e]:e)});return t}function gp(e,t,n){let r=new Map;for(let e of n)r.set(e,null);for(let e of A(t.structures))mp(e).forEach((e,t)=>{let n=r.get(t);n!==void 0&&r.set(t,n?[...n,...e]:e)});r.forEach((t,n)=>{t?e.set(n,t):e.delete(n)})}var _p=2;function vp(t,n){let i=he(t.terrain,n.terrain);if(!i)return null;let o=k(t),s=k(n),c=A(t.structures),l=A(n.structures);if(o.length!==c.length||s.length!==l.length)return null;let u=new Map,d=new Map;c.forEach((e,t)=>u.set(e,o[t])),l.forEach((e,t)=>d.set(e,s[t]));let f=c.filter((e,t)=>d.get(e)!==o[t]),p=l.filter((e,t)=>u.get(e)!==s[t]),m=new Set;for(let e of[...f,...p])for(let t of mp(e).keys())m.add(t);for(let e of i){let t=e%v,n=e/v|0;for(let e=Math.max(0,n-8)>>yp;e<=Math.min(S-1,n+8)>>yp;e++)for(let n=Math.max(0,t-8)>>yp;n<=Math.min(v-1,t+8)>>yp;n++)m.add(`${n}:${e}`)}let h=ve(t.world,n.world);if(!h)return{gone:f,come:p,chunks:m,layers:null};let g=new Set,_=Math.ceil(v/16),y=(t,n)=>{let r=a(t),i=e(t);for(let e=Math.max(0,i-n)>>yp;e<=Math.min(S-1,i+n)>>yp;e++)for(let t=Math.max(0,r-n)>>yp;t<=Math.min(v-1,r+n)>>yp;t++)g.add(e*_+t)};for(let e of h.cells)y(e,i.length?8:_p);for(let e of i)y(r(e%v,0,e/v|0),8);for(let e of Ct(t.terrain,n.terrain))y(r(e%v,0,e/v|0),1);for(let e of f)for(let t of u.get(e).supports)y(t.carries,0);for(let e of p)for(let t of d.get(e).supports)y(t.carries,0);return{gone:f,come:p,chunks:m,layers:g}}var yp=Math.log2(16),bp=.34,xp=.42,Sp=.045,Cp=160;function wp(e){if(e>=1)return 0;if(e<.35){let t=e/.35;return-.5+.72*(1-(1-t)*(1-t))}let t=(e-.35)/.65;return .22*Math.cos(t*Math.PI*1.5)*(1-t)}function Tp(e){return e<=0?0:e>=1?-1:-(e*e*(3-2*e))}function Ep(e,r,i){let a=[],o=0,s=-1/0,c=[],u=new Float32Array(16),d=t=>{e.remove(t.key),r.release(t.slot)},f=()=>{for(let e of a)d(e);a=[]},p=(e,t)=>{let n=Math.max(0,(t-e.start)/e.time),i=e.dy>0?wp(Math.min(1,n)):Tp(Math.min(1,n));return u.fill(0),u[0]=u[5]=u[10]=u[15]=1,u[13]=i*l,r.setMatrix(e.slot,u),n<1},m=(t,n,s,c)=>{let l=i(t,n);if(l.position.length===0)return;let u=r.alloc(!0),d={key:`ground:${o++}`,slot:u,dy:s,start:c,time:s>0?bp:xp};p(d,c),e.put(d.key,0,l,u),a.push(d)};return{changed(e,r,i){if(c=[],!e||e.terrain===r.terrain||i<s)return;let a=e.terrain.height,o=r.terrain.height,l=[],u=[],d=he(e.terrain,r.terrain),p=d?d.length:a.length;for(let e=0;e<p;e++){let t=d?d[e]:e;if(a[t]!==o[t]&&((o[t]>a[t]?l:u).push(t),l.length+u.length>Cp)){c=[],f();return}}if(c=[...l,...u],l.length&&m(l,r,1,i),!u.length)return;let h=new Map,g=[],_=new Set(u);for(let e of u){let r=e%v,i=e/v|0;for(let[s,c]of[[1,0],[-1,0],[0,1],[0,-1]]){if(!n(r+s,i+c))continue;let l=t(r+s,i+c);if(!_.has(l)&&a[l]===0&&o[e]===0){h.set(e,0),g.push(e);break}}}for(let e=0;e<g.length;e++){let n=g[e],r=n%v,i=n/v|0;for(let[e,a]of[[1,0],[-1,0],[0,1],[0,-1]]){if(r+e<0||i+a<0||r+e>=v||i+a>=S)continue;let o=t(r+e,i+a);_.has(o)&&!h.has(o)&&(h.set(o,h.get(n)+1),g.push(o))}}let y=new Map;for(let e of u){let t=h.get(e)??0,n=y.get(t);n?n.push(e):y.set(t,[e])}for(let[t,n]of y)m(n,e,-1,i+t*Sp)},tick(e){let t=e<s;if(s=e,t&&f(),a.length===0)return;let n=[];for(let t of a)p(t,e)?n.push(t):d(t);a=n},get last(){return c},clear:f}}var Dp=new Set([`hanging-sign`]),Op=new WeakMap;function kp(e){let t=Op.get(e);return t===void 0&&Op.set(e,t=z(e)),t}function Ap(e,t){return Dp.has(e)||kp(t)?1:0}var jp=Math.log2(256)+1,Mp=Np(jp);function Np(e){let t=0;for(let n=0;n<e;n++)t+=(256>>n)*(256>>n)*4;return t}function Pp(e){let t=mt(e),n=256/t,r=0;for(;n<<r<e;)r++;return{size:e,scale:t,depth:r,grid:1<<r,cell:n}}var Fp=(e,t,n)=>e<<20|n<<10|t,Ip=e=>e>>>20,Lp=e=>e&1023,Rp=e=>e>>>10&1023,zp=(e,t)=>e.cell<<e.depth-t,Bp=(e,t)=>256/zp(e,t);function Vp(e,t){let n=zp(e,Ip(t)),r=Lp(t)*n,i=Rp(t)*n;return r>=e.size||i>=e.size?null:[r,i,Math.min(e.size,r+n),Math.min(e.size,i+n)]}var Hp=e=>Fp(Ip(e)-1,Lp(e)>>1,Rp(e)>>1);function Up(e){let t=Ip(e)+1,n=Lp(e)*2,r=Rp(e)*2;return[Fp(t,n,r),Fp(t,n+1,r),Fp(t,n,r+1),Fp(t,n+1,r+1)]}function Wp(e,t){for(let n=0;n<e.depth;n++)if(Bp(e,n)>=t)return n;return e.depth}function Gp(e,t,n){let r=Fp(0,0,0),i=0;for(;;){let a=new Map([[r,0]]);for(let n of t){let t=Math.max(0,Wp(e,n.css)-i),r=zp(e,t),o=Math.max(0,Math.floor(Math.max(0,n.x0)/r)),s=Math.max(0,Math.floor(Math.max(0,n.z0)/r)),c=Math.min(Math.ceil(e.size/r),Math.ceil(Math.min(e.size,n.x1)/r)),l=Math.min(Math.ceil(e.size/r),Math.ceil(Math.min(e.size,n.z1)/r)),u=(n.x0+n.x1)/2,d=(n.z0+n.z1)/2;for(let n=s;n<l;n++)for(let r=o;r<c;r++)for(let i=Fp(t,r,n);Ip(i)>0;i=Hp(i)){let t=Ip(i),n=zp(e,t),r=Lp(i)&-2,o=Rp(i)&-2;for(let i=0;i<4;i++){let s=r+(i&1),c=o+(i>>1);if(s*n>=e.size||c*n>=e.size)continue;let l=Fp(t,s,c),f=(s+.5)*n-u,p=(c+.5)*n-d,m=Math.sqrt(f*f+p*p),h=a.get(l);(h===void 0||m<h)&&a.set(l,m)}}}let o=[...a.keys()];if(o.length<=n||i>=e.depth)return o.sort((e,t)=>Ip(e)-Ip(t)||a.get(e)-a.get(t)||e-t);i++}}function Kp(e,t,n){let r=!1,i=(t,i,a)=>{let o=Ip(t),s=1<<e.depth-o,c=Lp(t)*s,l=Rp(t)*s;for(let t=l;t<Math.min(e.grid,l+s);t++)for(let l=c;l<Math.min(e.grid,c+s);l++){let s=(l+t*e.grid)*4,c=a?255:0,u=a?i:0,d=a?o:0;(n[s]!==u||n[s+1]!==d||n[s+3]!==c)&&(r=!0),n[s]=u,n[s+1]=d,n[s+2]=0,n[s+3]=c}},a=(n,r)=>{if(Ip(n)<e.depth){let r=Up(n).filter(t=>Vp(e,t)!==null),i=r.map(t);if(i.every(e=>e>=0)){r.forEach((e,t)=>a(e,i[t]));return}}i(n,r,!0)},o=Fp(0,0,0),s=t(o);return s<0?i(o,0,!1):a(o,s),r}var qp=class{at=new Map;used=new Map;free=[];clock=0;room=0;constructor(e){this.grow(e)}get capacity(){return this.room}grow(e){for(let t=e-1;t>=this.room;t--)this.free.push(t);this.room=Math.max(this.room,e)}get size(){return this.at.size}layerOf(e){return this.at.get(e)??-1}keys(){return this.at.keys()}touch(e){this.clock++;for(let t of e)this.at.has(t)&&this.used.set(t,this.clock)}take(e,t,n){let r=this.at.get(e);if(r!==void 0)return this.used.set(e,++this.clock),r;let i=this.free.pop();if(i===void 0){let e=-1,r=1/0;for(let[n,i]of this.used)i<r&&!t(n)&&(r=i,e=n);if(e<0)return-1;i=this.at.get(e),this.at.delete(e),this.used.delete(e),n?.(e)}return this.at.set(e,i),this.used.set(e,++this.clock),i}clear(){for(let e of this.at.values())this.free.push(e);this.at.clear(),this.used.clear()}};function Jp(e){for(let t=1;t<jp;t++){let n=256>>t,r=Np(t-1),i=Np(t),a=n*2;for(let t=0;t<n;t++)for(let o=0;o<n;o++){let s=r+(t*2*a+o*2)*4,c=s+a*4,l=i+(t*n+o)*4;for(let t=0;t<4;t++)e[l+t]=e[s+t]+e[s+4+t]+e[c+t]+e[c+4+t]+2>>2}}}function Yp(e,t,n,r){for(let i=0;i<128;i++)for(let a=0;a<128;a++){let o=(i*2*256+a*2)*4,s=o+1024,c=((r*128+i)*256+n*128+a)*4;for(let n=0;n<4;n++)t[c+n]=e[o+n]+e[o+4+n]+e[s+n]+e[s+4+n]+2>>2}}function Xp(){let e=null,t=null,n=null,r=new Map,i=new Map,a=new Map,o=[],s=new Set,c=0,l=[],u=[],d=[],f={painted:0,quick:0,halved:0,sent:0,paintMs:0,kept:0,keptMost:0},p=e=>i.get(e)??0,m=e=>{let t=r.get(e);return t!==void 0&&t.epoch===p(e)&&t.exact},h=t=>e!==null&&Vp(e,t)!==null,g=e=>Up(e).filter(h),_=()=>{if(!e)return;let t=e,n=t.size/2,r=t.size/2,i=o.filter(e=>Ip(e)===Math.max(...o.map(Ip)));if(i.length>0){let e=zp(t,Ip(i[0]));n=(Lp(i[0])+.5)*e,r=(Rp(i[0])+.5)*e}u=[],d=[];for(let e=t.depth;e>=0;e--){let n=1<<e;for(let r=0;r<n;r++)for(let i=0;i<n;i++)h(Fp(e,i,r))&&(e===t.depth?u:d).push(Fp(e,i,r))}let a=t.cell,s=e=>Math.hypot((Lp(e)+.5)*a-n,(Rp(e)+.5)*a-r);u.sort((e,t)=>s(e)-s(t))},v=(n,i)=>{let a=performance.now(),o=e,s=Vp(o,n),c=r.get(n)?.px??new Uint8ClampedArray(262144),l=Bp(o,Ip(n)),u=s[2]-s[0]===zp(o,Ip(n))&&s[3]-s[1]===zp(o,Ip(n))?c:void 0,d=rt(t,u,s,!0,l,i?1:1/0);for(;!d.step(1<<20););if(!u){let e=(s[2]-s[0])*l;for(let t=0;t<(s[3]-s[1])*l;t++)c.set(d.out.subarray(t*e*4,(t+1)*e*4),t*256*4)}r.set(n,{px:c,epoch:p(n),exact:!i}),f.paintMs+=performance.now()-a,i?f.quick++:f.painted++},y=e=>{let t=r.get(e)?.px??new Uint8ClampedArray(262144),n=Up(e);for(let e=0;e<4;e++){let i=r.get(n[e])?.px;i&&Yp(i,t,e&1,e>>1)}r.set(e,{px:t,epoch:p(e),exact:!0}),f.halved++},b=e=>r.get(e)?.px===null&&(s.has(e)||a.has(e))&&a.get(e)!==C(e),x=()=>{let t=0;for(let[n,i]of r)i.px&&Ip(n)===e.depth&&m(n)&&m(Hp(n))&&!w(n)&&(i.px=null),i.px&&t++;f.kept=t,f.keptMost=Math.max(f.keptMost,t)},S=(t,n)=>m(t)&&!b(t)?!1:Ip(t)===e.depth?(v(t,!1),!0):g(t).every(m)?(y(t),!0):n&&!r.has(t)?(v(t,!0),!0):!1,C=e=>{let t=r.get(e);return t.epoch*2+ +!!t.exact},w=e=>!!r.get(e)?.px&&(s.has(e)||a.has(e))&&a.get(e)!==C(e),T=e=>{let t=r.get(e),n=l.pop();n&&n.byteLength===Mp||(n=new ArrayBuffer(Mp));let i=new Uint8Array(n);return i.set(t.px),Jp(i),a.set(e,C(e)),c++,f.sent++,{key:e,epoch:t.epoch,exact:t.exact,buf:n}};return{counts:f,setWorld(o){if(!e||e.size!==o.size){e=Pp(o.size),r.clear(),i.clear(),a.clear(),t=ut(o,null),n=o,_();return}let s=n?it(n,o):[0,0,o.size,o.size];if(t=ut(o,t),n=o,!s)return;let[c,l,u,d]=s;for(let t=0;t<=e.depth;t++){let n=zp(e,t);for(let e=Math.floor(l/n);e<Math.ceil(d/n);e++)for(let r=Math.floor(c/n);r<Math.ceil(u/n);r++){let n=Fp(t,r,e);i.set(n,p(n)+1)}}},want(e){o=[...e],s=new Set(o),_()},drop(e){a.delete(e)},back(e){c=Math.max(0,c-1),e.byteLength===Mp&&l.length<8&&l.push(e)},pump(){let n=[];if(!e||!t)return{out:n,more:!1,wantedDone:!0};let i=Fp(0,0,0);r.has(i)||S(i,!0);let l=()=>{for(let e of o){if(c>=4)return;w(e)&&n.push(T(e))}for(let e of[...a.keys()]){if(c>=4)return;!s.has(e)&&w(e)&&n.push(T(e))}};l();let f=!1;for(let e of o)!f&&S(e,!0)&&(f=!0);if(!f)for(let e of d)!f&&S(e,!1)&&(f=!0);if(!f)for(let e of u)!f&&S(e,!1)&&(f=!0);l(),e.depth>0&&x();let p=o.every(t=>r.has(t)&&a.get(t)===C(t)&&(m(t)||Ip(t)<e.depth&&!g(t).every(m))),h=[...o,...a.keys()].some(e=>r.has(e)&&w(e));return{out:n,more:f||h&&c<4,wantedDone:p}}}}var Zp=`
precision highp float;
in vec2 vUv;
out vec4 oColor;
// (Tiles T4) The chart as image tiles (./tiles/image-tiles.ts): a layer of tTiles a tile, and tIndir, a texel a finest
// tile, the layer and depth of the finest tile held over it (alpha 0: none yet).
uniform highp sampler2DArray tTiles;
uniform highp sampler2D tIndir;
uniform float uSize;      // the world, columns a side
uniform float uCell;      // columns a finest tile
uniform float uGrid;      // finest tiles a side
uniform float uDepth;     // the finest depth
uniform vec3 uEye;
uniform vec3 uRight;      // camera right \u00d7 half width
uniform vec3 uUp;         // camera up \u00d7 half height
uniform vec3 uForward;
uniform float uAlpha;
uniform float uPersp;     // (Slice 08) 1: the eye is a point (EyePose.map), uRight and uUp its half widths one unit off
uniform vec3 uInk;
// The page's grade (the composite's): the land is graded as the 3D world's lit faces are.
uniform vec3 uTint;
uniform vec3 uLift;
uniform float uSat;
uniform float uChroma;
uniform float uContrast;
uniform float uGlow;
uniform float uCss;       // CSS pixels a world unit
uniform float uPaperAmt;
${ci}
uniform vec3 uMistCol;
uniform vec3 uLampCol;
${Bu}
${Wu}${br}const vec3 LUM = vec3(0.299, 0.587, 0.114);
float gHave = 0.0;
/** The chart at p (columns): its finest tile held there, sampled with p's own gradients (a tile's mips are its own). */
vec4 chartAt(vec2 p){
  vec2 q = clamp(p, vec2(0.0), vec2(uSize - 1e-3));
  vec4 e = floor(texelFetch(tIndir, ivec2(min(floor(q / uCell), vec2(uGrid - 1.0))), 0) * 255.0 + 0.5);
  gHave = step(0.5, e.w);
  float span = uCell * exp2(uDepth - e.y);
  vec2 uv = (q - floor(q / span) * span) / span;
  vec4 c = textureGrad(tTiles, vec3(uv, e.x), dFdx(p) / span, dFdy(p) / span);
  return c * gHave;
}
/** Cloud from straight above, 0 in shade to 1 in the sun: round heaps, each over the ones behind it. px: a pixel, in heaps. */
float puffs(vec2 q, float px){
  vec2 cell = floor(q);
  float all = 0.0, lit = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = cell + vec2(i, j);
    float a = h1(c + 3.7), r = 0.45 + 0.65 * h1(c + 19.1);
    vec2 d = (q - c - 0.5 - 0.7 * (vec2(a, h1(c + 41.3)) - 0.5)) / r;
    float up = r * (1.0 - dot(d, d)) + 0.1 * a;
    // (Look 09: heaps run into one another. The highest alone, each met the next in a crease, and the cloud read as crumpled paper.)
    float w = exp(7.0 * up);
    all += w;
    lit += w * (0.78 + 0.4 * dot(d, vec2(sin(uSunAz), cos(uSunAz))) - 0.3 * min(dot(d, d), 1.5));
  }
  return mix(lit / all, 0.62, smoothstep(0.08, 0.35, px));
}
vec3 grade(vec3 c){
  vec3 g = mix(vec3(dot(c, LUM)), c, uChroma);
  g *= pow(max(dot(g, LUM), 1e-3), uContrast - 1.0);
  g *= uTint;
  return mix(vec3(dot(g, LUM)), g, uSat) + uLift;
}
void main(){
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 over = uRight * ndc.x + uUp * ndc.y;
  vec3 p3 = uEye + over * (1.0 - uPersp), way = uForward + over * uPersp;
  vec3 hit = p3 + way * ((${c.toFixed(4)} - p3.y) / min(way.y, -1e-4));
  vec2 p = hit.xz;
  float px = 1.0 / max(uCss, 1e-3);   // columns a CSS pixel
  vec4 tm = chartAt(p);
  vec3 raw = tm.rgb;
  float open = 0.0;   // (Look 12b) the mist off a whirlpool she has found
  if (tm.a < ${lt.toFixed(2)}) raw = mapWhirl(raw, p, px, open);
  // The coast, inked as the 3D land's outline is: one even line about a pixel and a half wide at any zoom,
  // along the smoothed land's edge (alpha), wavering a little as a pen does.
  {
    float wob = (n2(p * 1.3 + 5.0) - 0.5) * 0.05 + (n2(p * 4.1) - 0.5) * 0.02;
    float cd = abs(tm.a - ${lt.toFixed(2)} - wob) / max(fwidth(tm.a), 1e-4);
    raw = mix(raw, uInk, (1.0 - smoothstep(0.45, 1.25, cd)) * 0.9);
  }
  // By night the land under the light stays readable: graded as the page is, but kept nearer its own colours.
  vec3 land = mix(grade(raw), raw * vec3(0.66, 0.7, 0.86), 0.6 * clamp(uGlow, 0.0, 1.0));

  // The mist, as the 3D view lays it (shaders/composite.ts, LIGHT_MIST): what no light reaches under one still
  // grey, seen land faintly through it, the lamplight warm where the light ends; past the edge, all mist.
  vec4 m = mistAt(p);
  // Sea 16f. The map draws explored sea in its own colours: no dark water (and no plum ring round a town) here.
  // The helm's dark water, wine and plum, lives in shaders/composite.ts and is left as it is.
  // (Sea 25) ... but water explored past lit water lies under a thin warm haze (SEEN_SEA.map), so her voyages are a
  // chart of their own on the map, lighter than the unexplored and plainly not lit water: seen, not hers.
  float hazed = seaShut();
  gSeaEdge = min(gSeaEdge, 0.0);
  gSeaPool = 0.0;
  float lit = m.r, seen = m.g;
  vec2 inner = min(p, uMistSize.x - p);
  seen *= smoothstep(0.5, 2.5, min(inner.x, inner.y));
  float night = clamp(uGlow, 0.0, 1.0);
  vec3 mc0 = uMistCol * uTint + uLift;
  float mott = n2(p * 0.045) * 0.55 + n2(p * 0.013 + 7.0) * 0.45;
  float fine = (n2(p * 0.19 + 3.0) - 0.5) * (1.0 - smoothstep(0.04, 0.12, px * 0.19));
  // The same warm cloud and the same banks as the 3D view's (mist.ts mistTone, mistCover).
  vec3 mc = mistTone(mott + 0.35 * fine);
  // By day an Empire's cloud is in its clear sky's light, white over soft blue, as it is from an eye (./shaders/day-sky.ts).
  // (Look 09) By night the same heaps in the night's tones, where a coarse noise stood as square blotches.
  if (seaOn() > 0.5) {
    vec2 bent = p + 9.0 * (vec2(n2(p * 0.05 + 11.0), n2(p * 0.05 + 23.0)) - 0.5);
    float k = 0.62 * puffs(bent / 52.0, px / 52.0) + 0.38 * puffs(bent / 19.0 + 7.3, px / 19.0);
    vec3 day = mix(mix(puffShade(), skyLow(), 0.35), mix(puffLit(), skyLow(), 0.15), clamp(k + 0.3 * (mott - 0.5), 0.0, 1.0));
    mc = mix(mistTone(0.5 + 1.1 * (k - 0.62)), day, 1.0 - night);
  }
  // Explored: the land and sea in their own colours, muted, under the same thin veil as the 3D view's, so the
  // map fills in as she sails; the unexplored under the whole mist. (The boat's lamp is not on the map.)
  vec3 under = mc;
  // (Explored water all but clear: her track plain on the map; the ships' live clearings are not drawn here.)
  float water = 1.0 - smoothstep(${lt.toFixed(2)} - 0.08, ${lt.toFixed(2)} + 0.02, tm.a);
  float fogged = (1.0 - lit) * max(mistCover(p, seen, night, water, 0.0), water * smoothstep(0.1, 0.9, seen) * hazed * ${ii.map.toFixed(2)} * (1.0 - gSeaKnown));
  fogged *= 1.0 - open;
  // (Tiles T4) No tile held there yet (the first moment): all mist.
  fogged = max(fogged, 1.0 - gHave);
  float rim = (1.0 - smoothstep(0.2, 2.6, gMistEdge)) * smoothstep(-0.3, 0.3, gMistEdge);
  under = mix(under, uLampCol * vec3(0.8, 0.74, 0.62), rim * rim * 0.32 * night);
  land = mix(land, vec3(dot(land, LUM)), 0.28 * (1.0 - water) * smoothstep(0.0, 0.25, fogged) * (1.0 - lit));
  vec3 col = mix(land, under, fogged);

  // The paper's tooth (as the page has it), its mottle on the ground in the mist so it slides with the map.
  vec2 fc = gl_FragCoord.xy;
  float speck = h1(floor(fc)) - 0.5;
  float mo = mix((n2(fc * 0.011) - 0.5) + 0.6 * (n2(fc * 0.032 + 5.0) - 0.5), (n2(p / px * 0.011) - 0.5) + 0.6 * (n2(p / px * 0.032 + 5.0) - 0.5), fogged);
  col += uPaperAmt * (speck * 0.05 + mo * 0.05) * mix(0.5, 1.0, fogged) * (0.4 + 0.6 * dot(uTint, vec3(0.3333)));
  oColor = vec4(col, uAlpha);
}
`,Qp=128,$p=32,em=4,tm=2,nm=1e3,rm=4e3;function im(e,t,n=!1){let r={...e,tTiles:{value:null},tIndir:{value:null},uSize:{value:1},uCell:{value:1},uGrid:{value:1},uDepth:{value:0},uEye:{value:new W},uRight:{value:new W},uUp:{value:new W},uForward:{value:new W(0,-1,0)},uPersp:{value:0},uAlpha:{value:0},uWhirls:{value:qn}},i=new Gn({glslVersion:on,vertexShader:ed,fragmentShader:Zr(Zp),uniforms:r,transparent:!0,depthTest:!1,depthWrite:!1}),a=new Cr;a.setAttribute(`position`,new Ln(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let o=new nr(a,i);o.frustumCulled=!1;let s=Lr().add(o),l=new Wn(-1,1,1,-1,0,1),u=null,d=new qp(n?$p:Qp),f=null,p=t?t.getContext():null,m=null,h=null,g=[],_=[],v=new Set,y=``,b=!0,x=!1,S={map:null,mapAt:-1/0,look:null,lookAt:-1/0},C={held:0,queued:0,uploads:0,uploadMax:0,firstMs:0,evicted:0,worker:null},w=Fp(0,0,0),T=null,E=null,D=(e,t)=>{if(T)T.postMessage(e,t??[]);else if(E){if(e.kind===`world`)E.setWorld(A);else if(e.kind===`want`)E.want(e.keys);else if(e.kind===`drop`)for(let t of e.keys)E.drop(t);else E.back(e.buf)}},O=e=>{for(let t of e.tiles)g.push(t);b=e.wantedDone,C.worker=e.counts},k=()=>{if(!(T||E)){if(typeof Worker==`function`)try{T=new Worker(new URL(`/empire/assets/worldmap.worker-COnPf6EO.js`,``+import.meta.url),{type:`module`}),T.onmessage=e=>O(e.data),T.onerror=()=>{T?.terminate(),T=null,E=Xp(),A&&E.setWorld(A),E.want(_);for(let e of d.keys())E.drop(e);d.clear(),x=!0};return}catch{T=null}E=Xp()}},A=null,j=e=>{u&&u.size===e||(u=Pp(e),d.clear(),g.length=0,y=``,r.uSize.value=e,r.uCell.value=u.cell,r.uGrid.value=u.grid,r.uDepth.value=u.depth,f?.dispose(),f=new qt(new Uint8Array(u.grid*u.grid*4),u.grid,u.grid,Dr,Or),f.minFilter=Hn,f.magFilter=Hn,f.generateMipmaps=!1,f.needsUpdate=!0,r.tIndir.value=f,x=!0)},M=()=>{if(m||!p||!t)return;let e=p.createTexture();m=e,t.state.bindTexture(p.TEXTURE_2D_ARRAY,e),p.texStorage3D(p.TEXTURE_2D_ARRAY,jp,p.RGBA8,256,256,d.capacity),p.texParameteri(p.TEXTURE_2D_ARRAY,p.TEXTURE_MIN_FILTER,p.LINEAR_MIPMAP_LINEAR),p.texParameteri(p.TEXTURE_2D_ARRAY,p.TEXTURE_MAG_FILTER,p.LINEAR),p.texParameteri(p.TEXTURE_2D_ARRAY,p.TEXTURE_WRAP_S,p.CLAMP_TO_EDGE),p.texParameteri(p.TEXTURE_2D_ARRAY,p.TEXTURE_WRAP_T,p.CLAMP_TO_EDGE);let n=p.getExtension(`EXT_texture_filter_anisotropic`);n&&p.texParameterf(p.TEXTURE_2D_ARRAY,n.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.capabilities.getMaxAnisotropy())),h=new cn(e)},N=(e,t)=>{M();let n=t.state;n.bindTexture(e.TEXTURE_2D_ARRAY,m),n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(e.UNPACK_ALIGNMENT,4),n.pixelStorei(e.UNPACK_ROW_LENGTH,0),n.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(e.UNPACK_SKIP_PIXELS,0),n.pixelStorei(e.UNPACK_SKIP_ROWS,0),n.pixelStorei(e.UNPACK_SKIP_IMAGES,0)},P=e=>{let n=m,i=h,a=d.capacity;if(d.grow(e),!n||!p||!t)return;m=null,M(),t.state.bindTexture(p.TEXTURE_2D_ARRAY,m);let o=p.getParameter(p.READ_FRAMEBUFFER_BINDING),s=p.createFramebuffer();p.bindFramebuffer(p.READ_FRAMEBUFFER,s);for(let e of d.keys()){let t=d.layerOf(e);if(!(t>=a))for(let e=0;e<jp;e++)p.framebufferTextureLayer(p.READ_FRAMEBUFFER,p.COLOR_ATTACHMENT0,n,e,t),p.copyTexSubImage3D(p.TEXTURE_2D_ARRAY,e,0,0,t,0,0,256>>e,256>>e)}p.bindFramebuffer(p.READ_FRAMEBUFFER,o),p.deleteFramebuffer(s),r.tTiles.value&&(r.tTiles.value=h),i?.dispose(),p.deleteTexture(n)},ee=0,F=e=>e===w||v.has(e),te=(e,n)=>{let r=u?d.take(e.key,F,e=>n.push(e)):-1;if(r<0)n.push(e.key);else if(p&&t){N(p,t);for(let t=0;t<jp;t++){let n=256>>t;p.texSubImage3D(p.TEXTURE_2D_ARRAY,t,0,0,r,n,n,1,p.RGBA,p.UNSIGNED_BYTE,new Uint8Array(e.buf,Np(t),n*n*4))}}r>=0&&(x=!0),C.uploads++,D({kind:`back`,buf:e.buf},[e.buf])},ne=()=>{let e=r.uEye.value,t=r.uRight.value,n=r.uUp.value,i=r.uForward.value,a=1/0,o=1/0,s=-1/0,l=-1/0;for(let u=0;u<4;u++){let d=u&1?1:-1,f=u&2?1:-1,p=t.x*d+n.x*f,m=t.y*d+n.y*f,h=t.z*d+n.z*f,g=r.uPersp.value,_=1-g,v=e.x+p*_,y=e.y+m*_,b=e.z+h*_,x=Math.min((c-y)/Math.min(i.y+m*g,-1e-4),g>0?4*(e.y-c):1/0),S=v+(i.x+p*g)*x,C=b+(i.z+h*g)*x;a=Math.min(a,S),o=Math.min(o,C),s=Math.max(s,S),l=Math.max(l,C)}return{x0:a,z0:o,x1:s,z1:l,css:r.uCss.value||1}},I=new Float64Array(11),re=e=>{if(!u)return;let t=[];if(S.map&&e-S.mapAt<nm&&t.push(S.map),S.look&&e-S.lookAt<rm&&t.push(S.look),t.length===0&&_.length>0)return;let n=y!==``&&I[0]===t.length;for(let e=0;e<t.length;e++){let r=t[e],i=1+e*5;(I[i]!==r.x0||I[i+1]!==r.z0||I[i+2]!==r.x1||I[i+3]!==r.z1||I[i+4]!==r.css)&&(n=!1),I[i]=r.x0,I[i+1]=r.z0,I[i+2]=r.x1,I[i+3]=r.z1,I[i+4]=r.css}if(I[0]=t.length,n)return;let r=Gp(u,t,120),i=r.join(`,`);i!==y&&(y=i,_=r,v=new Set(r),r.length+em>d.capacity&&d.capacity<Qp&&P(Math.min(Qp,Math.ceil((r.length+em)/$p)*$p)),d.touch(r),b=!1,D({kind:`want`,keys:r}))},ie=()=>{x&&u&&f&&(x=!1,Kp(u,e=>d.layerOf(e),f.image.data)&&(f.needsUpdate=!0),C.held=d.size,d.layerOf(w)>=0&&h&&(r.tTiles.value=h))},ae=!1,L=!1;return{scene:s,camera:l,uniforms:r,makeAhead(){return!p||!t||L||ee>=jp?!1:(N(p,t),p.texSubImage3D(p.TEXTURE_2D_ARRAY,jp-1-ee++,0,0,0,1,1,1,p.RGBA,p.UNSIGNED_BYTE,new Uint8Array(4)),!0)},restored(){ee=0,m=null,h=null,r.tTiles.value=null;let e=[...d.keys()];d.clear(),f&&(f.needsUpdate=!0),x=!0,(T||E)&&(D({kind:`drop`,keys:e}),b=!1,D({kind:`want`,keys:_}))},begin(e){k(),j(e.size);let t=A,n=t?.size===e.size&&t.height===e.height&&t.material===e.material&&t.shelf===e.shelf;A=e,D({kind:`world`,input:n?{size:e.size,cover:e.cover,tone:e.tone}:e}),re(performance.now()),b=!1},busy(){return!b||L&&(g.length>0||ae)},stepFor(e){let t=performance.now();if(!T&&E){let n=t+e;do{let e=E.pump();for(let t of e.out)g.push(t);if(b=e.wantedDone,C.worker=E.counts,!e.more)break}while(performance.now()<n)}re(t);let n=performance.now(),r=[],i=0;for(;L&&g.length>0&&i<tm;)te(g.shift(),r),i++;return r.length>0&&(C.evicted+=r.length,D({kind:`drop`,keys:r})),ae=i>0,i>0&&C.firstMs===0?C.firstMs=performance.now()-n:i>0&&(C.uploadMax=Math.max(C.uploadMax,performance.now()-n)),ie(),C.queued=g.length,g.length>0||!b},ready(){L=!0,S.map=ne(),S.mapAt=performance.now()},look(e){L=!0,S.look=e,S.lookAt=performance.now()},asked:()=>L,shows(){return r.tTiles.value!==null},stats(){return{...C}},dispose(){T?.terminate(),T=null,E=null,p&&m&&p.deleteTexture(m),m=null,h?.dispose(),f?.dispose(),i.dispose(),a.dispose()}}}var am=1024;function om(){let e=null,t=null,n=null,r=null,i=null,a=!1,o=0,s=null,l={eye:new W,right:new W,up:new W,forward:new W,persp:0},u=new K,d=(e,t,n)=>{e.uEye.value.copy(l.eye),e.uRight.value.copy(l.right),e.uUp.value.copy(l.up),e.uForward.value.copy(l.forward),e.uPersp.value=l.persp,e.uAlpha.value=t,e.uCss.value=n},f=()=>{r&&s&&(r.read&&s.deleteSync(r.read),r.frame&&s.deleteSync(r.frame)),r=null},p=e=>{let t=s.clientWaitSync(e,0,0);return t===s.WAIT_FAILED?null:t!==s.TIMEOUT_EXPIRED};return{ask(e,n){t={a:e,done:n}},begin(t){if(!r)return;if(s??=t.getContext(),!r.frame){r.frame=s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0);return}let a=p(r.read),o=p(r.frame);if(a===null||o===null)return f();if(!a||!o)return;let c=r;if(f(),e!==c.target||!n||!i)return;s.bindBuffer(s.PIXEL_PACK_BUFFER,i),s.getBufferSubData(s.PIXEL_PACK_BUFFER,0,n,0,c.px*c.px*4),s.bindBuffer(s.PIXEL_PACK_BUFFER,null);let l=new ImageData(new Uint8ClampedArray(n.buffer,n.byteOffset,c.px*c.px*4).slice(),c.px,c.px);typeof createImageBitmap==`function`&&createImageBitmap(l).then(e=>c.done({...c.a,px:c.px,bitmap:e,flipped:!1}),()=>void 0)},step(f,p,m=!1){if(!t||r||a)return;let h=p.uniforms,g=t.a.span/2;if(p.look({x0:t.a.x-g,z0:t.a.z-g,x1:t.a.x+g,z1:t.a.z+g,css:Math.max(t.a.css,t.a.px/Math.max(1,t.a.span))}),!p.shows())return;let{a:_,done:v}=t;t=null,s??=f.getContext();let y=Math.max(16,Math.min(am,Math.round(_.px)));e&&e.width===y||(e?.dispose(),e=new ir(y,y,{depthBuffer:!1,stencilBuffer:!1,generateMipmaps:!1}),n=new Uint8Array(y*y*4));let b=h.uEye.value,x=h.uRight.value,S=h.uUp.value,C=h.uForward.value;l.eye.copy(b),l.right.copy(x),l.up.copy(S),l.forward.copy(C);let w=h.uAlpha.value,T=h.uCss.value,E=_.span/2;b.set(_.x,c+40,_.z),x.set(E,0,0),S.set(0,0,E),C.set(0,-1,0),l.persp=h.uPersp.value,h.uPersp.value=0,h.uAlpha.value=1,h.uCss.value=_.css;let D=f.getRenderTarget(),O=f.domElement;if(m&&typeof createImageBitmap==`function`&&O.width>=y&&O.height>=y){let e=f.getPixelRatio();f.getViewport(u),f.setRenderTarget(null),f.setViewport(0,0,y/e,y/e),f.render(p.scene,p.camera),f.setViewport(u),f.setRenderTarget(D),a=!0,createImageBitmap(O,0,O.height-y,y,y).then(e=>{a=!1,v({..._,px:y,bitmap:e,flipped:!0})},()=>{a=!1}),d(h,w,T);return}f.setRenderTarget(e),f.clear(!0,!1,!1),f.render(p.scene,p.camera);let k=y*y*4;i??=s.createBuffer(),s.bindBuffer(s.PIXEL_PACK_BUFFER,i),o!==k&&(s.bufferData(s.PIXEL_PACK_BUFFER,k,s.STREAM_READ),o=k),s.readPixels(0,0,y,y,s.RGBA,s.UNSIGNED_BYTE,0),s.bindBuffer(s.PIXEL_PACK_BUFFER,null),r={a:_,done:v,px:y,target:e,read:s.fenceSync(s.SYNC_GPU_COMMANDS_COMPLETE,0),frame:null},f.setRenderTarget(D),d(h,w,T)},dispose(){f(),i&&s&&s.deleteBuffer(i),i=null,o=0,e?.dispose(),e=null,t=null}}}var sm=4096;function cm(t,n){let r=new WeakMap,i=null,o=new Uint8Array(t*t),s=new Uint8Array(t*t),c=[];function*l(r){for(let e of c)o[e]=s[e]=0;c.length=0;let i=(n,r)=>{let i=a(n),s=e(n);if(i<0||s<0||i>=t||s>=t)return-1;let l=i+s*t;return o[l]===0&&c.push(l),ft(o,l,r)?l:-1},l=0;for(let e of r.world.floors.keys())i(e,ct(r.world.floors.get(e))),++l%sm===0&&(yield);for(let t of r.kinds.keys()){let o=r.kinds.get(t);if(o===`tree`||n&&o===`arch`&&n(a(t),e(t),r.world.blocks.get(t)?.color))i(t,dt.tree);else if(st.has(o)){let e=i(t,dt.roof);e>=0&&(s[e]=at(t,r.structureAt.get(t)))}++l%sm===0&&(yield)}let u=Int32Array.from(c);return{at:u,cover:Uint8Array.from(u,e=>o[e]),tone:Uint8Array.from(u,e=>s[e])}}return{*steps(e){let n=new Set(k(e));for(let e of n)r.has(e)||(r.set(e,yield*l(e)),yield);let a=i?{cover:i.made.cover.slice(),tone:i.made.tone.slice()}:{cover:new Uint8Array(t*t),tone:new Uint8Array(t*t)};for(let e of i?.parts??[])if(!n.has(e))for(let t of r.get(e).at)a.cover[t]=a.tone[t]=0;for(let e of n){if(i?.parts.has(e))continue;let t=r.get(e);for(let e=0;e<t.at.length;e++)a.cover[t.at[e]]=t.cover[e],a.tone[t.at[e]]=t.tone[e]}return i={parts:n,made:a},a}}}var lm={az:5.44,el:.42},um=5600,dm=120,fm=7,pm=128,mm=e=>()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296};function*hm(e){let t=mm(e*7919+17),n=[],r=2+Math.floor(t()*2),i=Array.from({length:r},(e,n)=>({x:(n+.5)/r*1.3-.65+(t()-.5)*.3,h:.35+.5*t()}));i[Math.floor(t()*r)].h=.85;let a=e=>Math.max(.16,...i.map(t=>t.h*Math.exp(-(((e-t.x)/.34)**2))));for(let e=0;e<9;e++){let r=e/8*1.7-.85;n.push([r,.1,(t()-.5)*.35,.24+.12*t()])}for(let e=0;e<22;e++){let e=t()*1.4-.7,r=Math.sqrt(t())*a(e)*.85;n.push([e,r,(t()-.5)*.6*(1-r/.9*.55),(.17+.12*t())*(1.15-r/.9*.4)])}for(let e=0;e<46;e++){let e=t()*1.7-.85,r=t()*Math.PI,i=a(e);n.push([e,.08+Math.sin(r)*i*(.8+.12*t()),Math.cos(r)*(.26+.16*i),.09+.085*t()])}let o=(e,t,r)=>{let i=0;for(let a of n){let n=1-((e-a[0])**2+((t-a[1])*1.1)**2+(r-a[2])**2)/(a[3]*a[3]*1.55);n>0&&(i+=n*n)}return i-.2-Math.max(0,.06-t)*9},s=.066,c=[-38*s*.5,-.17,-25*s*.5],l=(e,t,n)=>e+38*(t+20*n),u=new Float32Array(19e3);for(let e=0;e<25;e++){yield;for(let t=0;t<20;t++)for(let n=0;n<38;n++)n===0&&t===10&&(yield),u[l(n,t,e)]=o(c[0]+n*s,c[1]+t*s,c[2]+e*s)}let d=new Map,f=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];for(let e=0;e<24;e++)for(let t=0;t<19;t++)for(let n=0;n<37;n++){n===0&&t%5==0&&(yield);let r=0,i=0,a=0,o=0;for(let s=0;s<8;s++)for(let c of[1,2,4]){if(s&c)continue;let d=f[s],p=f[s|c],m=u[l(n+d[0],t+d[1],e+d[2])],h=u[l(n+p[0],t+p[1],e+p[2])];if(m>0==h>0)continue;let g=m/(m-h);r++,i+=d[0]+(p[0]-d[0])*g,a+=d[1]+(p[1]-d[1])*g,o+=d[2]+(p[2]-d[2])*g}r&&d.set(l(n,t,e),[c[0]+(n+i/r)*s,c[1]+(t+a/r)*s,c[2]+(e+o/r)*s])}let p=[Math.sin(lm.az)*Math.cos(lm.el),Math.sin(lm.el),Math.cos(lm.az)*Math.cos(lm.el)],m=[],h=[],g=(e,t,n,r)=>{let i=[n[0]-e[0],n[1]-e[1],n[2]-e[2]],a=[r[0]-t[0],r[1]-t[1],r[2]-t[2]],s=[i[1]*a[2]-i[2]*a[1],i[2]*a[0]-i[0]*a[2],i[0]*a[1]-i[1]*a[0]],c=Math.hypot(s[0],s[1],s[2]);if(c<1e-7)return;s=s.map(e=>e/c);let l=[0,1,2].map(i=>(e[i]+t[i]+n[i]+r[i])/4+s[i]*.03),u=0;for(let e=1;e<=9;e++)u+=Math.max(0,o(l[0]+p[0]*e*.07,l[1]+p[1]*e*.07,l[2]+p[2]*e*.07));let d=s[0]*p[0]+s[1]*p[1]+s[2]*p[2],f=Math.exp(-.42*u)*Math.max(0,.3+.7*d)+.1*(.5+.5*s[1]),g=0;for(let e=0;e<14;e++){let t=e*2.399963,n=(e+.5)/14,r=Math.sqrt(1-n*n),i=[Math.cos(t)*r,Math.sin(t)*r,2*n-1],a=i[0]*s[0]+i[1]*s[1]+i[2]*s[2],c=a<0?-1:1;for(let e of[.08,.2])g+=Math.min(1,Math.max(0,o(l[0]+c*i[0]*e,l[1]+c*i[1]*e,l[2]+c*i[2]*e)*1.6))*Math.abs(a)}let _=Math.exp(-.16*g)*(.5+.5*Math.min(1,Math.max(0,l[1])/.45))*(.82+.18*s[1]);m.push(...e,...t,...n,...e,...n,...r);for(let e=0;e<6;e++)h.push(Math.min(1,f),_)};for(let e=1;e<24;e++)for(let t=1;t<19;t++)for(let n=1;n<37;n++){n===1&&(yield);let r=u[l(n,t,e)]>0,i=(e,t,n,i,a)=>{if(r===e)return;let o=d.get(t),s=d.get(n),c=d.get(i),l=d.get(a);o&&s&&c&&l&&(r?g(o,s,c,l):g(o,l,c,s))};i(u[l(n+1,t,e)]>0,l(n,t-1,e-1),l(n,t,e-1),l(n,t,e),l(n,t-1,e)),i(u[l(n,t+1,e)]>0,l(n-1,t,e-1),l(n-1,t,e),l(n,t,e),l(n,t,e-1)),i(u[l(n,t,e+1)]>0,l(n-1,t-1,e),l(n,t-1,e),l(n,t,e),l(n-1,t,e))}return{position:new Float32Array(m),lit:new Float32Array(h)}}var gm=`
in vec3 position;
in vec2 lit;
in vec4 place;    // x, z in the field; how wide; how tall for that
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec2 uDrift;
flat out vec2 vLit;
out float vFar;
void main(){
  vec2 rel = mod(place.xy + uDrift - uEye.xz + ${(um/2).toFixed(1)}, ${um.toFixed(1)}) - ${(um/2).toFixed(1)};
  float d = length(rel);
  // (Look 09) A heap is made to be seen from off: right overhead one facet of it filled a quarter of the sky, a blue pane with
  // a ruled edge. As she comes under one it thins away to nothing, and grows again behind her.
  float wide = place.z * smoothstep(0.8, 2.3, d / place.z);
  vec3 at = vec3(rel.x, ${pm.toFixed(1)} + max(uEye.y - 40.0, 0.0) + place.z * 0.12 * (place.w - 1.0), rel.y) + position * vec3(wide, wide * place.w, wide);
  vLit = lit;
  vFar = max(1.0 - exp(-pow(d / 1500.0, 1.4)), smoothstep(2000.0, 2700.0, d));
  gl_Position = projectionMatrix * viewMatrix * vec4(at + uEye * vec3(1.0, 0.0, 1.0), 1.0);
}`,_m=`
precision highp float;
flat in vec2 vLit;
in float vFar;
out vec4 outColor;
void main(){ outColor = vec4(vLit, vFar, 1.0); }`;function vm(e){let t=new ir(4,4,{type:Or,format:Dr,minFilter:In,magFilter:In,generateMipmaps:!1,depthBuffer:!0,stencilBuffer:!1,colorSpace:``}),n={uEye:{value:new W},uDrift:{value:new $t}},r=new Gn({glslVersion:on,vertexShader:gm,fragmentShader:_m,uniforms:n,side:2}),i=new Un;i.matrixWorldAutoUpdate=!1;let a=new Yn;a.matrixAutoUpdate=!1;let o=new Zt,s=new Zt(0),c=mm(41),l=Math.ceil(Math.sqrt(dm)),u=Array.from({length:fm},()=>[]);for(let e=0;e<l*l;e++){let t=c();c()<.16||u[Math.floor(c()*fm)].push((e%l+.15+.7*c())*(um/l),(Math.floor(e/l)+.15+.7*c())*(um/l),70+150*t*t+40*c(),.75+.55*c())}let d=0,f=null;return{texture:t.texture,ahead:e=>{for(;d<fm&&performance.now()<e;){let e=(f??=hm(d+1)).next();if(e.done){let{position:t,lit:n}=e.value,a=new dn,o=u[d];a.setAttribute(`position`,new Ln(t,3)),a.setAttribute(`lit`,new Ln(n,2)),a.setAttribute(`place`,new an(new Float32Array(o),4)),a.instanceCount=o.length/4;let s=new nr(a,r);s.frustumCulled=!1,i.add(s),d++,f=null}}},draw(r,c,l,u){(t.width!==c||t.height!==l)&&t.setSize(c,l),a.fov=r.fov,a.aspect=r.aspect,a.near=20,a.far=6e3,a.updateProjectionMatrix(),a.matrix.copy(r.matrixWorld),a.matrixWorld.copy(r.matrixWorld),a.matrixWorldInverse.copy(r.matrixWorldInverse),a.matrixWorldAutoUpdate=!1,n.uEye.value.setFromMatrixPosition(r.matrixWorld),n.uDrift.value.set(u*1.6,u*.7);let d=e.getRenderTarget(),f=e.getClearAlpha();e.getClearColor(o),e.setRenderTarget(t),e.setClearColor(s,0),e.clear(!0,!0,!1),e.render(i,a),e.setClearColor(o,f),e.setRenderTarget(d)},dispose(){t.dispose(),r.dispose();for(let e of i.children)e.geometry.dispose()}}}var ym=512,bm=250,xm=320,Sm=8,Cm={gone:3.2,full:11,half:52},wm={comes:.6,stays:40,goes:6},Tm=[1.15,.5],Em=e=>()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296},Dm=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},Om=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],km=Math.hypot(...Tm),Am=[Tm[0]/km,Tm[1]/km];function jm(e,t,n,r,i,a){let o=i?a??17+10*e():8+11*e(),s=i?9+Math.floor(e()*4):3+Math.floor(e()*3),c=[];for(let t=0;t<s;t++){let n=(e()*2-1)*(i?.85:.9),r=(e()*2-1)*(i?.55:.4),a=Math.abs(n),l=!i||t>=s-3,u=o*(l?.5+.35*e():.72-.25*a+.15*e()),d=l?(e()-.4)*.35:(e()-.35)*.4*(1-a*.5);c.push({x:(Am[0]*n-Am[1]*r)*o,z:(Am[1]*n+Am[0]*r)*o,y:o*d,up:i?Math.min(1,Math.max(0,.42+d*1.7)):.72,w:u,tall:l?.42+.2*e():.72+.14*e(),tile:l?3+Math.floor(e()*5):Math.floor(e()*3),flip:e()<.5?-1:1})}return{x:t,y:n,z:r,body:i,r:o,high:o*.36,born:e(),slow:70+70*e(),cards:c}}function Mm(){let e=Em(733),t=[];for(let n=0;n<49;n++){let r=n%3==1,i=e()<.12,a=jm(e,(n%7+.15+.7*e())*(ym/7),r?21+13*e():13+26*e()**1.3,(Math.floor(n/7)+.15+.7*e())*(ym/7),r);(!i||r)&&t.push(a)}return t}var Nm=`
float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n1(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`,Pm=`
uniform sampler2D tGrain;
float n2(vec2 p){ return texture(tGrain, p / 32.0).x; }`,Fm=`
precision highp float;
in vec2 vUv;
uniform float uTile;
out vec4 oColor;
${Nm}
float fbm(vec3 p){ return 0.54 * n1(p) + 0.29 * n1(p * 2.13 + 7.0) + 0.17 * n1(p * 4.37 + 3.0); }
float dens(vec3 p){
  float s = uTile * 17.31 + 4.0;
  vec3 warp = vec3(fbm(p * 1.7 + s), fbm(p * 1.7 + s + 31.0), fbm(p * 1.7 + s + 57.0)) - 0.5;
  float d;
  if (uTile < 2.5) {
    vec3 q = p + warp * vec3(0.5, 0.42, 0.4);
    d = 0.0;
    for (int i = 0; i < 6; i++) {
      float f = float(i), a = h1(vec3(f, s, 1.0)), b = h1(vec3(f, s, 2.0));
      vec3 c = vec3((f / 5.0 - 0.5) * 1.1, -0.3 + 0.62 * (0.35 + 0.65 * a) * (1.0 - abs(f / 5.0 - 0.5) * 1.5), (b - 0.5) * 0.4);
      vec3 e = (q - c) / (0.3 + 0.15 * b);
      d = max(d, 1.0 - dot(e, e));
    }
    // (Its foot is flatter, its edges combed out along the wind.)
    d -= smoothstep(-0.25, -0.55, q.y) * 0.8;
    d -= 1.25 * fbm(vec3(p.x * 3.0, p.y * 4.4, p.z * 3.6) + s) * (0.6 + 0.75 * abs(p.x)) - 0.36;
  } else {
    vec3 q = p + warp * vec3(0.3, 0.5, 0.3);
    float bow = 0.2 * sin(q.x * (1.6 + h1(vec3(s))) + s), wide = 0.46 * (1.0 - q.x * q.x * 1.1);
    d = 1.0 - length(vec2(q.y - bow, q.z * 0.8)) / max(wide, 0.02);
    // (Long threads.)
    d -= 1.15 * fbm(vec3(p.x * 2.1 + s, (p.y - bow) * 8.0, p.z * 3.4)) * (0.7 + 0.5 * abs(p.x)) - 0.14;
    d *= 0.55;
  }
  float edge = max(max(abs(p.x), abs(p.y)), abs(p.z));
  return clamp(d, 0.0, 1.0) * (1.0 - smoothstep(0.78, 0.97, edge));
}
void main(){
  vec2 q = vUv * 2.0 - 1.0;
  const int N = 30;
  float through = 1.0, light = 0.0, thick = 0.0;
  for (int i = 0; i < N; i++) {
    vec3 p = vec3(q, 1.0 - (float(i) + 0.5) * 2.0 / float(N));
    float d = dens(p);
    if (d < 0.004) continue;
    float above = 0.0;
    for (int k = 1; k <= 4; k++) above += dens(p + vec3(0.03, 0.13, 0.06) * float(k));
    float a = 1.0 - exp(-d * (uTile < 2.5 ? 0.75 : 0.42));
    light += through * a * exp(-above * 1.15);
    thick += d;
    through *= 1.0 - a;
    if (through < 0.02) break;
  }
  float a = 1.0 - through;
  oColor = vec4(a > 0.001 ? light / a : 0.0, 1.0 - exp(-thick * 0.22), 0.0, a);
}`,Im=`
uniform vec2 uCanvas;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uDepthRange;
uniform sampler2D tDepth;
uniform sampler2D tId;
// (Nothing drawn: its depth is the farthest there is.)
float wallAt(ivec2 at){
  float d = texelFetch(tDepth, at * textureSize(tDepth, 0) / ivec2(uCanvas), 0).x;
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}
// How far off, straight ahead, what is drawn at a place on the page is; very far where nothing is.
float farAt(vec2 uv){
  vec4 id = texture(tId, uv);
  if (id.z + id.w < 0.002) return 1e5;
  float d = texture(tDepth, uv).x;
#ifdef REVZ
  return uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  return uNear + d * uDepthRange;
#endif
}`,Lm=`
uniform vec3 uLit;
uniform vec3 uShade;
uniform vec3 uDeep;
uniform vec3 uSunCol;
uniform vec3 uHaze;
uniform vec3 uGold;`,Rm=`
precision highp float;
in vec3 position;
in vec4 aAt;      // its middle; half its width
in vec4 aHow;     // its height for that, its shape, mirrored (less than 0) and 1 to 2: how high in its cloud, how much of it
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uUp;
uniform vec3 uSunTo;
out vec2 vTile;
out vec2 vIn;
flat out float vMuch;
flat out float vGold;
flat out float vSide;
flat out float vShred;
out float vHigh;
out vec3 vGrain;
out float vLin;
out vec2 vPage;
void main(){
#ifdef PERSP
  vec3 to = aAt.xyz - uEye;
  float d = max(length(to), 1e-3);
  to /= d;
#else
  vec3 to = uForward;
#endif
  // (It faces the eye and stays upright, but where one looks straight up or down at it.)
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), normalize(uUp), smoothstep(0.82, 0.97, abs(to.y))));
  vec3 side = normalize(cross(to, up)), over = cross(side, to);
  vec3 p = aAt.xyz + side * position.x * aAt.w + over * position.y * aAt.w * aHow.x;
  vIn = position.xy;
  vec2 q = vec2(position.x * sign(aHow.z), position.y) * 0.496 + 0.5;
  vTile = (vec2(mod(aHow.y, 4.0), floor(aHow.y / 4.0)) + q) / vec2(4.0, 2.0);
  vShred = step(2.5, aHow.y);
  vHigh = abs(aHow.z) - 1.0 + 0.3 * position.y;
  vGrain = vec3(position.xy * vec2(1.0, aHow.x) * aAt.w * 0.32, aHow.y * 3.7 + aAt.w);
  // (2 more: one that lifts her plane.)
  vGold = step(1.5, aHow.w);
  vMuch = aHow.w - 2.0 * vGold;
  vSide = dot(side, uSunTo);
  vLin = dot(p - uEye, uForward);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  vPage = gl_Position.xy / gl_Position.w;
}`,zm=`
precision highp float;
in vec2 vTile;
in vec2 vIn;
flat in float vMuch;
flat in float vGold;
flat in float vSide;
flat in float vShred;
in float vHigh;
in vec3 vGrain;
in float vLin;
in vec2 vPage;
uniform sampler2D tShapes;
uniform float uFar;
uniform float uSoft;
uniform float uTooth;
${Lm}
${Im}
${Pm}
float tooth(vec2 p){ p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
out vec4 oColor;
void main(){
#ifdef PERSP
  // (Before the eye itself there is the white instead.)
  if (vLin < ${Cm.gone.toFixed(1)}) discard;
#endif
  vec4 c = texture(tShapes, vTile);
  if (c.a < 0.004) discard;
  // (Near by, small round heads and torn edges the shapes are too coarse to hold; far off they are left out.)
  float fine = smoothstep(9.0, 20.0, vLin) * (1.0 - smoothstep(60.0, 150.0, vLin));
  float curl = fine > 0.0 ? (n2(vGrain.xy + vGrain.z * 5.3) * 0.62 + n2(vGrain.xy * 2.7 + vGrain.z * 3.1) * 0.38 - 0.5) * fine : 0.0;
  c.a = clamp(c.a + curl * 1.1 * (1.0 - abs(2.0 * c.a - 1.0)) * mix(1.0, 0.6, vShred), 0.0, 1.0);
  // (Growing or thinning, it comes and goes from its edges in.)
  // (A shred is never more than a veil; one with body closes toward its middle.)
  float gone = 0.62 * (1.0 - vMuch), a = mix(smoothstep(gone + 0.1, gone + 0.42, c.a), 0.8 * smoothstep(gone * 0.7, gone * 0.7 + 1.0, c.a), vShred) * smoothstep(0.0, 0.25, vMuch);
#ifndef PERSP
  a *= smoothstep(0.8, 1.02, max(abs(vPage.x), abs(vPage.y)));
#endif
  // (Flat at its foot, as they are.)
  a *= mix(smoothstep(-0.2, -0.08, vHigh + curl * 0.12), 1.0, vShred);
  if (a < 0.01) discard;
  float room = wallAt(ivec2(gl_FragCoord.xy)) - vLin;
  a *= smoothstep(0.0, uSoft, room);
#ifdef PERSP
  a *= smoothstep(${Cm.gone.toFixed(1)}, ${Cm.full.toFixed(1)}, vLin);
#endif
  if (a < 0.01) discard;
  // Its light, in soft steps as the far ones' facets are: lit above and toward the sun, blue where the sky alone lights it.
  // (Told over the whole cloud: its crown lit, its foot in shade, whichever card it is.)
  float l = c.r * 0.5 + 0.52 * clamp(vHigh, 0.0, 1.0) + 0.14 * vSide * vIn.x + curl * 0.3;
  vec3 col = mix(uDeep, uShade, smoothstep(0.2, 0.27, l));
  col = mix(col, mix(uShade, uLit, 0.62), smoothstep(0.38, 0.45, l));
  col = mix(col, uLit, smoothstep(0.57, 0.65, l));
  // (Thin, the light comes through it.)
  col = mix(col, uSunCol, 0.4 * (1.0 - smoothstep(0.1, 0.45, c.g)));
  col = mix(col, uHaze, 0.55 * smoothstep(70.0, uFar, vLin));
  // (Fighting 48: it lifts her. Gold from below, as if the sun stood under it; its crown stays white.)
  if (vGold > 0.5) {
    // (Near by it pales: among them the page is a cloud's white, not a sandstorm.)
    float low = 1.0 - smoothstep(0.22, 0.66, vHigh + curl * 0.25), off = mix(0.2, 1.0, smoothstep(16.0, 46.0, vLin));
    col = mix(col, uGold, 0.8 * low * off);
    col = mix(col, uGold * 1.12, 0.22 * (1.0 - low) * off * (1.0 - smoothstep(0.1, 0.5, c.g)));
  }
  // (The page's own tooth.)
  col *= 1.0 + 0.045 * (tooth(floor(gl_FragCoord.xy * uTooth)) - 0.5);
  a *= 0.94;
  oColor = vec4(col * a, a);
}`,Bm=`
precision highp float;
in vec2 vUv;
uniform vec4 uIn;         // how deep in one; how fast; its clock; -
uniform vec2 uAhead;      // where on the page it flies to
${Lm}
${Im}
${Pm}
out vec4 oColor;
void main(){
  float far = farAt(vUv);
  // (What is near still shows: the missile, a wing.)
  vec2 q = (vUv * 2.0 - 1.0 - uAhead) * vec2(uCanvas.x / uCanvas.y, 1.0);
  float r = length(q), t = uIn.z;
  float soft = n2(q * 1.6 - uAhead * t + vec2(t * 0.5, t * 0.3)) * 0.6 + n2(q * 3.9 + vec2(4.0 - t * 0.9, t * 0.7)) * 0.4;
  float a = atan(q.y, q.x) / 6.2831853 * 32.0, lr = log(r + 0.05);
  float streak = uIn.y < 0.01 ? 0.0 : n2(vec2(a * 3.0, lr * 1.3 - t * 5.0)) * n2(vec2(a * 6.0, lr * 2.0 - t * 8.0 + 9.0));
  streak = smoothstep(0.3, 0.52, streak) * uIn.y * smoothstep(0.08, 0.5, r);
  float k = uIn.x * (1.0 - exp(-far * mix(0.09, 0.2, uIn.x)));
  k *= mix(0.72 + 0.4 * soft, 1.0, uIn.x * uIn.x);
  vec3 col = mix(mix(uShade, uLit, 0.55), uLit, smoothstep(0.3, 0.7, soft + 0.25 * vUv.y));
  // (Of the cloud's own light, and softer the less of it there is: by night hardly more than a breath.)
  streak *= mix(0.3, 1.0, smoothstep(0.4, 1.0, uLit.r));
  col = mix(col, min(uLit * 1.25, vec3(1.0)), streak * 0.75);
  k = clamp(max(k, streak * 0.55 * uIn.x) , 0.0, 0.96);
  if (k < 0.004) discard;
  oColor = vec4(col * k, k);
}`,Vm=`
precision highp float;
in vec2 vUv;
uniform sampler2D tField;
uniform vec4 uField;      // how far the wind has carried it, how strong, where the sun throws them for each unit down (x)
uniform vec2 uThrow;
uniform sampler2D tMist;   // the mist's field: r how far the light's edge is, g what is explored (./mist.ts)
uniform vec2 uMistSize;
${Im}
out vec4 oColor;
void main(){
  float z = farAt(vUv);
  if (z > 9e4) discard;
  vec2 ndc = vUv * 2.0 - 1.0;
#ifdef PERSP
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z;
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * z;
#endif
  vec2 at = p.xz - uThrow * max(24.0 - p.y, 0.0);
  float k = texture(tField, (at - uField.xy) / ${ym.toFixed(1)}).x;
  k = (0.6 * smoothstep(0.1, 0.36, k) + 0.4 * smoothstep(0.36, 0.66, k)) * uField.z;
#ifdef PERSP
  // (As far off as it looks: a narrow lens stands far back, see skyAway in ./shaders/composite.ts.)
  k *= 1.0 - smoothstep(160.0, 420.0, z * min(1.0, length(uUp) / 0.36));
#endif
  // (Look 09) On open land and water only: over whole cloud it lay as a dark patch, cut square where the sea's sheet ends.
  vec4 m = texture(tMist, clamp(p.xz * uMistSize.y, 0.0, 1.0));
  k *= max(1.0 - smoothstep(0.0, 2.5, (m.r * 255.0 - 128.0) / ${16 .toFixed(1)}), smoothstep(0.1, 0.8, m.g));
  if (k < 0.004) discard;
  // (Laid on as a wash: what it falls on, times a blue.)
  oColor = vec4(mix(vec3(1.0), vec3(0.66, 0.74, 0.90), k), 1.0);
}`,Hm=`
precision highp float;
in vec2 vUv;
uniform sampler2D tHalf;
out vec4 oColor;
void main(){
  oColor = texture(tHalf, vUv);
  if (oColor.a < 0.003) discard;
}`;function Um(e){let t=Mm(),n=new Map,r=new ir(1024,512,{type:Or,format:Dr,minFilter:xn,magFilter:In,generateMipmaps:!0,depthBuffer:!1,stencilBuffer:!1,colorSpace:``}),i=0,a=null,o=new Uint8Array(65536);{let e=Em(87),n=Array.from({length:24},()=>[e()*6.3,2+Math.floor(e()*5),e()]),r=new Float32Array(65536),i=256/ym;t.forEach((e,t)=>e.cards.forEach((a,o)=>{let s=(e.x+a.x)*i,c=(e.z+a.z)*i,l=a.w*i*.95,u=l*(e.body?.66:.36),d=n[(t*5+o)%n.length];for(let t=Math.floor(c-l);t<=c+l;t++)for(let n=Math.floor(s-l);n<=s+l;n++){let i=n+.5-s,a=t+.5-c,o=(i*Am[0]+a*Am[1])/l,f=(a*Am[0]-i*Am[1])/u,p=Math.hypot(o,f)*(1+.22*Math.sin(Math.atan2(f,o)*d[1]+d[0]));p<1&&(r[(t%256+256)%256*256+(n%256+256)%256]+=(1-p*p)*(e.body?.5:.62))}})),r.forEach((e,t)=>o[t]=255*Math.min(1,e))}let s=new qt(o,256,256,vr);s.wrapS=s.wrapT=hr,s.minFilter=s.magFilter=In,s.unpackAlignment=1,s.needsUpdate=!0;let c=new Uint8Array(65536);{let e=Em(411),t=Float32Array.from({length:1024},()=>e()),n=(e,n)=>t[(n&31)*32+(e&31)];for(let e=0;e<256;e++)for(let t=0;t<256;t++){let r=t>>3,i=e>>3,a=Dm(0,8,t&7),o=Dm(0,8,e&7),s=(n(r,i)*(1-a)+n(r+1,i)*a)*(1-o)+(n(r,i+1)*(1-a)+n(r+1,i+1)*a)*o;c[e*256+t]=255*(.5+(s-.5)*.88)}}let l=new qt(c,256,256,vr);l.wrapS=l.wrapT=hr,l.minFilter=l.magFilter=In,l.needsUpdate=!0;let u=()=>({value:new W}),d={tShapes:{value:r.texture},tField:{value:s},tGrain:{value:l},uTile:{value:0},uCanvas:{value:new $t(1,1)},uFar:{value:bm},uSoft:{value:5},uTooth:{value:.5},tHalf:{value:null},uLit:u(),uShade:u(),uDeep:u(),uSunCol:u(),uHaze:u(),uGold:u(),uSunTo:{value:new W(Math.sin(lm.az),0,Math.cos(lm.az))},uIn:{value:new K},uAhead:{value:new $t},uField:{value:new K},uThrow:{value:new $t(-Math.sin(lm.az),-Math.cos(lm.az)).multiplyScalar(.8)}};for(let t of[`uEye`,`uRight`,`uUp`,`uForward`,`uNear`,`uDepthRange`,`tDepth`,`tId`,`tMist`,`uMistSize`])d[t]=e.page[t];let f={PERSP:1,...e.revz?{REVZ:1}:{}},p={transparent:!0,depthTest:!1,depthWrite:!1,side:2,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201},m=(e,t,n)=>[{},f].map(r=>new Gn({glslVersion:on,vertexShader:e,fragmentShader:t,uniforms:d,defines:r,...n})),h=m(Rm,zm,p),g=new Gn({glslVersion:on,vertexShader:e.screenVertex,fragmentShader:Hm,uniforms:d,...p}),_={...p,blendSrcAlpha:201,blendDstAlpha:205},v=m(Rm,zm,_)[1],y=m(e.screenVertex,Bm,_)[1],b=new ir(4,4,{type:Or,format:Dr,minFilter:In,magFilter:In,generateMipmaps:!1,depthBuffer:!1,stencilBuffer:!1,colorSpace:``});d.tHalf.value=b.texture;let x=m(e.screenVertex,Vm,{...p,blendSrc:200,blendDst:202}),S=new Gn({glslVersion:on,vertexShader:e.screenVertex,fragmentShader:Fm,uniforms:d,depthTest:!1,depthWrite:!1}),C=()=>{let e=new dn,t=new mr(new Float32Array(xm*8),8);return e.setAttribute(`position`,new Ln(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]),3)),t.setUsage(yn),e.setAttribute(`aAt`,new Fn(t,4,0)),e.setAttribute(`aHow`,new Fn(t,4,4)),e.instanceCount=0,{g:e,fill(n,r){let i=e.instanceCount=r-n,a=t.array;for(let e=0;e<i;e++){let t=w[n+e];a.set([t.x,t.y,t.z,t.c.w*t.big,t.c.tall,t.c.tile,t.c.flip*(1+t.c.up),Math.min(1,t.much)+(t.gold?2:0)],e*8)}i&&(t.clearUpdateRanges(),t.addUpdateRange(0,i*8),t.needsUpdate=!0)}}},w=[],T=C(),E=C(),D=(...e)=>{let t=new Un;return t.matrixAutoUpdate=t.matrixWorldAutoUpdate=!1,e.length?t.add(...e):t},O=(e,t,n)=>{let r=new nr(e,t);return r.frustumCulled=r.matrixAutoUpdate=!1,r.renderOrder=n,r},k=O(e.screen,x[0],0),A=O(T.g,h[0],1),j=D(k,A),M=O(E.g,v,0),N=O(e.screen,y,1),ee=D(M,N),F=D(O(e.screen,g,0)),te=D(O(e.screen,S,0)),ne=[],re={eye:[0,0,0],v:[0,0,0],has:!1},ie=new Map,ae=0,oe=0,le=0,ue=null,de=1,fe=e=>((e+ym/2)%ym+ym)%ym-ym/2,pe=0,me={x:0,y:1,z:0},he=(e,t,n,r,i)=>{if(pe<=0)return 1;let a=me.x-i[0],o=me.y-i[1],s=me.z-i[2],c=Math.max(1,a*a+o*o+s*s),l=Math.min(1,Math.max(0,((e-i[0])*a+(t-i[1])*o+(n-i[2])*s)/c));return 1-pe*(1-Dm(r*.8+3,r*.8+11,Math.hypot(e-i[0]-a*l,t-i[1]-o*l,n-i[2]-s*l)))},ge=(e,t,n,r,i,a,o=!1,s=1)=>{if(r<=.02)return;let[c,l,u]=i.eye,d=Math.hypot(t-c,n-u);if(i.persp&&d>bm+e.r)return;let f=i.persp?r*(1-Dm(bm*.72,bm,d)):r*a;if(f<=.02)return;for(let r of e.cards){let a=i.persp?f*he(t+r.x*s,e.y+r.y*s,n+r.z*s,r.w*s,i.eye):f;a>.02&&w.push({d:(t+r.x*s-c)**2+(e.y+r.y*s-l)**2+(n+r.z*s-u)**2,c:r,x:t+r.x*s,y:e.y+r.y*s,z:n+r.z*s,much:a,gold:o,big:s})}if(!i.persp)return;if(!e.body){let r=((c-t)*Am[0]+(u-n)*Am[1])/(e.r*.95),i=((u-n)*Am[0]-(c-t)*Am[1])/(e.r*.5),a=(l-e.y)/(e.r*.34);le=Math.max(le,.4*f*(1-pe)*(1-Dm(.3,1,Math.hypot(r,i,a))));return}f>.7&&(!ue||d<Math.hypot(ue[0]-c,ue[2]-u))&&(ue=[t,e.y,n]);let p=((c-t)*Am[0]+(u-n)*Am[1])/(e.r*.86),m=((u-n)*Am[0]-(c-t)*Am[1])/(e.r*.6),h=(l-e.y)/e.high;le=Math.max(le,f*(1-pe)*(1-Dm(.42,1,Math.hypot(p,m,h))))},_e=e=>{let t=t=>[t[0]*(1-.64*e.dim),t[1]*(1-.66*e.dim),t[2]*(1-.42*e.dim)],n=t=>{let n=(t[0]+t[1]+t[2])/3;return Om(t,[n*.52,n*.57,n*.66],e.storm)},r=(r,i,a,o)=>void r.set(...n(Om(t(Om(i,a,e.warm)),o,e.night)));r(d.uLit.value,[1,.99,.96],[1.08,.9,.68],[.45,.42,.71]),r(d.uShade.value,[.78,.86,.96],[.98,.68,.66],[.31,.28,.56]),r(d.uDeep.value,[.62,.73,.89],[.74,.5,.64],[.21,.18,.43]),r(d.uSunCol.value,[1,.99,.93],[1.08,.82,.5],[.4,.37,.66]),r(d.uGold.value,[1,.83,.5],[1.06,.72,.36],[.98,.68,.36]),r(d.uHaze.value,[.86,.93,.97],[1,.83,.8],[.27,.22,.46])};return{ahead(){let t=C().g;return t.instanceCount=1,[{name:`air`,scene:D(O(e.screen,x[0],0),O(t,h[0],1)),target:null},{name:`air eye`,scene:D(O(e.screen,x[1],0),O(t,h[1],1),O(e.screen,g,2)),target:null},{name:`air close`,scene:D(O(t,v,0),O(e.screen,y,1)),target:b}]},restored:()=>void(i=0),now:()=>({inside:le,cards:T.g.instanceCount+E.g.instanceCount,body:ue}),ready(o,s,c,l,u){if(oe=0,i<Sm){if(a===null){a=!1;let e=()=>void(a=!0),t=o.getRenderTarget();o.setRenderTarget(r),o.compileAsync(te,s).then(e,e),o.setRenderTarget(t)}if(!a)return;let e=o.getRenderTarget(),t=o.autoClear;o.autoClear=!1,d.uTile.value=i,r.viewport.set(i%4*256,Math.floor(i/4)*256,256,256),o.setRenderTarget(r),o.render(te,s),o.setRenderTarget(e),o.autoClear=t,i++;return}let f=e.page.uForward.value,p=u.calm?.3:1,m=c.seconds*Tm[0]*p,g=c.seconds*Tm[1]*p,[_,,v]=c.eye,y=c.persp?1:Dm(34,60,c.half)*(1-Dm(110,170,c.half)),S=c.persp?se():null;if(S){let e=pe>0?1-Math.exp(-5*c.dt):1;me={x:me.x+(S.x-me.x)*e,y:me.y+((S.y??1)-me.y)*e,z:me.z+(S.z-me.z)*e}}pe=Math.min(1,Math.max(0,pe+(S?1:-1)*c.dt*1.6)),w.length=0,le=0,ue=null,(c.persp||y>0)&&t.forEach((e,t)=>{if((L()?L().airClouds===2:u.few)&&t%2)return;let n=(.72+.28*Math.sin((c.seconds/e.slow+e.born)*Math.PI*2))*(e.body?1-ae:1);ge(e,_+fe(e.x+m-_),v+fe(e.z+g-v),n,c,y)});let C=c.persp?I():null;if(ae=Math.min(1,Math.max(0,ae+(C?1:-1)*c.dt*1.4)),!C)ae<=0&&ie.clear();else for(let e of C){let t=ie.get(e.n);t||ie.set(e.n,t=jm(Em(e.n*613+11),e.x,e.y,e.z,!0,ce.size)),ge(t,e.x,e.z,e.much*(1-Dm(bm*.5,bm*.66,Math.hypot(e.x-_,e.z-v))),c,1,!0,1+.45*e.swell)}let D=P();if(D&&D.n!==ne[ne.length-1]?.n){for(let e of ne)e.goes=Math.min(e.goes,c.seconds);let e=Em(D.n*977+5);ne.push({n:D.n,c:jm(e,D.x,D.y,D.z,!0,18+2*e()),since:c.seconds,goes:c.seconds+wm.stays})}for(;ne.length>1&&c.seconds>ne[0].goes+wm.goes;)ne.shift();if(c.persp)for(let e of ne)ge(e.c,e.c.x,e.c.z,Dm(0,wm.comes,c.seconds-e.since)*(1-Dm(0,wm.goes,c.seconds-e.goes)),c,1);if(c.persp){let e=n.get(u.heads);e||(n.clear(),n.set(u.heads,e=u.heads.map((e,t)=>{let n=Em(t*271+9);return Array.from({length:4},()=>jm(n,0,e.y+(n()-.5)*Math.min(12,e.r*.5),0,!1)).map((t,r)=>({...t,born:r/4+n()*.1,x:(n()*2-1)*e.r*.75}))}))),u.heads.forEach((t,n)=>{Math.hypot(t.x-_,t.z-v)>bm+t.r*2||e[n].forEach((e,n)=>{if((L()?L().airClouds===2:u.few)&&n%2)return;let r=t.r*3.4,i=(c.seconds*km*p/r+e.born)%1,a=(i-.5)*r;ge(e,t.x+Am[0]*a-Am[1]*e.x,t.z+Am[1]*a+Am[0]*e.x,.95*Math.sin(Math.PI*i)**.7,c,1)})})}if(c.persp){let e=0;for(let t of w)(t.x-_)*f.x+(t.y-c.eye[1])*f.y+(t.z-v)*f.z>-t.c.w*t.big&&(w[e++]=t);w.length=e}w.sort((e,t)=>t.d-e.d);let O=Math.max(0,w.length-xm),j=w.length;if(c.persp){let e=0;for(;j>O&&w[j-1].d<Cm.half**2;){let t=w[--j];e+=Math.min(1,t.c.w**2*t.c.tall/Math.max(1,t.d))}e<1&&le<=.01&&(j=w.length)}T.fill(O,j),E.fill(j,w.length);let F=Math.max(.001,c.dt),he=re.has?[0,1,2].map(e=>(c.eye[e]-re.eye[e])/F):[0,0,0],ve=Math.hypot(...he)>300;for(let e=0;e<3;e++)re.v[e]=ve?0:re.v[e]+(he[e]-re.v[e])*Math.min(1,F*8),re.eye[e]=c.eye[e];re.has=!0;let ye=Math.hypot(...re.v),be=u.calm?0:Dm(8,45,ye),R=e.page,xe=f,Se=R.uRight.value,Ce=R.uUp.value,z=re.v[0]*xe.x+re.v[1]*xe.y+re.v[2]*xe.z,we=e=>z>1?Math.max(-1.5,Math.min(1.5,(re.v[0]*e.x+re.v[1]*e.y+re.v[2]*e.z)/z/e.lengthSq())):0;d.uAhead.value.set(we(Se),we(Ce)),d.uIn.value.set(le*(u.calm?.6:1),be,c.seconds%1e3,0),d.uCanvas.value.set(c.w,c.h),_e(l);let B=(c.persp?.62*(1-Dm(.35,.7,le)):.62*(1-Dm(120,230,c.half)))*(1-.65*l.night)*(1-.35*l.dim)*(1-l.storm);de+=Math.sign((L()?.cloudShade===!1?0:1)-de)*Math.min(1,F),de=Math.min(1,Math.max(0,de)),d.uField.value.set(m,g,B*de,0);let V=+!!c.persp;if(k.material=x[V],A.material=h[V],k.visible=B*de>.02,A.visible=T.g.instanceCount>0,M.visible=E.g.instanceCount>0,N.visible=le>.01,oe=u.again??1,!(M.visible||N.visible))return;let Te=Math.ceil(c.w/2),Ee=Math.ceil(c.h/2),De=o.getRenderTarget(),Oe=o.autoClear;(b.width!==Te||b.height!==Ee)&&b.setSize(Te,Ee),o.autoClear=!1,d.uCanvas.value.set(Te,Ee),d.uTooth.value=1,o.setRenderTarget(b);for(let e=0;e<oe;e++)o.clear(!0,!1,!1),o.render(ee,s);o.setRenderTarget(De),o.autoClear=Oe,d.uCanvas.value.set(c.w,c.h),d.uTooth.value=.5},lay(e,t){for(let n=0;n<oe;n++)(k.visible||A.visible)&&e.render(j,t),(M.visible||N.visible)&&e.render(F,t)},dispose(){r.dispose(),s.dispose(),l.dispose(),b.dispose(),T.g.dispose(),E.g.dispose(),g.dispose(),v.dispose(),y.dispose(),S.dispose();for(let e of[...h,...x])e.dispose()}}}var Wm=e=>()=>{e=e+1831565813|0;let t=Math.imul(e^e>>>15,1|e);return t=t+Math.imul(t^t>>>7,61|t)^t,((t^t>>>14)>>>0)/4294967296};function Gm(e){let t=(1+Math.sqrt(5))/2,n=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(e=>{let t=Math.hypot(...e);return e.map(e=>e/t)}),r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];for(let t=0;t<e;t++){let e=new Map,t=[],i=(t,r)=>{let i=Math.min(t,r)*65536+Math.max(t,r),a=e.get(i);if(a===void 0){let o=n[t].map((e,t)=>e+n[r][t]),s=Math.hypot(...o);e.set(i,a=n.push(o.map(e=>e/s))-1)}return a};for(let e=0;e<r.length;e+=3){let[n,a,o]=[r[e],r[e+1],r[e+2]],s=i(n,a),c=i(a,o),l=i(o,n);t.push(n,s,l,a,c,s,o,l,c,s,c,l)}r=t}return{at:n,tri:r}}function*Km(e,t){let n=Wm(e*977+5),{at:r,tri:i}=Gm(t),a=(e,t,r)=>Array.from({length:e},(i,a)=>{let o=1-2*(a+.5)/e,s=a*2.399963+n()*.9,c=Math.sqrt(1-o*o),l=[Math.cos(s)*c+(n()-.5)*t*.5,o+(n()-.5)*t*.5,Math.sin(s)*c+(n()-.5)*t*.5],u=Math.hypot(...l);return[l[0]/u,l[1]/u,l[2]/u,t*(.75+.5*n()),r*(.7+.6*n())]}),o=a(19,.66,.42),s=a(110,.29,.19),c=(e,t)=>{let n=0;for(let r of t){let t=e[0]-r[0],i=e[1]-r[1],a=e[2]-r[2],o=Math.sqrt(t*t+i*i+a*a)/r[3];o<1&&(n=Math.max(n,r[4]*Math.sqrt(1-o*o)))}return n},l=r.length,u=new Float32Array(l*3),d=new Float32Array(l*3),f=new Float32Array(l);for(let[e,t]of r.entries()){e%256==255&&(yield);let n=c(t,o),r=c(t,s),i=.6+n+r;for(let n=0;n<3;n++)u[e*3+n]=t[n]*i;f[e]=Math.min(1,n/.42)*.66+Math.min(1,r/.19)*.34}yield;let p=(e,t)=>u[e*3+t];for(let e=0;e<i.length;e+=3){let[t,n,r]=[i[e],i[e+1],i[e+2]],a=[0,1,2].map(e=>p(n,e)-p(t,e)),o=[0,1,2].map(e=>p(r,e)-p(t,e)),s=[a[1]*o[2]-a[2]*o[1],a[2]*o[0]-a[0]*o[2],a[0]*o[1]-a[1]*o[0]];for(let e of[t,n,r])for(let t=0;t<3;t++)d[e*3+t]+=s[t]}for(let e=0;e<l;e++){let t=Math.hypot(d[e*3],d[e*3+1],d[e*3+2])||1;for(let n=0;n<3;n++)d[e*3+n]/=t}return{position:u,normal:d,swell:f,index:new Uint16Array(i)}}var qm=32;function*Jm(e=4){let t=qm,n=Wm(4021),r=Array.from({length:e**3*3},n),i=new Uint8Array(t**3),a=t=>(t+e)%e;for(let n=0,o=0;n<t;n++){for(let s=0;s<t;s++)for(let c=0;c<t;c++,o++){let l=(c+.5)/t*e,u=(s+.5)/t*e,d=(n+.5)/t*e,f=Math.floor(l),p=Math.floor(u),m=Math.floor(d),h=9;for(let t=m-1;t<=m+1;t++)for(let n=p-1;n<=p+1;n++)for(let i=f-1;i<=f+1;i++){let o=((a(t)*e+a(n))*e+a(i))*3,s=i+r[o]-l,c=n+r[o+1]-u,f=t+r[o+2]-d;h=Math.min(h,s*s+c*c+f*f)}i[o]=255*Math.max(0,1-h*1.15)}yield}return i}var Ym=3,Xm=4,Zm=3,Qm=e=>{let t=null,n=null,r=r=>{for(;n===null;){let i=(t??=e()).next();if(i.done)[n,t]=[i.value,null];else if(performance.now()>=r)return!1}return!0};return Object.assign(()=>(r(1/0),n),{on:r})},$m=Qm(()=>Jm()),eh=Qm(()=>Km(5,2)),th=new Map([Zm,Xm].map(e=>[e,Array.from({length:Ym},(t,n)=>Qm(()=>Km(n+1,e)))])),nh=[$m,eh,...[...th.values()].flat()];function rh(e){let t=performance.now()+e;return nh.every(e=>e.on(t)&&performance.now()<t)}function ih(e){let t=qm,n=new vn(e,t,t,t);return n.format=vr,n.minFilter=n.magFilter=In,n.wrapS=n.wrapT=n.wrapR=hr,n.unpackAlignment=1,n.needsUpdate=!0,n}function ah(e){let t=Wm(e*31+7),{at:n,tri:r}=Gm(1),i=n.map(e=>{let n=.44+.13*t(),r=Math.max(Math.abs(e[0]),Math.abs(e[1]),Math.abs(e[2]));return[e[0]/r*n*1.05,e[1]/r*n*.8,e[2]/r*n]}),a=[],o=[];for(let e=0;e<r.length;e+=3){let[t,n,s]=[i[r[e]],i[r[e+1]],i[r[e+2]]],c=n.map((e,n)=>e-t[n]),l=s.map((e,n)=>e-t[n]),u=[c[1]*l[2]-c[2]*l[1],c[2]*l[0]-c[0]*l[2],c[0]*l[1]-c[1]*l[0]],d=Math.hypot(...u)||1;for(let e of[t,n,s])a.push(...e),o.push(...u.map(e=>e/d))}return{position:new Float32Array(a),normal:new Float32Array(o)}}var oh=`
#if defined(PERSP) && !defined(REVZ)
  gl_FragDepth = clamp((vLin - uNear) / uDepthRange, 0.0, 1.0);
#endif`,sh=`
#if defined(PERSP) && !defined(REVZ)
  vLin = dot(p - uEye, uForward);
#endif`,ch=[90/255,44/255],lh=`vec2(${ch[0].toFixed(6)}, ${ch[1].toFixed(6)})`,uh=`
precision highp float;
in vec3 position;
in vec3 normal;
in float swell;
in vec4 aAt;
in vec4 aLook;
in vec4 aLean;
in vec4 aTurn;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
out vec3 vN;
out vec3 vP;
out float vSwell;
out vec3 vAt;
flat out vec4 vLook;
flat out vec4 vLean;
flat out float vTorn;
#if defined(PERSP) && !defined(REVZ)
out float vLin;
#endif
mat3 turned(float a, float b){
  float c = cos(a), s = sin(a), d = cos(b), e = sin(b);
  return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c) * mat3(1.0, 0.0, 0.0, 0.0, d, e, 0.0, -e, d);
}
void main(){
  if (aAt.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  mat3 m = turned(aTurn.x, aTurn.y);
  // (Tall in the world; less than 0: long along its own axis, as a trail's are.)
  vec3 own = vec3(1.0, aLook.x < 0.0 ? -aLook.x : 1.0, 1.0), squash = vec3(1.0, max(aLook.x, 0.0) + step(aLook.x, 0.0), 1.0);
  float big = aAt.w;
#ifdef PERSP
  // (A trail is not drawn where it passes the eye.)
  if (aLook.x < 0.0) {
    big *= smoothstep(11.0, 27.0, distance(aAt.xyz, uEye));
    if (big < 0.25 * aAt.w) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  }
#endif
  vec3 p = (m * (position * own)) * squash * big + aAt.xyz;
  vN = (m * (normal / own)) / squash;
  vP = position * 2.3 + aTurn.w * 7.0;
  vAt = p;
  vSwell = swell;
  vLook = aLook;
  vLean = aLean;
  vTorn = aTurn.z;
  ${sh}
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,dh=e=>`
precision highp float;
precision highp sampler3D;
uniform sampler3D tCurls;
in vec3 vN;
in vec3 vP;
in float vSwell;
in vec3 vAt;
flat in vec4 vLook;
flat in vec4 vLean;
flat in float vTorn;
#if defined(PERSP) && !defined(REVZ)
in float vLin;
uniform float uNear;
uniform float uDepthRange;
#endif
uniform vec3 uLight;
uniform vec4 uFire;       // the heart of the fire, and how strongly it lights the smoke
uniform float uMoon;      // how far it is night
${e}
// A slow grain in three ways at once: three waves, cheap, and never the same twice across a lobe.
float grain(vec3 p){
  return (sin(p.x * 2.1 + sin(p.y * 1.7) * 1.3) + sin(p.y * 2.7 + sin(p.z * 1.9 + 2.0) * 1.2) + sin(p.z * 2.3 + sin(p.x * 2.2 + 4.0) * 1.4)) / 3.0;
}
void main(){
  float g = grain(vP);
  // (Small heads upon the heads, finer still on them: the edges of the tones curl.)
  float curl = texture(tCurls, vP * 0.21).x * 0.68 + texture(tCurls, vP * 0.47 + 0.3).x * 0.32 - 0.56;
  if (vTorn > 0.0 && vSwell * 0.7 + 0.3 * (0.5 + 0.5 * grain(vP * 1.9)) < vTorn) discard;
  vec3 n = normalize(vN);
  vec3 mass = normalize(mix(n, vLean.xyz, 0.3 * step(0.01, dot(vLean.xyz, vLean.xyz))));
  // How hot: the lobe's own heat, more down in the clefts, less out on the heads.
  float hot = vLook.y + (0.56 - vSwell) * mix(0.72, 0.26, smoothstep(0.55, 0.95, vLook.y)) * smoothstep(0.02, 0.35, vLook.y) + g * 0.05 - curl * mix(0.36, 0.28, smoothstep(0.6, 1.0, vLook.y)) * smoothstep(0.02, 0.35, vLook.y);
  float sun = dot(mass, uLight) * 0.5 + 0.5 + (vSwell - 0.55) * 0.42 + g * 0.03 + curl * 0.3;
#ifdef SMALL
  // (Fighting 41) So small, it is seen from above and whole: its tops are light and its undersides dark whatever the sun's side.
  sun = sun * 0.72 + 0.12 + 0.3 * n.y;
#endif
  vec3 col;
  float glow = 0.0;
  if (hot > 0.36) {
    col = vec3(0.70, 0.17, 0.13);
    if (hot > 0.47) col = vec3(0.90, 0.31, 0.16);
    if (hot > 0.60) col = vec3(0.98, 0.53, 0.20);
    if (hot > 0.76) col = vec3(1.0, 0.76, 0.36);
    if (hot > 0.95) col = vec3(1.0, 0.94, 0.70);
    glow = 1.0;
  } else {
    // Smoke, dust or spray: four flat tones, dark to light, by the sun.
    vec3 a, b;
    if (vLook.w > 1.5) { a = vec3(0.60, 0.75, 0.82); b = vec3(0.98, 0.99, 0.98); }
    else if (vLook.w > 0.5) { a = vec3(0.60, 0.50, 0.42); b = vec3(0.95, 0.88, 0.77); }
    else {
      a = mix(vec3(0.24, 0.19, 0.21), vec3(0.60, 0.58, 0.61), vLook.z);
      b = mix(vec3(0.66, 0.58, 0.54), vec3(0.96, 0.93, 0.89), vLook.z);
    }
    float tone = sun > 0.84 ? 1.0 : sun > 0.64 ? 0.66 : sun > 0.40 ? 0.32 : 0.0;
    col = mix(a, b, tone);
    // (By night the page's own dark would leave it black: the moon keeps its lit sides.)
    col = mix(col, min(col * (1.5 + 1.3 * tone) + 0.05, vec3(1.0)), uMoon);
    // What still burns lights the smoke round it, from its own side.
    vec3 way = uFire.xyz - vAt;
    float far = length(way);
    float warm = uFire.w * vLean.w * (0.35 + 0.65 * smoothstep(-0.2, 0.7, dot(n, way / max(far, 1e-3)))) + smoothstep(0.24, 0.36, hot) * 0.5;
    float step_ = warm > 0.62 ? 0.72 : warm > 0.36 ? 0.45 : warm > 0.17 ? 0.2 : 0.0;
    col = mix(col, vec3(0.93, 0.42, 0.22) * (0.62 + 0.45 * tone), step_);
    glow = step_ * 0.8;
  }
  oColor = vec4(col, glow);
  // (No crease is inked inside it: the tones say its shape.)
  oId = vec4(0.5, 0.5, ${lh});
  ${oh}
}`,fh=`
precision highp float;
in vec3 position;
in vec3 normal;
in vec4 aAt;
in vec4 aLook;
in vec4 aLean;
in vec4 aTurn;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uEye;
uniform vec3 uForward;
out vec3 vN;
out vec3 vVN;
out vec3 vP;
flat out vec4 vLean;
flat out vec4 vTurn;
#if defined(PERSP) && !defined(REVZ)
out float vLin;
#endif
vec3 turn(vec4 q, vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
void main(){
  if (aAt.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  // (Longer one way: narrower the others, so a beam is a beam and a spark a streak.)
  vec3 k = vec3(1.0, 1.0, aLean.x) / vec3(sqrt(max(aLean.x, 1.0)), sqrt(max(aLean.x, 1.0)), 1.0);
  float big = aAt.w;
#ifdef PERSP
  // (One that comes by the eye never fills the page.)
  if (aTurn.x < 1.5) big *= min(1.0, distance(aAt.xyz, uEye) / (4.0 * aAt.w * max(aLean.x, 1.0)));
#endif
  vec3 p = turn(aLook, position * k * big) + aAt.xyz;
  vN = turn(aLook, normal / k);
  vVN = mat3(viewMatrix) * vN;
  vP = position + aTurn.y;
  vLean = aLean;
  vTurn = aTurn;
  ${sh}
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,ph=e=>`
precision highp float;
in vec3 vN;
in vec3 vVN;
in vec3 vP;
flat in vec4 vLean;
flat in vec4 vTurn;
#if defined(PERSP) && !defined(REVZ)
in float vLin;
uniform float uNear;
uniform float uDepthRange;
#endif
uniform vec3 uLight;
${e}
void main(){
  vec3 n = normalize(vN);
  float s = dot(n, uLight);
  vec3 col = vLean.yzw * (s > 0.45 ? 1.0 : s > -0.1 ? 0.8 : 0.62);
  float heat = vTurn.x;
  float glow = 0.0;
  if (heat > 1.5) { col = heat > 2.5 ? vec3(1.0, 0.95, 0.74) : heat > 1.9 ? vec3(1.0, 0.72, 0.3) : vec3(0.95, 0.4, 0.18); glow = 1.0; }
  else if (heat > 0.0) {
    // Burning: charred, with fire in its cracks, wider the hotter it is.
    float crack = abs(sin(vP.x * 7.0 + sin(vP.y * 9.0) * 1.4) + sin(vP.z * 8.0 + sin(vP.x * 6.0 + 2.0) * 1.3));
    float wide = heat * 0.72 - crack;
    col = mix(col, vec3(0.2, 0.15, 0.14) * (s > 0.45 ? 1.6 : 1.0), 0.75 * smoothstep(0.0, 0.5, heat));
    if (wide > 0.0) { col = wide > 0.42 ? vec3(1.0, 0.78, 0.36) : wide > 0.16 ? vec3(0.98, 0.5, 0.18) : vec3(0.84, 0.25, 0.14); glow = 1.0; }
  }
  oColor = vec4(col, glow);
  oId = vec4(normalize(vVN).xy * 0.5 + 0.5, ${ch[0].toFixed(6)}, (${Math.round(ch[1]*255)}.0 + 1.0 + vTurn.y) / 255.0);
  ${oh}
}`,mh=`layout(location = 0) out vec4 oColor;
layout(location = 1) out vec4 oId;`,hh=`
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform float uNear;
uniform float uDepthRange;
uniform sampler2D tDepth;
uniform sampler2D tId;
// The point of the world under a pixel; w 0 where nothing was drawn.
vec4 placeAt(vec2 uv, out vec4 id){
  id = texture(tId, uv);
  float d = texture(tDepth, uv).x;
  vec2 ndc = uv * 2.0 - 1.0;
#ifdef PERSP
#ifdef REVZ
  float z = uNear * (uNear + uDepthRange) / (d * uDepthRange + uNear);
#else
  float z = uNear + d * uDepthRange;
#endif
  vec3 p = uEye + (uForward + uRight * ndc.x + uUp * ndc.y) * z;
#else
  vec3 p = uEye + uRight * ndc.x + uUp * ndc.y + uForward * (uNear + d * uDepthRange);
#endif
  return vec4(p, step(0.002, id.z + id.w));
}
vec3 faceOf(vec4 id){
  vec2 xy = id.xy * 2.0 - 1.0;
  return normalize(normalize(uRight) * xy.x + normalize(uUp) * xy.y - normalize(uForward) * sqrt(max(0.0, 1.0 - dot(xy, xy))));
}
bool ours(vec4 id){ return abs(id.z - ${ch[0].toFixed(6)}) < 0.002 && abs(id.w - ${ch[1].toFixed(6)}) < 0.002; }`,gh=`
precision highp float;
in vec2 vUv;
uniform vec4 uFire;
uniform vec3 uTint;
uniform float uReach;
uniform vec4 uFlash;      // where, and how white
uniform float uDark;
uniform vec4 uScorch[MARKS]; // where, and its radius
uniform vec2 uBurnt[MARKS];  // how black, how much glows
uniform float uClock;
out vec4 oColor;
${hh}
float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float n1(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1, 0, 0)), f.x), mix(h1(i + vec3(0, 1, 0)), h1(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h1(i + vec3(0, 0, 1)), h1(i + vec3(1, 0, 1)), f.x), mix(h1(i + vec3(0, 1, 1)), h1(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main(){
  vec4 id;
  vec4 at = placeAt(vUv, id);
  vec4 o = vec4(0.0);
  bool own = ours(id);
  if (at.w > 0.5) {
    vec3 n = faceOf(id);
    for (int i = 0; i < MARKS; i++) {
      if (uScorch[i].w <= 0.0 || own || at.y <= 0.47) continue;  // (The sea keeps no mark.)
      float d = length(at.xyz - uScorch[i].xyz) / uScorch[i].w;
      if (d < 1.0) {
        float rag = d + (n1(at.xyz * 1.1) - 0.5) * 0.5 + (n1(at.xyz * 3.7) - 0.5) * 0.24;
        float k = rag < 0.5 ? 0.88 : rag < 0.68 ? 0.64 : rag < 0.84 ? 0.3 : 0.0;
        k *= uBurnt[i].x;
        o = vec4(vec3(0.16, 0.125, 0.12), 1.0) * k + o * (1.0 - k);
        // Embers in it: specks that breathe and go out one by one.
        float e = n1(at.xyz * 5.3 + 11.0), lives = n1(at.xyz * 2.1 + 5.0);
        if (uBurnt[i].y > 0.0 && rag < 0.7 && e > 0.78 - 0.1 * uBurnt[i].y && lives < uBurnt[i].y) {
          float b = 0.75 + 0.25 * sin(uClock * 2.3 + lives * 40.0);
          o = vec4(mix(vec3(0.86, 0.27, 0.12), vec3(1.0, 0.66, 0.26), step(0.84, e)) * b, 1.0);
        }
      }
    }
    if (!own && uFire.w > 0.0) {
      // The fire's light, in three steps.
      vec3 way = uFire.xyz - at.xyz;
      float d = length(way), f = 1.0 - d / uReach;
      float k = f <= 0.0 ? 0.0 : uFire.w * f * (0.25 + 0.75 * max(0.0, dot(n, way / max(d, 1e-3))));
      k = 0.13 * smoothstep(0.04, 0.2, k) + 0.15 * smoothstep(0.2, 0.42, k) + 0.18 * smoothstep(0.42, 0.75, k);
      o.rgb = o.rgb * (1.0 - k * 0.7) + uTint * k;
      o.a = 1.0 - (1.0 - o.a) * (1.0 - k * 0.7);
    }
    if (uFlash.w > 0.0) {
      vec3 way = uFlash.xyz - at.xyz;
      float d = length(way), f = max(0.0, 1.0 - d / 85.0);
      float k = uFlash.w * f * f * (0.18 + 0.95 * max(0.0, dot(n, way / max(d, 1e-3))));
      k = own ? 0.0 : 0.25 * smoothstep(0.02, 0.16, k) + 0.4 * smoothstep(0.14, 0.34, k) + 0.35 * smoothstep(0.34, 0.46, k);
      o = vec4(vec3(1.0, 0.995, 0.96) * k, k) + o * (1.0 - k);
    }
  }
  if (uFlash.w > 0.0) {
    float k = 0.2 * uFlash.w;
    o = vec4(vec3(1.0, 0.99, 0.94) * k, k) + o * (1.0 - k);
  }
  o = vec4(vec3(0.07, 0.05, 0.08) * uDark, uDark) + o * (1.0 - uDark);
  if (o.a < 0.003) discard;
  oColor = o;
}`,_h=`
precision highp float;
in vec3 position;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec4 uShell;
uniform vec3 uFlashAt;
uniform vec3 uEye;
out vec3 vN;
out vec3 vAt;
void main(){
  vN = position;
  vAt = position * uShell.x + uFlashAt;
  gl_Position = projectionMatrix * viewMatrix * vec4(vAt, 1.0);
}`,vh=`
precision highp float;
in vec3 vN;
in vec3 vAt;
uniform vec4 uShell;      // its radius, how much of it
uniform vec2 uCanvas;
out vec4 oColor;
${hh}
void main(){
  vec4 id;
  vec4 at = placeAt(gl_FragCoord.xy / uCanvas, id);
#ifdef PERSP
  vec3 look = normalize(vAt - uEye);
#else
  vec3 look = normalize(uForward);
#endif
  if (at.w > 0.5 && dot(at.xyz - vAt, look) < 0.0) discard;
  // Thin: only where one looks along it is there air enough to see.
  float rim = 1.0 - abs(dot(normalize(vN), look));
  float k = rim > 0.93 ? 0.62 : rim > 0.8 ? 0.26 : rim > 0.62 ? 0.09 : 0.0;
  k *= uShell.y;
  if (k < 0.004) discard;
  oColor = vec4(vec3(1.0, 0.99, 0.96) * k, k);
}`,yh=`
precision highp float;
in vec3 position;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform vec3 uFlashAt;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec2 uStar;       // how wide, how turned
flat out float vRing;
void main(){
  float c = cos(uStar.y), s = sin(uStar.y);
  vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * uStar.x;
  vRing = position.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(uFlashAt + normalize(uRight) * q.x + normalize(uUp) * q.y, 1.0);
}`,bh=`
precision highp float;
flat in float vRing;
out vec4 oColor;
void main(){ oColor = vRing > 0.5 ? vec4(1.0, 0.86, 0.5, 1.0) : vec4(1.0, 0.998, 0.97, 1.0); }`;function xh(){let e=[];for(let[t,n]of[[1,1],[0,0]]){let r=Wm(91),i=n*.012,a=.12+i;for(let n=0;n<24;n++){let r=n/24*Math.PI*2,i=(n+1)/24*Math.PI*2;e.push(0,0,t,Math.cos(r)*a,Math.sin(r)*a,t,Math.cos(i)*a,Math.sin(i)*a,t)}for(let n=0;n<17;n++){let a=(n+(r()-.5)*.55)/17*Math.PI*2,o=n%4==0,s=(o?.78+.22*r():.26+.24*r())+i*3,c=(o?.03:.024)+.012*r()+i,l=Math.cos(a),u=Math.sin(a);e.push(-u*c,l*c,t,u*c,-l*c,t,l*s,u*s,t)}}return new Float32Array(e)}function Sh(e,t){let n=t.big.length>0,r=t.marks?8:1,i=t.marks?Zm:Xm,a={uLight:e.light,uFire:{value:new K},uTint:{value:new W(1,.56,.24)},uReach:{value:1},uFlash:{value:new K},uFlashAt:{value:new W},uDark:{value:0},uScorch:{value:Array.from({length:r},()=>new K)},uBurnt:{value:Array.from({length:r},()=>new $t)},uShell:{value:new K},uStar:{value:new $t},uCanvas:{value:new $t(1,1)},uClock:{value:0},uMoon:{value:0},tCurls:{value:n?ih($m()):new qt(new Uint8Array(4),1,1)}};for(let t of[`uEye`,`uRight`,`uUp`,`uForward`,`uNear`,`uDepthRange`,`tDepth`,`tId`])a[t]=e.page[t];let o={PERSP:1,...e.revz?{REVZ:1}:{}},s=(e,n,i={})=>[{},o].map(o=>new Gn({glslVersion:on,vertexShader:e,fragmentShader:n,uniforms:a,defines:{...o,...n===gh?{MARKS:r}:{},...t.marks?{SMALL:1}:{}},...i})),c={transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:200,blendDstAlpha:201},l=s(uh,e.town(dh(mh))),u=s(fh,e.town(ph(mh))),d=s(e.screenVertex,gh,c),f=s(_h,vh,{...c,side:2}),p=s(yh,bh,{...c,side:2}),m=new kn;m.matrixAutoUpdate=!1;let h=(e,t,n,r,i,a)=>{let o=new dn;o.setAttribute(`position`,new Ln(e.position,3)),o.setAttribute(`normal`,new Ln(e.normal,3)),e.swell&&o.setAttribute(`swell`,new Ln(e.swell,1)),e.index&&o.setIndex(new Ln(e.index,1));let s=new mr(new Float32Array(n*t),t);s.setUsage(yn),[`aAt`,`aLook`,`aLean`,`aTurn`].forEach((e,t)=>o.setAttribute(e,new Fn(s,4,t*4))),o.instanceCount=0;let c=new nr(o,r);return c.frustumCulled=!1,c.matrixAutoUpdate=!1,c.visible=!1,m.add(c),{mesh:c,g:o,data:s,look:i,looks:a}},g=t.big.length/16,_=t.small.length/16,v=t.pieces.length/16,y=n?Array.from({length:Ym},(e,t)=>h(th.get(i)[t](),16,g,l[0],t,Ym)):[],b=n?[h(eh(),16,_,l[0],0,1)]:[],x=n?[h(ah(3),16,v,u[0],0,1)]:[],S=[],C=new Float32Array(Math.max(g,_,v)),w=(e,t,n,r,i)=>{S.length=0;for(let e=0;e<n;e++)t[e*r+3]<=0||(C[e]=(t[e*r]-i[0])**2+(t[e*r+1]-i[1])**2+(t[e*r+2]-i[2])**2,S.push(e));S.sort((e,t)=>C[e]-C[t]);for(let n of e){let e=0,i=n.data.array;for(let a of S)if(!(n.looks>1&&Math.round(t[a*r+15])%n.looks!==n.look)){for(let n=0;n<r;n++)i[e*r+n]=t[a*r+n];e++}n.g.instanceCount=e,n.mesh.visible=e>0,e&&(n.data.clearUpdateRanges(),n.data.addUpdateRange(0,e*r),n.data.needsUpdate=!0)}},T=()=>{let e=new Un;return e.matrixAutoUpdate=!1,e.matrixWorldAutoUpdate=!1,e},E=(e,t,n)=>{let r=new nr(e,t);return r.frustumCulled=!1,r.matrixAutoUpdate=!1,r.renderOrder=n,r},D=new Cr,O=new Cr;{let e=Gm(4);D.setAttribute(`position`,new Ln(new Float32Array(e.at.flat()),3)),D.setIndex(new Ln(new Uint16Array(e.tri),1)),O.setAttribute(`position`,new Ln(xh(),3))}let k=T(),A=E(e.screen,d[0],0),j=E(D,f[0],1),M=E(O,p[0],2);k.add(A,j,M);let N=[0,0,0],P=!1;return{room:t.big.length,solid:m,ahead(t){let r=+!!t,i=T(),a=T(),o=(e,t)=>{let n=e.clone();return n.instanceCount=1,E(n,t,0)};return n&&i.add(o(b[0].g,l[r]),o(x[0].g,u[r])),a.add(E(e.screen,d[r],0),E(D,f[r],1),E(O,p[r],2)),{solid:i,over:a}},take(e,t,n,i){a.uMoon.value=i;let o=e?e.marks??[e.scorch]:[],s=o.some(e=>e.k>0&&e.r>0);if(P=e!==null&&(s||e.fire.k>0||e.bigs+e.smalls+e.thrown>0||e.scorch.k>0||e.flash.star>0||e.flash.dark>0),!e||!P){for(let e of[...y,...b,...x])e.mesh.visible=!1;return!1}let c=Math.hypot(t[0]-N[0],t[1]-N[1],t[2]-N[2])>4;if(e.fresh||c){e.fresh=!1;for(let e=0;e<3;e++)N[e]=t[e];w(y,e.big,e.bigs,16,t),w(b,e.small,e.smalls,16,t),w(x,e.pieces,e.thrown,16,t)}let d=+!!n;for(let e of[...y,...b])e.mesh.material=l[d];for(let e of x)e.mesh.material=u[d];a.uFire.value.set(e.fire.x,e.fire.y,e.fire.z,e.fire.k),a.uTint.value.set(...e.fire.tint),a.uReach.value=e.fire.reach,a.uFlash.value.set(e.flash.x,e.flash.y,e.flash.z,e.flash.white),a.uFlashAt.value.set(e.flash.x,e.flash.y,e.flash.z),a.uDark.value=e.flash.dark;for(let e=0;e<r;e++){let t=o[e];a.uScorch.value[e].set(t?.x??0,t?.y??0,t?.z??0,t&&t.k>0?t.r:0),a.uBurnt.value[e].set(t?.k??0,t?.glow??0)}return a.uShell.value.set(e.shell.r,e.shell.k,0,0),a.uStar.value.set(e.flash.star,e.flash.turn),a.uClock.value=e.clock,A.visible=e.fire.k>0||s||e.flash.white>0||e.flash.dark>0,j.visible=e.shell.r>0&&e.shell.k>0,M.visible=e.flash.star>0,!0},over(e,t,n){if(!P||!(A.visible||j.visible||M.visible))return null;let r=+!!e;return A.material=d[r],j.material=f[r],M.material=p[r],a.uCanvas.value.set(t,n),k},dispose(){for(let e of[...l,...u,...d,...f,...p])e.dispose();for(let e of[...y,...b,...x])e.g.dispose();D.dispose(),a.tCurls.value.dispose(),O.dispose()}}}var Ch=80,wh=new be({ink:`terrain`}).inkOf(`sea`),Th=2,Eh=3,Dh=4,Oh=2,kh=2,Ah=4,jh=2,Mh=4,Nh=.5,Ph=50331648,Fh=5767168,Ih=()=>(L()?L().keep*1024*1024:Ph)+(v>48?Fh:0),Lh=.8,Rh=1.5,zh=524288,Bh=1.7,Vh=1e3,Hh=12e3,Uh=64,Wh=500,Gh=1,Kh=4,qh=2.75,Jh=8,Yh=28,Xh=9e4,Zh=4,Qh=2,$h=3e3,eg=.03,tg=2e3,ng=5e3,rg=1500,ig=6,ag=(()=>{let e=[.35,1,.6],t=Math.hypot(...e);return[e[0]/t,e[1]/t,e[2]/t]})(),og=new Set([`look`,`grade`,`wind`,`time`,`season`,`weather`,`season-look`]);function sg(){return JSON.stringify(m().filter(e=>!og.has(e.name)).map(e=>[e.name,e.values]))}var cg=2/2**24*1.5,lg=8,ug=32,dg=-3.2,fg=e=>e<=.04045?e/12.92:((e+.055)/1.055)**2.4;function pg(e,t){let[n,r,i]=B(t);e.set(n/255,r/255,i/255)}function mg(e,t){let[n,r,i]=B(t);e.set(fg(n/255),fg(r/255),fg(i/255))}var hg=.3;function gg(){let[e,t,n]=B(_.sea);return pt.ramps.flatMap(r=>r.map(([r,i,a])=>new W(fg((r+(e-r)*hg)/255),fg((i+(t-i)*hg)/255),fg((a+(n-a)*hg)/255))))}var _g={};function vg(){let e=globalThis,t=e.matchMedia?.(`(pointer: coarse)`).matches??!1,n=Math.min(e.screen?.width??4e3,e.screen?.height??4e3)<700;return t&&n}function yg(n,r={}){let i=new Zs({canvas:n,antialias:!1,alpha:!1,depth:!0,stencil:!1,powerPreference:`high-performance`,preserveDrawingBuffer:r.preserveDrawingBuffer??!1}),u=vg(),f=()=>L()?.spare??u,m=f(),y=r.pixelRatio!==void 0||r.ink===`full`||r.ink===`half`?(()=>{let e=r.pixelRatio??Math.min(globalThis.devicePixelRatio??1,2),t=r.ink===`half`;return[{pixelRatio:e,superSample:t||e>=1.5?1:2,halfInk:t}]})():sc(globalThis.devicePixelRatio??1,r.fineLevels),x=0,w=y[0].pixelRatio,A=null,j=y[0].superSample,P=y[0].halfInk;i.setPixelRatio(w),i.autoClear=!1,i.setClearColor(0,0),i.info.autoReset=!1,i.capabilities.getMaxAnisotropy(),globalThis.__lcRenderer=i;let F=Math.max(1,n.clientWidth||n.width||1),I=Math.max(1,n.clientHeight||n.height||1),oe=r.packed??ad(i.getContext());if(oe&&Math.max(v,S)>48){for(let e of[`KHR_parallel_shader_compile`,`WEBGL_multi_draw`])i.getContext().getExtension(e);i.debug.checkShaderErrors=!1}let se=(()=>{let e=i.getContext(),t=e.getExtension(`WEBGL_debug_renderer_info`);return String((t&&e.getParameter(t.UNMASKED_RENDERER_WEBGL))??``)})(),ce=(e,t,n)=>{let r=new ir(e,t,{count:2,type:Or,format:Dr,minFilter:Hn,magFilter:Hn,generateMipmaps:!1,depthBuffer:!oe,stencilBuffer:!1,colorSpace:``}),i=new gn(e,t,n);if(r.textures[0].minFilter=r.textures[0].magFilter=In,!oe)return r.depthTexture=i,{out:r,draw:r,depth:i};let a=new ir(e,t,{type:tn,format:En,internalFormat:`RGBA16UI`,minFilter:Hn,magFilter:Hn,generateMipmaps:!1,depthBuffer:!0,stencilBuffer:!1,colorSpace:``});return a.depthTexture=i,{out:r,draw:a,depth:i}},le=e=>{e.depth.dispose(),e.out.dispose(),e.draw!==e.out&&e.draw.dispose()},ue=i.extensions.has(`EXT_clip_control`),pe=()=>{if(!ue||v<=48||i.state.buffers.depth.getReversed())return;let e=i.extensions.get(`EXT_clip_control`);e?.clipControlEXT(e.LOWER_LEFT_EXT,e.ZERO_TO_ONE_EXT),e?.clipControlEXT(e.LOWER_LEFT_EXT,e.NEGATIVE_ONE_TO_ONE_EXT)},_e=Math.max(v,S)>48,ve=ue?Cn:Qt,R=_e?ve:Qt,xe=ce(4,4,R),Ce=xe.out,z=Ce.textures[0],we=Ce.textures[1],B=e=>oe?ld(e):e,V=Math.max(v,S)>48,Te=e=>V?Zr(e):e,Ee=Te(Uu),De=V;V&&pi(i.getContext());let Ue=e=>De?zu(e):e,Ge=Ue(Te(id)),Je=B(Ue(Ee)),Xe=oe&&Math.max(v,S)>48&&typeof i.getContext().copyBufferSubData==`function`,rt=e=>Xe?ud(e):e,it=null,at=null,st=null,ct=null,lt=new Set,ut=null,dt=()=>new ir(4,4,{type:Or,format:Dr,minFilter:In,magFilter:In,depthBuffer:!1,generateMipmaps:!1,colorSpace:``}),ft=()=>it||(it=dt(),wn.tInk.value=it.texture,it),mt=Math.min(m||P?2048:4096,Math.ceil((m||P?512:1024)*pd().size/52/64)*64),gt=new ir(mt,mt,{format:vr,type:Or,minFilter:Hn,magFilter:Hn,depthBuffer:!0,stencilBuffer:!1,generateMipmaps:!1});gt.depthTexture=new gn(mt,mt,Math.max(v,S)>48?tn:Qt);let Ct=Math.max(v,S)>48,Et=new ir(mt/2,mt/2,{type:Or,format:Ct?Sn:Dr,minFilter:In,magFilter:In,depthBuffer:!1,generateMipmaps:!1,colorSpace:``}),H=new Pd,jt=-1,Ft=new qt(H.data,256,H.rows,Dr,Cn),Ut=!0,Wt=()=>{Ut=!1};Ft.onUpdate=Wt;let Gt=new Uint8Array(4096),Kt=new Float64Array(1024),Jt=new qt(Gt,ug,ug,Dr,Or);Jt.minFilter=Jt.magFilter=In,Jt.wrapS=Jt.wrapT=Tn;let Yt=new Uint8Array(131072);for(let e=0,t=625341585;e<Yt.length;e++)t=Math.imul(t^t>>>15,739982445),t=Math.imul(t^t>>>12,695872825),Yt[e]=(t^t>>>15)&255;let Xt=new vn(Yt,32,32,32);Xt.format=Dr,Xt.minFilter=Xt.magFilter=In,Xt.wrapS=Xt.wrapT=Xt.wrapR=hr,Xt.unpackAlignment=1,Xt.needsUpdate=!0;let U=()=>({value:new W}),en={tHash:{value:null},tMistHash:{value:null}},nn={...en,tMist:{value:null},tMistOld:{value:null},uMistSize:{value:new $t(1,1)},uMistReveal:{value:new K},uMistTime:{value:0},uClaimAt:{value:new K},uClaimEdge:{value:0},uMistLamps:{value:Array.from({length:4},()=>new K)},uMistWonders:{value:Array.from({length:ei.length+6},()=>new K)},uMistWonderN:{value:0},uMistSky:{value:new K},uCloudLit:{value:new W(.98,.95,.89)},uCloudShade:{value:new W(.85,.84,.92)},uCloudRim:{value:new K(1,.96,.88,.55)},uSeaLights:{value:Array.from({length:4},()=>new K)},uSeaHeavy:{value:new $t},uSeaLamp:{value:0},uMistStorm:{value:new K},uSkyOn:{value:0},uSkyWarm:{value:0},uSkyDim:{value:0},uSunAz:{value:lm.az}},rn={...nn,uSlots:{value:Ft},uWind:{value:Jt},uTime:{value:0},uSway:{value:0},uZStep:{value:cg},uZOrigin:U(),uZAxis:U(),uLight:{value:new W(...ag)},uPx:{value:1},uCss:{value:1},uCamRight:U(),uCamUp:U(),uPencil:{value:1},uHatch:{value:0},uHatchSpacing:{value:5},uGlow:{value:0},uInk:U(),uSand:U(),uDirt:U(),uSea:U(),uSeaDeep:U(),uShallow:U(),uFoam:U(),uSeaKeep:{value:new W(1,1,1)},uSeaY:{value:c},tSeaDepth:{value:null},uSeaDepth:{value:new $t(0,0)},uSeaRamp:{value:gg()},uSeaBands:{value:new K(...pt.bands.slice(1,5))},uSeaBand6:{value:pt.bands[5]},uWhirl:{value:new K},uSeaRough:{value:Array.from({length:4},()=>new K)},uSheet:{value:new K},uSheetWay:{value:new K(1,0,0,0)},uInto:{value:new K},uIntoBy:{value:new K},uIntoRing:{value:new K},uIntoHer:{value:new K},uStorm:{value:Array.from({length:6},()=>new K)},uSlab:{value:Se.slabRadius},uWhite:U(),uTimber:U(),uLamp:U(),uFlowerA:U(),uFlowerB:U(),uFlowerC:U(),tHeight:{value:gt.depthTexture},tShade:{value:Et.texture},uMap:{value:new K(pd().x0,pd().z0,1/pd().size,pd().top)},uMapRange:{value:pd().range},uMapHalf:{value:v/2},uGround:{value:0},uSlope:{value:1.25},uCast:{value:.5},uFine:{value:1},uSeaLook:{value:new $t(1,0)},uSeasonOn:{value:0},uBulbCss:{value:1},uSeason:{value:new K(0,1,0,0)},uTrees:{value:new K},uSnow:{value:new K},uWet:{value:new K},uLeafRef:U(),uGrassRef:U(),uSpringGreen:U(),uSpringMix:{value:0},uAutumnGrass:U(),uAutumnGrassMix:{value:0},uLeafA:U(),uLeafB:U(),uLeafC:U(),uLeafD:U(),uFrost:U(),uSnowCol:U(),uSnowShade:U(),uSnowEdge:{value:0},uWetTint:U(),uIce:U(),uTwig:U(),uBlossomA:U(),uBlossomB:U(),uFocal:{value:1},uClip:{value:new $t(.01,100)},tDepth:{value:xe.depth},uCanvas:{value:new $t(1,1)},uTint:U(),uLift:U(),uStar:U(),uMagic:U(),uRed:U()},an=Math.max(v,S)>48,sn=new Gn({glslVersion:on,defines:_d.surface(an),vertexShader:rt(Hu),fragmentShader:Je,uniforms:rn}),cn=new Gn({glslVersion:on,defines:_d.bare(an),vertexShader:rt(Hu),fragmentShader:Je,uniforms:rn}),ln=new Gn({glslVersion:on,defines:_d.movers(an),vertexShader:rt(Hu),fragmentShader:Je,uniforms:rn}),un=new Gn({glslVersion:on,defines:_d.cap(an),vertexShader:rt(Hu),fragmentShader:Je,uniforms:rn,side:1});if(an&&r.storm===!1)for(let e of[sn,cn,ln])e.defines=Td(e.defines,!1);let dn=!1,fn=0,pn=new Gn({glslVersion:on,defines:{...vd.overlay},vertexShader:rt(Hu),fragmentShader:Ee,uniforms:rn,transparent:!0,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205,depthTest:!0,depthWrite:!0}),mn=new Gn({glslVersion:on,vertexShader:rt(md),fragmentShader:hd,uniforms:{uSlots:rn.uSlots,uMap:rn.uMap,uMapRange:rn.uMapRange,uBare:{value:0}},side:2,colorWrite:!1}),hn=Math.hypot(ag[0],ag[2]),_n=new Gn({glslVersion:on,vertexShader:ed,fragmentShader:gd,uniforms:{tHeight:rn.tHeight,uMap:rn.uMap,uMapRange:rn.uMapRange,uToLight:{value:new $t(ag[0]/hn,ag[2]/hn)}},depthTest:!1,depthWrite:!1}),yn=new Gn({glslVersion:on,defines:{...vd.ghost},vertexShader:rt(Hu),fragmentShader:Ee,uniforms:rn,blending:0}),bn={uPaper:U(),uInk:U(),uEye:U(),uRight:U(),uUp:U(),uForward:U(),uSlab:{value:new K(v/2,S/2,v/2,S/2)},uShadowY:{value:dg},uShadow:{value:0}},xn=new Gn({glslVersion:on,vertexShader:ed,fragmentShader:B(nd),uniforms:bn,depthTest:!1,depthWrite:!1}),wn={tColor:{value:z},tId:{value:we},tDepth:{value:xe.depth},tNoise:{value:Xt},tInk:{value:null},uFineInk:{value:+(j>1)},tClouds:{value:null},uOut:{value:new $t(1,1)},uPR:{value:1},uOrigin:{value:new $t},uTime:{value:0},uEye:U(),uRight:U(),uUp:U(),uForward:U(),uNear:{value:70},uCss:{value:1},uThick:{value:1.5},uInner:{value:1},uDepthRange:{value:260},uDepthT:{value:.07},uWeights:U(),uWobble:{value:1},uBoil:{value:0},uPaperAmt:{value:1},uInk:U(),uTint:U(),uLift:U(),uSat:{value:1},uShadeTint:U(),uLightView:U(),uChroma:{value:1},uContrast:{value:1},uLampWarm:U(),uStar:U(),uGlow:{value:0},uStars:{value:0},uHalo:{value:0},uFestive:{value:0},uFog:{value:0},uFogCol:U(),uFogY:{value:c},...nn,uMistCol:{value:(e=>(pg(e,_.paper),e.multiply(new W(.88,.895,.915))))(U().value)},uLampCol:{value:new W(1,.86,.6)},uMistSnow:{value:0},uRing:{value:new K},uRingHeld:{value:0},uStormSea:{value:new W(Math.floor(wh/256)/255,wh%256/255,0)},uWarmAt:{value:Array.from({length:3},()=>new K)},uWarmCol:{value:Array.from({length:3},()=>new K)},uLeaf:{value:new W(1,1,1)},uFocal:{value:1},uInkW:{value:new K},uInkPx:{value:new $t},uMoon:{value:new W(.45,.42,-.79).normalize()},uFlat:{value:0},uHaze:{value:new K},uHazeAt:{value:new $t(500,1500)},tMistTone:{value:null},tMistField:{value:null},tMottle:{value:null},uBlockPx:{value:1}};if(De){let e=wn,t=rn;for(let n of Ru)e[n]=t[n];e.uInkFlat=t.uInk}let Dn=e=>new Gn({glslVersion:on,defines:e,vertexShader:ed,fragmentShader:Ge,uniforms:wn,depthTest:!1,depthWrite:!1}),On=null,kn=null,G=null,An=null,jn=new Map,Mn=(e,t)=>{let n=new qt(e,t,t,Dr,Or);return n.minFilter=n.magFilter=In,n.wrapS=n.wrapT=Tn,Nn(n),n},Nn=(e,t)=>{let n=jn.get(e);t?n!==`whole`&&jn.set(e,n?[Math.min(n[0],t[0]),Math.min(n[1],t[1]),Math.max(n[2],t[2]),Math.max(n[3],t[3])]:t):(jn.set(e,`whole`),e.needsUpdate=!0)},Pn=()=>{if(!G||jn.size===0)return;let e=i.getContext(),t=i.state;for(let[n,r]of jn){let a=r===`whole`,o=n===kn;a&&i.initTexture(n);let s=a?o?G.differs:An?.rect??null:r;if(!s)continue;let c=i.properties.get(n).__webglTexture;if(!c)continue;t.bindTexture(e.TEXTURE_2D,c),t.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),t.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),t.pixelStorei(e.UNPACK_ALIGNMENT,4),t.pixelStorei(e.UNPACK_ROW_LENGTH,0),t.pixelStorei(e.UNPACK_SKIP_PIXELS,0),t.pixelStorei(e.UNPACK_SKIP_ROWS,0);let l=o?G.oldOf(s):An?.shownOf(s)??G.nowOf(s);e.texSubImage2D(e.TEXTURE_2D,0,s[0],s[1],s[2]-s[0],s[3]-s[1],e.RGBA,e.UNSIGNED_BYTE,l),ne(l.buffer)}jn.clear()},Fn=e=>{if(!An||!On)return;let t=An.step(Math.max(1,Math.round(255*Math.min(.1,e)/ni)));t&&Nn(On,t)},Rn=-1,zn=null,Bn={key:[],now:[],drift:[0,0],seconds:0,quiet:0,drawn:!1},Vn=null,Un=null,Kn=[],qn=null,Jn=[0,0],Xn=[],Zn=()=>{let e=nn.uMistLamps.value,t=[...Qn?[{x:Qn.x,z:Qn.z,reach:Math.max(ti,9)}]:[],...Xn];e.forEach((e,n)=>{let r=t[n];r?e.set(r.x,r.z,r.reach,1):e.set(0,0,0,0)})},Qn=null,tr=Math.max(v,S)>48,rr=null,ar=tr&&De&&Ed(i),or=oe&&tr,sr=(e,t=On!==null)=>yd({halfInk:e.halfInk,fine:or?`asked`:e.superSample>1,mist:t,big:tr,blocks:ar}),cr=()=>sr({halfInk:P,superSample:j}),lr=Dn(cr()),ur={...wn,uOut:{value:new $t(1,1)},uPR:{value:1}},fr=new Gn({glslVersion:on,defines:{...Sd},vertexShader:ed,fragmentShader:Ge,uniforms:ur,depthTest:!1,depthWrite:!1}),pr={tHeight:rn.tHeight,tDepth:rn.tDepth,uMap:rn.uMap,uMapRange:rn.uMapRange,uZOrigin:rn.uZOrigin,uZAxis:rn.uZAxis,uCanvas:rn.uCanvas,uFocal:rn.uFocal,uClip:rn.uClip},mr=Rl(pr,m,w),_r=an?ru(pr,m,w):null,yr=null,br={...wn,tColor:{value:null},tId:{value:null},tDepth:{value:null}},xr=new Gn({glslVersion:on,defines:Cd(!1),vertexShader:ed,fragmentShader:Ge,uniforms:br,depthTest:!1,depthWrite:!1,transparent:!0,blending:5,blendEquation:100,blendSrc:201,blendDst:205,blendSrcAlpha:201,blendDstAlpha:205}),Sr=()=>{let e=Math.max(1,Math.round(F*w)),t=Math.max(1,Math.round(I*w));return yr?(yr.width!==e||yr.height!==t)&&yr.setSize(e,t):(yr=new ir(e,t,{count:2,type:Or,format:Dr,minFilter:Hn,magFilter:Hn,generateMipmaps:!1,depthBuffer:!0,stencilBuffer:!1,colorSpace:``}),yr.depthTexture=new gn(e,t,Qt),yr.textures[0].minFilter=yr.textures[0].magFilter=In,br.tColor.value=yr.textures[0],br.tId.value=yr.textures[1],br.tDepth.value=yr.depthTexture),yr},wr={...en,uPaper:bn.uPaper,uInk:bn.uInk,uSeaWash:U(),uEye:U(),uRight:U(),uUp:U(),uForward:U(),uSlab:bn.uSlab,uSeaY:{value:c},uPxAngle:{value:.001},uFlat:{value:0},uShadowY:bn.uShadowY,uShadow:bn.uShadow},q=null,Tr=ue?3*2**-23:cg,Er=null,kr=()=>_e?xe:Er??=ce(Ce.width,Ce.height,ve),Ar=()=>{if(q)return q;let e=(e,t,n=!1)=>{let r=e.clone();return r.uniforms=t??e.uniforms,r.defines=wd(e.defines,ue,n),r};return q={surface:e(sn),bare:e(cn),movers:e(ln,void 0,!0),cap:e(un,void 0,!0),overlay:e(pn),sky:new Gn({glslVersion:on,vertexShader:_e?td(+!ue):ed,fragmentShader:B(Te(rd)),uniforms:wr,depthTest:_e,depthWrite:!1}),composite:e(lr),ink:e(fr,ur)},q},jr=null,Pr=null,zr=!1,Br=!1,Vr=!1,J=null,Hr=`orbit`,Wr=new Yn(60,1,.01,100);Wr.matrixAutoUpdate=!1;let Kr=new Cr;Kr.setAttribute(`position`,new Ln(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));let qr=V?jd(i,ed,Kr):null;qr&&(en.tHash.value=qr.hash,en.tMistHash.value=qr.mist);let Jr=e=>{let t=new nr(Kr,e);return t.frustumCulled=!1,t.matrixAutoUpdate=!1,t},Yr=Lr(),Qr=Lr(),ri=Jr(xn);ri.renderOrder=-1,Yr.add(ri);let ii=Lr(),oi=Jr(lr);ii.add(oi);let si=Jr(fr),ci=Lr().add(si),li=Lr().add(Jr(_n)),ui={tPacked:{value:xe.draw.texture}},mi=oe?new Gn({glslVersion:on,vertexShader:ed,fragmentShader:dd,uniforms:ui,depthTest:!1,depthWrite:!1}):null,bi=mi?Lr().add(Jr(mi)):null,Ci=Math.max(40,Math.max(v,S)/2+16),Mi=new Wn(-Ci,Ci,Ci,-Ci,1,120);Mi.position.set(v/2,80,S/2),Mi.up.set(0,0,-1),Mi.lookAt(v/2,0,S/2),Mi.updateMatrixWorld(!0);let Ni=!0,Pi=Math.max(v,S)>48?new Xc(pd().x0,pd().z0,pd().size):null,Fi=new Map;Pi&&(H.touched=new Set);let Ii=!1,Li=0,Ri=Math.max(v,S)>48,zi=new gr,Bi=new Float64Array(16),Vi=e=>{Mi.left=e?e[0]-v/2:-Ci,Mi.right=e?e[2]-v/2:Ci,Mi.top=e?S/2-e[1]:Ci,Mi.bottom=e?S/2-e[3]:-Ci,Mi.updateProjectionMatrix()},Hi=e=>{let t=H.touched;for(let n of Yi){let r=n.pool,i=r.changes;if(!i)continue;let a=n.mesh.visible,o=n.grounds;if(!a&&!o)i.length>0&&(r.changes=[]);else{if(o&&!a&&e.mark(...o),a&&!o&&e.mark(r.min[0],r.min[2],r.max[0],r.max[2]),i.length>0){for(let n of i)n.slot>0?t.add(n.slot):e.markBall(n.x,n.z,n.r);r.changes=[]}a?o?(o[0]=Math.min(o[0],r.min[0]),o[1]=Math.min(o[1],r.min[2]),o[2]=Math.max(o[2],r.max[0]),o[3]=Math.max(o[3],r.max[2])):n.grounds=[r.min[0],r.min[2],r.max[0],r.max[2]]:n.grounds=null}}if(t.size!==0){for(let n of t){let t=Fi.get(n);t&&(e.mark(...t),Fi.delete(n))}for(let n of Yi)if(n.pool.changes&&n.pool.slotted!==0&&n.mesh.visible)for(let r of n.pool.inOrder()){if(r.slot===0||!t.has(r.slot)||!qc(r,H.data,Ui))continue;let n=Fi.get(r.slot),i=Ui[0]-Ui[3],a=Ui[2]-Ui[3],o=Ui[0]+Ui[3],s=Ui[2]+Ui[3];e.mark(i,a,o,s),Fi.set(r.slot,n?[Math.min(n[0],i),Math.min(n[1],a),Math.max(n[2],o),Math.max(n[3],s)]:[i,a,o,s])}t.clear()}},Ui=new Float64Array(4),Wi=!1,Gi=()=>{if(i.setRenderTarget(gt),Wi||!Ct||!ss||bd&&!bd.done()||oe&&ju&&!zr)return;Wi=!0;let e=i.getContext(),t=i.properties.get(gt.texture).__webglTexture;t&&(e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,null,0),e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE?e.deleteTexture(t):e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0))},Y=()=>{let e=na.map(e=>e.mesh.visible);ri.visible=!1,st&&(st.solid.visible=!1),ct&&(ct.solid.visible=!1);for(let e of na)e.mesh.visible=!1;for(let e of ra)e.visible=!1;Pi&&Hi(Pi);let t=Pi?Pi.take():null;if(Yr.overrideMaterial=mn,t){let{x0:e,z0:n,size:r}=pd();gt.scissorTest=Et.scissorTest=!0;for(let a of t){gt.scissor.set(...Zc(a,e,n,r,mt,0)),Vi(a),Uc(zi.multiplyMatrices(Mi.projectionMatrix,Mi.matrixWorldInverse).elements,Bi);for(let e of Yi)e.see(Bi,H.data);Gi(),i.clear(!0,!0,!1),i.render(Yr,Mi);for(let e of Yi)e.whole()}Yr.overrideMaterial=null;for(let a of t)Et.scissor.set(...Zc(a,e,n,r,mt/2,qh)),i.setRenderTarget(Et),i.render(li,Ki);gt.scissorTest=Et.scissorTest=!1}else Pi&&Vi(null),Gi(),i.clear(!0,!0,!1),i.render(Yr,Mi),Yr.overrideMaterial=null,i.setRenderTarget(Et),i.render(li,Ki);ri.visible=!0,st&&(st.solid.visible=!0),ct&&(ct.solid.visible=!0),na.forEach((t,n)=>t.mesh.visible=e[n])},Ki=new Wn(-1,1,1,-1,0,1),qi=new Wn(-1,1,1,-1,70,330);qi.matrixAutoUpdate=!1;let Ji=new Map,Yi=[],Xi=i.getContext(),Zi=v>48||S>48,Qi=(e,t=sn,n=!e)=>{let r=new Ol(t,pn,e,typeof Xi.copyBufferSubData==`function`?Xi:null,Zi,n,Xe);Pi&&t!==ln&&(r.pool.changes=[]);let i=!1;return r.pool.woke=()=>{r.inUse||(r.inUse=!0,Yi.push(r),i||(i=!0,Yr.add(r.mesh),Qr.add(r.overlay)))},e||r.pool.woke(),r};for(let e of b())Ji.set(`${e.cx}:${e.cz}`,Qi(!0));let $i=Qi(!1,sn,e=>!e.startsWith(`i:`));$i.pool.reuse=Zi;let ea=Qi(!1,ln);ea.pool.reuse=v>48;let ta=Qi(!1,ln),na=[ea,ta],ra=na.map(e=>{let t=e.addView(un,`cut`);return t.renderOrder=1,Yr.add(t),t}),ia=u&&Zi&&ea.pool instanceof ol?new lu(ea.pool):null,aa=(e,t,n,r)=>{let[i,a]=nl(n)?[ta,ea]:[ea,ta];a.pool.remove(e),ia&&i===ta&&ia.remove(e),ia&&i===ea?ia.put(e,t,ea.pool.pack(n),r):i.pool.put(e,t,n,r)},oa=e=>{ia?.remove(e);for(let t of na)t.pool.remove(e)},sa=(e,t)=>{t.mover?oa(`i:${e}`):$i.pool.remove(`i:${e}`)},ca=Lr().add($i.addView(yn)),la=Lr().add(Jr(xr)),ua=[...Ji.values(),$i,...na];n.addEventListener(`webglcontextrestored`,()=>{v>48&&i.setClearColor(0,0),V&&pi(i.getContext());for(let e of ua)e.restored();Pi&&(Pi.all=!0),Wi=!1,qr?.bake(),Ut=H.dirty=!0,On&&Nn(On),kn&&Nn(kn),Vn?.pass.restored(),ut?.restored(),Zi&&Ns()});let da=Math.max(v,S)>48&&globalThis.__lcWhole!==!0,fa=new Set,pa=new Map,ma=new Set,ha=b(),ga=new Map(ha.map(e=>[yi(e),e])),_a=new Set,va=null,ya={left:0},ba=[],xa={terrain:null,by:new Map},Sa=new Map,Ca=null,wa=null,Ta={in:0,back:0,snap:0,jumps:0};if(da)for(let e of Ji.values())e.held=!0;let Ea=new Zf([Dh,Eh,Th,0],p,g,c-1,c+24),Da=new tp(Ea.total,e=>Ea.index(e),Ea.keys),Oa=Ea.countX(2),ka=Ea.countZ(2),Aa=Ea.countX(0),ja=Ea.countZ(0),Ma=Ea.countX(1),Na=Ea.countZ(1),Pa=(e,t)=>(t>>Th)*Oa+(e>>Th),Fa=Array(Oa*ka).fill(null),Ia=Array(Oa*ka).fill(null),La=Array(Aa*ja).fill(null),Ra=Array(Ma*Na).fill(null),za=e=>e===Dh?La:e===Eh?Ra:Ia,Ba=(e,t,n)=>n*(e===Dh?Aa:e===Eh?Ma:Oa)+t,Va=(e,t)=>{let n=e[t];return n||(n=e[t]=Qi(!0),n.off=!0,ua.push(n),Es(n)),n},Ha=null,Ua=[],Wa=e=>{e.length===Ua.length&&e.every((e,t)=>e===Ua[t])||(Ua.splice(0,Ua.length,...e),Ha||(Ha=Qi(!0),ua.push(Ha),Es(Ha)),e.length===0?Ha.pool.remove(`sea`):Ha.pool.put(`sea`,0,$f(e),0),oo=!0)},Ga=new Int32Array(Oa*ka),Ka=new Int32Array(Aa*ja),qa=new Int32Array(Ma*Na),Ja=(e,t)=>{let n=ga.get(e);n&&(Ga[Pa(n.cx,n.cz)]+=t,Ka[(n.cz>>Dh)*Aa+(n.cx>>Dh)]+=t,qa[(n.cz>>Eh)*Ma+(n.cx>>Eh)]+=t,Ya++)},Ya=0,Xa=new Float64Array(p*g).fill(NaN),Za=new Float64Array(p*g).fill(NaN),Qa=new Float64Array(p*g).fill(NaN),$a=new Float64Array(p*g).fill(NaN),eo=new Uint8Array(p*g),to=new Uint8Array(Oa*ka),no=new Uint8Array(Oa*ka),ro=new Uint8Array(Aa*ja),io=new Uint8Array(Ma*Na),ao=0,oo=!1,X={built:0,coarse:0,blocks:0,vector:0,traced:0,retried:0,drawn0:0,drawn2:0,drawn3:0,drawn4:0,swaps:0,holes:0,cuts:0,selectMs:0,selectMax:0,buildMax:0,syncBuilt:0,uploadMax:0,uploadKBMax:0,fitMax:0,postMax:0,syncMax:0,dropped:0},so=typeof Worker<`u`,co=null,lo=!1,uo=new Int32Array(Ea.total),fo=new Int32Array(p*g),po=new Map,mo=new Map,ho=new Int8Array(Ea.total).fill(-1),go=new Float64Array(Ea.total).fill(NaN),_o=1,vo=new re(Rh),yo=0,bo=!0,xo=rp([]),So=e=>e.cz*p+e.cx,Co=Array(p*g).fill(``);for(let e of ha)Co[So(e)]=yi(e);let wo=e=>{let t=ga.get(e);if(!t)return;let n=Fa[Pa(t.cx,t.cz)];n&&(n.pool.remove(`f:s:${e}`),n.pool.remove(`f:t:${e}`),n.pool.entries.size===0&&n.pool.release()),Xa[So(t)]=NaN,Za[So(t)]=NaN,Da.drop(If(0,t.cx,t.cz)),uo[Ea.index(If(0,t.cx,t.cz))]=0};globalThis.__lcMovers=ea.pool;let To=(e,t)=>`${Math.floor(e/16)}:${Math.floor(t/16)}`,Eo=Ep($i.pool,H,(e,t)=>kt(e,t).build()),Do=new Map,Oo=new Map,ko=new Map,Ao=new Map,jo=new Map,Z=null,Mo=null,No=null,Po=e=>{if(!e||e===Mo)return;let t=Math.round(Math.sqrt(e.length));if(t*t!==e.length||t%2)return;Mo=e;let n=t/2,r=new Uint8Array(n*n*2);for(let i=0;i<n;i++)for(let a=0;a<n;a++){let o=0;for(let n=0;n<2;n++)for(let r=0;r<2;r++)o+=e[a*2+r+(i*2+n)*t];let s=(a+i*n)*2;r[s]=Math.round(o/4),r[s+1]=Math.round((Oi((a+.5)*2,(i+.5)*2)*.5+.5)*255)}No?.dispose(),No=new qt(r,n,n,Sn,Or),No.magFilter=No.minFilter=In,No.wrapS=No.wrapT=Tn,No.needsUpdate=!0,rn.tSeaDepth.value=No,rn.uSeaDepth.value.set(1/t,1)},Fo=null,Io=null,Lo=null,Ro=new Map,zo=null,Bo=s(),Vo=sg(),Ho=0,Uo={generators:0,layers:0,parts:0,view:0,structures:0,vertices:0},Wo={...Uo},Go=()=>(Uo.generators=Uo.layers=Uo.parts=Uo.structures=Uo.vertices=0,performance.now()),Ko=e=>{Ho=performance.now()-e,Uo.view=Math.max(0,Ho-Uo.generators-Uo.layers-Uo.parts),Wo={...Uo}},qo=new Set,Jo=new re(10),Yo=new re(Zh),Xo=new re(4),Zo=new re(6),Qo=new re(1),$o=new re(3),es=new Map,ts=0,ns=!1,rs=new Map,is=new Map,as=(e,t)=>{H.setVisible(e,t);let n=t&&is.size>0?is.get(e):void 0;if(!n)return;is.delete(e);let r=ko.get(n.item.id);r?.slot===e&&!r.drawn&&!rs.has(n.item.id)&&rs.set(n.item.id,n)},os=`waiting`,ss=!1,cs=null,ls=-1,us=0,ds=[],fs=[],ps=()=>F/I,ms=()=>null,hs=Le({yaw:45,pitch:35,zoom:1.6,target:[v/2,1,S/2]},ps()),gs=hs,Q=Be(gs,F,I),_s=null,vs=0,ys=()=>On!==null&&v>48,bs=$e,xs=null,Ss=.4,Cs=e=>ys()&&bs.k>0?Ze(e,We(bs.k)):e,ws=()=>{Q=Be(Cs(gs),F,I),qi.left=-Q.halfW,qi.right=Q.halfW,qi.top=Q.halfH,qi.bottom=-Q.halfH,v>48?(vs=Ve(Cs(gs),F,I),qi.near=200-vs,qi.far=200+vs):vs!==0&&(vs=0,qi.near=70,qi.far=330),qi.updateProjectionMatrix();let{right:e,up:t,forward:n,eye:r}=Q;qi.matrix.set(e[0],t[0],-n[0],r[0],e[1],t[1],-n[1],r[1],e[2],t[2],-n[2],r[2],0,0,0,1),qi.matrixWorldNeedsUpdate=!0,qi.updateMatrixWorld(!0)},Ts=()=>{if(!jr){J=null;return}let e=J=Ie(jr,F,I,Math.max(v,S)>48);Wr.fov=Math.atan(e.tanY)*2*180/Math.PI,Wr.aspect=F/I,Wr.near=e.near,Wr.far=e.far,Wr.updateProjectionMatrix();let{right:t,up:n,forward:r,eye:i}=e;Wr.matrix.set(t[0],n[0],-r[0],i[0],t[1],n[1],-r[1],i[1],t[2],n[2],-r[2],i[2],0,0,0,1),Wr.matrixWorldNeedsUpdate=!0,Wr.updateMatrixWorld(!0)},Es=(e,t=Hr===`fly`?Ar():null)=>{e.mesh.material=e===ea||e===ta?t?.movers??ln:dn?t?.bare??cn:t?.surface??sn,e.overlay.material=t?.overlay??pn},Ds=()=>{let e=Hr===`fly`?Ar():null;for(let t of ua)Es(t,e);for(let t of ra)t.material=e?.cap??un;ri.material=e?.sky??xn,ri.renderOrder=e&&_e?1e6:-1,oi.material=e?.composite??lr,si.material=e?.ink??fr,mr.perspective(e?{PERSP:1,...ue?{REVZ:1}:{}}:null),_r?.perspective(e?wd({},ue):null)},Os=e=>{if(Hr===e)return;Hr=e,Ds();let t=e===`fly`?kr():xe;wn.tColor.value=t.out.textures[0],wn.tId.value=t.out.textures[1],wn.tDepth.value=t.depth,rn.tDepth.value=t.depth},ks=()=>{let e=Math.max(1,Math.round(F*w)),t=Math.max(1,Math.round(I*w)),n=Math.max(1,Math.round(e*j)),r=Math.max(1,Math.round(t*j));for(let e of Er?[xe,Er]:[xe])e.out.setSize(n,r),e.draw!==e.out&&e.draw.setSize(n,r);P&&ft().setSize(Math.max(1,e>>1),Math.max(1,t>>1)),rr?.resize(e,t,w)},As=e=>{let t=e.halfInk!==P||!or&&e.superSample>1!=j>1;cs=null,oe&&t&&ss&&!sd(e)?cs=e:(w=e.pixelRatio,j=e.superSample,P=e.halfInk,wn.uFineInk.value=+(j>1),i.setPixelRatio(w),i.setSize(F,I,!1),ks(),t&&(lr.defines=cr(),lr.needsUpdate=!0,q&&(q.composite.defines=wd(lr.defines,ue),q.composite.needsUpdate=!0)))},js=()=>{Ca=null,Gs.clear(),Eo.clear();for(let e of Ji.values())e.pool.clear(),e.held=da;for(let e of[Fa,Ia,Ra,La])for(let t of e)t?.pool.release();for(let e of Ea.keys)Da.drop(e);_a.clear(),Ga.fill(0),Ka.fill(0),qa.fill(0),eo.fill(0),Xa.fill(NaN),Za.fill(NaN),va=null,wa=null,ma.clear();for(let e of Do.values())e.alive=!1,H.release(e.slot);Do.clear(),es.clear(),Oo.clear(),Ao.clear(),jo.clear();for(let[e,t]of ko)sa(e,t),H.release(t.slot);ko.clear(),rs.clear(),is.clear(),$l?.clear(),Ro.clear(),Io=Lo=null},Ms=()=>{Ca=null;for(let e of Do.values())e.hash=NaN;for(let e of Oo.values())e.hash=NaN;for(let e of ko.values())e.hash=NaN;es.clear(),Ao.clear(),jo.clear()},Ns=()=>{for(let e of[Fa,Ia,Ra,La])for(let t of e)t?.pool.release();for(let e of Ea.keys)Da.drop(e);if(uo.fill(0),Xa.fill(NaN),Za.fill(NaN),va){let e=yi(va.chunk);va=null,_a.delete(e)&&Ja(e,-1)}for(let e of Oo.values())ql(e.anchors,{});Oo.clear();for(let e of Do.values())e.hash=NaN;if(es.clear(),Ya++,Ca=null,!Z||(Vs(Z),Gl(),!($i.pool instanceof ol)||!Fo))return;let[e,t]=jl(),n=[];for(let r of Fo.props){let i=ko.get(r.id);i?.drawn&&!i.mover&&n.push([Math.hypot(i.base[12]-e,i.base[14]-t),r,i])}for(let[,e,t]of n.sort((e,t)=>e[0]-t[0]))t.drawn=!1,rs.set(e.id,{item:e,span:t.span})},Ps=()=>{if(s()===Bo)return!1;Bo=s();let e=sg();return e!==Vo&&(Vo=e,!0)},Fs=(e,t)=>{let{generators:n,parts:r}=zo;es.delete(e.id);let i=performance.now(),a=n.build(e,t,r);return Uo.generators+=performance.now()-i,Bs(e,a)},Is=(e,t,n)=>{if(!da)return Fs(e,t);let r=Ls?.take(e);if(r)return es.delete(e.id),r.ms>12&&fa.add(e.id),Bs(e,r,r.packed);let{generators:i,parts:a}=zo,o=es.get(e.id);o&&o.hash===e.hash||es.set(e.id,o={hash:e.hash,it:i.steps(e,t,a),ms:0});let s=performance.now();if(!o.out){let t=o.it.next();for(;!t.done&&performance.now()<n;)t=o.it.next();let r=performance.now()-s;if(Uo.generators+=r,o.ms+=r,!t.done)return null;if(t.value.mesh.position.length/3<=32768)return es.delete(e.id),o.ms>12&&fa.add(e.id),Bs(e,t.value);if(o.out=t.value,o.packing=Vc(t.value.mesh),performance.now()>=n)return null}let c=o.packing.next();for(;!c.done&&performance.now()<n;)c=o.packing.next();return o.ms+=performance.now()-s,c.done?(es.delete(e.id),o.ms>12&&fa.add(e.id),Bs(e,o.out,c.value)):null},Ls=null,Rs=e=>Ls!==null&&es.get(e.id)?.hash!==e.hash&&Ls.ask(e)===`waits`,zs=(e,t,n,r)=>{if(!Ls||r===1/0)return Sc(e,n,r);let i=[],a=[];for(let n of e){let e=t(n);(e&&Rs(e)?a:i).push(n)}return i.length>0?[...Sc(i,n,r),...a]:a},Bs=(e,t,n)=>{let r=Do.get(e.id);Uo.structures++,Uo.vertices+=n?n.count:t.mesh.position.length/3;let i=pp(e);r&&r.chunk!==i&&Ji.get(r.chunk).pool.remove(`s:${e.id}`);let a=Ji.get(i).pool;n?a.putPacked(`s:${e.id}`,e.hash,n,r?.slot??0):a.put(`s:${e.id}`,e.hash,t.mesh,r?.slot??0);let o=!r||!bc(r.anchors,t.anchors);return ql(r?.anchors,t.anchors),r?(r.hash=e.hash,r.chunk=i,r.anchors=t.anchors,r.cells=e.cells,r.edges=e.edges):Do.set(e.id,{hash:e.hash,chunk:i,anchors:t.anchors,cells:e.cells,edges:e.edges,slot:0,lifts:0,alive:!0}),da&&!Qs(i)&&$s(t),o},Vs=(e,t=!1,n=!0)=>{let r=At(e);zo&&r.generators===zo.generators&&r.parts===zo.parts||(js(),zo=r),Ps()&&(Ms(),t=!1);let i=Ca,a=da&&i?vp(i,e):null;if(Ca=e,a)for(let t of a.gone)t.forEach((t,n)=>{let r=Do.get(n);r&&!e.structures.has(n)&&Hs(n,r)});else for(let[t,n]of Do)e.structures.has(t)||Hs(t,n);if(da){Di(e.world),a?gp(Sa,e,a.chunks):(Sa=hp(e),pa.clear());let[t,n]=jl(),r=dl();for(let e of a?a.chunks:Sa.keys()){let i=(Sa.get(e)??[]).filter(e=>e.cells.length>=150);i.length===0?pa.delete(e):(pa.set(e,i),wi(ga.get(e),t,n,r)<=160&&ma.add(e))}}let o=new Map,s=n=>{let r=Do.get(n.id);if(r&&r.hash===n.hash)return;if(da){let e=pp(n),t=n.cells.length>=150&&ma.has(e);if(!_a.has(e)&&!t){r&&Hs(n.id,r);return}if(!r&&!t&&va&&yi(va.chunk)===e)return}let a=t===!0||t===`waiting`&&qo.has(n.id);a&&r&&yc(r.cells,n.cells)&&yc(r.edges,n.edges)||da&&!r&&(t===!0||a&&i?.structures.get(n.id)?.hash===n.hash)?o.set(n.id,n):Fs(n,e)};if(a){for(let e of a.come)e.forEach(s);for(let t of[...qo]){let n=e.structures.get(t);n&&s(n)}}else e.structures.forEach(s);let c=vc(qo,[...o.keys()]),l=t===!0&&n?da?Zo.budget():6:0;if(qo=new Set(l>0?zs(c,e=>o.get(e),(t,n)=>Is(o.get(t),e,n)!==null,l):c),a?.layers){Ws=i&&t!==!0?he(i.terrain,e.terrain):null;for(let t of a.layers)_a.has(Co[t])&&Xs(ha[t],e);Ws=null}else for(let t of ha)(!da||_a.has(yi(t)))&&Xs(t,e);da&&fc(e,t!==!0,a?.chunks??null)},Hs=(e,t)=>{fa.delete(e),Ji.get(t.chunk).pool.remove(`s:${e}`),t.alive=!1,H.release(t.slot),ql(t.anchors,{}),Do.delete(e),es.delete(e),qo.delete(e)},Us=e=>{if(r.storm===!1)return`all`;let t=r.stormAt;return t&&Math.hypot((e.x0+e.x1+1)/2-t.x,(e.z0+e.z1+1)/2-t.z)>Ch?`all`:`lawn`},Ws=null,Gs=new Set,Ks=0,qs=(e,t,n,r)=>{let i=r%v,a=r/v|0;return i>=e.x0-1&&i<=e.x1+1&&a>=t-1&&a<=n+1},Js=(e,t,n=1/0)=>{let r=yi(e),i=`l:terrain:${r}`,a=Ot.hash(e,t);if(Oo.get(i)?.hash===a)return;let o=performance.now(),s=Ji.get(r).pool,c=Oo.has(i)?Ws:null,l=!1;for(let i=0;i<4;i++){let[a,o]=ip(e,i),u=`l:terrain#${i}:${r}`;if(a>o)continue;let d=wt(e,t,a,o);if(Oo.get(u)?.hash===d)continue;if(performance.now()>n||c&&c.length>0&&Oo.has(u)&&!c.some(t=>qs(e,a,o,t))){l=!0;continue}let f=yt(e,t,a,o,Us(e));Uo.vertices+=f.position.length/3,s.put(u,d,f,0),Oo.set(u,{hash:d,anchors:{}})}l?(Gs.size===0&&(Ks=o),Gs.add(r),Oo.set(i,{hash:NaN,anchors:{}})):(Oo.set(i,{hash:a,anchors:{}}),Gs.delete(r)),Uo.layers+=performance.now()-o},Ys=(e,t)=>{if(Gs.size===0||t&&performance.now()-Ks<250)return;let n=performance.now()+ee(3);for(let t of Gs)if(!_a.has(t)||!Oo.has(`l:terrain:${t}`)?Gs.delete(t):Js(ga.get(t),e,n),performance.now()>n)break;Ks=performance.now()},Xs=(e,t)=>{let{generators:n,parts:r}=zo,i=yi(e),a=va&&va.chunk===e&&va.terrain!==null&&!Oo.has(`l:terrain:${i}`)?va.terrain:null;for(let o of n.layers()){if(a!==null&&o===Ot&&o.hash(e,t)===a)continue;if(da&&o===Ot){Js(e,t);continue}let n=`l:${o.layer}:${i}`,s=performance.now(),c=o.hash(e,t),l=Oo.get(n),u=l&&l.hash===c?null:o.build(e,t,r);Uo.layers+=performance.now()-s,u&&(Uo.vertices+=u.mesh.position.length/3,Ji.get(i).pool.put(n,c,u.mesh,0),ql(l?.anchors,u.anchors),Oo.set(n,{hash:c,anchors:u.anchors}))}},Qs=e=>_a.has(e)&&(!va||yi(va.chunk)!==e),$s=e=>{for(let t in e.anchors)Ro.delete(t)},ec=new Set,tc=()=>{for(let e of ec)e.pool.fit();ec.clear()},nc=(e,t)=>{let n=yi(e);xa.terrain!==t.terrain&&(xa.terrain=t.terrain,xa.by.clear());let r=xa.by.get(n);r===void 0&&xa.by.set(n,r=gi(e,t.terrain));for(let n of vt(t.terrain,t.world,e))r=d(r,n);let i=s();Qa[So(e)]=Ti(e,Sa.get(n)??[],t.terrain,i,r),$a[So(e)]=d(i,r)},rc=e=>{let t=Lf(e),n=1<<t,r=d(29043,t,Rf(e),zf(e));for(let t=zf(e)*n;t<Math.min(g,zf(e)*n+n);t++)for(let i=Rf(e)*n;i<Math.min(p,Rf(e)*n+n);i++)r=d(r,Qa[t*p+i]);return r},ac=e=>{let t=Lf(e),n=1<<t,r=d(6733,t,Rf(e),zf(e));for(let t=zf(e)*n;t<Math.min(g,zf(e)*n+n);t++)for(let i=Rf(e)*n;i<Math.min(p,Rf(e)*n+n);i++){let e=$a[t*p+i];if(Number.isNaN(e))return NaN;r=d(r,e)}return r},cc=[],lc=-1/0,uc=-1/0,dc=e=>{if(cc.length===0||!lo||co)return;let t=performance.now()+3;for(;cc.length>0&&performance.now()<t;){let t=cc.pop();!eo[t]&&Number.isNaN(Xa[t])&&_c(ha[t],e)}tc()},fc=(e,t,n)=>{let r=new Set,[i,a]=jl();n||(cc=[]);for(let o of n?[...n].map(e=>ga.get(e)):ha){let s=So(o),c=Qa[s];if(t&&so&&!n&&!ss&&wi(o,i,a,0)>200?(nc(o,e),cc.push(s)):t&&(!eo[s]||va?.chunk===o)?_c(o,e):(nc(o,e),Number.isNaN(Xa[s])||Xa[s]===Qa[s]&&Za[s]===$a[s]||Da.stale(If(0,o.cx,o.cz))),n&&Qa[s]!==c)for(let e of[Th,Eh,Dh])r.add(If(e,o.cx>>e,o.cz>>e))}for(let e of n?r:Ea.keys)Lf(e)!==0&&Da.ready(e)&&Da.hash[Ea.index(e)]!==rc(e)&&Da.stale(e);if(bo=!0,!so)for(let t=0;t<ja;t++)for(let n=0;n<Aa;n++)Da.ready(If(Dh,n,t))||gc(If(Dh,n,t),e);tc()},pc=(e,t=[])=>{t.length=0;let n=1<<Lf(e);for(let r=zf(e)*n;r<Math.min(g,zf(e)*n+n);r++)for(let i=Rf(e)*n;i<Math.min(p,Rf(e)*n+n);i++){let e=Sa.get(Co[r*p+i]);if(e)for(let n of mc(e))t.push(n)}return t},$=e=>{if(v<=48)return[];let t=16<<Lf(e),n=Rf(e)*t,r=zf(e)*t;return ei.filter(e=>e[0]<n+t&&e[2]>n&&e[1]<r+t&&e[3]>r)},mc=e=>{let t=Z?.world;if(!t||O(t).length===0)return e;let n=e=>me(t.blocks.get(e)?.ruin)===3;return e.some(e=>e.cells.some(n))?e.flatMap(e=>{let t=e.cells.filter(e=>!n(e));return t.length===e.cells.length?[e]:t.length?[{...e,cells:t}]:[]}):e},hc=[],gc=(e,t)=>{let n=Lf(e),r=Rf(e),i=zf(e);if(n===0){let e=ga.get(`${r}:${i}`);e&&!eo[So(e)]&&_c(e,t);return}let a=16<<n,o=Va(za(n),Ba(n,r,i)),s=rc(e),c;if(n===Th){let n=zd(r*a,i*a,a,Oh,t.terrain,pc(e),$(e));o.pool.put(`t`,s,n.mesh,0),c=n.error}else{let l=Ff(r*a,i*a,a,n===Dh?Mh:jh,n===Dh?Ah:kh,t.terrain,pc(e),$(e));o.pool.put(`t`,s,l.land.mesh,0),l.pieces?o.pool.put(`p`,s,l.pieces,0):o.pool.remove(`p`),c=l.error,X.vector++,X.traced++}o.pool.fit(),Da.set(e,o.pool.count*26,s,c),X.built++,n===Dh?X.blocks++:n===Th&&X.coarse++},_c=(e,t)=>{let n=yi(e),r=So(e);nc(e,t);let i=Va(Fa,Pa(e.cx,e.cz)),a=!1;Xa[r]!==Qa[r]&&(Xa[r]=Qa[r],i.pool.put(`f:s:${n}`,Qa[r],xi(mc(Sa.get(n)??[]),t.terrain),0),a=!0),Za[r]!==$a[r]&&(Za[r]=$a[r],i.pool.put(`f:t:${n}`,$a[r],_i(e,t.terrain,xt(vt(t.terrain,t.world,e))),0),a=!0),a&&(ec.add(i),uo[Ea.index(If(0,e.cx,e.cz))]=0,ss&&X.syncBuilt++);let o=i.pool.entries.get(`f:s:${n}`),s=i.pool.entries.get(`f:t:${n}`);Da.set(If(0,e.cx,e.cz),((o?.count??0)+(s?.count??0))*26,d(Qa[r],$a[r]),0),a&&X.built++},Cc=(e,t)=>{let n=e.cx>>Th,r=e.cz>>Th;for(let e=r<<Th;e<Math.min(g,r+1<<Th);e++)for(let r=n<<Th;r<Math.min(p,n+1<<Th);r++){let n=e*p+r;eo[n]||!Number.isNaN(Xa[n])&&Da.ready(If(0,r,e))||_c(ha[n],t)}tc()},Tc=()=>{if(!Z)return;if(dc(Z),so){Hc(Z);return}if(Ea.wantedCount===0)return;let e=$o.budget();if(e<=0)return;let t=performance.now();for(let n=Ea.takeBest();n>=0&&((!Da.ready(n)||Da.isStale(n))&&gc(n,Z),!(performance.now()-t>=e));n=Ea.takeBest());if(tc(),X.buildMax=Math.max(X.buildMax,performance.now()-t),Pc){for(let e of Pc.keys)Da.touch(e,ao);t>Pc.till&&(Pc=null)}Da.evict(Ih(),ao,Dc,Ec)},Ec=e=>Lf(e)===Dh,Dc=e=>{let t=Lf(e),n=Rf(e),r=zf(e);uo[Ea.index(e)]=0,t===0?wo(`${n}:${r}`):(t===Th||t===Eh)&&za(t)[Ba(t,n,r)]?.pool.release()},Ac=()=>(!co&&!lo&&so&&ss&&(lo=!0,co=u&&Zi?up.create(Math.min(2,lp(navigator.hardwareConcurrency))):up.create()),co),jc=(e,t)=>{e.syncStyle();let n=t.terrain;if(e.has(n))return;let r=performance.now();e.syncTerrain(n),X.syncMax=Math.max(X.syncMax,performance.now()-r)},Mc=(e,t)=>({count:t.count,...op(e,t.at,t.count),mist:t.mist,min:t.min,max:t.max}),Nc=(e,t,n)=>{let r=Ea.index(t);if(r<0||uo[r]!==0||Da.ready(t)&&!Da.isStale(t))return!0;let i=Lf(t),a=Rf(t),o=zf(t),s=_o++;if(i===0){let i=ga.get(`${a}:${o}`);if(!i||eo[So(i)])return!0;let c=So(i);nc(i,n);let l=Xa[c]!==Qa[c],u=Za[c]!==$a[c];if(!l&&!u)return Da.set(t,Da.bytes[r],d(Qa[c],$a[c]),0),!0;if(!e.post({kind:`chunk`,id:s,cx:a,cz:o,sil:l,land:u,taken:vt(n.terrain,n.world,i),structures:l?rp(mc(Sa.get(`${a}:${o}`)??[])):xo}))return!1;mo.set(s,{key:t,idx:r,sil:l?Qa[c]:NaN,land:u?$a[c]:NaN,hash:0,park:!1})}else if(i===Th){let n=16<<i;if(!e.post({kind:`coarse`,id:s,x0:a*n,z0:o*n,side:n,step:Oh,structures:rp(pc(t,hc)),whole:$(t)}))return!1;mo.set(s,{key:t,idx:r,sil:NaN,land:NaN,hash:rc(t),park:!1})}else{let n=16<<i,c=i===Dh,l=ac(t),u={kind:`vector`,id:s,key:t,land:l,x0:a*n,z0:o*n,side:n,tol:c?Mh:jh,step:c?Ah:kh,structures:rp(pc(t,hc)),whole:$(t)};if(!e.post(u,go[r]===l?ho[r]:-1))return!1;mo.set(s,{key:t,idx:r,sil:NaN,land:l,hash:rc(t),park:!1})}return uo[r]=s,!0},Pc=null,Fc=(e,t,n,r)=>{let i=yi(e),a=So(e),o=Va(Fa,Pa(e.cx,e.cz)),s=t.parts[0],c=t.parts[1];s&&(o.pool.putPacked(`f:s:${i}`,n,Mc(t.buffer,s),0),Xa[a]=n),c&&(o.pool.putPacked(`f:t:${i}`,r,Mc(t.buffer,c),0),Za[a]=r),ec.add(o),X.built++;let l=If(0,e.cx,e.cz);if(Number.isNaN(Xa[a])||Number.isNaN(Za[a]))return;let u=o.pool.entries.get(`f:s:${i}`),f=o.pool.entries.get(`f:t:${i}`);Da.set(l,((u?.count??0)+(f?.count??0))*26,d(Xa[a],Za[a]),0),(Xa[a]!==Qa[a]||Za[a]!==$a[a])&&Da.stale(l)},Ic=(e,t)=>{let n=e.key,r=Lf(n),i=Rf(n),a=zf(n),o=0;for(let e of t.parts)e&&(o+=e.count);if(r===0){let n=ga.get(`${i}:${a}`);return!n||eo[So(n)]?0:(Fc(n,t,e.sil,e.land),o*26)}let s=t.parts[0];if(!s)return 0;let c=Va(za(r),Ba(r,i,a));if(c.pool.putPacked(`t`,e.hash,Mc(t.buffer,s),0),r!==Th){let n=t.parts[1];n?c.pool.putPacked(`p`,e.hash,Mc(t.buffer,n),0):c.pool.remove(`p`),X.vector++,ho[e.idx]=t.from,go[e.idx]=e.land,t.traced&&X.traced++,X.retried+=t.retried??0}return ec.add(c),Da.set(n,o*26,e.hash,t.error),e.hash!==rc(n)&&Da.stale(n),X.built++,r===Dh?X.blocks++:r===Th&&X.coarse++,o*26},Lc=e=>{let t=mo.get(e.id);if(!t||t.park)return!1;let n=Lf(t.key),r=Rf(t.key),i=zf(t.key);return n===0?Fa[Pa(r,i)]===null:za(n)[Ba(n,r,i)]===null},Rc=[],zc=e=>{Zi?Rc.push(e):co?.recycle(e)},Bc=e=>{let t=po.get(e);t&&(po.delete(e),zc(t.r))},Hc=e=>{let t=Ac();if(!t)return;let n=performance.now(),r=t.done.length>0?vo.budget(n):0,i=0,a=!1,o=0;for(;t.done.length>0&&!(a&&(i>=zh||performance.now()-n>=r)||Lc(t.done[0])&&o++>0);){let n=t.done.shift(),r=mo.get(n.id);if(mo.delete(n.id),!r){let e=[...Qc.values()].find(e=>e.id===n.id);if(e){e.r=n;continue}}if(r?.park){let e=r.idx;if(fo[e]===n.id&&!n.failed){fo[e]=0,Bc(e),po.set(e,{r:n,sil:r.sil,land:r.land}),po.size>Uh&&Bc(po.keys().next().value);continue}fo[e]===n.id&&(fo[e]=0),zc(n)}else!r||uo[r.idx]!==n.id?(X.dropped++,zc(n)):(uo[r.idx]=0,n.failed?(console.warn(`tile build failed in a worker; built on the main thread`,n.failed),gc(r.key,e),a=!0):(i+=Ic(r,n),a=!0,zc(n)))}a&&(yo=n);let s=performance.now()-n;if(X.uploadMax=Math.max(X.uploadMax,s),X.uploadKBMax=Math.max(X.uploadKBMax,i/1024),ec.size>0&&t.done.length===0&&n-yo>Wh){let e=performance.now();for(let t of ec)if(t.pool.fit(),ec.delete(t),performance.now()-e>=Gh)break;X.fitMax=Math.max(X.fitMax,performance.now()-e)}if(t.done.length>=2*t.count){X.buildMax=Math.max(X.buildMax,performance.now()-n);return}let c=performance.now();if(bo&&t.free()>0){jc(t,e),bo=!1;for(let n=0;n<ja;n++)for(let r=0;r<Aa;r++){let i=If(Dh,r,n);Da.ready(i)&&!Da.isStale(i)||uo[Ea.index(i)]!==0||t.free()!==0&&Nc(t,i,e)||(bo=!0)}}if(Pc&&t.free()>0){jc(t,e);for(let n of Pc.keys)if(t.free()===0||!Nc(t,n,e)&&Lf(n)<Eh)break}if(Ur()&&(lc=n),Ea.wantedCount>0&&t.free()>0){jc(t,e);for(let r=Ea.takeBest();r>=0;r=t.free()>0?Ea.takeBest():-1){if(u&&Zi&&Lf(r)===0&&n-lc<15e3&&!Ea.missing.includes(r)){if(n-uc<40)break;uc=n}if(!Nc(t,r,e)&&Lf(r)<Eh)break}}if(X.postMax=Math.max(X.postMax,performance.now()-c),X.buildMax=Math.max(X.buildMax,performance.now()-n),Pc){for(let e of Pc.keys)Da.touch(e,ao);n>Pc.till&&(Pc=null)}Da.evict(Ih(),ao,Dc,Ec)},Wc=(e,t)=>{let n=co;if(!n||va?.chunk===e)return!0;let r=So(e);if(po.has(r))return!0;if(fo[r]!==0||n.free()===0)return!1;jc(n,t),nc(e,t);let i=_o++;return n.post({kind:`chunk`,id:i,cx:e.cx,cz:e.cz,sil:!0,land:!0,taken:vt(t.terrain,t.world,e),structures:rp(mc(Sa.get(yi(e))??[]))})&&(mo.set(i,{key:If(0,e.cx,e.cz),idx:r,sil:Qa[r],land:$a[r],hash:0,park:!0}),fo[r]=i),!1},Gc=(e,t)=>{let n=yi(e),r=Ji.get(n);Ta.back++;for(let[e,t]of Do)t.chunk===n&&(fa.has(e)||t.cells.length>=150?($s(t),ma.add(n)):Hs(e,t));let i=`:${n}`;for(let[e,t]of Oo)e.endsWith(i)&&(ql(t.anchors,{}),Oo.delete(e),r.pool.remove(e));r.pool.entries.size===0&&r.pool.release(),r.held=!0,Dt(e),_a.delete(n)&&Ja(n,-1),eo[So(e)]=0,Ya++,va?.chunk===e&&(va=null);let a=po.get(So(e));a&&(Fc(e,a.r,a.sil,a.land),Bc(So(e))),_c(e,t),tc()},Kc=(e,t,n)=>{let r=r=>{let i=ga.get(r),a=wi(i,e,t,n),o=Pc?Math.min(a,wi(i,Pc.x,Pc.z)):a;return Ml&&wi(i,Ml.x,Ml.z)<=Ml.reach?0:o};for(let[e,t]of pa)if(!(ma.has(e)||r(e)>160)){ma.add(e);for(let e of t)Do.get(e.id)?.hash!==e.hash&&qo.add(e.id)}for(let e of ma){if(_a.has(e)||r(e)<=208)continue;ma.delete(e);for(let[t,n]of Do)n.chunk===e&&Hs(t,n);let t=Ji.get(e);t.pool.entries.size===0&&t.pool.release()}},Jc=e=>(Sa.get(e)??[]).filter(e=>Do.get(e.id)?.hash!==e.hash).map(e=>e.id),Yc=(e,t)=>{let n=yi(e);Cc(e,t),_a.has(n)||Ja(n,1),_a.add(n),Ta.in++,Ji.get(n).held=!0;let r=[],i=zo.generators.layers().find(e=>e===Ot),a=`l:terrain:${n}`,o=null,s=[];if(i&&!Oo.has(a)){o=i.hash(e,t);for(let i=0;i<4;i++){let[o,c]=ip(e,i);s.push(o>c?0:wt(e,t,o,c)),r.push(()=>{if(Oo.has(a)||o>c)return;let r=`l:terrain#${i}:${n}`;Ji.get(n).pool.put(r,0,yt(e,t,o,c,Us(e)),0),Oo.set(r,{hash:s[i],anchors:{}})})}let c=o;r.push(()=>{Oo.has(a)||Oo.set(a,{hash:c,anchors:{}})})}r.push(()=>Xs(e,Z??t)),va={chunk:e,tasks:r,queue:Jc(n),terrain:o,rows:s,pool:Ji.get(n),built:!1}},Qc=new Map,$c=e=>{let t=Qc.get(e);t?.r&&zc(t.r),Qc.delete(e)},el=(e,t,n)=>{let r=So(e),i=Qc.get(r),a=co;if(i&&i.hash===t)return!0;if(!a||a.free()===0)return!1;$c(r),jc(a,n);let o=_o++;return a.post({kind:`ground`,id:o,cx:e.cx,cz:e.cz,flat:Us(e),...ap(e,n.terrain,n.world),structures:xo})?(Qc.set(r,{id:o,hash:t,r:null}),!0):!1},tl=(e,t)=>{if(!co||!Z)return null;let n=Qc.get(So(e));return n?.r&&n.hash===t?n.r.failed?null:n.r:(n&&n.hash===t||el(e,t,Z),`waits`)},rl=(e,t)=>{if(co&&zo.generators.layers().includes(Ot)){for(let t of Qc.keys())va&&So(va.chunk)===t||e.some((e,n)=>n<8&&So(e)===t)||$c(t);for(let n=0,r=0,i=0;n<e.length&&r<4;n++){let a=e[n],o=yi(a);if(!(_a.has(o)||Oo.has(`l:terrain:${o}`))){if(r++,Ls)for(let e of Sa.get(o)??[])i<160&&Do.get(e.id)?.hash!==e.hash&&(i++,Rs(e));if(!el(a,Ot.hash(a,t),t))return}}}},il=(e,t)=>{let n=va,r=yi(n.chunk),i=performance.now();if(n.terrain!==null&&n.tasks.length>4){let e=tl(n.chunk,n.terrain);if(e===`waits`&&t!==1/0)return!1;if(e!==`waits`&&e!==null){let t=n.pool.pool;e.parts.forEach((i,a)=>{if(!i||Oo.has(`l:terrain:${r}`))return;let o=`l:terrain#${a}:${r}`;t.putPacked(o,0,Mc(e.buffer,i),0),Oo.set(o,{hash:n.rows[a],anchors:{}})}),Qc.delete(So(n.chunk)),Zi?ba.push([e,n.pool]):zc(e),n.tasks=n.tasks.slice(4)}}if(n.tasks.length>0&&(n.tasks=xc(n.tasks,e=>e(),t),n.tasks.length>0||performance.now()-i>=t)||(n.queue=zs(n.queue,t=>{let n=e.structures.get(t);return n&&pp(n)===r&&Do.get(t)?.hash!==n.hash?n:void 0},(t,n)=>{let i=e.structures.get(t);return!i||pp(i)!==r||Do.get(t)?.hash===i.hash||Is(i,e,n)!==null},t-(performance.now()-i)),n.queue.length>0)||(n.queue=Jc(r),n.queue.length>0))return!1;let a=n.pool.pool;if(a.fit(),a instanceof ol&&t!==1/0){let e=a.toSend;if(n.built=!0,e>ya.left)return!1;ya.left-=e}va=null;for(let e of Do.values())if(e.chunk===r)for(let t in e.anchors)Ro.set(t,e.anchors[t]);return n.pool.held=!1,eo[So(n.chunk)]=1,Ya++,wo(r),!0},al=()=>{if(jr){let e=jr.stream??Si(jr.eye,jr.yaw);return[e[0],e[1]]}return[gs.target[0],gs.target[2]]},sl=()=>hi({eye:jr!==null,streaming:da,zoom:gs.zoom,sinceMoved:performance.now()-cl}),cl=-1/0,ll=null,ul=(e,t)=>{(!ll||Math.hypot(e-ll[0],t-ll[1])>=1)&&(ll&&(cl=performance.now()),ll=[e,t])},dl=()=>jr?(jr.stream??Si(jr.eye,jr.yaw))[2]:0,fl=(t,n)=>{if(!n)return null;let r=n.structure===void 0?void 0:t.structures.get(n.structure);return r?pp(r):To(a(n.cell),e(n.cell))},pl=(t,n,r)=>r?`cell`in r?To(a(r.cell),e(r.cell)):fl(t,n.get(`socket`in r?r.socket:r.from)):null,ml=(e,t,n)=>{if(!n||!(`to`in n))return null;let r=fl(e,t.get(n.to));return r===fl(e,t.get(n.from))?null:r},hl=(e,t)=>{let n=e.get(t);return n||e.set(t,n={props:[],actors:[],sockets:[]}),n},gl=T(e=>{let t=new Map;for(let n of e.sockets){let r=fl(e,n);r&&hl(t,r).sockets.push(n.id)}return t}),_l=T(({dressing:e,shape:t})=>{let n=new Map,r=new Map([...t.sockets,...e.sockets].map(e=>[e.id,e]));for(let r of e.sockets){let e=fl(t,r);e&&hl(n,e).sockets.push(r.id)}let i=(e,i)=>{let a=pl(t,r,e.at),o=ml(t,r,e.at);a&&i(hl(n,a)).push(e),o&&i(hl(n,o)).push(e)};for(let t of e.props)i(t,e=>e.props);for(let t of e.actors)i(t,e=>e.actors);return n}),vl=e=>{if(!Z||!Fo)return;let t={props:[],actors:[],sockets:[]},n=e=>{e&&(t.props.push(...e.props),t.actors.push(...e.actors),t.sockets.push(...e.sockets))};for(let t of k(Z))n(gl(t).get(e));for(let t of D(Fo,Z))n(_l(t).get(e));return t},yl=new Map,bl=0,xl=0,Sl=0,Cl=null,wl=e=>{if(Cl){let e=Cl.next();e.done&&(e.value&&bl++,Cl=null)}else if(!(e-Sl<250)){Sl=e,xl++;for(let t of Ji.values()){let n=t.pool;if(n.capacity===0)continue;let r=yl.get(t);if(!r||r.edits!==n.edits){yl.set(t,{edits:n.edits,at:e});continue}let i=n.count-n.garbage;if(!(e-r.at<$h||n.capacity-i<=i*eg)){r.at=e,Cl=n.fitSteps(eg);return}}}},Tl=!1,El=0,Dl=1,kl=(e,t,n)=>{let r=Pe(e,[t,c,n],F,I);return r[2]>0?[r[0],r[1]]:[-1e4,-1e4]},Al=()=>ys()&&!jr&&(bs.on||bs.k>0),jl=()=>Al()?bs.on?wa??al():[hs.target[0],hs.target[2]]:!jr&&ss&&Math.hypot(hs.target[0]-gs.target[0],hs.target[2]-gs.target[2])>24?[hs.target[0],hs.target[2]]:al(),Ml=null,Nl=(e,t,n)=>{for(let r of ha){if(wi(r,e,t)>n)continue;let i=yi(r);if(!_a.has(i)||va&&yi(va.chunk)===i)return!1;for(let e of Sa.get(i)??[])if(Do.get(e.id)?.hash!==e.hash)return!1}return!0},Pl=!1,Fl={enter:[],leave:[]},Il=e=>{let t=Al();if(t&&bs.on&&!(Ml&&performance.now()<=Ml.till)){if(va){let t=yi(va.chunk);il(e,Xo.budget(performance.now()))&&zl.add(t)}Tc(),Vl();return}let[n,i]=jl(),a=!t&&(!wa||Math.hypot(n-wa[0],i-wa[1])>24);t||(wa=[n,i]);let o=dl();jr||ul(n,i),Kc(n,i,o);let s=jr&&!jr.stream?I/(2*Math.tan(jr.fov*Math.PI/360)):r.near&&!L()?r.near*6:1/0;Ml&&performance.now()>Ml.till&&(Ml=null);let c=vi(ha,_a,n,i,o,s,Fl,Ml,L()?.near);Pl=Ml!==null&&Nl(Ml.x,Ml.z,Ml.reach),sl()&&(c.enter.length=0);let l=[],u=performance.now();for(let t of c.leave){if(l.length>0&&performance.now()-u>ee(3))break;Wc(ga.get(t),e)&&(Gc(ga.get(t),e),l.push(t))}if(a&&Ta.jumps++,a&&!ss){if(va){let t=yi(va.chunk);il(e,1/0)&&l.push(t)}for(let t of c.enter){if(Math.hypot(wi(t,n,i),o)>40)break;Yc(t,e),Ta.snap++,il(e,1/0),l.push(yi(t))}}let d=performance.now(),f=e=>Math.hypot(wi(e,n,i),o)<=40;Tl=!sl()&&(c.enter[0]!==void 0&&f(c.enter[0])||va!==null&&f(va.chunk));let p=Tl;rl(c.enter,e);let m=p?Jo.budget(d):Xo.budget(d),h=0;for(;performance.now()-d<m;){if(!va){for(;h<c.enter.length&&_a.has(yi(c.enter[h]));)h++;if(h>=c.enter.length)break;Yc(c.enter[h],e)}let t=yi(va.chunk);if(!il(e,m-(performance.now()-d)))break;l.push(t)}Tc(),!va&&Qo.budget()>0&&wl(performance.now());for(let e of l)zl.add(e);Vl()},Ll=e=>{if(Fo)for(let t of e){zl.delete(t);let e=vl(t);e&&(Kl()?.forget(e.sockets,[...e.props,...e.actors].map(e=>e.id)),_u(Fo,!0,e))}},zl=new Set,Bl=new re(3),Vl=()=>{if(Fo||zl.clear(),zl.size===0)return;let e=performance.now(),t=ss?Bl.budget(e):1/0;if(t!==0){for(let n of[!0,!1])for(let r of zl)if(_a.has(r)===n&&(Ll([r]),performance.now()-e>t))return}},Hl=(e,t,n)=>`${t}:${e.id}:${e.hash}:${n.toFixed(3)}`,Ul=(e,t,n)=>{let r=Hl(e,t,n),i=Ao.get(r);if(!i){let a={plan:Z,span:n},o=performance.now();i=t===`prop`?zo.parts.prop(e,a):zo.parts.actor(e,a),Uo.parts+=performance.now()-o,Ao.set(r,i)}return i},Wl=(e,t,n)=>{let r=Ul(e,t,n);return r.mesh===_g?(Ao.delete(Hl(e,t,n)),Ul(e,t,n).mesh):r.mesh},Gl=()=>{Lo=Io??Lo,Io=null},Kl=()=>(!Io&&Z&&Lo&&(Io=Lo,Io.again(Z,Fo)),!Io&&Z&&(Io=ic({shape:Z,dressing:Fo,anchors:Ro,propOutput:(e,t)=>Ul(e,`prop`,t)})),Io),ql=(e,t)=>{if(e)for(let t in e)Ro.delete(t);for(let e in t)Ro.set(e,t[e])},Jl=new Set,Yl=(e,t,n)=>({get base(){return t()},setMatrix(t){let n=e();n>0&&H.setMatrix(n,t)},setVisible(t){let n=e();n>0&&as(n,t)},setParams(t,n,r,i){let a=e();a>0&&H.setParams(a,t,n,r,i),a>0&&i!==void 0&&i<-1.5?Jl.add(a):Jl.delete(a)},release(){Jl.delete(e()),n()}}),Xl=()=>{},Zl=(e,t)=>Yl(()=>ko.get(e)===t?t.slot:0,()=>t.base,Xl),Ql=(e,t,n)=>{let r=e.mover?`actor`:`prop`,i=Wl(t,r,n);H.setKind(e.slot,Ap(t.type,i)),e.mover?aa(`i:${t.id}`,e.hash,i,e.slot):$i.pool.put(`i:${t.id}`,e.hash,i,e.slot),e.drawn=!0,e.span=n;let a=Hl(t,r,n),o=Zi?Ao.get(a):void 0;o&&Ao.set(a,{...o,mesh:_g})},$l=u&&Zi&&da?new Map:null,eu={x:0,y:0,z:0,r:0,slot:0},tu=new Float64Array(4),nu=()=>jr?2*Math.max(0,dl()):Math.hypot(F,I)/Fe(gs,I),au=(e,t,n)=>{eu.slot=e.slot,qc(eu,H.data,tu)||(tu[0]=e.base[12],tu[2]=e.base[14]);let r=Math.hypot(tu[0]-t,tu[2]-n);return Ml?Math.min(r,Math.hypot(tu[0]-Ml.x,tu[2]-Ml.z)-Ml.reach):r},ou=0,su=null,cu=0,uu=0,du=0,fu=()=>{let e=Al();if(!$l||e&&bs.on)return;let[t,n]=jl(),r=e?0:nu(),i=Math.hypot(t-uu,n-du)>24;uu=t,du=n,i&&(su=null),su??=$l.entries();for(let e=i?$l.size:500;e>0;e--){let e=su.next();if(e.done){su=null;break}let[i,a]=e.value,o=ko.get(i);o&&au(o,t,n)>104+r||($l.delete(i),o&&rs.set(i,a))}if(!Fo||e)return;let a=Fo.props,o=Fo.actors,s=a.length+o.length;for(let e=Math.min(500,s);e>0;e--){cu>=s&&(cu=0);let e=cu<a.length?a[cu]:o[cu-a.length],i=ko.get(e.id);cu++,!i?.drawn||au(i,t,n)<=128+r||(sa(e.id,i),i.drawn=!1,$l.set(e.id,{item:e,span:i.span}))}},pu=()=>{if(rs.size===0&&os!==`building`)return;let e=os===`building`?performance.now()+Yh:v>48?performance.now()+Yo.budget():1/0,[t,n]=$l?jl():[0,0],r=$l&&!Al()?128+nu():1/0;for(let[i,a]of rs){let{item:o,span:s}=a,c=ko.get(i);if(c&&!H.isVisible(c.slot))v>48&&(rs.delete(i),is.set(c.slot,a));else if(c&&$l&&au(c,t,n)>r)rs.delete(i),$l.set(i,a);else{if(performance.now()>e)return;rs.delete(i),c&&Ql(c,o,s)}}os===`building`&&(os=`done`)},gu=new WeakSet,_u=(e,t=!1,n)=>{if(!t)for(let t of n?[n.props,n.actors]:[e.props,e.actors])for(let e of t)gu.delete(e);let r=n?null:new Set,i=n?null:new Set,a=Kl(),o=(e,o)=>{if(t&&gu.has(e))return;r?.add(e.id);let s=a.item(e.id),c=s?.span??0,l=s?.frame??ye(),u=e.hash*31+Math.round(c*1e3),d=ko.get(e.id);if(!d){let t=o===`actor`,n={hash:NaN,drawn:!1,mover:t,slot:H.alloc(t),base:l,handle:null,out:``,span:c};n.handle=Zl(e.id,n),ko.set(e.id,d=n)}if(!n||d.hash!==u){let t=Hl(e,o,c);i?.add(t),n&&d.out!==t&&Ao.delete(d.out),d.out=t}let f=d.hash===u&&yc(d.base,l);d.hash!==u&&(d.hash=u,d.drawn?Ql(d,e,c):($l?.delete(e.id),rs.set(e.id,{item:e,span:c}))),d.base=l,t&&f||(H.setMatrix(d.slot,l),as(d.slot,s!==null||e.at===null))};for(let t of n?.props??e.props)o(t,`prop`);for(let t of n?.actors??e.actors)o(t,`actor`);if(r&&i){for(let[e,t]of ko)r.has(e)||(sa(e,t),H.release(t.slot),ko.delete(e),rs.delete(e),$l?.delete(e));for(let e of Ao.keys())i.has(e)||Ao.delete(e)}},vu=(e,t,n=!1)=>{let r=new Set,i=[],a=[];for(let e of t.added){for(let t of e.props)r.add(t.id),i.push(t);for(let t of e.actors)r.add(t.id),a.push(t)}Fo=e,Io?.change(t.added,t.dropped);for(let e of t.dropped)for(let t of[...e.props,...e.actors]){let e=ko.get(t.id);e&&!r.has(t.id)&&(sa(t.id,e),H.release(e.slot),ko.delete(t.id),rs.delete(t.id),$l?.delete(t.id),Ao.delete(e.out))}if(!n)return _u(e,!1,{props:i,actors:a});let o=e=>e.filter(e=>ko.has(e.id)),s=e=>!ko.has(e.id);yu={props:i.filter(s),actors:a.filter(s)},_u(e,!1,{props:o(i),actors:o(a)})},yu=null,bu=(e=!1)=>{if(!yu||!Fo)return!1;let t=yu,n=t.props.splice(0,e?1/0:32),r=t.actors.splice(0,e?1/0:32-n.length);return t.props.length+t.actors.length===0&&(yu=null),_u(Fo,!1,{props:n,actors:r}),yu!==null},xu=(e,t)=>{let n=`x:${us++}`,r=H.alloc(!0);return kp(e)&&H.setKind(r,1),H.setMatrix(r,t),aa(n,0,e,r),Yl(()=>r,()=>t,()=>{r!==0&&(oa(n),H.release(r),r=0)})},Su={instance(e){return ko.get(e)?.handle??null},pixelScale(){return J||jr?null:Fe(gs,I)},pixelsAt(e,t,n){if(!J)return Fe(gs,I);let r=e-J.eye[0],i=t-J.eye[1],a=n-J.eye[2],o=Math.sqrt(r*r+i*i+a*a);return J.focal/Math.max(.5,o)},spawn(e,t){if(!Z||!zo)throw Error(`stage.spawn: no town yet`);let n=JSON.stringify(e),r=jo.get(n);if(!r){let t={id:`spawn:${n}`,at:null,rule:`spawn`,hash:0,variant:e.variant,params:e.params};r=`prop`in e?zo.parts.prop({...t,type:e.prop,at:{cell:0,pos:`c`}},{plan:Z}):zo.parts.actor({...t,type:e.actor},{plan:Z}),jo.set(n,r)}return xu(r.mesh,t)},spawnMesh:xu,liftStructure(e){let t=Do.get(e);if(!t)return null;let n=()=>Ji.get(t.chunk).pool.entries.get(`s:${e}`);if(t.slot===0){t.slot=H.alloc(),H.setKind(t.slot,2);let e=n();e&&Ji.get(t.chunk).pool.setSlot(e,t.slot)}t.lifts++;let r=!0,i=ye();return Yl(()=>r&&t.alive?t.slot:0,()=>i,()=>{if(!r||(r=!1,!t.alive||--t.lifts>0))return;let e=n();e&&Ji.get(t.chunk).pool.setSlot(e,0),H.release(t.slot),t.slot=0})},seeInto(e){if(!e)return void rn.uIntoBy.value.setZ(0);e.ring?rn.uIntoRing.value.set(e.ring.x,e.ring.z,e.ring.in,e.ring.out):rn.uIntoRing.value.setW(0),e.ring&&rn.uIntoHer.value.set(e.ring.herX,e.ring.herZ,e.ring.ahead,0),rn.uInto.value.set(e.x0,e.z0,e.x1,e.z1),rn.uIntoBy.value.set(e.around,e.stub,e.much,e.moving)},liftLayer(e,t,n){let r=yi({cx:t,cz:n}),i=`l:${e}:${r}`,a=Ji.get(r)?.pool,o=a?.entries.get(i);if(!a||!o||o.slot!==0)return null;let s=H.alloc();H.setKind(s,2),a.setSlot(o,s);let c=ye();return Yl(()=>s,()=>c,()=>{if(s===0)return;let e=a.entries.get(i);e&&e.slot===s&&a.setSlot(e,0),H.release(s),s=0})},detach(e){gu.add(e);let t=ko.get(e.id);if(!t)return null;let n=t.drawn&&H.isVisible(t.slot)?Wl(e,t.mover?`actor`:`prop`,t.span):void 0,r=H.matrixOf(t.slot);return sa(e.id,t),H.release(t.slot),ko.delete(e.id),rs.delete(e.id),$l?.delete(e.id),n?{mesh:n,at:r}:null},detached:e=>gu.has(e),socket(e){return Kl()?.socket(e)??null}},Cu=(e,t,n,r)=>{let i=[];for(let a of t.sockets){if(a.structure!==e.id||a.type!==`mill-hub`)continue;let o=n[a.id];if(!o)continue;let s=Math.min(h.sailMax,h.sail+(e.cells.length-1)*h.sailPerCell);for(let[n,c]of[[`mill-cap`,void 0],[`windmill-sails`,{size:Math.round(s*100)/100}]]){if(!r.parts.has(`actor`,n))continue;let s={id:`ghost:${a.id}:${n}`,type:n,at:{socket:a.id},home:e.id,rule:`ghost`,hash:0,...c?{params:c}:{}};i.push([r.parts.actor(s,{plan:t}).mesh,o])}}return i},wu=()=>{for(let e of ds)$i.pool.remove(e);for(let e of fs)H.release(e);ds=[],fs=[]},Tu=(e,t=!1)=>{let n=H.alloc(!0);return H.setParams(n,-1,0,e,+!!t),fs.push(n),n},Eu=(t,n,r)=>{let i=a(n),o=C(n)*l,s=e(n);t.box([i-r,o-r,s-r],[i+1+r,o+l+r,s+1+r])},Du=()=>{let e=rn;mg(e.uInk.value,_.ink),mg(e.uSand.value,_.sand),mg(e.uDirt.value,_.dirt),mg(e.uSea.value,_.sea),mg(e.uSeaDeep.value,_.seaDeep),mg(e.uShallow.value,_.shallow),mg(e.uFoam.value,_.foam),mg(e.uWhite.value,_.white),mg(e.uTimber.value,_.trunk),mg(e.uLamp.value,tt.lamp),mg(e.uFlowerA.value,_.white),mg(e.uFlowerB.value,_.yellow),mg(e.uFlowerC.value,_.pink),pg(e.uStar.value,tt.star),pg(e.uMagic.value,_.magic),pg(e.uRed.value,_.red),pg(bn.uPaper.value,_.paper),mg(e.uLeafRef.value,_.leaf),mg(e.uGrassRef.value,_.grass),mg(e.uSpringGreen.value,M.springGreen),mg(e.uAutumnGrass.value,M.autumnGrass),mg(e.uLeafA.value,M.leafYellow),mg(e.uLeafB.value,M.leafOrange),mg(e.uLeafC.value,M.leafRusset),mg(e.uLeafD.value,M.leafBrown),mg(e.uFrost.value,M.frost),mg(e.uSnowCol.value,M.snow),mg(e.uSnowShade.value,M.snowShade),mg(e.uWetTint.value,M.wet),mg(e.uIce.value,M.ice),mg(e.uTwig.value,M.twig),mg(e.uBlossomA.value,_.white),mg(e.uBlossomB.value,_.pink),e.uSpringMix.value=M.springMix,e.uAutumnGrassMix.value=M.autumnGrassMix,e.uSnowEdge.value=M.snowEdge,pg(wn.uLampWarm.value,tt.lampWarm),pg(wn.uStar.value,tt.star)},Ou=-1,ku=e=>{let t=(v+16)/ug,n=(e,t,n,r)=>{Gt[e]=Math.round(Math.min(1,Math.max(0,t*r/2.5+.5))*255),Gt[e+1]=Math.round(Math.min(1,Math.max(0,n*r/2.5+.5))*255),Gt[e+3]=255},r=e.winds?.(ug,t/2-lg,t,Kt);if(r)for(let e=0;e<Kt.length;e++)n(e*4,r.dirX,r.dirZ,Kt[e]);else for(let r=0;r<ug;r++)for(let i=0;i<ug;i++){let a=e.wind((i+.5)*t-lg,(r+.5)*t-lg);n((r*ug+i)*4,a.dirX,a.dirZ,a.strength)}Jt.needsUpdate=!0};ws(),ks(),i.setSize(F,I,!1);let Au=oe?new Set:null,ju=!oe||i.extensions.has(`KHR_parallel_shader_compile`),Mu=null,Nu=(...e)=>{let t=Lr();for(let n of e)t.add(Jr(n));if(i.compile(t,qi),Au)for(let t of e)Au.add(t)},Pu=(e,t)=>{let n=e.clone();return n.uniforms=e.uniforms,n.defines=t,n};Nu(sn,ln,ar?Pu(pn,{...pn.defines,LIGHT_MIST:1}):pn,_n,mn,xn,...mi?[mi]:[]),queueMicrotask(()=>Nu(ar&&!On?Pu(lr,sr({halfInk:P,superSample:j},!0)):lr,...P?[fr]:[]));let Fu=new WeakSet,Iu=!1,Lu=e=>{if(!e.isReady())return!1;if(!oe||!ju||Fu.has(e))return!0;if(Iu)return!1;Iu=!0,e.getUniforms();let t=i.getContext(),n=e.program;return n&&!i.debug.checkShaderErrors&&!t.getProgramParameter(n,t.LINK_STATUS)&&console.error(`a shader program was not built:`,t.getProgramInfoLog(n)),Fu.add(e),!0},Bu=e=>{let t=[];return e.traverse(e=>void t.push(...[e.material??[]].flat())),t.every(e=>{let t=i.properties.get(e).currentProgram;return!t||Lu(t)})},Vu=async e=>{for(let t of e)for(let e=oe&&ju;e;){let n=i.properties.get(t).currentProgram;Iu=!1,e=!!n&&!Lu(n),await new Promise(t=>setTimeout(t,e?50:16))}},Wu=()=>{if(!Au)return!0;let e=i.getContext(),t=i.properties;for(let e of Au){let n=t.get(e).currentProgram;if(n&&!Lu(n))return!1}if(!i.extensions.has(`KHR_parallel_shader_compile`)){if(Mu||(Mu=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0),e.flush()),Mu&&e.clientWaitSync(Mu,0,0)===e.TIMEOUT_EXPIRED)return!1;Mu&&e.deleteSync(Mu),Mu=null}return Au=null,ju&&queueMicrotask(()=>void Vd.prepareEye?.()),!0},Gu=an&&r.storm!==!1,Ku=!1,qu=new Map,Ju=()=>[sn,cn,ln,...q?[q.surface,q.bare,q.movers]:[]],Yu=e=>{let t=qu.get(e);if(!t){let n=t=>{let n=e.clone();return n.uniforms=e.uniforms,n.defines=Td(e.defines,t),n};t={calm:n(!1),stormy:n(!0)},qu.set(e,t);let r=oe&&(e===cn||e===q?.bare);i.compileAsync(Lr().add(Jr(t.calm),...r?[]:[Jr(t.stormy)]),qi).catch(()=>void 0)}return t},Zu=e=>{let t=i.properties.get(e).currentProgram;return!!t&&Lu(t)},Qu=new WeakMap,$u=e=>{let t=e.filter(e=>Qu.get(e)!==e.version);if(t.length>0){i.compile(Lr().add(...t.map(Jr)),qi);for(let e of t)Qu.set(e,e.version)}return e.every(Zu)},od=new Map,sd=e=>{let t=sr(e),n=JSON.stringify(t);return od.has(n)||od.set(n,[Pu(lr,t),...q?[Pu(q.composite,wd(t,ue))]:[],...e.halfInk?[fr,...q?.ink?[q.ink]:[]]:[]]),$u(od.get(n))},cd=()=>{let e=On&&rr;if(!J)return[sn,...dn?[cn]:[],ln,pn,xn,lr,...P?[fr]:[],...e?rr.above:[]];let t=Ar();return[t.surface,...dn?[t.bare]:[],t.movers,t.overlay,t.sky,t.composite,...P&&t.ink?[t.ink]:[],...e?rr.eyed:[]]};function fd(e){if(Ku||=e,!an||e===Gu||Au||oe&&r.stormAt&&!Ku&&performance.now()<Xh||!e&&!ju)return;let t=Ju(),n=t.map(Yu);if(e||n.every(e=>Zu(e.calm))){Gu=e;for(let n of t)n.defines=Td(n.defines,e),n.needsUpdate=!0}}let bd=null,xd=0,Od=0,kd=!1,Ad=new re(2,1.5),Md=!1,Nd=null,Fd=(()=>{let e=null,t=0;return()=>{let n=i.getContext();return e?performance.now()-t<rg&&n.getSyncParameter(e,n.SYNC_STATUS)!==n.SIGNALED?!1:(n.deleteSync(e),e=null,!0):(e=n.fenceSync(n.SYNC_GPU_COMMANDS_COMPLETE,0),n.flush(),t=performance.now(),!e)}})(),Id=null,Ld=e=>{Id||(Id=new Ol(sn,pn,!1,typeof Xi.copyBufferSubData==`function`?Xi:null,!1,!1,Xe),Id.pool.put(`speck`,0,new be({ink:`ghost`}).box([0,0,0],[.01,.01,.01]).build(),0),Id.sync());let t=ce(4,4,R).draw,n=ce(4,4,ve).draw,r=e=>Lr().add(Id.addView(e)),i=[],a=(e,t,n,r=!1)=>void i.push({name:e,scene:t,camera:r?Wr:qi,target:n,...r&&ue?{reversed:!0}:{}}),o=(e,t)=>a(e,Lr().add(Jr(t)),null),s=Ar();if(Gu)for(let e of Ju())e!==cn&&e!==s.bare&&a(`calm`,r(Yu(e).calm),e===s.surface||e===s.movers?n:t,e===s.surface||e===s.movers);if(a(`caps`,r(un),t),a(`beams`,r(pn),null),a(`eye sky`,Lr().add(Jr(s.sky)),n,!0),a(`eye town`,r(s.surface),n,!0),a(`eye movers`,r(s.movers),n,!0),a(`eye caps`,r(s.cap),n,!0),On&&rr)for(let e of rr.passes(!0))i.push({name:`eye mist`,camera:Ki,...e});o(`eye page`,s.composite),a(`eye beams`,r(s.overlay),null,!0),dn&&a(`eye bare`,r(s.bare),n,!0);let c=new Set([`${P}:${j>1}`]);for(let e of f()?[y[x-1],y[x+1]]:y){if(!e||e.rough||c.has(`${e.halfInk}:${e.superSample>1}`))continue;c.add(`${e.halfInk}:${e.superSample>1}`);let t=sr(e);if(o(`next page`,Dn(t)),o(`next eye page`,Dn(wd(t,ue))),!e.halfInk)continue;let n=dt();a(`next ink`,Lr().add(Jr(fr)),n),s.ink&&a(`next eye ink`,Lr().add(Jr(s.ink)),n)}for(let e of mr.materials(wd({},ue)))a(`rain`,Lr().add(new nr(mr.few,e)),null,e!==mr.materials()[0]);if(_r)for(let[e,t]of _r.materials(wd({},ue)).entries())a(`sheets`,Lr().add(new nr(mr.few,t)),null,e===1);if(e){let e=new ir(4,4,{count:2,type:Or,format:Dr,generateMipmaps:!1,depthBuffer:!0,stencilBuffer:!1,colorSpace:``});e.depthTexture=new gn(4,4,Qt),a(`piece`,r(yn),e),o(`piece page`,xr)}let l=new Set([`caps`,`beams`,`piece`,`piece page`,`eye town`,`eye movers`,...Gu?[`eye sky`,`eye caps`,`eye mist`,`eye page`,`eye beams`]:[]]);for(let e of i)l.has(e.name)||(e.later=!0);return i.sort((e,t)=>Number(e.later??!1)-Number(t.later??!1))},Rd=0,Bd=0,Vd={canvas:n,stage:Su,setTown(e,t,n){let r=!ns;ns=!0,bu(!0);let i=Go();Eo.changed(Z,e,_s??0),Z=e,an&&Po(e.terrain.shelf),Vs(e,n?.spread,r),t&&(Fo=t),Gl(),t&&_u(t),Ko(i)},dressMore:bu,setDressing(e,t){if(!Z)throw Error(`setDressing before setTown`);ns=!0,bu(!0),os===`waiting`&&(os=v>48&&!ss?`building`:`done`);let n=Go(),r=v>48&&Fo?E(Fo,e):null;r?vu(e,r,t):(Fo=e,Gl(),_u(e)),Ko(n)},drawSeen(){if(rs.size===0)return;let e=performance.now();pu(),Ho+=performance.now()-e,Wo={...Uo}},setPieces(e){Ls=e},rockAt:(e,t)=>Z?St(Z.terrain,Z.world,e,t):0,setGhost(n){if(wu(),!n)return;let r=At(n.plan),i=0,o=(e,t)=>{if(e.position.length===0)return;let n=`g:${i++}`;$i.pool.put(n,0,e,t),ds.push(n)};if(n.show.length>0){let i=new be({ink:`ghost`});if(Z&&_t()){let{terrain:r,world:o}=Z;for(let s of n.show)for(let c of n.plan.structures.get(s)?.cells??[])r.height[t(a(c),e(c))]===C(c)&&Tt(i,r,o,a(c),e(c))}let s=Tu(0,i.vertexCount>0);o(i.build(),s);for(let e of n.show){let t=n.plan.structures.get(e);if(!t)continue;let i=r.generators.build(t,n.plan,r.parts);if(o(i.mesh,s),n.dress)for(let[e,a]of Cu(t,n.plan,i.anchors??{},r))o(ge(e,a),s)}}if(Z&&n.plan.terrain!==Z.terrain){let e=Z.terrain.height,t=n.plan.terrain.height,r=[],i=new be({ink:`ghost`}).setColor(_.sea);for(let n=0;n<e.length;n++)if(e[n]!==t[n]&&(r.push(n),t[n]===0)){let e=n%v,t=n/v|0;i.box([e+.04,c-.06,t+.04],[e+.96,c,t+.96])}if(r.length>0&&r.length<=64){let e=Tu(0);o(kt(r,n.plan,`ghost`).build(),e),o(i.build(),e)}}if(n.shimmer&&n.shimmer.length>0){let e=new be({ink:`ghost`});for(let t of n.shimmer)Eu(e,t,.03);o(e.build(),Tu(1))}if(n.refuse!==void 0){let t=new be({ink:`ghost`}),r=n.refuse,i=a(r),s=C(r)*l,c=e(r),u=.035;if(n.refuseSoft)t.box([i+.04,s,c+.04],[i+.96,s+.03,c+.96]);else{for(let[e,n]of[[0,0],[1,0],[0,1],[1,1]])t.box([i+e-u,s,c+n-u],[i+e+u,s+l,c+n+u]);for(let e of[0,l])for(let n of[0,1])t.box([i,s+e-u,c+n-u],[i+1,s+e+u,c+n+u]),t.box([i+n-u,s+e-u,c],[i+n+u,s+e+u,c+1])}o(t.build(),Tu(n.refuseSoft?3:2))}},getCamera:()=>({...hs,target:[...hs.target]}),setCamera(e){hs=Le({yaw:e.yaw??hs.yaw,pitch:e.pitch??hs.pitch,zoom:e.zoom??hs.zoom,target:e.target?[e.target[0],e.target[1],e.target[2]]:hs.target},ps(),ms()),gs=hs,ys()&&(bs=qe(bs,hs.zoom,ps())),ws()},orbit(e,t){ys()&&(bs.on||bs.k>0)||(hs=Le({...hs,yaw:hs.yaw+e,pitch:hs.pitch+t},ps(),ms()))},pan(e,t){hs=Re(hs,e,t,F,I,ms())},zoomBy(e,t,n){hs=ke(hs,e,F,I,t,n,ms())},nav:{shown:()=>({...gs,target:[...gs.target]}),drawn:e=>Cs(e),aim(e){hs=Le({...e,target:[e.target[0],e.target[1],e.target[2]]},ps(),ms())},put(e){hs=gs=Le({...e,target:[e.target[0],e.target[1],e.target[2]]},ps(),ms()),ws()},map:()=>({on:bs.on,k:bs.k,moving:Qe(bs)}),hold(e,t){if(e===null||t===void 0){xs=null;return}let n=Be(Cs(hs),F,I),r=je(n,e,t,F,I,n.target[1]);xs=r?{x:e,y:t,p:r,at:_s??0,live:xs?.live===!0&&Qe(bs)}:null},move(e,t,n){let r=r=>Le({...r,target:[r.target[0]+e,r.target[1]+t,r.target[2]+n]},ps(),ms());hs=r(hs),gs=r(gs),ws()},size:()=>({width:F,height:I})},screenToRay(e,t){return Me(Q,e,t,F,I)},worldToScreen(e){return Ne(Q,e,F,I)},resize(e,t){F=Math.max(1,e),I=Math.max(1,t),i.setSize(F,I,!1),ks(),hs=Le(hs,ps(),ms()),gs=Le(gs,ps(),ms()),ws(),Ts()},setEyeCamera(e){jr=e?{eye:[e.eye[0],e.eye[1],e.eye[2]],yaw:e.yaw,pitch:e.pitch,fov:e.fov,...e.roll?{roll:e.roll}:{},...e.stream?{stream:[e.stream[0],e.stream[1],e.stream[2]]}:{},...e.map?{map:e.map}:{}}:null,Ts()},prepareEye(){if(Pr||J)return Pr??Promise.resolve();kr(),Hr=`fly`,Ds();let e=i.getRenderTarget();i.setRenderTarget(kr().draw);let t=[i.compileAsync(Yr,Wr)],n=Ar();t.push(i.compileAsync(Lr().add(Jr(n.cap),...ju&&!oe?[Jr(n.bare)]:[]),Wr)),i.setRenderTarget(null),t.push(i.compileAsync(ii,Ki),i.compileAsync(Qr,Wr)),P&&(i.setRenderTarget(ft()),t.push(i.compileAsync(ci,Ki))),rr&&t.push(rr.compile(!0).then(()=>Yr));let r=[n.surface,n.movers,n.cap,n.overlay,n.sky,n.composite,...P&&n.ink?[n.ink]:[],...rr?.eyed??[]];return Pr=Promise.allSettled(t).then(()=>Vu(r)).then(()=>void(zr=!0)),i.setRenderTarget(e),Hr=`orbit`,Ds(),_e||(i.setRenderTarget(kr().draw),i.clear(!0,!0,!1),oe&&(i.setRenderTarget(kr().out),i.clear(!0,!1,!1)),i.setRenderTarget(e)),Pr},drawAhead(e){!bd&&!oe&&ju&&(Nd=e)},prepareGhost(){if(Vr)return;Vr=!0;let e=new nr(new Cr,yn);if(e.frustumCulled=!1,i.compileAsync(Lr().add(e),qi).then(()=>e.geometry.dispose(),()=>e.geometry.dispose()),i.compileAsync(la,Ki).catch(()=>void 0),i.compileAsync(mr.scene,qi).catch(()=>void 0),i.compileAsync(Lr().add(Jr(un),...ju?[Jr(cn)]:[],...ju&&oe&&q?[Jr(q.bare)]:[]),qi).catch(()=>void 0),ys()){let e=Un??=Fr(),t=i.getRenderTarget();i.setRenderTarget(null),i.compileAsync(e.scene,e.camera).catch(()=>void 0),i.setRenderTarget(t)}if(da&&Z){let[e,t]=al();bt(o(Math.max(0,Math.min(v-1,Math.floor(e))),Math.max(0,Math.min(S-1,Math.floor(t)))),Z)}},gpu(){return se},tiled(){return sl()},streamFocus(){return jl()},covers(e,t){let n=[...[...Ji].map(([e,t])=>[`chunk ${e}`,t]),[`still`,$i],[`movers`,ea],[`haze`,ta]];for(let[e,t]of[[`fine`,Fa],[`page`,Ia],[`vec`,Ra],[`block`,La]])t.forEach((t,r)=>n.push([`${e} ${r}`,t]));return n.flatMap(([n,r])=>r?.mesh.visible?r.covers(e,t,c+.3,c+9,H.data).map(e=>({pool:n,...e})):[])},quality(){return{level:x,levels:y.map(e=>({...e}))}},setLamp(e){Qn=e?{x:e.x,z:e.z,heading:e.heading??0}:null,Zn()},setLamps(e){Xn=e.slice(0,3).map(e=>({x:e.x,z:e.z,reach:e.reach??8})),Zn()},chart(e,t){return ys()?((qn??=om()).ask(e,t),!0):!1},chartMarks(){return[...Kn,...Nr()]},markAt(e,t){return!Un||!ys()||Ye(bs.k)<.5?null:Un.at(e,t)},setMist(e){let t=On!==null;if(zn=e,!e)On?.dispose(),kn?.dispose(),On=kn=G=An=null,jn.clear(),Rn=-1,nn.tMist.value=nn.tMistOld.value=null,nn.uMistReveal.value.set(0,0,0,0);else if(!G||!On||!kn||G.size!==e.size)On?.dispose(),kn?.dispose(),jn.clear(),G=new mu(e.size,e.bytes,e.lights),An=new hu(G),On=Mn(G.field,e.size),kn=Mn(G.field,e.size),Rn=e.version,nn.tMist.value=On,nn.tMistOld.value=kn,nn.uMistSize.value.set(e.size,1/e.size);else if(e.version!==Rn){let t=G.change(e.bytes,e.lights??[],_s??0);if(Rn=e.version,t){if(Nn(kn,t.old),t.light){let e=An?.end();e&&Nn(On,e),Nn(On,t.field)}else An?.from(t)}}if(On&&ar&&!rr&&(rr=Dd(i,{vertex:ed,fragment:Ge,mottle:Te(Xu),geometry:Kr,uniforms:wn,reversed:ue}),rr.resize(Math.max(1,Math.round(F*w)),Math.max(1,Math.round(I*w)),w),rr.compile(!1).catch(()=>void 0)),t!==(On!==null)){lr.defines=cr(),lr.needsUpdate=!0;let e={...pn.defines};if(On?e.LIGHT_MIST=1:delete e.LIGHT_MIST,pn.defines=e,pn.needsUpdate=!0,xr.defines=Cd(On!==null),xr.needsUpdate=!0,q&&(q.overlay.defines=wd(e,ue),q.overlay.needsUpdate=!0),q&&(q.composite.defines=wd(lr.defines,ue),q.composite.needsUpdate=!0),oe&&On&&!ss){Au??=new Set,Nu(lr,pn);for(let e of rr?.above??[])Au.add(e)}}},setQuality(e){let t=Math.max(0,Math.min(y.length-1,Math.round(e)));t!==x&&(x=t,A===null&&As(y[t]))},setFilmPixels(e){let t=y[x],n=e===null?null:Math.min(t.pixelRatio,Math.max(.25,Math.round(Math.sqrt(e/Math.max(1,F*I))*20)/20));n!==A&&(A=n,As(n===null?t:{pixelRatio:n,superSample:1,halfInk:t.halfInk}))},makeAhead(){Vn?.compiled&&Vn.pass.makeAhead()},onCardTime(e){let t=oc(i.getContext());if(!t)return!1;let n=Vd.render;return Vd.render=r=>{t.take(e);let i=!df&&t.begin();n(r),i&&t.end()},!0},getEyeCamera(){return jr?{...jr,eye:[jr.eye[0],jr.eye[1],jr.eye[2]]}:null},expectAt(e,t,n){if(!da)return;let r=ha.map(n=>({c:n,d:wi(n,e,t)})).filter(e=>e.d<=n).sort((e,t)=>e.d-t.d),i=new Set,a=new Set,o=new Set;for(let{c:e}of r){let t=e.cx>>Dh<<1,n=e.cz>>Dh<<1,r=e.cx>>Eh<<1,s=e.cz>>Eh<<1,c=e.cx>>Th<<Th,l=e.cz>>Th<<Th;for(let e=0;e<2;e++)for(let r=0;r<2;r++)t+r<Ma&&n+e<Na&&a.add(If(Eh,t+r,n+e));for(let e=0;e<2;e++)for(let t=0;t<2;t++)r+t<Oa&&s+e<ka&&i.add(If(Th,r+t,s+e));for(let e=0;e<4;e++)for(let t=0;t<4;t++){let n=c+t,r=l+e;n<p&&r<g&&(!Zd||Xd[r*p+n])&&o.add(If(0,n,r))}}Pc={x:e,z:t,keys:[...a,...i,...o],till:performance.now()+Hh}},aheadAt(e,t,n=40){Ml&&Ml.x===e&&Ml.z===t||(Pl=!1),Ml={x:e,z:t,till:performance.now()+Vh,reach:n}},aheadWhole:()=>Pl,expecting:()=>Pc?{x:Pc.x,z:Pc.z}:null,expectWhole:()=>!Pc||Pc.keys.every(e=>Lf(e)===0?eo[zf(e)*p+Rf(e)]===1||Da.ready(e)&&!Da.isStale(e):Da.ready(e)),drew:()=>Br,drawRest(){if(Nd||!ss)return!Nd&&!bd;if(!bd||kd)return!0;for(let e=performance.now()+ig;!bd.done()&&performance.now()<e;){let e=bd.left;if(bd.step(),bd.left===e)return!1}return kd=bd.done()&&Fd()},buildsAhead(){return ju},started(){let e=performance.now();if(ls<0&&(ls=e),os===`waiting`&&v>48&&!ss&&e-ls<tg)return!1;os===`building`&&e-ls>=2*tg&&(os=`done`),(bd||Nd)&&!xd&&(xd=e+ng);let t=Au===null&&os!==`building`&&(!Nd&&(!bd||bd.done(!0))||e>xd)&&(ss||!bd||Fd());return t&&(ss=!0),t},render(e){if(Nd&&On&&(bd=iu(i,Bu),bd.add(Ld(Nd.hover)),Nd=null),Iu=Br=!1,!Wu())return;if(oe&&tr){if(!$u(cd()))return;cs&&As(cs)}if(Br=!0,qn?.begin(i),Z&&s()!==Bo){let e=Go();Vs(Z),Gl(),Fo&&_u(Fo),Ko(e)}ts=0;let t=!ns&&qo.size>0&&Z?da?Zo.budget():6:0;if(t>0&&Z){let e=performance.now(),n=Z,r=!1,i=new Set,a=e=>{let t=n.structures.get(e),r=Do.get(e),i=t&&!r&&da?pp(t):``;return t&&(r?r.hash!==t.hash:da&&(_a.has(i)||t.cells.length>=150&&ma.has(i)))?t:void 0};qo=new Set(zs([...qo],a,(e,t)=>{let o=a(e);if(!o)return!0;let s=Is(o,n,t);return s!==null&&(r=s||r,s&&i.add(pp(o)),!0)},t)),da?Ll(i):(Gl(),r&&Fo&&_u(Fo,!0)),ts=performance.now()-e}if(da&&Z){let e=performance.now();ya.left=ee(2e5),Ys(Z,ns),Il(Z),Ls?.step(),ts+=performance.now()-e}ns=!1;let n=e.time.seconds,r=_s===null?0:Math.max(0,n-_s);if(_s=n,Eo.tick(n),nn.uMistTime.value=n,Fn(r),Pn(),G){let e=Mr(r);nn.uClaimAt.value.set(e.x,e.z,e.r,e.share),nn.uClaimEdge.value=e.edge}let a=G?.spread;if(G&&a){let e=di(a.r,n-a.from);nn.uMistReveal.value.set(a.r.x,a.r.z,e.radius,a.r.grow?1:-1),e.done&&(G.settled(),nn.uMistReveal.value.set(0,0,0,0))}let o=ys()?et(bs,hs.zoom,ps(),r):$e;da&&!o.on&&bs.k>=.8&&o.k<.8&&Tl&&El<1.5?(o=bs.k===.8&&!bs.on?bs:{on:!1,k:Ei},El+=r):(o.on||o.k===0)&&(El=0);let l=o!==bs,d=Qe(o)&&(!Qe(bs)||o.on!==bs.on);if(bs=o,Oe(gs,hs)?l&&ws():(gs=Ae(gs,hs,r),ws()),xs){if(d&&n-xs.at<=Ss&&(xs.live=!0),xs.live){let[e,t]=Ne(Be(Cs(gs),F,I),xs.p,F,I),n=He(gs,xs.x-e,xs.y-t,F,I,Cs),r=n.target[0]-gs.target[0],i=n.target[2]-gs.target[2];if(Math.abs(r)+Math.abs(i)>1e-6){let e=e=>Le({...e,target:[e.target[0]+r,e.target[1],e.target[2]+i]},ps(),ms());hs=e(hs),gs=e(gs),ws()}Qe(bs)||(xs=null)}else n-xs.at>Ss&&(xs=null)}Ou!==s()&&(Ou=s(),Du());let p=wc(fe(e),N(e)),m=Rr(e.time),h=Pt(Oc(nt(m),p),It());Os(J?`fly`:`orbit`);let g=Fe(gs,I),y=w*j,b=rn;b.uTime.value=n,b.uSway.value=ot.sway,b.uPx.value=g*y,b.uCss.value=g,b.uCamRight.value.set(...Q.right),b.uCamUp.value.set(...Q.up),b.uZOrigin.value.set(...Q.target),vs>0?b.uZAxis.value.set(...Q.forward).multiplyScalar(1/vs):b.uZAxis.value.set(...Q.forward).multiplyScalar(2/260),b.uPencil.value=ot.pencil,b.uHatch.value=ot.hatch,b.uHatchSpacing.value=ot.hatchSpacing,b.uGlow.value=h.glow,b.uCanvas.value.set(Math.round(F*w),Math.round(I*w)),b.uTint.value.set(...h.tint),b.uLift.value.set(...h.lift),b.uSeasonOn.value=+!!p.on,b.uBulbCss.value=g,b.uSeason.value.set(...p.season),b.uTrees.value.set(...p.trees),b.uSnow.value.set(...p.snow),b.uWet.value.set(...p.wet);let x=p.on&&p.trees[1]>0,S=(x||!J&&an&&!!zt()?.whirl)&&(dn||!oe||!tr||$u([J?Ar().bare:cn]));S!==dn&&(dn=S,Ds());let C=x?p.trees[1]:0;(Math.abs(C-fn)>.02||C===0!=(fn===0))&&(fn=C,mn.uniforms.uBare.value=C,Ni=!0,Pi&&(Pi.all=!0));let T=bn;T.uPaper.value.set(...kc(p)),T.uInk.value.set(...h.ink),T.uEye.value.set(...Q.eye),T.uRight.value.set(Q.right[0]*Q.halfW,Q.right[1]*Q.halfW,Q.right[2]*Q.halfW),T.uUp.value.set(Q.up[0]*Q.halfH,Q.up[1]*Q.halfH,Q.up[2]*Q.halfH),T.uForward.value.set(...Q.forward),T.uShadow.value=ot.slabShadow,wr.uSlab=bn.uSlab;let E=Math.max(ot.inkFarPx+1,ot.inkNearPx),D=Math.min(1,Math.max(0,(g-ot.inkFarPx)/(E-ot.inkFarPx))),O=Math.min(1,Math.max(.3,g/Math.max(1,ot.inkFarPx))),k=(ot.inkDetailFar+(1-ot.inkDetailFar)*D)*O,A=wn;A.uOut.value.set(Math.round(F*w),Math.round(I*w)),A.uPR.value=w;let M=Ne(Q,[0,0,0],F,I);A.uOrigin.value.set(M[0],I-M[1]),A.uTime.value=n,A.uEye.value.copy(T.uEye.value),A.uRight.value.copy(T.uRight.value),A.uUp.value.copy(T.uUp.value),A.uForward.value.copy(T.uForward.value),A.uCss.value=g;let ne=(ot.inkWidthFar+(ot.inkWidth-ot.inkWidthFar)*D)*Math.max(.7,O),re=Math.min(1,Math.max(0,(D-.25)/.6)),se=ne+(Math.min(ne,ot.inkWidthInner)-ne)*re*re*(3-2*re),ce=1,le=1;da&&ne<Lh&&(ce=ne/Lh,ne=Lh),da&&se<Lh&&(le=Math.max(0,se/Lh)**2,se=Lh),A.uThick.value=ne,A.uInner.value=se/Math.max(.001,ne),A.uDepthT.value=ot.inkDepth,A.uWeights.value.set(ot.inkSilhouette*ce,ot.inkSeam*k*le,ot.inkCrease*k*le),A.uWobble.value=ot.wobble,A.uBoil.value=ot.boil,A.uPaperAmt.value=ot.paper,A.uInk.value.set(...h.ink),A.uTint.value.set(...h.tint),A.uLift.value.set(...h.lift),A.uSat.value=h.sat,A.uShadeTint.value.set(...h.shade),A.uChroma.value=h.chroma,A.uContrast.value=h.contrast;let me=e=>e[0]*ag[0]+e[1]*ag[1]+e[2]*ag[2];A.uLightView.value.set(me(Q.right),me(Q.up),-me(Q.forward)),A.uGlow.value=h.glow,A.uStars.value=h.stars*(1-Math.min(1,2*Math.max(Gr()?.swell??0,It(),Ht())));let he=fe(e).festival;if(A.uHalo.value=ot.halo*(1+.7*p.snow[0]+he*(.6+1.6*(1-D))),A.uFestive.value=he,A.uFog.value=p.fog*(1-Ht()),A.uMistSnow.value=On?Math.min(1,Math.max(0,p.snow[0]??0)):0,On){let e=de();for(let t=0;t<3;t++){let n=e[t];A.uWarmAt.value[t].set(n?.x??0,n?.y??0,n?.z??0,n?.reach??0),t===0?A.uWarmCol.value[t].set(1.3,.74,.36,n?.strength??0):A.uWarmCol.value[t].set(1.3,.86,.46,n?.strength??0)}let t=Vt();A.uRing.value.set(t?.x??0,t?.z??0,t?.radius??0,t?.glow??0),A.uRingHeld.value=t?.held??0,A.uLeaf.value.set(...h.leaf??[1,1,1])}if(On){let t=N(e),[n,,i,a]=p.season,o=ji(m,{snow:p.snow[0]??0,storm:Math.max(It(),Math.min(1,Math.max(0,(t.rain*t.cloud-.72)/.25))),rain:t.rain,flash:p.flash,spring:n,autumn:i,winter:a,festival:fe(e).festival}),s=Ht(),c=1-.68*It()*(1-.35*s),l=(e,t)=>[e[0]+(t[0]-e[0])*s,e[1]+(t[1]-e[1])*s,e[2]+(t[2]-e[2])*s];nn.uSkyOn.value=1;let u=ki(m);nn.uSkyWarm.value=u.warm,nn.uSkyDim.value=u.dim,nn.uCloudLit.value.set(...l(o.lit,Bt(o.lit,Mt.lit))).multiplyScalar(c),nn.uCloudShade.value.set(...l(o.shade,Bt(o.shade,Mt.shade))).multiplyScalar(c),nn.uCloudRim.value.set(...l(o.rim,Bt([o.rim[0],o.rim[1],o.rim[2]],Mt.rim)),o.rim[3]).multiplyScalar(c),nn.uMistStorm.value.set(...Bt(o.lit,Nt),s).multiplyScalar(1-.55*It()).setW(s),nn.uMistWonderN.value=J?fi(J.eye[0],J.eye[2],nn.uMistWonders.value):0;let d=Ai();nn.uSeaLights.value.forEach((e,t)=>{let n=d?.lights[t];n?e.set(n.x,n.z,Math.max(0,n.reach),1):e.set(0,0,0,0)}),nn.uSeaHeavy.value.set(d?Math.min(1,Math.max(0,d.heavy)):0,+!!d),nn.uSeaLamp.value=d&&Qn?ti:0;let[f,,h]=Q.target,g=e.wind(f,h),_=Math.max(0,r)*(.06+.5*g.strength*(1+t.rain+t.gust));Jn[0]+=g.dirX*_,Jn[1]+=g.dirZ*_,nn.uMistSky.value.set(Jn[0],Jn[1],Math.min(1,t.fog),Math.min(1,t.rain))}if(p.fog>0){let e=kc(p);A.uFogCol.value.set(e[0]*h.tint[0]+h.lift[0],e[1]*h.tint[1]+h.lift[1],e[2]*h.tint[2]+h.lift[2])}if(J){let e=J;b.uPx.value=y,b.uCss.value=1,b.uFocal.value=e.focal,b.uClip.value.set(e.near,e.far),b.uZStep.value=Tr,b.uZOrigin.value.set(...e.eye),b.uZAxis.value.set(...e.forward),b.uCamRight.value.set(...e.right),b.uCamUp.value.set(...e.up);let t=wr;t.uEye.value.set(...e.eye),t.uRight.value.set(e.right[0]*e.tanX,e.right[1]*e.tanX,e.right[2]*e.tanX),t.uUp.value.set(e.up[0]*e.tanY,e.up[1]*e.tanY,e.up[2]*e.tanY),t.uForward.value.set(...e.forward),t.uPxAngle.value=1/e.focal,t.uFlat.value=e.flat,A.uFlat.value=e.flat,pg(t.uSeaWash.value,_.sea);let n=t.uPaper.value,r=t.uSeaWash.value;A.uHaze.value.set(n.x+(r.x-n.x)*.32,n.y+(r.y-n.y)*.32,n.z+(r.z-n.z)*.32,0),A.uHazeAt.value.set(ze*.3,ze*.92),A.uEye.value.copy(t.uEye.value),A.uRight.value.copy(t.uRight.value),A.uUp.value.copy(t.uUp.value),A.uForward.value.copy(t.uForward.value),A.uNear.value=e.near,A.uDepthRange.value=e.far-e.near,A.uCss.value=1,A.uFocal.value=e.focal,A.uInkW.value.set(ot.inkWidthFar,ot.inkWidth,ot.inkWidthInner,ot.inkDetailFar),A.uInkPx.value.set(ot.inkFarPx,ot.inkNearPx),A.uWeights.value.set(ot.inkSilhouette,ot.inkSeam,ot.inkCrease),A.uLightView.value.set(me(e.right),me(e.up),-me(e.forward))}else b.uZStep.value=cg,A.uNear.value=70,A.uDepthRange.value=260,vs>0&&(A.uNear.value=200-vs,A.uDepthRange.value=2*vs);P&&it&&(ur.uOut.value.set(it.width,it.height),ur.uPR.value=w/2),fu(),da&&++ou%900==0&&ht(),pu(),ku(e),H.generation!==jt&&(jt=H.generation,Ft.dispose(),Ft=new qt(H.data,256,H.rows,Dr,Cn),rn.uSlots.value=Ft,Ft.onUpdate=Wt,H.takeRanges(()=>{}),Ut=!0,H.dirty=!0),H.dirty&&(H.dirty=!1,(!H.takeRanges((e,t)=>{Ut||Ft.addUpdateRange(e,t)})||Ft.updateRanges.length>H.rows*2)&&(Ut=!0),Ut&&Ft.clearUpdateRanges(),Ft.needsUpdate=!0),tf(),cf();let ge=!1,_e=oo;oo=!1;let ve=0;for(let e of Yi){let t=e.held&&Zi&&ss?e.syncHeld(ya,va?.pool===e?va.built?`now`:`later`:`quiet`):e.sync();e!==ea&&e!==ta&&(_e||=t),ge||=e.overlay.visible,e.inUse=!e.idle,e.inUse&&(Yi[ve++]=e)}Yi.length=ve;for(let e=ba.length-1;e>=0;e--)ba[e][1].pool.waiting.size||zc(ba.splice(e,1)[0][0]);if(Rc.length>0)for(let e of Rc.splice(0))co?.recycle(e);b.uGround.value=ot.ground;let ye=Math.min(1,Math.max(0,(h.tint[0]-h.tint[2])*4)),be=Math.min(h.tint[0],h.tint[1],h.tint[2]),R=e=>1+ye*((be/Math.max(.001,h.tint[e]))**(ot.seaKeep*2.2)-1);b.uSeaKeep.value.set(R(0)*h.sea,R(1)*h.sea,R(2)*h.sea),b.uSlope.value=h.slope,b.uCast.value=h.cast,b.uSeaLook.value.set(L()?.sea??1,h.stars);let Ce=L()?.marks??1,z=b.uFine.value;if(b.uFine.value=z===Ce||!ss?Ce:z+Math.sign(Ce-z)*Math.min(Math.abs(Ce-z),Math.max(0,r)),an){let e=zt();b.uWhirl.value.set(e?.whirl?.x??0,e?.whirl?.z??0,e?.whirl?.r??0,1),b.uSeaRough.value.forEach((t,n)=>{let r=e?.rough[n];r?t.set(r.x,r.z,r.r,r.k):t.set(0,0,0,0)});let t=te();t?(b.uSheet.value.set(t.x,t.z,t.r,t.k),b.uSheetWay.value.set(t.dirX,t.dirZ,t.along,t.aside)):b.uSheet.value.w=0,$r(Gr(),b.uStorm.value),A.uStormSea.value.z=+!!Gr(),fd(Gr()!==null)}i.info.reset(),gf(null),Li++,_e&&(Ii=!0),(Ii&&(!J||Li>=(L()?.shadeEvery??Kh))||H.urgent&&Li>=2||H.moved&&Li>=(L()?.shadeEvery??Kh))&&(Ni=!0);let we=null;if(zn&&Z&&ys()){let e=Vn??={pass:im({...nn,uMistCol:wn.uMistCol,uLampCol:wn.uLampCol,uTint:wn.uTint,uLift:wn.uLift,uSat:wn.uSat,uChroma:wn.uChroma,uContrast:wn.uContrast,uGlow:wn.uGlow,uCss:wn.uCss,uInk:wn.uInk,uPaperAmt:wn.uPaperAmt},i,u),painted:-1,shape:null};e.shape!==Z&&e.due!==Z&&(e.due=Z,e.dueAt=performance.now());let t=!f()||e.pass.asked()||bs.on||bs.k>0||hs.zoom<Ke(ps())*Bh,n=e.shape===null?ss&&t:performance.now()-(e.dueAt??0)>700&&!e.pass.busy(),r=null;if(e.shape!==Z&&(n||Ye(bs.k)>0)){e.covering?.shape!==Z&&(e.covering={shape:Z,steps:(e.cover??=cm(zn.size,Xr)).steps(Z)});let t=Ye(bs.k)>0?1/0:performance.now()+ee(Qh);for(let n=e.covering.steps.next();n.done&&(r=n.value),!(n.done||performance.now()>=t);n=e.covering.steps.next());}if(r){e.shape=Z,e.covering=null;let{cover:t,tone:n}=r;if(e.pass.begin({size:zn.size,height:Z.terrain.height,material:Z.terrain.material,cover:t,tone:n,shelf:Z.terrain.shelf}),!e.compiled){e.compiled=!0;let t=i.getRenderTarget();if(i.setRenderTarget(null),bd){let t=Un??=Fr();bd.add([{name:`map`,scene:e.pass.scene,camera:e.pass.camera,target:null},{name:`marks`,scene:t.scene,camera:t.camera,target:null}])}else i.compileAsync(e.pass.scene,e.pass.camera).catch(()=>void 0);i.setRenderTarget(t)}}(e.painted!==Rn||e.marked!==zn)&&(e.painted=Rn,e.marked=zn,Kn=Ir(zn)),e.pass.stepFor(ee(Qh)),qn?.step(i,e.pass,we===null&&(J!==null||Ye(bs.k)<=0)),gf(`chart`)}if(!we&&ys()){let e=J,t=e?jr?.map??0:Ye(bs.k);if(t>0&&Vn){let n=Vn,r=n.pass.uniforms,i=e??Q,a=e?e.tanX:Q.halfW,o=e?e.tanY:Q.halfH;r.uEye.value.set(...i.eye),r.uRight.value.set(i.right[0]*a,i.right[1]*a,i.right[2]*a),r.uUp.value.set(i.up[0]*o,i.up[1]*o,i.up[2]*o),r.uForward.value.set(...i.forward),r.uPersp.value=+!!e,r.uAlpha.value=t,e&&(Dl=e.focal*Math.max(.05,-e.forward[1])/Math.max(1,e.eye[1]-c));let s=r.uCss.value;e&&(r.uCss.value=Dl),n.pass.ready(),r.uCss.value=s,n.pass.shows()&&(we={scene:n.pass.scene,camera:n.pass.camera,fade:t});let l=Un??=Fr(),u=[...Kn,...Nr(),...Qn?[{id:`boat`,x:Qn.x,z:Qn.z,art:`boat`,heading:Qn.heading??0}]:[]],d=Q;l.update(u,(t,n)=>e?kl(e,t,n):Ne(d,[t,c,n],F,I),F,I,t)}}let V=we!==null&&we.fade>=.999;if(V&&Vn!==null&&uf(Vn.pass,n))Rd=0,Bd=0,gf(`end`);else{if(!V){if(pe(),Ni&&ot.ground>0&&(Ni=!1,Ii=!1,H.moved=!1,H.urgent=!1,Li=0,Y(),gf(`ground`)),bd&&!ss)for(let e=performance.now()+Yh;!bd.done(!0)&&bd.ready()&&performance.now()<e;)bd.step();else if(bd&&!bd.done()&&++Od%12==0)bd.step();else if(bd&&ss&&!Md){let e=Ad.budget();Md=e>0&&rh(e)}rn.uSlab.value=Se.slabRadius;let t=J?Wr:qi;if(Ri){Uc(zi.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse).elements,Bi);let e=Gr()?Jh:0;ia&&(ia.frame(Bi,H.data),ea.pool.hasDirty()&&ea.sync());for(let t of Yi)t.see(Bi,H.data,e)}ra.forEach((e,t)=>e.visible=na[t].mesh.visible&&Jl.size>0&&(!Ri||na[t].cutSeen>0));let a=i.state.buffers.depth,o=J!==null&&ue,s=J?kr():xe,c=Lt();if(c&&st&&st.room<c.big.length&&(Yr.remove(st.solid),st.dispose(),st=null),c&&!st){st=Sh({light:rn.uLight,page:wn,revz:ue,town:B,screen:Kr,screenVertex:ed},c),Yr.add(st.solid);let{solid:e,over:n}=st.ahead(J!==null||st.room===0);(bd??=iu(i,Bu)).add([{name:`blast`,scene:e,camera:t,target:s.draw,reversed:o},{name:`blast light`,scene:n,camera:t,target:null}])}let l=st?.take(st.room===0&&!J?null:c,J?J.eye:Q.eye,J!==null,h.glow)??!1,d=Rt();d&&!ct&&(ct=Sh({light:rn.uLight,page:wn,revz:ue,town:B,screen:Kr,screenVertex:ed},d),Yr.add(ct.solid));let f=J!==null,p=ct?[f,!f].find(e=>!lt.has(e)):void 0;if(ct&&p!==void 0&&(p===f||!bd?.left)){lt.add(p);let{solid:e,over:n}=ct.ahead(p),r=p!==f;(bd??=iu(i,Bu)).add([{name:`small blast`,scene:e,camera:t,target:s.draw,reversed:p?ue:!1,later:r},{name:`small blast light`,scene:n,camera:t,target:null,later:r}])}let m=ct?.take(d,J?J.eye:Q.eye,J!==null,h.glow)??!1;if(i.setRenderTarget(s.draw),o&&a.setReversed(!0),i.clear(!0,!0,!1),i.render(Yr,t),o&&a.setReversed(!1),bi&&(ui.tPacked.value=s.draw.texture,i.setRenderTarget(s.out),i.render(bi,Ki)),gf(`town`),P&&(i.setRenderTarget(ft()),i.render(ci,Ki),gf(`ink`)),On&&rr&&(rr.draw(J!==null),gf(`mist`)),On&&(at||ae())&&(at||(wn.tClouds.value=(at=vm(i)).texture),ss&&at.ahead(ie(`sky`,4,2))),On&&J&&h.glow<.98&&J.forward[1]+J.up[1]*J.tanY+Math.abs(J.right[1])*J.tanX>0){at||(wn.tClouds.value=(at=vm(i)).texture);let e=(L()?.skyClouds??1)*(y>1.5||u&&!L()?.5:1);at.draw(Wr,Math.max(4,Math.round(s.draw.width*e)),Math.max(4,Math.round(s.draw.height*e)),n),gf(`clouds`)}let g=On?ae():null;if(g){ut||(ut=Um({page:wn,revz:ue,screen:Kr,screenVertex:ed}),(bd??=iu(i,Bu)).add(ut.ahead().map(e=>({...e,camera:t}))));let{uSkyWarm:e,uSkyDim:a}=nn;ut.ready(i,t,{eye:J?J.eye:Q.eye,persp:J!==null,half:Math.max(Q.halfW,Q.halfH),w:Math.round(F*w),h:Math.round(I*w),seconds:n,dt:r},{warm:e.value,dim:a.value,night:Math.min(1,Math.max(0,(a.value-.6)/.4)),storm:Math.min(1,Math.max(nn.uMistStorm.value.w,It()))},g)}i.setRenderTarget(null),i.render(ii,Ki),gf(`composite`),g&&(ut.lay(i,t),gf(`air`));let _=N(e),b=_r?te():null;b&&_r.update(b,J?J.eye[0]:Q.target[0],J?J.eye[2]:Q.target[2],h,n,w)&&(o&&a.setReversed(!0),i.render(_r.scene,t),o&&a.setReversed(!1),gf(`sheets`));let x=b?b.plain:_.rain;if(x>.01||_.snow>.01){let s=J?J.eye:Q.target,c=e.wind(s[0],s[2]),l=J?{eye:{at:J.eye,forward:J.forward}}:{};mr.update({pixelRatio:w,frame:Q,rain:x,snow:_.snow,wind:c,grade:h,night:h.glow,seconds:n,dt:Math.max(0,r),...l,...On?{bold:1}:{},...v>48?{world:v}:{}})&&(o&&a.setReversed(!0),i.render(mr.scene,t),o&&a.setReversed(!1),gf(`precip`))}if(ge&&(o&&a.setReversed(!0),i.clear(!1,!0,!1),i.render(Qr,t),o&&a.setReversed(!1),gf(`overlay`)),m){let e=ct.over(J!==null,Math.round(F*w),Math.round(I*w));e&&i.render(e,t),gf(`small blast`)}if(l){let e=st.over(J!==null,Math.round(F*w),Math.round(I*w));e&&i.render(e,t),gf(`blast`)}if(Ri)for(let e of Yi)e.whole();ds.length>0&&!J&&(i.setRenderTarget(Sr()),i.clear(!0,!0,!1),i.render(ca,qi),i.setRenderTarget(null),i.render(la,Ki),gf(`ghost`))}if(we){i.setRenderTarget(null);let e=J&&Vn?Vn.pass.uniforms:null,t=e?.uCss.value;e&&(e.uCss.value=Dl),i.render(we.scene,we.camera),e&&(e.uCss.value=t),Un&&i.render(Un.scene,Un.camera),gf(`flat`)}gf(`end`),Rd=i.info.render.calls,Bd=i.info.render.triangles}},airNow:()=>ut?.now()??null,stats(){let e=0,t=0,n={},r=new Map([[$i,`dynamic`],[ea,`movers`],[ta,`haze`]]);for(let e of Ji.values())r.set(e,`chunk`);for(let e of Fa)e&&r.set(e,`far`);for(let e of Ia)e&&r.set(e,`coarse`);for(let e of La)e&&r.set(e,`block`);for(let e of Ra)e&&r.set(e,`vector`);if(n[`tiles:built`]=X.built,Vn){let e=Vn.pass.stats();n[`map:held`]=e.held,n[`map:queued`]=e.queued,n[`map:uploads`]=e.uploads,n[`map:uploadMax`]=e.uploadMax,n[`map:firstMs`]=e.firstMs,n[`map:evicted`]=e.evicted,n[`map:painted`]=e.worker?.painted??0,n[`map:quick`]=e.worker?.quick??0,n[`map:halved`]=e.worker?.halved??0,n[`map:sent`]=e.worker?.sent??0,n[`map:paintMs`]=e.worker?.paintMs??0}n[`tiles:vector`]=X.vector,n[`tiles:traced`]=X.traced,n[`tiles:retried`]=X.retried,n[`tiles:drawn0`]=X.drawn0,n[`tiles:drawn2`]=X.drawn2,n[`tiles:drawn3`]=X.drawn3,n[`tiles:drawn4`]=X.drawn4,n[`tiles:coarse`]=X.coarse,n[`tiles:blocks`]=X.blocks,n[`tiles:swaps`]=X.swaps,n[`tiles:cuts`]=X.cuts,n[`tiles:holes`]=X.holes,n[`tiles:evicted`]=Da.evictions,n[`tiles:heldKB`]=Math.round(Da.held/1024),n[`tiles:drawn`]=Ea.drawnCount,n[`tiles:selectMs`]=X.selectMs,n[`tiles:selectMax`]=X.selectMax,n[`tiles:buildMax`]=X.buildMax,X.selectMax=X.buildMax=0,n[`tiles:workers`]=co?.count??0,n[`tiles:jobs`]=co?.posted??0,n[`tiles:out`]=co?.busy()??0,n[`tiles:waiting`]=co?.done.length??0,n[`tiles:dropped`]=X.dropped,n[`tiles:uploadMax`]=X.uploadMax,n[`tiles:uploadKBMax`]=Math.round(X.uploadKBMax),n[`tiles:workerMs`]=Math.round(co?.workMs??0),n[`tiles:parked`]=po.size,n[`tiles:syncBuilt`]=X.syncBuilt,n[`tiles:fitMax`]=X.fitMax,n[`tiles:postMax`]=X.postMax,n[`tiles:syncMax`]=X.syncMax,X.uploadMax=X.uploadKBMax=X.fitMax=X.postMax=X.syncMax=0,co&&(co.workMs=0),n[`pool:chunk:fits`]=bl,n[`stream:in`]=Ta.in,n[`stream:back`]=Ta.back,n[`stream:snap`]=Ta.snap,n[`stream:jumps`]=Ta.jumps,n[`pool:chunk:runs`]=xl,n[`pool:veiled`]=ua.filter(e=>e.veiled).length,n[`pool:shown`]=ua.filter(e=>e.mesh.visible).length,n[`pool:chunk:still`]=[...yl.values()].filter(e=>performance.now()-e.at>$h).length;for(let i of ua){e+=i.pool.capacity,t+=i.pool.count;let a=`pool:${r.get(i)??`other`}`;n[`${a}:cap`]=(n[`${a}:cap`]??0)+i.pool.capacity,n[`${a}:used`]=(n[`${a}:used`]??0)+i.pool.count,n[`${a}:garbage`]=(n[`${a}:garbage`]??0)+i.pool.garbage,i.pool.capacity>0&&(n[`${a}:n`]=(n[`${a}:n`]??0)+1),i.mesh.visible&&(n[`${a}:drawn`]=(n[`${a}:drawn`]??0)+i.pool.count);for(let e of i.pool.entries.values()){let t=e.key.startsWith(`l:`)?e.key.slice(0,e.key.indexOf(`:`,2)):e.key.slice(0,2);n[t]=(n[t]??0)+e.count}}return{drawCalls:Rd,triangles:Bd,rebuildMs:Ho,rebuild:{...Wo},pending:qo.size,gpu:{vertices:t,bytes:e*26,by:n}}},pending:()=>qo.size,spreadMs:()=>ts,dispose(){wu(),co?.terminate(),co=null;for(let e of ua)e.dispose();for(let e of Do.values())e.alive=!1;Do.clear(),Oo.clear(),ko.clear(),mr.dispose(),_r?.dispose(),qn?.dispose(),yr?.depthTexture?.dispose(),yr?.dispose(),gt.depthTexture?.dispose(),gt.dispose(),Et.dispose(),le(xe),Er&&le(Er),mi?.dispose(),it?.dispose(),at?.dispose(),st?.dispose(),ct?.dispose(),ut?.dispose(),Ft.dispose(),Jt.dispose(),Xt.dispose(),qr?.dispose(),rr?.dispose(),Kr.dispose(),No?.dispose();for(let e of[sn,cn,ln,un,pn,xn,lr,fr,mn,_n,yn,xr])e.dispose();if(q)for(let e of Object.values(q))e?.dispose();i.dispose()}},Hd=null,Ud=0,Wd=new Uint8Array(4),Gd={version:NaN,at:-1/0},Kd=null;function qd(){if(!G||G.size!==v||G.size!==S)return null;let e=performance.now();if(Kd&&(Gd.version===Rn||e-Gd.at<500))return Kd;Gd={version:Rn,at:e};let t=p,n=g,r=G.showing(16),i=new Uint8Array(t*n);for(let e=0;e<n;e++)for(let a=0;a<t;a++)if(r[e*t+a])for(let r=-1;r<=1;r++)for(let o=-1;o<=1;o++){let s=a+o,c=e+r;s>=0&&c>=0&&s<t&&c<n&&(i[c*t+s]=1)}return Kd=i}function Jd(e,t,n,r,i){let a=Math.max(0,Math.floor(t/16)),o=Math.min(p-1,Math.floor(r/16)),s=Math.max(0,Math.floor(n/16)),c=Math.min(g-1,Math.floor(i/16));for(let t=s;t<=c;t++)for(let n=a;n<=o;n++)e[t*p+n]=1}let Yd=[...Ji.values()],Xd=new Uint8Array(p*g),Zd=!1,Qd=new Uint8Array(Oa*ka),$d=new Uint8Array(Aa*ja),ef=new Uint8Array(Ma*Na);function tf(){let e=da&&(!J&&!jr||Ur())?qd():null;if(!e){for(let e of Yi)e.veiled=!1;Zd=!1;return}Zd=!0,Xd.set(e);let t=Math.max(ti,9)+16;if(!Ur()){for(let[e,t,n,r]of ei)Jd(Xd,e-16,t-16,n+16,r+16);for(let[e,t,n,r]of ai)Jd(Xd,e,t,n,r)}Qn&&Jd(Xd,Qn.x-t,Qn.z-t,Qn.x+t,Qn.z+t);for(let e of Xn)Jd(Xd,e.x-e.reach-16,e.z-e.reach-16,e.x+e.reach+16,e.z+e.reach+16);for(let e=0;e<Yd.length;e++)Yd[e].veiled=Xd[e]===0;Qd.fill(0),$d.fill(0),ef.fill(0);let n=0;for(let e=0;e<g;e++)for(let t=0;t<p;t++)Xd[e*p+t]&&(n=Math.imul(n,31)+e*p+t|0,Qd[Pa(t,e)]=1,$d[(e>>Dh)*Aa+(t>>Dh)]=1,ef[(e>>Eh)*Ma+(t>>Eh)]=1);nf=n}let nf=0,rf=e=>{if(Lf(e)!==0)return!1;let t=Rf(e),n=zf(e),r=Co[n*p+t];return(Sa.get(r)?.length??0)>0&&!Fa[Pa(t,n)]?.pool.entries.get(`f:s:${r}`)?.count},af={visible:e=>{if(!Zd)return!0;let t=Lf(e),n=Rf(e),r=zf(e);return t===0?Xd[r*p+n]===1:t===Th?Qd[r*Oa+n]===1:t===Eh?ef[r*Ma+n]===1:$d[r*Aa+n]===1},ready:(e,t)=>Da.state[t]>=ep.ready&&!(u&&Da.state[t]===ep.stale&&rf(e))||Lf(e)===0&&eo[zf(e)*p+Rf(e)]===1,stale:(e,t)=>Da.state[t]===ep.stale,mustRefine:e=>{let t=Lf(e),n=Rf(e),r=zf(e);return t===Th?Ga[r*Oa+n]>0:t===Eh?qa[r*Ma+n]>0:t===Dh&&Ka[r*Aa+n]>0},error:(e,t)=>{let n=Da.error[t],r=Lf(e);return r===0?0:Math.max(Nh,Number.isNaN(n)?r===Th?1*Math.SQRT2:r===Eh?jh:Mh:n)}},of={perspective:!1,x:0,y:0,z:0,focal:0,pxPerCol:1},sf={version:-1,states:-1,veil:-2};function cf(){if(!da||!Z||Al()&&bs.on)return;let e=performance.now(),t=J!==null,n=J?J.eye[0]:gs.target[0],r=J?J.eye[1]:0,i=J?J.eye[2]:gs.target[2],a=J?J.focal:0,o=J?0:I/(2*Q.halfH),s=of;if(Ea.coarse===(L()?.coarse??1)&&sf.version===Da.version&&sf.states===Ya&&sf.veil===(Zd?nf:-1)&&s.perspective===t&&(t?Math.hypot(s.x-n,s.y-r,s.z-i)<2&&Math.abs(s.focal-a)<=s.focal*.01:Math.abs(s.pxPerCol-o)<=s.pxPerCol*.01))return;sf.version=Da.version,sf.states=Ya,sf.veil=Zd?nf:-1,s.perspective=t,s.x=n,s.y=r,s.z=i,s.focal=a,s.pxPerCol=o,Ea.coarse=L()?.coarse??1,Ea.select(af,of),X.cuts++,ao++,to.fill(0),no.fill(0),ro.fill(0),io.fill(0),X.drawn0=X.drawn2=X.drawn3=X.drawn4=0;for(let e=0;e<Ea.drawnCount;e++){let t=Ea.drawn[e],n=Lf(t),r=Rf(t),i=zf(t);if(Da.touch(t,ao),n===0?X.drawn0++:n===Th?X.drawn2++:n===Eh?X.drawn3++:X.drawn4++,n===0){let e=(i>>Th)*Oa+(r>>Th);if(to[e])continue;to[e]=1}else n===Th?no[i*Oa+r]=1:n===Eh?io[i*Ma+r]=1:ro[i*Aa+r]=1;for(let e=Ea.parent(t);e>=0;e=Ea.parent(e))Da.pin(e,ao)}X.holes+=Ea.holes,Wa(Ea.missing);let c=(e,t)=>{for(let n=0;n<e.length;n++){let r=e[n];if(!r)continue;let i=t[n]===0;r.off!==i&&(r.off=i,oo=!0,X.swaps++)}};c(Fa,to),c(Ia,no),c(Ra,io),c(La,ro),X.selectMs=performance.now()-e,X.selectMax=Math.max(X.selectMax,X.selectMs)}function lf(e,t){if(typeof t==`number`)e.push(t);else if(typeof t==`boolean`)e.push(+!!t);else if(t==null)e.push(-1);else if(t instanceof $t)e.push(t.x,t.y);else if(t instanceof W)e.push(t.x,t.y,t.z);else if(t instanceof K||t instanceof er)e.push(t.x,t.y,t.z,t.w);else if(t instanceof Zt)e.push(t.r,t.g,t.b);else if(t instanceof $n)e.push(t.id,t.version);else if(t instanceof dr||t instanceof gr)for(let n of t.elements)e.push(n);else if(Array.isArray(t)||ArrayBuffer.isView(t)){let n=t;for(let t=0;t<n.length;t++)lf(e,n[t])}else e.push(NaN)}function uf(e,t){let n=Bn.now;n.length=0;for(let t in e.uniforms){if(t===`uMistTime`)continue;let r=e.uniforms[t].value;t===`uMistSky`?n.push(r.z,r.w):lf(n,r)}n.push(F,I,w,j);for(let e of Un?.laid()??[])n.push(e.x,e.y,e.heading??0,e.count);e.busy()?Bn.quiet=0:Bn.quiet++;let r=Bn.key,i=Bn.drawn&&Bn.quiet>2&&r.length===n.length;for(let e=0;i&&e<n.length;e++)i=r[e]===n[e];if(i){let e=Math.max(0,t-Bn.seconds);if((Math.hypot(Jn[0]-Bn.drift[0],Jn[1]-Bn.drift[1])+e*(.03+(nn.uSeaHeavy.value.x>0?1.2:0)))*wn.uCss.value*w*j<.25)return!0}return Bn.key=n,Bn.now=r,Bn.drift[0]=Jn[0],Bn.drift[1]=Jn[1],Bn.seconds=t,Bn.drawn=!0,!1}let df=null,ff=null,pf=null,mf=[];function hf(e){let t=i.getContext(),n=t.getExtension(`EXT_disjoint_timer_query_webgl2`);if(n&&df){if(e===null){for(;mf.length&&t.getQueryParameter(mf[0].q,t.QUERY_RESULT_AVAILABLE);){let e=mf.shift();e.into[e.name]=(e.into[e.name]??0)+t.getQueryParameter(e.q,t.QUERY_RESULT)/1e6,t.deleteQuery(e.q),e.last&&df.push(e.into)}ff={}}else pf&&ff&&(t.endQuery(n.TIME_ELAPSED_EXT),mf.push({q:pf,name:e,into:ff,last:e===`end`}),pf=null);e!==`end`&&mf.length<200&&(pf=t.createQuery(),pf&&t.beginQuery(n.TIME_ELAPSED_EXT,pf))}}function gf(e){if(df&&hf(e),!Hd||e===`end`)return;let t=i.getContext();t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,Wd);let n=performance.now();e?(Hd[e]=(Hd[e]??0)+(n-Ud),Hd[`${e}#`]=(Hd[`${e}#`]??0)+1):Hd[`frames#`]=(Hd[`frames#`]??0)+1,Ud=n}return Vd.mapMarks=()=>Un?.laid()??[],Vd.glPrograms=()=>i.info.programs?.length??0,Vd.precipShown=()=>mr.shown,Vd.mistDebug=(e,t)=>{let n=(Math.floor(t)*(On?.image.width??1)+Math.floor(e))*4+1;return{spread:!!G?.spread,version:Rn,ease:An?.rect,field:G?.field[n],shown:An?.shownOf([Math.floor(e),Math.floor(t),Math.floor(e)+1,Math.floor(t)+1])[1],old:G?.old[n],mask:G?.bytes[Math.floor(t)*(On?.image.width??1)+Math.floor(e)]}},Vd.profileLive=e=>{let t=Hd;return Hd=e?{}:null,t},Vd.profileGpu=e=>{let t=df;return df=e?[]:null,e||(pf=null),t},Vd.debugPools=()=>[[`dynamic`,$i],[`movers`,ea],[`haze`,ta],...[...Ji].map(([e,t])=>[`chunk ${e}`,t]),...[[`page`,Ia],[`block`,La],[`vec`,Ra]].flatMap(([e,t])=>t.flatMap((t,n)=>t?[[`${e} ${n}`,t]]:[]))],Vd.debugGround=(e,t=!0)=>{if(e&&Pi&&(Pi.all=!0),Y(),!t)return null;let n=new Uint8Array(Et.width*Et.height*(Ct?2:4));return i.readRenderTargetPixels(Et,0,0,Et.width,Et.height,n),n},Vd.profilePasses=(e,t)=>{Hd={};for(let n=0;n<e;n++)Vd.render(t);let n={};for(let[t,r]of Object.entries(Hd))t.endsWith(`#`)||(n[t]=+(r/e).toFixed(2));return Hd=null,n},Vd}var bg={set:(e,t)=>setTimeout(e,t),clear:e=>clearTimeout(e)},xg=10,Sg=15,Cg=12,wg=60,Tg=120,Eg=90,Dg=500;function Og(e,t=bg){let n=`idle`,r=0,i=0,a=0,o=0,s=0,c=`idle`,l=new Map,u=0,d=null,f=0,p=0,m=0,h=!1,g=0,_=!1,v=`wait`,y=0,b=!1,x={cx:0,cy:0,spread:0,angle:0,at:new Map},S=[],C=(e,t,n)=>{for(S.push({t:e,x:t,y:n});S.length>2&&e-S[0].t>Eg;)S.shift()},w=t=>{let n=S[0],r=S.at(-1);if(S=[],!n||!r||r.t-n.t<8||t-r.t>wg)return;let i=(r.x-n.x)*1e3/(r.t-n.t),a=(r.y-n.y)*1e3/(r.t-n.t);Math.hypot(i,a)>=Tg&&e.fling?.(i,a)},T=()=>{let[e,t]=[...l.values()];return Math.atan2(t.y-e.y,t.x-e.x)*180/Math.PI},E=(e,t)=>((t-e+180)%360+360)%360-180,D=t=>e.dragging?.(t),O=()=>{d!==null&&t.clear(d),d=null},k=()=>{let[e,t]=[...l.values()];return{cx:(e.x+t.x)/2,cy:(e.y+t.y)/2,spread:Math.hypot(e.x-t.x,e.y-t.y)}},A=n=>{if(l.set(n.id,{x:n.x,y:n.y}),l.size===1&&c===`idle`&&(_=e.scheme?.()===`map`),l.size===1&&c===`idle`&&e.grab?.(n.x,n.y))i=o=n.x,a=s=n.y,c=`run`;else if(l.size===1&&c===`idle`){if(c=`press`,i=o=n.x,a=s=n.y,u=n.t,O(),_)return;d=t.set(()=>{d=null,c===`press`&&(c=`spent`,e.erase(i,a))},Wt.longPressMs)}else if(O(),c===`run`&&e.runEnd(),l.size===2&&(c!==`spent`||_)){(c===`orbit`||c===`pan`)&&D(!1),c=`two`;let e=k();f=e.cx,p=e.cy,m=e.spread,v=`wait`,y=T(),x={cx:e.cx,cy:e.cy,spread:e.spread,angle:y,at:new Map([...l].map(([e,t])=>[e,{...t}]))},b=!1,S=[],D(!0)}else(c===`two`||c===`orbit`||c===`pan`)&&D(!1),c=`spent`},j=t=>{let n=l.get(t.id);if(n){if(n.x=t.x,n.y=t.y,c===`run`)e.runMove(t.x,t.y);else if(c===`press`){if(Math.hypot(t.x-i,t.y-a)<=Wt.tapSlop)return;if(O(),e.dragPaints?.(i,a)&&e.runStart(i,a)){c=`run`,e.runMove(t.x,t.y);return}c=_?`pan`:`orbit`,D(!0),_&&(e.pan(t.x-i,t.y-a),S=[],C(t.t,t.x,t.y)),o=t.x,s=t.y}else if(c===`orbit`)e.orbit(t.x-o,t.y-s),o=t.x,s=t.y;else if(c===`pan`)e.pan(t.x-o,t.y-s),C(t.t,t.x,t.y),o=t.x,s=t.y;else if(c===`two`&&l.size===2&&_){let t=k(),n=T();if(v===`wait`){let e=t.cx-x.cx,r=t.cy-x.cy,i=t.spread-x.spread,a=E(x.angle,n);if(Math.hypot(e,r)+Math.abs(i)<xg&&Math.abs(a)<Sg)return;v=[...l].every(([e,t])=>{let n=x.at.get(e);return!!n&&Math.sign(t.y-n.y)===Math.sign(r)&&Math.abs(t.y-n.y)>=2*Math.abs(t.x-n.x)})&&Math.abs(a)<Sg&&Math.abs(i)<xg/2&&Math.abs(r)>2*Math.abs(e)?`tilt`:`free`,f=x.cx,p=x.cy,m=x.spread,y=x.angle}let r=t.cx-f,i=t.cy-p;if(v===`tilt`)e.orbit(0,i);else{(r!==0||i!==0)&&e.pan(r,i),m>0&&t.spread>0&&t.spread!==m&&e.zoom(t.spread/m,t.cx,t.cy);let a=E(x.angle,n);!b&&Math.abs(a)>=Cg?(b=!0,e.twist?.(a,t.cx,t.cy)):b&&n!==y&&e.twist?.(E(y,n),t.cx,t.cy)}f=t.cx,p=t.cy,m=t.spread,y=n}else if(c===`two`&&l.size===2){let t=k();(t.cx!==f||t.cy!==p)&&e.pan(t.cx-f,t.cy-p),m>0&&t.spread>0&&t.spread!==m&&e.zoom(t.spread/m,t.cx,t.cy),f=t.cx,p=t.cy,m=t.spread}}},M=(t,n)=>{if(l.delete(t.id)){if(O(),c===`press`){c=`idle`;let r=t.t-u<=(_?Dg:Wt.tapMs),o=Math.hypot(t.x-i,t.y-a)<=Wt.tapSlop;!n&&r&&o&&e.use(i,a)}else if(c===`pan`)D(!1),c=`idle`,n||w(t.t);else if(c===`two`&&_&&l.size===1){let[e]=[...l.values()];c=`pan`,o=e.x,s=e.y,S=[]}else c===`run`&&e.runEnd(),(c===`orbit`||c===`two`)&&D(!1),c=l.size===0?`idle`:`spent`}},N=()=>{S=[],(n===`orbit`||n===`pan`)&&D(!1),n===`run`&&e.runEnd(),n=`idle`};return{down(t){if(t.type===`touch`)return A(t);n===`idle`&&(e.hoverEnd(),r=t.button,h=e.scheme?.()===`map`,g=t.t,i=o=t.x,a=s=t.y,n=t.button===0&&(t.shift&&e.runStart(t.x,t.y)||!t.shift&&e.grab?.(t.x,t.y))?`run`:`press`)},move(t){if(t.type===`touch`)return j(t);if(n===`idle`)return e.hover(t.x,t.y);if(n===`run`)return e.runMove(t.x,t.y);if(n===`press`){if(Math.hypot(t.x-i,t.y-a)<=Wt.clickSlop)return;if(r===0&&e.dragPaints?.(i,a)&&e.runStart(i,a)){n=`run`,e.runMove(t.x,t.y);return}n=h?r===2?`orbit`:`pan`:r===0?`orbit`:`pan`,D(!0),h&&n===`pan`&&(o=i,s=a,C(g,i,a))}let c=t.x-o,l=t.y-s;o=t.x,s=t.y,n===`orbit`?e.orbit(c,l):(e.pan(c,l),h&&C(t.t,t.x,t.y))},up(t){if(t.type===`touch`)return M(t,!1);if(n===`idle`||t.button!==r)return;let o=n===`press`;h&&n===`pan`&&w(t.t),N(),o&&(r===0?e.use(i,a):r===2&&e.erase(i,a)),e.hover(t.x,t.y)},cancel(e){if(e.type===`touch`)return M(e,!0);N()},leave(){n===`idle`&&e.hoverEnd()},reset(){O(),c===`run`&&e.runEnd(),(c===`orbit`||c===`two`||c===`pan`)&&D(!1),S=[],l.clear(),c=`idle`,N(),e.hoverEnd()}}}function kg(e,t){let n=Og(t),r=[],i=(e,t,n,i)=>{e.addEventListener(t,n,i),r.push(()=>e.removeEventListener(t,n,i))},a=t=>{let n=e.getBoundingClientRect();return{id:t.pointerId,type:t.pointerType===`mouse`?`mouse`:`touch`,x:t.clientX-n.left,y:t.clientY-n.top,button:t.button===0&&t.ctrlKey&&t.pointerType===`mouse`?2:t.button,shift:t.shiftKey,t:t.timeStamp}},o=new Map,s=!1;i(e,`pointerdown`,r=>{o.set(r.pointerId,{x:r.clientX,y:r.clientY,map:t.scheme?.()===`map`,far:0}),o.size>1&&(s=!0),r.pointerType===`mouse`&&r.preventDefault();try{e.setPointerCapture(r.pointerId)}catch{}n.down(a(r))}),i(e,`pointermove`,e=>{let t=o.get(e.pointerId);t&&(t.far=Math.max(t.far,Math.hypot(e.clientX-t.x,e.clientY-t.y))),n.move(a(e))}),i(e,`pointerup`,e=>{n.up(a(e));let t=o.get(e.pointerId);o.delete(e.pointerId);let r=s;if(o.size===0&&(s=!1),!t?.map)return;let i=e.pointerType===`mouse`?Wt.clickSlop:Wt.tapSlop;(r||Math.max(t.far,Math.hypot(e.clientX-t.x,e.clientY-t.y))>i)&&e.stopImmediatePropagation()}),i(e,`pointercancel`,e=>{o.delete(e.pointerId),o.size===0&&(s=!1),n.cancel(a(e))}),i(e,`pointerleave`,e=>{e.pointerType===`mouse`&&n.leave()}),i(e,`contextmenu`,e=>e.preventDefault()),i(window,`blur`,()=>n.reset()),i(e,`wheel`,n=>{n.preventDefault();let r=e.getBoundingClientRect(),i=n.deltaMode===1?n.deltaY*16:n.deltaMode===2?n.deltaY*r.height:n.deltaY,a=n.clientX-r.left,o=n.clientY-r.top;if(t.scheme?.()===`map`)return c(n,i,a,o);if(!n.ctrlKey&&!n.metaKey&&t.scroll?.(i,n.deltaMode!==0,a,o))return;let s=n.ctrlKey?Wt.pinchZoom:Wt.wheelZoom;t.zoom(Math.exp(-i*s),a,o)},{passive:!1});let c=(n,r,i,a)=>{if(n.shiftKey&&!n.ctrlKey){let o=n.deltaMode===1?n.deltaX*16:n.deltaMode===2?n.deltaX*e.getBoundingClientRect().width:n.deltaX;t.scroll?.(r===0?o:r,n.deltaMode!==0,i,a);return}if(r===0)return;let o=n.ctrlKey?Math.exp(-r*Wt.pinchZoom):n.deltaMode===0?Math.exp(-r*Math.log(1+Wt.mapNotch)/100):r<0?1+Wt.mapNotch:1/(1+Wt.mapNotch);t.zoom(o,i,a)},l=1;return i(e,`gesturestart`,e=>{e.preventDefault(),l=e.scale}),i(e,`gesturechange`,n=>{if(n.preventDefault(),!(n.scale>0)||!(l>0))return;let r=e.getBoundingClientRect();`ontouchstart`in window||t.zoom(n.scale/l,n.clientX-r.left,n.clientY-r.top),l=n.scale}),i(e,`gestureend`,e=>e.preventDefault()),()=>{n.reset();for(let e of r)e()}}export{$ as a,mc as c,hc as d,lc as f,sp as i,gc as l,yg as n,_c as o,Hi as p,op as r,fc as s,kg as t,pc as u};