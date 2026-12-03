const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["app/g3/post-fx-webgpu-Cp0CF_xV.js","app/g3/three.core-_Gpck-_x.js","app/g3/three.webgpu-CvDb7xsW.js","app/g3/three.tsl-Bt5wXMLZ.js","app/g3/post-fx-7C5mWoxq.js","app/g3/cloud-glsl-PZaRfzlM.js","app/g3/cloud-noise-4KHaTTHs.js","app/g3/three.webgpu-C2lcotTB.js","app/g3/renderer-backend-webgpu-DhdzG1UY.js","app/g3/preload-helper-Czpn1I53.js","app/g3/cloud-scene-5oDbwZ0P.js","app/g3/scene-tree-DWunF9ee.js","app/g3/fleet-actions-7ABiZzO2.js","app/g3/theme-library-Bo41Ue4S.js","app/g3/theme-library-BCgvT__Y.css","app/g3/ship-overrides-DvMQN958.js","app/g3/asset-base-CYEXMTuQ.js","app/g3/camera-modes-uIsKXSgv.js","app/g3/camera-modes-DZXwsaX4.js","app/g3/ui-CdNtbOCn.js","app/g3/confirm-modal-CEF8ty45.js","app/g3/news-BdTtaRgP.js","app/g3/news-B6O4eoB0.js"])))=>i.map(i=>d[i]);
import{_ as e,a as t,c as n,f as r,h as i,i as a,l as o,m as s,n as c,o as l,p as u,r as d,s as f,t as p,u as m}from"./theme-library-Bo41Ue4S.js";import{t as h}from"./preload-helper-Czpn1I53.js";import{$ as g,$r as _,$s as v,Ao as y,As as b,At as x,B as S,Ba as C,Bt as w,Co as T,Dr as E,Ds as D,Er as O,Es as k,Fo as ee,Fr as A,Fs as j,Gi as M,Gs as N,Ha as te,Hr as ne,Hs as re,Ht as ie,I as ae,Ia as oe,Io as se,Ir as ce,Is as le,Ja as ue,Jr as P,Kr as F,La as de,Li as fe,Ma as pe,Mo as me,Mr as he,Ms as ge,Mt as _e,N as ve,Nn as ye,Nr as be,Nt as xe,Oa as Se,Os as Ce,Pi as we,Po as Te,Ps as I,Pt as L,Q as Ee,Qa as De,Qr as Oe,Qs as R,R as z,Ra as B,So as V,Ts as H,Us as ke,V as Ae,Vt as je,Wa as Me,Wt as Ne,Xi as Pe,Ya as Fe,Yi as Ie,Yr as Le,Z as Re,Za as ze,Zi as Be,Zr as U,_i as Ve,_o as He,as as Ue,at as We,ba as Ge,bo as Ke,cc as qe,cn as Je,cr as Ye,d as Xe,dc as Ze,dn as Qe,do as $e,dt as et,ec as tt,ei as nt,en as rt,eo as it,et as at,ft as ot,ga as st,gi as ct,go as lt,gt as ut,ha as dt,ic as ft,ii as pt,io as mt,it as ht,jn as gt,jr as _t,js as vt,ks as yt,li as bt,ln as xt,ma as St,mn as Ct,mo as wt,nc as Tt,no as Et,ns as Dt,nt as Ot,oc as kt,oi as At,oo as jt,ot as Mt,pa as Nt,pi as Pt,pn as Ft,pt as It,q as Lt,qa as Rt,ro as zt,sc as Bt,sn as Vt,so as Ht,tc as Ut,ti as Wt,to as Gt,ua as Kt,uc as qt,ur as Jt,us as Yt,va as Xt,vo as Zt,vs as Qt,ws as $t,xa as en,xo as tn,xr as nn,y as rn,yn as an,yo as on,yr as sn,ys as cn,z as ln,za as un}from"./three.core-_Gpck-_x.js";import{A as dn,C as fn,D as pn,E as mn,F as hn,I as gn,M as _n,N as vn,O as yn,P as bn,S as xn,T as Sn,_ as Cn,b as wn,g as Tn,h as En,i as Dn,n as On,o as kn,p as An,r as jn,s as Mn,u as Nn,v as Pn,w as Fn,x as In,y as Ln}from"./ship-overrides-DvMQN958.js";import{a as Rn,i as zn,n as Bn,r as Vn,t as Hn}from"./asset-base-CYEXMTuQ.js";import{n as Un,r as Wn,t as Gn}from"./crypto-BjKJ_p09.js";import{a as Kn,c as qn,n as Jn,o as Yn,r as Xn,s as Zn,t as Qn,u as $n}from"./confirm-modal-CEF8ty45.js";import{_ as er,a as tr,b as nr,c as rr,h as ir,i as ar,l as or,m as sr,n as cr,o as lr,r as ur,s as dr,t as fr,u as pr,v as mr,y as hr}from"./camera-modes-DZXwsaX4.js";import{r as gr}from"./news-B6O4eoB0.js";function _r(){let e=null,t=!1,n=null,r=null;function i(t,a){n(t,a),r=e.requestAnimationFrame(i)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function vr(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer();e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback();let s;if(r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}function i(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)}function a(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))}function o(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}return{get:i,remove:a,update:o}}var W={alphahash_fragment:`#ifdef USE_ALPHAHASH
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
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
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
} // validated`,cube_uv_reflection_fragment:`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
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
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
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
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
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
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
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
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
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
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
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
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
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
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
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
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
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
		vec3 iridescenceF0;
		vec3 iridescenceFresnelDielectric;
		vec3 iridescenceFresnelMetallic;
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
		float roughness = material.clearcoatRoughness;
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
	float roughness = material.roughness;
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
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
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
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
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
vec3 BRDF_GGX_Multiscatter( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 singleScatter = BRDF_GGX( lightDir, viewDir, normal, material );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 dfgV = texture2D( dfgLUT, vec2( material.roughness, dotNV ) ).rg;
	vec2 dfgL = texture2D( dfgLUT, vec2( material.roughness, dotNL ) ).rg;
	vec3 FssEss_V = material.specularColorBlended * dfgV.x + material.specularF90 * dfgV.y;
	vec3 FssEss_L = material.specularColorBlended * dfgL.x + material.specularF90 * dfgL.y;
	float Ess_V = dfgV.x + dfgV.y;
	float Ess_L = dfgL.x + dfgL.y;
	float Ems_V = 1.0 - Ess_V;
	float Ems_L = 1.0 - Ess_L;
	vec3 Favg = material.specularColorBlended + ( 1.0 - material.specularColorBlended ) * 0.047619;
	vec3 Fms = FssEss_V * FssEss_L * Favg / ( 1.0 - Ems_V * Ems_L * Favg + EPSILON );
	float compensationFactor = Ems_V * Ems_L;
	vec3 multiScatter = Fms * compensationFactor;
	return singleScatter + multiScatter;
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
	reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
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
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnelDielectric, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceFresnelMetallic, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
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
		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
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
	#ifdef USE_LIGHT_PROBES_GRID
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = inverseTransformDirection( geometryNormal, viewMatrix );
		irradiance += getLightProbeGridIrradiance( probeWorldPos, probeWorldNormal );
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
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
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
#endif`,lightprobes_pars_fragment:`#ifdef USE_LIGHT_PROBES_GRID
uniform highp sampler3D probesSH;
uniform vec3 probesMin;
uniform vec3 probesMax;
uniform vec3 probesResolution;
vec3 getLightProbeGridIrradiance( vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 resMinusOne = res - 1.0;
	vec3 probeSpacing = gridRange / resMinusOne;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.0, 1.0 );
	uvw = uvw * resMinusOne / res + 0.5 / res;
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
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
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
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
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
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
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
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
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
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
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
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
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
	vec3 n = inverseTransformDirection( normal, viewMatrix );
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
}`,backgroundCube_frag:`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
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
void main () {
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
#include <cube_uv_reflection_fragment>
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
#include <cube_uv_reflection_fragment>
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
#ifdef USE_DISPERSION
	uniform float dispersion;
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
#include <cube_uv_reflection_fragment>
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
}`},G={common:{diffuse:{value:new at(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new P},alphaMap:{value:null},alphaMapTransform:{value:new P},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new P}},envmap:{envMap:{value:null},envMapRotation:{value:new P},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new P}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new P}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new P},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new P},normalScale:{value:new I(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new P},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new P}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new P}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new P}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new at(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:null},probesMin:{value:new j},probesMax:{value:new j},probesResolution:{value:new j}},points:{diffuse:{value:new at(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new P},alphaTest:{value:0},uvTransform:{value:new P}},sprite:{diffuse:{value:new at(16777215)},opacity:{value:1},center:{value:new I(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new P},alphaMap:{value:null},alphaMapTransform:{value:new P},alphaTest:{value:0}}},yr={basic:{uniforms:Bt([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.fog]),vertexShader:W.meshbasic_vert,fragmentShader:W.meshbasic_frag},lambert:{uniforms:Bt([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new at(0)},envMapIntensity:{value:1}}]),vertexShader:W.meshlambert_vert,fragmentShader:W.meshlambert_frag},phong:{uniforms:Bt([G.common,G.specularmap,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.fog,G.lights,{emissive:{value:new at(0)},specular:{value:new at(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:W.meshphong_vert,fragmentShader:W.meshphong_frag},standard:{uniforms:Bt([G.common,G.envmap,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.roughnessmap,G.metalnessmap,G.fog,G.lights,{emissive:{value:new at(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag},toon:{uniforms:Bt([G.common,G.aomap,G.lightmap,G.emissivemap,G.bumpmap,G.normalmap,G.displacementmap,G.gradientmap,G.fog,G.lights,{emissive:{value:new at(0)}}]),vertexShader:W.meshtoon_vert,fragmentShader:W.meshtoon_frag},matcap:{uniforms:Bt([G.common,G.bumpmap,G.normalmap,G.displacementmap,G.fog,{matcap:{value:null}}]),vertexShader:W.meshmatcap_vert,fragmentShader:W.meshmatcap_frag},points:{uniforms:Bt([G.points,G.fog]),vertexShader:W.points_vert,fragmentShader:W.points_frag},dashed:{uniforms:Bt([G.common,G.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:W.linedashed_vert,fragmentShader:W.linedashed_frag},depth:{uniforms:Bt([G.common,G.displacementmap]),vertexShader:W.depth_vert,fragmentShader:W.depth_frag},normal:{uniforms:Bt([G.common,G.bumpmap,G.normalmap,G.displacementmap,{opacity:{value:1}}]),vertexShader:W.meshnormal_vert,fragmentShader:W.meshnormal_frag},sprite:{uniforms:Bt([G.sprite,G.fog]),vertexShader:W.sprite_vert,fragmentShader:W.sprite_frag},background:{uniforms:{uvTransform:{value:new P},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:W.background_vert,fragmentShader:W.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new P}},vertexShader:W.backgroundCube_vert,fragmentShader:W.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:W.cube_vert,fragmentShader:W.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:W.equirect_vert,fragmentShader:W.equirect_frag},distance:{uniforms:Bt([G.common,G.displacementmap,{referencePosition:{value:new j},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:W.distance_vert,fragmentShader:W.distance_frag},shadow:{uniforms:Bt([G.lights,G.fog,{color:{value:new at(0)},opacity:{value:1}}]),vertexShader:W.shadow_vert,fragmentShader:W.shadow_frag}};yr.physical={uniforms:Bt([yr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new P},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new P},clearcoatNormalScale:{value:new I(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new P},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new P},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new P},sheen:{value:0},sheenColor:{value:new at(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new P},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new P},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new P},transmissionSamplerSize:{value:new I},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new P},attenuationDistance:{value:0},attenuationColor:{value:new at(0)},specularColor:{value:new at(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new P},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new P},anisotropyVector:{value:new I},anisotropyMap:{value:null},anisotropyMapTransform:{value:new P}}]),vertexShader:W.meshphysical_vert,fragmentShader:W.meshphysical_frag};var br={r:0,b:0,g:0},xr=new Le,Sr=new P;Sr.set(-1,0,0,0,1,0,0,0,1);function Cr(e,t,n,r,i,a){let o=new at(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t){let r=!1,i=p(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))}function h(t,n){let i=p(n);i&&(i.isCubeTexture||i.mapping===306)?(l===void 0&&(l=new U(new z(1,1,1),new T({name:`BackgroundCubeMaterial`,uniforms:R(yr.backgroundCube.uniforms),vertexShader:yr.backgroundCube.vertexShader,fragmentShader:yr.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(xr.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isCubeTexture&&i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(Sr),l.material.toneMapped=Ot.getTransfer(i.colorSpace)!==tn,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new U(new Be(2,2),new T({name:`BackgroundMaterial`,uniforms:R(yr.background.uniforms),vertexShader:yr.background.vertexShader,fragmentShader:yr.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=Ot.getTransfer(i.colorSpace)!==tn,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))}function g(t,r){t.getRGB(br,ft(e)),n.buffers.color.setClear(br.r,br.g,br.b,r,a)}function _(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:m,addToRenderList:h,dispose:_}}function wr(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=f(null),a=i,o=!1;function s(n,r,i,s,c){let u=!1,f=d(n,s,i,r);a!==f&&(a=f,l(a.object)),u=p(n,s,i,c),u&&m(n,s,i,c),c!==null&&t.update(c,e.ELEMENT_ARRAY_BUFFER),(u||o)&&(o=!1,b(n,r,i,s),c!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(c).buffer))}function c(){return e.createVertexArray()}function l(t){return e.bindVertexArray(t)}function u(t){return e.deleteVertexArray(t)}function d(e,t,n,i){let a=i.wireframe===!0,o=r[t.id];o===void 0&&(o={},r[t.id]=o);let s=e.isInstancedMesh===!0?e.id:0,l=o[s];l===void 0&&(l={},o[s]=l);let u=l[n.id];u===void 0&&(u={},l[n.id]=u);let d=u[a];return d===void 0&&(d=f(c()),u[a]=d),d}function f(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function p(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function m(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function h(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function g(e){_(e,0)}function _(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function v(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function y(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function b(n,r,i,a){h();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.stride,p=s.offset;if(t.isInstancedInterleavedBuffer){for(let e=0;e<i.locationSize;e++)_(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)_(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)g(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)y(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}v()}function x(){T();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e]}}function S(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)u(t[e].object),delete t[e];delete n[e]}}delete r[e.id]}function C(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)u(i[e].object),delete i[e];delete r[e.id]}}}function w(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)u(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}}function T(){E(),o=!0,a!==i&&(a=i,l(a.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:s,reset:T,resetDefaultState:E,dispose:x,releaseStatesOfGeometry:S,releaseStatesOfObject:w,releaseStatesOfProgram:C,initAttributes:h,enableAttribute:g,disableUnusedAttributes:v}}function Tr(e,t,n){let r;function i(e){r=e}function a(t,i){e.drawArrays(r,t,i),n.update(i,r,1)}function o(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))}function s(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}this.setMode=i,this.render=a,this.renderInstances=o,this.renderMultiDraw=s}function Er(e,t,n,r){let i;function a(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(t){return!(t!==1023&&r.convert(t)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT))}function s(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE)&&n!==1015&&!i)}function c(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let l=n.precision===void 0?`highp`:n.precision,u=c(l);u!==l&&(qt(`WebGLRenderer:`,l,`not supported, using`,u,`instead.`),l=u);let d=n.logarithmicDepthBuffer===!0,f=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`);n.reversedDepthBuffer===!0&&f===!1&&qt(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`);let p=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),m=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),h=e.getParameter(e.MAX_TEXTURE_SIZE),g=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),_=e.getParameter(e.MAX_VERTEX_ATTRIBS),v=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),y=e.getParameter(e.MAX_VARYING_VECTORS),b=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),x=e.getParameter(e.MAX_SAMPLES),S=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:s,precision:l,logarithmicDepthBuffer:d,reversedDepthBuffer:f,maxTextures:p,maxVertexTextures:m,maxTextureSize:h,maxCubemapSize:g,maxAttributes:_,maxVertexUniforms:v,maxVaryings:y,maxFragmentUniforms:b,maxSamples:x,samples:S}}function Dr(e){let t=this,n=null,r=0,i=!1,a=!1,o=new Pe,s=new P,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,u(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=u(e,t,0)},this.setState=function(t,o,s){let d=t.clippingPlanes,f=t.clipIntersection,p=t.clipShadows,m=e.get(t);if(!i||d===null||d.length===0||a&&!p)a?u(null):l();else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=u(d,o,t,s);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(){c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0}function u(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Or=4,kr=[.125,.215,.35,.446,.526,.582],Ar=20,jr=256,Mr=new M,Nr=new at,Pr=null,Fr=0,Ir=0,Lr=!1,Rr=new j,zr=class{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=Rr}=i;Pr=this._renderer.getRenderTarget(),Fr=this._renderer.getActiveCubeFace(),Ir=this._renderer.getActiveMipmapLevel(),Lr=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);let s=this._allocateTargets();return s.depthBuffer=!0,this._sceneToCubeUV(e,n,r,s,o),t>0&&this._blur(s,0,0,t),this._applyPMREM(s),this._cleanup(s),s}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Kr(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Gr(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=2**this._lodMax}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Pr,Fr,Ir),this._renderer.xr.enabled=Lr,e.scissorTest=!1,Hr(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Pr=this._renderer.getRenderTarget(),Fr=this._renderer.getActiveCubeFace(),Ir=this._renderer.getActiveMipmapLevel(),Lr=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:E,minFilter:E,generateMipmaps:!1,type:ye,format:Ge,colorSpace:be,depthBuffer:!1},r=Vr(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Vr(e,t,n);let{_lodMax:r}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=Br(r)),this._blurMaterial=Wr(r,e,t),this._ggxMaterial=Ur(r,e,t)}return r}_compileMaterial(e){let t=new U(new Ae,e);this._renderer.compile(t,Mr)}_sceneToCubeUV(e,t,n,r,i){let a=new Ie(90,1,t,n),o=[1,-1,1,1,1,1],s=[1,1,1,-1,-1,-1],c=this._renderer,l=c.autoClear,u=c.toneMapping;c.getClearColor(Nr),c.toneMapping=0,c.autoClear=!1,c.state.buffers.depth.getReversed()&&(c.setRenderTarget(r),c.clearDepth(),c.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new U(new z,new Oe({name:`PMREM.Background`,side:1,depthWrite:!1,depthTest:!1})));let d=this._backgroundBox,f=d.material,p=!1,m=e.background;m?m.isColor&&(f.color.copy(m),e.background=null,p=!0):(f.color.copy(Nr),p=!0);for(let t=0;t<6;t++){let n=t%3;n===0?(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x+s[t],i.y,i.z)):n===1?(a.up.set(0,0,o[t]),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y+s[t],i.z)):(a.up.set(0,o[t],0),a.position.set(i.x,i.y,i.z),a.lookAt(i.x,i.y,i.z+s[t]));let l=this._cubeSize;Hr(r,n*l,t>2?l:0,l,l),c.setRenderTarget(r),p&&c.render(d,a),c.render(e,a)}c.toneMapping=u,c.autoClear=l,e.background=m}_textureToCubeUV(e,t){let n=this._renderer,r=e.mapping===301||e.mapping===302;r?(this._cubemapMaterial===null&&(this._cubemapMaterial=Kr()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Gr());let i=r?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=i;let o=i.uniforms;o.envMap.value=e;let s=this._cubeSize;Hr(t,0,0,3*s,2*s),n.setRenderTarget(t),n.render(a,Mr)}_applyPMREM(e){let t=this._renderer,n=t.autoClear;t.autoClear=!1;let r=this._lodMeshes.length;for(let t=1;t<r;t++)this._applyGGXFilter(e,t-1,t);t.autoClear=n}_applyGGXFilter(e,t,n){let r=this._renderer,i=this._pingPongRenderTarget,a=this._ggxMaterial,o=this._lodMeshes[n];o.material=a;let s=a.uniforms,c=n/(this._lodMeshes.length-1),l=t/(this._lodMeshes.length-1),u=Math.sqrt(c*c-l*l)*(0+c*1.25),{_lodMax:d}=this,f=this._sizeLods[n],p=3*f*(n>d-Or?n-d+Or:0),m=4*(this._cubeSize-f);s.envMap.value=e.texture,s.roughness.value=u,s.mipInt.value=d-t,Hr(i,p,m,3*f,2*f),r.setRenderTarget(i),r.render(o,Mr),s.envMap.value=i.texture,s.roughness.value=0,s.mipInt.value=d-n,Hr(e,p,m,3*f,2*f),r.setRenderTarget(e),r.render(o,Mr)}_blur(e,t,n,r,i){let a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,r,`latitudinal`,i),this._halfBlur(a,e,n,n,r,`longitudinal`,i)}_halfBlur(e,t,n,r,i,a,o){let s=this._renderer,c=this._blurMaterial;a!==`latitudinal`&&a!==`longitudinal`&&Ut(`blur direction must be either latitudinal or longitudinal!`);let l=this._lodMeshes[r];l.material=c;let u=c.uniforms,d=this._sizeLods[n]-1,f=isFinite(i)?Math.PI/(2*d):2*Math.PI/(2*Ar-1),p=i/f,m=isFinite(i)?1+Math.floor(3*p):Ar;m>Ar&&qt(`sigmaRadians, ${i}, is too large and will clip, as it requested ${m} samples when the maximum is set to ${Ar}`);let h=[],g=0;for(let e=0;e<Ar;++e){let t=e/p,n=Math.exp(-t*t/2);h.push(n),e===0?g+=n:e<m&&(g+=2*n)}for(let e=0;e<h.length;e++)h[e]=h[e]/g;u.envMap.value=e.texture,u.samples.value=m,u.weights.value=h,u.latitudinal.value=a===`latitudinal`,o&&(u.poleAxis.value=o);let{_lodMax:_}=this;u.dTheta.value=f,u.mipInt.value=_-n;let v=this._sizeLods[r];Hr(t,3*v*(r>_-Or?r-_+Or:0),4*(this._cubeSize-v),3*v,2*v),s.setRenderTarget(t),s.render(l,Mr)}};function Br(e){let t=[],n=[],r=[],i=e,a=e-Or+1+kr.length;for(let o=0;o<a;o++){let a=2**i;t.push(a);let s=1/a;o>e-Or?s=kr[o-e+Or-1]:o===0&&(s=0),n.push(s);let c=1/(a-2),l=-c,u=1+c,d=[l,l,u,l,u,u,l,l,u,u,l,u],f=new Float32Array(108),p=new Float32Array(72),m=new Float32Array(36);for(let e=0;e<6;e++){let t=e%3*2/3-1,n=e>2?0:-1,r=[t,n,0,t+2/3,n,0,t+2/3,n+1,0,t,n,0,t+2/3,n+1,0,t,n+1,0];f.set(r,18*e),p.set(d,12*e);let i=[e,e,e,e,e,e];m.set(i,6*e)}let h=new Ae;h.setAttribute(`position`,new S(f,3)),h.setAttribute(`uv`,new S(p,2)),h.setAttribute(`faceIndex`,new S(m,1)),r.push(new U(h,null)),i>Or&&i--}return{lodMeshes:r,sizeLods:t,sigmas:n}}function Vr(e,t,n){let r=new ke(e,t,n);return r.texture.mapping=306,r.texture.name=`PMREM.cubeUv`,r.scissorTest=!0,r}function Hr(e,t,n,r,i){e.viewport.set(t,n,r,i),e.scissor.set(t,n,r,i)}function Ur(e,t,n){return new T({name:`PMREMGGXConvolution`,defines:{GGX_SAMPLES:jr,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:qr(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Wr(e,t,n){let r=new Float32Array(Ar),i=new j(0,1,0);return new T({name:`SphericalGaussianBlur`,defines:{n:Ar,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/n,CUBEUV_MAX_MIP:`${e}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:r},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:qr(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Gr(){return new T({name:`EquirectangularToCubeUV`,uniforms:{envMap:{value:null}},vertexShader:qr(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function Kr(){return new T({name:`CubemapToCubeUV`,uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:qr(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:0,depthTest:!1,depthWrite:!1})}function qr(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}var Jr=class extends ke{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new ut(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new z(5,5,5),i=new T({name:`CubemapFromEquirect`,uniforms:R(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new U(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=E),new ot(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}};function Yr(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t=!1){return e==null?null:t?o(e):a(e)}function a(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304)if(t.has(n)){let e=t.get(n).texture;return s(e,n.mapping)}else{let r=n.image;if(r&&r.height>0){let i=new Jr(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,l),s(i.texture,n.mapping)}else return null}}return n}function o(t){if(t&&t.isTexture){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),s=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==s)return r===null&&(r=new zr(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let s=t.image;return a&&s&&s.height>0||o&&s&&c(s)?(r===null&&(r=new zr(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,u),i.texture):null}}}return t}function s(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function c(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function l(e){let n=e.target;n.removeEventListener(`dispose`,l);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function u(e){let t=e.target;t.removeEventListener(`dispose`,u);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}function d(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}return{get:i,dispose:d}}function Xr(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Ze(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Zr(e,t,n,r){let i={},a=new WeakMap;function o(e){let s=e.target;s.index!==null&&t.remove(s.index);for(let e in s.attributes)t.remove(s.attributes[e]);s.removeEventListener(`dispose`,o),delete i[s.id];let c=a.get(s);c&&(t.remove(c),a.delete(s)),r.releaseStatesOfGeometry(s),s.isInstancedBufferGeometry===!0&&delete s._maxInstanceCount,n.memory.geometries--}function s(e,t){return i[t.id]===!0?t:(t.addEventListener(`dispose`,o),i[t.id]=!0,n.memory.geometries++,t)}function c(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)}function l(e){let n=[],r=e.index,i=e.attributes.position,o=0;if(i===void 0)return;if(r!==null){let e=r.array;o=r.version;for(let t=0,r=e.length;t<r;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];n.push(r,i,i,a,a,r)}}else{let e=i.array;o=i.version;for(let t=0,r=e.length/3-1;t<r;t+=3){let e=t+0,r=t+1,i=t+2;n.push(e,r,r,i,i,e)}}let s=new(i.count>=65535?cn:Qt)(n,1);s.version=o;let c=a.get(e);c&&t.remove(c),a.set(e,s)}function u(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)}return{get:s,update:c,getWireframeAttribute:u}}function Qr(e,t,n){let r;function i(e){r=e}let a,o;function s(e){a=e.type,o=e.bytesPerElement}function c(t,i){e.drawElements(r,i,a,t*o),n.update(i,r,1)}function l(t,i,s){s!==0&&(e.drawElementsInstanced(r,i,a,t*o,s),n.update(i,r,s))}function u(e,i,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,i,0,a,e,0,o);let s=0;for(let e=0;e<o;e++)s+=i[e];n.update(s,r,1)}this.setMode=i,this.setIndex=s,this.render=c,this.renderInstances=l,this.renderMultiDraw=u}function $r(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};function r(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:Ut(`WebGLInfo: Unknown draw mode:`,r);break}}function i(){n.calls=0,n.triangles=0,n.points=0,n.lines=0}return{memory:t,render:n,programs:null,autoReset:!0,reset:i,update:r}}function ei(e,t,n){let r=new WeakMap,i=new le;function a(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new xe(h,p,m,u);g.type=Ct,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new I(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}return{update:a}}function ti(e,t,n,r,i){let a=new WeakMap;function o(r){let o=i.render.frame,s=r.geometry,l=t.get(r,s);if(a.get(l)!==o&&(t.update(l),a.set(l,o)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,c)===!1&&r.addEventListener(`dispose`,c),a.get(r)!==o&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,o))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==o&&(e.update(),a.set(e,o))}return l}function s(){a=new WeakMap}function c(e){let t=e.target;t.removeEventListener(`dispose`,c),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:o,dispose:s}}var ni={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function ri(e,t,n,r,i){let a=new ke(t,n,{type:e,depthBuffer:r,stencilBuffer:i,depthTexture:r?new ie(t,n):void 0}),o=new ke(t,n,{type:ye,depthBuffer:!1,stencilBuffer:!1}),s=new Ae;s.setAttribute(`position`,new Ft([-1,3,0,-1,-1,0,3,-1,0],3)),s.setAttribute(`uv`,new Ft([0,2,0,0,2,0],2));let c=new Et({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),l=new U(s,c),u=new M(-1,1,1,-1,0,1),d=null,f=null,p=!1,m,h=null,g=[],_=!1;this.setSize=function(e,t){a.setSize(e,t),o.setSize(e,t);for(let n=0;n<g.length;n++){let r=g[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){g=e,_=g.length>0&&g[0].isRenderPass===!0;let t=a.width,n=a.height;for(let e=0;e<g.length;e++){let r=g[e];r.setSize&&r.setSize(t,n)}},this.begin=function(e,t){if(p||e.toneMapping===0&&g.length===0)return!1;if(h=t,t!==null){let e=t.width,n=t.height;(a.width!==e||a.height!==n)&&this.setSize(e,n)}return _===!1&&e.setRenderTarget(a),m=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return _},this.end=function(e,t){e.toneMapping=m,p=!0;let n=a,r=o;for(let i=0;i<g.length;i++){let a=g[i];if(a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1)){let e=n;n=r,r=e}}if(d!==e.outputColorSpace||f!==e.toneMapping){d=e.outputColorSpace,f=e.toneMapping,c.defines={},Ot.getTransfer(d)===`srgb`&&(c.defines.SRGB_TRANSFER=``);let t=ni[f];t&&(c.defines[t]=``),c.needsUpdate=!0}c.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(h),e.render(l,u),h=null,p=!1},this.isCompositing=function(){return p},this.dispose=function(){a.depthTexture&&a.depthTexture.dispose(),a.dispose(),o.dispose(),s.dispose(),c.dispose()}}var ii=new Ue,ai=new ie(1,1),oi=new xe,si=new _e,ci=new ut,li=[],ui=[],di=new Float32Array(16),fi=new Float32Array(9),pi=new Float32Array(4);function mi(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=li[i];if(a===void 0&&(a=new Float32Array(i),li[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function hi(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function gi(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function _i(e,t){let n=ui[t];n===void 0&&(n=new Int32Array(t),ui[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function vi(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function yi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(hi(n,t))return;e.uniform2fv(this.addr,t),gi(n,t)}}function bi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(hi(n,t))return;e.uniform3fv(this.addr,t),gi(n,t)}}function xi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(hi(n,t))return;e.uniform4fv(this.addr,t),gi(n,t)}}function Si(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(hi(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),gi(n,t)}else{if(hi(n,r))return;pi.set(r),e.uniformMatrix2fv(this.addr,!1,pi),gi(n,r)}}function Ci(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(hi(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),gi(n,t)}else{if(hi(n,r))return;fi.set(r),e.uniformMatrix3fv(this.addr,!1,fi),gi(n,r)}}function wi(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(hi(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),gi(n,t)}else{if(hi(n,r))return;di.set(r),e.uniformMatrix4fv(this.addr,!1,di),gi(n,r)}}function Ti(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function Ei(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(hi(n,t))return;e.uniform2iv(this.addr,t),gi(n,t)}}function Di(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(hi(n,t))return;e.uniform3iv(this.addr,t),gi(n,t)}}function Oi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(hi(n,t))return;e.uniform4iv(this.addr,t),gi(n,t)}}function ki(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function Ai(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(hi(n,t))return;e.uniform2uiv(this.addr,t),gi(n,t)}}function ji(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(hi(n,t))return;e.uniform3uiv(this.addr,t),gi(n,t)}}function Mi(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(hi(n,t))return;e.uniform4uiv(this.addr,t),gi(n,t)}}function Ni(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i);let a;this.type===e.SAMPLER_2D_SHADOW?(ai.compareFunction=n.isReversedDepthBuffer()?518:515,a=ai):a=ii,n.setTexture2D(t||a,i)}function Pi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||si,i)}function Fi(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTextureCube(t||ci,i)}function Ii(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||oi,i)}function Li(e){switch(e){case 5126:return vi;case 35664:return yi;case 35665:return bi;case 35666:return xi;case 35674:return Si;case 35675:return Ci;case 35676:return wi;case 5124:case 35670:return Ti;case 35667:case 35671:return Ei;case 35668:case 35672:return Di;case 35669:case 35673:return Oi;case 5125:return ki;case 36294:return Ai;case 36295:return ji;case 36296:return Mi;case 35678:case 36198:case 36298:case 36306:case 35682:return Ni;case 35679:case 36299:case 36307:return Pi;case 35680:case 36300:case 36308:case 36293:return Fi;case 36289:case 36303:case 36311:case 36292:return Ii}}function Ri(e,t){e.uniform1fv(this.addr,t)}function zi(e,t){let n=mi(t,this.size,2);e.uniform2fv(this.addr,n)}function Bi(e,t){let n=mi(t,this.size,3);e.uniform3fv(this.addr,n)}function Vi(e,t){let n=mi(t,this.size,4);e.uniform4fv(this.addr,n)}function Hi(e,t){let n=mi(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function Ui(e,t){let n=mi(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function Wi(e,t){let n=mi(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function Gi(e,t){e.uniform1iv(this.addr,t)}function Ki(e,t){e.uniform2iv(this.addr,t)}function qi(e,t){e.uniform3iv(this.addr,t)}function Ji(e,t){e.uniform4iv(this.addr,t)}function Yi(e,t){e.uniform1uiv(this.addr,t)}function Xi(e,t){e.uniform2uiv(this.addr,t)}function Zi(e,t){e.uniform3uiv(this.addr,t)}function Qi(e,t){e.uniform4uiv(this.addr,t)}function $i(e,t,n){let r=this.cache,i=t.length,a=_i(n,i);hi(r,a)||(e.uniform1iv(this.addr,a),gi(r,a));let o;o=this.type===e.SAMPLER_2D_SHADOW?ai:ii;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function ea(e,t,n){let r=this.cache,i=t.length,a=_i(n,i);hi(r,a)||(e.uniform1iv(this.addr,a),gi(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||si,a[e])}function ta(e,t,n){let r=this.cache,i=t.length,a=_i(n,i);hi(r,a)||(e.uniform1iv(this.addr,a),gi(r,a));for(let e=0;e!==i;++e)n.setTextureCube(t[e]||ci,a[e])}function na(e,t,n){let r=this.cache,i=t.length,a=_i(n,i);hi(r,a)||(e.uniform1iv(this.addr,a),gi(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||oi,a[e])}function ra(e){switch(e){case 5126:return Ri;case 35664:return zi;case 35665:return Bi;case 35666:return Vi;case 35674:return Hi;case 35675:return Ui;case 35676:return Wi;case 5124:case 35670:return Gi;case 35667:case 35671:return Ki;case 35668:case 35672:return qi;case 35669:case 35673:return Ji;case 5125:return Yi;case 36294:return Xi;case 36295:return Zi;case 36296:return Qi;case 35678:case 36198:case 36298:case 36306:case 35682:return $i;case 35679:case 36299:case 36307:return ea;case 35680:case 36300:case 36308:case 36293:return ta;case 36289:case 36303:case 36311:case 36292:return na}}var ia=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=Li(t.type)}},aa=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=ra(t.type)}},oa=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},sa=/(\w+)(\])?(\[|\.)?/g;function ca(e,t){e.seq.push(t),e.map[t.id]=t}function la(e,t,n){let r=e.name,i=r.length;for(sa.lastIndex=0;;){let a=sa.exec(r),o=sa.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){ca(n,l===void 0?new ia(s,e,t):new aa(s,e,t));break}else{let e=n.map[s];e===void 0&&(e=new oa(s),ca(n,e)),n=e}}}var ua=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);la(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function da(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var fa=37297,pa=0;function ma(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var ha=new P;function ga(e){Ot._getMatrix(ha,Ot.workingColorSpace,e);let t=`mat3( ${ha.elements.map(e=>e.toFixed(4))} )`;switch(Ot.getTransfer(e)){case A:return[t,`LinearTransferOETF`];case tn:return[t,`sRGBTransferOETF`];default:return qt(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function _a(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+ma(e.getShaderSource(t),r)}else return i}function va(e,t){let n=ga(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( value.rgb * ${n[0]}, value.a ) );`,`}`].join(`
`)}var ya={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`};function ba(e,t){let n=ya[t];return n===void 0?(qt(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 `+e+`( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 `+e+`( vec3 color ) { return `+n+`ToneMapping( color ); }`}var xa=new j;function Sa(){return Ot.getLuminanceCoefficients(xa),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${xa.x.toFixed(4)}, ${xa.y.toFixed(4)}, ${xa.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)}function Ca(e){return[e.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,e.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(Ea).join(`
`)}function wa(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function Ta(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function Ea(e){return e!==``}function Da(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Oa(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var ka=/^[ \t]*#include +<([\w\d./]+)>/gm;function Aa(e){return e.replace(ka,Ma)}var ja=new Map;function Ma(e,t){let n=W[t];if(n===void 0){let e=ja.get(t);if(e!==void 0)n=W[e],qt(`WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.`,t,e);else throw Error(`Can not resolve #include <`+t+`>`)}return Aa(n)}var Na=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Pa(e){return e.replace(Na,Fa)}function Fa(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function Ia(e){let t=`precision ${e.precision} float;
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
#define LOW_PRECISION`),t}var La={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`};function Ra(e){return La[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}var za={301:`ENVMAP_TYPE_CUBE`,302:`ENVMAP_TYPE_CUBE`,306:`ENVMAP_TYPE_CUBE_UV`};function Ba(e){return e.envMap===!1?`ENVMAP_TYPE_CUBE`:za[e.envMapMode]||`ENVMAP_TYPE_CUBE`}var Va={302:`ENVMAP_MODE_REFRACTION`};function Ha(e){return e.envMap===!1?`ENVMAP_MODE_REFLECTION`:Va[e.envMapMode]||`ENVMAP_MODE_REFLECTION`}var Ua={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function Wa(e){return e.envMap===!1?`ENVMAP_BLENDING_NONE`:Ua[e.combine]||`ENVMAP_BLENDING_NONE`}function Ga(e){let t=e.envMapCubeUVHeight;if(t===null)return null;let n=Math.log2(t)-2,r=1/t;return{texelWidth:1/(3*Math.max(2**n,112)),texelHeight:r,maxMip:n}}function Ka(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=Ra(n),l=Ba(n),u=Ha(n),d=Wa(n),f=Ga(n),p=Ca(n),m=wa(a),h=i.createProgram(),g,_,v=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Ea).join(`
`),g.length>0&&(g+=`
`),_=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m].filter(Ea).join(`
`),_.length>0&&(_+=`
`)):(g=[Ia(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(Ea).join(`
`),_=[Ia(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,m,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,f?`#define CUBEUV_TEXEL_WIDTH `+f.texelWidth:``,f?`#define CUBEUV_TEXEL_HEIGHT `+f.texelHeight:``,f?`#define CUBEUV_MAX_MIP `+f.maxMip+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.numLightProbeGrids>0?`#define USE_LIGHT_PROBES_GRID`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:W.tonemapping_pars_fragment,n.toneMapping===0?``:ba(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,W.colorspace_pars_fragment,va(`linearToOutputTexel`,n.outputColorSpace),Sa(),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(Ea).join(`
`)),o=Aa(o),o=Da(o,n),o=Oa(o,n),s=Aa(s),s=Da(s,n),s=Oa(s,n),o=Pa(o),s=Pa(s),n.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[p,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+g,_=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+_);let y=v+g+o,b=v+_+s,x=da(i,i.VERTEX_SHADER,y),S=da(i,i.FRAGMENT_SHADER,b);i.attachShader(h,x),i.attachShader(h,S),n.index0AttributeName===void 0?n.morphTargets===!0&&i.bindAttribLocation(h,0,`position`):i.bindAttribLocation(h,0,n.index0AttributeName),i.linkProgram(h);function C(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(h)||``,r=i.getShaderInfoLog(x)||``,a=i.getShaderInfoLog(S)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(h,i.LINK_STATUS)===!1)if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,h,x,S);else{let e=_a(i,x,`vertex`),n=_a(i,S,`fragment`);Ut(`THREE.WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(h,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}else o===``?(s===``||c===``)&&(u=!1):qt(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:g},fragmentShader:{log:c,prefix:_}})}i.deleteShader(x),i.deleteShader(S),w=new ua(i,h),T=Ta(i,h)}let w;this.getUniforms=function(){return w===void 0&&C(this),w};let T;this.getAttributes=function(){return T===void 0&&C(this),T};let E=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return E===!1&&(E=i.getProgramParameter(h,fa)),E},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(h),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=pa++,this.cacheKey=t,this.usedTimes=1,this.program=h,this.vertexShader=x,this.fragmentShader=S,this}var qa=0,Ja=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){let t=e.vertexShader,n=e.fragmentShader,r=this._getShaderStage(t),i=this._getShaderStage(n),a=this._getShaderCacheForMaterial(e);return a.has(r)===!1&&(a.add(r),r.usedTimes++),a.has(i)===!1&&(a.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new Ya(e),t.set(e,n)),n}},Ya=class{constructor(e){this.id=qa++,this.code=e,this.usedTimes=0}};function Xa(e){return e===1030||e===37490||e===36285}function Za(e,t,n,r,i,a){let o=new Jt,s=new Ja,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f=r.precision,p={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function m(e){return c.add(e),e===0?`uv`:`uv${e}`}function h(i,o,l,u,h,g){let _=u.fog,v=h.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=x&&x.mapping===306?x.image.height:null,C=p[i.type];i.precision!==null&&(f=r.getMaxPrecision(i.precision),f!==i.precision&&qt(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,f,`instead.`));let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0;v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3);let D,O,k,ee;if(C){let e=yr[C];D=e.vertexShader,O=e.fragmentShader}else D=i.vertexShader,O=i.fragmentShader,s.update(i),k=s.getVertexShaderID(i),ee=s.getFragmentShaderID(i);let A=e.getRenderTarget(),j=e.state.buffers.depth.getReversed(),M=h.isInstancedMesh===!0,N=h.isBatchedMesh===!0,te=!!i.map,ne=!!i.matcap,re=!!x,ie=!!i.aoMap,ae=!!i.lightMap,oe=!!i.bumpMap,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,P=!!i.roughnessMap,F=i.anisotropy>0,de=i.clearcoat>0,fe=i.dispersion>0,pe=i.iridescence>0,me=i.sheen>0,he=i.transmission>0,ge=F&&!!i.anisotropyMap,_e=de&&!!i.clearcoatMap,ve=de&&!!i.clearcoatNormalMap,ye=de&&!!i.clearcoatRoughnessMap,be=pe&&!!i.iridescenceMap,xe=pe&&!!i.iridescenceThicknessMap,Se=me&&!!i.sheenColorMap,Ce=me&&!!i.sheenRoughnessMap,we=!!i.specularMap,Te=!!i.specularColorMap,I=!!i.specularIntensityMap,L=he&&!!i.transmissionMap,Ee=he&&!!i.thicknessMap,De=!!i.gradientMap,Oe=!!i.alphaMap,R=i.alphaTest>0,z=!!i.alphaHash,B=!!i.extensions,V=0;i.toneMapped&&(A===null||A.isXRRenderTarget===!0)&&(V=e.toneMapping);let H={shaderID:C,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:ee,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:f,batching:N,batchingColor:N&&h._colorsTexture!==null,instancing:M,instancingColor:M&&h.instanceColor!==null,instancingMorph:M&&h.morphTexture!==null,outputColorSpace:A===null?e.outputColorSpace:A.isXRRenderTarget===!0?A.texture.colorSpace:Ot.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:te,matcap:ne,envMap:re,envMapMode:re&&x.mapping,envMapCubeUVHeight:S,aoMap:ie,lightMap:ae,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&Xa(i.normalMap.format),metalnessMap:ue,roughnessMap:P,anisotropy:F,anisotropyMap:ge,clearcoat:de,clearcoatMap:_e,clearcoatNormalMap:ve,clearcoatRoughnessMap:ye,dispersion:fe,iridescence:pe,iridescenceMap:be,iridescenceThicknessMap:xe,sheen:me,sheenColorMap:Se,sheenRoughnessMap:Ce,specularMap:we,specularColorMap:Te,specularIntensityMap:I,transmission:he,transmissionMap:L,thicknessMap:Ee,gradientMap:De,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:Oe,alphaTest:R,alphaHash:z,combine:i.combine,mapUv:te&&m(i.map.channel),aoMapUv:ie&&m(i.aoMap.channel),lightMapUv:ae&&m(i.lightMap.channel),bumpMapUv:oe&&m(i.bumpMap.channel),normalMapUv:se&&m(i.normalMap.channel),displacementMapUv:ce&&m(i.displacementMap.channel),emissiveMapUv:le&&m(i.emissiveMap.channel),metalnessMapUv:ue&&m(i.metalnessMap.channel),roughnessMapUv:P&&m(i.roughnessMap.channel),anisotropyMapUv:ge&&m(i.anisotropyMap.channel),clearcoatMapUv:_e&&m(i.clearcoatMap.channel),clearcoatNormalMapUv:ve&&m(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ye&&m(i.clearcoatRoughnessMap.channel),iridescenceMapUv:be&&m(i.iridescenceMap.channel),iridescenceThicknessMapUv:xe&&m(i.iridescenceThicknessMap.channel),sheenColorMapUv:Se&&m(i.sheenColorMap.channel),sheenRoughnessMapUv:Ce&&m(i.sheenRoughnessMap.channel),specularMapUv:we&&m(i.specularMap.channel),specularColorMapUv:Te&&m(i.specularColorMap.channel),specularIntensityMapUv:I&&m(i.specularIntensityMap.channel),transmissionMapUv:L&&m(i.transmissionMap.channel),thicknessMapUv:Ee&&m(i.thicknessMap.channel),alphaMapUv:Oe&&m(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(se||F),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:h.isPoints===!0&&!!v.attributes.uv&&(te||Oe),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:j,skinning:h.isSkinnedMesh===!0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:g.length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:V,decodeVideoTexture:te&&i.map.isVideoTexture===!0&&Ot.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&Ot.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:B&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(B&&i.extensions.multiDraw===!0||N)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return H.vertexUv1s=c.has(1),H.vertexUv2s=c.has(2),H.vertexUv3s=c.has(3),c.clear(),H}function g(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(_(n,t),v(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()}function _(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapCubeUVHeight),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.morphAttributeCount),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function v(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),e.push(o.mask)}function y(e){let t=p[e.type],n;if(t){let e=yr[t];n=$t.clone(e.uniforms)}else n=e.uniforms;return n}function b(t,n){let r=u.get(n);return r===void 0?(r=new Ka(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r}function x(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}}function S(e){s.remove(e)}function C(){s.dispose()}return{getParameters:h,getProgramCacheKey:g,getUniforms:y,acquireProgram:b,releaseProgram:x,releaseShaderCache:S,programs:l,dispose:C}}function Qa(){let e=new WeakMap;function t(t){return e.has(t)}function n(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n}function r(t){e.delete(t)}function i(t,n,r){e.get(t)[n]=r}function a(){e=new WeakMap}return{has:t,get:n,remove:r,update:i,dispose:a}}function $a(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function eo(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function to(){let e=[],t=0,n=[],r=[],i=[];function a(){t=0,n.length=0,r.length=0,i.length=0}function o(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function s(n,r,i,a,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:o(n),groupOrder:a,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=o(n),l.groupOrder=a,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}function c(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.push(u):a.transparent===!0?i.push(u):n.push(u)}function l(e,t,a,o,c,l){let u=s(e,t,a,o,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)}function u(e,t){n.length>1&&n.sort(e||$a),r.length>1&&r.sort(t||eo),i.length>1&&i.sort(t||eo)}function d(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}}return{opaque:n,transmissive:r,transparent:i,init:a,push:c,unshift:l,finish:d,sort:u}}function no(){let e=new WeakMap;function t(t,n){let r=e.get(t),i;return r===void 0?(i=new to,e.set(t,[i])):n>=r.length?(i=new to,r.push(i)):i=r[n],i}function n(){e=new WeakMap}return{get:t,dispose:n}}function ro(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={direction:new j,color:new at};break;case`SpotLight`:n={position:new j,direction:new j,color:new at,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new j,color:new at,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new j,skyColor:new at,groundColor:new at};break;case`RectAreaLight`:n={color:new at,position:new j,halfWidth:new j,halfHeight:new j};break}return e[t.id]=n,n}}}function io(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`DirectionalLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I};break;case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new I,shadowCameraNear:1,shadowCameraFar:1e3};break}return e[t.id]=n,n}}}var ao=0;function oo(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function so(e){let t=new ro,n=io(),r={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new j);let i=new j,a=new Le,o=new Le;function s(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0;i.sort(oo);for(let e=0,y=i.length;e<y;e++){let y=i[e],b=y.color,x=y.intensity,S=y.distance,C=null;if(y.shadow&&y.shadow.map&&(C=y.shadow.map.texture.format===1030?y.shadow.map.texture:y.shadow.map.depthTexture||y.shadow.map.texture),y.isAmbientLight)a+=b.r*x,o+=b.g*x,s+=b.b*x;else if(y.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(y.sh.coefficients[e],x);v++}else if(y.isDirectionalLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[c]=t,r.directionalShadowMap[c]=C,r.directionalShadowMatrix[c]=y.shadow.matrix,p++}r.directional[c]=e,c++}else if(y.isSpotLight){let e=t.get(y);e.position.setFromMatrixPosition(y.matrixWorld),e.color.copy(b).multiplyScalar(x),e.distance=S,e.coneCos=Math.cos(y.angle),e.penumbraCos=Math.cos(y.angle*(1-y.penumbra)),e.decay=y.decay,r.spot[u]=e;let i=y.shadow;if(y.map&&(r.spotLightMap[g]=y.map,g++,i.updateMatrices(y),y.castShadow&&_++),r.spotLightMatrix[u]=i.matrix,y.castShadow){let e=n.get(y);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[u]=e,r.spotShadowMap[u]=C,h++}u++}else if(y.isRectAreaLight){let e=t.get(y);e.color.copy(b).multiplyScalar(x),e.halfWidth.set(y.width*.5,0,0),e.halfHeight.set(0,y.height*.5,0),r.rectArea[d]=e,d++}else if(y.isPointLight){let e=t.get(y);if(e.color.copy(y.color).multiplyScalar(y.intensity),e.distance=y.distance,e.decay=y.decay,y.castShadow){let e=y.shadow,t=n.get(y);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[l]=t,r.pointShadowMap[l]=C,r.pointShadowMatrix[l]=y.shadow.matrix,m++}r.point[l]=e,l++}else if(y.isHemisphereLight){let e=t.get(y);e.skyColor.copy(y.color).multiplyScalar(x),e.groundColor.copy(y.groundColor).multiplyScalar(x),r.hemi[f]=e,f++}}d>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=G.LTC_FLOAT_1,r.rectAreaLTC2=G.LTC_FLOAT_2):(r.rectAreaLTC1=G.LTC_HALF_1,r.rectAreaLTC2=G.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let y=r.hash;(y.directionalLength!==c||y.pointLength!==l||y.spotLength!==u||y.rectAreaLength!==d||y.hemiLength!==f||y.numDirectionalShadows!==p||y.numPointShadows!==m||y.numSpotShadows!==h||y.numSpotMaps!==g||y.numLightProbes!==v)&&(r.directional.length=c,r.spot.length=u,r.rectArea.length=d,r.point.length=l,r.hemi.length=f,r.directionalShadow.length=p,r.directionalShadowMap.length=p,r.pointShadow.length=m,r.pointShadowMap.length=m,r.spotShadow.length=h,r.spotShadowMap.length=h,r.directionalShadowMatrix.length=p,r.pointShadowMatrix.length=m,r.spotLightMatrix.length=h+g-_,r.spotLightMap.length=g,r.numSpotLightShadowsWithMaps=_,r.numLightProbes=v,y.directionalLength=c,y.pointLength=l,y.spotLength=u,y.rectAreaLength=d,y.hemiLength=f,y.numDirectionalShadows=p,y.numPointShadows=m,y.numSpotShadows=h,y.numSpotMaps=g,y.numLightProbes=v,r.version=ao++)}function c(e,t){let n=0,s=0,c=0,l=0,u=0,d=t.matrixWorldInverse;for(let t=0,f=e.length;t<f;t++){let f=e[t];if(f.isDirectionalLight){let e=r.directional[n];e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),n++}else if(f.isSpotLight){let e=r.spot[c];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),e.direction.setFromMatrixPosition(f.matrixWorld),i.setFromMatrixPosition(f.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(d),c++}else if(f.isRectAreaLight){let e=r.rectArea[l];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),o.identity(),a.copy(f.matrixWorld),a.premultiply(d),o.extractRotation(a),e.halfWidth.set(f.width*.5,0,0),e.halfHeight.set(0,f.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),l++}else if(f.isPointLight){let e=r.point[s];e.position.setFromMatrixPosition(f.matrixWorld),e.position.applyMatrix4(d),s++}else if(f.isHemisphereLight){let e=r.hemi[u];e.direction.setFromMatrixPosition(f.matrixWorld),e.direction.transformDirection(d),u++}}}return{setup:s,setupView:c,state:r}}function co(e){let t=new so(e),n=[],r=[],i=[];function a(e){d.camera=e,n.length=0,r.length=0,i.length=0}function o(e){n.push(e)}function s(e){r.push(e)}function c(e){i.push(e)}function l(){t.setup(n)}function u(e){t.setupView(n,e)}let d={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:u,pushLight:o,pushShadow:s,pushLightProbeGrid:c}}function lo(e){let t=new WeakMap;function n(n,r=0){let i=t.get(n),a;return i===void 0?(a=new co(e),t.set(n,[a])):r>=i.length?(a=new co(e),i.push(a)):a=i[r],a}function r(){t=new WeakMap}return{get:n,dispose:r}}var uo=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,fo=`uniform sampler2D shadow_pass;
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
}`,po=[new j(1,0,0),new j(-1,0,0),new j(0,1,0),new j(0,-1,0),new j(0,0,1),new j(0,0,-1)],mo=[new j(0,-1,0),new j(0,-1,0),new j(0,0,1),new j(0,0,-1),new j(0,-1,0),new j(0,-1,0)],ho=new Le,go=new j,_o=new j;function vo(e,t,n){let r=new an,i=new I,a=new I,o=new le,s=new _,c=new nt,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new T({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new I},radius:{value:4}},vertexShader:uo,fragmentShader:fo}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new Ae;m.setAttribute(`position`,new S(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new U(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let v=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(qt(`WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=v!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){qt(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){qt(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new ke(i.x,i.y,{format:it,type:ye,minFilter:E,magFilter:E,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new ie(i.x,i.y,Ct),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=w,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Pt,d.map.depthTexture.magFilter=Pt}else l.isPointLight?(d.map=new Jr(i.x),d.map.depthTexture=new It(i.x,yt)):(d.map=new ke(i.x,i.y),d.map.depthTexture=new ie(i.x,i.y,yt)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=w,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=E,d.map.depthTexture.magFilter=E):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=Pt,d.map.depthTexture.magFilter=Pt);d.camera.updateProjectionMatrix()}let g=d.map.isWebGLCubeRenderTarget?6:1;for(let t=0;t<g;t++){if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),go.setFromMatrixPosition(l.matrixWorld),e.position.copy(go),_o.copy(e.position),_o.add(po[t]),e.up.copy(mo[t]),e.lookAt(_o),e.updateMatrixWorld(),n.makeTranslation(-go.x,-go.y,-go.z),ho.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(ho,e.coordinateSystem,e.reversedDepth)}else d.updateMatrices(l);r=d.getFrustum(),x(n,s,d.camera,l,this.type)}d.isPointLightShadow!==!0&&this.type===3&&y(d,s),d.needsUpdate=!1}v=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function y(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null&&(n.mapPass=new ke(i.x,i.y,{format:it,type:ye})),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value=n.mapSize,f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value=n.mapSize,p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function b(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,C)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function x(n,i,a,o,s){if(n.visible===!1)return;if(n.layers.test(i.layers)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&s===3)&&(!n.frustumCulled||r.intersectsObject(n))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),c=n.material;if(Array.isArray(c)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=c[u.materialIndex];if(d&&d.visible){let t=b(n,d,o,s);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(c.visible){let t=b(n,c,o,s);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let c=n.children;for(let e=0,t=c.length;e<t;e++)x(c[e],i,a,o,s)}function C(e){e.target.removeEventListener(`dispose`,C);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function yo(e,t){function n(){let t=!1,n=new le,r=null,i=new le(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}}function r(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?P(e.DEPTH_TEST):F(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=wt[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}}function i(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?P(e.STENCIL_TEST):F(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}}let a=new n,o=new r,s=new i,c=new WeakMap,l=new WeakMap,u={},d={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new at(0,0,0),T=0,E=!1,D=null,O=null,k=null,ee=null,A=null,j=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),M=!1,N=0,te=e.getParameter(e.VERSION);te.indexOf(`WebGL`)===-1?te.indexOf(`OpenGL ES`)!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(te)[1]),M=N>=2):(N=parseFloat(/^WebGL (\d)/.exec(te)[1]),M=N>=1);let ne=null,re={},ie=e.getParameter(e.SCISSOR_BOX),ae=e.getParameter(e.VIEWPORT),oe=new le().fromArray(ie),se=new le().fromArray(ae);function ce(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ue={};ue[e.TEXTURE_2D]=ce(e.TEXTURE_2D,e.TEXTURE_2D,1),ue[e.TEXTURE_CUBE_MAP]=ce(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ue[e.TEXTURE_2D_ARRAY]=ce(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ue[e.TEXTURE_3D]=ce(e.TEXTURE_3D,e.TEXTURE_3D,1,1),a.setClear(0,0,0,1),o.setClear(1),s.setClear(0),P(e.DEPTH_TEST),o.setFunc(3),ve(!1),ye(1),P(e.CULL_FACE),ge(0);function P(t){u[t]!==!0&&(e.enable(t),u[t]=!0)}function F(t){u[t]!==!1&&(e.disable(t),u[t]=!1)}function de(t,n){return f[t]===n?!1:(e.bindFramebuffer(t,n),f[t]=n,t===e.DRAW_FRAMEBUFFER&&(f[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(f[e.DRAW_FRAMEBUFFER]=n),!0)}function fe(t,n){let r=m,i=!1;if(t){r=p.get(n),r===void 0&&(r=[],p.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)}function pe(t){return h===t?!1:(e.useProgram(t),h=t,!0)}let me={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};me[103]=e.MIN,me[104]=e.MAX;let he={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ge(t,n,r,i,a,o,s,c,l,u){if(t===0){g===!0&&(F(e.BLEND),g=!1);return}if(g===!1&&(P(e.BLEND),g=!0),t!==5){if(t!==_||u!==E){if((v!==100||x!==100)&&(e.blendEquation(e.FUNC_ADD),v=100,x=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:Ut(`WebGLState: Invalid blending: `,t);break}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:Ut(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:Ut(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:Ut(`WebGLState: Invalid blending: `,t);break}y=null,b=null,S=null,C=null,w.set(0,0,0),T=0,_=t,E=u}return}a||=n,o||=r,s||=i,(n!==v||a!==x)&&(e.blendEquationSeparate(me[n],me[a]),v=n,x=a),(r!==y||i!==b||o!==S||s!==C)&&(e.blendFuncSeparate(he[r],he[i],he[o],he[s]),y=r,b=i,S=o,C=s),(c.equals(w)===!1||l!==T)&&(e.blendColor(c.r,c.g,c.b,l),w.copy(c),T=l),_=t,E=!1}function _e(t,n){t.side===2?F(e.CULL_FACE):P(e.CULL_FACE);let r=t.side===1;n&&(r=!r),ve(r),t.blending===1&&t.transparent===!1?ge(0):ge(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),o.setFunc(t.depthFunc),o.setTest(t.depthTest),o.setMask(t.depthWrite),a.setMask(t.colorWrite);let i=t.stencilWrite;s.setTest(i),i&&(s.setMask(t.stencilWriteMask),s.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),s.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),xe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?P(e.SAMPLE_ALPHA_TO_COVERAGE):F(e.SAMPLE_ALPHA_TO_COVERAGE)}function ve(t){D!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),D=t)}function ye(t){t===0?F(e.CULL_FACE):(P(e.CULL_FACE),t!==O&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),O=t}function be(t){t!==k&&(M&&e.lineWidth(t),k=t)}function xe(t,n,r){t?(P(e.POLYGON_OFFSET_FILL),(ee!==n||A!==r)&&(ee=n,A=r,o.getReversed()&&(n=-n),e.polygonOffset(n,r))):F(e.POLYGON_OFFSET_FILL)}function Se(t){t?P(e.SCISSOR_TEST):F(e.SCISSOR_TEST)}function Ce(t){t===void 0&&(t=e.TEXTURE0+j-1),ne!==t&&(e.activeTexture(t),ne=t)}function we(t,n,r){r===void 0&&(r=ne===null?e.TEXTURE0+j-1:ne);let i=re[r];i===void 0&&(i={type:void 0,texture:void 0},re[r]=i),(i.type!==t||i.texture!==n)&&(ne!==r&&(e.activeTexture(r),ne=r),e.bindTexture(t,n||ue[t]),i.type=t,i.texture=n)}function Te(){let t=re[ne];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)}function I(){try{e.compressedTexImage2D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function L(){try{e.compressedTexImage3D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function Ee(){try{e.texSubImage2D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function De(){try{e.texSubImage3D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function Oe(){try{e.compressedTexSubImage2D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function R(){try{e.compressedTexSubImage3D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function z(){try{e.texStorage2D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function B(){try{e.texStorage3D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function V(){try{e.texImage2D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function H(){try{e.texImage3D(...arguments)}catch(e){Ut(`WebGLState:`,e)}}function ke(t){return d[t]===void 0?e.getParameter(t):d[t]}function Ae(t,n){d[t]!==n&&(e.pixelStorei(t,n),d[t]=n)}function je(t){oe.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),oe.copy(t))}function Me(t){se.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),se.copy(t))}function Ne(t,n){let r=l.get(n);r===void 0&&(r=new WeakMap,l.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),r.set(t,i))}function Pe(t,n){let r=l.get(n).get(t);c.get(n)!==r&&(e.uniformBlockBinding(n,r,t.__bindingPointIndex),c.set(n,r))}function Fe(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),o.setReversed(!1),e.clearDepth(1),e.stencilMask(4294967295),e.stencilFunc(e.ALWAYS,0,4294967295),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),u={},d={},ne=null,re={},f={},p=new WeakMap,m=[],h=null,g=!1,_=null,v=null,y=null,b=null,x=null,S=null,C=null,w=new at(0,0,0),T=0,E=!1,D=null,O=null,k=null,ee=null,A=null,oe.set(0,0,e.canvas.width,e.canvas.height),se.set(0,0,e.canvas.width,e.canvas.height),a.reset(),o.reset(),s.reset()}return{buffers:{color:a,depth:o,stencil:s},enable:P,disable:F,bindFramebuffer:de,drawBuffers:fe,useProgram:pe,setBlending:ge,setMaterial:_e,setFlipSided:ve,setCullFace:ye,setLineWidth:be,setPolygonOffset:xe,setScissorTest:Se,activeTexture:Ce,bindTexture:we,unbindTexture:Te,compressedTexImage2D:I,compressedTexImage3D:L,texImage2D:V,texImage3D:H,pixelStorei:Ae,getParameter:ke,updateUBOMapping:Ne,uniformBlockBinding:Pe,texStorage2D:z,texStorage3D:B,texSubImage2D:Ee,texSubImage3D:De,compressedTexSubImage2D:Oe,compressedTexSubImage3D:R,scissor:je,viewport:Me,reset:Fe}}function bo(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new I,u=new WeakMap,d=new Set,f,p=new WeakMap,m=!1;try{m=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function h(e,t){return m?new OffscreenCanvas(e,t):tt(`canvas`)}function g(e,t,n){let r=1,i=Oe(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1)if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=h(n,a));let o=t?h(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),qt(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}else return`data`in e&&qt(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e;return e}function _(e){return e.generateMipmaps}function v(t){e.generateMipmap(t)}function y(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function b(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];qt(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&(c=t.get(`EXT_texture_norm16`),c||qt(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?A:Ot.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function x(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,qt(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function S(e,t){return _(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps!==void 0&&e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function C(e){let t=e.target;t.removeEventListener(`dispose`,C),T(t),t.isVideoTexture&&u.delete(t),t.isHTMLTexture&&d.delete(t)}function w(e){let t=e.target;t.removeEventListener(`dispose`,w),O(t)}function T(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&D(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function D(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function O(t){let n=r.get(t);if(t.depthTexture&&(t.depthTexture.dispose(),r.remove(t.depthTexture)),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let i=t.textures;for(let t=0,n=i.length;t<n;t++){let n=r.get(i[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(i[t])}r.remove(t)}let k=0;function ee(){k=0}function j(){return k}function M(e){k=e}function N(){let e=k;return e>=i.maxTextures&&qt(`WebGLTextures: Trying to use `+e+` texture units while this GPU supports only `+i.maxTextures),k+=1,e}function te(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ne(t,i){let a=r.get(t);if(t.isVideoTexture&&L(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)qt(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)qt(`WebGLRenderer: Texture marked for update but image is incomplete`);else{de(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function re(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){de(a,t,i);return}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i)}function ie(t,i){let a=r.get(t);if(t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version){de(a,t,i);return}n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)}function ae(t,i){let a=r.get(t);if(t.isCubeDepthTexture!==!0&&t.version>0&&a.__version!==t.version){fe(a,t,i);return}n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let oe={[$e]:e.REPEAT,[Ee]:e.CLAMP_TO_EDGE,[bt]:e.MIRRORED_REPEAT},se={[Pt]:e.NEAREST,[Ve]:e.NEAREST_MIPMAP_NEAREST,[ct]:e.NEAREST_MIPMAP_LINEAR,[E]:e.LINEAR,[he]:e.LINEAR_MIPMAP_NEAREST,[_t]:e.LINEAR_MIPMAP_LINEAR},ce={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function le(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&qt(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,oe[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,oe[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,oe[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,se[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,se[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ce[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function ue(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,C));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=te(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&D(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function P(e,t,n){return Math.floor(Math.floor(e/n)/t)}function F(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=P(n.start,r.width,4),c=P(t.start,r.width,4);n.start<=i+1&&a===c&&P(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function de(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=ue(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=Ot.getPrimaries(Ot.workingColorSpace),r=o.colorSpace===``?null:Ot.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=g(o.image,!1,i.maxTextureSize);t=De(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=b(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);le(c,o);let h,y=o.mipmaps,C=o.isVideoTexture!==!0,w=f.__version===void 0||l===!0,T=u.dataReady,E=S(o,t);if(o.isDepthTexture)m=x(o.format===je,o.type),w&&(C?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture)if(y.length>0){C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else C?(w&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&F(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data);else if(o.isCompressedTexture)if(o.isCompressedArrayTexture){C&&w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,y[0].width,y[0].height,t.depth);for(let i=0,a=y.length;i<a;i++)if(h=y[i],o.format!==1023)if(r!==null)if(C){if(T)if(o.layerUpdates.size>0){let t=Tt(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}o.clearLayerUpdates()}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0);else qt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`);else C?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data)}else{C&&w&&n.texStorage2D(e.TEXTURE_2D,E,m,y[0].width,y[0].height);for(let t=0,i=y.length;t<i;t++)h=y[t],o.format===1023?C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?qt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):C?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}else if(o.isDataArrayTexture)if(C){if(w&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T)if(o.layerUpdates.size>0){let i=Tt(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isData3DTexture)C?(w&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(w)if(C)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}let r=e.RGBA,i=e.RGBA,a=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,r,i,a,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(y.length>0){if(C&&w){let t=Oe(y[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=y.length;t<i;t++)h=y[t],C?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(C){if(w){let r=Oe(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);_(o)&&v(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function fe(t,o,s){if(o.image.length!==6)return;let c=ue(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=Ot.getPrimaries(Ot.workingColorSpace),r=o.colorSpace===``?null:Ot.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=g(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=De(o,m[e]);let h=m[0],y=a.convert(o.format,o.colorSpace),x=a.convert(o.type),C=b(o.internalFormat,y,x,o.normalized,o.colorSpace),w=o.isVideoTexture!==!0,T=u.__version===void 0||c===!0,E=l.dataReady,D=S(o,h);le(e.TEXTURE_CUBE_MAP,o);let O;if(f){w&&T&&n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,h.width,h.height);for(let t=0;t<6;t++){O=m[t].mipmaps;for(let r=0;r<O.length;r++){let i=O[r];o.format===1023?w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,y,x,i.data):y===null?qt(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):w?E&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,y,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,C,i.width,i.height,0,i.data)}}}else{if(O=o.mipmaps,w&&T){O.length>0&&D++;let t=Oe(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,D,C,t.width,t.height)}for(let t=0;t<6;t++)if(p){w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,y,x,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,m[t].width,m[t].height,0,y,x,m[t].data);for(let r=0;r<O.length;r++){let i=O[r].image[t].image;w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,y,x,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,i.width,i.height,0,y,x,i.data)}}else{w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,y,x,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,C,y,x,m[t]);for(let r=0;r<O.length;r++){let i=O[r];w?E&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,y,x,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,C,y,x,i.image[t])}}}_(o)&&v(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function pe(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=b(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),Te(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,we(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function me(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=x(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;Te(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,we(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,we(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=b(o.internalFormat,c,l,o.normalized,o.colorSpace);Te(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,we(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,we(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ge(t,i,o){let c=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`renderTarget.depthTexture must be an instance of THREE.DepthTexture`);let l=r.get(i.depthTexture);if(l.__renderTarget=i,(!l.__webglTexture||i.depthTexture.image.width!==i.width||i.depthTexture.image.height!==i.height)&&(i.depthTexture.image.width=i.width,i.depthTexture.image.height=i.height,i.depthTexture.needsUpdate=!0),c){if(l.__webglInit===void 0&&(l.__webglInit=!0,i.depthTexture.addEventListener(`dispose`,C)),l.__webglTexture===void 0){l.__webglTexture=e.createTexture(),n.bindTexture(e.TEXTURE_CUBE_MAP,l.__webglTexture),le(e.TEXTURE_CUBE_MAP,i.depthTexture);let t=a.convert(i.depthTexture.format),r=a.convert(i.depthTexture.type),o;i.depthTexture.format===1026?o=e.DEPTH_COMPONENT24:i.depthTexture.format===1027&&(o=e.DEPTH24_STENCIL8);for(let n=0;n<6;n++)e.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0,o,i.width,i.height,0,t,r,null)}}else ne(i.depthTexture,0);let u=l.__webglTexture,d=we(i),f=c?e.TEXTURE_CUBE_MAP_POSITIVE_X+o:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)Te(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)Te(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`Unknown depthTexture format`)}function _e(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer)if(a)for(let e=0;e<6;e++)ge(i.__webglFramebuffer[e],t,e);else{let e=t.texture.mipmaps;e&&e.length>0?ge(i.__webglFramebuffer[0],t,0):ge(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),me(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else{let r=t.texture.mipmaps;if(r&&r.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),me(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}}n.bindFramebuffer(e.FRAMEBUFFER,null)}function ve(t,n,i){let a=r.get(t);n!==void 0&&pe(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&_e(t)}function ye(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,w);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps&&i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&Te(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=b(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=we(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),me(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),le(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps&&i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)pe(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);_(i)&&v(e.TEXTURE_CUBE_MAP),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),le(c,a),pe(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),_(a)&&v(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),le(r,i),i.mipmaps&&i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)pe(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else pe(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);_(i)&&v(r),n.unbindTexture()}t.depthBuffer&&_e(t)}function be(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(_(a)){let t=y(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),v(t),n.unbindTexture()}}}let xe=[],Se=[];function Ce(t){if(t.samples>0){if(Te(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer);let f=t.texture.mipmaps;f&&f.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(xe.length=0,Se.length=0,xe.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.resolveDepthBuffer===!1&&(xe.push(l),Se.push(l),e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,Se)),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,xe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.resolveDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}}function we(e){return Math.min(i.maxSamples,e.samples)}function Te(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function L(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}function De(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(Ot.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&qt(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):Ut(`WebGLTextures: Unsupported texture color space:`,n)),t}function Oe(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=N,this.resetTextureUnits=ee,this.getTextureUnits=j,this.setTextureUnits=M,this.setTexture2D=ne,this.setTexture2DArray=re,this.setTexture3D=ie,this.setTextureCube=ae,this.rebindTextures=ve,this.setupRenderTarget=ye,this.updateRenderTargetMipmap=be,this.updateMultisampleRenderTarget=Ce,this.setupDepthRenderbuffer=_e,this.setupFrameBufferTexture=pe,this.useMultisampledRTT=Te,this.isReversedDepthBuffer=function(){return n.buffers.depth.getReversed()}}function xo(e,t){function n(n,r=``){let i,a=Ot.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779)if(a===`srgb`)if(i=t.get(`WEBGL_compressed_texture_s3tc_srgb`),i!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(i=t.get(`WEBGL_compressed_texture_s3tc`),i!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===35840||n===35841||n===35842||n===35843)if(i=t.get(`WEBGL_compressed_texture_pvrtc`),i!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491)if(i=t.get(`WEBGL_compressed_texture_etc`),i!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821)if(i=t.get(`WEBGL_compressed_texture_astc`),i!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===36492||n===36494||n===36495)if(i=t.get(`EXT_texture_compression_bptc`),i!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===36283||n===36284||n===36285||n===36286)if(i=t.get(`EXT_texture_compression_rgtc`),i!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}return{convert:n}}var So=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,Co=`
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

}`,wo=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new xt(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new T({vertexShader:So,fragmentShader:Co,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new U(new Be(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},To=class extends Je{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new wo,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new I,C=null,T=new Ie;T.viewport=new le;let E=new Ie;E.viewport=new le;let O=[T,E],k=new rn,ee=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new N,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new N,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new N,b[e]=t),t.getHandSpace()};function M(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function te(){r.removeEventListener(`select`,M),r.removeEventListener(`selectstart`,M),r.removeEventListener(`selectend`,M),r.removeEventListener(`squeeze`,M),r.removeEventListener(`squeezestart`,M),r.removeEventListener(`squeezeend`,M),r.removeEventListener(`end`,te),r.removeEventListener(`inputsourceschange`,ne);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}ee=null,A=null,h.reset();for(let e in g)delete g[e];e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,F.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&qt(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&qt(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if(r=l,r!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,M),r.addEventListener(`selectstart`,M),r.addEventListener(`selectend`,M),r.addEventListener(`squeeze`,M),r.addEventListener(`squeezestart`,M),r.addEventListener(`squeezeend`,M),r.addEventListener(`end`,te),r.addEventListener(`inputsourceschange`,ne),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?je:w,a=_.stencil?D:yt);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new ke(d.textureWidth,d.textureHeight,{format:Ge,type:H,depthTexture:new ie(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new ke(f.framebufferWidth,f.framebufferHeight,{format:Ge,type:H,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),F.setContext(r),F.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function ne(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}let re=new j,ae=new j;function oe(e,t,n){re.setFromMatrixPosition(t.matrixWorld),ae.setFromMatrixPosition(n.matrixWorld);let r=re.distanceTo(ae),i=t.projectionMatrix.elements,a=n.projectionMatrix.elements,o=i[14]/(i[10]-1),s=i[14]/(i[10]+1),c=(i[9]+1)/i[5],l=(i[9]-1)/i[5],u=(i[8]-1)/i[0],d=(a[8]+1)/a[0],f=o*u,p=o*d,m=r/(-u+d),h=m*-u;if(t.matrixWorld.decompose(e.position,e.quaternion,e.scale),e.translateX(h),e.translateZ(m),e.matrixWorld.compose(e.position,e.quaternion,e.scale),e.matrixWorldInverse.copy(e.matrixWorld).invert(),i[10]===-1)e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse);else{let t=o+m,n=s+m,i=f-h,a=p+(r-h),u=c*s/n*t,d=l*s/n*t;e.projectionMatrix.makePerspective(i,a,u,d,t,n),e.projectionMatrixInverse.copy(e.projectionMatrix).invert()}}function se(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),k.near=E.near=T.near=t,k.far=E.far=T.far=n,(ee!==k.near||A!==k.far)&&(r.updateRenderState({depthNear:k.near,depthFar:k.far}),ee=k.near,A=k.far),k.layers.mask=e.layers.mask|6,T.layers.mask=k.layers.mask&-5,E.layers.mask=k.layers.mask&-3;let i=e.parent,a=k.cameras;se(k,i);for(let e=0;e<a.length;e++)se(a[e],i);a.length===2?oe(k,T,E):k.projectionMatrix.copy(T.projectionMatrix),ce(e,k,i)};function ce(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=St*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return k},this.getFoveation=function(){if(!(d===null&&f===null))return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(k)},this.getCameraTexture=function(e){return g[e]};let ue=null;function P(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==k.cameras.length&&(k.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=O[n];o===void 0&&(o=new Ie,o.layers.enable(n),o.viewport=new le,O[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(k.matrix.copy(o.matrix),k.matrix.decompose(k.position,k.quaternion,k.scale)),i===!0&&k.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new xt,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ue&&ue(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}let F=new _r;F.setAnimationLoop(P),this.setAnimationLoop=function(e){ue=e},this.dispose=function(){}}},Eo=new Le,Do=new P;Do.set(-1,0,0,0,1,0,0,0,1);function Oo(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(t,n){n.color.getRGB(t.fogColor.value,ft(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)}function i(e,t,n,r,i){t.isNodeMaterial?t.uniformsNeedUpdate=!1:t.isMeshBasicMaterial?a(e,t):t.isMeshLambertMaterial?(a(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshToonMaterial?(a(e,t),d(e,t)):t.isMeshPhongMaterial?(a(e,t),u(e,t),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)):t.isMeshStandardMaterial?(a(e,t),f(e,t),t.isMeshPhysicalMaterial&&p(e,t,i)):t.isMeshMatcapMaterial?(a(e,t),m(e,t)):t.isMeshDepthMaterial?a(e,t):t.isMeshDistanceMaterial?(a(e,t),h(e,t)):t.isMeshNormalMaterial?a(e,t):t.isLineBasicMaterial?(o(e,t),t.isLineDashedMaterial&&s(e,t)):t.isPointsMaterial?c(e,t,n,r):t.isSpriteMaterial?l(e,t):t.isShadowMaterial?(e.color.value.copy(t.color),e.opacity.value=t.opacity):t.isShaderMaterial&&(t.uniformsNeedUpdate=!1)}function a(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(Eo.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(Do),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function o(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}function s(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}function c(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function l(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function u(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}function d(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}function f(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function p(e,t,r){e.ior.value=t.ior,t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessRange[0],e.iridescenceThicknessMaximum.value=t.iridescenceThicknessRange[1],t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}function m(e,t){t.matcap&&(e.matcap.value=t.matcap)}function h(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}return{refreshFogUniforms:r,refreshMaterialUniforms:i}}function ko(e,t,n,r){let i={},a={},o=[],s=e.getParameter(e.MAX_UNIFORM_BUFFER_BINDINGS);function c(e,t){let n=t.program;r.uniformBlockBinding(e,n)}function l(e,n){let o=i[e.id];o===void 0&&(m(e),o=u(e),i[e.id]=o,e.addEventListener(`dispose`,g));let s=n.program;r.updateUBOMapping(e,s);let c=t.render.frame;a[e.id]!==c&&(f(e),a[e.id]=c)}function u(t){let n=d();t.__bindingPointIndex=n;let r=e.createBuffer(),i=t.__size,a=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,r),e.bufferData(e.UNIFORM_BUFFER,i,a),e.bindBuffer(e.UNIFORM_BUFFER,null),e.bindBufferBase(e.UNIFORM_BUFFER,n,r),r}function d(){for(let e=0;e<s;e++)if(o.indexOf(e)===-1)return o.push(e),e;return Ut(`WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached.`),0}function f(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let t=0,n=r.length;t<n;t++){let n=Array.isArray(r[t])?r[t]:[r[t]];for(let r=0,i=n.length;r<i;r++){let i=n[r];if(p(i,t,r,a)===!0){let t=i.__offset,n=Array.isArray(i.value)?i.value:[i.value],r=0;for(let a=0;a<n.length;a++){let o=n[a],s=h(o);typeof o==`number`||typeof o==`boolean`?(i.__data[0]=o,e.bufferSubData(e.UNIFORM_BUFFER,t+r,i.__data)):o.isMatrix3?(i.__data[0]=o.elements[0],i.__data[1]=o.elements[1],i.__data[2]=o.elements[2],i.__data[3]=0,i.__data[4]=o.elements[3],i.__data[5]=o.elements[4],i.__data[6]=o.elements[5],i.__data[7]=0,i.__data[8]=o.elements[6],i.__data[9]=o.elements[7],i.__data[10]=o.elements[8],i.__data[11]=0):ArrayBuffer.isView(o)?i.__data.set(new o.constructor(o.buffer,o.byteOffset,i.__data.length)):(o.toArray(i.__data,r),r+=s.storage/Float32Array.BYTES_PER_ELEMENT)}e.bufferSubData(e.UNIFORM_BUFFER,t,i.__data)}}}e.bindBuffer(e.UNIFORM_BUFFER,null)}function p(e,t,n,r){let i=e.value,a=t+`_`+n;if(r[a]===void 0)return typeof i==`number`||typeof i==`boolean`?r[a]=i:ArrayBuffer.isView(i)?r[a]=i.slice():r[a]=i.clone(),!0;{let e=r[a];if(typeof i==`number`||typeof i==`boolean`){if(e!==i)return r[a]=i,!0}else if(ArrayBuffer.isView(i))return!0;else if(e.equals(i)===!1)return e.copy(i),!0}return!1}function m(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let e=0,t=r.length;e<t;e++){let t=r[e],i=Array.isArray(t.value)?t.value:[t.value];for(let e=0,r=i.length;e<r;e++){let r=i[e],a=h(r),o=n%16,s=o%a.boundary,c=o+s;n+=s,c!==0&&16-c<a.storage&&(n+=16-c),t.__data=new Float32Array(a.storage/Float32Array.BYTES_PER_ELEMENT),t.__offset=n,n+=a.storage}}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function h(e){let t={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(t.boundary=4,t.storage=4):e.isVector2?(t.boundary=8,t.storage=8):e.isVector3||e.isColor?(t.boundary=16,t.storage=12):e.isVector4?(t.boundary=16,t.storage=16):e.isMatrix3?(t.boundary=48,t.storage=48):e.isMatrix4?(t.boundary=64,t.storage=64):e.isTexture?qt(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(t.boundary=16,t.storage=e.byteLength):qt(`WebGLRenderer: Unsupported uniform value type.`,e),t}function g(t){let n=t.target;n.removeEventListener(`dispose`,g);let r=o.indexOf(n.__bindingPointIndex);o.splice(r,1),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}function _(){for(let t in i)e.deleteBuffer(i[t]);o=[],i={},a={}}return{bind:c,update:l,dispose:_}}var Ao=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),jo=null;function Mo(){return jo===null&&(jo=new L(Ao,16,16,it,ye),jo.name=`DFG_LUT`,jo.minFilter=E,jo.magFilter=E,jo.wrapS=Ee,jo.wrapT=Ee,jo.generateMipmaps=!1,jo.needsUpdate=!0),jo}var No=class{constructor(e={}){let{canvas:t=v(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=H}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([en,Gt,Ht]),g=new Set([H,yt,ge,D,b,vt]),_=new Uint32Array(4),y=new Int32Array(4),x=new j,S=null,C=null,w=[],T=[],E=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let O=this,k=!1,ee=null;this._outputColorSpace=Ke;let A=0,M=0,N=null,te=-1,ne=null,ie=new le,ae=new le,oe=null,se=new at(0),ce=0,ue=t.width,P=t.height,F=1,de=null,fe=null,pe=new le(0,0,ue,P),me=new le(0,0,ue,P),he=!1,_e=new an,ve=!1,be=!1,xe=new Le,Se=new j,Ce=new le,we={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Te=!1;function I(){return N===null?F:1}let L=n;function Ee(e,n){return t.getContext(e,n)}try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r184`),t.addEventListener(`webglcontextlost`,Ze,!1),t.addEventListener(`webglcontextrestored`,Qe,!1),t.addEventListener(`webglcontextcreationerror`,$e,!1),L===null){let t=`webgl2`;if(L=Ee(t,e),L===null)throw Ee(t)?Error(`Error creating WebGL context with your selected attributes.`):Error(`Error creating WebGL context.`)}}catch(e){throw Ut(`WebGLRenderer: `+e.message),e}let De,Oe,R,z,B,V,Ae,je,Me,Ne,Pe,Fe,Ie,Re,ze,Be,U,Ve,He,Ue,We,Ge,Je;function Ye(){De=new Xr(L),De.init(),We=new xo(L,De),Oe=new Er(L,De,e,We),R=new yo(L,De),Oe.reversedDepthBuffer&&d&&R.buffers.depth.setReversed(!0),z=new $r(L),B=new Qa,V=new bo(L,De,R,B,Oe,We,z),Ae=new Yr(O),je=new vr(L),Ge=new wr(L,je),Me=new Zr(L,je,z,Ge),Ne=new ti(L,Me,je,Ge,z),Ve=new ei(L,Oe,V),ze=new Dr(B),Pe=new Za(O,Ae,De,Oe,Ge,ze),Fe=new Oo(O,B),Ie=new no,Re=new lo(De),U=new Cr(O,Ae,R,Ne,p,s),Be=new vo(O,Ne,Oe),Je=new ko(L,z,Oe,R),He=new Tr(L,De,z),Ue=new Qr(L,De,z),z.programs=Pe.programs,O.capabilities=Oe,O.extensions=De,O.properties=B,O.renderLists=Ie,O.shadowMap=Be,O.state=R,O.info=z}Ye(),m!==1009&&(E=new ri(m,t.width,t.height,r,i));let Xe=new To(O,L);this.xr=Xe,this.getContext=function(){return L},this.getContextAttributes=function(){return L.getContextAttributes()},this.forceContextLoss=function(){let e=De.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=De.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return F},this.setPixelRatio=function(e){e!==void 0&&(F=e,this.setSize(ue,P,!1))},this.getSize=function(e){return e.set(ue,P)},this.setSize=function(e,n,r=!0){if(Xe.isPresenting){qt(`WebGLRenderer: Can't change size while VR device is presenting.`);return}ue=e,P=n,t.width=Math.floor(e*F),t.height=Math.floor(n*F),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),E!==null&&E.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.getDrawingBufferSize=function(e){return e.set(ue*F,P*F).floor()},this.setDrawingBufferSize=function(e,n,r){ue=e,P=n,F=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009){Ut(`THREE.WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);return}if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){qt(`THREE.WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}E.setEffects(e||[])},this.getCurrentViewport=function(e){return e.copy(ie)},this.getViewport=function(e){return e.copy(pe)},this.setViewport=function(e,t,n,r){e.isVector4?pe.set(e.x,e.y,e.z,e.w):pe.set(e,t,n,r),R.viewport(ie.copy(pe).multiplyScalar(F).round())},this.getScissor=function(e){return e.copy(me)},this.setScissor=function(e,t,n,r){e.isVector4?me.set(e.x,e.y,e.z,e.w):me.set(e,t,n,r),R.scissor(ae.copy(me).multiplyScalar(F).round())},this.getScissorTest=function(){return he},this.setScissorTest=function(e){R.setScissorTest(he=e)},this.setOpaqueSort=function(e){de=e},this.setTransparentSort=function(e){fe=e},this.getClearColor=function(e){return e.copy(U.getClearColor())},this.setClearColor=function(){U.setClearColor(...arguments)},this.getClearAlpha=function(){return U.getClearAlpha()},this.setClearAlpha=function(){U.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=U.getClearColor(),r=U.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,L.clearBufferuiv(L.COLOR,0,_)):(y[0]=i,y[1]=a,y[2]=o,y[3]=r,L.clearBufferiv(L.COLOR,0,y))}else r|=L.COLOR_BUFFER_BIT}t&&(r|=L.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=L.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),r!==0&&L.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),ee=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,Ze,!1),t.removeEventListener(`webglcontextrestored`,Qe,!1),t.removeEventListener(`webglcontextcreationerror`,$e,!1),U.dispose(),Ie.dispose(),Re.dispose(),B.dispose(),Ae.dispose(),Ne.dispose(),Ge.dispose(),Je.dispose(),Pe.dispose(),Xe.dispose(),Xe.removeEventListener(`sessionstart`,st),Xe.removeEventListener(`sessionend`,ct),lt.stop()};function Ze(e){e.preventDefault(),kt(`WebGLRenderer: Context Lost.`),k=!0}function Qe(){kt(`WebGLRenderer: Context Restored.`),k=!1;let e=z.autoReset,t=Be.enabled,n=Be.autoUpdate,r=Be.needsUpdate,i=Be.type;Ye(),z.autoReset=e,Be.enabled=t,Be.autoUpdate=n,Be.needsUpdate=r,Be.type=i}function $e(e){Ut(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function et(e){let t=e.target;t.removeEventListener(`dispose`,et),tt(t)}function tt(e){nt(e),B.remove(e)}function nt(e){let t=B.get(e).programs;t!==void 0&&(t.forEach(function(e){Pe.releaseProgram(e)}),e.isShaderMaterial&&Pe.releaseShaderCache(e))}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=we);let o=i.isMesh&&i.matrixWorld.determinant()<0,s=St(e,t,n,r,i);R.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if(c=Me.getWireframeAttribute(n),c===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;Ge.setup(i,r,s,n,c);let h,g=He;if(c!==null&&(h=je.get(c),g=Ue,g.setIndex(h)),i.isMesh)r.wireframe===!0?(R.setLineWidth(r.wireframeLinewidth*I()),g.setMode(L.LINES)):g.setMode(L.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),R.setLineWidth(e*I()),i.isLineSegments?g.setMode(L.LINES):i.isLineLoop?g.setMode(L.LINE_LOOP):g.setMode(L.LINE_STRIP)}else i.isPoints?g.setMode(L.POINTS):i.isSprite&&g.setMode(L.TRIANGLES);if(i.isBatchedMesh)if(De.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?je.get(c).bytesPerElement:1,o=B.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(L,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function rt(e,t,n){e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,ht(e,t,n),e.side=0,e.needsUpdate=!0,ht(e,t,n),e.side=2):ht(e,t,n)}this.compile=function(e,t,n=null){n===null&&(n=e),C=Re.get(n),C.init(t),T.push(C),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(C.pushLight(e),e.castShadow&&C.pushShadow(e))}),C.setupLights();let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let t=e.material;if(t)if(Array.isArray(t))for(let i=0;i<t.length;i++){let a=t[i];rt(a,n,e),r.add(a)}else rt(t,n,e),r.add(t)}),C=T.pop(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){if(r.forEach(function(e){B.get(e).currentProgram.isReady()&&r.delete(e)}),r.size===0){t(e);return}setTimeout(n,10)}De.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let it=null;function ot(e){it&&it(e)}function st(){lt.stop()}function ct(){lt.start()}let lt=new _r;lt.setAnimationLoop(ot),typeof self<`u`&&lt.setContext(self),this.setAnimationLoop=function(e){it=e,Xe.setAnimationLoop(e),e===null?lt.stop():lt.start()},Xe.addEventListener(`sessionstart`,st),Xe.addEventListener(`sessionend`,ct),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){Ut(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(k===!0)return;ee!==null&&ee.renderStart(e,t);let n=Xe.enabled===!0&&Xe.isPresenting===!0,r=E!==null&&(N===null||n)&&E.begin(O,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),Xe.enabled===!0&&Xe.isPresenting===!0&&(E===null||E.isCompositing()===!1)&&(Xe.cameraAutoUpdate===!0&&Xe.updateCamera(t),t=Xe.getCamera()),e.isScene===!0&&e.onBeforeRender(O,e,t,N),C=Re.get(e,T.length),C.init(t),C.state.textureUnits=V.getTextureUnits(),T.push(C),xe.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),_e.setFromProjectionMatrix(xe,re,t.reversedDepth),be=this.localClippingEnabled,ve=ze.init(this.clippingPlanes,be),S=Ie.get(e,w.length),S.init(),w.push(S),Xe.enabled===!0&&Xe.isPresenting===!0){let e=O.xr.getDepthSensingMesh();e!==null&&ut(e,t,-1/0,O.sortObjects)}ut(e,t,0,O.sortObjects),S.finish(),O.sortObjects===!0&&S.sort(de,fe),Te=Xe.enabled===!1||Xe.isPresenting===!1||Xe.hasDepthSensing()===!1,Te&&U.addToRenderList(S,e),this.info.render.frame++,ve===!0&&ze.beginShadows();let i=C.state.shadowsArray;if(Be.render(i,e,t),ve===!0&&ze.endShadows(),this.info.autoReset===!0&&this.info.reset(),(r&&E.hasRenderPass())===!1){let n=S.opaque,r=S.transmissive;if(C.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++){let a=i[t];ft(n,r,e,a)}Te&&U.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];dt(S,e,n,n.viewport)}}else r.length>0&&ft(n,r,e,t),Te&&U.render(e),dt(S,e,t)}N!==null&&M===0&&(V.updateMultisampleRenderTarget(N),V.updateRenderTargetMipmap(N)),r&&E.end(O),e.isScene===!0&&e.onAfterRender(O,e,t),Ge.resetDefaultState(),te=-1,ne=null,T.pop(),T.length>0?(C=T[T.length-1],V.setTextureUnits(C.state.textureUnits),ve===!0&&ze.setGlobalState(O.clippingPlanes,C.state.camera)):C=null,w.pop(),S=w.length>0?w[w.length-1]:null,ee!==null&&ee.renderEnd()};function ut(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLightProbeGrid)C.pushLightProbeGrid(e);else if(e.isLight)C.pushLight(e),e.castShadow&&C.pushShadow(e);else if(e.isSprite){if(!e.frustumCulled||_e.intersectsSprite(e)){r&&Ce.setFromMatrixPosition(e.matrixWorld).applyMatrix4(xe);let t=Ne.update(e),i=e.material;i.visible&&S.push(e,t,i,n,Ce.z,null)}}else if((e.isMesh||e.isLine||e.isPoints)&&(!e.frustumCulled||_e.intersectsObject(e))){let t=Ne.update(e),i=e.material;if(r&&(e.boundingSphere===void 0?(t.boundingSphere===null&&t.computeBoundingSphere(),Ce.copy(t.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),Ce.copy(e.boundingSphere.center)),Ce.applyMatrix4(e.matrixWorld).applyMatrix4(xe)),Array.isArray(i)){let r=t.groups;for(let a=0,o=r.length;a<o;a++){let o=r[a],s=i[o.materialIndex];s&&s.visible&&S.push(e,t,s,n,Ce.z,o)}}else i.visible&&S.push(e,t,i,n,Ce.z,null)}}let i=e.children;for(let e=0,a=i.length;e<a;e++)ut(i[e],t,n,r)}function dt(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;C.setupLightsView(n),ve===!0&&ze.setGlobalState(O.clippingPlanes,n),r&&R.viewport(ie.copy(r)),i.length>0&&pt(i,t,n),a.length>0&&pt(a,t,n),o.length>0&&pt(o,t,n),R.buffers.depth.setTest(!0),R.buffers.depth.setMask(!0),R.buffers.color.setMask(!0),R.setPolygonOffset(!1)}function ft(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(C.state.transmissionRenderTarget[r.id]===void 0){let e=De.has(`EXT_color_buffer_half_float`)||De.has(`EXT_color_buffer_float`);C.state.transmissionRenderTarget[r.id]=new ke(1,1,{generateMipmaps:!0,type:e?ye:H,minFilter:_t,samples:Math.max(4,Oe.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:Ot.workingColorSpace})}let a=C.state.transmissionRenderTarget[r.id],o=r.viewport||ie;a.setSize(o.z*O.transmissionResolutionScale,o.w*O.transmissionResolutionScale);let s=O.getRenderTarget(),c=O.getActiveCubeFace(),l=O.getActiveMipmapLevel();O.setRenderTarget(a),O.getClearColor(se),ce=O.getClearAlpha(),ce<1&&O.setClearColor(16777215,.5),O.clear(),Te&&U.render(n);let u=O.toneMapping;O.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),C.setupLightsView(r),ve===!0&&ze.setGlobalState(O.clippingPlanes,r),pt(e,n,r),V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a),De.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,mt(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(V.updateMultisampleRenderTarget(a),V.updateRenderTargetMipmap(a))}O.setRenderTarget(s,c,l),O.setClearColor(se,ce),d!==void 0&&(r.viewport=d),O.toneMapping=u}function pt(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&mt(o,t,n,s,l,c)}}function mt(e,t,n,r,i,a){e.onBeforeRender(O,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(O,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,O.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,O.renderBufferDirect(n,t,r,i,e,a),i.side=2):O.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(O,t,n,r,i,a)}function ht(e,t,n){t.isScene!==!0&&(t=we);let r=B.get(e),i=C.state.lights,a=C.state.shadowsArray,o=i.state.version,s=Pe.getParameters(e,i.state,a,t,n,C.state.lightProbeGridArray),c=Pe.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=Ae.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,et),l=new Map,r.programs=l);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return bt(e,s),d}else s.uniforms=Pe.getUniforms(e),ee!==null&&e.isNodeMaterial&&ee.build(e,n,s),e.onBeforeCompile(s,O),d=Pe.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=ze.uniform),bt(e,s),r.needsLights=wt(e),r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.lightProbeGrid=C.state.lightProbeGridArray.length>0,r.currentProgram=d,r.uniformsList=null,d}function gt(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=ua.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function bt(e,t){let n=B.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function xt(e,t){if(e.length===0)return null;if(e.length===1)return e[0].texture===null?null:e[0];x.setFromMatrixPosition(t.matrixWorld);for(let t=0,n=e.length;t<n;t++){let n=e[t];if(n.texture!==null&&n.boundingBox.containsPoint(x))return n}return null}function St(e,t,n,r,i){t.isScene!==!0&&(t=we),V.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?O.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:Ot.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=Ae.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=O.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=B.get(r),y=C.state.lights;if(ve===!0&&(be===!0||e!==ne)){let t=e===ne&&r.id===te;ze.setState(r,e,t)}let b=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==y.state.version?b=!0:v.outputColorSpace===s?i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i.colorTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i.colorTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?b=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==ze.numPlanes||v.numIntersection!==ze.numIntersection)?b=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.toneMapping===h&&v.morphTargetsCount===_?!!v.lightProbeGrid!=C.state.lightProbeGridArray.length>0&&(b=!0):b=!0:b=!0:b=!0:(b=!0,v.__version=r.version);let x=v.currentProgram;b===!0&&(x=ht(r,t,i),ee&&r.isNodeMaterial&&ee.onUpdateProgram(r,x,v));let S=!1,w=!1,T=!1,E=x.getUniforms(),D=v.uniforms;if(R.useProgram(x.program)&&(S=!0,w=!0,T=!0),r.id!==te&&(te=r.id,w=!0),v.needsLights){let e=xt(C.state.lightProbeGridArray,i);v.lightProbeGrid!==e&&(v.lightProbeGrid=e,w=!0)}if(S||ne!==e){R.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),E.setValue(L,`projectionMatrix`,e.projectionMatrix),E.setValue(L,`viewMatrix`,e.matrixWorldInverse);let t=E.map.cameraPosition;t!==void 0&&t.setValue(L,Se.setFromMatrixPosition(e.matrixWorld)),Oe.logarithmicDepthBuffer&&E.setValue(L,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&E.setValue(L,`isOrthographic`,e.isOrthographicCamera===!0),ne!==e&&(ne=e,w=!0,T=!0)}if(v.needsLights&&(y.state.directionalShadowMap.length>0&&E.setValue(L,`directionalShadowMap`,y.state.directionalShadowMap,V),y.state.spotShadowMap.length>0&&E.setValue(L,`spotShadowMap`,y.state.spotShadowMap,V),y.state.pointShadowMap.length>0&&E.setValue(L,`pointShadowMap`,y.state.pointShadowMap,V)),i.isSkinnedMesh){E.setOptional(L,i,`bindMatrix`),E.setOptional(L,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),E.setValue(L,`boneTexture`,e.boneTexture,V))}i.isBatchedMesh&&(E.setOptional(L,i,`batchingTexture`),E.setValue(L,`batchingTexture`,i._matricesTexture,V),E.setOptional(L,i,`batchingIdTexture`),E.setValue(L,`batchingIdTexture`,i._indirectTexture,V),E.setOptional(L,i,`batchingColorTexture`),i._colorsTexture!==null&&E.setValue(L,`batchingColorTexture`,i._colorsTexture,V));let k=n.morphAttributes;if((k.position!==void 0||k.normal!==void 0||k.color!==void 0)&&Ve.update(i,n,x),(w||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,E.setValue(L,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(D.envMapIntensity.value=t.environmentIntensity),D.dfgLUT!==void 0&&(D.dfgLUT.value=Mo()),w){if(E.setValue(L,`toneMappingExposure`,O.toneMappingExposure),v.needsLights&&Ct(D,T),a&&r.fog===!0&&Fe.refreshFogUniforms(D,a),Fe.refreshMaterialUniforms(D,r,F,P,C.state.transmissionRenderTarget[e.id]),v.needsLights&&v.lightProbeGrid){let e=v.lightProbeGrid;D.probesSH.value=e.texture,D.probesMin.value.copy(e.boundingBox.min),D.probesMax.value.copy(e.boundingBox.max),D.probesResolution.value.copy(e.resolution)}ua.upload(L,gt(v),D,V)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(ua.upload(L,gt(v),D,V),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&E.setValue(L,`center`,i.center),E.setValue(L,`modelViewMatrix`,i.modelViewMatrix),E.setValue(L,`normalMatrix`,i.normalMatrix),E.setValue(L,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];Je.update(n,x),Je.bind(n,x)}}return x}function Ct(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}function wt(e){return e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0}this.getActiveCubeFace=function(){return A},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=B.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),B.get(e.texture).__webglTexture=t,B.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=B.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0};let Tt=L.createFramebuffer();this.setRenderTarget=function(e,t=0,n=0){N=e,A=t,M=n;let r=null,i=!1,a=!1;if(e){let o=B.get(e);if(o.__useDefaultFramebuffer!==void 0){R.bindFramebuffer(L.FRAMEBUFFER,o.__webglFramebuffer),ie.copy(e.viewport),ae.copy(e.scissor),oe=e.scissorTest,R.viewport(ie),R.scissor(ae),R.setScissorTest(oe),te=-1;return}else if(o.__webglFramebuffer===void 0)V.setupRenderTarget(e);else if(o.__hasExternalTextures)V.rebindTextures(e,B.get(e.texture).__webglTexture,B.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&B.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.`);V.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=B.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&V.useMultisampledRTT(e)===!1?B.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ie.copy(e.viewport),ae.copy(e.scissor),oe=e.scissorTest}else ie.copy(pe).multiplyScalar(F).floor(),ae.copy(me).multiplyScalar(F).floor(),oe=he;if(n!==0&&(r=Tt),R.bindFramebuffer(L.FRAMEBUFFER,r)&&R.drawBuffers(e,r),R.viewport(ie),R.scissor(ae),R.setScissorTest(oe),i){let r=B.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=B.get(e.textures[t]);L.framebufferTextureLayer(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=B.get(e.texture);L.framebufferTexture2D(L.FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,t.__webglTexture,n)}te=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){Ut(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c){R.bindFramebuffer(L.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;if(e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s),!Oe.textureFormatReadable(c)){Ut(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(!Oe.textureTypeReadable(l)){Ut(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&L.readPixels(t,n,r,i,We.convert(c),We.convert(l),a)}finally{let e=N===null?null:B.get(N).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=B.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),c)if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){R.bindFramebuffer(L.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;if(e.textures.length>1&&L.readBuffer(L.COLOR_ATTACHMENT0+s),!Oe.textureFormatReadable(l))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(!Oe.textureTypeReadable(u))throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let d=L.createBuffer();L.bindBuffer(L.PIXEL_PACK_BUFFER,d),L.bufferData(L.PIXEL_PACK_BUFFER,a.byteLength,L.STREAM_READ),L.readPixels(t,n,r,i,We.convert(l),We.convert(u),0);let f=N===null?null:B.get(N).__webglFramebuffer;R.bindFramebuffer(L.FRAMEBUFFER,f);let p=L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE,0);return L.flush(),await qe(L,p,4),L.bindBuffer(L.PIXEL_PACK_BUFFER,d),L.getBufferSubData(L.PIXEL_PACK_BUFFER,0,a),L.deleteBuffer(d),L.deleteSync(p),a}else throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;V.setTexture2D(e,0),L.copyTexSubImage2D(L.TEXTURE_2D,n,0,0,o,s,i,a),R.unbindTexture()};let Et=L.createFramebuffer(),Dt=L.createFramebuffer();this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,l=0,u=0,d=0}r===null?(f=0,p=0,m=0):(f=r.x,p=r.y,m=r.z);let g=We.convert(t.format),_=We.convert(t.type),v;t.isData3DTexture?(V.setTexture3D(t,0),v=L.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(V.setTexture2DArray(t,0),v=L.TEXTURE_2D_ARRAY):(V.setTexture2D(t,0),v=L.TEXTURE_2D),R.activeTexture(L.TEXTURE0),R.pixelStorei(L.UNPACK_FLIP_Y_WEBGL,t.flipY),R.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),R.pixelStorei(L.UNPACK_ALIGNMENT,t.unpackAlignment);let y=R.getParameter(L.UNPACK_ROW_LENGTH),b=R.getParameter(L.UNPACK_IMAGE_HEIGHT),x=R.getParameter(L.UNPACK_SKIP_PIXELS),S=R.getParameter(L.UNPACK_SKIP_ROWS),C=R.getParameter(L.UNPACK_SKIP_IMAGES);R.pixelStorei(L.UNPACK_ROW_LENGTH,h.width),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,h.height),R.pixelStorei(L.UNPACK_SKIP_PIXELS,l),R.pixelStorei(L.UNPACK_SKIP_ROWS,u),R.pixelStorei(L.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=B.get(e),r=B.get(t),h=B.get(n.__renderTarget),g=B.get(r.__renderTarget);R.bindFramebuffer(L.READ_FRAMEBUFFER,h.__webglFramebuffer),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,B.get(e).__webglTexture,i,d+n),L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,B.get(t).__webglTexture,a,m+n)),L.blitFramebuffer(l,u,o,s,f,p,o,s,L.DEPTH_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||B.has(e)){let n=B.get(e),r=B.get(t);R.bindFramebuffer(L.READ_FRAMEBUFFER,Et),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,Dt);for(let e=0;e<c;e++)w?L.framebufferTextureLayer(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):L.framebufferTexture2D(L.READ_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,n.__webglTexture,i),T?L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):L.framebufferTexture2D(L.DRAW_FRAMEBUFFER,L.COLOR_ATTACHMENT0,L.TEXTURE_2D,r.__webglTexture,a),i===0?T?L.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):L.copyTexSubImage2D(v,a,f,p,l,u,o,s):L.blitFramebuffer(l,u,o,s,f,p,o,s,L.COLOR_BUFFER_BIT,L.NEAREST);R.bindFramebuffer(L.READ_FRAMEBUFFER,null),R.bindFramebuffer(L.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?L.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):L.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?L.compressedTexSubImage2D(L.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):L.texSubImage2D(L.TEXTURE_2D,a,f,p,o,s,g,_,h);R.pixelStorei(L.UNPACK_ROW_LENGTH,y),R.pixelStorei(L.UNPACK_IMAGE_HEIGHT,b),R.pixelStorei(L.UNPACK_SKIP_PIXELS,x),R.pixelStorei(L.UNPACK_SKIP_ROWS,S),R.pixelStorei(L.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps&&L.generateMipmap(v),R.unbindTexture()},this.initRenderTarget=function(e){B.get(e).__webglFramebuffer===void 0&&V.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?V.setTextureCube(e,0):e.isData3DTexture?V.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?V.setTexture2DArray(e,0):V.setTexture2D(e,0),R.unbindTexture()},this.resetState=function(){A=0,M=0,N=null,R.reset(),Ge.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return re}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=Ot._getDrawingBufferColorSpace(e),t.unpackColorSpace=Ot._getUnpackColorSpace()}},Po={type:`change`},Fo={type:`start`},Io={type:`end`},Lo=new zt,Ro=new Pe,zo=Math.cos(70*F.DEG2RAD),Bo=new j,Vo=2*Math.PI,Ho={NONE:-1,ROTATE:0,DOLLY:1,PAN:2,TOUCH_ROTATE:3,TOUCH_PAN:4,TOUCH_DOLLY_PAN:5,TOUCH_DOLLY_ROTATE:6},Uo=1e-6,Wo=class extends et{constructor(e,t=null){super(e,t),this.state=Ho.NONE,this.target=new j,this.cursor=new j,this.minDistance=0,this.maxDistance=1/0,this.minZoom=0,this.maxZoom=1/0,this.minTargetRadius=0,this.maxTargetRadius=1/0,this.minPolarAngle=0,this.maxPolarAngle=Math.PI,this.minAzimuthAngle=-1/0,this.maxAzimuthAngle=1/0,this.enableDamping=!1,this.dampingFactor=.05,this.enableZoom=!0,this.zoomSpeed=1,this.enableRotate=!0,this.rotateSpeed=1,this.keyRotateSpeed=1,this.enablePan=!0,this.panSpeed=1,this.screenSpacePanning=!0,this.keyPanSpeed=7,this.zoomToCursor=!1,this.autoRotate=!1,this.autoRotateSpeed=2,this.keys={LEFT:`ArrowLeft`,UP:`ArrowUp`,RIGHT:`ArrowRight`,BOTTOM:`ArrowDown`},this.mouseButtons={LEFT:ne.ROTATE,MIDDLE:ne.DOLLY,RIGHT:ne.PAN},this.touches={ONE:Dt.ROTATE,TWO:Dt.DOLLY_PAN},this.target0=this.target.clone(),this.position0=this.object.position.clone(),this.zoom0=this.object.zoom,this._cursorStyle=`auto`,this._domElementKeyEvents=null,this._lastPosition=new j,this._lastQuaternion=new Kt,this._lastTargetPosition=new j,this._quat=new Kt().setFromUnitVectors(e.up,new j(0,1,0)),this._quatInverse=this._quat.clone().invert(),this._spherical=new se,this._sphericalDelta=new se,this._scale=1,this._panOffset=new j,this._rotateStart=new I,this._rotateEnd=new I,this._rotateDelta=new I,this._panStart=new I,this._panEnd=new I,this._panDelta=new I,this._dollyStart=new I,this._dollyEnd=new I,this._dollyDelta=new I,this._dollyDirection=new j,this._mouse=new I,this._performCursorZoom=!1,this._pointers=[],this._pointerPositions={},this._controlActive=!1,this._onPointerMove=Ko.bind(this),this._onPointerDown=Go.bind(this),this._onPointerUp=qo.bind(this),this._onContextMenu=es.bind(this),this._onMouseWheel=Xo.bind(this),this._onKeyDown=Zo.bind(this),this._onTouchStart=Qo.bind(this),this._onTouchMove=$o.bind(this),this._onMouseDown=Jo.bind(this),this._onMouseMove=Yo.bind(this),this._interceptControlDown=ts.bind(this),this._interceptControlUp=ns.bind(this),this.domElement!==null&&this.connect(this.domElement),this.update()}set cursorStyle(e){this._cursorStyle=e,e===`grab`?this.domElement.style.cursor=`grab`:this.domElement.style.cursor=`auto`}get cursorStyle(){return this._cursorStyle}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointercancel`,this._onPointerUp),this.domElement.addEventListener(`contextmenu`,this._onContextMenu),this.domElement.addEventListener(`wheel`,this._onMouseWheel,{passive:!1}),this.domElement.getRootNode().addEventListener(`keydown`,this._interceptControlDown,{passive:!0,capture:!0}),this.domElement.style.touchAction=`none`}disconnect(){this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.removeEventListener(`pointercancel`,this._onPointerUp),this.domElement.removeEventListener(`wheel`,this._onMouseWheel),this.domElement.removeEventListener(`contextmenu`,this._onContextMenu),this.stopListenToKeyEvents(),this.domElement.getRootNode().removeEventListener(`keydown`,this._interceptControlDown,{capture:!0}),this.domElement.style.touchAction=``}dispose(){this.disconnect()}getPolarAngle(){return this._spherical.phi}getAzimuthalAngle(){return this._spherical.theta}getDistance(){return this.object.position.distanceTo(this.target)}listenToKeyEvents(e){e.addEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=e}stopListenToKeyEvents(){this._domElementKeyEvents!==null&&(this._domElementKeyEvents.removeEventListener(`keydown`,this._onKeyDown),this._domElementKeyEvents=null)}saveState(){this.target0.copy(this.target),this.position0.copy(this.object.position),this.zoom0=this.object.zoom}reset(){this.target.copy(this.target0),this.object.position.copy(this.position0),this.object.zoom=this.zoom0,this.object.updateProjectionMatrix(),this.dispatchEvent(Po),this.update(),this.state=Ho.NONE}pan(e,t){this._pan(e,t),this.update()}dollyIn(e){this._dollyIn(e),this.update()}dollyOut(e){this._dollyOut(e),this.update()}rotateLeft(e){this._rotateLeft(e),this.update()}rotateUp(e){this._rotateUp(e),this.update()}update(e=null){let t=this.object.position;Bo.copy(t).sub(this.target),Bo.applyQuaternion(this._quat),this._spherical.setFromVector3(Bo),this.autoRotate&&this.state===Ho.NONE&&this._rotateLeft(this._getAutoRotationAngle(e)),this.enableDamping?(this._spherical.theta+=this._sphericalDelta.theta*this.dampingFactor,this._spherical.phi+=this._sphericalDelta.phi*this.dampingFactor):(this._spherical.theta+=this._sphericalDelta.theta,this._spherical.phi+=this._sphericalDelta.phi);let n=this.minAzimuthAngle,r=this.maxAzimuthAngle;isFinite(n)&&isFinite(r)&&(n<-Math.PI?n+=Vo:n>Math.PI&&(n-=Vo),r<-Math.PI?r+=Vo:r>Math.PI&&(r-=Vo),n<=r?this._spherical.theta=Math.max(n,Math.min(r,this._spherical.theta)):this._spherical.theta=this._spherical.theta>(n+r)/2?Math.max(n,this._spherical.theta):Math.min(r,this._spherical.theta)),this._spherical.phi=Math.max(this.minPolarAngle,Math.min(this.maxPolarAngle,this._spherical.phi)),this._spherical.makeSafe(),this.enableDamping===!0?this.target.addScaledVector(this._panOffset,this.dampingFactor):this.target.add(this._panOffset),this.target.sub(this.cursor),this.target.clampLength(this.minTargetRadius,this.maxTargetRadius),this.target.add(this.cursor);let i=!1;if(this.zoomToCursor&&this._performCursorZoom||this.object.isOrthographicCamera)this._spherical.radius=this._clampDistance(this._spherical.radius);else{let e=this._spherical.radius;this._spherical.radius=this._clampDistance(this._spherical.radius*this._scale),i=e!=this._spherical.radius}if(Bo.setFromSpherical(this._spherical),Bo.applyQuaternion(this._quatInverse),t.copy(this.target).add(Bo),this.object.lookAt(this.target),this.enableDamping===!0?(this._sphericalDelta.theta*=1-this.dampingFactor,this._sphericalDelta.phi*=1-this.dampingFactor,this._panOffset.multiplyScalar(1-this.dampingFactor)):(this._sphericalDelta.set(0,0,0),this._panOffset.set(0,0,0)),this.zoomToCursor&&this._performCursorZoom){let e=null;if(this.object.isPerspectiveCamera){let t=Bo.length();e=this._clampDistance(t*this._scale);let n=t-e;this.object.position.addScaledVector(this._dollyDirection,n),this.object.updateMatrixWorld(),i=!!n}else if(this.object.isOrthographicCamera){let t=new j(this._mouse.x,this._mouse.y,0);t.unproject(this.object);let n=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),this.object.updateProjectionMatrix(),i=n!==this.object.zoom;let r=new j(this._mouse.x,this._mouse.y,0);r.unproject(this.object),this.object.position.sub(r).add(t),this.object.updateMatrixWorld(),e=Bo.length()}else console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - zoom to cursor disabled.`),this.zoomToCursor=!1;e!==null&&(this.screenSpacePanning?this.target.set(0,0,-1).transformDirection(this.object.matrix).multiplyScalar(e).add(this.object.position):(Lo.origin.copy(this.object.position),Lo.direction.set(0,0,-1).transformDirection(this.object.matrix),Math.abs(this.object.up.dot(Lo.direction))<zo?this.object.lookAt(this.target):(Ro.setFromNormalAndCoplanarPoint(this.object.up,this.target),Lo.intersectPlane(Ro,this.target))))}else if(this.object.isOrthographicCamera){let e=this.object.zoom;this.object.zoom=Math.max(this.minZoom,Math.min(this.maxZoom,this.object.zoom/this._scale)),e!==this.object.zoom&&(this.object.updateProjectionMatrix(),i=!0)}return this._scale=1,this._performCursorZoom=!1,i||this._lastPosition.distanceToSquared(this.object.position)>Uo||8*(1-this._lastQuaternion.dot(this.object.quaternion))>Uo||this._lastTargetPosition.distanceToSquared(this.target)>Uo?(this.dispatchEvent(Po),this._lastPosition.copy(this.object.position),this._lastQuaternion.copy(this.object.quaternion),this._lastTargetPosition.copy(this.target),!0):!1}_getAutoRotationAngle(e){return e===null?Vo/60/60*this.autoRotateSpeed:Vo/60*this.autoRotateSpeed*e}_getZoomScale(e){let t=Math.abs(e*.01);return .95**(this.zoomSpeed*t)}_rotateLeft(e){this._sphericalDelta.theta-=e}_rotateUp(e){this._sphericalDelta.phi-=e}_panLeft(e,t){Bo.setFromMatrixColumn(t,0),Bo.multiplyScalar(-e),this._panOffset.add(Bo)}_panUp(e,t){this.screenSpacePanning===!0?Bo.setFromMatrixColumn(t,1):(Bo.setFromMatrixColumn(t,0),Bo.crossVectors(this.object.up,Bo)),Bo.multiplyScalar(e),this._panOffset.add(Bo)}_pan(e,t){let n=this.domElement;if(this.object.isPerspectiveCamera){let r=this.object.position;Bo.copy(r).sub(this.target);let i=Bo.length();i*=Math.tan(this.object.fov/2*Math.PI/180),this._panLeft(2*e*i/n.clientHeight,this.object.matrix),this._panUp(2*t*i/n.clientHeight,this.object.matrix)}else this.object.isOrthographicCamera?(this._panLeft(e*(this.object.right-this.object.left)/this.object.zoom/n.clientWidth,this.object.matrix),this._panUp(t*(this.object.top-this.object.bottom)/this.object.zoom/n.clientHeight,this.object.matrix)):(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - pan disabled.`),this.enablePan=!1)}_dollyOut(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale/=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_dollyIn(e){this.object.isPerspectiveCamera||this.object.isOrthographicCamera?this._scale*=e:(console.warn(`WARNING: OrbitControls.js encountered an unknown camera type - dolly/zoom disabled.`),this.enableZoom=!1)}_updateZoomParameters(e,t){if(!this.zoomToCursor)return;this._performCursorZoom=!0;let n=this.domElement.getBoundingClientRect(),r=e-n.left,i=t-n.top,a=n.width,o=n.height;this._mouse.x=r/a*2-1,this._mouse.y=-(i/o)*2+1,this._dollyDirection.set(this._mouse.x,this._mouse.y,1).unproject(this.object).sub(this.object.position).normalize()}_clampDistance(e){return Math.max(this.minDistance,Math.min(this.maxDistance,e))}_handleMouseDownRotate(e){this._rotateStart.set(e.clientX,e.clientY)}_handleMouseDownDolly(e){this._updateZoomParameters(e.clientX,e.clientX),this._dollyStart.set(e.clientX,e.clientY)}_handleMouseDownPan(e){this._panStart.set(e.clientX,e.clientY)}_handleMouseMoveRotate(e){this._rotateEnd.set(e.clientX,e.clientY),this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Vo*this._rotateDelta.x/t.clientHeight),this._rotateUp(Vo*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd),this.update()}_handleMouseMoveDolly(e){this._dollyEnd.set(e.clientX,e.clientY),this._dollyDelta.subVectors(this._dollyEnd,this._dollyStart),this._dollyDelta.y>0?this._dollyOut(this._getZoomScale(this._dollyDelta.y)):this._dollyDelta.y<0&&this._dollyIn(this._getZoomScale(this._dollyDelta.y)),this._dollyStart.copy(this._dollyEnd),this.update()}_handleMouseMovePan(e){this._panEnd.set(e.clientX,e.clientY),this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd),this.update()}_handleMouseWheel(e){this._updateZoomParameters(e.clientX,e.clientY),e.deltaY<0?this._dollyIn(this._getZoomScale(e.deltaY)):e.deltaY>0&&this._dollyOut(this._getZoomScale(e.deltaY)),this.update()}_handleKeyDown(e){let t=!1;switch(e.code){case this.keys.UP:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(Vo*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,this.keyPanSpeed),t=!0;break;case this.keys.BOTTOM:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateUp(-Vo*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(0,-this.keyPanSpeed),t=!0;break;case this.keys.LEFT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(Vo*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(this.keyPanSpeed,0),t=!0;break;case this.keys.RIGHT:e.ctrlKey||e.metaKey||e.shiftKey?this.enableRotate&&this._rotateLeft(-Vo*this.keyRotateSpeed/this.domElement.clientHeight):this.enablePan&&this._pan(-this.keyPanSpeed,0),t=!0;break}t&&(e.preventDefault(),this.update())}_handleTouchStartRotate(e){if(this._pointers.length===1)this._rotateStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateStart.set(n,r)}}_handleTouchStartPan(e){if(this._pointers.length===1)this._panStart.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panStart.set(n,r)}}_handleTouchStartDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyStart.set(0,i)}_handleTouchStartDollyPan(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enablePan&&this._handleTouchStartPan(e)}_handleTouchStartDollyRotate(e){this.enableZoom&&this._handleTouchStartDolly(e),this.enableRotate&&this._handleTouchStartRotate(e)}_handleTouchMoveRotate(e){if(this._pointers.length==1)this._rotateEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._rotateEnd.set(n,r)}this._rotateDelta.subVectors(this._rotateEnd,this._rotateStart).multiplyScalar(this.rotateSpeed);let t=this.domElement;this._rotateLeft(Vo*this._rotateDelta.x/t.clientHeight),this._rotateUp(Vo*this._rotateDelta.y/t.clientHeight),this._rotateStart.copy(this._rotateEnd)}_handleTouchMovePan(e){if(this._pointers.length===1)this._panEnd.set(e.pageX,e.pageY);else{let t=this._getSecondPointerPosition(e),n=.5*(e.pageX+t.x),r=.5*(e.pageY+t.y);this._panEnd.set(n,r)}this._panDelta.subVectors(this._panEnd,this._panStart).multiplyScalar(this.panSpeed),this._pan(this._panDelta.x,this._panDelta.y),this._panStart.copy(this._panEnd)}_handleTouchMoveDolly(e){let t=this._getSecondPointerPosition(e),n=e.pageX-t.x,r=e.pageY-t.y,i=Math.sqrt(n*n+r*r);this._dollyEnd.set(0,i),this._dollyDelta.set(0,(this._dollyEnd.y/this._dollyStart.y)**+this.zoomSpeed),this._dollyOut(this._dollyDelta.y),this._dollyStart.copy(this._dollyEnd);let a=(e.pageX+t.x)*.5,o=(e.pageY+t.y)*.5;this._updateZoomParameters(a,o)}_handleTouchMoveDollyPan(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enablePan&&this._handleTouchMovePan(e)}_handleTouchMoveDollyRotate(e){this.enableZoom&&this._handleTouchMoveDolly(e),this.enableRotate&&this._handleTouchMoveRotate(e)}_addPointer(e){this._pointers.push(e.pointerId)}_removePointer(e){delete this._pointerPositions[e.pointerId];for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId){this._pointers.splice(t,1);return}}_isTrackingPointer(e){for(let t=0;t<this._pointers.length;t++)if(this._pointers[t]==e.pointerId)return!0;return!1}_trackPointer(e){let t=this._pointerPositions[e.pointerId];t===void 0&&(t=new I,this._pointerPositions[e.pointerId]=t),t.set(e.pageX,e.pageY)}_getSecondPointerPosition(e){let t=e.pointerId===this._pointers[0]?this._pointers[1]:this._pointers[0];return this._pointerPositions[t]}_customWheelEvent(e){let t=e.deltaMode,n={clientX:e.clientX,clientY:e.clientY,deltaY:e.deltaY};switch(t){case 1:n.deltaY*=16;break;case 2:n.deltaY*=100;break}return e.ctrlKey&&!this._controlActive&&(n.deltaY*=10),n}};function Go(e){this.enabled!==!1&&(this._pointers.length===0&&(this.domElement.setPointerCapture(e.pointerId),this.domElement.ownerDocument.addEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.addEventListener(`pointerup`,this._onPointerUp)),!this._isTrackingPointer(e)&&(this._addPointer(e),e.pointerType===`touch`?this._onTouchStart(e):this._onMouseDown(e),this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grabbing`)))}function Ko(e){this.enabled!==!1&&(e.pointerType===`touch`?this._onTouchMove(e):this._onMouseMove(e))}function qo(e){switch(this._removePointer(e),this._pointers.length){case 0:this.domElement.releasePointerCapture(e.pointerId),this.domElement.ownerDocument.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.ownerDocument.removeEventListener(`pointerup`,this._onPointerUp),this.dispatchEvent(Io),this.state=Ho.NONE,this._cursorStyle===`grab`&&(this.domElement.style.cursor=`grab`);break;case 1:let t=this._pointers[0],n=this._pointerPositions[t];this._onTouchStart({pointerId:t,pageX:n.x,pageY:n.y});break}}function Jo(e){let t;switch(e.button){case 0:t=this.mouseButtons.LEFT;break;case 1:t=this.mouseButtons.MIDDLE;break;case 2:t=this.mouseButtons.RIGHT;break;default:t=-1}switch(t){case ne.DOLLY:if(this.enableZoom===!1)return;this._handleMouseDownDolly(e),this.state=Ho.DOLLY;break;case ne.ROTATE:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ho.PAN}else{if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ho.ROTATE}break;case ne.PAN:if(e.ctrlKey||e.metaKey||e.shiftKey){if(this.enableRotate===!1)return;this._handleMouseDownRotate(e),this.state=Ho.ROTATE}else{if(this.enablePan===!1)return;this._handleMouseDownPan(e),this.state=Ho.PAN}break;default:this.state=Ho.NONE}this.state!==Ho.NONE&&this.dispatchEvent(Fo)}function Yo(e){switch(this.state){case Ho.ROTATE:if(this.enableRotate===!1)return;this._handleMouseMoveRotate(e);break;case Ho.DOLLY:if(this.enableZoom===!1)return;this._handleMouseMoveDolly(e);break;case Ho.PAN:if(this.enablePan===!1)return;this._handleMouseMovePan(e);break}}function Xo(e){this.enabled===!1||this.enableZoom===!1||this.state!==Ho.NONE||(e.preventDefault(),this.dispatchEvent(Fo),this._handleMouseWheel(this._customWheelEvent(e)),this.dispatchEvent(Io))}function Zo(e){this.enabled!==!1&&this._handleKeyDown(e)}function Qo(e){switch(this._trackPointer(e),this._pointers.length){case 1:switch(this.touches.ONE){case Dt.ROTATE:if(this.enableRotate===!1)return;this._handleTouchStartRotate(e),this.state=Ho.TOUCH_ROTATE;break;case Dt.PAN:if(this.enablePan===!1)return;this._handleTouchStartPan(e),this.state=Ho.TOUCH_PAN;break;default:this.state=Ho.NONE}break;case 2:switch(this.touches.TWO){case Dt.DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchStartDollyPan(e),this.state=Ho.TOUCH_DOLLY_PAN;break;case Dt.DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchStartDollyRotate(e),this.state=Ho.TOUCH_DOLLY_ROTATE;break;default:this.state=Ho.NONE}break;default:this.state=Ho.NONE}this.state!==Ho.NONE&&this.dispatchEvent(Fo)}function $o(e){switch(this._trackPointer(e),this.state){case Ho.TOUCH_ROTATE:if(this.enableRotate===!1)return;this._handleTouchMoveRotate(e),this.update();break;case Ho.TOUCH_PAN:if(this.enablePan===!1)return;this._handleTouchMovePan(e),this.update();break;case Ho.TOUCH_DOLLY_PAN:if(this.enableZoom===!1&&this.enablePan===!1)return;this._handleTouchMoveDollyPan(e),this.update();break;case Ho.TOUCH_DOLLY_ROTATE:if(this.enableZoom===!1&&this.enableRotate===!1)return;this._handleTouchMoveDollyRotate(e),this.update();break;default:this.state=Ho.NONE}}function es(e){this.enabled!==!1&&e.preventDefault()}function ts(e){e.key===`Control`&&(this._controlActive=!0,this.domElement.getRootNode().addEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}function ns(e){e.key===`Control`&&(this._controlActive=!1,this.domElement.getRootNode().removeEventListener(`keyup`,this._interceptControlUp,{passive:!0,capture:!0}))}var{PI:rs,tan:is,max:as}=Math;function os(e){return e<.5?2*e*e:-1+(4-2*e)*e}function ss(e,t,n){let r=t*rs/180;return as((e.y+e.z)/(2*is(r/2)),e.x/(2*is(r/2)*n))*1.1}function cs(e,t){return{x:e.x,y:t*.8,z:e.z-t*.6}}function ls(e,t){let n=as(t.x,t.y,t.z)*2.5;return{distance:n,position:{x:e.x+n*.5,y:e.y+n*.5,z:e.z-n*.5}}}function us(e,t,n){let r=e*is(t*rs/360);return{top:r,bottom:-r,left:-r*n,right:r*n}}var ds=`cameraState`;function fs({perspCamera:e,orthoCamera:t,canvas:n,updateGrid:r,markDirty:i,updateActiveMode:a,getMode:o,getGizmo:s,getMarquee:c,getFleetContainer:l}){let u=e,d=!1,f=null,p=null,m=null,h=new Wo(u,n);h.enableDamping=!0,h.dampingFactor=.1,h.target.set(0,0,0),h.update();function g(){m&&clearTimeout(m),m=setTimeout(()=>{m=null;try{let e={pos:[u.position.x,u.position.y,u.position.z],target:[h.target.x,h.target.y,h.target.z],ortho:d};localStorage.setItem(ds,JSON.stringify(e))}catch{}},250)}function _(n){e.near=n,e.updateProjectionMatrix(),t.near=n,t.updateProjectionMatrix()}h.addEventListener(`end`,g);function v(){try{let e=localStorage.getItem(ds);if(!e)return null;let t=JSON.parse(e);return!Array.isArray(t.pos)||!Array.isArray(t.target)?null:t}catch{return null}}function y(e){return e?(u.position.set(e.pos[0],e.pos[1],e.pos[2]),h.target.set(e.target[0],e.target[1],e.target[2]),u.isOrthographicCamera&&S(),u.updateProjectionMatrix(),h.update(),!0):!1}function b(){p=null}h.addEventListener(`start`,b);function x(e,t,n=800,r=null){p={fromPosition:u.position.clone(),fromLookAt:h.target.clone(),fromUp:u.up.clone(),toPosition:e.clone(),toLookAt:t.clone(),toUp:(r||u.up).clone(),startTime:performance.now(),duration:n}}function S(){let r=n.clientWidth/n.clientHeight,i=us(u.position.distanceTo(h.target),e.fov,r);t.top=i.top,t.bottom=i.bottom,t.left=i.left,t.right=i.right}function C(r){if(r===`orbit`)f&&f.swapFn(),d&&(e.position.copy(u.position),e.up.copy(u.up),e.quaternion.copy(u.quaternion),e.aspect=n.clientWidth/n.clientHeight,e.updateProjectionMatrix(),b(),f={swapAtMs:performance.now()+300,swapFn:()=>{u=e,d=!1,u.aspect=n.clientWidth/n.clientHeight,u.updateProjectionMatrix(),h.object=u,h.update();let t=s();t&&t.setCamera(u);let r=c();r&&r.setCamera(u),f=null}}),_(5);else if(r===`pz`){f&&f.swapFn();let e=h.target.clone();x(t.position.clone(),e,300,t.up.clone()),f={swapAtMs:performance.now()+300,swapFn:()=>{b(),u=t,d=!0,S(),t.updateProjectionMatrix(),h.object=u,h.target.copy(e),h.update();let n=s();n&&n.setCamera(u);let r=c();r&&r.setCamera(u),f=null}},_(5)}else if(r===`freefly`){if(f&&f.swapFn(),d){e.position.copy(u.position),e.up.copy(u.up),e.quaternion.copy(u.quaternion),u=e,d=!1,u.aspect=n.clientWidth/n.clientHeight,u.updateProjectionMatrix(),h.object=u,h.update();let t=s();t&&t.setCamera(u);let r=c();r&&r.setCamera(u)}_(.1)}else if(r===`firstperson`&&(f&&f.swapFn(),d)){e.position.copy(u.position),e.up.copy(u.up),e.quaternion.copy(u.quaternion),u=e,d=!1,u.aspect=n.clientWidth/n.clientHeight,u.updateProjectionMatrix(),h.object=u,h.update();let t=s();t&&t.setCamera(u);let r=c();r&&r.setCamera(u)}}function w(){f&&performance.now()>=f.swapAtMs&&f.swapFn();let e=o();if(f&&e===`pz`&&p){let e=performance.now()-p.startTime,t=Math.min(e/p.duration,1),n=os(t);u.position.lerpVectors(p.fromPosition,p.toPosition,n),h.target.lerpVectors(p.fromLookAt,p.toLookAt,n),u.up.lerpVectors(p.fromUp,p.toUp,n).normalize(),t>=1&&(p=null),r(),h.update()}if(e===`orbit`){if(p){let e=performance.now()-p.startTime,t=Math.min(e/p.duration,1),n=os(t);u.position.lerpVectors(p.fromPosition,p.toPosition,n),h.target.lerpVectors(p.fromLookAt,p.toLookAt,n),u.up.lerpVectors(p.fromUp,p.toUp,n).normalize(),t>=1&&(p=null)}u.isOrthographicCamera&&(S(),u.updateProjectionMatrix()),r(),h.update()}e===`pz`&&(a(0),S(),u.updateProjectionMatrix(),r(),h.update())}function T(){return!!(p||f)}function E(){let e=n.clientWidth,t=n.clientHeight;u.isPerspectiveCamera?u.aspect=e/t:S(),u.updateProjectionMatrix()}function D(){let t=l();if(t.children.length===0)return null;let r=new ae().setFromObject(t),i=r.getCenter(new j),a=r.getSize(new j),o=Math.max(a.x,a.y,a.z),s=n.clientWidth/n.clientHeight;return{center:i,size:a,maxDim:o,distance:ss(a,e.fov,s)}}function O(){let t=l();if(t.children.length===0){x(new j(0,200,-300),new j(0,0,0));return}let r=new ae().setFromObject(t),i=r.getCenter(new j),a=r.getSize(new j),o=n.clientWidth/n.clientHeight,s=cs(i,ss(a,e.fov,o));x(new j(s.x,s.y,s.z),i)}function k(e){let t=new ae().setFromObject(e),n=t.getCenter(new j),{distance:r,position:i}=ls(n,t.getSize(new j));x(new j(i.x,i.y,i.z),n)}function ee(){let e=D();if(!e)return;let t=-e.distance*.001;x(new j(e.center.x+t,e.distance*1.2,e.center.z),e.center)}function A(){let e=D();if(!e)return;let t=new j(0,1,0),n=e.distance*.7;x(new j(e.center.x-n,n*.9,e.center.z-n),e.center,800,t)}function M(){let e=D();if(!e)return;let t=new j(0,1,0);x(new j(e.center.x,e.size.y*2+20,e.center.z-e.distance*.8),e.center,800,t)}function N(){let e=D();if(!e)return;let t=new j(0,1,0);x(new j(e.center.x-e.distance*.8,e.size.y*2+20,e.center.z),e.center,800,t)}function te(){d=!d;let r=d?t:e;r.position.copy(u.position),r.up.copy(u.up),r.quaternion.copy(u.quaternion),u=r,u.isOrthographicCamera?S():u.aspect=n.clientWidth/n.clientHeight,u.updateProjectionMatrix(),h.object=u,h.update();let a=s();a&&a.setCamera(u);let o=c();o&&o.setCamera(u),i();let l=4,f=()=>{i(),--l>0&&requestAnimationFrame(f)};return requestAnimationFrame(f),d}return{controls:h,getActive:()=>u,isOrtho:()=>d,handleModeChange:C,tick:w,isCameraMoving:T,onViewportResize:E,animateCamera:x,cancelCameraAnim:b,zoomToFit:O,focusShip:k,getFleetBounds:D,cameraTop:ee,cameraIso:A,cameraFront:M,cameraSide:N,updateOrthoFrustum:S,toggleProjection:te,loadCameraState:v,applySavedCameraState:y}}var ps=new mt,ms=new j,hs=new j,gs=new Kt,_s={X:new j(1,0,0),Y:new j(0,1,0),Z:new j(0,0,1)},vs={type:`change`},ys={type:`mouseDown`,mode:null},bs={type:`mouseUp`,mode:null},xs={type:`objectChange`},Ss=class extends et{constructor(e,t=null){super(void 0,t);let n=new Us(this);this._root=n;let r=new Ws;this._gizmo=r,n.add(r);let i=new Gs;this._plane=i,n.add(i);let a=this;function o(e,t){let n=t;Object.defineProperty(a,e,{get:function(){return n===void 0?t:n},set:function(t){n!==t&&(n=t,i[e]=t,r[e]=t,a.dispatchEvent({type:e+`-changed`,value:t}),a.dispatchEvent(vs))}}),a[e]=t,i[e]=t,r[e]=t}o(`camera`,e),o(`object`,void 0),o(`enabled`,!0),o(`axis`,null),o(`mode`,`translate`),o(`translationSnap`,null),o(`rotationSnap`,null),o(`scaleSnap`,null),o(`space`,`world`),o(`size`,1),o(`dragging`,!1),o(`showX`,!0),o(`showY`,!0),o(`showZ`,!0),o(`showXY`,!0),o(`showYZ`,!0),o(`showXZ`,!0),o(`minX`,-1/0),o(`maxX`,1/0),o(`minY`,-1/0),o(`maxY`,1/0),o(`minZ`,-1/0),o(`maxZ`,1/0);let s=new j,c=new j,l=new Kt,u=new Kt,d=new j,f=new Kt,p=new j,m=new j,h=new j,g=new j;o(`worldPosition`,s),o(`worldPositionStart`,c),o(`worldQuaternion`,l),o(`worldQuaternionStart`,u),o(`cameraPosition`,d),o(`cameraQuaternion`,f),o(`pointStart`,p),o(`pointEnd`,m),o(`rotationAxis`,h),o(`rotationAngle`,0),o(`eye`,g),this._offset=new j,this._startNorm=new j,this._endNorm=new j,this._cameraScale=new j,this._parentPosition=new j,this._parentQuaternion=new Kt,this._parentQuaternionInv=new Kt,this._parentScale=new j,this._worldScaleStart=new j,this._worldQuaternionInv=new Kt,this._worldScale=new j,this._positionStart=new j,this._quaternionStart=new Kt,this._scaleStart=new j,this._getPointer=Cs.bind(this),this._onPointerDown=Ts.bind(this),this._onPointerHover=ws.bind(this),this._onPointerMove=Es.bind(this),this._onPointerUp=Ds.bind(this),t!==null&&this.connect(t)}connect(e){super.connect(e),this.domElement.addEventListener(`pointerdown`,this._onPointerDown),this.domElement.addEventListener(`pointermove`,this._onPointerHover),this.domElement.addEventListener(`pointerup`,this._onPointerUp),this.domElement.style.touchAction=`none`}disconnect(){this.domElement.removeEventListener(`pointerdown`,this._onPointerDown),this.domElement.removeEventListener(`pointermove`,this._onPointerHover),this.domElement.removeEventListener(`pointermove`,this._onPointerMove),this.domElement.removeEventListener(`pointerup`,this._onPointerUp),this.domElement.style.touchAction=``}getHelper(){return this._root}pointerHover(e){if(this.object===void 0||this.dragging===!0)return;e!==null&&ps.setFromCamera(e,this.camera);let t=Os(this._gizmo.picker[this.mode],ps);t?this.axis=t.object.name:this.axis=null}pointerDown(e){if(!(this.object===void 0||this.dragging===!0||e!=null&&e.button!==0)&&this.axis!==null){e!==null&&ps.setFromCamera(e,this.camera);let t=Os(this._plane,ps,!0);t&&(this.object.updateMatrixWorld(),this.object.parent.updateMatrixWorld(),this._positionStart.copy(this.object.position),this._quaternionStart.copy(this.object.quaternion),this._scaleStart.copy(this.object.scale),this.object.matrixWorld.decompose(this.worldPositionStart,this.worldQuaternionStart,this._worldScaleStart),this.pointStart.copy(t.point).sub(this.worldPositionStart)),this.dragging=!0,ys.mode=this.mode,this.dispatchEvent(ys)}}pointerMove(e){let t=this.axis,n=this.mode,r=this.object,i=this.space;if(n===`scale`?i=`local`:(t===`E`||t===`XYZE`||t===`XYZ`)&&(i=`world`),r===void 0||t===null||this.dragging===!1||e!==null&&e.button!==-1)return;e!==null&&ps.setFromCamera(e,this.camera);let a=Os(this._plane,ps,!0);if(a){if(this.pointEnd.copy(a.point).sub(this.worldPositionStart),n===`translate`)this._offset.copy(this.pointEnd).sub(this.pointStart),i===`local`&&t!==`XYZ`&&this._offset.applyQuaternion(this._worldQuaternionInv),t.indexOf(`X`)===-1&&(this._offset.x=0),t.indexOf(`Y`)===-1&&(this._offset.y=0),t.indexOf(`Z`)===-1&&(this._offset.z=0),i===`local`&&t!==`XYZ`?this._offset.applyQuaternion(this._quaternionStart).divide(this._parentScale):this._offset.applyQuaternion(this._parentQuaternionInv).divide(this._parentScale),r.position.copy(this._offset).add(this._positionStart),this.translationSnap&&(i===`local`&&(r.position.applyQuaternion(gs.copy(this._quaternionStart).invert()),t.search(`X`)!==-1&&(r.position.x=Math.round(r.position.x/this.translationSnap)*this.translationSnap),t.search(`Y`)!==-1&&(r.position.y=Math.round(r.position.y/this.translationSnap)*this.translationSnap),t.search(`Z`)!==-1&&(r.position.z=Math.round(r.position.z/this.translationSnap)*this.translationSnap),r.position.applyQuaternion(this._quaternionStart)),i===`world`&&(r.parent&&r.position.add(ms.setFromMatrixPosition(r.parent.matrixWorld)),t.search(`X`)!==-1&&(r.position.x=Math.round(r.position.x/this.translationSnap)*this.translationSnap),t.search(`Y`)!==-1&&(r.position.y=Math.round(r.position.y/this.translationSnap)*this.translationSnap),t.search(`Z`)!==-1&&(r.position.z=Math.round(r.position.z/this.translationSnap)*this.translationSnap),r.parent&&r.position.sub(ms.setFromMatrixPosition(r.parent.matrixWorld)))),r.position.x=Math.max(this.minX,Math.min(this.maxX,r.position.x)),r.position.y=Math.max(this.minY,Math.min(this.maxY,r.position.y)),r.position.z=Math.max(this.minZ,Math.min(this.maxZ,r.position.z));else if(n===`scale`){if(t.search(`XYZ`)!==-1){let e=this.pointEnd.length()/this.pointStart.length();this.pointEnd.dot(this.pointStart)<0&&(e*=-1),hs.set(e,e,e)}else ms.copy(this.pointStart),hs.copy(this.pointEnd),ms.applyQuaternion(this._worldQuaternionInv),hs.applyQuaternion(this._worldQuaternionInv),hs.divide(ms),t.search(`X`)===-1&&(hs.x=1),t.search(`Y`)===-1&&(hs.y=1),t.search(`Z`)===-1&&(hs.z=1);r.scale.copy(this._scaleStart).multiply(hs),this.scaleSnap&&(t.search(`X`)!==-1&&(r.scale.x=Math.round(r.scale.x/this.scaleSnap)*this.scaleSnap||this.scaleSnap),t.search(`Y`)!==-1&&(r.scale.y=Math.round(r.scale.y/this.scaleSnap)*this.scaleSnap||this.scaleSnap),t.search(`Z`)!==-1&&(r.scale.z=Math.round(r.scale.z/this.scaleSnap)*this.scaleSnap||this.scaleSnap))}else if(n===`rotate`){this._offset.copy(this.pointEnd).sub(this.pointStart);let e=20/this.worldPosition.distanceTo(ms.setFromMatrixPosition(this.camera.matrixWorld)),n=!1;t===`XYZE`?(this.rotationAxis.copy(this._offset).cross(this.eye).normalize(),this.rotationAngle=this._offset.dot(ms.copy(this.rotationAxis).cross(this.eye))*e):(t===`X`||t===`Y`||t===`Z`)&&(this.rotationAxis.copy(_s[t]),ms.copy(_s[t]),i===`local`&&ms.applyQuaternion(this.worldQuaternion),ms.cross(this.eye),ms.length()===0?n=!0:this.rotationAngle=this._offset.dot(ms.normalize())*e),(t===`E`||n)&&(this.rotationAxis.copy(this.eye),this.rotationAngle=this.pointEnd.angleTo(this.pointStart),this._startNorm.copy(this.pointStart).normalize(),this._endNorm.copy(this.pointEnd).normalize(),this.rotationAngle*=this._endNorm.cross(this._startNorm).dot(this.eye)<0?1:-1),this.rotationSnap&&(this.rotationAngle=Math.round(this.rotationAngle/this.rotationSnap)*this.rotationSnap),i===`local`&&t!==`E`&&t!==`XYZE`?(r.quaternion.copy(this._quaternionStart),r.quaternion.multiply(gs.setFromAxisAngle(this.rotationAxis,this.rotationAngle)).normalize()):(this.rotationAxis.applyQuaternion(this._parentQuaternionInv),r.quaternion.copy(gs.setFromAxisAngle(this.rotationAxis,this.rotationAngle)),r.quaternion.multiply(this._quaternionStart).normalize())}this.dispatchEvent(vs),this.dispatchEvent(xs)}}pointerUp(e){e!==null&&e.button!==0||(this.dragging&&this.axis!==null&&(bs.mode=this.mode,this.dispatchEvent(bs)),this.dragging=!1,this.axis=null)}dispose(){this.disconnect(),this._root.dispose()}attach(e){return this.object=e,this._root.visible=!0,this}detach(){return this.object=void 0,this.axis=null,this._root.visible=!1,this}reset(){this.enabled&&this.dragging&&(this.object.position.copy(this._positionStart),this.object.quaternion.copy(this._quaternionStart),this.object.scale.copy(this._scaleStart),this.dispatchEvent(vs),this.dispatchEvent(xs),this.pointStart.copy(this.pointEnd))}getRaycaster(){return ps}getMode(){return this.mode}setMode(e){this.mode=e}setTranslationSnap(e){this.translationSnap=e}setRotationSnap(e){this.rotationSnap=e}setScaleSnap(e){this.scaleSnap=e}setSize(e){this.size=e}setSpace(e){this.space=e}setColors(e,t,n,r){let i=this._gizmo.materialLib;i.xAxis.color.set(e),i.yAxis.color.set(t),i.zAxis.color.set(n),i.active.color.set(r),i.xAxisTransparent.color.set(e),i.yAxisTransparent.color.set(t),i.zAxisTransparent.color.set(n),i.activeTransparent.color.set(r),i.xAxis._color&&i.xAxis._color.set(e),i.yAxis._color&&i.yAxis._color.set(t),i.zAxis._color&&i.zAxis._color.set(n),i.active._color&&i.active._color.set(r),i.xAxisTransparent._color&&i.xAxisTransparent._color.set(e),i.yAxisTransparent._color&&i.yAxisTransparent._color.set(t),i.zAxisTransparent._color&&i.zAxisTransparent._color.set(n),i.activeTransparent._color&&i.activeTransparent._color.set(r)}};function Cs(e){if(this.domElement.ownerDocument.pointerLockElement)return{x:0,y:0,button:e.button};{let t=this.domElement.getBoundingClientRect();return{x:(e.clientX-t.left)/t.width*2-1,y:-(e.clientY-t.top)/t.height*2+1,button:e.button}}}function ws(e){if(this.enabled)switch(e.pointerType){case`mouse`:case`pen`:this.pointerHover(this._getPointer(e));break}}function Ts(e){this.enabled&&(document.pointerLockElement||this.domElement.setPointerCapture(e.pointerId),this.domElement.addEventListener(`pointermove`,this._onPointerMove),this.pointerHover(this._getPointer(e)),this.pointerDown(this._getPointer(e)))}function Es(e){this.enabled&&this.pointerMove(this._getPointer(e))}function Ds(e){this.enabled&&(this.domElement.releasePointerCapture(e.pointerId),this.domElement.removeEventListener(`pointermove`,this._onPointerMove),this.pointerUp(this._getPointer(e)))}function Os(e,t,n){let r=t.intersectObject(e,!0);for(let e=0;e<r.length;e++)if(r[e].object.visible||n)return r[e];return!1}var ks=new Vt,As=new j(0,1,0),js=new j(0,0,0),Ms=new Le,Ns=new Kt,Ps=new Kt,Fs=new j,Is=new Le,Ls=new j(1,0,0),Rs=new j(0,1,0),zs=new j(0,0,1),Bs=new j,Vs=new j,Hs=new j,Us=class extends we{constructor(e){super(),this.isTransformControlsRoot=!0,this.controls=e,this.visible=!1}updateMatrixWorld(e){let t=this.controls;t.object!==void 0&&(t.object.updateMatrixWorld(),t.object.parent===null?console.error(`TransformControls: The attached 3D object must be a part of the scene graph.`):t.object.parent.matrixWorld.decompose(t._parentPosition,t._parentQuaternion,t._parentScale),t.object.matrixWorld.decompose(t.worldPosition,t.worldQuaternion,t._worldScale),t._parentQuaternionInv.copy(t._parentQuaternion).invert(),t._worldQuaternionInv.copy(t.worldQuaternion).invert()),t.camera.updateMatrixWorld(),t.camera.matrixWorld.decompose(t.cameraPosition,t.cameraQuaternion,t._cameraScale),t.camera.isOrthographicCamera?t.camera.getWorldDirection(t.eye).negate():t.eye.copy(t.cameraPosition).sub(t.worldPosition).normalize(),super.updateMatrixWorld(e)}dispose(){this.traverse(function(e){e.geometry&&e.geometry.dispose(),e.material&&e.material.dispose()})}},Ws=class extends we{constructor(){super(),this.isTransformControlsGizmo=!0,this.type=`TransformControlsGizmo`;let e=new Oe({depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1,transparent:!0}),t=new nn({depthTest:!1,depthWrite:!1,fog:!1,toneMapped:!1,transparent:!0}),n=e.clone();n.opacity=.15;let r=t.clone();r.opacity=.5;let i=e.clone();i.color.setHex(16711680);let a=e.clone();a.color.setHex(65280);let o=e.clone();o.color.setHex(255);let s=e.clone();s.color.setHex(16711680),s.opacity=.5;let c=e.clone();c.color.setHex(65280),c.opacity=.5;let l=e.clone();l.color.setHex(255),l.opacity=.5;let u=e.clone();u.opacity=.25;let d=e.clone();d.color.setHex(16776960),d.opacity=.25;let f=e.clone();f.color.setHex(16776960);let p=e.clone();p.color.setHex(7895160),this.materialLib={xAxis:i,yAxis:a,zAxis:o,active:f,xAxisTransparent:s,yAxisTransparent:c,zAxisTransparent:l,activeTransparent:d};let m=new x(0,.04,.1,12);m.translate(0,.05,0);let h=new z(.08,.08,.08);h.translate(0,.04,0);let g=new Ae;g.setAttribute(`position`,new Ft([0,0,0,1,0,0],3));let _=new x(.0075,.0075,.5,3);_.translate(0,.25,0);function v(e,t){let n=new Yt(e,.0075,3,64,t*Math.PI*2);return n.rotateY(Math.PI/2),n.rotateX(Math.PI/2),n}function y(){let e=new Ae;return e.setAttribute(`position`,new Ft([0,0,0,1,1,1],3)),e}let b={X:[[new U(m,i),[.5,0,0],[0,0,-Math.PI/2]],[new U(m,i),[-.5,0,0],[0,0,Math.PI/2]],[new U(_,i),[0,0,0],[0,0,-Math.PI/2]]],Y:[[new U(m,a),[0,.5,0]],[new U(m,a),[0,-.5,0],[Math.PI,0,0]],[new U(_,a)]],Z:[[new U(m,o),[0,0,.5],[Math.PI/2,0,0]],[new U(m,o),[0,0,-.5],[-Math.PI/2,0,0]],[new U(_,o),null,[Math.PI/2,0,0]]],XYZ:[[new U(new fe(.1,0),u),[0,0,0]]],XY:[[new U(new z(.15,.15,.01),l),[.15,.15,0]]],YZ:[[new U(new z(.15,.15,.01),s),[0,.15,.15],[0,Math.PI/2,0]]],XZ:[[new U(new z(.15,.15,.01),c),[.15,0,.15],[-Math.PI/2,0,0]]]},S={X:[[new U(new x(.2,0,.6,4),n),[.3,0,0],[0,0,-Math.PI/2]],[new U(new x(.2,0,.6,4),n),[-.3,0,0],[0,0,Math.PI/2]]],Y:[[new U(new x(.2,0,.6,4),n),[0,.3,0]],[new U(new x(.2,0,.6,4),n),[0,-.3,0],[0,0,Math.PI]]],Z:[[new U(new x(.2,0,.6,4),n),[0,0,.3],[Math.PI/2,0,0]],[new U(new x(.2,0,.6,4),n),[0,0,-.3],[-Math.PI/2,0,0]]],XYZ:[[new U(new fe(.2,0),n)]],XY:[[new U(new z(.2,.2,.01),n),[.15,.15,0]]],YZ:[[new U(new z(.2,.2,.01),n),[0,.15,.15],[0,Math.PI/2,0]]],XZ:[[new U(new z(.2,.2,.01),n),[.15,0,.15],[-Math.PI/2,0,0]]]},C={START:[[new U(new fe(.01,2),r),null,null,null,`helper`]],END:[[new U(new fe(.01,2),r),null,null,null,`helper`]],DELTA:[[new sn(y(),r),null,null,null,`helper`]],X:[[new sn(g,r),[-1e3,0,0],null,[1e6,1,1],`helper`]],Y:[[new sn(g,r),[0,-1e3,0],[0,0,Math.PI/2],[1e6,1,1],`helper`]],Z:[[new sn(g,r),[0,0,-1e3],[0,-Math.PI/2,0],[1e6,1,1],`helper`]]},w={XYZE:[[new U(v(.5,1),p),null,[0,Math.PI/2,0]]],X:[[new U(v(.5,.5),i)]],Y:[[new U(v(.5,.5),a),null,[0,0,-Math.PI/2]]],Z:[[new U(v(.5,.5),o),null,[0,Math.PI/2,0]]],E:[[new U(v(.75,1),d),null,[0,Math.PI/2,0]]]},T={AXIS:[[new sn(g,r),[-1e3,0,0],null,[1e6,1,1],`helper`]]},E={XYZE:[[new U(new ee(.25,10,8),n)]],X:[[new U(new Yt(.5,.1,4,24),n),[0,0,0],[0,-Math.PI/2,-Math.PI/2]]],Y:[[new U(new Yt(.5,.1,4,24),n),[0,0,0],[Math.PI/2,0,0]]],Z:[[new U(new Yt(.5,.1,4,24),n),[0,0,0],[0,0,-Math.PI/2]]],E:[[new U(new Yt(.75,.1,2,24),n)]]},D={X:[[new U(h,i),[.5,0,0],[0,0,-Math.PI/2]],[new U(_,i),[0,0,0],[0,0,-Math.PI/2]],[new U(h,i),[-.5,0,0],[0,0,Math.PI/2]]],Y:[[new U(h,a),[0,.5,0]],[new U(_,a)],[new U(h,a),[0,-.5,0],[0,0,Math.PI]]],Z:[[new U(h,o),[0,0,.5],[Math.PI/2,0,0]],[new U(_,o),[0,0,0],[Math.PI/2,0,0]],[new U(h,o),[0,0,-.5],[-Math.PI/2,0,0]]],XY:[[new U(new z(.15,.15,.01),l),[.15,.15,0]]],YZ:[[new U(new z(.15,.15,.01),s),[0,.15,.15],[0,Math.PI/2,0]]],XZ:[[new U(new z(.15,.15,.01),c),[.15,0,.15],[-Math.PI/2,0,0]]],XYZ:[[new U(new z(.1,.1,.1),u)]]},O={X:[[new U(new x(.2,0,.6,4),n),[.3,0,0],[0,0,-Math.PI/2]],[new U(new x(.2,0,.6,4),n),[-.3,0,0],[0,0,Math.PI/2]]],Y:[[new U(new x(.2,0,.6,4),n),[0,.3,0]],[new U(new x(.2,0,.6,4),n),[0,-.3,0],[0,0,Math.PI]]],Z:[[new U(new x(.2,0,.6,4),n),[0,0,.3],[Math.PI/2,0,0]],[new U(new x(.2,0,.6,4),n),[0,0,-.3],[-Math.PI/2,0,0]]],XY:[[new U(new z(.2,.2,.01),n),[.15,.15,0]]],YZ:[[new U(new z(.2,.2,.01),n),[0,.15,.15],[0,Math.PI/2,0]]],XZ:[[new U(new z(.2,.2,.01),n),[.15,0,.15],[-Math.PI/2,0,0]]],XYZ:[[new U(new z(.2,.2,.2),n),[0,0,0]]]},k={X:[[new sn(g,r),[-1e3,0,0],null,[1e6,1,1],`helper`]],Y:[[new sn(g,r),[0,-1e3,0],[0,0,Math.PI/2],[1e6,1,1],`helper`]],Z:[[new sn(g,r),[0,0,-1e3],[0,-Math.PI/2,0],[1e6,1,1],`helper`]]};function A(e){let t=new we;for(let n in e)for(let r=e[n].length;r--;){let i=e[n][r][0].clone(),a=e[n][r][1],o=e[n][r][2],s=e[n][r][3],c=e[n][r][4];i.name=n,i.tag=c,a&&i.position.set(a[0],a[1],a[2]),o&&i.rotation.set(o[0],o[1],o[2]),s&&i.scale.set(s[0],s[1],s[2]),i.updateMatrix();let l=i.geometry.clone();l.applyMatrix4(i.matrix),i.geometry=l,i.renderOrder=1/0,i.position.set(0,0,0),i.rotation.set(0,0,0),i.scale.set(1,1,1),t.add(i)}return t}this.gizmo={},this.picker={},this.helper={},this.add(this.gizmo.translate=A(b)),this.add(this.gizmo.rotate=A(w)),this.add(this.gizmo.scale=A(D)),this.add(this.picker.translate=A(S)),this.add(this.picker.rotate=A(E)),this.add(this.picker.scale=A(O)),this.add(this.helper.translate=A(C)),this.add(this.helper.rotate=A(T)),this.add(this.helper.scale=A(k)),this.picker.translate.visible=!1,this.picker.rotate.visible=!1,this.picker.scale.visible=!1}updateMatrixWorld(e){let t=(this.mode===`scale`?`local`:this.space)===`local`?this.worldQuaternion:Ps;this.gizmo.translate.visible=this.mode===`translate`,this.gizmo.rotate.visible=this.mode===`rotate`,this.gizmo.scale.visible=this.mode===`scale`,this.helper.translate.visible=this.mode===`translate`,this.helper.rotate.visible=this.mode===`rotate`,this.helper.scale.visible=this.mode===`scale`;let n=[];n=n.concat(this.picker[this.mode].children),n=n.concat(this.gizmo[this.mode].children),n=n.concat(this.helper[this.mode].children);for(let e=0;e<n.length;e++){let r=n[e];r.visible=!0,r.rotation.set(0,0,0),r.position.copy(this.worldPosition);let i;if(i=this.camera.isOrthographicCamera?(this.camera.top-this.camera.bottom)/this.camera.zoom:this.worldPosition.distanceTo(this.cameraPosition)*Math.min(1.9*Math.tan(Math.PI*this.camera.fov/360)/this.camera.zoom,7),r.scale.set(1,1,1).multiplyScalar(i*this.size/4),r.tag===`helper`){r.visible=!1,r.name===`AXIS`?(r.visible=!!this.axis,this.axis===`X`&&(gs.setFromEuler(ks.set(0,0,0)),r.quaternion.copy(t).multiply(gs),Math.abs(As.copy(Ls).applyQuaternion(t).dot(this.eye))>.9&&(r.visible=!1)),this.axis===`Y`&&(gs.setFromEuler(ks.set(0,0,Math.PI/2)),r.quaternion.copy(t).multiply(gs),Math.abs(As.copy(Rs).applyQuaternion(t).dot(this.eye))>.9&&(r.visible=!1)),this.axis===`Z`&&(gs.setFromEuler(ks.set(0,Math.PI/2,0)),r.quaternion.copy(t).multiply(gs),Math.abs(As.copy(zs).applyQuaternion(t).dot(this.eye))>.9&&(r.visible=!1)),this.axis===`XYZE`&&(gs.setFromEuler(ks.set(0,Math.PI/2,0)),As.copy(this.rotationAxis),r.quaternion.setFromRotationMatrix(Ms.lookAt(js,As,Rs)),r.quaternion.multiply(gs),r.visible=this.dragging),this.axis===`E`&&(r.visible=!1)):r.name===`START`?(r.position.copy(this.worldPositionStart),r.visible=this.dragging):r.name===`END`?(r.position.copy(this.worldPosition),r.visible=this.dragging):r.name===`DELTA`?(r.position.copy(this.worldPositionStart),r.quaternion.copy(this.worldQuaternionStart),ms.set(1e-10,1e-10,1e-10).add(this.worldPositionStart).sub(this.worldPosition).multiplyScalar(-1),ms.applyQuaternion(this.worldQuaternionStart.clone().invert()),r.scale.copy(ms),r.visible=this.dragging):(r.quaternion.copy(t),this.dragging?r.position.copy(this.worldPositionStart):r.position.copy(this.worldPosition),this.axis&&(r.visible=this.axis.search(r.name)!==-1));continue}if(r.quaternion.copy(t),this.mode===`translate`||this.mode===`scale`){let e=.99,n=.2;r.name===`X`&&Math.abs(As.copy(Ls).applyQuaternion(t).dot(this.eye))>e&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1),r.name===`Y`&&Math.abs(As.copy(Rs).applyQuaternion(t).dot(this.eye))>e&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1),r.name===`Z`&&Math.abs(As.copy(zs).applyQuaternion(t).dot(this.eye))>e&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1),r.name===`XY`&&Math.abs(As.copy(zs).applyQuaternion(t).dot(this.eye))<n&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1),r.name===`YZ`&&Math.abs(As.copy(Ls).applyQuaternion(t).dot(this.eye))<n&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1),r.name===`XZ`&&Math.abs(As.copy(Rs).applyQuaternion(t).dot(this.eye))<n&&(r.scale.set(1e-10,1e-10,1e-10),r.visible=!1)}else this.mode===`rotate`&&(Ns.copy(t),As.copy(this.eye).applyQuaternion(gs.copy(t).invert()),r.name.search(`E`)!==-1&&r.quaternion.setFromRotationMatrix(Ms.lookAt(this.eye,js,Rs)),r.name===`X`&&(gs.setFromAxisAngle(Ls,Math.atan2(-As.y,As.z)),gs.multiplyQuaternions(Ns,gs),r.quaternion.copy(gs)),r.name===`Y`&&(gs.setFromAxisAngle(Rs,Math.atan2(As.x,As.z)),gs.multiplyQuaternions(Ns,gs),r.quaternion.copy(gs)),r.name===`Z`&&(gs.setFromAxisAngle(zs,Math.atan2(As.y,As.x)),gs.multiplyQuaternions(Ns,gs),r.quaternion.copy(gs)));r.visible=r.visible&&(r.name.indexOf(`X`)===-1||this.showX),r.visible=r.visible&&(r.name.indexOf(`Y`)===-1||this.showY),r.visible=r.visible&&(r.name.indexOf(`Z`)===-1||this.showZ),r.visible=r.visible&&(r.name.indexOf(`E`)===-1||this.showX&&this.showY&&this.showZ),r.visible=r.visible&&(r.name.indexOf(`XY`)===-1||this.showXY),r.visible=r.visible&&(r.name.indexOf(`YZ`)===-1||this.showYZ),r.visible=r.visible&&(r.name.indexOf(`XZ`)===-1||this.showXZ),r.material._color=r.material._color||r.material.color.clone(),r.material._opacity=r.material._opacity||r.material.opacity,r.material.color.copy(r.material._color),r.material.opacity=r.material._opacity,this.enabled&&this.axis&&(r.name===this.axis||this.axis.split(``).some(function(e){return r.name===e}))&&(r.material.color.copy(this.materialLib.active.color),r.material.opacity=1)}super.updateMatrixWorld(e)}},Gs=class extends U{constructor(){super(new Be(1e5,1e5,2,2),new Oe({visible:!1,wireframe:!0,side:2,transparent:!0,opacity:.1,toneMapped:!1})),this.isTransformControlsPlane=!0,this.type=`TransformControlsPlane`}updateMatrixWorld(e){let t=this.space;switch(this.position.copy(this.worldPosition),this.mode===`scale`&&(t=`local`),Bs.copy(Ls).applyQuaternion(t===`local`?this.worldQuaternion:Ps),Vs.copy(Rs).applyQuaternion(t===`local`?this.worldQuaternion:Ps),Hs.copy(zs).applyQuaternion(t===`local`?this.worldQuaternion:Ps),As.copy(Vs),this.mode){case`translate`:case`scale`:switch(this.axis){case`X`:As.copy(this.eye).cross(Bs),Fs.copy(Bs).cross(As);break;case`Y`:As.copy(this.eye).cross(Vs),Fs.copy(Vs).cross(As);break;case`Z`:As.copy(this.eye).cross(Hs),Fs.copy(Hs).cross(As);break;case`XY`:Fs.copy(Hs);break;case`YZ`:Fs.copy(Bs);break;case`XZ`:As.copy(Hs),Fs.copy(Vs);break;case`XYZ`:case`E`:Fs.set(0,0,0);break}break;default:Fs.set(0,0,0)}Fs.length()===0?this.quaternion.copy(this.cameraQuaternion):(Is.lookAt(ms.set(0,0,0),Fs,As),this.quaternion.setFromRotationMatrix(Is)),super.updateMatrixWorld(e)}};function Ks(e,t,n,r){let i=new Ss(e,t.domElement);typeof matchMedia==`function`&&matchMedia(`(pointer: coarse)`).matches&&(i.size=1.8);let a=i.getHelper(),o=new V;o.add(a);let s=new we;s.visible=!1,n.add(s);let c=[],l=null,u=null,d=null,f=null,p=null,m=`index`,h=[],g=null;function _(){return m===`objects`?h.length:c.length}function v(e){return m===`objects`?h[e]:l?l.children[c[e]]:null}let y=[],b=new j,x=new Kt,S=!1,C=!1,w=!1,T=!1;i.addEventListener(`dragging-changed`,e=>{r.enabled=!e.value,e.value?(C=m===`index`&&(w||T),E()):_()>0&&(S=!0,requestAnimationFrame(()=>{S=!1}),m===`index`?u&&u(C):g&&g(),C=!1)}),window.addEventListener(`keydown`,e=>{e.key===`Shift`&&(w=!0),(e.key===`Alt`||e.altKey)&&(T=!0)}),window.addEventListener(`keyup`,e=>{e.key===`Shift`&&(w=!1),e.key===`Alt`&&(T=!1)}),i.addEventListener(`objectChange`,()=>{_()!==0&&(m===`index`&&!l||(D(),m===`index`&&(p?p():l.isBundleGroup&&(l.needsUpdate=!0)),f&&f()))});function E(){y=[],b.copy(s.position),x.copy(s.quaternion);for(let e=0;e<_();e++){let t=v(e);if(!t){y.push(null);continue}y.push({position:t.position.clone(),quaternion:new Kt().setFromEuler(t.rotation)})}}function D(){let e=i.mode;if(e===`translate`){let e=new j().subVectors(s.position,b);for(let t=0;t<_();t++){let n=y[t];if(!n)continue;let r=v(t);r&&r.position.copy(n.position).add(e)}}else if(e===`rotate`){let e=x.clone().invert(),t=new Kt().multiplyQuaternions(s.quaternion,e);for(let e=0;e<_();e++){let n=y[e];if(!n)continue;let r=v(e);if(!r)continue;let i=new j().subVectors(n.position,b);i.applyQuaternion(t),r.position.copy(b).add(i);let a=new Kt().multiplyQuaternions(t,n.quaternion);r.rotation.setFromQuaternion(a)}}}function O(e,t){if(m=`index`,h=[],g=null,c=[...e],l=t,e.length===0){ee();return}let n=new j,r=new ae,a=0;for(let i of e){let e=t.children[i];e&&(r.makeEmpty(),r.setFromObject(e),r.isEmpty()?n.add(e.position):n.add(r.getCenter(new j)),a++)}if(a>0&&n.divideScalar(a),s.position.copy(n),e.length===1){let n=t.children[e[0]];n?s.quaternion.setFromEuler(n.rotation):s.quaternion.identity()}else s.quaternion.identity();i.attach(s),ce(!0),le()}function k(e,{onTransformEnd:t}={}){if(m=`objects`,h=(e||[]).filter(Boolean),c=[],l=null,g=t||null,h.length===0){ee();return}let n=new j,r=new ae,a=0;for(let e of h)r.makeEmpty(),r.setFromObject(e),r.isEmpty()?n.add(e.position):n.add(r.getCenter(new j)),a++;a>0&&n.divideScalar(a),s.position.copy(n),h.length===1?s.quaternion.setFromEuler(h[0].rotation):s.quaternion.identity(),i.attach(s),ce(!0),le()}function ee(){i.detach(),c=[],h=[],m=`index`,g=null,y=[],ce(!1)}function A(){return _()>0}function M(){return[...c]}function N(){return i.dragging||S}let te=document.querySelectorAll(`.gizmo-controls`),ne=document.getElementById(`btn-gizmo-move`),re=document.getElementById(`btn-gizmo-rotate`),ie=document.getElementById(`btn-gizmo-space`),oe=document.getElementById(`btn-gizmo-reset`),se=document.getElementById(`gizmo-space-label`);ne&&ne.addEventListener(`click`,()=>ue(`translate`)),re&&re.addEventListener(`click`,()=>ue(`rotate`)),ie&&ie.addEventListener(`click`,()=>P()),oe&&oe.addEventListener(`click`,()=>{d&&d(c)});function ce(e){for(let t of te)t.hidden=!e}function le(){let e=i.mode;ne&&ne.classList.toggle(`active`,e===`translate`),re&&re.classList.toggle(`active`,e===`rotate`),se&&(se.textContent=i.space===`world`?`World`:`Local`)}function ue(e){i.setMode(e),le()}function P(){i.setSpace(i.space===`world`?`local`:`world`),le()}function F(e){i.camera=e}function de(e){i.enabled=e,e||(i.detach(),i.getHelper().visible=!1)}return{attachToSelection:O,attachToObjects:k,detach:ee,setMode:ue,toggleSpace:P,isAttached:A,getSelectedIndices:M,getSnapshots(){return y.map(e=>e?{position:e.position.clone(),quaternion:e.quaternion.clone()}:null)},isDragging:N,setCamera:F,setEnabled:de,getHelper:()=>i.getHelper(),getOverlayScene:()=>o,set onTransformEnd(e){u=e},set onReset(e){d=e},set onDragMove(e){f=e},set onFleetMutate(e){p=e}}}function qs(){return typeof crypto<`u`&&typeof crypto.randomUUID==`function`?crypto.randomUUID():`u_`+Math.random().toString(36).slice(2,10)+Date.now().toString(36)}function Js(){let e=[],t=[],n=[],r=[],i=[];function a(t){for(let n of i)n(e,t||{type:`full`})}function o(e,t){return e.find(e=>e.id===t)}return{getShips(){return[...e]},getTitles(){return[...t]},getTitle(e){return t[e]||null},setTitle(n,r){n<0||n>=e.length||(t[n]=r||null,a({type:`title`}))},getTransforms(){return[...n]},getUids(){return[...r]},getUid(e){return r[e]||null},findIndexByUid(e){return e?r.indexOf(e):-1},setTransform(t,r){t<0||t>=e.length||(n[t]=r||null)},clearAllTransforms(){n=e.map(()=>null),a({type:`transforms`})},reverseShips(){e=e.slice().reverse(),t=t.slice().reverse(),n=n.slice().reverse(),r=r.slice().reverse(),a({type:`reorder`})},getCounts(){let t={};for(let n of e)t[n]=(t[n]||0)+1;return t},add(i,o,s,c){e.push(i),t.push(o||null),n.push(c||null),r.push(s||qs()),a({type:`add`,index:e.length-1,shipId:i})},remove(i){i<0||i>=e.length||(e.splice(i,1),t.splice(i,1),n.splice(i,1),r.splice(i,1),a({type:`remove`,index:i}))},clear(){e=[],t=[],n=[],r=[],a({type:`clear`})},setShips(i,o,s,c){e=[...i],t=o?[...o]:Array(e.length).fill(null),n=s?[...s]:Array(e.length).fill(null),r=c?i.map((e,t)=>c[t]||qs()):e.map(()=>qs()),a({type:`set`})},sort(i,s){let c={name:(e,t)=>{let n=o(s,e.id),r=o(s,t.id);return(n?.name||``).localeCompare(r?.name||``)},manufacturer:(e,t)=>{let n=o(s,e.id),r=o(s,t.id);return(n?.manufacturer||``).localeCompare(r?.manufacturer||``)},size:(e,t)=>{let n=o(s,e.id),r=o(s,t.id);return(n?.dimensions?.length??0)-(r?.dimensions?.length??0)||(n?.dimensions?.beam??0)-(r?.dimensions?.beam??0)||(n?.dimensions?.height??0)-(r?.dimensions?.height??0)},"size-asc":(e,t)=>{let n=o(s,e.id),r=o(s,t.id);return(n?.dimensions?.length??0)-(r?.dimensions?.length??0)||(n?.dimensions?.beam??0)-(r?.dimensions?.beam??0)||(n?.dimensions?.height??0)-(r?.dimensions?.height??0)},"size-desc":(e,t)=>{let n=o(s,e.id),r=o(s,t.id);return(r?.dimensions?.length??0)-(n?.dimensions?.length??0)||(r?.dimensions?.beam??0)-(n?.dimensions?.beam??0)||(r?.dimensions?.height??0)-(n?.dimensions?.height??0)}}[i];if(c){let i=e.map((e,i)=>({id:e,title:t[i],transform:n[i],uid:r[i],oldIndex:i}));i.sort(c);let o=i.map(e=>e.oldIndex);e=i.map(e=>e.id),t=i.map(e=>e.title),n=i.map(e=>e.transform),r=i.map(e=>e.uid),a({type:`reorder`,order:o})}},reorder(i,o){if(i<0||i>=e.length||o<0||o>=e.length)return;let[s]=e.splice(i,1),[c]=t.splice(i,1),[l]=n.splice(i,1),[u]=r.splice(i,1);e.splice(o,0,s),t.splice(o,0,c),n.splice(o,0,l),r.splice(o,0,u),a({type:`reorder`,fromIndex:i,toIndex:o})},onChange(e){i.push(e)}}}function Ys(e){return(e||0)*Math.PI*.5}function Xs(e,t={}){let{gap:n=5,maxRowWidth:r=500,rowGap:i=40,shipFacing:a=0}=t;if(e.length===0)return[];let o=Ys(a),s=[],c=[],l={shipIndices:[],maxLength:0,beams:[],lengths:[]},u=0;for(let t=0;t<e.length;t++){let i=e[t],a=i.beam,o=l.shipIndices.length===0?a:n+a;l.shipIndices.length>0&&u+o>r&&(c.push(l),l={shipIndices:[],maxLength:0,beams:[],lengths:[]},u=0),l.shipIndices.push(t),l.beams.push(a),l.lengths.push(i.length),l.maxLength=Math.max(l.maxLength,i.length),u+=l.shipIndices.length===1?a:n+a}c.push(l);let d=0;for(let e=0;e<c.length;e++){let t=c[e],r=-(t.beams.reduce((e,t)=>e+t,0)+n*(t.beams.length-1))/2;for(let e=0;e<t.shipIndices.length;e++){let i=t.beams[e],a=t.lengths[e];s[t.shipIndices[e]]={x:r+i/2,z:d+a/2,rotationY:o},r+=i+n}e<c.length-1&&(d+=t.maxLength+n+i)}return s}function Zs(e,t={}){let{gap:n=5,maxRowWidth:r=500,rowGap:i=40,shipFacing:a=0,groupKeys:o=[]}=t;if(e.length===0)return[];let s=Ys(a),c=new Map;for(let t=0;t<e.length;t++){let e=o[t]==null?`__i${t}`:o[t];c.has(e)||c.set(e,[]),c.get(e).push(t)}let l=[...c.values()],u=t=>e[t[0]].length,d=t=>e[t[0]].beam;l.sort((e,t)=>u(e)-u(t)||d(e)-d(t)||e[0]-t[0]);let f=Array(e.length),p=0;for(let t=0;t<l.length;t++){let a=l[t],o=[],c=[],u=0;for(let t=0;t<a.length;t++){let i=a[t],s=e[i].beam,l=c.length===0?s:n+s;c.length>0&&u+l>r&&(o.push(c),c=[],u=0),c.push(i),u+=c.length===1?s:n+s}c.length&&o.push(c);for(let r=0;r<o.length;r++){let a=o[r],c=-(a.reduce((t,n)=>t+e[n].beam,0)+n*(a.length-1))/2,u=0;for(let t=0;t<a.length;t++){let r=a[t],i=e[r].beam,o=e[r].length;f[r]={x:c+i/2,z:p+o/2,rotationY:s},c+=i+n,u=Math.max(u,o)}let d=r===o.length-1,m=t===l.length-1;d?m||(p+=u+n+i):p+=u+n}}return f}function Qs(e,t={}){let{gap:n=5,circleSizeMode:r=`spacing`,circleDiameter:i=200,circleFacing:a=`outward`,arc:o=2*Math.PI}=t;if(e.length===0)return[];let s=[],c=e.map(e=>e.beam),l=c.reduce((e,t)=>e+t,0),u=e.length,d;d=r===`diameter`?i/2:(l+n*u)/o;let f;f=r===`spacing`?l+n*u:l;let p=o>=2*Math.PI-1e-9?0:-o/2;for(let t=0;t<u;t++){let i=c[t],l;l=r===`spacing`?(i+n)/f*o:i/f*o;let u=p+l/2,m=Math.sin(u)*d,h=Math.cos(u)*d,g;g=a===`inward`?u:a===`tangent-left`?u-Math.PI/2:a===`tangent-right`?u+Math.PI/2:u+Math.PI;let _=e[t].length,v=m+Math.sin(g)*_/2,y=h+Math.cos(g)*_/2;s.push({x:v,z:y,rotationY:g}),p+=l}return s}function $s(e,t={}){let{gap:n=5,spiralSteepness:r=40,spiralFacing:i=`outward`}=t;if(e.length===0)return[];let a=r/(2*Math.PI),o=e[0].beam,s=Math.max(o/2,1),c=[],l=0;for(let t=0;t<e.length;t++){let r=s+a*l,o=Math.sin(l)*r,u=Math.cos(l)*r,d;if(i===`tangent`)if(t<e.length-1){let i=e[t+1].beam,c=e[t].beam/2+n+i/2,f=l+c/Math.max(r,s),p=s+a*f,m=Math.sin(f)*p,h=Math.cos(f)*p;d=Math.atan2(m-o,h-u)+Math.PI}else if(c.length>0){let e=c[c.length-1];d=Math.atan2(o-e.x,u-e.z)+Math.PI}else d=Math.PI;else d=i===`inward`?Math.atan2(o,u):Math.atan2(o,u)+Math.PI;let f=e[t].length,p=o+Math.sin(d)*f/2,m=u+Math.cos(d)*f/2;if(c.push({x:p,z:m,rotationY:d}),t<e.length-1){let r=e[t+1].beam,i=e[t].beam/2+n+r/2,o=l,c=.01;for(;i>0;){let e=s+a*o,t=Math.sqrt(e*e+a*a)*c;t>=i?(o+=i/t*c,i=0):(o+=c,i-=t)}l=o}}return c}function ec(e,t={}){let{gap:n=5,galaxyArmCount:r=2,galaxyFacing:i=`outward`}=t;if(e.length===0)return[];let a=Math.max(1,Math.min(6,r)),o=2*Math.PI,s=.2,c=[];for(let e=0;e<a;e++)c.push([]);for(let t=0;t<e.length;t++)c[t%a].push({index:t,dim:e[t]});let l=Array(e.length);for(let e=0;e<a;e++){let t=e*o/a,r=0;for(let a=0;a<c[e].length;a++){let{index:o,dim:u}=c[e][a],d=15*Math.exp(s*r),f=r+t,p=Math.sin(f)*d,m=Math.cos(f)*d,h;if(i===`tangent`){let e=15*s*Math.exp(s*r),t=Math.cos(f)*d+Math.sin(f)*e,n=-Math.sin(f)*d+Math.cos(f)*e;h=Math.atan2(t,n)+Math.PI}else h=i===`inward`?Math.atan2(p,m):Math.atan2(p,m)+Math.PI;let g=u.length;if(l[o]={x:p+Math.sin(h)*g/2,z:m+Math.cos(h)*g/2,rotationY:h},a<c[e].length-1){let t=c[e][a+1].dim,i=u.beam/2+n+t.beam/2,o=r,l=.01,d=Math.sqrt(1.04);for(;i>0;){let e=15*Math.exp(s*o)*d*l;e>=i?(o+=i/e*l,i=0):(o+=l,i-=e)}r=o}}}return l}function tc(e,t={}){let{gap:n=5,maxRowWidth:r=500,shipFacing:i=0}=t;if(e.length===0)return[];let a=Ys(i),o=[],s=[],c={shipIndices:[],maxLength:0,beams:[],lengths:[]},l=0;for(let t=0;t<e.length;t++){let i=e[t],a=i.beam,o=c.shipIndices.length===0?a:n+a;c.shipIndices.length>0&&l+o>r&&(s.push(c),c={shipIndices:[],maxLength:0,beams:[],lengths:[]},l=0),c.shipIndices.push(t),c.beams.push(a),c.lengths.push(i.length),c.maxLength=Math.max(c.maxLength,i.length),l+=c.shipIndices.length===1?a:n+a}s.push(c);let u=0;for(let e=0;e<s.length;e++){let t=s[e],r=-(t.beams.reduce((e,t)=>e+t,0)+n*(t.beams.length-1))/2;for(let e=0;e<t.shipIndices.length;e++){let i=t.beams[e],s=t.lengths[e];o[t.shipIndices[e]]={x:r+i/2,z:u+s/2,rotationY:a},r+=i+n}e<s.length-1&&(u+=t.maxLength+n)}return o}function nc(e,t={}){let{gap:n=5,shipFacing:r=0}=t;if(e.length===0)return[];let i=Ys(r),a=[],o=e.reduce((e,t)=>e+t.length,0),s=o/e.length,c=Math.max(s*3,o/Math.ceil(Math.sqrt(e.length))),l=[],u={shipIndices:[],maxBeam:0,beams:[],lengths:[]},d=0;for(let t=0;t<e.length;t++){let r=e[t],i=r.length,a=u.shipIndices.length===0?i:n+i;u.shipIndices.length>0&&d+a>c&&(l.push(u),u={shipIndices:[],maxBeam:0,beams:[],lengths:[]},d=0),u.shipIndices.push(t),u.beams.push(r.beam),u.lengths.push(i),u.maxBeam=Math.max(u.maxBeam,r.beam),d+=u.shipIndices.length===1?i:n+i}l.push(u);let f=0;f=-(l.reduce((e,t)=>e+t.maxBeam,0)+n*(l.length-1))/2;for(let e=0;e<l.length;e++){let t=l[e],r=f+t.maxBeam/2,o=0;for(let e=0;e<t.shipIndices.length;e++){let s=t.lengths[e];a[t.shipIndices[e]]={x:r,z:o+s/2,rotationY:i},o+=s+n}f+=t.maxBeam+n}return a}function rc(e,t={}){let{gap:n=5,shipFacing:r=0,packAspectRatio:i=`16:9`,packCustomAspect:a=1.78}=t;if(e.length===0)return[];let o=Ys(r),s;s=i===`16:9`?16/9:i===`1:1`?1:i===`4:3`?4/3:a||1.78;let c=e.map((e,t)=>({index:t,w:e.beam+n,h:e.length+n,area:(e.beam+n)*(e.length+n)})),l=0;for(let e=0;e<c.length;e++)l+=c[e].area;let u=Math.sqrt(l*s)*1.2,d=u/s*1.2;function f(e,t){let n=[{x:0,y:0,w:e,h:t}],r=Array(c.length),i=!0;for(let e=0;e<c.length;e++){let t=c[e],a=t.w,o=t.h,s=1/0,l=-1,u=0,d=0;for(let e=0;e<n.length;e++){let t=n[e];if(a<=t.w&&o<=t.h){let n=Math.min(t.w-a,t.h-o);n<s&&(s=n,l=e,u=t.x,d=t.y)}}if(l===-1){i=!1;break}r[e]={x:u,y:d};let f=u,p=d,m=a,h=o,g=[];for(let e=0;e<n.length;e++){let t=n[e];if(f>=t.x+t.w||f+m<=t.x||p>=t.y+t.h||p+h<=t.y){g.push(t);continue}f>t.x&&g.push({x:t.x,y:t.y,w:f-t.x,h:t.h}),f+m<t.x+t.w&&g.push({x:f+m,y:t.y,w:t.x+t.w-(f+m),h:t.h}),p>t.y&&g.push({x:t.x,y:t.y,w:t.w,h:p-t.y}),p+h<t.y+t.h&&g.push({x:t.x,y:p+h,w:t.w,h:t.y+t.h-(p+h)})}let _=[];for(let e=0;e<g.length;e++){let t=!1,n=g[e];for(let r=0;r<g.length;r++){if(e===r)continue;let i=g[r];if(n.x>=i.x&&n.y>=i.y&&n.x+n.w<=i.x+i.w&&n.y+n.h<=i.y+i.h){t=!0;break}}t||_.push(n)}n.length=0;for(let e=0;e<_.length;e++)n.push(_[e])}return i?r:null}let p=f(u,d),m=0;for(;!p&&m<10;)u*=1.3,d*=1.3,p=f(u,d),m++;if(!p)return tc(e,{gap:n,maxRowWidth:u,shipFacing:r});let h=1/0,g=1/0,_=-1/0,v=-1/0;for(let e=0;e<c.length;e++){let t=p[e],n=c[e];h=Math.min(h,t.x),g=Math.min(g,t.y),_=Math.max(_,t.x+n.w),v=Math.max(v,t.y+n.h)}let y=(h+_)/2,b=(g+v)/2,x=Array(e.length);for(let t=0;t<c.length;t++){let r=p[t],i=c[t],a=e[i.index],s=r.x+n/2+a.beam/2,l=r.y+n/2+a.length/2;x[i.index]={x:s-y,z:l-b,rotationY:o}}return x}function ic(e,t={}){let{packMode:n=`rows`,packDirection:r=`large-first`}=t;if(e.length===0)return[];let i=e,a=null;if(r===`small-first`){a=[],i=[];for(let t=e.length-1;t>=0;t--)a.push(t),i.push(e[t])}let o;switch(n){case`columns`:o=nc(i,t);break;case`auto`:o=rc(i,t);break;default:o=tc(i,t);break}if(a){let t=Array(e.length);for(let e=0;e<a.length;e++)t[a[e]]=o[e];return t}return o}function ac(e,t={}){let{mode:n=`row`}=t;if(e.length===0)return[];switch(n){case`type-rows`:return Zs(e,t);case`circle`:return Qs(e,t);case`halfcircle`:return Qs(e,{...t,arc:Math.PI});case`spiral`:return $s(e,t);case`galaxy`:return ec(e,t);case`pack`:return ic(e,t);default:return Xs(e,t)}}function oc(e){return{mode:e.get(`layoutMode`),gap:e.get(`gap`),maxRowWidth:e.get(`maxRowWidth`),rowGap:e.get(`rowGap`),shipFacing:e.get(`shipFacing`),circleSizeMode:e.get(`circleSizeMode`),circleDiameter:e.get(`circleDiameter`),circleFacing:e.get(`circleFacing`),spiralSteepness:e.get(`spiralSteepness`),spiralFacing:e.get(`spiralFacing`),galaxyArmCount:e.get(`galaxyArmCount`),galaxyFacing:e.get(`galaxyFacing`),packMode:e.get(`packMode`),packDirection:e.get(`packDirection`),packAspectRatio:e.get(`packAspectRatio`),packCustomAspect:e.get(`packCustomAspect`)}}function sc(e,t,n){return t.get(`layoutMode`)===`manual`?e.map(()=>({x:0,z:0,rotationY:0})):ac(e,{...oc(t),groupKeys:n})}function cc(e,t,n,r){let i=e.getShips();if(i.length===0||t.length===0||r.get(`layoutMode`)===`manual`)return;let a=e.getTransforms(),o=[],s=[],c=[];for(let e=0;e<i.length;e++){if(a[e])continue;o.push(e),c.push(i[e]);let r=t[e],l=n.find(t=>t.id===i[e]);l&&l.dimensions?s.push(l.dimensions):r&&r.userData.actualDimensions?s.push(r.userData.actualDimensions):s.push({length:10,beam:10,height:5})}let l=ac(s,{...oc(r),groupKeys:c}),u=r.get(`verticalAlign`);for(let e=0;e<o.length&&e<l.length;e++){let r=o[e],a=t[r];if(!a)continue;let s=0;if(u===`centered`){let e=n.find(e=>e.id===i[r]),t=e&&e.dimensions||a.userData.actualDimensions;if(t)s=-(t.height/2);else{let e=new ae().setFromObject(a);s=-(e.min.y+e.max.y)/2}}a.position.set(l[e].x,s,l[e].z),a.rotation.y=l[e].rotationY}}function lc(e){let{settings:t,fleet:n,shipGroups:r,getCatalog:i,fleetContainer:a,gizmo:o,editMode:s,selection:c,history:l,rebuildScene:u,confirmAction:d,onLayout:f,shadowManager:p}=e;function m(){cc(n,r,i(),t),p&&p.syncAll(r),f&&f()}let h=t.get(`layoutMode`),g=new Set([`maxRowWidth`,`gap`,`rowGap`,`shipFacing`,`verticalAlign`,`circleSizeMode`,`circleDiameter`,`circleFacing`,`spiralSteepness`,`spiralFacing`,`galaxyArmCount`,`galaxyFacing`,`packMode`,`packDirection`,`packAspectRatio`,`packCustomAspect`]);return t.onChange((e,i)=>{if(e===`_batch`){let e=i;`_reset`in e&&(h=t.get(`layoutMode`)),`layoutMode`in e&&(h=e.layoutMode),Object.keys(e).some(e=>g.has(e)||e===`layoutMode`||e===`_reset`)&&m();return}if((e===`maxRowWidth`||e===`gap`||e===`rowGap`)&&m(),e===`layoutMode`){let e=h;h=i;let f=e===`manual`,p=i===`manual`,g=e!==`manual`,_=i!==`manual`;if(g&&p)if(l.isRestoring())u();else{for(let e=0;e<r.length;e++){let t=r[e];if(!t)continue;let i=t.position,a=t.rotation;n.setTransform(e,{position:{x:i.x,y:i.y,z:i.z},rotation:{x:a.x,y:a.y,z:a.z}})}if(o.detach(),s.getMode()===`edit`){let e=c.getIndices();e.length>0&&o.attachToSelection(e,a)}}else if(f&&_){l.isRestoring()?(o.detach(),u()):(async()=>{if(!await d(`Switch to auto layout? Custom positions will be lost.`)){h=`manual`,t.set(`layoutMode`,`manual`);return}n.clearAllTransforms(),o.detach(),u()})();return}else g&&_?m():u()}e===`_reset`&&(h=t.get(`layoutMode`)),(e===`shipFacing`||e===`verticalAlign`)&&m(),(e===`circleSizeMode`||e===`circleDiameter`||e===`circleFacing`)&&m(),(e===`spiralSteepness`||e===`spiralFacing`)&&m(),(e===`galaxyArmCount`||e===`galaxyFacing`)&&m(),(e===`packMode`||e===`packDirection`||e===`packAspectRatio`||e===`packCustomAspect`)&&m()}),{relayoutFleet:m}}var uc=class{constructor(e=4){this.pool=e,this.queue=[],this.workers=[],this.workersResolve=[],this.workerStatus=0,this.workerCreator=null}_initWorker(e){if(!this.workers[e]){let t=this.workerCreator();t.addEventListener(`message`,this._onMessage.bind(this,e)),this.workers[e]=t}}_getIdleWorker(){for(let e=0;e<this.pool;e++)if(!(this.workerStatus&1<<e))return e;return-1}_onMessage(e,t){let n=this.workersResolve[e];if(n&&n(t),this.queue.length){let{resolve:t,msg:n,transfer:r}=this.queue.shift();this.workersResolve[e]=t,this.workers[e].postMessage(n,r)}else this.workerStatus^=1<<e}setWorkerCreator(e){this.workerCreator=e}setWorkerLimit(e){this.pool=e}postMessage(e,t){return new Promise(n=>{let r=this._getIdleWorker();r===-1?this.queue.push({resolve:n,msg:e,transfer:t}):(this._initWorker(r),this.workerStatus|=1<<r,this.workersResolve[r]=n,this.workers[r].postMessage(e,t))})}dispose(){this.workers.forEach(e=>e.terminate()),this.workersResolve.length=0,this.workers.length=0,this.queue.length=0,this.workerStatus=0}},dc=1000054e3,fc=1000054001,pc=1000054004,mc=1000054005,hc=1000066e3,gc=1000066004,_c=class{constructor(e,t,n,r){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+t,n),this._littleEndian=r,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian)+2**32*this._dataView.getUint32(this._offset+4,this._littleEndian);return this._offset+=8,e}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let t=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,t}_skip(e){return this._offset+=e,this}_scan(e,t=0){let n=this._offset,r=0;for(;this._dataView.getUint8(this._offset)!==t&&r<e;)r++,this._offset++;return r<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+n,r)}};new Uint8Array([0]);var vc=[171,75,84,88,32,50,48,187,13,10,26,10];function yc(e){return new TextDecoder().decode(e)}function bc(e){let t=new Uint8Array(e.buffer,e.byteOffset,vc.length);if(t[0]!==vc[0]||t[1]!==vc[1]||t[2]!==vc[2]||t[3]!==vc[3]||t[4]!==vc[4]||t[5]!==vc[5]||t[6]!==vc[6]||t[7]!==vc[7]||t[8]!==vc[8]||t[9]!==vc[9]||t[10]!==vc[10]||t[11]!==vc[11])throw Error(`Missing KTX 2.0 identifier.`);let n={vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null},r=17*Uint32Array.BYTES_PER_ELEMENT,i=new _c(e,vc.length,r,!0);n.vkFormat=i._nextUint32(),n.typeSize=i._nextUint32(),n.pixelWidth=i._nextUint32(),n.pixelHeight=i._nextUint32(),n.pixelDepth=i._nextUint32(),n.layerCount=i._nextUint32(),n.faceCount=i._nextUint32(),n.levelCount=i._nextUint32(),n.supercompressionScheme=i._nextUint32();let a=i._nextUint32(),o=i._nextUint32(),s=i._nextUint32(),c=i._nextUint32(),l=i._nextUint64(),u=i._nextUint64(),d=3*Math.max(n.levelCount,1)*8,f=new _c(e,vc.length+r,d,!0);for(let t=0,r=Math.max(n.levelCount,1);t<r;t++)n.levels.push({levelData:new Uint8Array(e.buffer,e.byteOffset+f._nextUint64(),f._nextUint64()),uncompressedByteLength:f._nextUint64()});let p=new _c(e,a,o,!0);p._skip(4);let m=p._nextUint16(),h=p._nextUint16(),g=p._nextUint16(),_=p._nextUint16(),v={vendorId:m,descriptorType:h,versionNumber:g,colorModel:p._nextUint8(),colorPrimaries:p._nextUint8(),transferFunction:p._nextUint8(),flags:p._nextUint8(),texelBlockDimension:[p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8()],bytesPlane:[p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8()],samples:[]},y=(_/4-6)/4;for(let e=0;e<y;e++){let t={bitOffset:p._nextUint16(),bitLength:p._nextUint8(),channelType:p._nextUint8(),samplePosition:[p._nextUint8(),p._nextUint8(),p._nextUint8(),p._nextUint8()],sampleLower:-1/0,sampleUpper:1/0};64&t.channelType?(t.sampleLower=p._nextInt32(),t.sampleUpper=p._nextInt32()):(t.sampleLower=p._nextUint32(),t.sampleUpper=p._nextUint32()),v.samples[e]=t}n.dataFormatDescriptor.length=0,n.dataFormatDescriptor.push(v);let b=new _c(e,s,c,!0);for(;b._offset<c;){let e=b._nextUint32(),t=b._scan(e),r=yc(t);if(n.keyValue[r]=b._nextUint8Array(e-t.byteLength-1),r.match(/^ktx/i)){let e=yc(n.keyValue[r]);n.keyValue[r]=e.substring(0,e.lastIndexOf(`\0`))}b._skip(e%4?4-e%4:0)}if(u<=0)return n;let x=new _c(e,l,u,!0),S=x._nextUint16(),C=x._nextUint16(),w=x._nextUint32(),T=x._nextUint32(),E=x._nextUint32(),D=x._nextUint32(),O=[];for(let e=0,t=Math.max(n.levelCount,1);e<t;e++)O.push({imageFlags:x._nextUint32(),rgbSliceByteOffset:x._nextUint32(),rgbSliceByteLength:x._nextUint32(),alphaSliceByteOffset:x._nextUint32(),alphaSliceByteLength:x._nextUint32()});let k=l+x._offset,ee=k+w,A=ee+T,j=A+E;return n.globalData={endpointCount:S,selectorCount:C,imageDescs:O,endpointsData:new Uint8Array(e.buffer,e.byteOffset+k,w),selectorsData:new Uint8Array(e.buffer,e.byteOffset+ee,T),tablesData:new Uint8Array(e.buffer,e.byteOffset+A,E),extendedData:new Uint8Array(e.buffer,e.byteOffset+j,D)},n}var xc,Sc,Cc,wc={env:{emscripten_notify_memory_growth:function(e){Cc=new Uint8Array(Sc.exports.memory.buffer)}}},Tc=class{init(){return xc||(xc=typeof fetch<`u`?fetch(`data:application/wasm;base64,`+Ec).then(e=>e.arrayBuffer()).then(e=>WebAssembly.instantiate(e,wc)).then(this._init):WebAssembly.instantiate(Buffer.from(Ec,`base64`),wc).then(this._init),xc)}_init(e){Sc=e.instance,wc.env.emscripten_notify_memory_growth(0)}decode(e,t=0){if(!Sc)throw Error(`ZSTDDecoder: Await .init() before decoding.`);let n=e.byteLength,r=Sc.exports.malloc(n);Cc.set(e,r),t||=Number(Sc.exports.ZSTD_findDecompressedSize(r,n));let i=Sc.exports.malloc(t),a=Sc.exports.ZSTD_decompress(i,t,r,n),o=Cc.slice(i,i+a);return Sc.exports.free(r),Sc.exports.free(i),o}},Ec=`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IAMNACAEQQNxBEADQCACRQ0FIAAgAkF/aiICaiIDIAEgAmotAAA6AAAgA0EDcQ0ACwsgAkEDTQ0AA0AgACACQXxqIgJqIAEgAmooAgA2AgAgAkEDSw0ACwsgAkUNAgNAIAAgAkF/aiICaiABIAJqLQAAOgAAIAINAAsMAgsgAkEDTQ0AIAIhBANAIAMgASgCADYCACABQQRqIQEgA0EEaiEDIARBfGoiBEEDSw0ACyACQQNxIQILIAJFDQADQCADIAEtAAA6AAAgA0EBaiEDIAFBAWohASACQX9qIgINAAsLIAAL8wICAn8BfgJAIAJFDQAgACACaiIDQX9qIAE6AAAgACABOgAAIAJBA0kNACADQX5qIAE6AAAgACABOgABIANBfWogAToAACAAIAE6AAIgAkEHSQ0AIANBfGogAToAACAAIAE6AAMgAkEJSQ0AIABBACAAa0EDcSIEaiIDIAFB/wFxQYGChAhsIgE2AgAgAyACIARrQXxxIgRqIgJBfGogATYCACAEQQlJDQAgAyABNgIIIAMgATYCBCACQXhqIAE2AgAgAkF0aiABNgIAIARBGUkNACADIAE2AhggAyABNgIUIAMgATYCECADIAE2AgwgAkFwaiABNgIAIAJBbGogATYCACACQWhqIAE2AgAgAkFkaiABNgIAIAQgA0EEcUEYciIEayICQSBJDQAgAa0iBUIghiAFhCEFIAMgBGohAQNAIAEgBTcDGCABIAU3AxAgASAFNwMIIAEgBTcDACABQSBqIQEgAkFgaiICQR9LDQALCyAACy8BAn8gACgCBCAAKAIAQQJ0aiICLQACIQMgACACLwEAIAEgAi0AAxAIajYCACADCy8BAn8gACgCBCAAKAIAQQJ0aiICLQACIQMgACACLwEAIAEgAi0AAxAFajYCACADCx8AIAAgASACKAIEEAg2AgAgARAEGiAAIAJBCGo2AgQLCAAgAGdBH3MLugUBDX8jAEEQayIKJAACfyAEQQNNBEAgCkEANgIMIApBDGogAyAEEAsaIAAgASACIApBDGpBBBAVIgBBbCAAEAMbIAAgACAESxsMAQsgAEEAIAEoAgBBAXRBAmoQECENQVQgAygAACIGQQ9xIgBBCksNABogAiAAQQVqNgIAIAMgBGoiAkF8aiEMIAJBeWohDiACQXtqIRAgAEEGaiELQQQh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ASIDNgLE4AEgACgCvOABIQQgACABNgK84AEgACABIAJqNgK44AEgACABIAQgA2tqNgLA4AELpgEBAX8gACAAKALs4QEQFjYCyOABIABCADcD+OABIABCADcDuOABIABBwOABakIANwMAIABBqNAAaiIBQYyAgOAANgIAIABBADYCmOIBIABCADcDiOEBIABCAzcDgOEBIABBrNABakHgEikCADcCACAAQbTQAWpB6BIoAgA2AgAgACABNgIMIAAgAEGYIGo2AgggACAAQaAwajYCBCAAIABBEGo2AgALYQEBf0G4fyEDAkAgAUEDSQ0AIAIgABAhIgFBA3YiADYCCCACIAFBAXE2AgQgAiABQQF2QQNxIgM2AgACQCADQX9qIgFBAksNAAJAIAFBAWsOAgEAAgtBbA8LIAAhAwsgAwsMACAAIAEgAkEAEC4LiAQCA38CfiADEBYhBCAAQQBBKBAQIQAgBCACSwRAIAQPCyABRQRAQX8PCwJAAkAgA0EBRg0AIAEoAAAiBkGo6r5pRg0AQXYhAyAGQXBxQdDUtMIBRw0BQQghAyACQQhJDQEgAEEAQSgQECEAIAEoAAQhASAAQQE2AhQgACABrTcDAEEADwsgASACIAMQLyIDIAJLDQAgACADNgIYQXIhAyABIARqIgVBf2otAAAiAkEIcQ0AIAJBIHEiBkUEQEFwIQMgBS0AACIFQacBSw0BIAVBB3GtQgEgBUEDdkEKaq2GIgdCA4h+IAd8IQggBEEBaiEECyACQQZ2IQMgAkECdiEFAkAgAkEDcUF/aiICQQJLBEBBACECDAELAkACQAJAIAJBAWsOAgECAAsgASAEai0AACECIARBAWohBAwCCyABIARqLwAAIQIgBEECaiEEDAELIAEgBGooAAAhAiAEQQRqIQQLIAVBAXEhBQJ+AkACQAJAIANBf2oiA0ECTQRAIANBAWsOAgIDAQtCfyAGRQ0DGiABIARqMQAADAMLIAEgBGovAACtQoACfAwCCyABIARqKAAArQwBCyABIARqKQAACyEHIAAgBTYCICAAIAI2AhwgACAHNwMAQQAhAyAAQQA2AhQgACAHIAggBhsiBzcDCCAAIAdCgIAIIAdCgIAIVBs+AhALIAMLWwEBf0G4fyEDIAIQFiICIAFNBH8gACACakF/ai0AACIAQQNxQQJ0QaAeaigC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C0Egak8NAQsgByAHKQNoNwMQIAcgBykDYDcDCCAEIA0gB0EIaiAHQdwAaiAPIA4gESAQEB4hCwwBCyACIARqIQggBCAKEAcgAkERTwRAIARBEGohAgNAIAIgCkEQaiIKEAcgAkEQaiICIAhJDQALCyAIIAlrIQIgByATNgJcIAkgCCAOa0sEQCAJIAggEWtLBEBBbCELDAILIBAgAiAOayICaiIKIANqIBBNBEAgCCAKIAMQDxoMAgsgCCAKQQAgAmsQDyEIIAcgAiADaiIDNgJkIAggAmshCCAOIQILIAlBEE8EQCADIAhqIQMDQCAIIAIQByACQRBqIQIgCEEQaiIIIANJDQALDAELAkAgCUEHTQRAIAggAi0AADoAACAIIAItAAE6AAEgCCACLQACOgACIAggAi0AAzoAAyAIQQRqIAIgCUECdCIDQcAeaigCAGoiAhAXIAIgA0HgHmooAgBrIQIgBygCZCEDDAELIAggAhAMCyADQQlJDQAgAyAIaiEDIAhBCGoiCCACQQhqIgJrQQ9MBEADQCAIIAIQDCACQQhqIQIgCEEIaiIIIANJDQAMAgALAAsDQCAIIAIQByACQRBqIQIgCEEQaiIIIANJDQALCyAHQRhqEAQaIAsgDCALEAMiAhshDCAEIAQgC2ogAhshBCAFQX9qIgUNAAsgDBADDQFBbCEMIAdBGGoQBEECSQ0BQQAhCANAIAhBA0cEQCAAIAhBAnQiAmpBrNABaiACIAdqKAJENgIAIAhBAWohCAwBCwsgBygCXCEIC0G6fyEMIA8gCGsiACANIARrSw0AIAQEfyAEIAggABALIABqBUEACyABayEMCyAHQfAAaiQAIAwLkRcCFn8FfiMAQdABayIHJAAgByAAKALw4QEiCDYCvAEgASACaiESIAggACgCgOIBaiETAkACQCAFRQRAIAEhAwwBCyAAKALE4AEhESAAKALA4AEhFSAAKAK84AEhDyAAQQE2AozhAUEAIQgDQCAIQQNHBEAgByAIQQJ0IgJqIAAgAmpBrNABaigCADYCVCAIQQFqIQgMAQsLIAcgETYCZCAHIA82AmAgByABIA9rNgJoQWwhECAHQShqIAMgBBAGEAMNASAFQQQgBUEESBshFyAHQTxqIAdBKGogACgCABATIAdBxABqIAdBKGogACgCCBATIAdBzABqIAdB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IAdB0AFqJAAgEAslACAAQgA3AgAgAEEAOwEIIABBADoACyAAIAE2AgwgACACOgAKC7QFAQN/IwBBMGsiBCQAIABB/wFqIgVBfWohBgJAIAMvAQIEQCAEQRhqIAEgAhAGIgIQAw0BIARBEGogBEEYaiADEBwgBEEIaiAEQRhqIAMQHCAAIQMDQAJAIARBGGoQBCADIAZPckUEQCADIARBEGogBEEYahASOgAAIAMgBEEIaiAEQRhqEBI6AAEgBEEYahAERQ0BIANBAmohAwsgBUF+aiEFAn8DQEG6fyECIAMiASAFSw0FIAEgBEEQaiAEQRhqEBI6AAAgAUEBaiEDIARBGGoQBEEDRgRAQQIhAiAEQQhqDAILIAMgBUsNBSABIARBCGogBEEYahASOgABIAFBAmohA0EDIQIgBEEYahAEQQNHDQALIARBEGoLIQUgAyAFIARBGGoQEjoAACABIAJqIABrIQIMAwsgAyAEQRBqIARBGGoQEjoAAiADIARBCGogBEEYahASOgADIANBBGohAwwAAAsACyAEQRhqIAEgAhAGIgIQAw0AIARBEGogBEEYaiADEBwgBEEIaiAEQRhqIAMQHCAAIQMDQAJAIARBGGoQBCADIAZPckUEQCADIARBEGogBEEYahAROgAAIAMgBEEIaiAEQRhqEBE6AAEgBEEYahAERQ0BIANBAmohAwsgBUF+aiEFAn8DQEG6fyECIAMiASAFSw0EIAEgBEEQaiAEQRhqEBE6AAAgAUEBaiEDIARBGGoQBEEDRgRAQQIhAiAEQQhqDAILIAMgBUsNBCABIARBCGogBEEYahAROgABIAFBAmohA0EDIQIgBEEYahAEQQNHDQALIARBEGoLIQUgAyAFIARBGGoQEToAACABIAJqIABrIQIMAgsgAyAEQRBqIARBGGoQEToAAiADIARBCGogBEEYahAROgADIANBBGohAwwAAAsACyAEQTBqJAAgAgtpAQF/An8CQAJAIAJBB00NACABKAAAQbfIwuF+Rw0AIAAgASgABDYCmOIBQWIgAEEQaiABIAIQPiIDEAMNAhogAEKBgICAEDcDiOEBIAAgASADaiACIANrECoMAQsgACABIAIQKgtBAAsLrQMBBn8jAEGAAWsiAyQAQWIhCAJAIAJBCUkNACAAQZjQAGogAUEIaiIEIAJBeGogAEGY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wOABCwutAgIEfwF+IwBBQGoiBCQAAkACQCACQQhJDQAgASgAAEFwcUHQ1LTCAUcNACABIAIQIiEBIABCADcDCCAAQQA2AgQgACABNgIADAELIARBGGogASACEC0iAxADBEAgACADEBoMAQsgAwRAIABBuH8QGgwBCyACIAQoAjAiA2shAiABIANqIQMDQAJAIAAgAyACIARBCGoQLCIFEAMEfyAFBSACIAVBA2oiBU8NAUG4fwsQGgwCCyAGQQFqIQYgAiAFayECIAMgBWohAyAEKAIMRQ0ACyAEKAI4BEAgAkEDTQRAIABBuH8QGgwCCyADQQRqIQMLIAQoAighAiAEKQMYIQcgAEEANgIEIAAgAyABazYCACAAIAIgBmytIAcgB0J/URs3AwgLIARBQGskAAslAQF/IwBBEGsiAiQAIAIgACABEFEgAigCACEAIAJBEGokACAAC30BBH8jAEGQBGsiBCQAIARB/wE2AggCQCAEQRBqIARBCGogBEEMaiABIAIQFSIGEAMEQCAGIQUMAQtBVCEFIAQoAgwiB0EGSw0AIAMgBEEQaiAEKAIIIAcQQSIFEAMNACAAIAEgBmogAiAGayADEDwhBQsgBEGQBGokACAFC4cBAgJ/An5BABAWIQMCQANAIAEgA08EQAJAIAAoAABBcHFB0NS0wgFGBEAgACABECIiAhADRQ0BQn4PCyAAIAEQVSIEQn1WDQMgBCAFfCIFIARUIQJCfiEEIAINAyAAIAEQUiICEAMNAwsgASACayEBIAAgAmohAAwBCwtCfiAFIAEbIQQLIAQLPwIBfwF+IwBBMGsiAiQAAn5CfiACQQhqIAAgARAtDQAaQgAgAigCHEEBRg0AGiACKQMICyEDIAJBMGokACADC40BAQJ/IwBBMGsiASQAAkAgAEUNACAAKAKI4gENACABIABB/OEBaigCADYCKCABIAApAvThATcDICAAEDAgACgCqOIBIQIgASABKAIoNgIYIAEgASkDIDcDECACIAFBEGoQGyAAQQA2AqjiASABIAEoAig2AgggASABKQMgNwMAIAAgARAbCyABQTBqJAALKgECfyMAQRBrIgAkACAAQQA2AgggAEIANwMAIAAQWCEBIABBEGokACABC4cBAQN/IwBBEGsiAiQAAkAgACgCAEUgACgCBEVzDQAgAiAAKAIINgIIIAIgACkCADcDAAJ/IAIoAgAiAQRAIAIoAghBqOMJIAERBQAMAQtBqOMJECgLIgFFDQAgASAAKQIANwL04QEgAUH84QFqIAAoAgg2AgAgARBZIAEhAwsgAkEQaiQAIAMLywEBAn8jAEEgayIBJAAgAEGBgIDAADYCtOIBIABBADYCiOIBIABBADYC7OEBIABCADcDkOIBIABBADYCpOMJIABBADYC3OIBIABCADcCzOIBIABBADYCvOIBIABBADYCxOABIABCADcCnOIBIABBpOIBakIANwIAIABBrOIBakEANgIAIAFCADcCECABQgA3AhggASABKQMYNwMIIAEgASkDEDcDACABKAIIQQh2QQFxIQIgAEEANgLg4gEgACACNgKM4gEgAUEgaiQAC3YBA38jAEEwayIBJAAgAARAIAEgAEHE0AFqIgIoAgA2AiggASAAKQK80AE3AyAgACgCACEDIAEgAigCADYCGCABIAApArzQATcDECADIAFBEGoQGyABIAEoAig2AgggASABKQMgNwMAIAAgARAbCyABQTBqJAALzAEBAX8gACABKAK00AE2ApjiASAAIAEoAgQiAjYCwOABIAAgAjYCvOABIAAgAiABKAIIaiICNgK44AEgACACNgLE4AEgASgCuNABBEAgAEKBgICAEDcDiOEBIAAgAUGk0ABqNgIMIAAgAUGUIGo2AgggACABQZwwajYCBCAAIAFBDGo2AgAgAEGs0AFqIAFBqNABaigCADYCACAAQbDQAWogAUGs0AFqKAIANgIAIABBtNABaiABQbDQAWooAgA2AgAPCyAAQgA3A4jhAQs7ACACRQRAQbp/DwsgBEUEQEFsDwsgAiAEEGAEQCAAIAEgAiADIAQgBRBhDwsgACABIAIgAyAEIAUQZQtGAQF/IwBBEGsiBSQAIAVBCGogBBAOAn8gBS0ACQRAIAAgASACIAMgBBAyDAELIAAgASACIAMgBBA0CyEAIAVBEGokACAACzQAIAAgAyAEIAUQNiIFEAMEQCAFDwsgBSAESQR/IAEgAiADIAVqIAQgBWsgABA1BUG4fwsLRgEBfyMAQRBrIgUkACAFQQhqIAQQDgJ/IAUtAAkEQCAAIAEgAiADIAQQYgwBCyAAIAEgAiADIAQQNQshACAFQRBqJAAgAAtZAQF/QQ8hAiABIABJBEAgAUEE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`,Dc=`display-p3`,Oc=`display-p3-linear`;({...Ot.spaces[Ke]});var kc=new WeakMap,Ac=0,jc,Mc=class e extends ce{constructor(e){super(e),this.transcoderPath=``,this.transcoderBinary=null,this.transcoderPending=null,this.workerPool=new uc,this.workerSourceURL=``,this.workerConfig=null,typeof MSC_TRANSCODER<`u`&&console.warn(`THREE.KTX2Loader: Please update to latest "basis_transcoder". "msc_basis_transcoder" is no longer supported in three.js r125+.`)}setTranscoderPath(e){return this.transcoderPath=e,this}setWorkerLimit(e){return this.workerPool.setWorkerLimit(e),this}async detectSupportAsync(e){return console.warn(`KTX2Loader: "detectSupportAsync()" has been deprecated. Use "detectSupport()" and "await renderer.init();" when creating the renderer.`),await e.init(),this.detectSupport(e)}detectSupport(e){return e.isWebGPURenderer===!0?this.workerConfig={astcSupported:e.hasFeature(`texture-compression-astc`),astcHDRSupported:!1,etc1Supported:e.hasFeature(`texture-compression-etc1`),etc2Supported:e.hasFeature(`texture-compression-etc2`),dxtSupported:e.hasFeature(`texture-compression-s3tc`),bptcSupported:e.hasFeature(`texture-compression-bc`),pvrtcSupported:e.hasFeature(`texture-compression-pvrtc`)}:(this.workerConfig={astcSupported:e.extensions.has(`WEBGL_compressed_texture_astc`),astcHDRSupported:e.extensions.has(`WEBGL_compressed_texture_astc`)&&e.extensions.get(`WEBGL_compressed_texture_astc`).getSupportedProfiles().includes(`hdr`),etc1Supported:e.extensions.has(`WEBGL_compressed_texture_etc1`),etc2Supported:e.extensions.has(`WEBGL_compressed_texture_etc`),dxtSupported:e.extensions.has(`WEBGL_compressed_texture_s3tc`),bptcSupported:e.extensions.has(`EXT_texture_compression_bptc`),pvrtcSupported:e.extensions.has(`WEBGL_compressed_texture_pvrtc`)||e.extensions.has(`WEBKIT_WEBGL_compressed_texture_pvrtc`)},typeof navigator<`u`&&navigator.platform!==void 0&&navigator.userAgent!==void 0&&navigator.platform.indexOf(`Linux`)>=0&&navigator.userAgent.indexOf(`Firefox`)>=0&&this.workerConfig.astcSupported&&this.workerConfig.etc2Supported&&this.workerConfig.bptcSupported&&this.workerConfig.dxtSupported&&(this.workerConfig.astcSupported=!1,this.workerConfig.etc2Supported=!1)),this}init(){if(!this.transcoderPending){let t=new Qe(this.manager);t.setPath(this.transcoderPath),t.setWithCredentials(this.withCredentials);let n=t.loadAsync(`basis_transcoder.js`),r=new Qe(this.manager);r.setPath(this.transcoderPath),r.setResponseType(`arraybuffer`),r.setWithCredentials(this.withCredentials);let i=r.loadAsync(`basis_transcoder.wasm`);this.transcoderPending=Promise.all([n,i]).then(([t,n])=>{let r=e.BasisWorker.toString(),i=[`/* constants */`,`let _EngineFormat = `+JSON.stringify(e.EngineFormat),`let _EngineType = `+JSON.stringify(e.EngineType),`let _TranscoderFormat = `+JSON.stringify(e.TranscoderFormat),`let _BasisFormat = `+JSON.stringify(e.BasisFormat),`/* basis_transcoder.js */`,t,`/* worker */`,r.substring(r.indexOf(`{`)+1,r.lastIndexOf(`}`))].join(`
`);this.workerSourceURL=URL.createObjectURL(new Blob([i])),this.transcoderBinary=n,this.workerPool.setWorkerCreator(()=>{let e=new Worker(this.workerSourceURL),t=this.transcoderBinary.slice(0);return e.postMessage({type:`init`,config:this.workerConfig,transcoderBinary:t},[t]),e})}),Ac>0&&console.warn(`THREE.KTX2Loader: Multiple active KTX2 loaders may cause performance issues. Use a single KTX2Loader instance, or call .dispose() on old instances.`),Ac++}return this.transcoderPending}load(e,t,n,r){if(this.workerConfig===null)throw Error("THREE.KTX2Loader: Missing initialization with `.detectSupport( renderer )`.");let i=new Qe(this.manager);i.setPath(this.path),i.setCrossOrigin(this.crossOrigin),i.setWithCredentials(this.withCredentials),i.setRequestHeader(this.requestHeader),i.setResponseType(`arraybuffer`),i.load(e,e=>{this.parse(e,t,r)},n,r)}parse(e,t,n){if(this.workerConfig===null)throw Error("THREE.KTX2Loader: Missing initialization with `.detectSupport( renderer )`.");if(kc.has(e))return kc.get(e).promise.then(t).catch(n);this._createTexture(e).then(e=>t?t(e):null).catch(n)}_createTextureFrom(e,t){let{type:n,error:r,data:{faces:i,width:a,height:o,format:s,type:c,dfdFlags:l}}=e;if(n===`error`)return Promise.reject(r);let u;if(t.faceCount===6)u=new We(i,s,c);else{let e=i[0].mipmaps;u=t.layerCount>1?new ht(e,a,o,t.layerCount,s,c):new Mt(e,a,o,s,c)}return u.minFilter=i[0].mipmaps.length===1?E:_t,u.magFilter=E,u.generateMipmaps=!1,u.needsUpdate=!0,u.colorSpace=Lc(t),u.premultiplyAlpha=!!(l&1),u}async _createTexture(e,t={}){let n=bc(new Uint8Array(e)),r=n.vkFormat===1000066e3&&n.dataFormatDescriptor[0].colorModel===167;if(!(n.vkFormat===0||r&&!this.workerConfig.astcHDRSupported))return Ic(n);let i=t,a=this.init().then(()=>this.workerPool.postMessage({type:`transcode`,buffer:e,taskConfig:i},[e])).then(e=>this._createTextureFrom(e.data,n));return kc.set(e,{promise:a}),a}dispose(){this.workerPool.dispose(),this.workerSourceURL&&URL.revokeObjectURL(this.workerSourceURL),Ac--}};Mc.BasisFormat={ETC1S:0,UASTC:1,UASTC_HDR:2},Mc.TranscoderFormat={ETC1:0,ETC2:1,BC1:2,BC3:3,BC4:4,BC5:5,BC7_M6_OPAQUE_ONLY:6,BC7_M5:7,PVRTC1_4_RGB:8,PVRTC1_4_RGBA:9,ASTC_4x4:10,ATC_RGB:11,ATC_RGBA_INTERPOLATED_ALPHA:12,RGBA32:13,RGB565:14,BGR565:15,RGBA4444:16,BC6H:22,RGB_HALF:24,RGBA_HALF:25},Mc.EngineFormat={RGBAFormat:Ge,RGBA_ASTC_4x4_Format:Se,RGB_BPTC_UNSIGNED_Format:Rt,RGBA_BPTC_Format:oe,RGBA_ETC2_EAC_Format:de,RGBA_PVRTC_4BPPV1_Format:un,RGBA_S3TC_DXT5_Format:te,RGB_ETC1_Format:ue,RGB_ETC2_Format:Fe,RGB_PVRTC_4BPPV1_Format:ze,RGBA_S3TC_DXT1_Format:C},Mc.EngineType={UnsignedByteType:H,HalfFloatType:ye,FloatType:Ct},Mc.BasisWorker=function(){let e,t,n,r=_EngineFormat,i=_EngineType,a=_TranscoderFormat,o=_BasisFormat;self.addEventListener(`message`,function(n){let r=n.data;switch(r.type){case`init`:e=r.config,s(r.transcoderBinary);break;case`transcode`:t.then(()=>{try{let{faces:e,buffers:t,width:n,height:i,hasAlpha:a,format:o,type:s,dfdFlags:l}=c(r.buffer);self.postMessage({type:`transcode`,id:r.id,data:{faces:e,width:n,height:i,hasAlpha:a,format:o,type:s,dfdFlags:l}},t)}catch(e){console.error(e),self.postMessage({type:`error`,id:r.id,error:e.message})}});break}});function s(e){t=new Promise(t=>{n={wasmBinary:e,onRuntimeInitialized:t},BASIS(n)}).then(()=>{n.initializeBasis(),n.KTX2File===void 0&&console.warn(`THREE.KTX2Loader: Please update Basis Universal transcoder.`)})}function c(e){let t=new n.KTX2File(new Uint8Array(e));function r(){t.close(),t.delete()}if(!t.isValid())throw r(),Error(`THREE.KTX2Loader:	Invalid or unsupported .ktx2 file`);let a;if(t.isUASTC())a=o.UASTC;else if(t.isETC1S())a=o.ETC1S;else if(t.isHDR())a=o.UASTC_HDR;else throw Error(`THREE.KTX2Loader: Unknown Basis encoding`);let s=t.getWidth(),c=t.getHeight(),l=t.getLayers()||1,u=t.getLevels(),f=t.getFaces(),m=t.getHasAlpha(),h=t.getDFDFlags(),{transcoderFormat:g,engineFormat:_,engineType:v}=d(a,s,c,m);if(!s||!c||!u)throw r(),Error(`THREE.KTX2Loader:	Invalid texture`);if(!t.startTranscoding())throw r(),Error(`THREE.KTX2Loader: .startTranscoding failed`);let y=[],b=[];for(let e=0;e<f;e++){let n=[];for(let a=0;a<u;a++){let o=[],s,c;for(let n=0;n<l;n++){let l=t.getImageLevelInfo(a,n,e);e===0&&a===0&&n===0&&(l.origWidth%4!=0||l.origHeight%4!=0)&&console.warn(`THREE.KTX2Loader: ETC1S and UASTC textures should use multiple-of-four dimensions.`),u>1?(s=l.origWidth,c=l.origHeight):(s=l.width,c=l.height);let d=new Uint8Array(t.getImageTranscodedSizeInBytes(a,n,0,g)),f=t.transcodeImage(d,a,n,e,g,0,-1,-1);if(v===i.HalfFloatType&&(d=new Uint16Array(d.buffer,d.byteOffset,d.byteLength/Uint16Array.BYTES_PER_ELEMENT)),!f)throw r(),Error(`THREE.KTX2Loader: .transcodeImage failed.`);o.push(d)}let d=p(o);n.push({data:d,width:s,height:c}),b.push(d.buffer)}y.push({mipmaps:n,width:s,height:c,format:_,type:v})}return r(),{faces:y,buffers:b,width:s,height:c,hasAlpha:m,dfdFlags:h,format:_,type:v}}let l=[{if:`astcSupported`,basisFormat:[o.UASTC],transcoderFormat:[a.ASTC_4x4,a.ASTC_4x4],engineFormat:[r.RGBA_ASTC_4x4_Format,r.RGBA_ASTC_4x4_Format],engineType:[i.UnsignedByteType],priorityETC1S:1/0,priorityUASTC:1,needsPowerOfTwo:!1},{if:`bptcSupported`,basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.BC7_M5,a.BC7_M5],engineFormat:[r.RGBA_BPTC_Format,r.RGBA_BPTC_Format],engineType:[i.UnsignedByteType],priorityETC1S:3,priorityUASTC:2,needsPowerOfTwo:!1},{if:`dxtSupported`,basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.BC1,a.BC3],engineFormat:[r.RGBA_S3TC_DXT1_Format,r.RGBA_S3TC_DXT5_Format],engineType:[i.UnsignedByteType],priorityETC1S:4,priorityUASTC:5,needsPowerOfTwo:!1},{if:`etc2Supported`,basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.ETC1,a.ETC2],engineFormat:[r.RGB_ETC2_Format,r.RGBA_ETC2_EAC_Format],engineType:[i.UnsignedByteType],priorityETC1S:1,priorityUASTC:3,needsPowerOfTwo:!1},{if:`etc1Supported`,basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.ETC1],engineFormat:[r.RGB_ETC1_Format],engineType:[i.UnsignedByteType],priorityETC1S:2,priorityUASTC:4,needsPowerOfTwo:!1},{if:`pvrtcSupported`,basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.PVRTC1_4_RGB,a.PVRTC1_4_RGBA],engineFormat:[r.RGB_PVRTC_4BPPV1_Format,r.RGBA_PVRTC_4BPPV1_Format],engineType:[i.UnsignedByteType],priorityETC1S:5,priorityUASTC:6,needsPowerOfTwo:!0},{if:`bptcSupported`,basisFormat:[o.UASTC_HDR],transcoderFormat:[a.BC6H],engineFormat:[r.RGB_BPTC_UNSIGNED_Format],engineType:[i.HalfFloatType],priorityHDR:1,needsPowerOfTwo:!1},{basisFormat:[o.ETC1S,o.UASTC],transcoderFormat:[a.RGBA32,a.RGBA32],engineFormat:[r.RGBAFormat,r.RGBAFormat],engineType:[i.UnsignedByteType,i.UnsignedByteType],priorityETC1S:100,priorityUASTC:100,needsPowerOfTwo:!1},{basisFormat:[o.UASTC_HDR],transcoderFormat:[a.RGBA_HALF],engineFormat:[r.RGBAFormat],engineType:[i.HalfFloatType],priorityHDR:100,needsPowerOfTwo:!1}],u={[o.ETC1S]:l.filter(e=>e.basisFormat.includes(o.ETC1S)).sort((e,t)=>e.priorityETC1S-t.priorityETC1S),[o.UASTC]:l.filter(e=>e.basisFormat.includes(o.UASTC)).sort((e,t)=>e.priorityUASTC-t.priorityUASTC),[o.UASTC_HDR]:l.filter(e=>e.basisFormat.includes(o.UASTC_HDR)).sort((e,t)=>e.priorityHDR-t.priorityHDR)};function d(t,n,r,i){let a=u[t];for(let o=0;o<a.length;o++){let s=a[o];if(!(s.if&&!e[s.if])&&s.basisFormat.includes(t)&&!(i&&s.transcoderFormat.length<2)&&!(s.needsPowerOfTwo&&!(f(n)&&f(r))))return{transcoderFormat:s.transcoderFormat[+!!i],engineFormat:s.engineFormat[+!!i],engineType:s.engineType[0]}}throw Error(`THREE.KTX2Loader: Failed to identify transcoding target.`)}function f(e){return e<=2||(e&e-1)==0&&e!==0}function p(e){if(e.length===1)return e[0];let t=0;for(let n=0;n<e.length;n++){let r=e[n];t+=r.byteLength}let n=new Uint8Array(t),r=0;for(let t=0;t<e.length;t++){let i=e[t];n.set(i,r),r+=i.byteLength}return n}};var Nc=new Set([Ge,Me,it,jt]),Pc={109:Ge,103:it,100:jt,97:Ge,83:it,76:jt,91:Ge,43:Ge,37:Ge,22:it,16:it,15:jt,9:jt,123:Me,122:Me,152:de,148:Fe,153:Nt,154:lt,155:Xt,156:on,[hc]:Se,158:Se,157:Se,[gc]:pe,166:pe,165:pe,134:C,133:C,132:De,131:De,138:te,137:te,140:Zt,139:st,142:He,141:dt,146:oe,145:oe,[mc]:un,[fc]:un,[pc]:B,[dc]:B},Fc={109:Ct,103:Ct,100:Ct,97:ye,83:ye,76:ye,91:ge,43:H,37:H,22:H,16:H,15:H,9:H,123:Ce,122:k,152:H,148:H,153:H,154:H,155:H,156:H,[hc]:ye,158:H,157:H,[gc]:ye,166:H,165:H,134:H,133:H,132:H,131:H,138:H,137:H,140:H,139:H,142:H,141:H,146:H,145:H,[mc]:H,[fc]:H,[pc]:H,[dc]:H};async function Ic(e){let{vkFormat:t}=e;if(Pc[t]===void 0)throw Error(`THREE.KTX2Loader: Unsupported vkFormat: `+t);Fc[t]===void 0&&console.warn(`THREE.KTX2Loader: Missing ".type" for vkFormat: `+t);let n;e.supercompressionScheme===2&&(jc||=new Promise(async e=>{let t=new Tc;await t.init(),e(t)}),n=await jc);let r=[];for(let i=0;i<e.levels.length;i++){let a=Math.max(1,e.pixelWidth>>i),o=Math.max(1,e.pixelHeight>>i),s=e.pixelDepth?Math.max(1,e.pixelDepth>>i):0,c=e.levels[i],l;if(e.supercompressionScheme===0)l=c.levelData;else if(e.supercompressionScheme===2)l=n.decode(c.levelData,c.uncompressedByteLength);else throw Error(`THREE.KTX2Loader: Unsupported supercompressionScheme.`);let u;u=Fc[t]===1015?new Float32Array(l.buffer,l.byteOffset,l.byteLength/Float32Array.BYTES_PER_ELEMENT):Fc[t]===1016||Fc[t]===1012?new Uint16Array(l.buffer,l.byteOffset,l.byteLength/Uint16Array.BYTES_PER_ELEMENT):Fc[t]===35902||Fc[t]===35899?new Uint32Array(l.buffer,l.byteOffset,l.byteLength/Uint32Array.BYTES_PER_ELEMENT):l,r.push({data:u,width:a,height:o,depth:s})}let i=e.levelCount===0||r.length>1,a;if(Nc.has(Pc[t]))a=e.pixelDepth===0?new L(r[0].data,e.pixelWidth,e.pixelHeight):new _e(r[0].data,e.pixelWidth,e.pixelHeight,e.pixelDepth),a.minFilter=i?Ve:Pt,a.magFilter=Pt,a.generateMipmaps=e.levelCount===0;else{if(e.pixelDepth>0)throw Error(`THREE.KTX2Loader: Unsupported pixelDepth.`);a=new Mt(r,e.pixelWidth,e.pixelHeight),a.minFilter=i?_t:E,a.magFilter=E}return a.mipmaps=r,a.type=Fc[t],a.format=Pc[t],a.colorSpace=Lc(e),a.needsUpdate=!0,Promise.resolve(a)}function Lc(e){let t=e.dataFormatDescriptor[0];return t.colorPrimaries===1?t.transferFunction===2?Ke:be:t.colorPrimaries===10?t.transferFunction===2?Dc:Oc:(t.colorPrimaries===0||console.warn(`THREE.KTX2Loader: Unsupported color primaries, "${t.colorPrimaries}"`),``)}var Rc=[`position`,`normal`,`color`],zc=[`position`,`normal`,`uv`,`uv1`,`tangent`,`color`];function Bc(e){return Object.keys(e.attributes).sort().map(t=>`${t}:${e.attributes[t].itemSize}`).join(`,`)+(e.index?`|i`:``)}function Vc(e){if(!e)return!1;for(let t of Object.values(e))if(t&&t.isTexture)return!0;return!1}function Hc(e,t){if(!Vc(t))return;let n=e.getAttribute(`position`);if(!n)return;let r=n.count,i=!!e.getAttribute(`uv`);i||e.setAttribute(`uv`,new S(new Uint16Array(r*2),2,!0)),!e.getAttribute(`uv1`)&&!i&&e.setAttribute(`uv1`,e.getAttribute(`uv`))}function Uc(e){e&&e.traverse(e=>{if(!e.isMesh||!e.geometry)return;let t=Array.isArray(e.material)?e.material:[e.material];for(let n of t)if(Vc(n)){Hc(e.geometry,n);break}})}function Wc(e,t){let n=e.getAttribute(t);if(!n||n.isInterleavedBufferAttribute||!(n.array instanceof Float32Array)||n.itemSize!==3&&n.itemSize!==4)return;let r=n.count,i=n.array,a=n.itemSize,o=new Int16Array(r*4);for(let e=0;e<r;e++){let t=e*a,n=e*4;o[n]=Math.round(Math.max(-1,Math.min(1,i[t]))*32767),o[n+1]=Math.round(Math.max(-1,Math.min(1,i[t+1]))*32767),o[n+2]=Math.round(Math.max(-1,Math.min(1,i[t+2]))*32767),a===4&&(o[n+3]=Math.round(Math.max(-1,Math.min(1,i[t+3]))*32767))}e.setAttribute(t,new S(o,4,!0))}function Gc(e){Wc(e,`normal`),Wc(e,`tangent`);let t=e.index,n=e.getAttribute(`position`);t&&n&&t.array instanceof Uint32Array&&n.count<=65535&&e.setIndex(new S(new Uint16Array(t.array),1))}function Kc(e,t){let n=new Ae;for(let r of t)e.attributes[r]&&n.setAttribute(r,e.attributes[r].clone());return e.index&&n.setIndex(e.index.clone()),n}function qc(e,t){if(!t||!t.length)return;let n=new Set;for(let e of t)for(let t of e.tracks){let e=t.name.lastIndexOf(`.`);e<0||n.add(t.name.slice(0,e))}n.size!==0&&e.traverse(e=>{!e.name||!n.has(e.name)||e.traverse(e=>{e.isMesh&&(e.userData.noMerge=!0)})})}function Jc(e,t){if(!e||!e.length)return[];let n=t?.heroAnimations;if(!Array.isArray(n)||n.length===0)return[];let r=new Set(n.map(e=>e.clip).filter(Boolean));return r.size===0?[]:e.filter(e=>r.has(e.name))}function Yc(e){return!(!e.isMesh||e.isSkinnedMesh||e.morphTargetInfluences&&e.morphTargetInfluences.length||e.userData?.noMerge||!e.visible||Array.isArray(e.material)||e.material&&e.material.transparent)}function Xc(e,t){e.updateWorldMatrix(!0,!0);let n=[];if(e.traverse(e=>{Yc(e)&&n.push(e)}),n.length<2)return{mergedCount:0,originalCount:n.length,drawCallsAfter:n.length};let r=new Le().copy(e.matrixWorld).invert(),i=new Map,a=new Le;for(let e of n){a.multiplyMatrices(r,e.matrixWorld);let t=Kc(e.geometry,Rc);t.applyMatrix4(a);let n=Bc(t);i.has(n)||i.set(n,[]),i.get(n).push({geo:t,mesh:e})}let o=[];for(let e of i.values()){if(e.length===1){Hc(e[0].geo,t),Gc(e[0].geo);let n=new U(e[0].geo,t);o.push(n);continue}let n=gn(e.map(e=>e.geo),!1);if(!n){for(let n of e)Hc(n.geo,t),Gc(n.geo),o.push(new U(n.geo,t));continue}Hc(n,t),Gc(n),n.computeBoundingBox(),n.computeBoundingSphere(),o.push(new U(n,t))}let s=[];for(let e of n)e.parent&&e.parent.remove(e),s.push(e.geometry);for(let e of s)e.dispose();for(let t of o)t.matrixAutoUpdate=!1,t.updateMatrix(),e.add(t);return{mergedCount:o.length,originalCount:n.length,drawCallsAfter:o.length}}function Zc(e){let t=new Set;if(!e||!e.length)return t;for(let n of e)for(let e of n.tracks){let n=e.name.lastIndexOf(`.`);n<0||t.add(e.name.slice(0,n))}return t}function Qc(e){return!(!e.isMesh||e.isSkinnedMesh||e.morphTargetInfluences&&e.morphTargetInfluences.length||!e.visible||Array.isArray(e.material)||e.material&&e.material.transparent)}function $c(e,t=null){e.updateWorldMatrix(!0,!0);let n={mergedCount:0,originalCount:0,drawCallsAfter:0},r=t&&t.size>0,i=e=>{let a=[],o=[],s=n=>{if(r&&n!==e&&n.name&&t.has(n.name)){o.push(n);return}n!==e&&Qc(n)&&a.push(n);for(let e of n.children.slice())s(e)};if(s(e),a.length>0){let t=new Le().copy(e.matrixWorld).invert(),r=new Le,i=new Map;for(let e of a){r.multiplyMatrices(t,e.matrixWorld);let n=Kc(e.geometry,zc);n.applyMatrix4(r);let a=e.material.uuid+`|`+Bc(n);i.has(a)||i.set(a,{material:e.material,list:[]}),i.get(a).list.push(n)}let o=[];for(let{material:e,list:t}of i.values()){if(t.length===1){Hc(t[0],e),Gc(t[0]),o.push(new U(t[0],e));continue}let n=gn(t,!1);if(!n){for(let n of t)Hc(n,e),Gc(n),o.push(new U(n,e));continue}Hc(n,e),Gc(n),n.computeBoundingBox(),n.computeBoundingSphere(),n.userData.__exactBounds=!0,o.push(new U(n,e))}for(let e of a)e.parent&&e.parent.remove(e),e.geometry.dispose();for(let t of o)t.matrixAutoUpdate=!1,t.updateMatrix(),e.add(t);n.originalCount+=a.length,n.mergedCount+=o.length,n.drawCallsAfter+=o.length}for(let e of o)i(e)};return i(e),n}var el=2,tl=[],nl=new Map,rl=0,il=0;function al(){if(tl.length<el){let e=new Worker(new URL(`/app/g3/geometry-merge-worker-DdBB7kFM.js`,``+import.meta.url),{type:`module`});return e.onmessage=e=>{let{id:t,groups:n,error:r}=e.data,i=nl.get(t);i&&(nl.delete(t),r?i.reject(Error(r)):i.resolve(n))},e.onerror=e=>console.warn(`geometry-merge-worker error:`,e.message),tl.push(e),e}let e=tl[rl%tl.length];return rl++,e}function ol(e,t){let n=++il,r=al();return new Promise((i,a)=>{nl.set(n,{resolve:i,reject:a}),r.postMessage({id:n,groups:e},t)})}function sl(e=6,{now:t=()=>performance.now(),yieldFn:n=()=>new Promise(e=>setTimeout(e,0))}={}){let r=t();return async function(){t()-r<e||(await n(),r=t())}}function cl(e){return zc.filter(t=>e.attributes[t]).sort().map(t=>{let n=e.attributes[t];return`${t}:${n.itemSize}:${n.array.constructor.name}:${+!!n.normalized}`}).join(`,`)+(e.index?`|i`:``)}function ll(e){for(let t of zc){let n=e.attributes[t];if(n&&n.isInterleavedBufferAttribute)return!0}return!1}async function ul(e,t=null){if(typeof Worker>`u`)return $c(e,t);e.updateWorldMatrix(!0,!0);let n=t&&t.size>0,r=!1,i=[],a=[],o=new Le,s=new Le,c=e=>{let l=i.length;i.push({node:e}),o.copy(e.matrixWorld).invert();let u=[],d=i=>{if(n&&i!==e&&i.name&&t.has(i.name)){u.push(i);return}i!==e&&Qc(i)&&(ll(i.geometry)&&(r=!0),s.multiplyMatrices(o,i.matrixWorld),a.push({boundaryIdx:l,mesh:i,material:i.material,sig:i.material.uuid+`|`+cl(i.geometry),matrix:new Float32Array(s.elements)}));for(let e of i.children.slice())d(e)};d(e);for(let e of u)c(e)};if(c(e),r||a.length===0)return $c(e,t);let l=new Map,u=[],d=[],f=new Set([`position`,`normal`,`tangent`]),p=new Set([`uv`,`uv1`,`color`]),m=e=>e.slice(),h=sl(6),g=!1,_=0;for(let e of a){await h();let t=e.boundaryIdx+`|`+e.sig,n=l.get(t);n||(n={gid:_++,boundaryIdx:e.boundaryIdx,material:e.material,entries:[]},l.set(t,n),u.push({gid:n.gid,entries:[]}));let r=e.mesh.geometry,i={};for(let e of zc){let t=r.attributes[e];if(!t)continue;if((f.has(e)||p.has(e))&&(t.normalized||!(t.array instanceof Float32Array))){g=!0,`${e}${t.array.constructor.name}`,t.normalized;break}let n=m(t.array);i[e]={array:n,itemSize:t.itemSize,normalized:!!t.normalized},d.push(n.buffer)}if(g)break;let a=null;r.index&&(a=m(r.index.array),d.push(a.buffer));let o={matrix:e.matrix,attrs:i,index:a};d.push(e.matrix.buffer),u[n.gid].entries.push(o)}if(g)return $c(e,t);let v;try{v=await ol(u,d)}catch(n){return console.warn(`geometry-merge-worker failed, using sync merge:`,n.message),$c(e,t)}let y=new Map;for(let e of l.values())y.set(e.gid,e);let b={mergedCount:0,originalCount:a.length,drawCallsAfter:0},x=[];for(let e of v){await h();let t=y.get(e.gid);if(!t)continue;let n=i[t.boundaryIdx].node,r=new Ae;for(let t in e.attrs){let n=e.attrs[t];r.setAttribute(t,new S(n.array,n.itemSize,!!n.normalized))}if(e.index){let t=e.index instanceof Uint32Array?cn:Qt;r.setIndex(new t(e.index,1))}r.boundingBox=new ae(new j().fromArray(e.bbox.min),new j().fromArray(e.bbox.max)),r.boundingSphere=new Te(new j().fromArray(e.sphere.center),e.sphere.radius),r.userData.__exactBounds=!0,Hc(r,t.material);let a=new U(r,t.material);a.matrixAutoUpdate=!1,a.updateMatrix(),x.push({boundary:n,mesh:a}),b.mergedCount++,b.drawCallsAfter++}if(!n&&x.length>1)x[0].boundary.add(x[0].mesh),e.userData.__deferredMergeMeshes=x.slice(1);else for(let e of x)e.boundary.add(e.mesh);for(let e of a)e.mesh.parent&&e.mesh.parent.remove(e.mesh),e.mesh.geometry.dispose();return b}function dl(e){let t=new Set;for(let n of e||[])for(let e of n.tracks||[]){let n=e.name.lastIndexOf(`.`);n>0&&t.add(e.name.slice(0,n))}return t}function fl(e,t=new Set,n=new Set){let r=0;return(function i(a){if(a.children.length>0)for(let e of a.children.slice())i(e);a!==e&&(a.children.length>0||a.isMesh||a.isLine||a.isPoints||a.isSprite||a.isBone||a.isLOD||a.isLight||a.isCamera||a.name&&t.has(a.name)||n.has(a)||(a.parent.remove(a),r++))})(e),r}var pl=new Map;function ml(e,t){return e?(e.userData||={},e.userData.__protoKey||(e.userData.__protoKey=t),e):null}function hl(e,t){if(!e||!t||pl.has(e))return;let n=new Set;t.traverse(t=>{t.geometry&&(ml(t.geometry,e),n.add(t.geometry));let r=Array.isArray(t.material)?t.material:t.material?[t.material]:[];for(let t of r)if(t){ml(t,e),n.add(t);for(let r of Object.values(t))r&&r.isTexture&&(ml(r,e),n.add(r))}}),pl.set(e,{res:n,clones:0})}function gl(e,t){let n=pl.get(t);return n&&e&&(e.userData.__protoClone=t,n.clones++),e}function _l(e){!e||!e.traverse||e.traverse(e=>{let t=e.userData&&e.userData.__protoClone;if(!t)return;e.userData.__protoClone=null;let n=pl.get(t);n&&--n.clones<=0&&(n.clones=0,bl(n))})}function vl(e){let t=pl.get(e);t&&t.clones===0&&(bl(t),pl.delete(e))}function yl(){for(let e of pl.values())bl(e);pl.clear()}function bl(e){for(let t of e.res)try{t.dispose()}catch{}}function xl(e,t,{multiplier:n=1,hysteresis:r=.1}={}){let i=n,a=100*i;return t?{best:0,mid:Math.max(10*e*i,a),lod2:Math.max(4*e*i,20*i),lod3:Math.max(7*e*i,50*i),lod4:Math.max(30*e*i,1e3*i),lod5:Math.max(60*e*i,2e3*i),hysteresis:r}:{lod0:0,lod1:Math.max(10*e*i,a),mid:Math.max(20*e*i,a*2),lod2:Math.max(4*e*i,20*i),lod3:Math.max(7*e*i,50*i),lod4:Math.max(30*e*i,1e3*i),lod5:Math.max(60*e*i,2e3*i),hysteresis:r}}function Sl(e,t){try{let n=new DataView(e);if(n.getUint32(0,!0)!==1179937895)return e;let r=n.getUint32(12,!0);if(n.getUint32(16,!0)!==1313821514)return e;let i=new TextDecoder().decode(new Uint8Array(e,20,r)),a=JSON.parse(i);if(!a.nodes||!a.nodes.length)return e;let o=[];for(let e=0;e<a.nodes.length;e++){let t=[{idx:e,ancestors:new Set([e])}];for(;t.length;){let{idx:e,ancestors:n}=t.pop(),r=a.nodes[e];if(!r.children)continue;let i=[];for(let s of r.children){if(n.has(s)){o.push({parent:e,child:s,parentName:a.nodes[e]?.name,childName:a.nodes[s]?.name});continue}i.push(s),t.push({idx:s,ancestors:new Set([...n,s])})}i.length!==r.children.length&&(r.children=i)}}let s=[];if(a.meshes)for(let e=0;e<a.nodes.length;e++){let t=a.nodes[e];if(t.skin===void 0||t.mesh===void 0)continue;let n=a.meshes[t.mesh];!n||!n.primitives||n.primitives.some(e=>e.attributes?.JOINTS_0!==void 0||e.extensions?.KHR_draco_mesh_compression?.attributes?.JOINTS_0!==void 0)||(s.push({node:e,nodeName:t.name,skin:t.skin}),delete t.skin)}if(!o.length&&!s.length)return e;let c=new Set,l=o.filter(e=>{let t=`${e.parent}->${e.child}`;return c.has(t)?!1:(c.add(t),!0)});l.length&&console.warn(`[glb-cycle] Stripped ${l.length} cyclic edge(s) from ${t}:`,l.map(e=>`${e.parent}(${e.parentName})->${e.child}(${e.childName})`).join(`; `)),s.length&&console.warn(`[glb-stale-skin] Stripped ${s.length} stale skin ref(s) from ${t}:`,s.map(e=>`node ${e.node}(${e.nodeName})->skin ${e.skin}`).join(`; `));let u=JSON.stringify(a),d=new TextEncoder().encode(u),f=(4-d.length%4)%4,p=d.length+f,m=20+r,h=new Uint8Array(e,m),g=20+p+h.length,_=new ArrayBuffer(g),v=new DataView(_),y=new Uint8Array(_);v.setUint32(0,1179937895,!0),v.setUint32(4,2,!0),v.setUint32(8,g,!0),v.setUint32(12,p,!0),v.setUint32(16,1313821514,!0),y.set(d,20);for(let e=0;e<f;e++)y[20+d.length+e]=32;return y.set(h,20+p),_}catch(n){return console.warn(`[glb-cycle] check failed for ${t}: ${n.message} -- handing original buffer to loader`),e}}async function Cl(e){let t=await fetch(Wn(e));if(!t.ok)throw Error(`HTTP ${t.status} for ${e}`);return Gn(await t.arrayBuffer())}async function wl(e,{textured:t=!1,record:n=null,now:r=()=>performance.now()}={}){let i=r(),a=await fetch(Wn(e));if(!a.ok)throw Error(`HTTP ${a.status} for ${e}`);let o=await a.arrayBuffer();n&&n(e,`fetch`,r()-i,{textured:t,bytes:o.byteLength});let s=r(),c=await Gn(o);return n&&n(e,`decrypt`,r()-s,{textured:t}),Sl(c,e)}var Tl=1500;function El(e,t){return e?1:Number.isFinite(t)&&t>0?t:4}function Dl(e){return e?1:2}function Ol({enabled:e=!1,now:t=()=>performance.now()}={}){let n=[],r=[],i=null;function a(){e&&(i??(i=t(),n.length=0,r.length=0))}function o(t,r,i,a){if(!e||!t)return;let o=t.replace(/^.*\/models\//,``).replace(/\?.*$/,``);n.push({url:o,stage:r,ms:Math.round(i*100)/100,...a||{}})}function s(n){e&&r.push({t:Math.round(t()-(i??t())),...n})}function c(){return n.slice()}function l(){return r.slice()}function u(){n.length=0,r.length=0,i=null}function d(){let e={};for(let t of n){let n=t.stage+(t.textured?`:tex`:``);e[n]=e[n]||{count:0,total:0,max:0},e[n].count++,e[n].total+=t.ms,t.ms>e[n].max&&(e[n].max=t.ms)}for(let t in e)e[t].avg=Math.round(e[t].total/e[t].count*100)/100,e[t].total=Math.round(e[t].total),e[t].max=Math.round(e[t].max);let r=i==null?0:Math.round(t()-i);return console.log(`[load] wave wall-clock:`,r,`ms`),console.table(e),e}return{markWaveStart:a,record:o,sampleQueue:s,timings:c,queueSamples:l,reset:u,summary:d}}function kl({isMobile:e=!1,getConfiguredConcurrency:t=()=>void 0,mobileLoadDelayMs:n=100,instrumentation:r=null,now:i=()=>performance.now(),delay:a=e=>new Promise(t=>setTimeout(t,e))}={}){let o=0,s=0,c=0,l=[],u=[];function d(){return{activeUntex:o,activeTex:s,queueLenUntex:l.length,queueLenTex:u.length}}function f(){p(l,!1),p(u,!0)}function p(c,l){for(;c.length>0;){let u=l?Dl(e):El(e,t());if((l?s:o)>=u)break;for(let e=c.length-1;e>=0;e--)c[e].isCancelled&&c[e].isCancelled()&&c.splice(e,1)[0].resolve(null);if(c.length===0)break;let p=0;for(let e=1;e<c.length;e++){let t=c[e],n=c[p];(t.priority<n.priority||t.priority===n.priority&&t.seq<n.seq)&&(p=e)}l?s++:o++;let m=c.splice(p,1)[0],{url:h,resolve:g,reject:_,enqueuedAt:v}=m;r?.record(h,`queueWait`,i()-v,{textured:l}),r?.sampleQueue(d());let y=i();m.run(h,!1).then(async t=>{g(t),r?.record(h,`jobTotal`,i()-y,{textured:l}),e&&await a(n)}).catch(async e=>{let t=h+(h.includes(`?`)?`&`:`?`)+`_r=1`;try{await a(Tl),g(await m.run(t,!0))}catch(t){let n=e?.message||String(e),r=e?.stack?`\n[orig stack]\n${e.stack}`:``,i=t?.message||String(t),a=t?.stack?`\n[retry stack]\n${t.stack}`:``;_(Error(`Model load failed for ${h}: ${i} (original: ${n})${r}${a}`))}}).finally(()=>{l?s--:o--,r?.sampleQueue(d()),f()})}}function m(e,{textured:t=!1,isCancelled:n=null,run:a,priority:o=0}={}){r?.markWaveStart();let s=t?u:l;return new Promise((r,l)=>{s.push({url:e,resolve:r,reject:l,isCancelled:n,enqueuedAt:i(),textured:t,run:a,priority:o,seq:c++}),f()})}return{enqueue:m,drain:f,stats:d}}var Al=e({MATERIAL_PRESETS:()=>Cn,applyPaint:()=>Ln,buildMaterial:()=>xn,clearPaintedCache:()=>Iu,createPlaceholder:()=>Pu,getPlaceholderMaterial:()=>Mu,initTexturedLoader:()=>Rl,loadAllLod0:()=>md,loadModel:()=>Fu,loadShip:()=>Zu,meshBoundsAnimated:()=>Wu,refreshLODs:()=>Cd,sanitizeSkeletons:()=>Yu,setBackendRef:()=>_d,setConcurrency:()=>Sd,setOnMutate:()=>vd,setOnSceneChanged:()=>yd,setRendererRef:()=>gd,setSettingsRef:()=>hd,setTextureMax:()=>xd,updateLazyLOD:()=>fd});function jl(e){e.traverse(e=>{if(!e.isMesh||!e.material)return;let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)if(e)for(let t of Object.values(e))!t||!t.isTexture||t.mipmaps&&t.mipmaps.length>1&&t.minFilter===1006&&(t.minFilter=_t,t.anisotropy=4)})}async function Ml(e,t,n,r){await Gl(),Sn(e),mn(e),pn(e),jl(e);let i=Jc(r,t),a=n?.get(`materialPreset`);a&&a!=="default"?(qc(e,i),Xc(e,Pn(e,n))):(In(e),await ul(e,Zc(i)));let o=new Set((e.userData.__deferredMergeMeshes||[]).map(e=>e.boundary));fl(e,dl(r),o),Uc(e)}var Nl=new vn;Nl.setDecoderPath(`/draco/`),new bn().setDRACOLoader(Nl);var Pl=new Mc;Pl.setTranscoderPath(`/basis/`);var Fl=0;function Il(e){let t=Fl,n=e&&e.mipmaps;if(!t||!n||n.length<2)return e;let r=0;for(;n.length>1&&Math.max(n[0].width,n[0].height)>t;)n.shift(),r++;return r&&e.image&&(e.image.width=n[0].width,e.image.height=n[0].height),e}{let e=Pl.load.bind(Pl);Pl.load=(t,n,r,i)=>e(t,e=>n(Il(e)),r,i)}var Ll=new bn;Ll.setDRACOLoader(Nl),Ll.setKTX2Loader(Pl);function Rl(e){Pl.detectSupport(e)}var zl=new Map,Bl=new Map,Vl=/iPhone|iPad|iPod|Android/i.test(typeof navigator<`u`?navigator.userAgent:``)?6:1/0;function Hl(e,t,n){for(e.set(t,n),hl(t,n&&n.isObject3D?n:n&&n.scene);e.size>Vl;){let t=e.keys().next().value;e.delete(t),vl(t)}}function Ul(e,t){let n=e.get(t);return n!==void 0&&Vl!==1/0&&(e.delete(t),e.set(t,n)),n}function Wl(){return performance.now()}var Gl=()=>new Promise(e=>setTimeout(e,0)),Kl=Ol({enabled:!1}),ql=null,Jl=null,Yl=null,Xl=null,Zl=null,Ql=null,$l=new Set;function eu(){Jl&&Jl()}async function tu(e){let t=Ql;!t||!Xl||!Zl||await t.prepareModel(e,Xl,Zl)}var nu=[],ru=!1;function iu(){ru=!1;let e=nu.shift();if(e)try{e()}catch(e){console.warn(`LOD attach failed:`,e)}nu.length>0&&(ru=!0,typeof requestAnimationFrame<`u`?requestAnimationFrame(iu):setTimeout(iu,16))}function au(e){nu.push(e),ru||(ru=!0,typeof requestAnimationFrame<`u`?requestAnimationFrame(iu):setTimeout(iu,16))}function ou(e){return new Promise(t=>au(()=>{try{e()}finally{t()}}))}function su(e){let t=e.add.bind(e),n=e.remove.bind(e);if(e.add=function(...e){return eu(),t(...e)},e.remove=function(...e){return eu(),n(...e)},e.addLevel){let t=e.addLevel.bind(e);e.addLevel=function(...e){return eu(),t(...e)}}return e}function cu(e,t){return xl(e,t,{multiplier:ql?.get(`perfLODMultiplier`)??1,hysteresis:ql?.get(`perfLODHysteresis`)??.1})}var lu=null,uu=null;function du(){return lu||uu?uu||Promise.resolve(lu):(uu=(async()=>{try{let e=await Vn(Hn(`data/lod-manifest.json?v=0.50.0`));lu=e.ok?await e.json():{ships:{}}}catch(e){console.warn(`lod-manifest fetch failed:`,e.message),lu={ships:{}}}return Rn(lu.dataVersion),lu})(),uu)}typeof fetch<`u`&&du();function fu(e){return!!(lu&&lu.ships&&lu.ships[e])}function pu(e,t,n){let r=lu?.ships?.[e];if(!r)return null;let i=n&&n!=="default"?r.liveries?.[n]?.[String(t)]:r[String(t)];return i?typeof i==`string`?{stem:`lod${t}`,ext:i}:ql?.get(`useMaterialSystem`)===!0&&i.materials?{stem:`lod${t}`,ext:i.materials}:i.vertex?{stem:`lod${t}_vertex`,ext:i.vertex}:i.materials?{stem:`lod${t}`,ext:i.materials}:null:null}function mu(e,t,n){let r=n&&n!=="default"?`${n}/`:``,i=pu(e,t,n);return Hn(i?`models/${e}/${r}${i.stem}.${i.ext}?v=${zn()}`:`models/${e}/${r}lod${t}.glb?v=${zn()}`)}function hu(e,t,n){return!!pu(e,t,n)}var gu=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent),_u=kl({isMobile:gu,getConfiguredConcurrency:()=>ql?.get(`perfConcurrentLoads`),instrumentation:Kl});function vu(e,t,n=0){return zl.has(e)?t&&t()?Promise.resolve(null):Promise.resolve(gl(Ul(zl,e).clone(),e)):_u.enqueue(e,{textured:!1,isCancelled:t,priority:n,run:async(t,n)=>{let r=await Du(t,!1);if(Hl(zl,e,r.scene),n)return gl(r.scene.clone(),e);let i=Wl(),a=gl(r.scene.clone(),e);return Kl.record(e,`clone`,Wl()-i,{textured:!1}),a}})}var yu=4,bu=[],xu=new Map,Su=0,Cu=0;function wu(){if(bu.length<yu){let e=new Worker(new URL(`/app/g3/gltf-parse-worker-gjOwhd-i.js`,``+import.meta.url),{type:`module`});return e.onmessage=e=>{let{id:t,meshes:n,error:r}=e.data,i=xu.get(t);i&&(xu.delete(t),r?i.reject(Error(r)):i.resolve(n))},e.onerror=e=>console.warn(`gltf-parse-worker error:`,e.message),bu.push(e),e}let e=bu[Su%bu.length];return Su++,e}function Tu(e){let t=++Cu,n=wu();return new Promise((r,i)=>{xu.set(t,{resolve:r,reject:i}),n.postMessage({id:t,buffer:e},[e])})}function Eu(e){let t=new gt,n=new At;for(let r of e){let e=new Ae;if(e.setAttribute(`position`,new S(r.positions,3)),r.normals&&e.setAttribute(`normal`,new S(r.normals,3)),r.uvs&&e.setAttribute(`uv`,new S(r.uvs,2)),r.indices){let t=r.indices instanceof Uint32Array?cn:Qt;e.setIndex(new t(r.indices,1))}let i=new U(e,n);i.applyMatrix4(new Le().fromArray(r.worldMatrix)),t.add(i)}return t}async function Du(e,t=!1){let n=await wl(e,{textured:t,record:Kl.record});if(!t){let t=Wl(),r=await Tu(n);Kl.record(e,`parse`,Wl()-t,{textured:!1,meshes:r.length});let i=Wl(),a=Eu(r);return Kl.record(e,`build`,Wl()-i,{textured:!1}),{scene:a,animations:[]}}await Gl();let r=Wl();return new Promise((t,i)=>{Ll.parse(n,``,n=>{Kl.record(e,`parse`,Wl()-r,{textured:!0}),t(n)},i)})}function Ou(e,t,n=0){if(Bl.has(e)){if(t&&t())return Promise.resolve(null);let n=Ul(Bl,e);return Promise.resolve({scene:gl(hn(n.scene),e),animations:n.animations})}return _u.enqueue(e,{textured:!0,isCancelled:t,priority:n,run:async(t,n)=>{let r=await Du(t,!0);Hl(Bl,e,{scene:r.scene,animations:r.animations}),await Gl();let i=Wl(),a;try{a=gl(hn(r.scene),e)}catch(t){throw t.message=`[SkeletonUtils.clone${n?`-retry`:``}] ${t.message} (url=${e})`,t}return n||Kl.record(e,`clone`,Wl()-i,{textured:!0}),{scene:a,animations:r.animations}}})}async function ku(e,t){let n=e;if(Bl.has(n)){if(t&&t())return null;let e=Ul(Bl,n);return{scene:gl(hn(e.scene),n),animations:e.animations}}Kl.markWaveStart();let r=Wl(),i=e.split(`?`)[0].replace(/[^/]+$/,``),a=e.includes(`?`)?`?`+e.split(`?`)[1]:``,o=await Cl(e),s=JSON.parse(new TextDecoder().decode(o)),c=[],l=async e=>{if(!e||!e.uri||e.uri.startsWith(`data:`))return;let t=e.uri,n=await Cl(i+t+a),r=e.mimeType||(t.endsWith(`.png`)?`image/png`:t.endsWith(`.jpg`)||t.endsWith(`.jpeg`)?`image/jpeg`:t.endsWith(`.ktx2`)?`image/ktx2`:`application/octet-stream`),o=new Blob([n],{type:r}),s=URL.createObjectURL(o);c.push(s),e.uri=s};if(await Promise.all([...(s.buffers||[]).map(l),...(s.images||[]).map(l)]),t&&t())return c.forEach(URL.revokeObjectURL),null;Kl.record(e,`fetch+decrypt`,Wl()-r,{textured:!0,split:!0}),await Gl();let u=Wl(),d=await new Promise((e,t)=>{Ll.parse(JSON.stringify(s),``,e,t)});return Kl.record(e,`parse`,Wl()-u,{textured:!0}),c.forEach(URL.revokeObjectURL),Hl(Bl,n,{scene:d.scene,animations:d.animations}),{scene:gl(hn(d.scene),n),animations:d.animations}}function Au(e,t,n=0){return/\.gltf(\?|$)/.test(e)?ku(e,t):Ou(e,t,n)}var ju=null;function Mu(){return ju||=new pt({color:4491468,transparent:!0,opacity:.3,depthWrite:!1}),ju}var Nu={length:10,beam:10,height:5};function Pu(e){let t=e||Nu,n=t.beam??Nu.beam,r=t.height??Nu.height,i=new U(new z(n,r,t.length??Nu.length),Mu());return i.position.y=r/2,i.userData.isPlaceholder=!0,i}function Fu(e,t,n=0){return vu(e,t,n)}function Iu(){fn(),zl.clear(),Bl.clear(),yl()}var Lu=u;function Ru(e){let t=e.material;if(!t||!(t.transparent===!0||typeof t.alphaTest==`number`&&t.alphaTest>0))return!1;let n=e.geometry;if(!n)return!1;n.boundingBox||n.computeBoundingBox();let r=n.boundingBox;if(!r)return!1;let i=r.max.x-r.min.x,a=r.max.y-r.min.y,o=r.max.z-r.min.z;return Math.min(i,a,o)<.05}var zu=new j;function Bu(e,t){let n=t.geometry,r=n?.attributes?.position,i=n?.index;if(!r)return!1;t.updateWorldMatrix(!0,!1);let a=t.matrixWorld;if(i){let t=i.array;for(let n=0;n<t.length;n++){let i=t[n];zu.set(r.getX(i),r.getY(i),r.getZ(i)).applyMatrix4(a),e.expandByPoint(zu)}}else for(let t=0;t<r.count;t++)zu.set(r.getX(t),r.getY(t),r.getZ(t)).applyMatrix4(a),e.expandByPoint(zu);return!0}function Vu(e){let t=new ae,n=new ae;return e.updateMatrixWorld(!0),e.traverse(e=>{if(!e.isMesh)return;let r=new ae;Bu(r,e)&&(n.union(r),!Ru(e)&&t.union(r))}),t.isEmpty()?n.isEmpty()?new ae().setFromObject(e):n:t}var Hu=new j;function Uu(e,t){if(!t.skeleton)return!1;t.skeleton.update(),t.updateWorldMatrix(!0,!1);let n=t.geometry?.attributes?.position;if(!n)return!1;let r=t.matrixWorld;for(let i=0;i<n.count;i++)Hu.set(n.getX(i),n.getY(i),n.getZ(i)),t.applyBoneTransform(i,Hu),Hu.applyMatrix4(r),e.expandByPoint(Hu);return!0}function Wu(e){let t=new ae;return e.updateMatrixWorld(!0),e.traverse(e=>{if(!e.isMesh||Ru(e)||e.isSkinnedMesh&&Uu(t,e))return;let n=new ae;if(e.geometry?.userData?.__exactBounds&&e.geometry.boundingBox){e.updateWorldMatrix(!0,!1),n.copy(e.geometry.boundingBox).applyMatrix4(e.matrixWorld),t.union(n);return}Bu(n,e)&&t.union(n)}),t.isEmpty()?null:t}function Gu(e,t){let n=e.children.find(e=>e.isLOD);if(!n)return;let r=n.children[n.children.length-1];if(!r)return;let i=Wu(r);if(!i)return;if(t?.nativeScale){e.updateMatrixWorld(!0);let t=e.matrixWorld.clone().invert(),n=i.clone().applyMatrix4(t),r=e.userData.shipTransform;r&&(r.boxMin=n.min.toArray(),r.boxMax=n.max.toArray(),r.boxSize=n.getSize(new j).toArray(),r.boxCenter=n.getCenter(new j).toArray());return}e.updateMatrixWorld(!0);let a=e.matrixWorld.clone().invert(),o=i.clone().applyMatrix4(a),s=o.getCenter(new j),c=-o.min.y,l=-s.x,u=-s.z;(Math.abs(l)>.05||Math.abs(c)>.05||Math.abs(u)>.05)&&(r.position.x+=l,r.position.y+=c,r.position.z+=u,r.updateMatrixWorld(!0),o.translate(new j(l,c,u)));let d=e.userData.shipTransform;d&&(d.posX=r.position.x,d.posY=r.position.y,d.posZ=r.position.z,d.boxMin=o.min.toArray(),d.boxMax=o.max.toArray(),d.boxSize=o.getSize(new j).toArray(),d.boxCenter=o.getCenter(new j).toArray())}function Ku(e,t,n,r){n?.length&&(dn(e,n,r),Gu(e,r)),bd(t)}function qu(e,t,n){let r=n?.userData?.shipTransform||null,i=Xu(e,t,r);return n&&!r&&i&&i._transform&&(n.userData.shipTransform=i._transform,n.userData.actualDimensions||(n.userData.actualDimensions=i._transform.dims)),i&&i._transform?{beam:i.beam,height:i.height,length:i.length}:i}var Ju=new ve;function Yu(e){e.traverse(e=>{if(!e.isSkinnedMesh||!e.skeleton?.bones)return;let t=e.skeleton.bones;for(let e=0;e<t.length;e++)t[e]||(t[e]=Ju);let n=e.geometry?.attributes?.skinIndex;if(!n)return;let r=-1,i=n.array;for(let e=0;e<i.length;e++)i[e]>r&&(r=i[e]);if(r>=t.length){let n=e.skeleton.boneInverses.slice(0,t.length),i=e.bindMatrix.clone().invert();for(;t.length<=r;)t.push(e),n.push(i);e.skeleton.boneInverses=n,e.skeleton.init()}})}function Xu(e,t,n){if(Yu(e),t.modelRotation){let n=t.modelRotation;e.rotation.set((n.x||0)*Math.PI/180,(n.y||0)*Math.PI/180,(n.z||0)*Math.PI/180),e.updateMatrixWorld(!0)}if(n)return e.scale.multiplyScalar(n.scale),e.position.x=n.posX,e.position.y=n.posY,e.position.z=n.posZ,n.dims;let r=Vu(e).getSize(new j),i=Math.max(r.x,r.y,r.z),a=1;if(!t.nativeScale&&i>0){let n=t.dimensions||Nu;a=Math.max(n.length??10,n.beam??10,n.height??5)/i,e.scale.multiplyScalar(a)}let o=Vu(e);if(t.nativeScale)e.position.y-=o.min.y;else{let t=o.getCenter(new j);e.position.x-=t.x,e.position.z-=t.z,e.position.y-=o.min.y}let s=Vu(e),c=s.getSize(new j),l=s.getCenter(new j),u={beam:c.x,height:c.y,length:c.z};return u._transform={scale:a,posX:e.position.x,posY:e.position.y,posZ:e.position.z,dims:{beam:u.beam,height:u.height,length:u.length},boxMin:s.min.toArray(),boxMax:s.max.toArray(),boxSize:c.toArray(),boxCenter:l.toArray()},u}function Zu(e,t,{lazy:n=!1,livery:r=`default`}={}){let i=su(new gt);if(i.userData.shipId=e.id,i.userData.isTextured=!!e.textured,i.userData.livery=r||`default`,Array.isArray(e.heroAnimations)&&e.heroAnimations.length&&(i.userData.heroConfig=e.heroAnimations),!e.hasModel)return i.add(Pu(e.dimensions)),{group:i,loading:Promise.resolve()};let a=Pu(e.dimensions);if(i.add(a),n)return i.userData.deferredLoad={shipData:e,settings:t,state:`idle`},{group:i,loading:Promise.resolve()};let o=e.textured?nd:td;return{group:i,loading:Promise.resolve().then(()=>o(i,e,t,a))}}function Qu(e,t,n){let r=gu?[{url:Hn(`models/lod2/${e}${t}?v=${zn()}`),distance:n.mid}]:[{url:Hn(`models/lod1/${e}${t}?v=${zn()}`),distance:n.lod1},{url:Hn(`models/lod2/${e}${t}?v=${zn()}`),distance:n.mid}],i=[{url:Hn(`models/${e}${t}?v=${zn()}`),distance:0}];function a(r,i,a){return gu?[{url:Hn(`models/lod1/${e}${t}?v=${zn()}`),distance:n.best,triggerDistance:n.mid,applyPaint:!1,shipData:i,settings:a,state:`idle`}]:[{url:Hn(`models/${e}${t}?v=${zn()}`),distance:n.lod0,triggerDistance:n.lod1,applyPaint:!0,shipData:i,settings:a,state:`idle`}]}return{tiers:r,fallbacks:i,buildLazyTiers:a}}async function $u(e,t,n,r){await du();let i=fu(e),a;if(i){a=[];for(let n of[5,4,3])if(hu(e,n,t)){a=[{url:mu(e,n,t),distance:r[`lod${n}`],lodNum:n}];break}}else a=gu?[{url:Hn(`models/lod2/${e}${n}?v=${zn()}`),distance:r.mid}]:[{url:Hn(`models/lod1/${e}${n}?v=${zn()}`),distance:r.lod1},{url:Hn(`models/lod2/${e}${n}?v=${zn()}`),distance:r.mid}];let o=i?[4,3,2,1].filter(n=>hu(e,n,t)).map(n=>({url:mu(e,n,t),distance:r[`lod${n}`]??0,lodNum:n})):[{url:Hn(`models/${e}${n}?v=${zn()}`),distance:0,lodNum:null}];function s(a,o,s){let c=[];if(i){let n=[{lodNum:4,attachDist:r.lod4,triggerDist:r.lod5},{lodNum:3,attachDist:r.lod3,triggerDist:r.lod4},{lodNum:2,attachDist:r.lod2,triggerDist:r.lod3},{lodNum:1,attachDist:0,triggerDist:r.lod2}];for(let r of n)a.has(r.lodNum)||hu(e,r.lodNum,t)&&c.push({url:mu(e,r.lodNum,t),distance:r.attachDist,triggerDistance:r.triggerDist,lodNum:r.lodNum,shipData:o,settings:s,state:`idle`,textured:!0})}else gu?c.push({url:Hn(`models/lod1/${e}${n}?v=${zn()}`),distance:r.best,triggerDistance:r.mid,shipData:o,settings:s,state:`idle`,textured:!0}):c.push({url:Hn(`models/${e}${n}?v=${zn()}`),distance:r.lod0,triggerDistance:r.lod1,shipData:o,settings:s,state:`idle`,textured:!0});return c}return{tiers:a,fallbacks:o,buildLazyTiers:s}}async function ed(e,t,n,r,i,a=0){let o=Lu[t.id]||t.id,s=e.userData.livery||`default`,c=`.glb`,l=t.dimensions||Nu,u=Math.max(l.length??10,l.beam??10),d=su(new Ye);d.autoUpdate=!0,d.userData.lodConfig={shipLength:u,isMobile:gu},$l.add(d);let f=cu(u,gu),p=!1,m=new Set,h=()=>!e.parent,g=i?{load:Au,getModel:e=>e.scene,recordExtra:{textured:!0},prepare:async(e,r,i,{record:a,bug5Tag:o})=>{let s=Wl();await Ml(e,t,n,r.animations),t.id,a&&a(i,`matMerge`,Wl()-s,{textured:!0})},afterAttach:(n,r)=>Ku(e,n,r.animations,t),trackEager:!0,setDimsOnFallback:!1,tierFailMsg:`Textured LOD tier failed for`,fallbackFailMsg:`Textured fallback failed for`}:{load:Fu,getModel:e=>e,recordExtra:void 0,prepare:async(e,t,r,{record:i})=>{if(n){let t=Wl();Xc(e,Pn(e,n)),i&&i(r,`matMerge`,Wl()-t)}},afterAttach:null,trackEager:!1,setDimsOnFallback:!0,tierFailMsg:`LOD tier failed for`,fallbackFailMsg:`LOD0 fallback failed for`};async function _(n,{record:i,bug5Tag:o,setDims:s}){let c=await g.load(n.url,h,a);if(!c||h())return`cancelled`;let l=g.getModel(c),u=Wl(),f=qu(l,t,e);return i&&i(n.url,`prepare`,Wl()-u,g.recordExtra),s&&!e.userData.actualDimensions&&(e.userData.actualDimensions=f),await g.prepare(l,c,n.url,{record:i,bug5Tag:o}),await tu(l),await ou(()=>{h()||(l.userData.__lodNum=n.lodNum??null,d.addLevel(l,n.distance),p||=(e.add(d),e.remove(r),r.geometry.dispose(),!0),g.afterAttach&&g.afterAttach(l,c))}),g.trackEager&&typeof n.lodNum==`number`&&m.add(n.lodNum),`attached`}await du();let v=i?await $u(o,s,c,f):Qu(o,c,f);for(let e of v.tiers)try{if(await _(e,{record:Kl.record,bug5Tag:e.lodNum??`eager`,setDims:!0})===`cancelled`)return}catch(e){console.warn(`${g.tierFailMsg} ${t.id}:`,e.message)}if(!p)for(let e of v.fallbacks)try{let t=await _(e,{record:null,bug5Tag:e.lodNum??`fallback`,setDims:g.setDimsOnFallback});if(t===`cancelled`)return;if(t===`attached`)break}catch(e){console.warn(`${g.fallbackFailMsg} ${t.id}:`,e.message)}!p&&!h()&&(console.error(`[load] all model tiers failed for ${t.id}`),typeof window<`u`&&window.dispatchEvent(new CustomEvent(`ship-load-failed`,{detail:{shipId:t.id,name:t.name||t.id}}))),e.userData.lazyTiers=v.buildLazyTiers(m,t,n)}function td(e,t,n,r,i=0){return ed(e,t,n,r,!1,i)}function nd(e,t,n,r,i=0){return ed(e,t,n,r,!0,i)}var rd=new an,id=new Le,ad=new Te,od=new ae,sd=2,cd=8e3,ld=2;function ud(e){e.traverse(e=>{if(e.geometry&&e.geometry.dispose(),e.material){let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)if(e){for(let t of Object.values(e))t&&t.isTexture&&t.dispose();e.dispose()}}}),_l(e)}function dd(e,t,n){let r=e.userData?.lazyTiers;if(!r)return;let i=e.children.find(e=>e.isLOD);if(!i||i.levels.length<2)return;let a=e.userData.__evictPending;for(let o of r){let r=o.lodNum;if(typeof r!=`number`||r>ld)continue;if(o.state!==`loaded`){a&&a.delete(r);continue}if(t<=o.triggerDistance*sd){a&&a.delete(r);continue}let s=performance.now();a||=e.userData.__evictPending=new Map;let c=a.get(r);if(c===void 0){a.set(r,s);continue}if(s-c<cd)continue;a.delete(r);let l=i.levels.findIndex(e=>e.object?.userData?.__lodNum===r);if(l<0){o.state=`cancelled`;continue}if(i.levels.length<2)continue;let u=i.levels[l];i.levels.splice(l,1),i.remove(u.object),ud(u.object),o.state=`idle`,n&&n()}}function fd(e,t,n,r,i,a){id.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),rd.setFromProjectionMatrix(id);for(let o of t.children){let t=o.userData.deferredLoad;if(t&&t.state===`idle`){if(od.setFromObject(o),od.getBoundingSphere(ad),rd.intersectsSphere(ad)){t.state=`loading`;let i=o.children[0],s=e.position.distanceTo(ad.center);typeof a==`function`&&a(o)&&(s-=1e9),(t.shipData.textured?nd:td)(o,t.shipData,t.settings,i,s).then(()=>{n&&n(),r&&r()})}continue}let s=o.userData?.lazyTiers;if(!s)continue;let c=new j;o.getWorldPosition(c);let l=e.position.distanceTo(c);gu&&dd(o,l,r);let u=null;for(let e of s){if(e.state!==`idle`||l>=e.triggerDistance)continue;let t=e.lodNum??99;(!u||t<(u.lodNum??99))&&(u=e)}if(u){let e=u.lodNum??99;for(let t of s)t===u||t.state!==`idle`||(t.lodNum??99)>e&&(t.state=`deferred`);u.state=`loading`;let t=l;if(typeof a==`function`&&a(o)&&(t-=1e9),typeof i==`function`)try{i(u)}catch{}pd(o,u,t).finally(()=>{for(let e of s)e.state===`deferred`&&(e.state=`idle`);r&&r()})}}}async function pd(e,t,n=0){let r=()=>!e.parent;try{if(t.textured){let i=await Au(t.url,r,n);if(!i||r()){t.state=`cancelled`;return}let a=i.scene;qu(a,t.shipData,e),await Ml(a,t.shipData,t.settings,i.animations),t.shipData.id,t.url,t.lodNum,await tu(a),await ou(()=>{if(r())return;let n=e.children.find(e=>e.isLOD);a.userData.__lodNum=t.lodNum??null,n&&n.addLevel(a,t.distance),Ku(e,a,i.animations,t.shipData)})}else{let i=await Fu(t.url,r,n);if(!i||r()){t.state=`cancelled`;return}qu(i,t.shipData,e);let a=t.settings;if(t.applyPaint&&a){let n=a.get(`paintTheme`),o=t.shipData.id+`::`+n,s=Fn.get(o);if(s){let n=gl(s.clone(),o);await tu(n),await ou(()=>{if(r())return;let i=e.children.find(e=>e.isLOD);n.userData.__lodNum=t.lodNum??null,i&&i.addLevel(n,t.distance)})}else{let s=t.shipData.skins?.default;if(s)try{await wn(i,s)}catch(e){console.warn(`Skin load failed for ${t.shipData.id}:`,e)}let c=!1;try{c=await Ln(i,t.shipData.id,n)}catch(e){console.warn(`Paint load failed for ${t.shipData.id}:`,e)}c||Pn(i,a),Fn.set(o,i),hl(o,i);let l=gl(i.clone(),o);await tu(l),await ou(()=>{if(r())return;let n=e.children.find(e=>e.isLOD);l.userData.__lodNum=t.lodNum??null,n&&n.addLevel(l,t.distance)})}}else a?(Xc(i,Pn(i,a)),await tu(i),await ou(()=>{if(r())return;let n=e.children.find(e=>e.isLOD);i.userData.__lodNum=t.lodNum??null,n&&n.addLevel(i,t.distance)})):(await tu(i),await ou(()=>{if(r())return;let n=e.children.find(e=>e.isLOD);i.userData.__lodNum=t.lodNum??null,n&&n.addLevel(i,t.distance)}))}t.state=`loaded`}catch(e){console.warn(`Lazy LOD failed for ${t.shipData.id}:`,e.message),t.state=`failed`}}async function md(e){let t=[];e.traverse(e=>{let n=e.userData?.deferredLoad;if(n&&n.state===`idle`){n.state=`loading`;let r=e.children[0],i=n.shipData.textured?nd:td;t.push(i(e,n.shipData,n.settings,r))}}),await Promise.all(t);let n=[];e.traverse(e=>{let t=e.userData?.lazyTiers;if(t)for(let r of t)r.state===`idle`&&(r.state=`loading`,n.push(pd(e,r)))}),await Promise.all(n)}function hd(e){ql=e}function gd({renderer:e,camera:t,scene:n}){Xl=t||null,Zl=n||null}function _d(e){Ql=e||null}function vd(e){Jl=e}function yd(e){Yl=e}function bd(e){let t=e?.userData?.__deferredMergeMeshes;if(!t||!t.length)return;delete e.userData.__deferredMergeMeshes;let n=()=>{let t=e;for(;t.parent;)t=t.parent;return!t.isScene},r=()=>{if(n()){for(let e of t)e?.mesh?.geometry?.dispose();t.length=0;return}let e=t.shift();e&&e.boundary&&e.mesh&&(e.boundary.add(e.mesh),Yl&&Yl()),t.length&&au(r)};au(r)}function xd(e){Fl=Number(e)||0}function Sd(){_u.drain()}function Cd(){if(ql)for(let e of $l){if(!e.isLOD||!e.userData?.lodConfig)continue;let{shipLength:t,isMobile:n}=e.userData.lodConfig,r=cu(t,n);n?e.levels[1]&&(e.levels[1].distance=r.mid):(e.levels[1]&&(e.levels[1].distance=r.lod1),e.levels[2]&&(e.levels[2].distance=r.mid));for(let t of e.levels)t&&(t.hysteresis=r.hysteresis)}}function wd(e){let{fleet:t,settings:n,selection:r,shadowManager:i,fleetContainer:a,shipGroups:o,getCatalog:s,loadShip:c,clearPaintedCache:l,computeInitialPositions:u,getAnimationOverrides:d,getLiveryForUid:f,setLiveryForUid:p,crashGuard:m,relayoutFleet:h,markDirty:g,markFleetMutated:_,isMobile:v,onAfterChange:y,onFleetCleared:b,releaseClonedResources:x}=e,S=null,C=0,w=e=>!!(e&&e.userData&&e.userData.__protoKey);function T(e){if(!w(e)){for(let t of[`map`,`normalMap`,`roughnessMap`,`metalnessMap`,`emissiveMap`,`aoMap`,`transmissionMap`,`thicknessMap`]){let n=e[t];n&&!w(n)&&n.dispose()}e.dispose()}}function E(e){e.userData.mixer&&(e.userData.mixer.stopAllAction(),e.userData.mixer=null),e.traverse(e=>{e.geometry&&!w(e.geometry)&&e.geometry.dispose(),e.material&&(Array.isArray(e.material)?e.material.forEach(T):T(e.material)),e.userData.originalMaterial&&e.userData.originalMaterial!==e.material&&T(e.userData.originalMaterial)}),x&&x(e)}function D(e){let t=s().find(t=>t.id===e);return t&&t.dimensions?t.dimensions:{length:10,beam:10,height:5}}function O(){let e=++C;for(i.setMode(`off`),i.setMode(n.get(`groundShadow`));a.children.length>0;){let e=a.children[0];a.remove(e),E(e)}o.length=0,l();let r=t.getShips();if(r.length===0){m.clear();return}if(m.isMobile()&&m.wasRecentCrash()){m.showRapidReloadModal({onLoadAnyway:()=>{O()},onClear:()=>{t.setShips([])}});return}m.start({count:r.length});let d=r.map(e=>{let t=s().find(t=>t.id===e);return t&&t.dimensions?t.dimensions:{length:10,beam:10,height:5}}),p=u(d,n,r),_=t.getTransforms();function y(e,t){if(_[t]){let n=_[t];e.position.set(n.position.x,n.position.y,n.position.z),e.rotation.set(n.rotation.x,n.rotation.y,n.rotation.z)}else if(p&&p[t]){let n=p[t];e.position.set(n.x,0,n.z),e.rotation.y=n.rotationY||0}}let b=t.getUids(),x=v?3:15;if(!(v||r.length>15)){for(let e=0;e<r.length;e++){let t=s().find(t=>t.id===r[e]);if(!t)continue;let{group:l}=c(t,n,{lazy:!0,livery:f(b[e])});l.userData.uid=b[e],y(l,e),a.add(l),o.push(l),i.add(l,D(r[e]))}h(),i.syncAll(o),g(),k();return}let S=0;t.getTitles();let w=v?e=>requestAnimationFrame(e):e=>setTimeout(e,0);function T(){if(e!==C)return;let t=Math.min(S+x,r.length);for(let e=S;e<t;e++){let t=s().find(t=>t.id===r[e]);if(!t)continue;let{group:l}=c(t,n,{lazy:!0,livery:f(b[e])});l.userData.uid=b[e],y(l,e),a.add(l),o.push(l),i.add(l,D(r[e]))}if(S=t,h(),i.syncAll(o),g(),S<r.length)w(T);else{if(e!==C)return;k()}}T()}function k(){if(!S)return;let e=S;S=null;let t=e.filter(e=>e<o.length);t.length>0&&r.addRange(t)}function ee(e,r){let l=s().find(e=>e.id===r);if(!l)return;let u=t.getUid(e),{group:d,loading:p}=c(l,n,{livery:f(u)});d.userData.uid=u,p.then(()=>{h(),i.syncAll(o),_()}),a.add(d),o.push(d),i.add(d,D(r));let m=t.getTransforms()[e];m?(d.position.set(m.position.x,m.position.y,m.position.z),d.rotation.set(m.rotation.x,m.rotation.y,m.rotation.z)):n.get(`layoutMode`)===`manual`&&(t.setTransform(e,{position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0}}),d.position.set(0,0,0),d.rotation.set(0,0,0)),h(),i.syncAll(o),_()}function A(e,t){let r=o.findIndex(t=>t&&t.userData&&t.userData.uid===e);if(r===-1)return null;let l=o[r],u=s().find(e=>e.id===l.userData.shipId);if(!u)return null;let f=l.position.clone(),p=l.rotation.clone(),m=d(l),h=l.userData.shipTransform,_=l.userData.actualDimensions;i.remove(l),a.remove(l),E(l);let{group:v}=c(u,n,{lazy:!0,livery:t||`default`});v.userData.uid=e,v.position.copy(f),v.rotation.copy(p),h&&(v.userData.shipTransform=h),_&&(v.userData.actualDimensions=_),m&&(v.userData.pendingAnimOverrides=m),o[r]=v,i.add(v,D(u.id));for(let e of o)a.add(e);return g(),v}function j(e,t){return e?(p(e,t),A(e,t&&t!=="default"?t:`default`)):null}function M(){for(let e of o){let t=e&&e.userData&&e.userData.uid;if(!t)continue;let n=f(t);(e.userData.livery||`default`)!==n&&A(t,n)}}function N(e){if(e<0||e>=o.length){O();return}let t=o[e];i.remove(t),a.remove(t),E(t),o.splice(e,1);let n=r.getIndices();r.clear();let s=n.filter(t=>t!==e).map(t=>t>e?t-1:t);s.length>0&&r.addRange(s),h(),_()}function te(e){let n=t.getShips();if(o.length!==n.length){O();return}if(e.order){let t=[...o];for(let n=0;n<e.order.length;n++)o[n]=t[e.order[n]];for(let e of o)a.add(e)}else if(e.fromIndex!==void 0){let[t]=o.splice(e.fromIndex,1);o.splice(e.toIndex,0,t);for(let e of o)a.add(e)}else{let e=t.getUids(),n=new Map;for(let e of o)e&&e.userData&&e.userData.uid&&n.set(e.userData.uid,e);let r=[];for(let t=0;t<e.length;t++){let i=n.get(e[t]);i&&r.push(i)}if(r.length===o.length){o.length=0,o.push(...r);for(let e of o)a.add(e)}}h(),_()}return t.onChange((e,t)=>{let n=e.length;if(r.setFleetSize(n),t&&t.type===`add`){ee(t.index,t.shipId),y(t);return}if(t&&t.type===`remove`){N(t.index),y(t);return}if(t&&t.type===`reorder`){te(t),y(t);return}if(t&&t.type===`title`){y(t);return}if(t&&t.type===`clear`){b(),r.clear(),O(),y(t);return}S||=r.getIndices(),r.clear(),O(),y(t)}),{rebuildScene:O,setShipLivery:j,reconcileShipLiveries:M,setPendingSelection(e){S=e}}}var Td=e({beginRestore:()=>tf,canRedo:()=>$d,canUndo:()=>Qd,endRestore:()=>nf,guardedPush:()=>K,hasExistingSession:()=>Jd,init:()=>Hd,isRestoring:()=>ef,loadFromStorage:()=>Wd,markDirty:()=>qd,onChange:()=>rf,push:()=>Kd,redo:()=>Zd,restoreCurrent:()=>Gd,setConfirmCallback:()=>Ud,startFresh:()=>Yd,undo:()=>Xd}),Ed=100,Dd=`undoHistory`,Od=1e3,kd=[],Ad=-1,jd=null,Md=null,Nd=!1,Pd=!1,Fd=!1,Id=!1,Ld=null,Rd=null,zd=[];function Bd(){for(let e of zd)e()}function Vd(){Pd&&(Rd&&clearTimeout(Rd),Rd=setTimeout(()=>{Rd=null;try{localStorage.setItem(Dd,JSON.stringify({stack:kd,index:Ad}))}catch(e){console.warn(`Failed to save undo history:`,e.message)}},Od))}function Hd(e,t){jd=e,Md=t}function Ud(e){Ld=e}function Wd(){try{let e=localStorage.getItem(Dd);if(e){let t=JSON.parse(e);if(Array.isArray(t.stack)&&t.stack.length>0)return kd=t.stack,Ad=Math.min(Math.max(t.index||0,0),kd.length-1),Fd=!0,Pd=!0,!0}}catch(e){console.warn(`Failed to load undo history:`,e.message)}return!1}function Gd(){Ad>=0&&Ad<kd.length&&Md&&(Nd=!0,Md(kd[Ad]),Nd=!1)}function Kd(){if(Nd||!jd)return;let e=jd();kd=kd.slice(0,Ad+1),kd.push(e),kd.length>Ed&&kd.shift(),Ad=kd.length-1,Bd(),Vd()}async function K(){if(Nd||!jd)return!0;if(Fd&&!Pd){if(Id)return!1;if(Ld){let e=await Ld();if(e===`restore`)return tf(),Wd(),Gd(),nf(),!1;if(e!==`continue`)return Id=!0,!1}Pd=!0}return Kd(),!0}function qd(){Pd=!0,Vd()}function Jd(){return Fd&&!Pd}function Yd(){kd=[],Ad=-1,Pd=!1;try{let e=localStorage.getItem(Dd);if(e){let t=JSON.parse(e);Array.isArray(t.stack)&&t.stack.length>0&&(Fd=!0)}}catch{}}function Xd(){!Qd()||!Md||(Ad--,Nd=!0,Md(kd[Ad]),Nd=!1,Bd(),Vd())}function Zd(){!$d()||!Md||(Ad++,Nd=!0,Md(kd[Ad]),Nd=!1,Bd(),Vd())}function Qd(){return Ad>0}function $d(){return Ad<kd.length-1}function ef(){return Nd}function tf(){window.__debugLog&&window.__debugLog(`beginRestore enter`),Nd=!0,window.__debugLog&&window.__debugLog(`beginRestore ok`)}function nf(){window.__debugLog&&window.__debugLog(`endRestore enter`),Nd=!1,window.__debugLog&&window.__debugLog(`endRestore ok`)}function rf(e){zd.push(e)}var af=typeof navigator<`u`&&/iPhone|iPad|iPod|Android/i.test(navigator.userAgent),of={maxRowWidth:500,gap:5,rowGap:40,shipFacing:0,uiScale:1.25,background:i.background,backgroundRotation:220,useHdri:i.useHdri,hdriIntensity:.85,ground:`dark`,groundShape:`square`,groundSize:4e3,groundColor:`#0c1a2e`,gridLines:!0,gridColor:`#96b4c8`,gridSpacing:10,gridThickness:1,groundShadow:`contact`,materialPreset:`default`,materialCustomColor:`#ffffff`,materialCustomMetalness:0,materialCustomRoughness:.7,materialCustomEmissive:`#000000`,materialCustomOpacity:1,layoutMode:`row`,circleSizeMode:`spacing`,circleDiameter:200,circleFacing:`inward`,spiralSteepness:40,spiralFacing:`inward`,galaxyArmCount:2,galaxyFacing:`inward`,packMode:`rows`,packDirection:`large-first`,packAspectRatio:`16:9`,packCustomAspect:1.78,verticalAlign:`ground`,colorTheme:`default`,paintTheme:`default`,perfMode:`auto`,perfFpsCap:60,perfRenderer:`webgpu`,perfPixelRatio:1,perfAntialias:`msaa2`,perfShadowRes:2048,perfShadowFilter:`pcf`,perfAnisotropy:4,perfToneMapping:`aces`,perfExposure:1,perfBloom:!1,perfSSAO:!1,perfDoF:!1,perfDoFFocus:100,perfDoFAperture:1e-4,perfTAA:!1,perfTextureMax:2048,perfPMREMRes:256,perfLODMultiplier:1,perfMaxLODTier:0,perfLODHysteresis:.1,perfConcurrentLoads:3,perfCloudSteps:24,perfRenderOnDemand:!1,useMaterialSystem:!af};function sf(){let e={...of},t=[],n=0,r=null;function i(e,i){if(n>0){r[e]=i;return}for(let n of t)n(e,i)}function a(){if(!r||Object.keys(r).length===0)return;let e=r;r=null;for(let n of t)n(`_batch`,e)}return{get(t){return t in of?e[t]:void 0},getAll(){return{...e}},getDefaults(){return{...of}},set(t,n){t in of&&e[t]!==n&&(e[t]=n,i(t,n))},resetAll(){for(let t of Object.keys(of))e[t]=of[t];i(`_reset`,null)},resetMenuSettings(){n++,n===1&&(r={});try{for(let t of Object.keys(of))t!==`uiScale`&&t!==`colorTheme`&&!t.startsWith(`perf`)||e[t]!==of[t]&&(e[t]=of[t],i(t,of[t]))}finally{n--,n===0&&a()}},batch(e){n++,n===1&&(r={});try{e()}finally{n--,n===0&&a()}},onChange(e){t.push(e)}}}var cf=`perfSettings`,lf=[`perfMode`,`perfFpsCap`,`perfRenderer`,`perfPixelRatio`,`perfAntialias`,`perfShadowRes`,`perfShadowFilter`,`perfAnisotropy`,`perfToneMapping`,`perfExposure`,`perfBloom`,`perfSSAO`,`perfDoF`,`perfDoFFocus`,`perfDoFAperture`,`perfTAA`,`perfTextureMax`,`perfPMREMRes`,`perfLODMultiplier`,`perfMaxLODTier`,`perfLODHysteresis`,`perfConcurrentLoads`,`perfRenderOnDemand`];function uf(e){try{let t=localStorage.getItem(cf);if(!t)return!1;let n=JSON.parse(t);return n.__v===2?(e.batch(()=>{for(let t of lf)t in n&&e.set(t,n[t])}),!0):(localStorage.removeItem(cf),!1)}catch(e){return console.warn(`perf-storage: failed to load:`,e.message),!1}}function df(e){let t={__v:2};for(let n of lf)t[n]=e.get(n);try{localStorage.setItem(cf,JSON.stringify(t))}catch(e){console.warn(`perf-storage: failed to save:`,e.message)}}function ff(e){let t=!1,n=null,r=new Set(lf);function i(){t||(t=!0,n=setTimeout(()=>{t=!1,df(e)},300))}return e.onChange((e,t)=>{if(e===`_batch`){Object.keys(t||{}).some(e=>r.has(e))&&i();return}if(e===`_reset`){i();return}r.has(e)&&i()}),()=>{n&&clearTimeout(n)}}var pf={none:0,linear:1,reinhard:2,cineon:3,aces:4,agx:6},mf={basic:0,pcf:1,pcfsoft:2,vsm:3},hf=new Set([`perfMode`,`perfFpsCap`,`perfRenderer`,`perfPixelRatio`,`perfAntialias`,`perfShadowRes`,`perfShadowFilter`,`perfAnisotropy`,`perfToneMapping`,`perfExposure`,`perfBloom`,`perfSSAO`,`perfDoF`,`perfDoFFocus`,`perfDoFAperture`,`perfTAA`,`perfTextureMax`,`perfPMREMRes`,`perfLODMultiplier`,`perfMaxLODTier`,`perfLODHysteresis`,`perfConcurrentLoads`,`groundShadow`]);function gf({settings:e,renderer:t,dirLight:n,scene:r,markDirty:i,rebuildSkybox:a,getPostFX:o,shipLoader:s,shadowManager:c,getShipGroups:l}){let u=-1,d=i=>{switch(i){case`perfPixelRatio`:{t.setPixelRatio(e.get(`perfPixelRatio`));let n=o?.();n&&n.active?.()&&n.refreshSize&&n.refreshSize();break}case`perfShadowRes`:{let r=e.get(`perfShadowRes`);t.shadowMap&&(r===0?t.shadowMap.enabled=!1:(t.shadowMap.enabled=!0,n.shadow.mapSize.x!==r&&(n.shadow.mapSize.setScalar(r),n.shadow.map&&(n.shadow.map.dispose(),n.shadow.map=null))));break}case`perfShadowFilter`:{let n=mf[e.get(`perfShadowFilter`)]??1;t.shadowMap&&t.shadowMap.type!==n&&(t.shadowMap.type=n,r.traverse(e=>{if(e.isMesh&&e.material){let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)e.needsUpdate=!0}}));break}case`perfAnisotropy`:{let n=t.capabilities?.getMaxAnisotropy?.()??16,i=Math.min(e.get(`perfAnisotropy`),n);u!==i&&(u=i,r.traverse(e=>{if(e.isMesh&&e.material){let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)for(let t of[`map`,`normalMap`,`roughnessMap`,`metalnessMap`,`emissiveMap`,`aoMap`])e[t]&&(e[t].anisotropy=i,e[t].needsUpdate=!0)}}));break}case`perfToneMapping`:{let n=pf[e.get(`perfToneMapping`)]??4;t.toneMapping=n;let r=o?.();r&&r.setToneMapping(n);break}case`perfExposure`:{let n=e.get(`perfExposure`);t.toneMappingExposure=n;let r=o?.();r&&r.setExposure(n);break}case`perfPMREMRes`:a&&a();break;case`perfTextureMax`:s&&s.setTextureMax&&s.setTextureMax(e.get(`perfTextureMax`));break;case`perfLODMultiplier`:case`perfMaxLODTier`:case`perfLODHysteresis`:s&&s.refreshLODs&&s.refreshLODs();break;case`perfConcurrentLoads`:s&&s.setConcurrency&&s.setConcurrency(e.get(`perfConcurrentLoads`));break;case`groundShadow`:c&&(c.setMode(e.get(`groundShadow`)),c.syncAll(l?l():[]));break;case`perfBloom`:{let t=o?.();t&&t.setBloom(e.get(`perfBloom`));break}case`perfSSAO`:{let t=o?.();t&&t.setSSAO(e.get(`perfSSAO`));break}case`perfDoF`:{let t=o?.();t&&(t.setDoF(e.get(`perfDoF`)),t.setDoFFocus?.(e.get(`perfDoFFocus`)),t.setDoFAperture?.(e.get(`perfDoFAperture`)));break}case`perfDoFFocus`:{let t=o?.();t?.setDoFFocus&&t.setDoFFocus(e.get(`perfDoFFocus`));break}case`perfDoFAperture`:{let t=o?.();t?.setDoFAperture&&t.setDoFAperture(e.get(`perfDoFAperture`));break}case`perfTAA`:{let t=o?.();t&&t.setTAA(e.get(`perfTAA`));break}case`perfAntialias`:break;default:break}};for(let e of hf)d(e);function f(){if(i(),typeof requestAnimationFrame!=`function`)return;let e=7,t=()=>{i(),--e>0&&requestAnimationFrame(t)};requestAnimationFrame(t)}e.onChange((e,t)=>{if(e===`_batch`){let e=Object.keys(t||{});for(let t of e)hf.has(t)&&d(t);e.some(e=>hf.has(e))&&f();return}hf.has(e)&&(d(e),f())})}var _f=[{id:16,dial:`perfPixelRatio`,to:1,impact:9,cost:1},{id:2,dial:`perfShadowRes`,to:1024,impact:6,cost:2},{id:5,dial:`perfSSAO`,to:!1,impact:4,cost:2},{id:6,dial:`perfShadowRes`,to:512,impact:4,cost:3},{id:7,dial:`perfLODMultiplier`,to:.85,impact:4,cost:3},{id:8,dial:`perfDoF`,to:!1,impact:2,cost:2},{id:10,dial:`perfShadowFilter`,to:`pcf`,impact:2,cost:3},{id:11,dial:`perfShadowRes`,to:0,impact:6,cost:9},{id:12,dial:`perfLODMultiplier`,to:.75,impact:3,cost:5}],vf=20,yf=30,bf=10,xf=2e3,Sf=3e3,Cf=1e4,wf=5e3,Tf=1500,Ef={};function Df({settings:e,getMode:t,markDirty:n,isCameraIdle:r}){let i=-1,a=[],o=-1,s=[],c=new Map,l=-1/0,u=-1,d=-1,f=-1,p=-1,m=!1,h=null;function g(){if(a.length===0)return 60;let e=0;for(let t of a)e+=t;let t=e/a.length;return t>0?1e3/t:60}function _(t){c.set(t.id,e.get(t.dial));let n=t.to;if(t.dial===`perfLODMultiplier`){let r=e.get(`perfLODMultiplier`);n=Math.max(.5,r*t.to)}else t.dial===`perfPixelRatio`&&(n=Math.min(e.get(`perfPixelRatio`),t.to));e.set(t.dial,n),s.push(t.id)}function v(t){let n=c.get(t);if(n!==void 0){let r=_f.find(e=>e.id===t);e.set(r.dial,n),c.delete(t)}let r=s.indexOf(t);r>=0&&s.splice(r,1)}function y(){m||(h={},e.batch(()=>{for(let[t,n]of Object.entries(Ef))h[t]=e.get(t),e.set(t,n)}),m=!0,n&&n())}function b(){m&&(e.batch(()=>{for(let[t,n]of Object.entries(h||{}))e.set(t,n)}),h=null,m=!1,n&&n())}return{sample(e){if(i<0&&(i=e),o<0){o=e;return}let t=e-o;o=e,a.push(t),a.length>bf&&a.shift()},tick(a){let o=p;p=a;let c=t();if(c!==`auto`&&c!==`ultra`){m&&b();return}if(i<0||a-i<xf)return;if(r&&r()){if(f<0){let e=o>=0?a-o:0;f=e>Tf?a-e:a}!m&&a-f>=Tf&&(e.get(`perfPixelRatio`)||1)>.5&&y()}else f=-1,m&&b();if(c!==`auto`)return;let h=g();if(h<vf){if(u<0&&(u=a),d=-1,a-u>=Sf&&a-l>=wf){let e=_f.find(e=>!s.includes(e.id));e&&(_(e),l=a,u=-1,n&&n())}}else if(h>yf){if(d<0&&(d=a),u=-1,a-d>=Cf&&a-l>=wf){let e=s[s.length-1];e!==void 0&&(v(e),l=a,d=-1,n&&n())}}else u=-1,d=-1},isBoosted(){return m},appliedStepCount(){return s.length}}}function Of(){let e=getComputedStyle(document.body),t=t=>e.getPropertyValue(t).trim();return{faceColor:new at(t(`--bg-active`)||`#1a2340`),faceHover:new at(t(`--bg-active`)||`#1a2340`).lerp(new at(t(`--accent`)||`#00d4ff`),.15),faceText:t(`--text-secondary`)||`#6b7fa3`,edgeColor:new at(t(`--border-accent`)||`#1e3050`),edgeHighlight:new at(t(`--accent`)||`#00d4ff`)}}var kf={Top:{dir:new j(0,1,0),up:new j(0,0,-1)},Bottom:{dir:new j(0,-1,0),up:new j(0,0,1)},Front:{dir:new j(0,0,-1),up:new j(0,1,0)},Back:{dir:new j(0,0,1),up:new j(0,1,0)},Right:{dir:new j(1,0,0),up:new j(0,1,0)},Left:{dir:new j(-1,0,0),up:new j(0,1,0)}};function Af(e,t,n,r){let i=new No({alpha:!0,antialias:!1,powerPreference:`low-power`});i.setSize(120,120),i.setPixelRatio(1),e.appendChild(i.domElement);let a=new V,o=new Ie(45,1,.1,100);o.position.set(0,0,4),a.add(new Xe(16777215,.6));let s=new Ne(16777215,.4);s.position.set(2,3,4),a.add(s);let c=Of(),l=new gt,u=[],d=[],f=.9;[{name:`Right`,pos:[.5,0,0],rot:[0,Math.PI/2,0]},{name:`Left`,pos:[-.5,0,0],rot:[0,-Math.PI/2,0]},{name:`Top`,pos:[0,.5,0],rot:[-Math.PI/2,0,0]},{name:`Bottom`,pos:[0,-.5,0],rot:[Math.PI/2,0,0]},{name:`Back`,pos:[0,0,.5],rot:[0,0,0]},{name:`Front`,pos:[0,0,-.5],rot:[0,Math.PI,0]}].forEach(({name:e,pos:t,rot:n})=>{let r=new U(new Be(f,f),new Wt({color:c.faceColor,transparent:!0,opacity:.9}));r.position.set(...t),r.rotation.set(...n),r.userData={name:e,type:`face`},l.add(r);let i=document.createElement(`canvas`);i.width=128,i.height=128;let a=i.getContext(`2d`);a.clearRect(0,0,128,128),a.fillStyle=c.faceText,a.font=`bold 24px sans-serif`,a.textAlign=`center`,a.textBaseline=`middle`,a.fillText(e.toUpperCase(),64,64);let o=new Lt(i),s=new U(new Be(f,f),new Oe({map:o,transparent:!0,depthTest:!1}));s.position.set(...t),s.rotation.set(...n);let p=new j(...t).normalize();s.position.addScaledVector(p,.01),l.add(s),d.push({canvas:i,ctx:a,texture:o,name:e});let m=new U(new Be(f*.6,f*.6),new Oe({visible:!1}));m.position.set(...t),m.rotation.set(...n),m.position.addScaledVector(p,.02),l.add(m),u.push({mesh:m,name:e,type:`face`,faceMesh:r})});let p=[];for(let e=-1;e<=1;e+=2)for(let t=-1;t<=1;t+=2)for(let n=-1;n<=1;n+=2)p.push(new j(e*.5,t*.5,n*.5));p.forEach(e=>{let t=new U(new ee(.04,8,8),new Oe({color:c.edgeColor}));t.position.copy(e),l.add(t);let n=new U(new ee(.1,8,8),new Oe({visible:!1}));n.position.copy(e),l.add(n);let r=e.clone().normalize(),i=new j(0,1,0);Math.abs(r.y)>.9&&i.set(0,0,r.y>0?-1:1);let a=`corner_`+(e.x>0?`R`:`L`)+(e.y>0?`T`:`B`)+(e.z>0?`F`:`K`);u.push({mesh:n,name:a,type:`corner`,dir:r,up:i,dotMesh:t})});let m=.04,h=f,g=[];for(let e=-1;e<=1;e+=2)for(let t=-1;t<=1;t+=2)g.push({pos:new j(0,e*.5,t*.5),barSize:[h,m,m],hitSize:[.8,.12,.12]});for(let e=-1;e<=1;e+=2)for(let t=-1;t<=1;t+=2)g.push({pos:new j(e*.5,0,t*.5),barSize:[m,h,m],hitSize:[.12,.8,.12]});for(let e=-1;e<=1;e+=2)for(let t=-1;t<=1;t+=2)g.push({pos:new j(e*.5,t*.5,0),barSize:[m,m,h],hitSize:[.12,.12,.8]});g.forEach(({pos:e,barSize:t,hitSize:n})=>{let r=new U(new z(...t),new Oe({color:c.edgeColor}));r.position.copy(e),l.add(r);let i=new U(new z(...n),new Oe({visible:!1}));i.position.copy(e),l.add(i);let a=e.clone().normalize(),o=new j(0,1,0);Math.abs(a.y)>.9&&o.set(0,0,a.y>0?-1:1);let s=`edge_`+e.x.toFixed(1)+`_`+e.y.toFixed(1)+`_`+e.z.toFixed(1);u.push({mesh:i,name:s,type:`edge`,dir:a,up:o,barMesh:r})}),a.add(l);function _(){c=Of();for(let e of u)e.type===`face`&&e.faceMesh?e.faceMesh.material.color.copy(c.faceColor):e.type===`corner`&&e.dotMesh?e.dotMesh.material.color.copy(c.edgeColor):e.type===`edge`&&e.barMesh&&e.barMesh.material.color.copy(c.edgeColor);for(let e of d)e.ctx.clearRect(0,0,128,128),e.ctx.fillStyle=c.faceText,e.ctx.font=`bold 24px sans-serif`,e.ctx.textAlign=`center`,e.ctx.textBaseline=`middle`,e.ctx.fillText(e.name.toUpperCase(),64,64),e.texture.needsUpdate=!0}let v=new MutationObserver(e=>{for(let t of e)if(t.attributeName===`data-theme`){_();return}});v.observe(document.body,{attributes:!0,attributeFilter:[`data-theme`]});let y=new mt,b=new I,x=null;function S(e){let t=i.domElement.getBoundingClientRect();b.x=(e.clientX-t.left)/t.width*2-1,b.y=-((e.clientY-t.top)/t.height)*2+1,y.setFromCamera(b,o);let n=u.map(e=>e.mesh),r=y.intersectObjects(n);if(x&&(x.type===`face`&&x.faceMesh?x.faceMesh.material.color.copy(c.faceColor):x.type===`corner`&&x.dotMesh?x.dotMesh.material.color.copy(c.edgeColor):x.type===`edge`&&x.barMesh&&x.barMesh.material.color.copy(c.edgeColor),x=null,i.domElement.style.cursor=`default`),r.length>0){let e=r[0].object,t=u.find(t=>t.mesh===e);t&&(x=t,i.domElement.style.cursor=`pointer`,t.type===`face`&&t.faceMesh?t.faceMesh.material.color.copy(c.faceHover):t.type===`corner`&&t.dotMesh?t.dotMesh.material.color.copy(c.edgeHighlight):t.type===`edge`&&t.barMesh&&t.barMesh.material.color.copy(c.edgeHighlight))}}let C={Top:`top`,Front:`front`,Right:`side`,Left:`side`,Back:null,Bottom:null};function w(){if(!x)return;let e=r.getFleetBounds(),i=e?e.center:n.target.clone(),a=e?e.distance:t.position.distanceTo(n.target),o=r.getMode?r.getMode():`orbit`,s,c;if(x.type===`face`){let e=kf[x.name];if(!e)return;s=e.dir,c=e.up}else s=x.dir,c=x.up;if(o===`pz`){x.type===`face`&&C[x.name]?r.setPZPreset&&r.setPZPreset(C[x.name]):r.setPZPreset&&r.setPZPreset({dir:s.clone(),up:c.clone()});return}let l=i.clone().addScaledVector(s,a);r.animateCamera(l,i,800,c)}i.domElement.addEventListener(`pointermove`,S),i.domElement.addEventListener(`click`,w),i.domElement.addEventListener(`pointerup`,e=>{e.pointerType===`touch`&&(S(e),w())}),i.domElement.addEventListener(`pointerdown`,e=>{e.stopPropagation(),e.preventDefault()}),i.domElement.addEventListener(`wheel`,e=>e.stopPropagation()),i.domElement.style.touchAction=`none`,i.domElement.style.userSelect=`none`;let T=document.createElement(`button`);T.className=`viewcube-lock-btn`,T.title=`Toggle PZ (pan+zoom ortho) mode`,T.setAttribute(`aria-label`,`Toggle PZ mode`);let E=`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`;T.innerHTML=E,e.appendChild(T);function D(t){T.innerHTML=t?`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`:E,T.classList.toggle(`active`,t),e.classList.toggle(`pz-active`,t),k&&(k.style.display=t?``:`none`),A&&(A.style.display=t?``:`none`)}T.addEventListener(`click`,e=>{e.stopPropagation(),r.togglePZ&&r.togglePZ()}),T.addEventListener(`pointerdown`,e=>{e.stopPropagation()});function O(t,n,i,a){let o=document.createElement(`button`);return o.className=`viewcube-roll-btn `+t,o.title=n,o.setAttribute(`aria-label`,n),o.innerHTML=i,o.addEventListener(`click`,e=>{e.stopPropagation(),r.rollPZ&&r.rollPZ(a)}),o.addEventListener(`pointerdown`,e=>e.stopPropagation()),e.appendChild(o),o}let k=O(`viewcube-roll-left`,`Roll left 15°`,`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 4 3 10 9 10"/></svg>`,-15),A=O(`viewcube-roll-right`,`Roll right 15°`,`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 4 21 10 15 10"/></svg>`,15);k.style.display=`none`,A.style.display=`none`;function M(e){let t=e.quaternion.clone(),n=new j(0,0,4).applyQuaternion(t);o.position.copy(n),o.up.copy(e.up),o.lookAt(0,0,0),i.render(a,o)}function N(){v.disconnect(),i.domElement.removeEventListener(`pointermove`,S),i.domElement.removeEventListener(`click`,w),i.dispose(),i.domElement.parentNode&&i.domElement.parentNode.removeChild(i.domElement),T.parentNode&&T.parentNode.removeChild(T)}return{update:M,dispose:N,setPZLocked:D}}function jf(e,t){if(!e||e===`off`)return`off`;if(e===`all`)return[`length`,`height`,`crew`,`cargo`,`speed`,`price`,`mass`];if(e===`custom`&&t&&typeof t==`object`){let e=[`length`,`height`,`crew`,`cargo`,`speed`,`price`,`mass`].filter(e=>t[e]);return e.length>0?e:`off`}return null}var Mf={hudLabels:!1,groundText:!1,groundTextScale:1,hudStatsMode:`auto`,hudCustomStats:{length:!1,height:!1,crew:!0,cargo:!0,speed:!1,price:!1,mass:!1},statsMode:`auto`,customStats:{length:!0,height:!1,crew:!0,cargo:!0,speed:!1,price:!1,mass:!1},showToolsLabels:!1};function Nf(e,t){let n=Mf[e];if(n==null)return!0;if(typeof n==`object`){if(typeof t!=`object`||!t)return!1;for(let e of Object.keys(n))if(n[e]!==t[e])return!1;return!0}return n===t}function Pf(e){if(!e||typeof e!=`object`)return!1;for(let t of[`hudLabels`,`groundText`,`groundTextScale`,`hudStatsMode`,`hudCustomStats`,`showToolsLabels`])if(t in e&&!Nf(t,e[t]))return!0;return!1}function Ff(e,t){let{hudLabels:n=!1,groundText:r=!1,hudStatsMode:i=`auto`,hudCustomStats:a,statsMode:o=`auto`,customStats:s}=e||{};if(!(n||r)||!Array.isArray(t)||t.length===0)return[];let c=jf(n?i:o,n?a:s),l=[];for(let e of t)e&&(l.push({type:`shipLabel`,anchor:{mode:`object`,shipId:e},geometry:{x:0,y:0},content:{showName:!0,showVariant:!1,showManufacturer:!1},overrides:{}}),c!==`off`&&l.push({type:`statsCard`,anchor:{mode:`object`,shipId:e},geometry:{x:0,y:30},content:{fields:c===null?null:c},overrides:{}}));return l}function If(e,t,n,r){let i=Ff(e,t);for(let e of i)try{n.add(e)}catch(e){console.warn(`legacy-label-migration: failed to add annotation during migration:`,e.message)}let a=[`hudLabels`,`groundText`,`groundTextScale`,`hudStatsMode`,`showToolsLabels`];if(r&&typeof r.set==`function`){for(let e of a)try{r.set(e,Mf[e])}catch{}if(typeof r.setCustomStat==`function`){let e=Mf.hudCustomStats;for(let t of Object.keys(e))try{r.setCustomStat(t,e[t],`hudCustomStats`)}catch{}}}return i}var Lf=1380,Rf=640,zf=200,Bf=!1,Vf=!1;function Hf(){return Vf}function Uf(e){window.__debugLog&&window.__debugLog(`initResponsive: finding elements`);let t=document.getElementById(`sidebar-col`),n=document.getElementById(`sidebar-toggle`),r=document.getElementById(`sidebar-backdrop`);window.__debugLog&&window.__debugLog(`sidebarCol=`+!!t+` toggle=`+!!n+` backdrop=`+!!r);let i=null;function a(){window.__debugLog&&window.__debugLog(`updateBreakpoint...`);let e=window.innerWidth,i=Bf;Bf=e<=Lf,Vf=e<Rf,window.__debugLog&&window.__debugLog(`width=`+e+` compact=`+Bf+` phone=`+Vf),document.body.classList.toggle(`compact`,Bf),window.__debugLog&&window.__debugLog(`toggle compact OK`),document.body.classList.toggle(`phone`,Vf),window.__debugLog&&window.__debugLog(`toggle phone OK`),n.setAttribute(`aria-expanded`,String(!Bf)),window.__debugLog&&window.__debugLog(`toggle attr OK`),i!==Bf&&(t.classList.remove(`sidebar-open`),r.classList.remove(`active`),document.body.classList.remove(`phone-sidebar-open`),document.documentElement.classList.remove(`phone-sidebar-open`)),window.__debugLog&&window.__debugLog(`updateBreakpoint done`)}function o(){i&&clearTimeout(i),i=setTimeout(a,zf)}window.addEventListener(`resize`,o);function s(){if(!Bf)return;let e=t.classList.toggle(`sidebar-open`);r.classList.toggle(`active`,e),n.setAttribute(`aria-expanded`,String(e)),Vf&&(document.body.classList.toggle(`phone-sidebar-open`,e),document.documentElement.classList.toggle(`phone-sidebar-open`,e))}n.addEventListener(`click`,s),r.addEventListener(`click`,()=>{t.classList.remove(`sidebar-open`),r.classList.remove(`active`),n.setAttribute(`aria-expanded`,`false`),Vf&&(document.body.classList.remove(`phone-sidebar-open`),document.documentElement.classList.remove(`phone-sidebar-open`))}),window.__debugLog&&window.__debugLog(`calling updateBreakpoint...`),a(),window.__debugLog&&window.__debugLog(`initResponsive done`)}function Wf(){let e=new Set,t=[],n=0;function r(){let n=[...e];for(let e of t)e(n)}return{set(t){e.clear(),e.add(t),r()},add(t){e.add(t),r()},addRange(t){for(let n of t)e.add(n);r()},toggle(t){e.has(t)?e.delete(t):e.add(t),r()},selectAll(){if(n!==0){for(let t=0;t<n;t++)e.add(t);r()}},clear(){e.size!==0&&(e.clear(),r())},has(t){return e.has(t)},getIndices(){return[...e]},count(){return e.size},setFleetSize(e){n=e},remapForFleetChange(t,i){let a=new Set;for(let n of e)n!==t&&(n>t?a.add(n-1):a.add(n));for(let e of a)e>=i&&a.delete(e);e.clear();for(let t of a)e.add(t);n=i,r()},onChange(e){t.push(e)}}}var Gf=4029606,Kf=new ae,qf=new j,Jf=new j;function Yf(e){let t=e.position,n=e.rotation,r=t.x,i=t.y,a=t.z,o=n.x,s=n.y,c=n.z;e.position.set(0,0,0),e.rotation.set(0,0,0),e.updateMatrixWorld(!0);let l=[];for(let t=e.children.length-1;t>=0;t--){let n=e.children[t];n.userData&&(n.userData.isSelectionBox||n.userData.isPlaceholder)&&(l.push(n),e.remove(n))}Kf.setFromObject(e);for(let t of l)e.add(t);if(e.position.set(r,i,a),e.rotation.set(o,s,c),e.updateMatrixWorld(!0),Kf.isEmpty()){let t=e.userData?.shipTransform;t&&t.boxMin&&t.boxMax&&(Kf.min.fromArray(t.boxMin),Kf.max.fromArray(t.boxMax))}}function Xf(e){return Yf(e),{min:Kf.min.toArray(),max:Kf.max.toArray()}}var Zf=.35;function Qf(e,t,n=1){let r=new z(e.x,e.y,e.z),i=new O(new rt(r),n<1?new nn({color:Gf,transparent:!0,opacity:n}):new nn({color:Gf}));return i.position.copy(t),i.userData.isSelectionBox=!0,i.raycast=()=>{},r.dispose(),i}function $f(e){let t=e.userData.animStates;if(!t||t.size===0)return``;let n=``;for(let e of t.values())n+=e.clipName+`:`+e.current.toFixed(3)+`;`;return n}function ep(e){let t=[],n=null;function r(e,t){Yf(e),Kf.getSize(qf),Kf.getCenter(Jf);let n=Qf(qf,Jf,t);return e.add(n),{wireframe:n,group:e,lastSig:$f(e),opacity:t}}function i(e){e.group.remove(e.wireframe),e.wireframe.material.dispose(),e.wireframe.geometry.dispose()}function a(){for(let e of t)i(e);t=[]}function o(e){Yf(e.group),Kf.getSize(qf),Kf.getCenter(Jf);let t=Qf(qf,Jf,e.opacity);e.group.remove(e.wireframe),e.wireframe.material.dispose(),e.wireframe.geometry.dispose(),e.group.add(t),e.wireframe=t,e.lastSig=$f(e.group)}function s(e){a();for(let n of e)t.push(r(n,1));n&&t.some(e=>e.group===n.group)&&(i(n),n=null)}function c(e){n&&n.group===e||(n&&=(i(n),null),e&&(t.some(t=>t.group===e)||(n=r(e,Zf))))}function l(){}function u(){for(let e of t)$f(e.group)!==e.lastSig&&o(e);n&&$f(n.group)!==n.lastSig&&o(n)}function d(){a(),c(null)}return{rebuild:s,hover:c,syncToShips:l,updateAll:u,dispose:d}}var tp=new ae,np=new j;function rp(e,t){if(!t)return null;let n=[];for(let r of t.children){if(!r.visible)continue;let t=r.userData?.shipTransform;if(t&&t.boxMin&&t.boxMax)tp.min.fromArray(t.boxMin),tp.max.fromArray(t.boxMax),tp.applyMatrix4(r.matrixWorld);else if(tp.setFromObject(r),tp.isEmpty())continue;e.ray.intersectBox(tp,np)&&n.push({group:r,boxDist:np.distanceTo(e.ray.origin)})}if(n.length===0)return null;n.sort((e,t)=>e.boxDist-t.boxDist);let r=null;for(let t of n){if(r&&r.distance<=t.boxDist)break;let n=ip(t.group),i=e.intersectObject(n,!0);i.length>0&&(!r||i[0].distance<r.distance)&&(r={group:t.group,distance:i[0].distance,point:i[0].point})}return r}function ip(e){let t=e.children.find(e=>e.isLOD)?.levels;return t&&t.length>0?t[t.length-1].object:e}function ap(e=80,t=()=>performance.now()){let n=-1/0;return function(){let r=t();return r-n<e?!1:(n=r,!0)}}function op(e,t,n,r,i={}){let a=t,o=document.getElementById(`marquee-overlay`),s=i.annotationRenderer||null;function c(e){s=e}let l=!1,u=0,d=0;function f(){return e.getBoundingClientRect()}let p=0,m=0;function h(e,t){let n=f();u=e-n.left,d=t-n.top,p=e,m=t,l=!0,r.enabled=!1,o.style.left=e+`px`,o.style.top=t+`px`,o.style.width=`0px`,o.style.height=`0px`,o.hidden=!1}function g(e,t){if(!l)return;let n=Math.min(p,e),r=Math.min(m,t),i=Math.abs(e-p),a=Math.abs(t-m);o.style.left=n+`px`,o.style.top=r+`px`,o.style.width=i+`px`,o.style.height=a+`px`}function _(e,t){if(!l)return[];l=!1,o.hidden=!0,r.enabled=!0;let n=f(),i=e-n.left,a=t-n.top,s=Math.min(u,i),c=Math.min(d,a),p=Math.max(u,i),m=Math.max(d,a);return p-s<5&&m-c<5?[]:b(s,c,p,m,n.width,n.height)}function v(e,t){let n=_(e,t),r=[];if(s&&s.findInRect){let n=s.container;if(n){let i=n.getBoundingClientRect(),a=Math.min(p,e),o=Math.min(m,t),c=Math.max(p,e),l=Math.max(m,t);(c-a>=5||l-o>=5)&&(r=s.findInRect(a-i.left,o-i.top,c-i.left,l-i.top))}}return{shipIndices:n,annotationIds:r}}function y(e,t,n){let r=e.clone().project(a);return{x:(r.x*.5+.5)*t,y:(-r.y*.5+.5)*n}}function b(e,t,r,i,a,o){let s=[],c=new ae;for(let l=0;l<n.children.length;l++){let u=n.children[l];c.setFromObject(u);let d=[new j(c.min.x,c.min.y,c.min.z),new j(c.max.x,c.min.y,c.min.z),new j(c.min.x,c.max.y,c.min.z),new j(c.max.x,c.max.y,c.min.z),new j(c.min.x,c.min.y,c.max.z),new j(c.max.x,c.min.y,c.max.z),new j(c.min.x,c.max.y,c.max.z),new j(c.max.x,c.max.y,c.max.z)],f=1/0,p=1/0,m=-1/0,h=-1/0;for(let e of d){let t=y(e,a,o);f=Math.min(f,t.x),p=Math.min(p,t.y),m=Math.max(m,t.x),h=Math.max(h,t.y)}f<=r&&m>=e&&p<=i&&h>=t&&s.push(l)}return s}function x(){return l}function S(){l=!1,o.hidden=!0,r.enabled=!0}function C(e){a=e}return{begin:h,update:g,end:_,endWithAnnotations:v,isActive:x,cancel:S,setCamera:C,setAnnotationRenderer:c}}function sp(e={},{name:t,manufacturer:n,variant:r,quantity:i=1}={}){let a=[];return e.showName!==!1&&t!=null&&a.push(t||`(unnamed)`),e.showVariant&&r&&a.push(r),e.showManufacturer&&n&&a.push(n),e.showCount!==!1&&i>1&&a.push(`x`+i),a}function cp(e){return String(Math.round(e*10)/10)}function lp(e){let t=[],n=e.dimensions;if(n&&n.length!=null&&n.beam!=null&&n.height!=null&&t.push({label:`Dims`,value:cp(n.length)+` x `+cp(n.beam)+` x `+cp(n.height),unit:`m`}),e.crew&&e.crew.min!=null&&e.crew.max!=null){let n=e.crew;t.push({label:`Crew`,value:n.min===n.max?String(n.min):n.min+`-`+n.max,unit:``})}return e.cargo&&t.push({label:`Cargo`,value:String(e.cargo),unit:`SCU`}),e.mass&&t.push({label:`Mass`,value:String(Math.round(e.mass/1e3)),unit:`t`}),t}var up=null,dp=null,fp=!1,pp=null,mp=null,hp=null,gp=null,_p=new mt,vp=new I,yp=null,bp=1.83;function xp(e,t){mp=e.camera,hp=e.renderer,gp=e.scene,yp=t,up=document.getElementById(`btn-pegman`),up&&(Bn().then(()=>Fu(Hn(`models/tools-human-scale-ref.glb?v=${zn()}`))).then(e=>{let t=e.clone(),n=new ae().setFromObject(t).getSize(new j),r=Math.max(n.x,n.y,n.z);r>0&&t.scale.setScalar(bp/r),t.updateMatrixWorld(!0);let i=new ae().setFromObject(t),a=i.getCenter(new j);t.position.set(-a.x,-i.min.y,-a.z);let o=new gt;o.add(t),o.visible=!1,gp.add(o),dp=o}).catch(e=>{console.warn(`Failed to load pegman preview model, using box stand-in:`,e);let t=new U(new z(.5,bp,.3),new pt({color:4491468,transparent:!0,opacity:.6}));t.position.y=bp/2;let n=new gt;n.add(t),n.visible=!1,gp.add(n),dp=n}),up.addEventListener(`pointerdown`,e=>{e.preventDefault(),e.stopPropagation(),fp=!0,up.setPointerCapture(e.pointerId),nr(),pp=document.createElement(`div`),pp.innerHTML=up.innerHTML,pp.style.cssText=`position:fixed;pointer-events:none;z-index:10001;opacity:0.7;width:40px;height:40px;display:flex;align-items:center;justify-content:center;`,document.body.appendChild(pp),Cp(e.clientX,e.clientY)}),up.addEventListener(`pointermove`,e=>{if(e.stopPropagation(),!fp)return;Cp(e.clientX,e.clientY);let t=hp.domElement.getBoundingClientRect();vp.x=(e.clientX-t.left)/t.width*2-1,vp.y=-((e.clientY-t.top)/t.height)*2+1,_p.setFromCamera(vp,mp);let n=_p.intersectObjects(gp.children,!0).find(e=>!Sp(e.object));n&&dp?(dp.visible=!0,dp.position.copy(n.point)):dp&&(dp.visible=!1)}),up.addEventListener(`pointerup`,e=>{if(e.stopPropagation(),!fp)return;fp=!1,up.releasePointerCapture(e.pointerId),pp&&=(pp.remove(),null),dp&&(dp.visible=!1);let t=hp.domElement.getBoundingClientRect();vp.x=(e.clientX-t.left)/t.width*2-1,vp.y=-((e.clientY-t.top)/t.height)*2+1,_p.setFromCamera(vp,mp);let n=_p.intersectObjects(gp.children,!0).find(e=>!Sp(e.object));n&&yp&&yp(n.point.clone())}),up.addEventListener(`pointercancel`,()=>{wp()}))}function Sp(e){if(!dp)return!1;let t=e;for(;t;){if(t===dp)return!0;t=t.parent}return!1}function Cp(e,t){pp&&(pp.style.left=e-20+`px`,pp.style.top=t-40+`px`)}function wp(){fp=!1,pp&&=(pp.remove(),null),dp&&(dp.visible=!1)}function Tp(e){up&&(up.style.display=e?``:`none`)}var Ep=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent);function Dp(){let e=`view`,t=[];function n(){for(let n of t)n(e);document.body.classList.toggle(`edit-mode`,e===`edit`)}function r(t){t!==`view`&&t!==`edit`||t!==e&&(e=t,n())}return{getMode(){return e},setMode:r,toggle(){r(e===`view`?`edit`:`view`)},onChange(e){t.push(e)},isMobile(){return Ep}}}var Op=`
varying vec2 vUv;
varying vec3 vWorldPos;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,kp=`
precision highp float;
varying vec2 vUv;
varying vec3 vWorldPos;

vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x1 = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x1) - 0.5;
  vec3 ox = floor(x1 + 0.5);
  vec3 a0 = x1 - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float f = 0.0;
  f += 0.5000 * snoise(p); p *= 2.02;
  f += 0.2500 * snoise(p); p *= 2.03;
  f += 0.1250 * snoise(p); p *= 2.01;
  f += 0.0625 * snoise(p); p *= 2.04;
  f += 0.0312 * snoise(p);
  return f / 0.9687;
}

void main() {
  vec2 pos = vWorldPos.xz;
  vec3 baseColor = vec3(0.72, 0.69, 0.66);
  float largeTone = fbm(pos * 0.003);
  baseColor += largeTone * 0.06;
  float fineNoise = fbm(pos * 0.08);
  baseColor += fineNoise * 0.04;
  float speckle = snoise(pos * 0.5) * 0.03;
  baseColor += speckle;
  float stain = smoothstep(0.15, 0.45, fbm(pos * 0.006 + 7.0));
  baseColor -= stain * 0.08;
  float colorShift = snoise(pos * 0.004 + 42.0);
  baseColor.r += colorShift * 0.02;
  baseColor.b -= colorShift * 0.015;
  float crackNoise = snoise(pos * 0.15);
  float crack = smoothstep(0.003, 0.0, abs(crackNoise) - 0.003);
  float crackDetail = snoise(pos * 0.4);
  crack *= smoothstep(-0.3, 0.1, crackDetail);
  float crack2Noise = snoise(pos * 0.22 + 50.0);
  float crack2 = smoothstep(0.003, 0.0, abs(crack2Noise) - 0.003);
  crack2 *= smoothstep(-0.2, 0.2, snoise(pos * 0.5 + 80.0));
  crack = max(crack, crack2 * 0.7);
  baseColor -= crack * 0.12;
  float edgeDark = smoothstep(0.3, 0.7, fbm(pos * 0.012 + 100.0));
  baseColor -= edgeDark * 0.03;
  gl_FragColor = vec4(baseColor, 1.0);
}
`,Ap=`
uniform bool uGridOn;
uniform vec3 uGridColor;
uniform float uGridSpacing;
uniform float uGridThickness;

vec3 applyGrid(vec3 col, vec2 worldXZ) {
  if (!uGridOn) return col;
  vec2 coord = worldXZ;
  vec2 grid = abs(fract(coord / uGridSpacing - 0.5) - 0.5);
  vec2 line = grid / fwidth(coord / uGridSpacing);
  float lineVal = min(line.x, line.y);
  float alpha = 1.0 - min(lineVal / uGridThickness, 1.0);
  alpha *= 0.4;
  return mix(col, uGridColor, alpha);
}
`;function jp(e){return{uGridOn:{value:e.get(`gridLines`)},uGridColor:{value:new at(e.get(`gridColor`))},uGridSpacing:{value:e.get(`gridSpacing`)},uGridThickness:{value:e.get(`gridThickness`)}}}var Mp=`
varying vec3 vWorldPos;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`,Np=(e=``)=>`
precision highp float;
uniform vec3 uBaseColor;
${e}
varying vec3 vWorldPos;
${Ap}
void main() {
  vec3 color = applyGrid(uBaseColor, vWorldPos.xz);
  gl_FragColor = vec4(color, 1.0);
}
`;function Pp(e,t){let n=jp(t);if(e===`color`)return new T({uniforms:{uBaseColor:{value:new at(t.get(`groundColor`))},...n},vertexShader:Mp,fragmentShader:Np()});if(e===`white`)return new T({uniforms:{uBaseColor:{value:new at(15262944)},...n},vertexShader:Mp,fragmentShader:Np()});if(e===`dark`)return new T({uniforms:{uBaseColor:{value:new at(527380)},...n},vertexShader:Mp,fragmentShader:Np()});if(e===`concrete`){let e=kp.replace(`void main() {`,Ap+`
void main() {`).replace(`gl_FragColor = vec4(baseColor, 1.0);`,`baseColor = applyGrid(baseColor, pos);
  gl_FragColor = vec4(baseColor, 1.0);`);return new T({uniforms:{...n},vertexShader:Op,fragmentShader:e})}return e===`transparent`?new T({uniforms:{...n},transparent:!0,depthWrite:!1,vertexShader:Mp,fragmentShader:`
        precision highp float;
        uniform bool uGridOn;
        uniform vec3 uGridColor;
        uniform float uGridSpacing;
        uniform float uGridThickness;
        varying vec3 vWorldPos;
        void main() {
          if (!uGridOn) { discard; return; }
          vec2 coord = vWorldPos.xz / uGridSpacing;
          vec2 grid = abs(fract(coord - 0.5) - 0.5);
          float lineWidth = uGridThickness * fwidth(coord.x);
          vec2 lines = smoothstep(lineWidth, 0.0, grid);
          float alpha = clamp(lines.x + lines.y, 0.0, 1.0) * 0.5;
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(uGridColor, alpha);
        }
      `}):null}function Fp(e){let t=new Set,n=[],r=e=>{if(e)for(let r of Object.values(e))!r||!r.isTexture||t.has(r)||(t.add(r),(r.image||r.source?.data)&&n.push(r))},i=e=>{if(!e.isMesh||!e.material)return;let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)r(e)};e.traverse(i);let a=e?.userData?.__deferredMergeMeshes;if(Array.isArray(a))for(let e of a)e&&e.mesh&&i(e.mesh);return n}function Ip(e){let t=e?.mipmaps;if(e?.isCompressedTexture&&Array.isArray(t)&&t.length){let e=0;for(let n of t)e+=n?.data?.byteLength||0;return e}let n=e?.image;return(n?.width||0)*(n?.height||0)*4*1.34}async function Lp(e,{initTexture:t,yieldFn:n=()=>new Promise(e=>typeof requestAnimationFrame<`u`?requestAnimationFrame(()=>e()):setTimeout(e,16)),budgetBytes:r=16*1024*1024,budgetMs:i=8,now:a=()=>performance.now()}={}){let o=0,s=a();for(let c of e){let e=Ip(c);o>0&&(o+e>r||a()-s>=i)&&(await n(),o=0,s=a()),a();try{t(c)}catch{}o+=e}}function Rp(e){if(!e.isMesh||!e.material)return;let t=Array.isArray(e.material)?e.material:[e.material];for(let e of t)e&&e.isMeshPhysicalMaterial&&(e.transmission>0||e.transmissionMap)&&(e.transmission=0,e.transmissionMap=null)}function zp(e){e.traverse(Rp);let t=e?.userData?.__deferredMergeMeshes;if(Array.isArray(t))for(let e of t)e&&e.mesh&&Rp(e.mesh)}function Bp(e,t=null){let n=!!e?.isWebGPURenderer;function r(){if(!t)throw Error(`renderer-backend: WebGPU renderer without webgpuHelpers — scene-setup must import renderer-backend-webgpu.js`);return t}let i=null;function a(){return i||(i=n?r().createNodePMREMGenerator(e):new zr(e),typeof i.compileCubemapShader==`function`&&i.compileCubemapShader(),i)}return{isWebGPU:n,cloudOverlayPass:n,ambientBoost:n?1.25:1,async createPostFX(e){return n?(await h(()=>import(`./post-fx-webgpu-Cp0CF_xV.js`),__vite__mapDeps([0,1,2,3]))).createPostFXWebGPU(e):(await h(()=>import(`./post-fx-7C5mWoxq.js`),__vite__mapDeps([4,1]))).createPostFX(e)},createGroundMaterial(e,t){return n?r().createGroundMaterialTSL(e,t):Pp(e,t)},async createCloudMaterial(e){return n?r().createCloudMaterialTSL(e):(await h(()=>import(`./cloud-glsl-PZaRfzlM.js`),__vite__mapDeps([5,1,6]))).createCloudMaterialGLSL(e)},buildEnvironmentFromEquirect(e){return n?e:a().fromEquirectangular(e).texture},buildEnvironmentFromScene(e,t){return a().fromScene(e,t).texture},getMaxRenderTargetSize(){if(n)return(e?.backend?.device)?.limits?.maxTextureDimension2D??8192;try{let t=e.getContext(),n=t.getParameter(t.MAX_RENDERBUFFER_SIZE),r=t.getParameter(t.MAX_VIEWPORT_DIMS);return Math.min(n,r[0],r[1])}catch{return 4096}},async readRenderTargetPixels(t,r,i,a,o){if(n&&typeof e.readRenderTargetPixelsAsync==`function`)return e.readRenderTargetPixelsAsync(t,r,i,a,o,0,0);if(typeof e.readRenderTargetPixelsAsync==`function`){let n=new Uint8Array(a*o*4);return await e.readRenderTargetPixelsAsync(t,r,i,a,o,n),n}if(typeof e.readRenderTargetPixels==`function`){let n=new Uint8Array(a*o*4);return e.readRenderTargetPixels(t,r,i,a,o,n),n}return null},async render(t,r){if(n&&typeof e.renderAsync==`function`)return e.renderAsync(t,r);e.render(t,r)},async prepareModel(t,r,i){if(n&&zp(t),typeof e.initTexture==`function`&&await Lp(Fp(t),{initTexture:t=>e.initTexture(t)}),n&&typeof e.compileAsync==`function`)try{await e.compileAsync(t,r,i)}catch{}else if(typeof e.compile==`function`)try{e.compile(t,r,i)}catch{}}}}async function Vp(e,t){let n=t.get(`perfPixelRatio`),r=t.get(`perfAntialias`),i=t.get(`perfShadowRes`),a=t.get(`perfRenderer`)===`webgpu`&&typeof navigator<`u`&&`gpu`in navigator,o,s=null;if(a)try{let[t,n]=await Promise.all([h(()=>import(`./three.webgpu-C2lcotTB.js`),__vite__mapDeps([7,1,2])),h(()=>import(`./renderer-backend-webgpu-DhdzG1UY.js`),__vite__mapDeps([8,9,1,2,3]))]);s=n;let i=t.WebGPURenderer;o=new i({antialias:r!==`off`,canvas:e,powerPreference:`high-performance`,requiredLimits:{maxTextureDimension2D:16384},reversedDepthBuffer:!0}),o.init&&await o.init()}catch(t){console.warn(`WebGPU init failed, falling back to WebGL:`,t),s=null,o=new No({antialias:r!==`off`,canvas:e,preserveDrawingBuffer:!1,powerPreference:`high-performance`})}else o=new No({antialias:r!==`off`,canvas:e,preserveDrawingBuffer:!1,powerPreference:`high-performance`});let c=null;try{if(o.isWebGPURenderer){let e=o.backend?.device?.adapterInfo;e?(console.info(`[gpu] WebGPU adapter: vendor="${e.vendor}" architecture="${e.architecture}" device="${e.device}" description="${e.description}"`),c=Kp(e)):console.info(`[gpu] WebGPU adapter: adapterInfo unavailable`)}else{let e=o.getContext(),t=e.getExtension(`WEBGL_debug_renderer_info`),n=String(t?e.getParameter(t.UNMASKED_RENDERER_WEBGL):e.getParameter(e.RENDERER));console.info(`[gpu] WebGL renderer: ${n}`),Wp(n)&&(console.warn(`[gpu] running on integrated graphics: "${n}"`),c={kind:`integrated`,name:n})}}catch{}o.setPixelRatio(n),o.shadowMap.enabled=i>0;let l=Bp(o,s),u=new V;u.background=new at(657946);let d=new Ie(45,2,5,4e4);d.position.set(0,200,-300);let f=new M(-1,1,1,-1,5,4e4);f.position.copy(d.position);let p=new Xe(16777215,.2*l.ambientBoost);u.add(p);let m=new Ne(16777215,2.5);m.position.set(100,200,-100),m.castShadow=!0,m.shadow.camera.left=-500,m.shadow.camera.right=500,m.shadow.camera.top=500,m.shadow.camera.bottom=-500,m.shadow.camera.far=1e3,m.shadow.mapSize.setScalar(i>0?i:1024),m.shadow.autoUpdate=!1,m.shadow.needsUpdate=!0,u.add(m);function g(){m.shadow.needsUpdate=!0}let _=new gt;u.add(_);let v=null,y=null;function b(){v&&=(_.remove(v),v.geometry.dispose(),v.material.dispose(),null),y&&=(_.remove(y),y.geometry&&y.geometry.dispose(),y.material&&y.material.dispose(),null);let e=t.get(`ground`);if(e===`grid`&&(e=`color`),e===`solid`&&(e=`dark`),e===`off`)return;let n=t.get(`groundSize`)||4e3,r=(t.get(`groundShape`)||`square`)===`circle`?new Re(n/2,64):new Be(n,n),i=l.createGroundMaterial(e,t);i&&(v=new U(r,i),v.rotation.x=-Math.PI/2,_.add(v))}function x(){}return{scene:u,renderer:o,camera:{perspCamera:d,orthoCamera:f},lights:{ambientLight:p,dirLight:m,markShadowsDirty:g},ground:{groundGroup:_,rebuildGround:b,updateGrid:x},backend:l,gpuAdvice:c}}var Hp={nvidia:[`nvidia`,`geforce`,`quadro`],amd:[`amd`,`radeon`],intel:[`intel`,`iris`,`uhd graphics`],apple:[`apple`]},Up=[/radeon\(tm\) graphics/,/\bradeon graphics\b/,/radeon(\(tm\))? ?\d{2,3}m\b/,/vega ?\d+ graphics/,/uhd graphics/,/hd graphics/,/iris/,/arc(\(tm\))? graphics\b/,/arc(\(tm\))? ?\d{2,3}v\b/,/\bintel(\(r\))? graphics\b/];function Wp(e){let t=String(e).toLowerCase();return Up.some(e=>e.test(t))}function Gp(){let e=document.createElement(`canvas`),t=e.getContext(`webgl2`,{powerPreference:`high-performance`})||e.getContext(`webgl`,{powerPreference:`high-performance`});if(!t)return``;try{let e=t.getExtension(`WEBGL_debug_renderer_info`);return String(e?t.getParameter(e.UNMASKED_RENDERER_WEBGL):t.getParameter(t.RENDERER))}finally{t.getExtension(`WEBGL_lose_context`)?.loseContext()}}function Kp(e){let t=Hp[String(e.vendor||``).toLowerCase()];if(!t)return null;let n=Gp(),r=n.toLowerCase();if(!r)return null;if(console.info(`[gpu] high-performance WebGL probe: "${n}"`),!t.some(e=>r.includes(e))){if(!Object.values(Hp).some(e=>e.some(e=>r.includes(e))))return null;let t=[e.vendor,e.architecture,e.description].filter(Boolean).join(` `);return console.warn(`[gpu] WebGPU is on "${t}" but the high-performance GPU is "${n}"`),{kind:`mismatch`,webgpuName:t,hpName:n}}return Wp(r)?(console.warn(`[gpu] running on integrated graphics: "${n}"`),{kind:`integrated`,name:n}):null}var qp=`gpu-loss-banner`,Jp=15e3;function Yp({renderer:e,canvas:t,onRecoverRender:n,reload:r}={}){let i=typeof r==`function`?r:()=>location.reload(),a=!!(e&&e.isWebGPURenderer),o=null,s=!1;function c(e,t){let n=document.getElementById(qp);n||(n=document.createElement(`div`),n.id=qp,n.style.cssText=[`position:fixed`,`top:16px`,`left:50%`,`transform:translateX(-50%)`,`z-index:100000`,`display:flex`,`align-items:center`,`gap:12px`,`padding:10px 16px`,`background:#1a1d23`,`color:#e8eaed`,`border:1px solid #3a3f47`,`border-radius:8px`,`font:13px sans-serif`,`box-shadow:0 4px 16px rgba(0,0,0,0.5)`].join(`;`),document.body.appendChild(n)),n.textContent=``;let r=document.createElement(`span`);if(r.textContent=e,n.appendChild(r),t){let e=document.createElement(`button`);e.textContent=`Reload`,e.style.cssText=[`cursor:pointer`,`padding:4px 10px`,`background:#2f6feb`,`color:#fff`,`border:none`,`border-radius:6px`,`font:13px sans-serif`].join(`;`),e.addEventListener(`click`,()=>i()),n.appendChild(e)}}function l(){let e=document.getElementById(qp);e&&e.parentNode&&e.parentNode.removeChild(e)}function u(e){e&&typeof e.preventDefault==`function`&&e.preventDefault(),c(`Graphics device reset - recovering...`,!1),o&&clearTimeout(o),o=setTimeout(()=>{o=null,c(`Graphics device lost`,!0)},Jp)}function d(){o&&=(clearTimeout(o),null),l(),typeof n==`function`&&n()}if(a){let t=e.backend&&e.backend.device,n=t&&t.lost;n&&typeof n.then==`function`&&n.then(e=>{s||e&&e.reason===`destroyed`||c(`Graphics device lost`,!0)})}else t&&typeof t.addEventListener==`function`&&(t.addEventListener(`webglcontextlost`,u,!1),t.addEventListener(`webglcontextrestored`,d,!1));function f(){s=!0,o&&=(clearTimeout(o),null),!a&&t&&typeof t.removeEventListener==`function`&&(t.removeEventListener(`webglcontextlost`,u,!1),t.removeEventListener(`webglcontextrestored`,d,!1)),l()}return{dispose:f}}function Xp({lift:e,length:t,beam:n,height:r,maxOpacity:i=.55,fadeFactor:a=1.25,padding:o=1.15}){let s=Math.max(1e-4,a*(r>0?r:5)),c=Math.max(0,Math.min(1,1-Math.max(0,e)/s)),l=c<=.001,u=1+(1-c)*.15;return{scaleX:(t>0?t:10)*o*u,scaleZ:(n>0?n:10)*o*u,opacity:i*c,hidden:l}}var Zp={length:10,beam:10,height:5};function Qp(e=64){let t=new Uint8Array(e*e*4),n=(e-1)/2;for(let r=0;r<e;r++)for(let i=0;i<e;i++){let a=(i-n)/n,o=(r-n)/n,s=Math.sqrt(a*a+o*o),c=Math.max(0,1-s),l=c*c*(3-2*c),u=(r*e+i)*4;t[u]=0,t[u+1]=0,t[u+2]=0,t[u+3]=Math.round(l*255)}let r=new L(t,e,e,Ge);return r.needsUpdate=!0,r.minFilter=E,r.magFilter=E,r}function $p({scene:e,renderer:t,backend:n,settings:r,getGroundY:i}){let a=r.get(`groundShadow`)||`off`,o=new gt;o.name=`ground-shadows`,e.add(o);let s=Qp(),c=new Be(1,1);{let e=c.attributes.uv;for(let t=0;t<e.count;t++)e.setY(t,1-e.getY(t));e.needsUpdate=!0}let l=new Map,u=new j,d=new Kt,f=new j,p=0,m=1.25;function h(e,t){let n=Math.max(0,e)/(t>0?t:5);return Math.min(22,5+Math.round(n*16))}function g(e,t,n,r){let i=t*n,a=Math.max(r/2,.5),o=new Float32Array(r*2+1),s=0;for(let e=-r;e<=r;e++){let t=Math.exp(-(e*e)/(2*a*a));o[e+r]=t,s+=t}for(let e=0;e<o.length;e++)o[e]/=s;let c=new Float32Array(i);for(let i=0;i<n;i++){let n=i*t;for(let i=0;i<t;i++){let a=0;for(let s=-r;s<=r;s++){let c=i+s;c<0?c=0:c>=t&&(c=t-1),a+=e[n+c]*o[s+r]}c[n+i]=a}}let l=new Uint8Array(i*4);for(let e=0;e<n;e++)for(let i=0;i<t;i++){let a=0;for(let s=-r;s<=r;s++){let l=e+s;l<0?l=0:l>=n&&(l=n-1),a+=c[l*t+i]*o[s+r]}let s=(e*t+i)*4;l[s+3]=a>255?255:a<0?0:Math.round(a)}let u=new L(l,t,n,Ge);return u.minFilter=E,u.magFilter=E,u.needsUpdate=!0,u}function _(e,t){if(!e.bakedAlpha)return;let n=h(t,e.dims.height);if(e.appliedRadius===n&&e.bakedTexture)return;let r=g(e.bakedAlpha,e.bakedW,e.bakedH,n);e.bakedTexture&&e.bakedTexture.dispose(),e.bakedTexture=r,e.appliedRadius=n,e.mesh.material.map=r,e.mesh.material.needsUpdate=!0}async function v(e,r){if(!t||typeof t.setRenderTarget!=`function`||!n)return null;let i=new Oe({color:0}),a=new V;a.overrideMaterial=i,r.updateWorldMatrix(!0,!1),e.updateWorldMatrix(!0,!0);let o=new Le().copy(r.matrixWorld).invert(),s=new gt;e.traverse(e=>{if(e.isMesh&&e.geometry){let t=new U(e.geometry,i);t.matrixAutoUpdate=!1,t.matrix.copy(o).multiply(e.matrixWorld),s.add(t)}}),s.updateMatrixWorld(!0);let c=new ae().setFromObject(s),l=Math.max(c.max.x-c.min.x,.01),u=Math.max(c.max.z-c.min.z,.01),d=(c.max.x+c.min.x)/2,f=(c.max.z+c.min.z)/2;s.position.set(-d,0,-f),s.updateMatrixWorld(!0),a.add(s);let p=l*m,h=u*m,g=Math.max(8,Math.round(h/p*256)),_=new ke(256,g,{minFilter:E,magFilter:E,depthBuffer:!0}),v=new M(-p/2,p/2,h/2,-h/2,.1,1e4);v.up.set(0,0,-1),v.position.set(0,1e3,0),v.lookAt(0,0,0);let y=t.getRenderTarget(),b=new at;t.getClearColor(b);let x=typeof t.getClearAlpha==`function`?t.getClearAlpha():1,S=!1,C=()=>{S||(S=!0,t.setRenderTarget(y),t.setClearColor(b,x))};try{t.setRenderTarget(_),t.setClearColor(0,0),t.clear(),t.render(a,v),C();let e=await n.readRenderTargetPixels(_,0,0,256,g);if(!e)return null;let r=new Uint8Array(256*g);for(let t=0;t<r.length;t++)r[t]=e[t*4+3];return{alpha:r,w:256,h:g,footprintX:p,footprintZ:h}}catch{return null}finally{C(),i.dispose(),_.dispose()}}function y(e){let t=null;return e.traverse(e=>{if(e.isLOD&&e.levels)for(let n of e.levels)n.object&&(t===null||n.distance<t.distance)&&(t=n)}),t}function b(e,t,n){if(t.baking)return;t.baking=!0,t.bakedDist=n.distance;let r=++p;t.bakeGen=r,v(n.object,e).then(t=>{let n=l.get(e);if(n&&(n.baking=!1),!t)return;let{alpha:i,w:o,h:s,footprintX:c,footprintZ:u}=t,d=n;a!==`contact`||!d||!d.mesh||d.bakeGen!==r||(d.bakedAlpha=i,d.bakedW=o,d.bakedH=s,d.appliedRadius=-1,d.bakedFootprint={x:c,z:u},C(e))}).catch(()=>{let t=l.get(e);t&&(t.baking=!1)})}function x(){return new Oe({color:0,map:s,transparent:!0,depthWrite:!1,opacity:0})}function S(e,t){if(a===`off`){e.userData.shadowDims=t||Zp;return}if(l.has(e)){C(e);return}let n=t||e.userData.shadowDims||Zp;e.userData.shadowDims=n;let r=new U(c,x());r.renderOrder=1,o.add(r);let i={mesh:r,dims:n};if(l.set(e,i),C(e),a===`contact`){let t=y(e);t&&b(e,i,t)}}function C(e){let t=l.get(e);if(!t)return;let n=t.dims,r=i();e.getWorldPosition(u);let a=u.y-r,o=Xp({lift:a,length:n.length,beam:n.beam,height:n.height}),{mesh:s}=t;if(s.visible=!o.hidden,o.hidden)return;s.position.set(u.x,r+.05,u.z),e.getWorldQuaternion(d),f.set(1,0,0).applyQuaternion(d);let c=Math.atan2(-f.z,f.x);if(s.rotation.set(-Math.PI/2,0,c),t.bakedFootprint){let e=o.scaleX/(n.length>0?n.length:10);s.scale.set(t.bakedFootprint.x*e,t.bakedFootprint.z*e,1),_(t,a)}else s.scale.set(o.scaleX,o.scaleZ,1);s.material.opacity=o.opacity}function w(e){let t=l.get(e);t&&(o.remove(t.mesh),t.mesh.material.dispose(),t.bakedTexture&&t.bakedTexture.dispose(),l.delete(e))}function T(e){for(let t of e)a!==`off`&&(l.has(t)?C(t):S(t,t.userData.shadowDims))}function D(){for(let{mesh:e,bakedTexture:t}of l.values())o.remove(e),e.material.dispose(),t&&t.dispose();l.clear()}function O(e){e!==a&&(a=e||`off`,D())}function k(e){if(a!==`contact`)return;let t=l.get(e);if(!t)return;let n=y(e);n&&b(e,t,n)}function ee(){if(a===`contact`)for(let[e,t]of l){let n=y(e);n&&(t.bakedDist===void 0||n.distance<t.bakedDist)&&b(e,t,n)}}function A(e){o.visible=!!e}function N(){D(),e.remove(o),c.dispose(),s.dispose()}return{add:S,remove:w,sync:C,syncAll:T,setMode:O,setGroundVisible:A,dispose:N,rebake:k,refreshBakes:ee}}var em=new mt,tm=new I,nm=5,rm=450,im=8,q=null,am=null,om=null,sm=!1,cm=null,lm=null,um=null,dm=null,fm=null,pm=!1,mm=null;function hm(e){q=e,gm(),_m(),Tm(),Om()}function gm(){let{gizmo:e,selectionVisuals:t,fleet:n,selection:r,settings:i}=q;e.onDragMove=()=>{if(pm){xm();return}t.syncToShips(),q.shadowManager?.syncAll(q.shipGroups)},e.onTransformEnd=a=>{let o=r.getIndices(),s=q.getShipGroups();if(q.getFleetContainer(),a){let i=e.getSnapshots(),a=n.getShips(),c=n.getTitles(),l=[];for(let e=0;e<o.length;e++){let t=s[o[e]];if(!t){l.push(null);continue}l.push({position:{x:t.position.x,y:t.position.y,z:t.position.z},rotation:{x:t.rotation.x,y:t.rotation.y,z:t.rotation.z}})}for(let e=0;e<o.length;e++){let t=s[o[e]],n=i[e];t&&n&&(t.position.copy(n.position),t.rotation.setFromQuaternion(n.quaternion))}t.syncToShips();let u=[];for(let e=0;e<o.length;e++){let t=o[e],r=l[e];r&&(n.add(a[t],c[t],void 0,r),u.push(n.getShips().length-1))}r.clear(),u.length>0&&r.addRange(u)}else{if(i.get(`layoutMode`)!==`manual`)i.set(`layoutMode`,`manual`);else for(let e of o){let t=s[e];if(!t)continue;let r=t.position,i=t.rotation;n.setTransform(e,{position:{x:r.x,y:r.y,z:r.z},rotation:{x:i.x,y:i.y,z:i.z}})}q.relayoutFleet(),q.shadowManager?.syncAll(q.shipGroups),t.updateAll()}K()},e.onReset=async a=>{let o=a.length;if(!await Jn(o===1?`Reset position for this ship?`:`Reset positions for `+o+` selected ships?`))return;let s=q.getShipGroups(),c=q.getFleetContainer();for(let e of a)i.get(`layoutMode`)===`manual`?n.setTransform(e,{position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0}}):n.setTransform(e,null),s[e]&&(s[e].position.set(0,0,0),s[e].rotation.set(0,0,0));q.relayoutFleet(),e.attachToSelection(r.getIndices(),c),t.rebuild(r.getIndices().map(e=>s[e]).filter(Boolean)),K()}}function _m(){let{selection:e,gizmo:t,editMode:n,selectionVisuals:r}=q;e.onChange(e=>{let i=q.getShipGroups(),a=q.getFleetContainer();n.getMode()===`edit`&&e.length>0?t.attachToSelection(e,a):t.detach();let o=e.map(e=>i[e]).filter(Boolean);r.rebuild(o)})}function vm(e){return((q.getCloudPickables?q.getCloudPickables():[])||[]).find(t=>t.userData&&t.userData.cloudId===e)||null}function ym(e){let t=vm(e);if(!t){q.gizmo.detach(),pm=!1;return}pm=!0,q.gizmo.attachToObjects([t],{onTransformEnd:()=>Cm(e,t)})}function bm(e){Sm();let t=vm(e);t&&(mm=new ln(t,6737151),mm.material.depthTest=!1,q.scene.add(mm),q.markDirty&&q.markDirty())}function xm(){mm&&(mm.update(),q.markDirty&&q.markDirty())}function Sm(){mm&&=(q.scene.remove(mm),mm.geometry&&mm.geometry.dispose&&mm.geometry.dispose(),mm.material&&mm.material.dispose&&mm.material.dispose(),null)}function Cm(e,t){if(!q.cloudStore)return;let n=t.position,r=t.rotation;q.cloudStore.update(e,{position:[n.x,n.y,n.z],rotation:[r.x,r.y,r.z]}),K()}function wm(e){if(!q.getCloudPickables||!q.cloudSelection)return!1;let t=q.getCloudPickables();if(!t||t.length===0)return!1;let n=e.intersectObjects(t,!0);if(n.length===0)return!1;let r=n[0].object,i=null;for(;r&&i==null;)i=r.userData&&r.userData.cloudId||null,r=r.parent;return i==null?!1:(q.cloudSelection.set(i),!0)}function Tm(){let{cloudSelection:e,cloudPropPanel:t,editMode:n,gizmo:r}=q;e&&(e.onChange(e=>{q.markDirty&&q.markDirty(),n.getMode()===`edit`&&e.length===1?(ym(e[0]),bm(e[0]),t&&t.show(e[0])):(Sm(),t&&t.hide(),pm&&=(r.detach(),!1))}),q.cloudStore&&q.cloudStore.onChange(()=>{let t=e.getIds();pm&&t.length===1&&!r.isDragging()&&(ym(t[0]),bm(t[0]))}))}function Em(){let{gizmo:e,selection:t}=q,n=q.getFleetContainer(),r=t.getIndices();r.length>0&&e.attachToSelection(r,n);let i=q.getDetailPanelState();i.open&&i.close&&i.close()}function Dm(){let{gizmo:e,selection:t}=q,n=t.getIndices();n.length>1&&t.set(n[0]),e.detach(),q.cloudSelection&&q.cloudSelection.clear()}function Om(){let{canvas:e,gizmo:t,selection:n,editMode:r,marquee:i}=q;function a(){om!==null&&(clearTimeout(om),om=null)}function o(r,o){a(),om=setTimeout(()=>{if(om=null,t.isDragging())return;sm=!0;let a=q.getCamera(),s=q.getFleetContainer(),c=e.getBoundingClientRect();tm.x=(r-c.left)/c.width*2-1,tm.y=-((o-c.top)/c.height)*2+1,em.setFromCamera(tm,a);let l=rp(em,s);if(navigator.vibrate&&navigator.vibrate(15),l){let e=s.children.indexOf(l.group);e>=0&&n.toggle(e)}else i.begin(r,o)},rm)}cm=e=>{let n=lr();n!==`orbit`&&n!==`pz`||(am={x:e.clientX,y:e.clientY,pointerType:e.pointerType||`mouse`},sm=!1,e.shiftKey&&!t.isDragging()&&r.getMode()===`edit`&&(am.shiftHeld=!0),(e.pointerType===`touch`||e.pointerType===`pen`)&&r.getMode()===`edit`&&!t.isDragging()&&o(e.clientX,e.clientY))},lm=o=>{if(a(),!am)return;if(sm){if(sm=!1,i.isActive()){let e=[],t=[];typeof i.endWithAnnotations==`function`?{shipIndices:e,annotationIds:t}=i.endWithAnnotations(o.clientX,o.clientY):e=i.end(o.clientX,o.clientY),e.length>0&&n.addRange(e),t.length>0&&q.annotationSelection&&q.annotationSelection.addRange(t)}am=null;return}if(i.isActive()){let e=[],t=[];typeof i.endWithAnnotations==`function`?{shipIndices:e,annotationIds:t}=i.endWithAnnotations(o.clientX,o.clientY):e=i.end(o.clientX,o.clientY),e.length>0&&n.addRange(e),t.length>0&&q.annotationSelection&&q.annotationSelection.addRange(t),am=null;return}let s=o.clientX-am.x,c=o.clientY-am.y,l=Math.sqrt(s*s+c*c);if(am=null,l>nm||t.isDragging())return;let u=q.getCamera(),d=q.getFleetContainer(),f=e.getBoundingClientRect();tm.x=(o.clientX-f.left)/f.width*2-1,tm.y=-((o.clientY-f.top)/f.height)*2+1,em.setFromCamera(tm,u);let p=rp(em,d);if(p){let e=d.children.indexOf(p.group);if(e>=0){r.getMode()===`edit`?o.ctrlKey||o.metaKey?n.toggle(e):o.shiftKey?n.add(e):n.set(e):n.set(e);let t=q.getOnShipClick();if(t){let n=q.fleet.getShips(),r=q.getShipGroups(),i=n[e],a=r[e];i&&a&&t(i,a,e)}}}else if(!(r.getMode()===`edit`&&wm(em))&&!o.shiftKey&&!o.ctrlKey&&!o.metaKey){n.clear(),q.cloudSelection&&q.cloudSelection.clear();let e=q.getDetailPanelState();e.open&&e.close&&e.close(),q.cancelPickMode&&q.cancelPickMode()}},um=t=>{if(!am)return;if(om!==null){let e=t.clientX-am.x,n=t.clientY-am.y;Math.sqrt(e*e+n*n)>im&&a()}let n=q.getCamera(),r=q.getFleetContainer();if(am.shiftHeld&&!i.isActive()){let a=t.clientX-am.x,o=t.clientY-am.y;if(Math.sqrt(a*a+o*o)>nm){let t=e.getBoundingClientRect();tm.x=(am.x-t.left)/t.width*2-1,tm.y=-((am.y-t.top)/t.height)*2+1,em.setFromCamera(tm,n),rp(em,r)||i.begin(am.x,am.y)}}i.isActive()&&i.update(t.clientX,t.clientY)},fm=e=>{if(e.target.tagName===`INPUT`||e.target.tagName===`TEXTAREA`||e.target.tagName===`SELECT`)return;let i=lr();if(!(i!==`orbit`&&i!==`pz`)&&r.getMode()===`edit`){if(e.key===`Delete`&&q.cloudSelection&&q.cloudSelection.count()===1){let e=q.cloudSelection.getIds()[0];q.cloudStore&&q.cloudStore.remove(e),q.cloudSelection.clear(),K();return}(e.key===`g`||e.key===`G`)&&n.count()>0&&t.setMode(`translate`),(e.key===`r`||e.key===`R`)&&n.count()>0&&t.setMode(`rotate`),(e.key===`t`||e.key===`T`)&&n.count()>0&&t.toggleSpace()}},dm=()=>{a(),am=null,sm=!1},e.addEventListener(`pointerdown`,cm),e.addEventListener(`pointerup`,lm),e.addEventListener(`pointermove`,um),e.addEventListener(`pointercancel`,dm),e.addEventListener(`lostpointercapture`,dm),document.addEventListener(`keydown`,fm)}var km=new Set([`text`,`arrow`,`line`,`rectangle`,`callout`,`group`,`shipLabel`,`statsCard`,`dimensionLine`,`logo`]),Am=new Set([`screen`,`world`,`object`]),jm=new Set([`solid`,`dashed`,`dotted`]),Mm={color:`#ffffff`,width:2,dash:`solid`},Nm={borderColor:`#ffffff`,borderWidth:2,fillColor:null,dash:`solid`,mode:`full`},Pm={boxBorder:`#ffffff`,boxFill:`rgba(0,0,0,0.55)`,leaderDash:`solid`,leaderColor:`#ffffff`,font:``},Fm={color:`#ffffff`,width:2,dash:`solid`},Im={showName:!0,showVariant:!1,showManufacturer:!1},Lm={fields:null},Rm={unit:`meters`,precision:1,showValue:!0};function zm(){return typeof crypto<`u`&&typeof crypto.randomUUID==`function`?crypto.randomUUID():`a_`+Math.random().toString(36).slice(2,10)+Date.now().toString(36)}function Bm(e){e&&e.anchor&&typeof e.anchor==`object`&&(e.anchor.mode||(e.anchor={...e.anchor,mode:`screen`,offset:e.anchor.offset||{x:0,y:0}}));let t=e.type;return(t===`arrow`||t===`line`)&&(!e.style||typeof e.style!=`object`?e.style={...Mm}:(e.style.color||(e.style.color=Mm.color),typeof e.style.width!=`number`&&(e.style.width=Mm.width),jm.has(e.style.dash)||(e.style.dash=Mm.dash)),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`rectangle`&&(!e.style||typeof e.style!=`object`?e.style={...Nm}:(e.style.borderColor||(e.style.borderColor=Nm.borderColor),typeof e.style.borderWidth!=`number`&&(e.style.borderWidth=Nm.borderWidth),Object.prototype.hasOwnProperty.call(e.style,`fillColor`)||(e.style.fillColor=null),jm.has(e.style.dash)||(e.style.dash=Nm.dash),e.style.mode!==`full`&&e.style.mode!==`corners`&&(e.style.mode=Nm.mode)),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`callout`&&(!e.style||typeof e.style!=`object`?e.style={...Pm}:(e.style.boxBorder||(e.style.boxBorder=Pm.boxBorder),Object.prototype.hasOwnProperty.call(e.style,`boxFill`)||(e.style.boxFill=Pm.boxFill),jm.has(e.style.leaderDash)||(e.style.leaderDash=Pm.leaderDash),e.style.leaderColor||(e.style.leaderColor=Pm.leaderColor),typeof e.style.font!=`string`&&(e.style.font=``)),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`shipLabel`&&(e.content={...Im,...e.content||{}},(!e.geometry||typeof e.geometry!=`object`)&&(e.geometry={x:0,y:0}),typeof e.geometry.x!=`number`&&(e.geometry.x=0),typeof e.geometry.y!=`number`&&(e.geometry.y=0),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`statsCard`&&(e.content={...Lm,...e.content||{}},e.content.fields!==null&&!Array.isArray(e.content.fields)&&(e.content.fields=null),(!e.geometry||typeof e.geometry!=`object`)&&(e.geometry={x:0,y:0}),typeof e.geometry.x!=`number`&&(e.geometry.x=0),typeof e.geometry.y!=`number`&&(e.geometry.y=0),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`logo`&&((!e.geometry||typeof e.geometry!=`object`)&&(e.geometry={x:0,y:0}),typeof e.geometry.x!=`number`&&(e.geometry.x=0),typeof e.geometry.y!=`number`&&(e.geometry.y=0),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),t===`dimensionLine`&&(e.content={...Rm,...e.content||{}},e.content.unit!==`meters`&&e.content.unit!==`feet`&&(e.content.unit=`meters`),typeof e.content.precision!=`number`&&(e.content.precision=1),!e.style||typeof e.style!=`object`?e.style={...Fm}:(e.style.color||(e.style.color=Fm.color),typeof e.style.width!=`number`&&(e.style.width=Fm.width),jm.has(e.style.dash)||(e.style.dash=Fm.dash)),(!e.overrides||typeof e.overrides!=`object`)&&(e.overrides={})),e}function Vm(e){if(!e||typeof e!=`object`)throw Error(`annotation-store: record must be an object`);if(!km.has(e.type))throw Error(`annotation-store: unsupported type `+e.type);if(e.type===`group`){if(typeof e.name!=`string`)throw Error(`annotation-store: group requires string name`);return}if(!e.anchor||typeof e.anchor!=`object`)throw Error(`annotation-store: record.anchor required`);let t=e.anchor.mode;if(!Am.has(t))throw Error(`annotation-store: unsupported anchor.mode `+t);if(t===`world`){let t=e.anchor.point;if(!t||typeof t.x!=`number`||typeof t.y!=`number`||typeof t.z!=`number`)throw Error(`annotation-store: world anchor requires anchor.point {x,y,z}`)}if(t===`object`&&(typeof e.anchor.shipId!=`string`||!e.anchor.shipId))throw Error(`annotation-store: object anchor requires anchor.shipId`);let n=e.type;if(n===`text`){if(!e.geometry||typeof e.geometry.x!=`number`||typeof e.geometry.y!=`number`)throw Error(`annotation-store: text record.geometry {x,y} required`);if(e.geometry.w!==void 0&&(typeof e.geometry.w!=`number`||e.geometry.w<=0))throw Error(`annotation-store: text geometry.w must be a positive number when set`);if(e.geometry.h!==void 0&&(typeof e.geometry.h!=`number`||e.geometry.h<=0))throw Error(`annotation-store: text geometry.h must be a positive number when set`);if(!e.content||typeof e.content.text!=`string`)throw Error(`annotation-store: text annotation requires content.text`)}if(n===`arrow`||n===`line`){let t=e.geometry;if(!t||!t.p1||typeof t.p1.x!=`number`||typeof t.p1.y!=`number`||!t.p2||typeof t.p2.x!=`number`||typeof t.p2.y!=`number`)throw Error(`annotation-store: arrow/line record.geometry {p1:{x,y}, p2:{x,y}} required`)}if(n===`rectangle`){let t=e.geometry;if(!t||typeof t.x!=`number`||typeof t.y!=`number`||typeof t.w!=`number`||typeof t.h!=`number`)throw Error(`annotation-store: rectangle record.geometry {x,y,w,h} required`)}if(n===`callout`){let t=e.geometry;if(!t||typeof t.x!=`number`||typeof t.y!=`number`||typeof t.boxW!=`number`||typeof t.boxH!=`number`||!t.leaderTo||typeof t.leaderTo.x!=`number`||typeof t.leaderTo.y!=`number`)throw Error(`annotation-store: callout record.geometry {x,y,boxW,boxH,leaderTo:{x,y}} required`);if(!e.content||typeof e.content.text!=`string`)throw Error(`annotation-store: callout annotation requires content.text`)}if(n===`shipLabel`||n===`statsCard`){if(!e.geometry||typeof e.geometry.x!=`number`||typeof e.geometry.y!=`number`)throw Error(`annotation-store: `+n+` geometry {x,y} required`);if(!e.content||typeof e.content!=`object`)throw Error(`annotation-store: `+n+` content required`)}if(n===`logo`&&(!e.geometry||typeof e.geometry.x!=`number`||typeof e.geometry.y!=`number`))throw Error(`annotation-store: logo geometry {x,y} required`);if(n===`dimensionLine`){let t=e.geometry;if(!t||!t.p1||typeof t.p1.x!=`number`||typeof t.p1.y!=`number`||!t.p2||typeof t.p2.x!=`number`||typeof t.p2.y!=`number`)throw Error(`annotation-store: dimensionLine geometry {p1:{x,y}, p2:{x,y}} required`)}}function Hm(e){return JSON.parse(JSON.stringify(e))}function Um(){let e=new Map,t=new Set,n=0;function r(){if(!(n>0))for(let e of t)try{e()}catch(e){console.warn(`annotation-store listener error:`,e)}}function i(t){let n=Hm(t);if(n.id||=zm(),Bm(n),Vm(n),e.has(n.id))throw Error(`annotation-store: duplicate id `+n.id);return e.set(n.id,n),r(),n.id}function a(t){if(!e.has(t))return!1;let n=e.get(t);if(n.type===`group`){let r=n.parentGroupId||null;for(let n of e.values())n.parentGroupId===t&&(n.parentGroupId=r)}return e.delete(t),r(),!0}function o(t,n){let i=e.get(t);if(!i)return!1;let a={...i,...n};return n.geometry&&(a.geometry={...i.geometry,...n.geometry}),n.content&&(a.content={...i.content,...n.content}),n.anchor&&(a.anchor={...i.anchor,...n.anchor}),n.style===null?a.style={}:n.style&&(a.style={...i.style||{},...n.style}),n.overrides===null?a.overrides={}:n.overrides&&(a.overrides={...i.overrides||{},...n.overrides}),Vm(a),e.set(t,a),r(),!0}function s(t){let n=e.get(t);return n?Hm(n):null}function c(){return Array.from(e.values()).map(Hm)}function l(){e.size!==0&&(e.clear(),r())}function u(){return{annotations:c()}}function d(t){n++;try{e.clear();let n=t&&Array.isArray(t.annotations)?t.annotations:[];for(let t of n){let n=Hm(t);n.id||=zm(),Bm(n);try{Bm(n),Vm(n),e.set(n.id,n)}catch(e){console.warn(`annotation-store: skipping invalid record on deserialize:`,e.message)}}}finally{n--}r()}function f(e){return t.add(e),()=>t.delete(e)}function p(){return e.size}function m(t,i=[]){let a=i.filter(t=>e.has(t)),o=null;if(a.length>0){let t=e.get(a[0]).parentGroupId||null;a.every(n=>(e.get(n).parentGroupId||null)===t)&&(o=t)}let s=zm(),c={id:s,type:`group`,name:t,parentGroupId:o,overrides:{},visible:!0,locked:!1};Vm(c),n++;try{e.set(s,c);for(let t of a){let n=e.get(t);n.parentGroupId=s}}finally{n--}return r(),s}function h(t,n){let i=e.get(t);if(!i)return!1;let a=n||null;if(a){let n=e.get(a);if(!n||n.type!==`group`)return!1;let r=n;for(;r;){if(r.id===t)return!1;r=r.parentGroupId?e.get(r.parentGroupId):null}}return(i.parentGroupId||null)===a?!0:(i.parentGroupId=a,r(),!0)}function g(t){let i=e.get(t);if(!i||i.type!==`group`)return!1;let a=i.parentGroupId||null;n++;try{for(let n of e.values())n.parentGroupId===t&&(n.parentGroupId=a);e.delete(t)}finally{n--}return r(),!0}function _(t){let n=t||null;return Array.from(e.values()).filter(e=>(e.parentGroupId||null)===n).map(Hm)}function v(t){let n=e.get(t);if(!n)return[];let r=[],i=n.parentGroupId?e.get(n.parentGroupId):null,a=new Set;for(;i&&!a.has(i.id);)a.add(i.id),r.push(Hm(i)),i=i.parentGroupId?e.get(i.parentGroupId):null;return r.reverse(),r}function y(t){let n=[];function r(t){for(let i of e.values())(i.parentGroupId||null)===t&&(i.type===`group`?r(i.id):n.push(Hm(i)))}return r(t),n}function b(t){let n=[];function r(t){for(let i of e.values())(i.parentGroupId||null)===t&&(n.push(Hm(i)),i.type===`group`&&r(i.id))}return r(t),n}function x(t,n){if(!e.has(t))return!1;let i=e.get(t),a=i.parentGroupId||null;if(n){let r=e.get(n);if(!r||(r.parentGroupId||null)!==a||t===n)return!1}let o=Array.from(e.entries()).filter(([e])=>e!==t),s=o.length;n&&(s=o.findIndex(([e])=>e===n),s<0&&(s=o.length)),o.splice(s,0,[t,i]),e.clear();for(let[t,n]of o)e.set(t,n);return r(),!0}return{add:i,remove:a,update:o,get:s,list:c,clear:l,serialize:u,deserialize:d,onChange:f,size:p,createGroup:m,setParent:h,ungroup:g,getChildren:_,getGroupChain:v,getDescendantLeaves:y,getDescendantAll:b,reorderSibling:x}}function Wm(e,t,n){let r=t.projectionMatrix.elements,i=t.matrixWorldInverse.elements,a=e.x,o=e.y,s=e.z,c=i[0]*a+i[4]*o+i[8]*s+i[12],l=i[1]*a+i[5]*o+i[9]*s+i[13],u=i[2]*a+i[6]*o+i[10]*s+i[14],d=i[3]*a+i[7]*o+i[11]*s+i[15],f=r[0]*c+r[4]*l+r[8]*u+r[12]*d,p=r[1]*c+r[5]*l+r[9]*u+r[13]*d,m=r[3]*c+r[7]*l+r[11]*u+r[15]*d;if(m<=0)return null;let h=f/m,g=p/m;return{x:(h*.5+.5)*n.width,y:(1-(g*.5+.5))*n.height}}function Gm(e,{camera:t,viewport:n,getShipTransform:r}){let i=e.anchor||{},a=i.mode||`screen`,o=i.offset||{x:0,y:0};if(a===`screen`)return{x:o.x,y:o.y,valid:!0};if(a===`world`){let e=Wm(i.point||{x:0,y:0,z:0},t,n);return e?{x:e.x+o.x,y:e.y+o.y,valid:!0}:{x:0,y:0,valid:!1}}if(a===`object`){let e=i.shipId;if(!e)return{x:0,y:0,valid:!1};let a=r(e);if(!a)return{x:0,y:0,valid:!1};let s=Wm(a,t,n);return s?{x:s.x+o.x,y:s.y+o.y,valid:!0}:{x:0,y:0,valid:!1}}return{x:0,y:0,valid:!1}}function Km(){let e=new Set,t=null;return{getFocalId(){return t},setFocalId(e){t=e},has(t){return e.has(t)},getIds(){return[...e]},size(){return e.size},replace(n,r){e.clear();for(let t of n||[])e.add(t);t=r},clear(){e.clear(),t=null}}}function qm(e,t){let n=e.record.type===`callout`;if(e.record.type!==`text`&&!n)return;let r=e.el;if(!r||r.classList.contains(`editing`))return;r.classList.add(`editing`);let i=r.querySelector(n?`.annotation-callout-text`:`.annotation-text`),a=e.record.content.text,o=document.createElement(`input`);o.type=`text`,o.className=`annotation-input`,o.value=a,i.replaceWith(o),o.focus(),o.select();function s(e){if(!r.classList.contains(`editing`))return;r.classList.remove(`editing`);let i=e?o.value:a,s=document.createElement(`span`);s.className=n?`annotation-callout-text`:`annotation-text`,s.textContent=i,o.replaceWith(s),e&&i!==a&&t(i)}o.addEventListener(`blur`,()=>s(!0)),o.addEventListener(`keydown`,e=>{e.stopPropagation(),e.key===`Enter`?(e.preventDefault(),s(!0)):e.key===`Escape`&&(e.preventDefault(),s(!1))})}function Jm({container:e,getEntry:t,getResolvedStyle:n=null,computeDimLabel:r,emitStyleChange:i,emitRequestMenu:a}){let o=null,s=null;function c(){o&&=(o.remove(),null),s=null}function l(t,l){c();let d=document.createElement(`div`);d.className=`annotation-style-panel`;let f=()=>{let e=document.createElement(`button`);e.type=`button`,e.className=`asp-menu-btn`,e.setAttribute(`title`,`More actions`),e.setAttribute(`aria-label`,`More actions`),e.innerHTML=`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,e.addEventListener(`click`,n=>{n.stopPropagation();let r=e.getBoundingClientRect();a(t,{clientX:r.right,clientY:r.bottom})}),d.appendChild(e)},p=l.type,m=l.style||{},h=p===`text`||p===`shipLabel`||p===`statsCard`,g=``;if(h){let r={};try{n&&(r=n(l)||{})}catch{}let a=l.overrides&&l.overrides[`text.color`]||r.color||`#ffffff`;g+=`<label class="asp-label">Color
        <input type="color" class="asp-color asp-text-color" value="${Ym(a)}">
      </label>`;let c=[[``,`Default`],[`'Rajdhani', sans-serif`,`Rajdhani`],[`'Orbitron', sans-serif`,`Orbitron`],[`'Inter', sans-serif`,`Inter`],[`'Roboto Mono', monospace`,`Mono`],[`serif`,`Serif`]],p=l.overrides&&l.overrides[`text.fontFamily`]||``;g+=`<label class="asp-label">Font
        <select class="asp-select asp-text-font">
          ${c.map(([e,t])=>`<option value="${e}"${p===e?` selected`:``}>${t}</option>`).join(``)}
        </select>
      </label>`,d.innerHTML=g,f();let m=d.querySelector(`.asp-text-color`);m&&m.addEventListener(`input`,()=>{i(t,{_overridePath:`text.color`,_overrideValue:m.value})});let h=d.querySelector(`.asp-text-font`);h&&h.addEventListener(`change`,()=>{i(t,{_overridePath:`text.fontFamily`,_overrideValue:h.value||null})}),e.appendChild(d),o=d,s=t,u();return}let _=p===`rectangle`?m.borderColor||`#ffffff`:p===`callout`?m.leaderColor||`#ffffff`:m.color||`#ffffff`;if(g+=`<label class="asp-label">Stroke
      <input type="color" class="asp-color asp-stroke-color" value="${Ym(_)}">
    </label>`,p===`rectangle`){let e=m.fillColor||`#000000`,t=!!m.fillColor;g+=`<label class="asp-label"><input type="checkbox" class="asp-fill-check"${t?` checked`:``}> Fill
        <input type="color" class="asp-color asp-fill-color" value="${Ym(e)}" ${t?``:`disabled`}>
      </label>`}if(p===`callout`){let e=Zm(m.boxFill||`rgba(0,0,0,0.55)`);g+=`<label class="asp-label">Box Fill
        <input type="color" class="asp-color asp-fill-color" value="${e.hex}">
        <input type="range" class="asp-fill-alpha" min="0" max="1" step="0.05" value="${e.alpha}" style="width:60px;" title="Alpha">
      </label>`}let v=p===`callout`?m.leaderDash||`solid`:m.dash||`solid`;if(g+=`<label class="asp-label">Dash
      <select class="asp-select asp-dash">
        <option value="solid"${v===`solid`?` selected`:``}>Solid</option>
        <option value="dashed"${v===`dashed`?` selected`:``}>Dashed</option>
        <option value="dotted"${v===`dotted`?` selected`:``}>Dotted</option>
      </select>
    </label>`,(p===`arrow`||p===`line`)&&(g+=`<label class="asp-label">Width
        <select class="asp-select asp-width">
          ${[1,2,3,4].map(e=>`<option value="${e}"${(m.width||2)===e?` selected`:``}>${e}px</option>`).join(``)}
        </select>
      </label>`),p===`rectangle`){let e=m.mode||`full`;g+=`<label class="asp-label">Style
        <select class="asp-select asp-rect-mode">
          <option value="full"${e===`full`?` selected`:``}>Full</option>
          <option value="corners"${e===`corners`?` selected`:``}>Corners</option>
        </select>
      </label>`}if(p===`dimensionLine`){let e=l.content&&l.content.label||``,t=l.content&&l.content.unit||`meters`,n=r({...l,content:{...l.content,label:``}})||`auto`;g+=`<label class="asp-label">Label
        <input type="text" class="asp-input asp-dim-label" value="${Xm(e)}" placeholder="${Xm(n)}" style="width:90px;">
      </label>`,g+=`<label class="asp-label">Unit
        <select class="asp-select asp-dim-unit">
          <option value="meters"${t===`meters`?` selected`:``}>m</option>
          <option value="feet"${t===`feet`?` selected`:``}>ft</option>
        </select>
      </label>`}d.innerHTML=g,f();let y=d.querySelector(`.asp-stroke-color`);y&&y.addEventListener(`input`,()=>{let e=p===`rectangle`?`borderColor`:p===`callout`?`leaderColor`:`color`,n=p===`callout`?{boxBorder:y.value}:{};i(t,{[e]:y.value,...n})});let b=d.querySelector(`.asp-fill-check`),x=d.querySelector(`.asp-fill-color`);if(b&&x)b.addEventListener(`change`,()=>{x.disabled=!b.checked,i(t,{fillColor:b.checked?x.value:null})}),x.addEventListener(`input`,()=>{b.checked&&i(t,{fillColor:x.value})});else if(x&&p===`callout`){let e=d.querySelector(`.asp-fill-alpha`),n=()=>{let n=e?parseFloat(e.value):1;i(t,{boxFill:Qm(x.value,n)})};x.addEventListener(`input`,n),e&&e.addEventListener(`input`,n)}let S=d.querySelector(`.asp-dash`);S&&S.addEventListener(`change`,()=>{i(t,{[p===`callout`?`leaderDash`:`dash`]:S.value})});let C=d.querySelector(`.asp-width`);C&&C.addEventListener(`change`,()=>{i(t,{width:Number(C.value)})});let w=d.querySelector(`.asp-rect-mode`);w&&w.addEventListener(`change`,()=>{i(t,{mode:w.value})});let T=d.querySelector(`.asp-dim-label`);T&&T.addEventListener(`input`,()=>{i(t,{_contentPath:`label`,_contentValue:T.value})});let E=d.querySelector(`.asp-dim-unit`);E&&E.addEventListener(`change`,()=>{i(t,{_contentPath:`unit`,_contentValue:E.value})}),e.appendChild(d),o=d,s=t,u()}function u(){if(!o||!s)return;let e=t(s);if(!e)return;let n=10,r=10;if(e.svgGroup)try{let t=e.svgGroup.getBBox();t&&(t.width>0||t.height>0)&&(n=Math.max(0,t.x),r=Math.max(0,t.y+t.height+6))}catch{}else e.el&&(n=parseInt(e.el.style.left)||0,r=(parseInt(e.el.style.top)||0)+(e.el.offsetHeight||30)+4);o.style.left=n+`px`,o.style.top=r+`px`}return{show:l,hide:c,position:u,getTargetId(){return s},isOpen(){return o!=null},containsActiveElement(){return!!(o&&o.contains(document.activeElement))}}}function Ym(e){return!e||!e.startsWith(`#`)?`#ffffff`:e.length===4?`#`+e[1]+e[1]+e[2]+e[2]+e[3]+e[3]:e.slice(0,7)}function Xm(e){return e==null?``:String(e).replace(/&/g,`&amp;`).replace(/"/g,`&quot;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`)}function Zm(e){if(!e)return{hex:`#000000`,alpha:1};if(e.startsWith(`#`)){if(e.length===9){let t=parseInt(e.slice(7,9),16)/255;return{hex:e.slice(0,7),alpha:isFinite(t)?t:1}}return{hex:Ym(e),alpha:1}}let t=e.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/i);if(!t)return{hex:`#000000`,alpha:1};let n=e=>Math.max(0,Math.min(255,+e)).toString(16).padStart(2,`0`),r=t[4]==null?1:+t[4];return{hex:`#`+n(t[1])+n(t[2])+n(t[3]),alpha:isFinite(r)?r:1}}function Qm(e,t){let n=Ym(e);return`rgba(${parseInt(n.slice(1,3),16)},${parseInt(n.slice(3,5),16)},${parseInt(n.slice(5,7),16)},${Math.max(0,Math.min(1,+t))})`}function $m(e,t=6){return!e||e<=0?0:e/2+t}function eh(e){let t=e.type;return t===`arrow`||t===`line`||t===`dimensionLine`?{p1:{...e.geometry.p1},p2:{...e.geometry.p2}}:t===`rectangle`?{x:e.geometry.x,y:e.geometry.y,w:e.geometry.w,h:e.geometry.h}:t===`callout`?{x:e.geometry.x,y:e.geometry.y,boxW:e.geometry.boxW,boxH:e.geometry.boxH,leaderTo:e.geometry.leaderTo?{...e.geometry.leaderTo}:null}:null}function th(e,t,n){let{originX:r,originY:i,originW:a,originH:o,corner:s}=e;return s===`nw`?(r+=t,i+=n,a-=t,o-=n):s===`ne`?(a+=t,i+=n,o-=n):s===`sw`?(r+=t,a-=t,o+=n):s===`se`&&(a+=t,o+=n),a<10&&((s===`nw`||s===`sw`)&&(r-=10-a),a=10),o<10&&((s===`nw`||s===`ne`)&&(i-=10-o),o=10),{x:Math.round(r),y:Math.round(i),w:Math.round(a),h:Math.round(o)}}function nh({x:e,y:t,w:n,h:r}){return{x:e,y:t,boxW:n,boxH:r}}function rh(e,t,n,r,i=null){let a=t===`p1`?e.p2:e.p1,o=i||{x:a.x,y:a.y};return{p1:t===`p1`?{x:n,y:r}:o,p2:t===`p2`?{x:n,y:r}:o}}function ih(e,t,n,r,i,a){let o=e+n/2,s=t+r/2,c=i-o,l=a-s;if(c===0&&l===0)return{x:o,y:t};let u=c===0?1/0:n/2/Math.abs(c),d=l===0?1/0:r/2/Math.abs(l),f=Math.min(u,d);return{x:Math.round(o+c*f),y:Math.round(s+l*f)}}function ah(e,t,n,r){return{dx:r&&typeof r.x==`number`?r.x-e.x:t,dy:r&&typeof r.y==`number`?r.y-e.y:n}}function oh(e,t,n,r,i=10){let a=Math.atan2(r-t,n-e);return`${n-i*Math.cos(a-Math.PI/7)},${r-i*Math.sin(a-Math.PI/7)} ${n},${r} ${n-i*Math.cos(a+Math.PI/7)},${r-i*Math.sin(a+Math.PI/7)}`}function sh(e,t,n=6){let r=Math.atan2(t.y-e.y,t.x-e.x),i=-Math.sin(r),a=Math.cos(r);return[e,t].map(e=>({x1:e.x-i*n,y1:e.y-a*n,x2:e.x+i*n,y2:e.y+a*n}))}function ch(e,t,n){let r=(e.x+t.x)/2,i=(e.y+t.y)/2,a=t.x-e.x,o=t.y-e.y,s=Math.sqrt(a*a+o*o)||1,c=a/s,l=o/s,u=Math.atan2(o,a)*180/Math.PI;u>90?u-=180:u<-90&&(u+=180);let d=Math.min($m(n),s/2);return{mid:{x:r,y:i},angleDeg:u,segA:{x1:e.x,y1:e.y,x2:r-c*d,y2:i-l*d},segB:{x1:r+c*d,y1:i+l*d,x2:t.x,y2:t.y},ticks:sh(e,t)}}function lh(e,t){if(!e||!e.content||e.content.showValue===!1)return``;let n=e.content;if(typeof n.label==`string`&&n.label.length>0){let e=n.label.trim();return/^-?\d+(\.\d+)?$/.test(e)?e+(n.unit===`feet`?` ft`:` m`):n.label}let r=e.geometry.p1,i=e.geometry.p2,a=e=>{if(!e)return null;if(e.shipUid&&e.kind&&t){let n=t(e.shipUid,e.kind);if(n)return n}return e.world||null},o=a(r.snapTo),s=a(i.snapTo),c=null;if(o&&s){let e=s.x-o.x,t=s.y-o.y,n=s.z-o.z;c=Math.sqrt(e*e+t*t+n*n)}if(c==null)return``;let l=n.unit===`feet`?c*3.28084:c,u=n.unit===`feet`?` ft`:` m`,d=typeof n.precision==`number`?n.precision:1;return l.toFixed(d)+u}function uh(e,t,n,r){return{nw:[e,t],ne:[e+n,t],sw:[e,t+r],se:[e+n,t+r]}}function dh(e,t,n,r,i){return[{cls:`ann-corner-nw`,lines:[[e,t,e+i,t],[e,t,e,t+i]]},{cls:`ann-corner-ne`,lines:[[e+n,t,e+n-i,t],[e+n,t,e+n,t+i]]},{cls:`ann-corner-sw`,lines:[[e,t+r,e+i,t+r],[e,t+r,e,t+r-i]]},{cls:`ann-corner-se`,lines:[[e+n,t+r,e+n-i,t+r],[e+n,t+r,e+n,t+r-i]]}]}function fh({container:e,getEntry:t,selection:n,emit:r,notifyPointerDown:i,notifyContextMenu:a,getSnapResolver:o,liveDragging:s,live:c,applyDeltaForType:l,requestInlineEdit:u}){function d(e,t){e.addEventListener(`pointerdown`,r=>{e.classList.contains(`editing`)||r.button!==0&&r.button!==2||(r.stopPropagation(),i(t,r)||(!n.has(t)||n.size()>1)&&n.setSelectedIds([t]))}),e.addEventListener(`contextmenu`,e=>{e.preventDefault(),e.stopPropagation(),n.has(t)||n.setSelectedIds([t]),a(t,e)})}function f(e,t){e.addEventListener(`dblclick`,e=>{e.stopPropagation(),u(t)})}function p(e,i){let a=null;e.addEventListener(`pointerdown`,o=>{if(e.classList.contains(`editing`)||o.button!==0)return;let s=t(i);if(!s)return;let c=s.record.anchor&&s.record.anchor.mode||`screen`,l=s.record.anchor&&s.record.anchor.offset||{x:0,y:0},u=n.has(i)?n.getIds():[i],d=u.length>1,f=new Map;for(let e of u){let n=t(e);if(!n)continue;let r=n.record.anchor&&n.record.anchor.mode||`screen`,i=n.record.anchor&&n.record.anchor.offset||{x:0,y:0};f.set(e,r===`screen`?{x:n.record.geometry.x,y:n.record.geometry.y}:{x:i.x,y:i.y})}a={pointerId:o.pointerId,startX:o.clientX,startY:o.clientY,originX:c===`screen`?s.record.geometry.x:l.x,originY:c===`screen`?s.record.geometry.y:l.y,anchorMode:c,anchorId:i,anchorOrigin:f.get(i),ids:u,origins:f,moved:!1,isMulti:d};for(let e of u){let n=t(e);!n||!n.el||(n.record.anchor&&n.record.anchor.mode||`screen`)!==`screen`&&(n._dragAnchorBase={x:parseFloat(n.el.style.left)||0,y:parseFloat(n.el.style.top)||0})}e.setPointerCapture(o.pointerId),r(`moveStart`,u)}),e.addEventListener(`pointermove`,n=>{if(!a||n.pointerId!==a.pointerId||!a.anchorOrigin)return;let i=n.clientX-a.startX,s=n.clientY-a.startY;if(!a.moved&&(Math.abs(i)>2||Math.abs(s)>2)&&(a.moved=!0,e.classList.add(`dragging`)),!a.moved)return;let c=o(),l=null;if(c&&!n.altKey&&a.anchorOrigin){let e=a.anchorOrigin.x+i,t=a.anchorOrigin.y+s,r=c({anchorId:a.anchorId,ids:a.ids,x:e,y:t,dx:i,dy:s,altKey:n.altKey});r&&({dx:i,dy:s}=ah(a.anchorOrigin,i,s,r),l=r)}let u=[];for(let e of a.ids){let n=a.origins.get(e);if(!n)continue;let r=t(e);if(!r)continue;let o=n.x+i,c=n.y+s;if((r.record.anchor&&r.record.anchor.mode||`screen`)===`screen`)r.el.style.left=o+`px`,r.el.style.top=c+`px`,r._dragDelta=null;else{r._dragDelta={x:i,y:s};let e=parseFloat(r.el.style.left)||0,t=parseFloat(r.el.style.top)||0;r.el.style.left=(r._dragAnchorBase?r._dragAnchorBase.x+i:e)+`px`,r.el.style.top=(r._dragAnchorBase?r._dragAnchorBase.y+s:t)+`px`}u.push({id:e,x:o,y:c})}r(`moveLive`,u,l)});function s(n){if(!a||n.pointerId!==a.pointerId)return;let o=a.moved,s=a.anchorMode,c=a.isMulti;e.classList.remove(`dragging`);try{e.releasePointerCapture(a.pointerId)}catch{}let l=n.clientX-a.startX,u=n.clientY-a.startY,d=a.ids,f=a.origins;for(let e of d){let n=t(e);n&&(n._dragDelta=null,n._dragAnchorBase=null)}if(a=null,o){let e=f.get(i);e&&r(`move`,i,{x:e.x+l,y:e.y+u,anchorMode:s});let n=[];for(let e of d){let r=f.get(e),i=t(e);if(!r||!i)continue;let a=parseFloat(i.el.style.left)||r.x+l,o=parseFloat(i.el.style.top)||r.y+u;n.push({id:e,x:a,y:o})}r(`moveEnd`,n),c&&r(`moveGroup`,{ids:[...d],dx:l,dy:u})}}e.addEventListener(`pointerup`,s),e.addEventListener(`pointercancel`,s)}function m(e,a,o,c){let u=null;e.style.cursor=`move`,e.setAttribute(`pointer-events`,`all`),e.addEventListener(`pointerdown`,r=>{if(r.button!==0)return;r.stopPropagation(),n.has(a)||n.setSelectedIds([a]),i(a,r);let c=t(a);if(!c)return;let d=n.getIds().filter(e=>{let n=t(e);return n&&n.svgGroup});d.includes(a)||d.push(a);let f=new Map;for(let e of d){let n=t(e);if(!n)continue;let r=l(n.record.type);r&&(f.set(e,{origin:eh(n.record),apply:r}),s.add(e))}u={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,origin:o(c.record),moved:!1,memberOrigins:f};try{e.setPointerCapture(r.pointerId)}catch{}}),e.addEventListener(`pointermove`,e=>{if(!u||e.pointerId!==u.pointerId)return;let n=e.clientX-u.startX,r=e.clientY-u.startY;if(!u.moved&&(Math.abs(n)>2||Math.abs(r)>2)&&(u.moved=!0),u.moved){let e=t(a);e&&c(e.svgGroup,u.origin,n,r);for(let[e,i]of u.memberOrigins){if(e===a)continue;let o=t(e);!o||!o.svgGroup||i.apply(o.svgGroup,i.origin,n,r)}}});function d(t){if(!u||t.pointerId!==u.pointerId)return;let n=u.moved;try{e.releasePointerCapture(u.pointerId)}catch{}let i=t.clientX-u.startX,o=t.clientY-u.startY,c=u.origin,l=[...u.memberOrigins.keys()];u=null;for(let e of l)s.delete(e);n&&(r(`move`,a,{origin:c,dx:i,dy:o}),l.length>1&&r(`moveGroup`,{ids:l,dx:i,dy:o}))}e.addEventListener(`pointerup`,d),e.addEventListener(`pointercancel`,d)}function h(i,a,o,l){let u=null;i.setAttribute(`pointer-events`,`all`),i.style.cursor=`crosshair`,i.addEventListener(`pointerdown`,t=>{if(t.button!==0)return;t.stopPropagation(),n.setSelected(a);let r=e.getBoundingClientRect();u={pointerId:t.pointerId,rect:r,moved:!1},s.add(a);try{i.setPointerCapture(t.pointerId)}catch{}}),i.addEventListener(`pointermove`,e=>{if(!u||e.pointerId!==u.pointerId)return;let n=e.clientX-u.rect.left,r=e.clientY-u.rect.top;u.moved=!0,i.setAttribute(`cx`,n),i.setAttribute(`cy`,r);let s=t(a);s&&c.endpoint(s.svgGroup,s.record,o,n,r)});function d(e){if(!u||e.pointerId!==u.pointerId)return;try{i.releasePointerCapture(u.pointerId)}catch{}let t=e.clientX-u.rect.left,n=e.clientY-u.rect.top;u=null,s.delete(a),r(l,a,o,{x:t,y:n})}i.addEventListener(`pointerup`,d),i.addEventListener(`pointercancel`,d)}function g(i,a,o){let s=null;i.setAttribute(`pointer-events`,`all`);let l={nw:`nw-resize`,ne:`ne-resize`,sw:`sw-resize`,se:`se-resize`};i.style.cursor=l[o]||`crosshair`,i.addEventListener(`pointerdown`,r=>{if(r.button!==0)return;r.stopPropagation(),n.setSelected(a);let c=t(a);if(!c)return;let l=e.getBoundingClientRect(),u=c.record.geometry;s={pointerId:r.pointerId,rect:l,corner:o,originX:u.x,originY:u.y,originW:u.w,originH:u.h,startX:r.clientX,startY:r.clientY,moved:!1};try{i.setPointerCapture(r.pointerId)}catch{}}),i.addEventListener(`pointermove`,e=>{if(!s||e.pointerId!==s.pointerId)return;let n=e.clientX-s.startX,r=e.clientY-s.startY;s.moved=!0;let i=th(s,n,r),o=t(a);o&&c.rect(o.svgGroup,i)});function u(e){if(!s||e.pointerId!==s.pointerId)return;try{i.releasePointerCapture(s.pointerId)}catch{}let t=e.clientX-s.startX,n=e.clientY-s.startY,o=s.moved,c=s;s=null,o&&r(`resizeRect`,a,th(c,t,n))}i.addEventListener(`pointerup`,u),i.addEventListener(`pointercancel`,u)}function _(i,a,o){let s=null;i.setAttribute(`pointer-events`,`all`);let l={nw:`nw-resize`,ne:`ne-resize`,sw:`sw-resize`,se:`se-resize`};i.style.cursor=l[o]||`crosshair`,i.addEventListener(`pointerdown`,r=>{if(r.button!==0)return;r.stopPropagation(),n.setSelected(a);let c=t(a);if(!c)return;let l=e.getBoundingClientRect(),u=c.record.geometry;s={pointerId:r.pointerId,rect:l,corner:o,originX:u.x,originY:u.y,originW:u.boxW,originH:u.boxH,startX:r.clientX,startY:r.clientY,moved:!1};try{i.setPointerCapture(r.pointerId)}catch{}}),i.addEventListener(`pointermove`,e=>{if(!s||e.pointerId!==s.pointerId)return;let n=e.clientX-s.startX,r=e.clientY-s.startY;s.moved=!0;let i=t(a);i&&c.callout(i.svgGroup,i.record,th(s,n,r))});function u(e){if(!s||e.pointerId!==s.pointerId)return;try{i.releasePointerCapture(s.pointerId)}catch{}let t=e.clientX-s.startX,n=e.clientY-s.startY,o=s.moved,c=s;s=null;let l=th(c,t,n);o&&r(`resizeCallout`,a,nh(l))}i.addEventListener(`pointerup`,u),i.addEventListener(`pointercancel`,u)}function v(e,i){let a=null;e.addEventListener(`pointerdown`,r=>{if(e.classList.contains(`editing`)||r.button!==0)return;r.stopPropagation(),n.setSelected(i);let o=t(i);if(!o)return;let s=o.record.geometry;a={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,originX:s.x,originY:s.y,moved:!1},e.setPointerCapture(r.pointerId)}),e.addEventListener(`pointermove`,n=>{if(!a||n.pointerId!==a.pointerId)return;let r=n.clientX-a.startX,o=n.clientY-a.startY;if(!a.moved&&(Math.abs(r)>2||Math.abs(o)>2)&&(a.moved=!0,e.classList.add(`dragging`)),a.moved){e.style.left=a.originX+r+`px`,e.style.top=a.originY+o+`px`;let n=t(i);if(n&&n.svgGroup){let e=n.record.geometry;c.callout(n.svgGroup,{geometry:{...e,x:a.originX+r,y:a.originY+o}},{x:a.originX+r,y:a.originY+o,w:e.boxW,h:e.boxH})}}});function o(t){if(!a||t.pointerId!==a.pointerId)return;e.classList.remove(`dragging`);try{e.releasePointerCapture(a.pointerId)}catch{}let n=t.clientX-a.startX,o=t.clientY-a.startY,s=a.moved,c=a;a=null,s&&r(`move`,i,{origin:{x:c.originX,y:c.originY},dx:n,dy:o})}e.addEventListener(`pointerup`,o),e.addEventListener(`pointercancel`,o)}return{wireSelect:d,wireTextDoubleClick:f,wireTextDrag:p,wireSvgBodyDrag:m,wireSvgHandle:h,wireSvgRectHandle:g,wireSvgCalloutBoxHandle:_,wireCalloutBoxDrag:v}}function ph({entries:e,container:t},n,r,i,a,o){let s=[...e.values()].map(e=>e.record);if(s.length===0)return;let c=t.getBoundingClientRect(),l=o?o.getBoundingClientRect():c,u=l.left-c.left,d=l.top-c.top,f=a?a.w:l.width,p=a?a.h:l.height,m=(a?a.x:0)+u,h=(a?a.y:0)+d;if(f<=0||p<=0)return;let g=r/f,_=i/p;for(let t of s){let r=e.get(t.id);if(t.type===`text`){let e=r?r.el:null,i=e?getComputedStyle(e):null,a=i&&parseFloat(i.fontSize)||14,o=i?i.fontFamily:`sans-serif`,s=i?i.fontWeight:`500`,c=i?i.color:`#ffffff`,l=t.anchor&&t.anchor.mode||`screen`,u=e?parseFloat(e.style.left)||0:t.geometry.x,d=e?parseFloat(e.style.top)||0:t.geometry.y,f=l===`screen`?t.geometry.x:u,p=l===`screen`?t.geometry.y:d,v=(f-m)*g,y=(p-h)*_,b=a*Math.min(g,_);n.font=s+` `+b+`px `+o,n.textBaseline=`top`,n.fillStyle=c,n.shadowColor=`rgba(0,0,0,0.6)`,n.shadowBlur=Math.max(2,b*.15),n.fillText(t.content.text,v,y),n.shadowBlur=0}else if(t.type===`arrow`||t.type===`line`){let e=t.style||{},r=t.geometry.p1,i=t.geometry.p2;n.save(),n.strokeStyle=e.color||`#ffffff`,n.lineWidth=(e.width||2)*Math.min(g,_),mh(n,e.dash,e.width||2,Math.min(g,_)),n.lineCap=`round`,n.beginPath(),n.moveTo((r.x-m)*g,(r.y-h)*_),n.lineTo((i.x-m)*g,(i.y-h)*_),n.stroke(),t.type===`arrow`&&(n.setLineDash([]),hh(n,(r.x-m)*g,(r.y-h)*_,(i.x-m)*g,(i.y-h)*_,(e.width||2)*Math.min(g,_),e.color||`#ffffff`)),n.restore()}else if(t.type===`rectangle`){let e=t.style||{},{x:r,y:i,w:a,h:o}=t.geometry;if(n.save(),n.strokeStyle=e.borderColor||`#ffffff`,n.lineWidth=(e.borderWidth||2)*Math.min(g,_),mh(n,e.dash,e.borderWidth||2,Math.min(g,_)),e.fillColor&&(n.fillStyle=e.fillColor,n.fillRect((r-m)*g,(i-h)*_,a*g,o*_)),e.mode===`corners`){let e=14*Math.min(g,_),t=(r-m)*g,s=(i-h)*_,c=a*g,l=o*_,u=[[[t,s],[t+e,s]],[[t,s],[t,s+e]],[[t+c,s],[t+c-e,s]],[[t+c,s],[t+c,s+e]],[[t,s+l],[t+e,s+l]],[[t,s+l],[t,s+l-e]],[[t+c,s+l],[t+c-e,s+l]],[[t+c,s+l],[t+c,s+l-e]]];for(let[[e,t],[r,i]]of u)n.beginPath(),n.moveTo(e,t),n.lineTo(r,i),n.stroke()}else n.strokeRect((r-m)*g,(i-h)*_,a*g,o*_);n.restore()}else if(t.type===`dimensionLine`){let e=r?r.svgGroup:null;if(!e)continue;for(let t of e.children){let e=t.tagName.toLowerCase();if(e===`line`){let e=t.getAttribute(`stroke`);if(!e||e===`transparent`||e===`none`)continue;let r=parseFloat(t.getAttribute(`x1`))||0,i=parseFloat(t.getAttribute(`y1`))||0,a=parseFloat(t.getAttribute(`x2`))||0,o=parseFloat(t.getAttribute(`y2`))||0,s=parseFloat(t.getAttribute(`stroke-width`))||2,c=t.getAttribute(`stroke-dasharray`);n.save(),n.strokeStyle=e,n.lineWidth=s*Math.min(g,_),n.lineCap=t.getAttribute(`stroke-linecap`)||`butt`,c&&c!==`none`?n.setLineDash(c.split(/[\s,]+/).map(e=>parseFloat(e)*Math.min(g,_))):n.setLineDash([]),n.beginPath(),n.moveTo((r-m)*g,(i-h)*_),n.lineTo((a-m)*g,(o-h)*_),n.stroke(),n.restore()}else if(e===`text`){let e=parseFloat(t.getAttribute(`x`))||0,r=parseFloat(t.getAttribute(`y`))||0,i=t.getAttribute(`fill`)||`#ffffff`,a=parseFloat(t.getAttribute(`font-size`))||12,o=t.getAttribute(`font-family`)||`sans-serif`,s=t.getAttribute(`text-anchor`)||`start`,c=t.getAttribute(`dominant-baseline`)||`alphabetic`,l=t.getAttribute(`stroke`),u=parseFloat(t.getAttribute(`stroke-width`))||0,d=a*Math.min(g,_);n.save(),n.font=d+`px `+o,n.textAlign=s===`middle`?`center`:s===`end`?`right`:`left`,n.textBaseline=c===`middle`?`middle`:c===`hanging`?`top`:`alphabetic`;let f=(e-m)*g,p=(r-h)*_;l&&l!==`none`&&u>0&&(n.strokeStyle=l,n.lineWidth=u*2*Math.min(g,_),n.lineJoin=`round`,n.strokeText(t.textContent||``,f,p)),n.fillStyle=i,n.fillText(t.textContent||``,f,p),n.restore()}}}else if(t.type===`shipLabel`||t.type===`statsCard`||t.type===`logo`){let e=r?r.el:null;if(!e)continue;let t=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),i;for(;i=t.nextNode();){let e=i.nodeValue;if(!e||!e.trim())continue;let t=document.createRange();t.selectNodeContents(i);let r=t.getBoundingClientRect();if(t.detach?.(),r.width<=0||r.height<=0)continue;let a=i.parentElement,o=getComputedStyle(a),s=parseFloat(o.fontSize)||14,l=o.fontFamily||`sans-serif`,u=o.fontWeight||`500`,d=o.color||`#ffffff`,f=(r.left-c.left-m)*g,p=(r.top-c.top-h)*_,v=s*Math.min(g,_);if(n.font=u+` `+v+`px `+l,`letterSpacing`in n){let e=parseFloat(o.letterSpacing);n.letterSpacing=Number.isFinite(e)?e*Math.min(g,_)+`px`:`0px`}n.textBaseline=`top`,n.fillStyle=d,n.shadowColor=`rgba(0,0,0,0.6)`,n.shadowBlur=Math.max(2,v*.15),n.fillText(e,f,p),n.shadowBlur=0,`letterSpacing`in n&&(n.letterSpacing=`0px`)}}else if(t.type===`callout`){let e=t.style||{},{x:r,y:i,boxW:a,boxH:o,leaderTo:s}=t.geometry;n.save(),e.boxFill&&(n.fillStyle=e.boxFill,n.fillRect((r-m)*g,(i-h)*_,a*g,o*_)),n.strokeStyle=e.boxBorder||`#ffffff`,n.lineWidth=2*Math.min(g,_),n.setLineDash([]),n.strokeRect((r-m)*g,(i-h)*_,a*g,o*_);let c=ih(r,i,a,o,s.x,s.y);n.strokeStyle=e.leaderColor||`#ffffff`,mh(n,e.leaderDash,2,Math.min(g,_)),n.beginPath(),n.moveTo((c.x-m)*g,(c.y-h)*_),n.lineTo((s.x-m)*g,(s.y-h)*_),n.stroke(),n.setLineDash([]),n.fillStyle=`#ffffff`,n.font=`14px sans-serif`,n.textBaseline=`top`,n.fillText(t.content.text,(r-m)*g+4*g,(i-h)*_+4*_),n.restore()}}}function mh(e,t,n,r){t===`dashed`?e.setLineDash([n*4*r,n*3*r]):t===`dotted`?e.setLineDash([n*r,n*2*r]):e.setLineDash([])}function hh(e,t,n,r,i,a,o){let s=Math.atan2(i-n,r-t),c=a/2*10;e.strokeStyle=o,e.lineWidth=a,e.lineCap=`round`,e.lineJoin=`round`,e.beginPath(),e.moveTo(r-c*Math.cos(s-Math.PI/7),i-c*Math.sin(s-Math.PI/7)),e.lineTo(r,i),e.lineTo(r-c*Math.cos(s+Math.PI/7),i-c*Math.sin(s+Math.PI/7)),e.stroke()}var gh=`http://www.w3.org/2000/svg`,_h=5,vh=new Set([`arrow`,`line`,`rectangle`,`callout`,`dimensionLine`]),yh=()=>null;function bh({container:e,selectionView:t=null,getResolvedStyle:n=null,getEffectiveFlags:r=null,getResolvedContent:i=null,projectWorldPoint:a=null}={}){if(!e)throw Error(`annotation-renderer: container required`);let o=n,s=i,c=a;function l(e){if(typeof r==`function`)try{let t=r(e);if(t)return{visible:t.visible!==!1,locked:!!t.locked}}catch{}return{visible:e.visible!==!1,locked:!!e.locked}}let u=document.createElementNS(gh,`svg`);u.setAttribute(`class`,`annotation-svg-layer`),u.style.cssText=`position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible`,e.appendChild(u);let d=new Map,f=t||Km(),p=null,m=null,h=null,g=null,_=!1,v=null,y=new Set,b=null,x={select:new Set,move:new Set,moveEndpoint:new Set,moveLeader:new Set,resizeRect:new Set,resizeCallout:new Set,edit:new Set,styleChange:new Set,anchorChange:new Set,moveStart:new Set,moveLive:new Set,moveEnd:new Set,pointerDown:new Set,contextMenu:new Set,moveGroup:new Set,endpointShipPick:new Set,requestMenu:new Set};function S(e,...t){for(let n of x[e])try{n(...t)}catch(e){console.warn(`annotation-renderer listener error:`,e)}}function C(e){if(!(f.getFocalId()===e&&f.size()<=1)){f.replace(e==null?[]:[e],e);for(let[e,t]of d){let n=f.has(e);t.el&&t.el.classList.toggle(`selected`,n),t.svgGroup&&t.svgGroup.classList.toggle(`selected`,n)}if(Ae(),e&&d.has(e)){let t=d.get(e).record;t&&(vh.has(t.type)||t.type===`text`||t.type===`shipLabel`||t.type===`statsCard`)&&je(e,t)}S(`select`,e)}}function w(e){f.replace(e||[],e&&e.length?e[0]:null);for(let[e,t]of d){let n=f.has(e);t.el&&t.el.classList.toggle(`selected`,n),t.svgGroup&&t.svgGroup.classList.toggle(`selected`,n)}Ae();let t=f.getFocalId();if(f.size()===1&&t&&d.has(t)){let e=d.get(t).record;e&&(vh.has(e.type)||e.type===`text`||e.type===`shipLabel`||e.type===`statsCard`)&&je(t,e)}S(`select`,f.getIds())}function T(e){f.replace(e||[],null);for(let[e,t]of d){let n=f.has(e);t.el&&t.el.classList.toggle(`selected`,n),t.svgGroup&&t.svgGroup.classList.toggle(`selected`,n)}S(`select`,null)}function E(e,t){e.style.left=t.geometry.x+`px`,e.style.top=t.geometry.y+`px`}function D(e,t){if(t.type===`text`){let n=e.querySelector(`.annotation-text`);n&&n.textContent!==t.content.text&&(n.textContent=t.content.text)}if(t.type===`callout`){let n=e.querySelector(`.annotation-callout-text`);n&&n.textContent!==t.content.text&&(n.textContent=t.content.text)}}function O(e,t){if(!o)return;let n;try{n=o(t)}catch{return}n&&t.type===`text`&&(n.color!=null&&(e.style.color=n.color),n.fontFamily!=null&&(e.style.fontFamily=n.fontFamily),n.fontSize!=null&&(e.style.fontSize=n.fontSize+`px`),n.fontWeight!=null&&(e.style.fontWeight=String(n.fontWeight)))}function k(e){let t=document.createElement(`div`);t.className=`annotation annotation-text annotation-screen`,t.dataset.annotationId=e.id,t.tabIndex=0;let n=document.createElement(`span`);return n.className=`annotation-text`,n.textContent=e.content.text,t.appendChild(n),ee(t,e),M(t,e.id),te(t,e.id),N(t,e.id),t}function ee(e,t){let n=t&&t.geometry;n&&typeof n.w==`number`&&n.w>0?(e.style.width=n.w+`px`,e.style.whiteSpace=`normal`,e.style.overflow=`hidden`,e.style.wordBreak=`break-word`):(e.style.width=``,e.style.whiteSpace=``,e.style.overflow=``,e.style.wordBreak=``),n&&typeof n.h==`number`&&n.h>0?e.style.height=n.h+`px`:e.style.height=``}function A(e,t){let n=!1;for(let r of x.pointerDown)try{r(e,t)===!0&&(n=!0)}catch{}return n}function j(e,t){for(let n of x.contextMenu)try{n(e,t)}catch{}}let{wireSelect:M,wireTextDoubleClick:N,wireTextDrag:te,wireSvgBodyDrag:ne,wireSvgHandle:re,wireSvgRectHandle:ie,wireSvgCalloutBoxHandle:ae,wireCalloutBoxDrag:oe}=fh({container:e,getEntry:e=>d.get(e)||null,selection:{has:e=>f.has(e),size:()=>f.size(),getIds:()=>f.getIds(),setSelectedIds:e=>w(e),setSelected:e=>C(e)},emit:S,notifyPointerDown:A,notifyContextMenu:j,getSnapResolver:()=>b,liveDragging:y,live:{endpoint:(e,t,n,r,i)=>F(e,t,n,r,i),dimension:(e,t,n)=>B(e,t,n),rect:(e,t)=>fe(e,t),callout:(e,t,n)=>he(e,t,n)},applyDeltaForType:e=>P(e),requestInlineEdit:e=>se(e)});function se(e){let t=d.get(e);t&&qm(t,t=>S(`edit`,e,t))}function ce(e,t){let n=document.createElementNS(gh,e);for(let[e,r]of Object.entries(t))n.setAttribute(e,r);return n}function le(e,t){return e===`dashed`?t*4+`,`+t*3:e===`dotted`?t+`,`+t*2:`none`}function ue(e){let t=document.createElementNS(gh,`g`);return t.setAttribute(`class`,`annotation-svg-group`),t.dataset.annotationId=e,u.appendChild(t),t.addEventListener(`contextmenu`,t=>{t.preventDefault(),t.stopPropagation(),f.has(e)||w([e]);for(let n of x.contextMenu)try{n(e,t)}catch{}}),t}function P(e){return e===`arrow`||e===`line`?(t,n,r,i)=>{let a={x:n.p1.x+r,y:n.p1.y+i},o={x:n.p2.x+r,y:n.p2.y+i};F(t,{type:e,geometry:{p1:a,p2:o}},`p1`,a.x,a.y),F(t,{type:e,geometry:{p1:a,p2:o}},`p2`,o.x,o.y)}:e===`dimensionLine`?(e,t,n,r)=>{B(e,{x:t.p1.x+n,y:t.p1.y+r},{x:t.p2.x+n,y:t.p2.y+r})}:e===`rectangle`?(e,t,n,r)=>{let i=e.querySelector(`.ann-rect-body`);i&&(i.setAttribute(`x`,t.x+n),i.setAttribute(`y`,t.y+r));let a=e.querySelectorAll(`.ann-rect-handle`);for(let e of a){let i=e.dataset.corner;if(!i)continue;let a=t.x+n+(i.includes(`e`)?t.w:0),o=t.y+r+(i.includes(`s`)?t.h:0);e.setAttribute(`cx`,a),e.setAttribute(`cy`,o)}}:e===`callout`?(e,t,n,r)=>{let i=e.querySelector(`.ann-callout-box`);i&&(i.setAttribute(`x`,t.x+n),i.setAttribute(`y`,t.y+r));let a=e.querySelector(`.ann-callout-leader`);if(a&&t.leaderTo){let e=ih(t.x+n,t.y+r,t.boxW,t.boxH,t.leaderTo.x,t.leaderTo.y);a.setAttribute(`x1`,e.x),a.setAttribute(`y1`,e.y),a.setAttribute(`x2`,t.leaderTo.x),a.setAttribute(`y2`,t.leaderTo.y)}}:null}function F(e,t,n,r,i){if(t&&t.type===`dimensionLine`){let a=n===`p1`?t.geometry.p2:t.geometry.p1,o=null;if(a&&a.snapTo&&a.snapTo.world&&c){let e=c(a.snapTo.world);e&&(o=e)}let s=rh(t.geometry,n,r,i,o);B(e,s.p1,s.p2);return}if(n===`leaderTo`){let n=e.querySelector(`.ann-callout-leader`);if(n){let e=t.geometry,a=ih(e.x,e.y,e.boxW,e.boxH,r,i);n.setAttribute(`x1`,a.x),n.setAttribute(`y1`,a.y),n.setAttribute(`x2`,r),n.setAttribute(`y2`,i)}return}let a=e.querySelector(`.ann-line-body`);if(!a)return;n===`p1`&&(a.setAttribute(`x1`,r),a.setAttribute(`y1`,i)),n===`p2`&&(a.setAttribute(`x2`,r),a.setAttribute(`y2`,i));let o=e.querySelector(`.ann-arrowhead`);if(o)if(n===`p2`)de(o,parseFloat(a.getAttribute(`x1`)),parseFloat(a.getAttribute(`y1`)),r,i);else{let e=parseFloat(a.getAttribute(`x2`)),t=parseFloat(a.getAttribute(`y2`));de(o,parseFloat(a.getAttribute(`x1`)),parseFloat(a.getAttribute(`y1`)),e,t)}}function de(e,t,n,r,i){e.setAttribute(`points`,oh(t,n,r,i))}function fe(e,t){let{x:n,y:r,w:i,h:a}=t,o=e.querySelector(`.ann-rect-body`),s=e.querySelector(`.ann-rect-full`);o&&(o.setAttribute(`x`,n),o.setAttribute(`y`,r),o.setAttribute(`width`,i),o.setAttribute(`height`,a)),s&&(s.setAttribute(`x`,n),s.setAttribute(`y`,r),s.setAttribute(`width`,i),s.setAttribute(`height`,a)),pe(e,n,r,i,a),me(e,n,r,i,a)}function pe(e,t,n,r,i){for(let a of dh(t,n,r,i,14)){let t=e.querySelectorAll(`.`+a.cls);if(t.length>=2){let[e,n]=a.lines;t[0].setAttribute(`x1`,e[0]),t[0].setAttribute(`y1`,e[1]),t[0].setAttribute(`x2`,e[2]),t[0].setAttribute(`y2`,e[3]),t[1].setAttribute(`x1`,n[0]),t[1].setAttribute(`y1`,n[1]),t[1].setAttribute(`x2`,n[2]),t[1].setAttribute(`y2`,n[3])}}}function me(e,t,n,r,i){let a=uh(t,n,r,i);for(let[t,[n,r]]of Object.entries(a)){let i=e.querySelector(`.ann-rhandle-`+t);i&&(i.setAttribute(`cx`,n),i.setAttribute(`cy`,r))}}function he(e,t,n){let{x:r,y:i,w:a,h:o}=n,s=e.querySelector(`.ann-callout-box`);s&&(s.setAttribute(`x`,r),s.setAttribute(`y`,i),s.setAttribute(`width`,a),s.setAttribute(`height`,o));let c=t.geometry.leaderTo.x,l=t.geometry.leaderTo.y,u=ih(r,i,a,o,c,l),d=e.querySelector(`.ann-callout-leader`);d&&(d.setAttribute(`x1`,u.x),d.setAttribute(`y1`,u.y),d.setAttribute(`x2`,c),d.setAttribute(`y2`,l)),ge(e,r,i,a,o)}function ge(e,t,n,r,i){let a=uh(t,n,r,i);for(let[t,[n,r]]of Object.entries(a)){let i=e.querySelector(`.ann-chandle-`+t);i&&(i.setAttribute(`cx`,n),i.setAttribute(`cy`,r))}}function _e(e){let t=ue(e.id);return t.setAttribute(`class`,`annotation-svg-group annotation-svg-line`),t.dataset.annotationId=e.id,ve(t,e),t}function ve(e,t){e.innerHTML=``;let{p1:n,p2:r}=t.geometry,i=t.style||{},a=i.color||`#ffffff`,o=i.width||2,s=le(i.dash,o),c=ce(`line`,{class:`ann-line-hit`,x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:`transparent`,"stroke-width":Math.max(o+8,12),"pointer-events":`stroke`});e.appendChild(c);let l=ce(`line`,{class:`ann-line-body`,x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:a,"stroke-width":o,"stroke-dasharray":s,"stroke-linecap":`round`,"pointer-events":`none`});if(e.appendChild(l),t.type===`arrow`){let t=ce(`polyline`,{class:`ann-arrowhead`,stroke:a,"stroke-width":o,fill:`none`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"pointer-events":`none`});de(t,n.x,n.y,r.x,r.y),e.appendChild(t)}let u=ce(`circle`,{class:`ann-ep-handle ann-ep-p1`,cx:n.x,cy:n.y,r:_h,fill:a,stroke:`#000`,"stroke-width":1}),d=ce(`circle`,{class:`ann-ep-handle ann-ep-p2`,cx:r.x,cy:r.y,r:_h,fill:a,stroke:`#000`,"stroke-width":1});return e.appendChild(u),e.appendChild(d),ne(c,t.id,eh,(e,t,n,r)=>{let i=e.querySelector(`.ann-line-body`),a=e.querySelector(`.ann-line-hit`);i&&(i.setAttribute(`x1`,t.p1.x+n),i.setAttribute(`y1`,t.p1.y+r),i.setAttribute(`x2`,t.p2.x+n),i.setAttribute(`y2`,t.p2.y+r)),a&&(a.setAttribute(`x1`,t.p1.x+n),a.setAttribute(`y1`,t.p1.y+r),a.setAttribute(`x2`,t.p2.x+n),a.setAttribute(`y2`,t.p2.y+r));let o=e.querySelector(`.ann-arrowhead`);o&&de(o,t.p1.x+n,t.p1.y+r,t.p2.x+n,t.p2.y+r);let s=e.querySelector(`.ann-ep-p1`),c=e.querySelector(`.ann-ep-p2`);s&&(s.setAttribute(`cx`,t.p1.x+n),s.setAttribute(`cy`,t.p1.y+r)),c&&(c.setAttribute(`cx`,t.p2.x+n),c.setAttribute(`cy`,t.p2.y+r))}),re(u,t.id,`p1`,`moveEndpoint`),re(d,t.id,`p2`,`moveEndpoint`),e}function ye(e){let t=ue(e.id);return t.setAttribute(`class`,`annotation-svg-group annotation-svg-rect`),t.dataset.annotationId=e.id,be(t,e),t}function be(e,t){e.innerHTML=``;let{x:n,y:r,w:i,h:a}=t.geometry,o=t.style||{},s=o.borderColor||`#ffffff`,c=o.borderWidth||2,l=o.fillColor||`none`,u=le(o.dash,c),d=o.mode||`full`,f=ce(`rect`,{class:`ann-rect-body`,x:n,y:r,width:i,height:a,fill:`transparent`,stroke:`transparent`,"stroke-width":Math.max(c+8,12),"pointer-events":`all`});if(e.appendChild(f),d===`full`){let t=ce(`rect`,{class:`ann-rect-full`,x:n,y:r,width:i,height:a,fill:l===`none`?`none`:l,stroke:s,"stroke-width":c,"stroke-dasharray":u,"stroke-linejoin":`round`,"pointer-events":`none`});e.appendChild(t)}else{let t=dh(n,r,i,a,14);for(let n of t)for(let[t,r,i,a]of n.lines){let o=ce(`line`,{class:n.cls,x1:t,y1:r,x2:i,y2:a,stroke:s,"stroke-width":c,"stroke-linecap":`square`,"pointer-events":`none`});e.appendChild(o)}}let p=[{cls:`ann-rhandle-nw`,corner:`nw`,cx:n,cy:r},{cls:`ann-rhandle-ne`,corner:`ne`,cx:n+i,cy:r},{cls:`ann-rhandle-sw`,corner:`sw`,cx:n,cy:r+a},{cls:`ann-rhandle-se`,corner:`se`,cx:n+i,cy:r+a}];for(let{cls:n,corner:r,cx:i,cy:a}of p){let o=ce(`circle`,{class:n+` ann-rhandle`,cx:i,cy:a,r:_h,fill:s,stroke:`#000`,"stroke-width":1});e.appendChild(o),ie(o,t.id,r)}return ne(f,t.id,eh,(e,t,n,r)=>fe(e,{x:t.x+n,y:t.y+r,w:t.w,h:t.h})),e}function xe(t){let n=ue(t.id);n.setAttribute(`class`,`annotation-svg-group annotation-svg-callout`),n.dataset.annotationId=t.id,Se(n,t);let r=document.createElement(`div`);r.className=`annotation annotation-callout annotation-screen`,r.dataset.annotationId=t.id,r.tabIndex=0,r.style.position=`absolute`,r.style.left=t.geometry.x+`px`,r.style.top=t.geometry.y+`px`,r.style.width=t.geometry.boxW+`px`,r.style.height=t.geometry.boxH+`px`,r.style.pointerEvents=`auto`;let i=document.createElement(`span`);return i.className=`annotation-callout-text`,i.textContent=t.content.text,r.appendChild(i),e.appendChild(r),M(r,t.id),N(r,t.id),oe(r,t.id),{g:n,el:r}}function Se(e,t){let n=Array.from(e.children);for(let e of n)e.remove();let{x:r,y:i,boxW:a,boxH:o,leaderTo:s}=t.geometry,c=t.style||{},l=c.boxBorder||`#ffffff`,u=c.boxFill||`rgba(0,0,0,0.55)`,d=c.leaderColor||`#ffffff`,f=le(c.leaderDash,2),p=ce(`rect`,{class:`ann-callout-box`,x:r,y:i,width:a,height:o,fill:u,stroke:l,"stroke-width":2,"pointer-events":`none`});e.appendChild(p);let m=ih(r,i,a,o,s.x,s.y),h=ce(`line`,{class:`ann-callout-leader`,x1:m.x,y1:m.y,x2:s.x,y2:s.y,stroke:d,"stroke-width":2,"stroke-dasharray":f,"stroke-linecap":`round`,"pointer-events":`none`});e.appendChild(h);let g=ce(`circle`,{class:`ann-callout-leader-handle`,cx:s.x,cy:s.y,r:_h,fill:d,stroke:`#000`,"stroke-width":1});e.appendChild(g),re(g,t.id,`leaderTo`,`moveLeader`);let _=[{cls:`ann-chandle-nw`,corner:`nw`,cx:r,cy:i},{cls:`ann-chandle-ne`,corner:`ne`,cx:r+a,cy:i},{cls:`ann-chandle-sw`,corner:`sw`,cx:r,cy:i+o},{cls:`ann-chandle-se`,corner:`se`,cx:r+a,cy:i+o}];for(let{cls:n,corner:r,cx:i,cy:a}of _){let o=ce(`circle`,{class:n+` ann-chandle`,cx:i,cy:a,r:_h,fill:l,stroke:`#000`,"stroke-width":1});e.appendChild(o),ae(o,t.id,r)}}function Ce(e){let t=document.createElement(`div`);return t.className=`annotation annotation-shipLabel annotation-databound`,t.dataset.annotationId=e.id,t.tabIndex=0,t.style.position=`absolute`,t.style.left=e.geometry.x+`px`,t.style.top=e.geometry.y+`px`,t.style.pointerEvents=`auto`,we(t,e),M(t,e.id),te(t,e.id),t}function we(e,t){let n=(s?s(t):null)||[],r=Array.isArray(n)?n:[String(n)];if(e.innerHTML=``,r.length===0){let t=document.createElement(`span`);t.className=`annotation-text`,t.textContent=`(no fields)`,e.appendChild(t);return}for(let t of r){let n=document.createElement(`span`);n.className=`annotation-text`,n.style.display=`block`,n.textContent=t,e.appendChild(n)}}function Te(e){let t=document.createElement(`div`);return t.className=`annotation annotation-statsCard annotation-databound`,t.dataset.annotationId=e.id,t.tabIndex=0,t.style.position=`absolute`,t.style.left=e.geometry.x+`px`,t.style.top=e.geometry.y+`px`,t.style.pointerEvents=`auto`,I(t,e),M(t,e.id),te(t,e.id),t}function I(e,t){e.innerHTML=``;let n=(s?s(t):null)||[],r=Array.isArray(n)?n:[];if(r.length===0){let t=document.createElement(`span`);t.className=`annotation-text`,t.textContent=`(no fields)`,e.appendChild(t);return}let i=document.createElement(`div`);i.className=`annotation-stats-table`;for(let e of r){let t=document.createElement(`div`);if(t.className=`annotation-stats-row`,e&&typeof e==`object`){let n=document.createElement(`span`);n.className=`annotation-stats-key`,n.textContent=e.label+`:`;let r=document.createElement(`span`);r.className=`annotation-stats-val`,r.textContent=` `+e.value,t.appendChild(n),t.appendChild(r)}else t.textContent=String(e);i.appendChild(t)}e.appendChild(i)}function L(e){let t=document.createElement(`div`);t.className=`annotation annotation-logo`,t.dataset.annotationId=e.id,t.tabIndex=0,t.style.position=`absolute`,t.style.left=e.geometry.x+`px`,t.style.top=e.geometry.y+`px`,t.style.pointerEvents=`auto`,Ee(t,e);let n=document.createElement(`span`);n.textContent=`MY`;let r=document.createElement(`span`);r.className=`annotation-logo-accent`,r.textContent=`FLEET`;let i=document.createElement(`span`);return i.className=`annotation-logo-tld`,i.textContent=`.GG`,t.appendChild(n),t.appendChild(r),t.appendChild(i),M(t,e.id),te(t,e.id),t}function Ee(e,t){let n=t.style&&t.style.fontSize;e.style.fontSize=typeof n==`number`&&n>0?n+`px`:``}function De(e){let t=ue(e.id);return t.setAttribute(`class`,`annotation-svg-group annotation-svg-dimension`),t.dataset.annotationId=e.id,Oe(t,e),t}function Oe(e,t){e.innerHTML=``;let{p1:n,p2:r}=t.geometry,i=t.style||{},a=i.color||`#ffffff`,o=i.width||2,s=le(i.dash,o),c=ce(`line`,{class:`ann-dim-hit`,x1:n.x,y1:n.y,x2:r.x,y2:r.y,stroke:`transparent`,"stroke-width":Math.max(o+8,12),"pointer-events":`stroke`});e.appendChild(c),R(e,n,r,a,o,s);let l=ce(`circle`,{class:`ann-ep-handle ann-ep-p1`,cx:n.x,cy:n.y,r:_h,fill:a,stroke:`#000`,"stroke-width":1}),u=ce(`circle`,{class:`ann-ep-handle ann-ep-p2`,cx:r.x,cy:r.y,r:_h,fill:a,stroke:`#000`,"stroke-width":1});e.appendChild(l),e.appendChild(u);let d=ce(`text`,{class:`ann-dim-label`,x:(n.x+r.x)/2,y:(n.y+r.y)/2,fill:a,"text-anchor":`middle`,"dominant-baseline":`middle`,"font-size":`12`,"font-family":`sans-serif`,"pointer-events":`none`,stroke:`#000`,"stroke-width":`0.5`,"paint-order":`stroke`});d.textContent=V(t),e.appendChild(d),B(e,n,r),ne(c,t.id,eh,(e,t,n,r)=>{B(e,{x:t.p1.x+n,y:t.p1.y+r},{x:t.p2.x+n,y:t.p2.y+r})}),re(l,t.id,`p1`,`moveEndpoint`),re(u,t.id,`p2`,`moveEndpoint`)}function R(e,t,n,r,i,a){let o=ce(`line`,{class:`ann-dim-body ann-dim-body-a`,x1:t.x,y1:t.y,x2:n.x,y2:n.y,stroke:r,"stroke-width":i,"stroke-dasharray":a,"stroke-linecap":`round`,"pointer-events":`none`}),s=ce(`line`,{class:`ann-dim-body ann-dim-body-b`,x1:t.x,y1:t.y,x2:n.x,y2:n.y,stroke:r,"stroke-width":i,"stroke-dasharray":a,"stroke-linecap":`round`,"pointer-events":`none`});e.appendChild(o),e.appendChild(s);for(let a of sh(t,n)){let t=ce(`line`,{class:`ann-dim-tick`,x1:a.x1,y1:a.y1,x2:a.x2,y2:a.y2,stroke:r,"stroke-width":i,"pointer-events":`none`});e.appendChild(t)}}function z(e){if(!e||!e.textContent)return 0;if(typeof e.getBBox==`function`)try{let t=e.getBBox();if(t&&isFinite(t.width)&&t.width>0)return t.width}catch{}return e.textContent.length*6.5}function B(e,t,n){let r=e.querySelector(`.ann-dim-hit`);r&&(r.setAttribute(`x1`,t.x),r.setAttribute(`y1`,t.y),r.setAttribute(`x2`,n.x),r.setAttribute(`y2`,n.y));let i=e.querySelector(`.ann-dim-label`),a=ch(t,n,i?z(i):0),o=e.querySelectorAll(`.ann-dim-tick`);if(o.length===2)for(let e=0;e<2;e++){let t=a.ticks[e];o[e].setAttribute(`x1`,t.x1),o[e].setAttribute(`y1`,t.y1),o[e].setAttribute(`x2`,t.x2),o[e].setAttribute(`y2`,t.y2)}let s=e.querySelector(`.ann-ep-p1`),c=e.querySelector(`.ann-ep-p2`);s&&(s.setAttribute(`cx`,t.x),s.setAttribute(`cy`,t.y)),c&&(c.setAttribute(`cx`,n.x),c.setAttribute(`cy`,n.y)),i&&(i.setAttribute(`x`,a.mid.x),i.setAttribute(`y`,a.mid.y),i.setAttribute(`transform`,`rotate(${a.angleDeg} ${a.mid.x} ${a.mid.y})`));let l=e.querySelector(`.ann-dim-body-a`),u=e.querySelector(`.ann-dim-body-b`);l&&(l.setAttribute(`x1`,a.segA.x1),l.setAttribute(`y1`,a.segA.y1),l.setAttribute(`x2`,a.segA.x2),l.setAttribute(`y2`,a.segA.y2)),u&&(u.setAttribute(`x1`,a.segB.x1),u.setAttribute(`y1`,a.segB.y1),u.setAttribute(`x2`,a.segB.x2),u.setAttribute(`y2`,a.segB.y2))}let V=e=>lh(e,g);function H(e,t){if(!o)return;let n;try{n=o(t)}catch{return}n&&(n.color!=null&&(e.style.color=n.color),n.fontFamily!=null&&(e.style.fontFamily=n.fontFamily),n.fontSize!=null&&(e.style.fontSize=n.fontSize+`px`),n.fontWeight!=null&&(e.style.fontWeight=String(n.fontWeight)))}let ke=Jm({container:e,getEntry:e=>d.get(e)||null,getResolvedStyle:e=>o?o(e):null,computeDimLabel:e=>V(e),emitStyleChange:(e,t)=>S(`styleChange`,e,t),emitRequestMenu:(e,t)=>{for(let n of x.requestMenu)try{n(e,t)}catch(e){console.warn(`annotation-renderer requestMenu listener error:`,e)}}});function Ae(){ke.hide()}function je(e,t){ke.show(e,t)}function Me(){ke.position()}function Ne(e){let t=new Set(e.map(e=>e.id));for(let[e,n]of[...d])t.has(e)||(n.el&&n.el.remove(),n.svgGroup&&n.svgGroup.remove(),d.delete(e),f.getFocalId()===e&&(f.setFocalId(null),Ae()));for(let t of e){if(t.type===`group`)continue;let e=l(t),n=d.get(t.id);if(!n)n=Pe(t),d.set(t.id,n);else{let e=n.el&&n.el.classList.contains(`editing`);n.record=t,e||Fe(n,t)}n.el&&(n.el.style.display=e.visible?``:`none`,n.el.classList.toggle(`locked`,!!e.locked),n.el.style.pointerEvents=e.locked?`none`:``),n.svgGroup&&(n.svgGroup.style.display=e.visible?``:`none`,n.svgGroup.classList.toggle(`locked`,!!e.locked),n.svgGroup.style.pointerEvents=e.locked?`none`:``),n.el&&!n.el.classList.contains(`editing`)&&(O(n.el,t),(t.type===`shipLabel`||t.type===`statsCard`)&&H(n.el,t));let r=f.has(t.id)||t.id===f.getFocalId();n.el&&n.el.classList.toggle(`selected`,r),n.svgGroup&&n.svgGroup.classList.toggle(`selected`,r)}let n=f.getFocalId();if(n&&d.has(n)){let e=d.get(n);if(e&&ke.isOpen()){let t=e.record.type,r=vh.has(t)||t===`text`||t===`shipLabel`||t===`statsCard`,i=ke.containsActiveElement();r&&!i&&je(n,e.record)}}}function Pe(t){let n=t.type;if(n===`text`){let n=k(t);return e.appendChild(n),E(n,t),{el:n,svgGroup:null,record:t}}if(n===`arrow`||n===`line`)return{el:null,svgGroup:_e(t),record:t};if(n===`rectangle`)return{el:null,svgGroup:ye(t),record:t};if(n===`callout`){let{g:e,el:n}=xe(t);return{el:n,svgGroup:e,record:t}}if(n===`shipLabel`){let n=Ce(t);return e.appendChild(n),{el:n,svgGroup:null,record:t}}if(n===`statsCard`){let n=Te(t);return e.appendChild(n),{el:n,svgGroup:null,record:t}}if(n===`dimensionLine`)return{el:null,svgGroup:De(t),record:t};if(n===`logo`){let n=L(t);return e.appendChild(n),{el:n,svgGroup:null,record:t}}return{el:null,svgGroup:null,record:t}}function Fe(e,t){let n=t.type;if(n===`text`)E(e.el,t),D(e.el,t),ee(e.el,t);else if(n===`arrow`||n===`line`)ve(e.svgGroup,t);else if(n===`rectangle`)be(e.svgGroup,t);else if(n===`callout`){if(Se(e.svgGroup,t),e.el){e.el.style.left=t.geometry.x+`px`,e.el.style.top=t.geometry.y+`px`,e.el.style.width=t.geometry.boxW+`px`,e.el.style.height=t.geometry.boxH+`px`;let n=e.el.querySelector(`.annotation-callout-text`);n&&(n.textContent=t.content.text)}}else n===`shipLabel`?e.el&&(e.el.style.left=t.geometry.x+`px`,e.el.style.top=t.geometry.y+`px`,we(e.el,t)):n===`statsCard`?e.el&&(e.el.style.left=t.geometry.x+`px`,e.el.style.top=t.geometry.y+`px`,I(e.el,t)):n===`dimensionLine`?Oe(e.svgGroup,t):n===`logo`&&e.el&&(e.el.style.left=t.geometry.x+`px`,e.el.style.top=t.geometry.y+`px`,Ee(e.el,t))}function Ie(e){if(e&&(e.camera!==void 0&&(p=e.camera),e.viewport!==void 0&&(m=e.viewport),e.getShipTransform!==void 0&&(h=e.getShipTransform),e.getShipSnapWorld!==void 0&&(g=e.getShipSnapWorld),e.projectWorldPoint!==void 0&&(c=e.projectWorldPoint),e.getResolvedContent!==void 0&&(s=e.getResolvedContent)),!p||!m)return;let t=h||yh;for(let[,e]of d){let n=e.record,r=n.anchor&&n.anchor.mode||`screen`;if(n.type===`dimensionLine`&&e.svgGroup){if(y.has(e.record.id))continue;let r=n.geometry.p1,i=n.geometry.p2,a={x:r.x,y:r.y},o={x:i.x,y:i.y},s=!1,l=e=>{if(!e)return null;if(e.shipUid&&e.kind&&g){let t=g(e.shipUid,e.kind);if(t)return t}return e.world||null},u=l(r.snapTo),d=l(i.snapTo);if(u&&c){let e=c(u);e?a=e:s=!0}else r.snapTo&&(r.snapTo.world||r.snapTo.shipUid)&&(s=!0);if(d&&c){let e=c(d);e?o=e:s=!0}else i.snapTo&&(i.snapTo.world||i.snapTo.shipUid)&&(s=!0);r.snapTo&&r.snapTo.shipUid&&!t(r.snapTo.shipUid)&&(s=!0),i.snapTo&&i.snapTo.shipUid&&!t(i.snapTo.shipUid)&&(s=!0),B(e.svgGroup,a,o);let f=e.svgGroup.querySelector(`.ann-dim-label`);f&&(f.textContent=V(n)),e.svgGroup.classList.toggle(`annotation-invalid`,s);continue}if(!e.el||e.el.classList.contains(`editing`)||r===`screen`)continue;let i=Gm(n,{camera:p,viewport:m,getShipTransform:t});if(i.valid){let t=i.x,n=i.y;e._dragDelta&&(t+=e._dragDelta.x,n+=e._dragDelta.y),e.el.style.left=t+`px`,e.el.style.top=n+`px`,e.el.classList.remove(`annotation-invalid`),e.el.removeAttribute(`title`)}else e.el.classList.add(`annotation-invalid`),r===`object`&&(e.el.title=`Ship removed`)}Me()}function Le(){let e=f.getIds();return e.length?e[0]:f.getFocalId()}function Re(){w([]),f.clear()}function ze(e){let t=d.get(e);return t?t.el:null}function Be(e){return e.el?e.el.getBoundingClientRect():e.svgGroup&&typeof e.svgGroup.getBoundingClientRect==`function`?e.svgGroup.getBoundingClientRect():null}function U(t){if(!t||t.length===0)return null;let n=e.getBoundingClientRect(),r=1/0,i=1/0,a=-1/0,o=-1/0,s=!1;for(let e of t){let t=d.get(e);if(!t)continue;let c=Be(t);if(!c)continue;let l=c.left-n.left,u=c.top-n.top;l<r&&(r=l),u<i&&(i=u),l+c.width>a&&(a=l+c.width),u+c.height>o&&(o=u+c.height),s=!0}return s?{x:r,y:i,w:a-r,h:o-i}:null}function Ve(){let t=e.getBoundingClientRect(),n=[];for(let[e,r]of d){let i=Be(r);i&&n.push({id:e,x:i.left-t.left,y:i.top-t.top,w:i.width,h:i.height})}return n}function He(e,t,n,r){let i=Ve(),a=[];for(let o of i){let i=o.x+o.w/2,s=o.y+o.h/2;i>=e&&i<=n&&s>=t&&s<=r&&a.push(o.id)}return a}function Ue(e){b=typeof e==`function`?e:null}function We(){for(let e of d.values())e.el&&e.el.remove(),e.svgGroup&&e.svgGroup.remove();d.clear();for(let e of Object.values(x))e.clear();Ae(),u.remove(),f.clear()}function Ge(){for(let e of d.values())e.el&&!e.el.classList.contains(`editing`)&&(O(e.el,e.record),(e.record.type===`shipLabel`||e.record.type===`statsCard`)&&H(e.el,e.record))}function Ke(){for(let e of d.values()){let t=e.record.type;if(t===`shipLabel`&&e.el)we(e.el,e.record);else if(t===`statsCard`&&e.el)I(e.el,e.record);else if(t===`dimensionLine`&&e.svgGroup){let t=e.svgGroup.querySelector(`.ann-dim-label`);t&&(t.textContent=V(e.record))}}}function qe(e){if(!v)return;let t=v,n=Je;v=null,Je=null,_=!1,n===`p1`||n===`p2`?S(`endpointShipPick`,t,n,e):S(`anchorChange`,t,{mode:`object`,shipId:e,offset:{x:0,y:0}})}let Je=null;function Ye(){return _}return{setAnnotations:Ne,update:Ie,startInlineEdit:se,setSelected:C,setSelectedIds:w,setSelectedMulti:T,clearSelection:Re,getSelectedId:Le,restyleAll:Ge,refreshDataBoundContent:Ke,enterPickMode(e){e===null?(_=!1,v=null,Je=null):(_=!0,v=e,Je=null)},enterEndpointPickMode(e,t){_=!0,v=e,Je=t},commitShipPick:qe,isPickMode:Ye,getElement:ze,getBBox:U,getAllRects:Ve,findInRect:He,setSnapResolver:Ue,container:e,dispose:We,onSelect:e=>(x.select.add(e),()=>x.select.delete(e)),onMove:e=>(x.move.add(e),()=>x.move.delete(e)),onMoveEndpoint:e=>(x.moveEndpoint.add(e),()=>x.moveEndpoint.delete(e)),onMoveLeader:e=>(x.moveLeader.add(e),()=>x.moveLeader.delete(e)),onResizeRect:e=>(x.resizeRect.add(e),()=>x.resizeRect.delete(e)),onResizeCallout:e=>(x.resizeCallout.add(e),()=>x.resizeCallout.delete(e)),onEdit:e=>(x.edit.add(e),()=>x.edit.delete(e)),onStyleChange:e=>(x.styleChange.add(e),()=>x.styleChange.delete(e)),onRequestMenu:e=>(x.requestMenu.add(e),()=>x.requestMenu.delete(e)),onAnchorChange:e=>(x.anchorChange.add(e),()=>x.anchorChange.delete(e)),onMoveStart:e=>(x.moveStart.add(e),()=>x.moveStart.delete(e)),onMoveLive:e=>(x.moveLive.add(e),()=>x.moveLive.delete(e)),onMoveEnd:e=>(x.moveEnd.add(e),()=>x.moveEnd.delete(e)),onPointerDown:e=>(x.pointerDown.add(e),()=>x.pointerDown.delete(e)),onContextMenu:e=>(x.contextMenu.add(e),()=>x.contextMenu.delete(e)),onMoveGroup:e=>(x.moveGroup.add(e),()=>x.moveGroup.delete(e)),onEndpointShipPick:e=>(x.endpointShipPick.add(e),()=>x.endpointShipPick.delete(e)),drawToCanvas(t,n,r,i,a){ph({entries:d,container:e},t,n,r,i,a)}}}function xh({shipSelection:e,annotationSelection:t,cloudSelection:n}){let r=!1;function i(i){r=!0;try{i!==`ship`&&e&&e.count&&e.count()>0&&e.clear(),i!==`annotation`&&t&&t.count&&t.count()>0&&t.clear(),i!==`cloud`&&n&&n.count&&n.count()>0&&n.clear()}finally{r=!1}}return t.onChange(e=>{!r&&e.length>0&&i(`annotation`)}),e.onChange(e=>{!r&&e.length>0&&i(`ship`)}),n&&n.onChange(e=>{!r&&e.length>0&&i(`cloud`)}),{suppressed(e){r=!0;try{e()}finally{r=!1}}}}function Sh(e){let t=[];return e.onChange((e,n)=>{for(let r of t)r(e,n)}),{use(e){t.push(e)},on(e,n){let r=new Set(Array.isArray(e)?e:[e]);t.push((e,t)=>{if(e===`_batch`){t&&Object.keys(t).some(e=>r.has(e))&&n(`_batch`,t);return}r.has(e)&&n(e,t)})}}}var Ch=Object.freeze([{id:`rajdhani`,family:`Rajdhani`,label:`Rajdhani`,weight:600,woff2Path:`./fonts/rajdhani-600-latin.woff2`,bundled:!0,cssValue:`'Rajdhani', sans-serif`},{id:`exo2`,family:`Exo 2`,label:`Exo 2`,weight:400,woff2Path:`./fonts/exo2-latin.woff2`,bundled:!0,cssValue:`'Exo 2', sans-serif`},{id:`orbitron`,family:`Orbitron`,label:`Orbitron`,weight:600,woff2Path:`./fonts/orbitron-600-latin.woff2`,bundled:!1,cssValue:`'Orbitron', sans-serif`},{id:`teko`,family:`Teko`,label:`Teko`,weight:600,woff2Path:`./fonts/teko-600-latin.woff2`,bundled:!1,cssValue:`'Teko', sans-serif`},{id:`barlow`,family:`Barlow Condensed`,label:`Barlow Condensed`,weight:600,woff2Path:`./fonts/barlow-condensed-600-latin.woff2`,bundled:!1,cssValue:`'Barlow Condensed', sans-serif`},{id:`russo`,family:`Russo One`,label:`Russo One`,weight:400,woff2Path:`./fonts/russo-one-400-latin.woff2`,bundled:!1,cssValue:`'Russo One', sans-serif`},{id:`bebas`,family:`Bebas Neue`,label:`Bebas Neue`,weight:400,woff2Path:`./fonts/bebas-neue-400-latin.woff2`,bundled:!1,cssValue:`'Bebas Neue', sans-serif`},{id:`michroma`,family:`Michroma`,label:`Michroma`,weight:400,woff2Path:`./fonts/michroma-400-latin.woff2`,bundled:!1,cssValue:`'Michroma', sans-serif`},{id:`play`,family:`Play`,label:`Play`,weight:400,woff2Path:`./fonts/play-400-latin.woff2`,bundled:!1,cssValue:`'Play', sans-serif`},{id:`saira`,family:`Saira`,label:`Saira`,weight:600,woff2Path:`./fonts/saira-600-latin.woff2`,bundled:!1,cssValue:`'Saira', sans-serif`},{id:`zenDots`,family:`Zen Dots`,label:`Zen Dots`,weight:400,woff2Path:`./fonts/zen-dots-400-latin.woff2`,bundled:!1,cssValue:`'Zen Dots', sans-serif`},{id:`blackOps`,family:`Black Ops One`,label:`Black Ops One`,weight:400,woff2Path:`./fonts/black-ops-one-400-latin.woff2`,bundled:!1,cssValue:`'Black Ops One', sans-serif`}]),wh=typeof document<`u`&&document.fonts?document.fonts:null,Th=new Map;function Eh(){return Ch}function Dh(e){if(Th.has(e))return Th.get(e);let t=Ch.find(t=>t.id===e);if(!t){let t=Promise.reject(Error(`font-loader: unknown font id "`+e+`"`));return t.catch(()=>{}),Th.set(e,t),t}if(t.bundled){let t=Promise.resolve();return Th.set(e,t),t}let n=Oh(t);return Th.set(e,n),n}async function Oh(e){let t=wh;if(!t)return;let n=new FontFace(e.family,`url(`+e.woff2Path+`) format("woff2")`,{weight:String(e.weight),display:`swap`,unicodeRange:`U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD`});await n.load(),t.add(n)}function kh({container:e,getRecord:t,getResolvedStyle:n,getActiveTheme:r,setOverride:i,clearOverride:a,liveOverride:o,onDelete:s}){if(!e)throw Error(`annotation-prop-panel: container required`);let c=null;e.innerHTML=Ah();let l=e.querySelector(`#ann-prop-font`),u=e.querySelector(`#ann-prop-color`),d=e.querySelector(`#ann-prop-swatches`),f=e.querySelector(`#ann-prop-reset-font`),p=e.querySelector(`#ann-prop-reset-color`),m=e.querySelector(`#ann-prop-delete`);m&&m.addEventListener(`click`,()=>{c&&s&&s(c)});for(let e of Eh()){let t=document.createElement(`option`);t.value=e.family,t.textContent=e.label,t.style.fontFamily=e.family,l.appendChild(t)}l.addEventListener(`change`,async()=>{if(!c)return;let e=l.value,t=Eh().find(t=>t.family===e);if(t)try{await Dh(t.id)}catch{}let n=t?t.cssValue:`'`+e+`', sans-serif`;i(c,`text.fontFamily`,n)}),f.addEventListener(`click`,()=>{c&&(a(c,`text.fontFamily`),g())}),u.addEventListener(`input`,()=>{c&&o&&o(c,`text.color`,u.value)}),u.addEventListener(`change`,()=>{c&&i(c,`text.color`,u.value)}),p.addEventListener(`click`,()=>{c&&(a(c,`text.color`),_())});function h(){d.innerHTML=``;let e=r?r():null,t=e&&Array.isArray(e.palette)?e.palette:[];for(let e of t){let t=document.createElement(`button`);t.type=`button`,t.className=`ann-prop-swatch`,t.style.background=e,t.title=e,t.addEventListener(`click`,()=>{c&&(i(c,`text.color`,e),u.value=v(e))}),d.appendChild(t)}}function g(){if(!c)return;let e=t(c);if(!e)return;let r=n?n(e):null;if(r&&r.fontFamily){let e=r.fontFamily.match(/['"]?([^'",]+)['"]?/),t=e?e[1].trim():r.fontFamily;l.value!==t&&(l.value=t)}}function _(){if(!c)return;let e=t(c);if(!e)return;let r=n?n(e):null;r&&r.color&&(u.value=v(r.color))}function v(e){if(!e)return`#ffffff`;if(/^#[0-9a-fA-F]{6}$/.test(e))return e;if(/^#[0-9a-fA-F]{3}$/.test(e)){let t=e[1]+e[1],n=e[2]+e[2],r=e[3]+e[3];return`#`+t+n+r}try{let t=document.createElement(`canvas`);t.width=t.height=1;let n=t.getContext(`2d`);n.fillStyle=e,n.fillRect(0,0,1,1);let r=n.getImageData(0,0,1,1).data;return`#`+y(r[0])+y(r[1])+y(r[2])}catch{return`#ffffff`}}function y(e){return e.toString(16).padStart(2,`0`)}function b(t){c=t,h(),g(),_(),e.hidden=!1}function x(){c=null,e.hidden=!0}function S(){c&&(h(),g(),_())}return{show:b,hide:x,refresh:S}}function Ah(){return`<div class="ann-prop-header">
  <span>Element Properties</span>
  <button id="ann-prop-delete" class="ann-prop-delete-btn" title="Delete annotation" aria-label="Delete annotation">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
  </button>
</div>
<div class="ann-prop-row">
  <label class="ann-prop-label" for="ann-prop-font">Font</label>
  <div class="ann-prop-ctrl">
    <select id="ann-prop-font" class="ann-prop-select"></select>
    <button id="ann-prop-reset-font" class="ann-prop-reset" title="Reset to theme default">&#x21BA;</button>
  </div>
</div>
<div class="ann-prop-row">
  <label class="ann-prop-label" for="ann-prop-color">Color</label>
  <div class="ann-prop-ctrl">
    <input id="ann-prop-color" type="color" class="ann-prop-color-input" value="#ffffff">
    <div id="ann-prop-swatches" class="ann-prop-swatches"></div>
    <button id="ann-prop-reset-color" class="ann-prop-reset" title="Reset to theme default">&#x21BA;</button>
  </div>
</div>`}function jh(e,t){if(!e||typeof e!=`object`)return;let n=t.split(`.`),r=e;for(let e of n){if(typeof r!=`object`||!r)return;r=r[e]}return r}function Mh(e,t){let n=t||{},r=n.overrides||{},i=Array.isArray(n.groupOverrides)?n.groupOverrides:[],a=jh(r,e);if(a!==void 0)return{value:a,source:`element`};for(let t=i.length-1;t>=0;t--){let n=jh(i[t],e);if(n!==void 0)return{value:n,source:`group`}}let o=n.theme||null;if(n.matchTargetManufacturer&&typeof n.lookupManufacturerTheme==`function`){let e=n.lookupManufacturerTheme(n.matchTargetManufacturer);e&&(o=e)}if(o&&o.defaults){let t=jh(o.defaults,e);if(t!==void 0)return{value:t,source:`theme`}}return{value:void 0,source:`default`}}function Nh(e,t){if(!e||typeof e!=`object`||jh(e,t)===void 0)return e;let n=t.split(`.`),r=JSON.parse(JSON.stringify(e)),i=r;for(let t=0;t<n.length-1;t++){let r=n[t];if(i[r]==null||typeof i[r]!=`object`)return e;i=i[r]}delete i[n[n.length-1]];function a(e,t){if(t>=n.length-1)return;let r=n[t];e[r]&&typeof e[r]==`object`&&Object.keys(e[r]).length===0&&delete e[r]}for(let e=n.length-2;e>=0;e--){let t=r;for(let r=0;r<e;r++)t=t[n[r]];a(t,e)}return r}function Ph(){let e=new Set,t=new Set;function n(){let n=[...e];for(let e of t)try{e(n)}catch(e){console.warn(`annotation-selection listener error:`,e)}}return{set(t){e.clear(),t!=null&&e.add(t),n()},add(t){t!=null&&(e.has(t)||(e.add(t),n()))},addRange(t){let r=!1;for(let n of t)e.has(n)||(e.add(n),r=!0);r&&n()},toggle(t){e.has(t)?e.delete(t):e.add(t),n()},remove(t){e.has(t)&&(e.delete(t),n())},clear(){e.size!==0&&(e.clear(),n())},setAll(t){e.clear();for(let n of t)e.add(n);n()},has(t){return e.has(t)},getIds(){return[...e]},count(){return e.size},onChange(e){return t.add(e),()=>t.delete(e)}}}var Fh=5e-4,Ih=1,Lh=.1,Rh=1e5;function zh(){return typeof crypto<`u`&&typeof crypto.randomUUID==`function`?crypto.randomUUID():`c_`+Math.random().toString(36).slice(2,10)+Date.now().toString(36)}function Bh(e){let t=typeof e==`number`&&isFinite(e)?e:0;return t<0?0:t>1?1:t}function Vh(e,t,n,r){let i=typeof e==`number`&&isFinite(e)?e:r;return i<t?t:i>n?n:i}function Hh(e){return Array.isArray(e)&&e.length===3&&e.every(e=>typeof e==`number`&&isFinite(e))}function Uh(e){return e.type=`cloud`,e.shape!==`box`&&e.shape!==`sphere`&&(e.shape=`box`),Hh(e.position)||(e.position=[0,0,0]),Hh(e.rotation)||(e.rotation=[0,0,0]),Hh(e.size)||(e.size=[100,100,100]),typeof e.tint!=`string`&&(e.tint=`#ffffff`),typeof e.density!=`number`&&(e.density=.5),typeof e.noiseScale!=`number`&&(e.noiseScale=.01),typeof e.detail!=`number`&&(e.detail=.5),typeof e.coverage!=`number`&&(e.coverage=.5),typeof e.softness!=`number`&&(e.softness=.5),typeof e.driftSpeed!=`number`&&(e.driftSpeed=0),(typeof e.seed!=`number`||!isFinite(e.seed))&&(e.seed=Math.floor(Math.random()*1e6)),typeof e.visible!=`boolean`&&(e.visible=!0),e}function Wh(e){if(!e||typeof e!=`object`)throw Error(`cloud-store: record must be an object`);if(e.type!==`cloud`)throw Error(`cloud-store: unsupported type `+e.type);if(!Hh(e.position))throw Error(`cloud-store: position must be a length-3 numeric array`);if(!Hh(e.rotation))throw Error(`cloud-store: rotation must be a length-3 numeric array`);if(!Hh(e.size))throw Error(`cloud-store: size must be a length-3 numeric array`);if(typeof e.tint!=`string`)throw Error(`cloud-store: tint must be a string`)}function Gh(e){return e.shape=e.shape===`sphere`?`sphere`:`box`,e.visible=!!e.visible,e.density=Bh(e.density),e.detail=Bh(e.detail),e.coverage=Bh(e.coverage),e.softness=Bh(e.softness),e.driftSpeed=Bh(e.driftSpeed),e.noiseScale=Vh(e.noiseScale,Fh,Ih,.01),Array.isArray(e.size)&&(e.size=e.size.map(e=>Vh(e,Lh,Rh,100))),e}function Kh(e){return JSON.parse(JSON.stringify(e))}function qh(){let e=new Map,t=new Set,n=0;function r(){if(!(n>0))for(let e of t)try{e()}catch(e){console.warn(`cloud-store listener error:`,e)}}function i(t){let n=Kh(t);if(n.id||=zh(),Uh(n),Gh(n),Wh(n),e.has(n.id))throw Error(`cloud-store: duplicate id `+n.id);return e.set(n.id,n),r(),n.id}function a(t){return e.has(t)?(e.delete(t),r(),!0):!1}function o(t,n){let i=e.get(t);if(!i)return!1;let a={...i,...n};return Gh(a),Wh(a),e.set(t,a),r(),!0}function s(t){let n=e.get(t);return n?Kh(n):null}function c(){return Array.from(e.values()).map(Kh)}function l(){e.size!==0&&(e.clear(),r())}function u(){return{clouds:c()}}function d(t){n++;try{e.clear();let n=t&&Array.isArray(t.clouds)?t.clouds:[];for(let t of n)try{let n=Kh(t);n.id||=zh(),Uh(n),Gh(n),Wh(n),e.set(n.id,n)}catch(e){console.warn(`cloud-store: skipping invalid record on deserialize:`,e.message)}}finally{n--}r()}function f(e){return t.add(e),()=>t.delete(e)}function p(){return e.size}return{add:i,remove:a,update:o,get:s,list:c,clear:l,serialize:u,deserialize:d,onChange:f,size:p}}function Jh(){let e=new Set,t=new Set;function n(){let n=[...e];for(let e of t)try{e(n)}catch(e){console.warn(`cloud-selection listener error:`,e)}}return{set(t){e.clear(),t!=null&&e.add(t),n()},add(t){t!=null&&(e.has(t)||(e.add(t),n()))},addRange(t){let r=!1;for(let n of t)e.has(n)||(e.add(n),r=!0);r&&n()},toggle(t){e.has(t)?e.delete(t):e.add(t),n()},remove(t){e.has(t)&&(e.delete(t),n())},clear(){e.size!==0&&(e.clear(),n())},setAll(t){e.clear();for(let n of t)e.add(n);n()},has(t){return e.has(t)},getIds(){return[...e]},count(){return e.size},onChange(e){return t.add(e),()=>t.delete(e)}}}function Yh({container:e,getRecord:t,liveParam:n,setParam:r,onDelete:i}){if(!e)throw Error(`cloud-prop-panel: container required`);let a=null;e.innerHTML=Zh();let o=e.querySelector(`#cloud-prop-shape`),s=e.querySelector(`#cloud-prop-box-rows`),c=e.querySelector(`#cloud-prop-sphere-row`),l=e.querySelector(`#cloud-prop-tint`),u=e.querySelector(`#cloud-prop-delete`),d={"cloud-prop-w":`size.0`,"cloud-prop-h":`size.1`,"cloud-prop-d":`size.2`,"cloud-prop-radius":`size.0`,"cloud-prop-density":`density`,"cloud-prop-noise":`noiseScale`,"cloud-prop-detail":`detail`,"cloud-prop-coverage":`coverage`,"cloud-prop-softness":`softness`,"cloud-prop-drift":`driftSpeed`},f={};for(let t of Object.keys(d)){let i=e.querySelector(`#`+t);if(!i)continue;f[t]=i;let o=d[t];i.addEventListener(`input`,()=>{a&&n(a,o,+i.value)}),i.addEventListener(`change`,()=>{a&&r(a,o,+i.value)})}l&&(l.addEventListener(`input`,()=>{a&&n(a,`tint`,l.value)}),l.addEventListener(`change`,()=>{a&&r(a,`tint`,l.value)})),o&&o.addEventListener(`change`,()=>{a&&(r(a,`shape`,o.value),p(o.value))}),u&&u.addEventListener(`click`,()=>{a&&i&&i(a)});function p(e){let t=e===`sphere`;s&&(s.hidden=t),c&&(c.hidden=!t)}function m(e,t){let n=f[e];n!=null&&typeof t==`number`&&(n.value=String(t))}function h(e){o&&(o.value=e.shape===`sphere`?`sphere`:`box`);let t=Array.isArray(e.size)?e.size:[100,100,100];m(`cloud-prop-w`,t[0]),m(`cloud-prop-h`,t[1]),m(`cloud-prop-d`,t[2]),m(`cloud-prop-radius`,t[0]),m(`cloud-prop-density`,e.density),m(`cloud-prop-noise`,e.noiseScale),m(`cloud-prop-detail`,e.detail),m(`cloud-prop-coverage`,e.coverage),m(`cloud-prop-softness`,e.softness),m(`cloud-prop-drift`,e.driftSpeed),l&&typeof e.tint==`string`&&(l.value=e.tint)}function g(n){a=n;let r=t?t(n):null;r&&(h(r),p(r.shape)),e.hidden=!1}function _(){a=null,e.hidden=!0}return{show:g,hide:_}}function Xh(e,t,n,r,i){return`
<div class="cloud-prop-row">
  <label class="cloud-prop-label" for="${e}">${t}</label>
  <div class="cloud-prop-ctrl">
    <input id="${e}" class="settings-slider" type="range" min="${n}" max="${r}" step="${i}">
  </div>
</div>`}function Zh(){return`
<div class="cloud-prop-header">
  <span>Cloud Properties</span>
  <button id="cloud-prop-delete" class="cloud-prop-delete-btn" title="Delete cloud" aria-label="Delete cloud">
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
  </button>
</div>
<div class="cloud-prop-row">
  <label class="cloud-prop-label" for="cloud-prop-shape">Shape</label>
  <div class="cloud-prop-ctrl">
    <select id="cloud-prop-shape" class="ann-prop-select">
      <option value="box">Box</option>
      <option value="sphere">Sphere</option>
    </select>
  </div>
</div>
<div id="cloud-prop-box-rows">
  ${Xh(`cloud-prop-w`,`Width`,10,2e3,10)}
  ${Xh(`cloud-prop-h`,`Height`,10,2e3,10)}
  ${Xh(`cloud-prop-d`,`Depth`,10,2e3,10)}
</div>
<div id="cloud-prop-sphere-row" hidden>
  ${Xh(`cloud-prop-radius`,`Radius`,10,2e3,10)}
</div>
${Xh(`cloud-prop-density`,`Density`,0,1,.01)}
${Xh(`cloud-prop-noise`,`Noise`,.001,.05,.001)}
${Xh(`cloud-prop-detail`,`Detail`,0,1,.01)}
${Xh(`cloud-prop-coverage`,`Coverage`,0,1,.01)}
${Xh(`cloud-prop-softness`,`Softness`,0,1,.01)}
${Xh(`cloud-prop-drift`,`Drift`,0,1,.01)}
<div class="cloud-prop-row">
  <label class="cloud-prop-label" for="cloud-prop-tint">Tint</label>
  <div class="cloud-prop-ctrl">
    <input id="cloud-prop-tint" type="color" class="ann-prop-color-input" value="#ffffff">
  </div>
</div>
`.trim()}var Qh=[{name:`nw`,sx:-1,sy:-1},{name:`n`,sx:0,sy:-1},{name:`ne`,sx:1,sy:-1},{name:`e`,sx:1,sy:0},{name:`se`,sx:1,sy:1},{name:`s`,sx:0,sy:1},{name:`sw`,sx:-1,sy:1},{name:`w`,sx:-1,sy:0}];function $h({container:e}){if(!e)throw Error(`annotation-handles: container required`);let t=document.createElement(`div`);t.className=`annotation-handles-root`,t.style.position=`absolute`,t.style.left=`0`,t.style.top=`0`,t.style.width=`100%`,t.style.height=`100%`,t.style.pointerEvents=`none`,e.appendChild(t);let n=document.createElement(`div`);n.className=`annotation-handles-bbox`,n.style.position=`absolute`,n.style.pointerEvents=`none`,n.hidden=!0,t.appendChild(n);let r=document.createElement(`div`);r.className=`annotation-snap-guide annotation-snap-guide-x`,r.style.position=`absolute`,r.style.pointerEvents=`none`,r.hidden=!0,t.appendChild(r);let i=document.createElement(`div`);i.className=`annotation-snap-guide annotation-snap-guide-y`,i.style.position=`absolute`,i.style.pointerEvents=`none`,i.hidden=!0,t.appendChild(i);let a=new Map;for(let e of Qh){let t=document.createElement(`div`);t.className=`annotation-handle annotation-handle-`+e.name,t.dataset.handle=e.name,t.style.position=`absolute`,t.style.pointerEvents=`auto`,n.appendChild(t),a.set(e.name,t)}let o={resizeStart:new Set,resize:new Set,resizeEnd:new Set};function s(e,...t){for(let n of o[e])try{n(...t)}catch(e){console.warn(`annotation-handles listener error:`,e)}}function c(e){if(!e){n.hidden=!0;return}n.hidden=!1,n.style.left=e.x+`px`,n.style.top=e.y+`px`,n.style.width=e.w+`px`,n.style.height=e.h+`px`}function l(){c(null),f()}function u(e,t){r.hidden=!1,r.style.left=e+`px`,r.style.top=`0px`,r.style.width=`1px`,r.style.height=(t&&t.height?t.height:4e3)+`px`}function d(e,t){i.hidden=!1,i.style.left=`0px`,i.style.top=e+`px`,i.style.width=(t&&t.width?t.width:4e3)+`px`,i.style.height=`1px`}function f(){r.hidden=!0,i.hidden=!0}for(let e of Qh){let t=a.get(e.name),n=null;t.addEventListener(`pointerdown`,r=>{r.button===0&&(r.stopPropagation(),r.preventDefault(),n={pid:r.pointerId,sx:r.clientX,sy:r.clientY,kind:e},t.setPointerCapture(r.pointerId),s(`resizeStart`,e.name))}),t.addEventListener(`pointermove`,t=>{if(!n||n.pid!==t.pointerId)return;let r=t.clientX-n.sx,i=t.clientY-n.sy;s(`resize`,{handle:e.name,sx:e.sx,sy:e.sy,dx:r,dy:i,altKey:t.altKey})});let r=e=>{if(!n||n.pid!==e.pointerId)return;let r=n.kind.name;try{t.releasePointerCapture(n.pid)}catch{}n=null,s(`resizeEnd`,r)};t.addEventListener(`pointerup`,r),t.addEventListener(`pointercancel`,r)}let p=!0;function m(e){p=!!e;for(let e of a.values())e.style.display=p?``:`none`}function h(){t.remove();for(let e of Object.values(o))e.clear()}return{setBBox:c,clear:l,showGuideX:u,showGuideY:d,hideGuides:f,setResizable:m,onResizeStart:e=>(o.resizeStart.add(e),()=>o.resizeStart.delete(e)),onResize:e=>(o.resize.add(e),()=>o.resize.delete(e)),onResizeEnd:e=>(o.resizeEnd.add(e),()=>o.resizeEnd.delete(e)),dispose:h}}function eg(e,t,n,r=6){let i=null,a=r+1,o=null,s=r+1;if(Array.isArray(n)){for(let c of n)if(!(!c||typeof c.value!=`number`)){if(c.axis===`x`){let t=Math.abs(c.value-e);t<=r&&t<a&&(i=c,a=t)}else if(c.axis===`y`){let e=Math.abs(c.value-t);e<=r&&e<s&&(o=c,s=e)}}}return{x:i?i.value:e,y:o?o.value:t,snappedX:i,snappedY:o}}function tg(e){if(!e)return[];let t=e.width,n=e.height;return[{axis:`x`,value:0,kind:`viewport-edge`},{axis:`x`,value:t/2,kind:`viewport-center`},{axis:`x`,value:t,kind:`viewport-edge`},{axis:`y`,value:0,kind:`viewport-edge`},{axis:`y`,value:n/2,kind:`viewport-center`},{axis:`y`,value:n,kind:`viewport-edge`}]}function ng(e,t=`rect`){let n=[];if(!Array.isArray(e))return n;for(let r of e){if(!r)continue;let e=r.x,i=r.x+r.w,a=r.x+r.w/2,o=r.y,s=r.y+r.h,c=r.y+r.h/2;n.push({axis:`x`,value:e,kind:t+`-edge`}),n.push({axis:`x`,value:a,kind:t+`-center`}),n.push({axis:`x`,value:i,kind:t+`-edge`}),n.push({axis:`y`,value:o,kind:t+`-edge`}),n.push({axis:`y`,value:c,kind:t+`-center`}),n.push({axis:`y`,value:s,kind:t+`-edge`})}return n}function rg(e,t=10,n=10){return Array.isArray(e)?e.map(e=>{let r=JSON.parse(JSON.stringify(e));return delete r.id,r.geometry&&typeof r.geometry.x==`number`&&(r.geometry.x=r.geometry.x+t,r.geometry.y=r.geometry.y+n),r}):[]}function ig(e){let{store:t,selection:n,renderer:r,handles:i,history:a,clipboard:o}=e;function s(e){if(!e||e.length===0)return;let r=e.map(e=>t.get(e)).filter(Boolean);if(r.length!==0){for(let e of r)t.remove(e.id);for(let e of r)t.add(e);a.guardedPush(),n.setAll(r.map(e=>e.id))}}function c(e){if(!e||e.length===0)return;let r=t.list(),i=new Set(e),o=r.filter(e=>!i.has(e.id)),s=r.filter(e=>i.has(e.id));if(s.length!==0){for(let e of r)t.remove(e.id);for(let e of s)t.add(e);for(let e of o)t.add(e);a.guardedPush(),n.setAll(s.map(e=>e.id))}}function l(){let e=n.getIds();if(e.length!==0){for(let n of e)t.remove(n);n.clear(),i&&i.clear&&i.clear(),a.guardedPush()}}function u(e={x:10,y:10}){let r=n.getIds();if(r.length===0)return[];let i=rg(r.map(e=>t.get(e)).filter(Boolean),e.x,e.y),o=[];for(let e of i){let n=t.add(e);o.push(n)}return n.setAll(o),a.guardedPush(),o}function d(){let e=n.getIds();if(e.length===0)return;let r=e.map(e=>t.get(e)).filter(Boolean);o&&o.write(r)}function f(){if(!o)return;let e=o.read();if(!e||e.length===0)return;let r=rg(e,10,10),i=[];for(let e of r)i.push(t.add(e));n.setAll(i),a.guardedPush()}function p(e,r){let i=n.getIds();if(i.length!==0){for(let n of i){let i=t.get(n);i&&t.update(n,{geometry:{x:i.geometry.x+e,y:i.geometry.y+r}})}a.guardedPush()}}function m(){let e=n.getIds();if(!e||e.length===0)return;let r=!1;for(let n of e){let e=t.get(n);if(!e)continue;let i=e.overrides&&Object.keys(e.overrides).length>0,a=e.style&&Object.keys(e.style).length>0;!i&&!a||(t.update(n,{overrides:null,style:null}),r=!0)}r&&a.guardedPush()}function h(e){let a=e.target;if(a&&(a.tagName===`INPUT`||a.tagName===`TEXTAREA`||a.tagName===`SELECT`||a.isContentEditable))return;if(e.key===`Escape`){if(n.count()>0){n.clear(),i&&i.clear&&i.clear(),e.preventDefault(),e.stopPropagation();return}_();return}if((e.ctrlKey||e.metaKey)&&(e.key===`a`||e.key===`A`)){if(n.count()>0){let i=t.list().map(e=>e.id);n.setAll(i),r.setSelectedIds(i),e.preventDefault(),e.stopPropagation()}return}if(n.count()===0)return;if((e.ctrlKey||e.metaKey)&&(e.key===`d`||e.key===`D`)){e.preventDefault(),e.stopPropagation(),u();return}if((e.ctrlKey||e.metaKey)&&(e.key===`c`||e.key===`C`)){d();return}if((e.ctrlKey||e.metaKey)&&(e.key===`v`||e.key===`V`)){f(),e.preventDefault();return}if(e.key===`Delete`){e.preventDefault(),e.stopPropagation(),l();return}let o=e.shiftKey?10:1;if(e.key===`ArrowLeft`){e.preventDefault(),p(-o,0);return}if(e.key===`ArrowRight`){e.preventDefault(),p(o,0);return}if(e.key===`ArrowUp`){e.preventDefault(),p(0,-o);return}if(e.key===`ArrowDown`){e.preventDefault(),p(0,o);return}}let g=null;function _(){g&&(g.remove(),g=null,document.removeEventListener(`pointerdown`,v,!0))}function v(e){g&&!g.contains(e.target)&&_()}function y(i,a){_();let o=[{label:`Copy`,fn:()=>{d()}},{label:`Duplicate`,fn:()=>{u()}},{label:`Delete`,fn:()=>{l()}},{sep:!0},{label:`Bring to front`,fn:()=>{s(n.getIds())}},{label:`Send to back`,fn:()=>{c(n.getIds())}}],f=n.getIds();if(f.length===1){let n=t.get(f[0]);n&&(n.type===`shipLabel`||n.type===`statsCard`)&&(o.push({sep:!0}),o.push({label:n.anchor&&n.anchor.shipId?`Re-link to ship…`:`Link to ship…`,fn:()=>{r&&r.enterPickMode&&(r.enterPickMode(n.id),e.setCanvasPickCursor&&e.setCanvasPickCursor(!0))}}))}o.push({sep:!0}),o.push({label:`Reset to theme defaults`,fn:()=>{m()}}),g=document.createElement(`div`),g.className=`annotation-context-menu`,g.style.position=`fixed`,g.style.left=i+`px`,g.style.top=a+`px`,g.style.zIndex=`10000`;for(let e of o){if(e.sep){let e=document.createElement(`div`);e.className=`annotation-context-menu-sep`,g.appendChild(e);continue}let t=document.createElement(`button`);t.type=`button`,t.className=`annotation-context-menu-item`,t.textContent=e.label,t.addEventListener(`click`,()=>{try{e.fn()}finally{_()}}),g.appendChild(t)}document.body.appendChild(g);let p=g.getBoundingClientRect(),h=i,y=a;h+p.width>window.innerWidth&&(h=window.innerWidth-p.width-4),y+p.height>window.innerHeight&&(y=window.innerHeight-p.height-4),g.style.left=Math.max(4,h)+`px`,g.style.top=Math.max(4,y)+`px`,setTimeout(()=>document.addEventListener(`pointerdown`,v,!0),0)}r.onContextMenu((e,t)=>{y(t.clientX,t.clientY)}),document.addEventListener(`keydown`,h,!0);function b(){document.removeEventListener(`keydown`,h,!0),_()}return{deleteSelected:l,duplicateSelected:u,copySelected:d,pasteFromClipboard:f,nudgeSelected:p,bringToFront:s,sendToBack:c,showContextMenu:y,hideContextMenu:_,dispose:b}}function ag(e,t){return e?{showShipDb:!1,showMyFleet:!1,showSceneTree:!0}:t?{showShipDb:!1,showMyFleet:!0,showSceneTree:!1}:{showShipDb:!0,showMyFleet:!0,showSceneTree:!1}}var og=Object.freeze([`name`,`manufacturer`,`classification`,`size`,`role`,`foci`,`length`,`beam`,`height`,`mass`,`crew`,`cargo`,`shieldHp`,`fuelCapacity`]),sg=Object.freeze({name:`Name`,manufacturer:`Manufacturer`,classification:`Class`,size:`Size`,role:`Role`,foci:`Foci`,length:`Length`,beam:`Beam`,height:`Height`,mass:`Mass`,crew:`Crew`,cargo:`Cargo`,shieldHp:`Shield HP`,fuelCapacity:`Fuel`});function cg(e){return sg[e]||e}function lg(e,t){if(!(!e||typeof e!=`object`))switch(t){case`length`:return e.dimensions?.length;case`beam`:return e.dimensions?.beam;case`height`:return e.dimensions?.height;case`crew`:{let t=e.crew;return t?typeof t==`number`?t:t.min==null&&t.max==null?void 0:t.min===t.max||t.max==null?t.min:t.min==null?t.max:t.min===t.max?t.min:`${t.min}-${t.max}`:void 0}case`fuelCapacity`:return e.propulsion?.fuelCapacity;default:return e[t]}}function ug(e){return e==null?!1:typeof e==`string`||Array.isArray(e)?e.length>0:typeof e!=`object`||Object.keys(e).length>0}function dg(e,t){let n=lg(e,t);return ug(n)?Array.isArray(n)?n.join(`, `):t===`length`||t===`beam`||t===`height`?n+` m`:t===`mass`?n.toLocaleString()+` kg`:t===`fuelCapacity`?n.toLocaleString():String(n):``}function fg({getFleetContainer:e,SkeletonClass:t}){let n=(t||pg()).prototype,r=n.update,i=1;return n.update=function(){let t=this._svFreezeRoot;if(t&&!t.parent&&(t=null),t==null){t=null;let n=e(),r=this.bones.length>0?this.bones[0]:null;for(;r&&n;){if(r.parent===n){t=r;break}r=r.parent}this._svFreezeRoot=t}if(t){let e=t.userData._svSkelV||0;if(this._svFreezeGlobalV===i&&this._svFreezeGroupV===e)return;this._svFreezeGlobalV=i,this._svFreezeGroupV=e}r.call(this)},{bumpGlobal(){i++},bumpGroup(e){!e||!e.userData||(e.userData._svSkelV=(e.userData._svSkelV||0)+1)},uninstall(){n.update=r}}}function pg(){return y}var mg=e({clear:()=>Og,installCleaners:()=>kg,isMobile:()=>Tg,showRapidReloadModal:()=>jg,start:()=>Dg,wasRecentCrash:()=>Eg,watchContextLoss:()=>Ag}),hg=`ssv:crash-sentinel`,gg=3e4,_g=3e4,vg=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent),yg=null,bg=!1,xg=(()=>{let e=Sg();return!!e&&Date.now()-e.ts<gg})();function Sg(){try{let e=localStorage.getItem(hg);if(!e)return null;let t=JSON.parse(e);return typeof t.ts==`number`?t:null}catch{return null}}function Cg(e){try{localStorage.setItem(hg,JSON.stringify({ts:Date.now(),count:e}))}catch{}}function wg(){try{localStorage.removeItem(hg)}catch{}}function Tg(){return vg}function Eg(){return xg}function Dg({count:e}){vg&&(Cg(e),yg&&clearTimeout(yg),yg=setTimeout(Og,_g))}function Og(){yg&&=(clearTimeout(yg),null),wg(),xg=!1}function kg(){bg||!vg||(bg=!0,document.addEventListener(`visibilitychange`,()=>{document.visibilityState===`hidden`&&Og()}),window.addEventListener(`pagehide`,()=>Og()))}function Ag(e){!vg||!e||e.addEventListener(`webglcontextlost`,()=>{Cg(-1)})}function jg({onLoadAnyway:e,onClear:t}){let n=document.getElementById(`crash-guard-modal`),r=document.getElementById(`crash-guard-load`),i=document.getElementById(`crash-guard-clear`);if(!n||!r||!i){e();return}n.hidden=!1;function a(){n.hidden=!0,r.removeEventListener(`click`,o),i.removeEventListener(`click`,s)}function o(){a(),Og(),e()}function s(){a(),Og(),t()}r.addEventListener(`click`,o),i.addEventListener(`click`,s)}function Mg(){try{return[`dev.myfleet.gg`,`localhost`,`127.0.0.1`].includes(location.hostname)}catch{return!1}}var Ng=/^paint[_\s]/i;function Pg(e){return!Array.isArray(e)||Mg()?e:e.map(e=>{if(!Array.isArray(e?.liveries))return e;let t=e.liveries.filter(e=>!Ng.test(e?.name||``));return t.length===e.liveries.length?e:{...e,liveries:t}})}var Fg=gr(),Ig=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent);if(Ig){let e=e=>e.preventDefault();document.addEventListener(`gesturestart`,e),document.addEventListener(`gesturechange`,e),document.addEventListener(`gestureend`,e);let t=0;document.addEventListener(`touchend`,e=>{let n=Date.now();n-t<=350&&e.preventDefault(),t=n},{passive:!1})}var Lg=[],Rg=Js(),zg=[],Bg=`size`,Vg=!1,Hg=null,Ug=null,Wg=()=>{},Gg=!1,J=sf(),Kg=uf(J);if(hd(J),!Kg&&J.get(`perfMode`)===`auto`){let e=qn[$n()];e&&J.batch(()=>{for(let[t,n]of Object.entries(e))J.set(t,n)})}ff(J),Kg||df(J);var qg=Dp(),Y=Um();{let e=Y.add;Y.add=t=>{let n=e(t);return document.dispatchEvent(new CustomEvent(`annotation:added`,{detail:{id:n}})),n}}kn({annotationStore:Y});var X=Ph(),Jg=qh(),Yg=Jh(),Xg=null,Zg=null,Qg=null;function $g(e,t,n,r){let i=Jg.get(e);if(!i)return;let a;if(t.indexOf(`size.`)===0){let e=i.size.slice();e[parseInt(t.slice(5),10)]=n,a={size:e}}else a={[t]:n};Jg.update(e,a),r&&K()}var Z=null,e_=null,t_=null,n_=null,r_=null,i_=null,a_=null,o_=null,s_=null,c_=null,l_=null,u_=null,d_=null,f_=null,p_=null,m_={_data:[],write(e){this._data=JSON.parse(JSON.stringify(e||[]))},read(){return JSON.parse(JSON.stringify(this._data||[]))}},h_=localStorage.getItem(`colorTheme`);h_&&h_!=="default"&&(J.set(`colorTheme`,h_),document.body.dataset.theme=h_);var g_=new g,__=document.querySelector(`#c`);kg(),Ag(__);var{scene:v_,renderer:Q,camera:{perspCamera:y_,orthoCamera:b_},lights:{ambientLight:x_,dirLight:S_,markShadowsDirty:C_},ground:{groundGroup:w_,rebuildGround:T_,updateGrid:E_},backend:D_,gpuAdvice:O_}=await Vp(__,J);O_&&setTimeout(async()=>{if(O_.kind===`mismatch`&&localStorage.getItem(`gpuMismatchDismissed`)!==`1`){let e=await Qn(`Your browser is running the 3D view on "${O_.webgpuName}" instead of your faster "${O_.hpName}". This can make the site MUCH slower. To fix it permanently: Windows Settings > System > Display > Graphics > add your browser > High performance, then restart the browser. Alternatively, switch to the WebGL renderer, which can use the fast GPU directly.`,[{label:`Switch to WebGL (reloads)`,value:`webgl`},{label:`Keep as-is`,value:`keep`}],{checkbox:`Do not show this again`});e?.checked&&localStorage.setItem(`gpuMismatchDismissed`,`1`),e?.value===`webgl`&&(J.set(`perfRenderer`,`webgl`),df(J),location.reload())}else O_.kind===`integrated`&&localStorage.getItem(`gpuIntegratedNoticeShown`)!==`1`&&(await Qn(`myfleet.gg is running on integrated graphics ("${O_.name}"), which is much slower than a dedicated graphics card. If this device has one, your browser is not using it. To fix: Windows Settings > System > Display > Graphics > add your browser > High performance, then restart the browser. On laptops, plugging in and setting the power mode to Best performance also helps.`,[{label:`Got it`,value:`ok`}],{checkbox:`Do not show this again`}))?.checked&&localStorage.setItem(`gpuIntegratedNoticeShown`,`1`)},1500),Kn(D_);var k_=$p({scene:v_,renderer:Q,backend:D_,settings:J,getGroundY:()=>0});function A_(){let e=J.get(`ground`);k_.setGroundVisible(e!==`off`&&e!==`transparent`)}Q.info&&(Q.info.autoReset=!1);var j_=!0;function M_(){j_=!0}function N_(){jv(),j_=!0}function P_(){C_(),jv(),j_=!0}Yp({renderer:Q,canvas:__,onRecoverRender:()=>M_()});var F_=null;Jg.onChange(()=>{Qg||F_||Jg.size()===0||(F_=h(()=>import(`./cloud-scene-5oDbwZ0P.js`).then(e=>{Qg=e.createCloudScene({scene:v_,backend:D_,settings:J,store:Jg,markDirty:M_}),M_()}),__vite__mapDeps([10,1])).catch(e=>{F_=null,console.warn(`cloud-scene failed to load`,e)}))});var I_=null;function L_(){j_=!0,jv(),I_&&clearTimeout(I_),I_=setTimeout(()=>{I_=null,C_(),j_=!0},200)}var R_=new URLSearchParams(window.location.search).has(`fullrender`),z_=0;function B_(){let e=J.get(`perfFpsCap`);return!e||e<=0?0:1e3/e}function V_(){}var H_=null;async function U_(){if(H_)return H_;H_=await D_.createPostFX({renderer:Q,scene:v_,camera:y_}),J.get(`perfBloom`)&&J.set(`perfBloom`,!1),J.get(`perfSSAO`)&&H_.setSSAO(!0),J.get(`perfDoF`)&&H_.setDoF(!0),J.get(`perfTAA`)&&H_.setTAA(!0),H_.setToneMapping(Q.toneMapping),H_.setExposure(Q.toneMappingExposure);let e=()=>{let e=Q.domElement.clientWidth,t=Q.domElement.clientHeight;H_.setSize(e,t)};return e(),window.addEventListener(`resize`,e),M_(),H_}(J.get(`perfBloom`)||J.get(`perfSSAO`)||J.get(`perfDoF`)||J.get(`perfTAA`))&&U_(),J.onChange((e,t)=>{[`perfBloom`,`perfSSAO`,`perfDoF`,`perfTAA`].includes(e)&&t===!0&&U_()}),gf({settings:J,renderer:Q,dirLight:S_,scene:v_,markDirty:M_,rebuildSkybox:V_,shipLoader:Al,getPostFX:()=>H_,shadowManager:k_,getShipGroups:()=>zg});var W_=typeof performance<`u`?performance.now():Date.now();function G_(){W_=performance.now()}var K_=Df({settings:J,getMode:()=>J.get(`perfMode`),markDirty:M_,isCameraIdle:()=>performance.now()-W_>250});Rl(Q),xd(J.get(`perfTextureMax`));var q_=fs({perspCamera:y_,orthoCamera:b_,canvas:__,updateGrid:E_,markDirty:M_,updateActiveMode:hr,getMode:lr,getGizmo:()=>nv,getMarquee:()=>ov,getFleetContainer:()=>$}),J_=q_.controls;J_.addEventListener(`change`,G_),J_.addEventListener(`change`,M_);var Y_=()=>q_.zoomToFit(),X_=e=>q_.focusShip(e),Z_=()=>q_.getFleetBounds(),Q_=(...e)=>q_.animateCamera(...e),$_=()=>q_.toggleProjection(),ev=()=>q_.loadCameraState(),tv=e=>q_.applySavedCameraState(e),nv=Ks(q_.getActive(),Q,v_,J_);nv.onDragMove=M_,nv.onFleetMutate=N_,rr({camera:q_.getActive(),controls:J_,canvas:__,gizmo:nv}),ir(),or({orthoCamera:b_,perspCamera:y_,getFleetBounds:()=>Z_(),getFovDeg:()=>y_.fov,getAspect:()=>__.clientWidth/__.clientHeight,transitionMs:300}),pr(e=>{q_.handleModeChange(e);let t=document.getElementById(`viewcube-container`),n=document.getElementById(`viewcube-buttons`),r=document.getElementById(`btn-freefly`);e===`orbit`?(Tp(!0),t&&(t.style.display=``),n&&(n.style.display=``),r&&r.classList.remove(`active`)):e===`pz`?(Tp(!1),t&&(t.style.display=``),n&&(n.style.display=``),r&&r.classList.remove(`active`)):e===`freefly`?(Tp(!0),t&&(t.style.display=`none`),n&&(n.style.display=``),r&&r.classList.add(`active`),ey(`WASD to fly, Esc to exit`)):e===`firstperson`&&(Tp(!1),t&&(t.style.display=`none`),n&&(n.style.display=`none`))});var rv=document.getElementById(`btn-freefly`);rv&&rv.addEventListener(`click`,er);var iv=Wf(),av=ep(v_),ov=null;document.getElementById(`layout-warning-ok`).addEventListener(`click`,()=>{document.getElementById(`layout-warning`).hidden=!0});var sv=document.getElementById(`btn-shortcuts`),cv=document.getElementById(`shortcuts-panel`);sv&&cv&&(sv.addEventListener(`click`,()=>{cv.hidden=!cv.hidden}),document.getElementById(`shortcuts-close`).addEventListener(`click`,()=>{cv.hidden=!0}));var lv=document.getElementById(`btn-edit-mode`),uv=document.getElementById(`edit-panel`),dv=document.getElementById(`edit-panel-mode`),fv=document.getElementById(`edit-panel-mode-label`),pv=document.getElementById(`edit-panel-close`),mv=document.getElementById(`edit-panel-reopen`),hv=()=>document.body.classList.contains(`compact`)||document.body.classList.contains(`phone`);function gv(e){uv&&(uv.hidden=!e,mv&&(mv.hidden=e||!hv()))}lv&&lv.addEventListener(`click`,()=>qg.toggle()),dv&&dv.addEventListener(`click`,()=>qg.toggle()),pv&&pv.addEventListener(`click`,()=>gv(!1)),mv&&mv.addEventListener(`click`,()=>gv(!0)),document.addEventListener(`pointerdown`,e=>{hv()&&(!uv||uv.hidden||uv.contains(e.target)||mv&&mv.contains(e.target)||e.target.closest(`#toolbar`)||gv(!1))},!0),document.addEventListener(`annotation:added`,()=>{hv()&&gv(!1)}),qg.onChange(e=>{let t=e===`edit`;lv&&lv.classList.toggle(`active`,t),dv&&(dv.classList.toggle(`is-active`,t),dv.setAttribute(`title`,t?`Exit edit mode`:`Enter edit mode`),dv.setAttribute(`aria-label`,t?`Exit edit mode`:`Enter edit mode`)),fv&&(fv.textContent=`Edit Mode`),t&&window.__editPanelUI&&window.__editPanelUI.collapseAll(),gv(t),yv(t),!t&&f_!==void 0&&f_&&f_.hide(),t?Em():Dm()});var _v=null,vv=!1;function yv(e){let t=document.getElementById(`ship-picker`),n=document.getElementById(`fleet-panel`),r=document.getElementById(`scene-tree-panel`);if(!r){r=document.createElement(`div`),r.id=`scene-tree-panel`,r.className=`panel`,r.hidden=!0;let e=document.getElementById(`detail-panel`);if(e&&e.parentNode)e.parentNode.insertBefore(r,e);else{let e=document.getElementById(`sidebar`);e&&e.appendChild(r)}}e?(t&&(t.hidden=!0),n&&(n.hidden=!0),r.hidden=!1,!_v&&!vv?(vv=!0,h(async()=>{let{initSceneTree:e}=await import(`./scene-tree-DWunF9ee.js`);return{initSceneTree:e}},__vite__mapDeps([11,12,13,14,15,1,16])).then(({initSceneTree:e})=>{vv=!1,_v=e({container:r,fleet:Rg,annotationStore:Y,history:Td,catalog:Lg,selection:iv,annotationRenderer:Z,onAddAnnotationText:()=>{n_&&n_()},onShowShipPicker:()=>{t&&(t.hidden=!1)}}),window.__sceneTree=_v,document.getElementById(`scene-tree-panel`)&&!document.getElementById(`scene-tree-panel`).hidden||(r.hidden=!0,Sv(!1,Gg))}).catch(e=>{vv=!1,console.warn(`scene-tree load failed:`,e)})):_v&&_v.rebuild()):(r.hidden=!0,Sv(!1,Gg))}function bv(){return Gg}function xv(e){let t=!!e;if(Gg===t)return;Gg=t;let n=document.getElementById(`btn-treat-as-layout`);n&&n.classList.toggle(`active`,t),Sv(qg.getMode()===`edit`,Gg)}function Sv(e,t){if(e)return;let{showShipDb:n,showMyFleet:r}=ag(e,t),i=document.getElementById(`ship-picker`),a=document.getElementById(`fleet-panel`),o=document.getElementById(`scene-tree-panel`);i&&(i.hidden=!n),a&&(a.hidden=!r),o&&(o.hidden=!0)}var Cv=document.getElementById(`btn-treat-as-layout`);Cv&&Cv.addEventListener(`click`,async()=>{xv(!Gg),await K()});var wv=document.getElementById(`btn-undo`),Tv=document.getElementById(`btn-redo`);wv&&wv.addEventListener(`click`,()=>Xd()),Tv&&Tv.addEventListener(`click`,()=>Zd()),rf(()=>{wv&&(wv.disabled=!Qd()),Tv&&(Tv.disabled=!$d())});var{BundleGroup:Ev}=await h(()=>import(`./BundleGroup-ChAMghBr.js`).then(e=>({BundleGroup:e.default})),[]).catch(()=>({BundleGroup:null})),$=Ev?new Ev:new gt;v_.add($);var Dv=!0,Ov=$.updateMatrixWorld;$.updateMatrixWorld=function(){Dv&&(Dv=!1,Ov.call(this,!0),kv.bumpGlobal())};var kv=fg({getFleetContainer:()=>$}),Av=!1;function jv(){$.isBundleGroup&&(Av=!0),Dv=!0,Nv()}var Mv=null;function Nv(){Mv||=setTimeout(()=>{Mv=null,k_.refreshBakes()},150)}function Pv(){return Av&&$.isBundleGroup?($.traverse(e=>{(e.isMesh||e.isLine||e.isPoints)&&(e.frustumCulled=!1)}),$.needsUpdate=!0,Av=!1,!0):(Av=!1,!1)}{let e=$.add.bind($),t=$.remove.bind($);$.add=function(...t){return jv(),e(...t)},$.remove=function(...e){return jv(),t(...e)}}vd(jv),yd(N_),gd({renderer:Q,camera:y_,scene:v_}),_d(D_);{let e=me.prototype.raycast;me.prototype.raycast=function(t,n){try{e.call(this,t,n)}catch{}};let t=me.prototype.computeBoundingSphere;me.prototype.computeBoundingSphere=function(){try{t.call(this)}catch{let e=this.geometry;e&&(e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere=(this.boundingSphere||new Te).copy(e.boundingSphere))}}}{let e=Ye.prototype.update;Ye.prototype.update=function(t){let n=this._currentLevel,r=e.call(this,t);if(this._currentLevel!==n){let e=this.parent;for(;e;){if(e===$){jv();break}e=e.parent}}return r}}ov=op(__,q_.getActive(),$,J_);var Fv=document.getElementById(`annotation-overlay`);function Iv(e){if(!e)return null;let t=Rg.findIndexByUid(e);if(t<0)return null;let n=Rg.getShips()[t];return Lg.find(e=>e.id===n)||null}function Lv(e){if(!e)return null;let t=String(e).toLowerCase();for(let e of Object.keys(r))if(t.startsWith(e))return r[e];return null}function Rv(e){let n={theme:t(),overrides:e&&e.overrides||{},groupOverrides:(e&&e.id?Y.getGroupChain(e.id):[]).map(e=>e.overrides||{}),lookupManufacturerTheme:l};if(e&&e.matchTargetManufacturer){let t=e.targetManufacturer;if(!t&&e.anchor&&e.anchor.shipId){let n=Iv(e.anchor.shipId);t=n?Lv(n.manufacturer):null}t&&(n.matchTargetManufacturer=t)}return{color:Mh(`text.color`,n).value,fontFamily:Mh(`text.fontFamily`,n).value,fontSize:Mh(`text.fontSize`,n).value,fontWeight:Mh(`text.fontWeight`,n).value}}function zv(e){if(!e)return null;let n=e.type,r={theme:t(),overrides:e&&e.overrides||{},lookupManufacturerTheme:l};if(e.matchTargetManufacturer&&e.anchor&&e.anchor.shipId){let t=Iv(e.anchor.shipId),n=t?Lv(t.manufacturer):null;n&&(r.matchTargetManufacturer=n)}let i=e.anchor&&e.anchor.shipId,a=Iv(i);if(i&&!a)return n===`shipLabel`?[`(ship removed)`]:n===`statsCard`?[{label:`Status`,value:`ship removed`}]:null;if(n===`shipLabel`){let t=e.content||{},n=Rg.getTitles(),r=Rg.findIndexByUid(i),o=r>=0?n[r]:null;return sp(t,{name:a?a.name||``:null,manufacturer:a?a.manufacturer:null,variant:o,quantity:jn(i)})}if(n===`statsCard`){let t=e.content&&e.content.fields||null;if(!t){let e=Mh(`statsCard.fields`,r).value;t=Array.isArray(e)?e:og.slice(0,4)}return a?t.map(e=>({label:cg(e),value:dg(a,e)})).filter(e=>e.value!==``):[]}return null}function Bv(e){if(!e||!Fv)return null;let t=q_.getActive();if(!t)return null;let n=Fv.getBoundingClientRect();return Wm(e,t,{width:n.width,height:n.height})}var Vv=new Pe(new j(0,1,0),0),Hv=new mt,Uv=new j,Wv=new I;function Gv(e,t){let n=q_.getActive();if(!n||!Fv||!__)return null;let r=Fv.getBoundingClientRect(),i=__.getBoundingClientRect(),a=r.left+e,o=r.top+t,s=a-i.left,c=o-i.top;if(i.width<=0||i.height<=0)return null;Wv.x=s/i.width*2-1,Wv.y=-(c/i.height*2-1),Hv.setFromCamera(Wv,n);let l=Hv.ray.intersectPlane(Vv,Uv);return l?{x:l.x,y:l.y,z:l.z}:null}if(Fv){Z=bh({container:Fv,selectionView:Km(),getResolvedStyle:Rv,getEffectiveFlags:e=>{let t=Y.getGroupChain(e.id),n=e.visible!==!1,r=!!e.locked;for(let e of t)e.visible===!1&&(n=!1),e.locked&&(r=!0);return{visible:n,locked:r}},getResolvedContent:zv,projectWorldPoint:Bv}),e_=$h({container:Fv}),d_={list:()=>n(),getActiveId:()=>a(),setActive(e){a()!==e&&o(e)&&(Z&&Z.restyleAll(),f_&&f_.refresh(),K())},applyToAll(){let e=Y.list(),t=!1;for(let n of e)n.overrides&&Object.keys(n.overrides).length>0&&(Y.update(n.id,{overrides:{}}),t=!0);t&&K()},exportActive(){let e=a(),t=d(e);if(!t)return;let n=new Blob([t],{type:`application/json`}),r=URL.createObjectURL(n),i=document.createElement(`a`);i.href=r,i.download=`annotation-theme-${e}.json`,document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(r),1e3)},importJson(e){let t=f(e);if(!t.ok)return console.warn(`annotation-theme import failed:`,t.error),typeof alert==`function`&&alert(`Theme import failed: `+t.error),null;o(t.id),Z&&Z.restyleAll(),f_&&f_.refresh(),K();try{window.__editPanelUI&&window.__editPanelUI.rebuild()}catch{}return t.id}};let e=document.getElementById(`annotation-prop-panel`);e&&(f_=kh({container:e,getRecord:e=>Y.get(e),getResolvedStyle:Rv,getActiveTheme:()=>t(),setOverride(e,t,n){let r=Y.get(e);if(!r)return;let i=r.overrides&&typeof r.overrides==`object`?r.overrides:{},a=JSON.parse(JSON.stringify(i)),o=t.split(`.`),s=a;for(let e=0;e<o.length-1;e++)(!s[o[e]]||typeof s[o[e]]!=`object`)&&(s[o[e]]={}),s=s[o[e]];s[o[o.length-1]]=n,Y.update(e,{overrides:a}),K(),Z&&Z.restyleAll(),f_&&f_.refresh()},clearOverride(e,t){let n=Y.get(e);if(!n)return;let r=n.overrides&&typeof n.overrides==`object`?n.overrides:{},i=Nh(r,t);i!==r&&(Y.update(e,{overrides:i}),K(),Z&&Z.restyleAll(),f_&&f_.refresh())},liveOverride(e,t,n){let r=document.querySelector(`[data-annotation-id="`+e+`"]`);r&&(t===`text.color`?r.style.color=n:t===`text.fontFamily`&&(r.style.fontFamily=n))},onDelete(e){Y.remove(e),Z&&Z.clearSelection&&Z.clearSelection(),X&&X.clear&&X.clear(),f_&&f_.hide(),K()}}),Z.onSelect(e=>{f_&&f_.hide()}));let r=document.getElementById(`cloud-prop-panel`);r&&(Xg=Yh({container:r,getRecord:e=>Jg.get(e),liveParam:(e,t,n)=>$g(e,t,n,!1),setParam:(e,t,n)=>$g(e,t,n,!0),onDelete:e=>{Jg.remove(e),Yg.clear(),K()}})),Y.onChange(()=>{M_(),Z.setAnnotations(Y.list()),s()}),X.onChange(e=>{M_(),Z.setSelectedIds(e),s()}),iv.onChange(e=>{M_()});let i=xh({shipSelection:iv,annotationSelection:X,cloudSelection:Yg});function s(){if(!e_)return;let e=X.getIds(),t=Z.getBBox(e);e_.setBBox(t),e_.setResizable(e.length>0)}let c=null;e_&&e_.onResizeStart&&(e_.onResizeStart(e=>{let t=X.getIds();if(t.length!==1)return;let n=Y.get(t[0]);if(!n||n.type!==`text`&&n.type!==`logo`)return;let r=Z.getElement(t[0]);if(!r)return;let i=Fv.getBoundingClientRect(),a=r.getBoundingClientRect(),o=parseFloat(getComputedStyle(r).fontSize)||16,s=n.type===`logo`;c={id:t[0],startX:a.left-i.left,startY:a.top-i.top,startW:a.width,startH:a.height,startFontSize:o,scaleFont:s||e===`nw`||e===`ne`||e===`sw`||e===`se`,isLogo:s,el:r}}),e_.onResize(({sx:e,sy:t,dx:n,dy:r})=>{let i=c;if(!i)return;let a=i.startX,o=i.startY,s=i.startW,l=i.startH;if(e===-1?(a+=n,s-=n):e===1&&(s+=n),t===-1?(o+=r,l-=r):t===1&&(l+=r),s<12&&(e===-1&&(a-=12-s),s=12),l<12&&(t===-1&&(o-=12-l),l=12),i.el.style.left=a+`px`,i.el.style.top=o+`px`,i.isLogo||(i.el.style.width=s+`px`,i.el.style.height=l+`px`,i.el.style.whiteSpace=`normal`,i.el.style.overflow=`hidden`,i.el.style.wordBreak=`break-word`),i.scaleFont){let e=s/i.startW,t=l/i.startH,n=Math.sqrt(Math.max(.1,e)*Math.max(.1,t)),r=Math.max(6,Math.round(i.startFontSize*n));i.el.style.fontSize=r+`px`,i.curFontSize=r}i.curX=Math.round(a),i.curY=Math.round(o),i.curW=Math.round(s),i.curH=Math.round(l),e_.setBBox({x:a,y:o,w:s,h:l})}),e_.onResizeEnd(()=>{let e=c;if(c=null,!e||e.curW==null)return;let t=Y.get(e.id);if(!t)return;if(e.isLogo){Y.update(e.id,{geometry:{x:e.curX,y:e.curY},style:{...t.style||{},fontSize:e.curFontSize||e.startFontSize}}),K(),s();return}let n={geometry:{x:e.curX,y:e.curY,w:e.curW,h:e.curH}};if(e.scaleFont&&e.curFontSize){let r=JSON.parse(JSON.stringify(t.overrides||{}));(!r.text||typeof r.text!=`object`)&&(r.text={}),r.text.fontSize=e.curFontSize,n.overrides=r}Y.update(e.id,n),K(),s()}));let l=()=>s();window.addEventListener(`resize`,l);let u=e_.dispose.bind(e_);e_.dispose=()=>{window.removeEventListener(`resize`,l),u()},Z.onPointerDown((e,t)=>t.button===2?(X.has(e)||X.set(e),!0):(t.shiftKey||t.ctrlKey||t.metaKey?X.toggle(e):X.has(e)||X.set(e),!0));let p=null;Z.onMoveStart(()=>{p=h()}),Z.onMoveLive((e,t)=>{e_&&(t&&t.snappedX?e_.showGuideX(t.snappedX.value,m()):e_.hideGuides(),t&&t.snappedY&&e_.showGuideY(t.snappedY.value,m())),s()}),Z.onMoveEnd(e=>{e_&&e_.hideGuides(),p=null}),Z.onMove((e,t)=>{let n=Y.get(e);if(!n)return;if(n.type===`text`||n.type===`shipLabel`||n.type===`statsCard`||n.type===`logo`){(t.anchorMode||`screen`)===`screen`?Y.update(e,{geometry:{...n.geometry,x:Math.round(t.x),y:Math.round(t.y)}}):Y.update(e,{anchor:{...n.anchor,offset:{x:Math.round(t.x),y:Math.round(t.y)}}}),K();return}let r;if(n.type===`arrow`||n.type===`line`){let{origin:e,dx:n,dy:i}=t;r={p1:{x:Math.round(e.p1.x+n),y:Math.round(e.p1.y+i)},p2:{x:Math.round(e.p2.x+n),y:Math.round(e.p2.y+i)}}}else if(n.type===`rectangle`){let{origin:e,dx:n,dy:i}=t;r={x:Math.round(e.x+n),y:Math.round(e.y+i),w:e.w,h:e.h}}else if(n.type===`callout`){let{origin:e,dx:n,dy:i}=t;r={x:Math.round(e.x+n),y:Math.round(e.y+i)}}else if(n.type===`dimensionLine`){let{origin:e,dx:n,dy:i}=t,a=Gv(e.p1.x+n,e.p1.y+i),o=Gv(e.p2.x+n,e.p2.y+i);r={p1:{x:Math.round(e.p1.x+n),y:Math.round(e.p1.y+i),snapTo:a?{world:a}:void 0},p2:{x:Math.round(e.p2.x+n),y:Math.round(e.p2.y+i),snapTo:o?{world:o}:void 0}}}r&&(Y.update(e,{geometry:r}),K())}),Z.onMoveEndpoint((e,t,n)=>{let r=Y.get(e),i={},a={x:Math.round(n.x),y:Math.round(n.y)};if(r&&r.type===`dimensionLine`){let e=Gv(n.x,n.y);a={x:Math.round(n.x),y:Math.round(n.y),snapTo:e?{world:e}:void 0}}i[t]=a,Y.update(e,{geometry:i}),K()}),Z.onMoveLeader((e,t,n)=>{Y.update(e,{geometry:{leaderTo:{x:Math.round(n.x),y:Math.round(n.y)}}}),K()}),Z.onResizeRect((e,t)=>{Y.update(e,{geometry:t}),K()}),Z.onResizeCallout((e,t)=>{Y.update(e,{geometry:t}),K()}),Z.onMoveGroup&&Z.onMoveGroup(({ids:e,dx:t,dy:n})=>{for(let r of e){let e=Y.get(r);if(!e)continue;let i=e.type,a=e.geometry||{};if(i===`arrow`||i===`line`||i===`dimensionLine`){if(!a.p1||!a.p2)continue;Y.update(r,{geometry:{p1:{...a.p1,x:Math.round(a.p1.x+t),y:Math.round(a.p1.y+n)},p2:{...a.p2,x:Math.round(a.p2.x+t),y:Math.round(a.p2.y+n)}}})}else i===`rectangle`?Y.update(r,{geometry:{x:Math.round(a.x+t),y:Math.round(a.y+n),w:a.w,h:a.h}}):i===`callout`?Y.update(r,{geometry:{x:Math.round(a.x+t),y:Math.round(a.y+n),boxW:a.boxW,boxH:a.boxH,leaderTo:a.leaderTo?{...a.leaderTo}:a.leaderTo}}):a.x!==void 0&&Y.update(r,{geometry:{...a,x:Math.round(a.x+t),y:Math.round(a.y+n)}})}K()}),Z.onEdit((e,t)=>{Y.update(e,{content:{text:t}}),K()}),Z.onAnchorChange((e,t)=>{if(!Y.get(e))return;let n=t;if(t.mode===`world`){let e=J_.target;n={...t,point:{x:e.x,y:e.y,z:e.z}}}try{Y.update(e,{anchor:n}),K()}catch(e){console.warn(`annotation anchor update failed:`,e&&e.message);return}X&&X.set&&X.set(e),iv&&iv.clear&&i.suppressed(()=>iv.clear())}),Z.onEndpointShipPick&&Z.onEndpointShipPick((e,t,n)=>{let r=Y.get(e);if(!r||r.type!==`dimensionLine`)return;let a=Kv(n);if(!a)return;let o=Bv(a),s={...r.geometry[t]||{}};s.x=o?Math.round(o.x):s.x,s.y=o?Math.round(o.y):s.y,s.snapTo={shipUid:n,world:{x:a.x,y:a.y,z:a.z},kind:`center`},Y.update(e,{geometry:{[t]:s}}),K(),X&&X.set&&X.set(e),iv&&iv.clear&&i.suppressed(()=>iv.clear()),__.style.cursor=``}),Z.onStyleChange((e,t)=>{if(t&&t._contentPath){let n=Y.get(e);if(!n)return;Y.update(e,{content:{...n.content||{},[t._contentPath]:t._contentValue}}),K();return}if(t&&t._overridePath){let n=t._overridePath,r=t._overrideValue,i=Y.get(e);if(!i)return;let a=JSON.parse(JSON.stringify(i.overrides||{})),o=n.split(`.`),s=a;for(let e=0;e<o.length-1;e++)(!s[o[e]]||typeof s[o[e]]!=`object`)&&(s[o[e]]={}),s=s[o[e]];let c=o[o.length-1];r==null||r===``?delete s[c]:s[c]=r,Y.update(e,{overrides:a}),Z&&Z.restyleAll()}else Y.update(e,{style:t});K()});function m(){let e=Fv.getBoundingClientRect();return{width:e.width,height:e.height}}function h(){let e=m(),t=[],n=__.getBoundingClientRect(),r=Fv.getBoundingClientRect(),i=n.left-r.left,a=n.top-r.top,o=new ae,s=new j;for(let e of $.children){o.setFromObject(e);let r=1/0,c=1/0,l=-1/0,u=-1/0,d=[[o.min.x,o.min.y,o.min.z],[o.max.x,o.min.y,o.min.z],[o.min.x,o.max.y,o.min.z],[o.max.x,o.max.y,o.min.z],[o.min.x,o.min.y,o.max.z],[o.max.x,o.min.y,o.max.z],[o.min.x,o.max.y,o.max.z],[o.max.x,o.max.y,o.max.z]];for(let e of d){s.set(e[0],e[1],e[2]).project(q_.getActive());let t=(s.x*.5+.5)*n.width+i,o=(-s.y*.5+.5)*n.height+a;t<r&&(r=t),t>l&&(l=t),o<c&&(c=o),o>u&&(u=o)}isFinite(r)&&t.push({x:r,y:c,w:l-r,h:u-c})}let c=new Set(X.getIds()),l=Z.getAllRects().filter(e=>!c.has(e.id)).map(e=>({x:e.x,y:e.y,w:e.w,h:e.h}));return{guides:[...tg(e),...ng(t,`ship`),...ng(l,`annotation`)]}}Z.setSnapResolver(({x:e,y:t,altKey:n})=>n?{x:e,y:t,snappedX:null,snappedY:null}:eg(e,t,(p||h()).guides,6)),__.addEventListener(`pointerdown`,e=>{Z&&Z.isPickMode()||e.shiftKey||e.ctrlKey||e.metaKey||(X.clear(),Z.clearSelection(),f_&&f_.hide())});function g(){let e=Fv.getBoundingClientRect();return{cx:Math.round(e.width/2),cy:Math.round(e.height/2)}}n_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`text`,anchor:{mode:`screen`},geometry:{x:e-40,y:t-12},content:{text:`New annotation`}});X.set(n),Z.startInlineEdit(n)},Zg=()=>{let e=J_.target,t=Jg.add({type:`cloud`,shape:`box`,position:[e.x,e.y,e.z],rotation:[0,0,0],size:[120,60,120],tint:`#ffffff`,density:.5,noiseScale:.01,detail:.5,coverage:.4,softness:.3,driftSpeed:0,seed:Math.floor(Math.random()*1e6),visible:!0});Yg.set(t),K()},document.addEventListener(`keydown`,e=>{if(e.key!==`Delete`||e.target.tagName===`INPUT`||e.target.tagName===`TEXTAREA`||e.target.tagName===`SELECT`||e.target.isContentEditable||iv&&iv.count&&iv.count()>0)return;let t=window.__sceneTree;if(t&&t.getSelectedGroupId&&t.getSelectedGroupId()){let e=t.getSelection();if(e.kind===`group`){let n=Y.getDescendantAll?Y.getDescendantAll(e.groupId):[];for(let e of n)Y.remove(e.id);Y.remove(e.groupId),t.clearSelection&&t.clearSelection(),K();return}}let n=Z.getSelectedId();n&&(Y.remove(n),Z.clearSelection(),K())}),r_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`arrow`,anchor:{mode:`screen`},geometry:{p1:{x:e-60,y:t},p2:{x:e+60,y:t-60}},style:{color:`#ffffff`,width:2,dash:`solid`},overrides:{}});K(),X.set(n)},i_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`line`,anchor:{mode:`screen`},geometry:{p1:{x:e-60,y:t},p2:{x:e+60,y:t}},style:{color:`#ffffff`,width:2,dash:`solid`},overrides:{}});K(),X.set(n)},a_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`rectangle`,anchor:{mode:`screen`},geometry:{x:e-60,y:t-40,w:120,h:80},style:{borderColor:`#ffffff`,borderWidth:2,fillColor:null,dash:`solid`,mode:`full`},overrides:{}});K(),X.set(n)},o_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`callout`,anchor:{mode:`screen`},geometry:{x:e-50,y:t-60,boxW:120,boxH:40,leaderTo:{x:e+40,y:t+40}},content:{text:`Label`},style:{boxBorder:`#ffffff`,boxFill:`rgba(0,0,0,0.55)`,leaderDash:`solid`,leaderColor:`#ffffff`,font:``},overrides:{}});K(),X.set(n)},u_=()=>{let{cx:e,cy:t}=g(),n=Y.add({type:`logo`,anchor:{mode:`screen`},geometry:{x:e-90,y:t-16},overrides:{}});K(),X.set(n),Z.setSelected(n)},t_=ig({store:Y,selection:X,renderer:Z,handles:e_,history:Td,clipboard:m_,setCanvasPickCursor:e=>{__.style.cursor=e?`crosshair`:``}}),Z.onRequestMenu&&Z.onRequestMenu((e,t)=>{X&&X.set&&((X.getIds?X.getIds():[]).includes(e)||X.set(e)),t_&&t_.showContextMenu&&t_.showContextMenu(t.clientX,t.clientY)});function _(){if(!iv||typeof iv.getIndices!=`function`)return null;let e=iv.getIndices();return!e||e.length===0?null:Rg.getUid(e[0])}s_=()=>{let{cx:e,cy:t}=g(),n=_(),r=n?{mode:`object`,shipId:n,offset:{x:0,y:-20}}:{mode:`screen`,offset:{x:e,y:t-20}},i=Y.add({type:`shipLabel`,anchor:r,geometry:{x:e,y:t-20},content:{showName:!0,showVariant:!1,showManufacturer:!1},overrides:{}});K(),Z.setSelected(i),n||(Z.enterPickMode(i),__.style.cursor=`crosshair`)},c_=()=>{let{cx:e,cy:t}=g(),n=_(),r=n?{mode:`object`,shipId:n,offset:{x:20,y:0}}:{mode:`screen`,offset:{x:e,y:t}},i=Y.add({type:`statsCard`,anchor:r,geometry:{x:e,y:t},content:{fields:null},overrides:{}});K(),Z.setSelected(i),n||(Z.enterPickMode(i),__.style.cursor=`crosshair`)},l_=()=>{let{cx:e,cy:t}=g(),n=Gv(e-80,t),r=Gv(e+80,t),i=Y.add({type:`dimensionLine`,anchor:{mode:`screen`},geometry:{p1:{x:e-80,y:t,snapTo:n?{world:n}:void 0},p2:{x:e+80,y:t,snapTo:r?{world:r}:void 0}},content:{unit:`meters`,precision:1,showValue:!0},style:{color:`#ffffff`,width:2,dash:`solid`},overrides:{}});K(),Z.setSelected(i),X&&X.set(i)},p_={getSelected(){let e=Z&&Z.getSelectedId();if(!e)return null;let t=Y.get(e);if(!t)return null;let n=t.type;if(n!==`shipLabel`&&n!==`statsCard`&&n!==`dimensionLine`)return null;let r=t.anchor&&t.anchor.shipId,i=Iv(r),a=null;return n===`statsCard`&&i&&(a=og.map(e=>({key:e,label:cg(e),populated:!!dg(i,e),selected:t.content&&t.content.fields?t.content.fields.includes(e):!1}))),{id:e,type:n,record:t,shipUid:r,shipEntry:i,fieldOptions:a,defaultStatsFields:og.slice()}},update(e,t){Y.update(e,t),Z&&(Z.refreshDataBoundContent(),Z.restyleAll()),K()}},typeof Rg.onChange==`function`&&Rg.onChange(()=>{Z&&Z.refreshDataBoundContent()}),Z.onSelect(()=>{try{let e=document.getElementById(`annotation-databound-slot`);e&&typeof e._rebuild==`function`&&e._rebuild()}catch{}})}function Kv(e){for(let t of zg)if(t.userData&&t.userData.uid===e){let e=t.position;return{x:e.x,y:e.y,z:e.z}}return null}function qv(e,t){if(!e||!t)return null;let n=null;for(let t of zg)if(t&&t.userData&&t.userData.uid===e){n=t;break}if(!n)return null;let r=new ae().setFromObject(n);if(r.isEmpty())return null;let i=r.min,a=r.max,o=(i.x+a.x)/2,s=(i.y+a.y)/2,c=(i.z+a.z)/2;if(t.startsWith(`corner-`))return{x:t[7]===`p`?a.x:i.x,y:t[8]===`p`?a.y:i.y,z:t[9]===`p`?a.z:i.z};switch(t){case`face-xneg`:return{x:i.x,y:s,z:c};case`face-xpos`:return{x:a.x,y:s,z:c};case`face-yneg`:return{x:o,y:i.y,z:c};case`face-ypos`:return{x:o,y:a.y,z:c};case`face-zneg`:return{x:o,y:s,z:i.z};case`face-zpos`:return{x:o,y:s,z:a.z};case`center`:return{x:o,y:s,z:c};default:return null}}Z&&ov&&ov.setAnnotationRenderer&&ov.setAnnotationRenderer(Z),hm({scene:v_,getCamera:()=>q_.getActive(),canvas:__,gizmo:nv,selection:iv,annotationSelection:X,cloudSelection:Yg,cloudStore:Jg,cloudPropPanel:Xg,getCloudPickables:()=>Qg?Qg.getPickables():[],markDirty:M_,selectionVisuals:av,editMode:qg,marquee:ov,fleet:Rg,settings:J,getShipGroups:()=>zg,shipGroups:zg,shadowManager:k_,getFleetContainer:()=>$,relayoutFleet:()=>Wg(),getOnShipClick:()=>Ug,getDetailPanelState:()=>({open:Vg,close:Hg}),setPendingSelection:e=>{Jv.setPendingSelection(e)},cancelPickMode:()=>{Z&&Z.isPickMode()&&(Z.enterPickMode(null),__.style.cursor=``)}});var Jv=wd({fleet:Rg,settings:J,selection:iv,shadowManager:k_,fleetContainer:$,shipGroups:zg,getCatalog:()=>Lg,loadShip:Zu,clearPaintedCache:Iu,releaseClonedResources:_l,computeInitialPositions:sc,getAnimationOverrides:yn,getLiveryForUid:Dn,setLiveryForUid:Nn,crashGuard:mg,relayoutFleet:()=>Wg(),markDirty:M_,markFleetMutated:P_,isMobile:Ig,onAfterChange:()=>{K()},onFleetCleared:()=>{X.clear(),Y.clear(),Yg.clear(),Jg.clear()}}),{rebuildScene:Yv,setShipLivery:Xv,reconcileShipLiveries:Zv}=Jv,Qv=document.getElementById(`viewcube-container`),$v=null;Qv&&($v=Af(Qv,q_.getActive(),J_,{animateCamera:Q_,getFleetBounds:Z_,getMode:lr,togglePZ:mr,setPZPreset:sr,getPZPreset:dr,rollPZ:e=>{if(lr()!==`pz`)return;let t=q_.getActive(),n=new j;t.getWorldDirection(n);let r=t.up.clone();r.applyAxisAngle(n,e*Math.PI/180).normalize(),sr({dir:t.position.clone().sub(J_.target).normalize(),up:r})}})),pr(e=>{M_(),$v&&$v.setPZLocked&&$v.setPZLocked(e===`pz`)});function ey(e){let t=document.querySelector(`.camera-mode-hint`);t&&t.remove();let n=document.createElement(`div`);n.className=`camera-mode-hint`,n.textContent=e,document.body.appendChild(n),setTimeout(()=>n.classList.add(`fade-out`),2500),setTimeout(()=>n.remove(),3e3)}var ty=new mt,ny=new I,ry=null;__.addEventListener(`pointerdown`,()=>{ry=!0}),__.addEventListener(`pointerup`,()=>{ry=null});var iy=document.getElementById(`hover-tooltip`),ay=null,oy=null,sy=100,cy=ap(80);function ly(e,t,n){let r=Lg.find(t=>t.id===e);if(!r||!iy)return;let i=[r.manufacturer];r.dimensions&&i.push(r.dimensions.length+`m`),r.cargo?i.push(r.cargo+` SCU`):r.crew&&r.crew.max>1&&i.push(r.crew.max+` crew`),iy.innerHTML=`<div class="tooltip-name">`+r.name+`</div><div class="tooltip-info">`+i.join(` | `)+`</div>`,iy.hidden=!1,iy.style.left=t+12+`px`,iy.style.top=n-8+`px`}function uy(){iy&&(iy.hidden=!0),clearTimeout(oy),oy=null,ay&&=(av.hover(null),null)}__.addEventListener(`pointermove`,e=>{if(!cy())return;let t=lr();if(t!==`orbit`&&t!==`pz`)return;if(ry){uy();return}let n=__.getBoundingClientRect();ny.x=(e.clientX-n.left)/n.width*2-1,ny.y=-((e.clientY-n.top)/n.height)*2+1,ty.setFromCamera(ny,q_.getActive());let r=rp(ty,$);if(r){let t=r.group;if(t.parent===$&&t!==ay){uy(),ay=t,av.hover(t);let r=t.userData.shipId;oy=setTimeout(()=>{ly(r,e.clientX-n.left,e.clientY-n.top)},sy)}else t.parent===$&&t===ay&&iy&&!iy.hidden&&(iy.style.left=e.clientX-n.left+12+`px`,iy.style.top=e.clientY-n.top-8+`px`)}else uy()}),__.addEventListener(`pointerleave`,uy);var dy=0,fy=null,py=5,my=2e3;document.addEventListener(`keydown`,e=>{let t=e.target.tagName===`INPUT`||e.target.tagName===`TEXTAREA`||e.target.tagName===`SELECT`;if(!t&&(e.ctrlKey||e.metaKey)){if(e.key===`z`&&!e.shiftKey){e.preventDefault(),Xd();return}if(e.key===`y`||e.key===`z`&&e.shiftKey||e.key===`Z`&&e.shiftKey){e.preventDefault(),Zd();return}}if(!t&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key===`a`||e.key===`A`))if(Rg.getShips().length===0){if(dy++,dy===1&&(fy=setTimeout(()=>{dy=0},my)),dy>=py){clearTimeout(fy),dy=0;for(let e of Lg)Rg.add(e.id);return}}else dy=0;if(!t&&(e.ctrlKey||e.metaKey)&&e.key===`a`){e.preventDefault(),iv.setFleetSize(zg.length),iv.selectAll();return}if(e.key===`Escape`){let e=lr();if(e===`firstperson`){cr();return}if(e===`freefly`){cr();return}if(e===`pz`){cr();return}iv.count()>0?iv.clear():Vg&&Hg?Hg():Y_();return}if(!t){if(e.key===`e`||e.key===`E`){qg.toggle();return}if(lr()===`orbit`){if(e.key===`o`||e.key===`O`){let e=$_(),t=document.getElementById(`btn-cam-ortho`);t&&t.classList.toggle(`active`,e)}if((e.key===`v`||e.key===`V`)&&er(),e.key===`p`||e.key===`P`){let e=performance.now();if(e-Zy>800&&(Xy=0),Xy++,Zy=e,Xy>=5){Xy=0,Gy=!Gy;let e=document.getElementById(`dev-options`);e&&(e.hidden=!Gy),Gy&&!Wy&&(Wy=!0,Ny.hidden=!1),Ky()}else Xy===1&&setTimeout(()=>{if(Xy===1){if(Wy=!Wy,Ny.hidden=!Wy,!Wy){Gy=!1;let e=document.getElementById(`dev-options`);e&&(e.hidden=!0)}Ky()}},300)}if(e.key===`b`||e.key===`B`){let e=performance.now();e-Yy>800&&(Jy=0),Jy++,Yy=e,Jy>=5&&(Jy=0,qy=!qy,$.traverse(e=>{e.userData.isDebugBox&&(e.visible=qy)}))}if(e.key===`Delete`&&iv.count()>0){let e=iv.getIndices().sort((e,t)=>t-e);iv.clear();for(let t of e)Rg.remove(t)}}}});function hy(){let e=J.get(`perfMaxLODTier`);$.traverse(t=>{if(!t.isLOD||t.levels.length===0)return;if(e===0){t.autoUpdate=!0,t.levels.forEach(e=>{e.object&&(e.object.visible=!0)});return}t.autoUpdate=!1;let n=e=>!!e&&(e.children.length>0||e.isMesh),r=Math.min(e,t.levels.length-1);for(;r>0&&!n(t.levels[r]?.object);)r--;if(!n(t.levels[r]?.object)){for(let e=t.levels.length-1;e>=0;e--)if(n(t.levels[e]?.object)){r=e;break}}t.levels.forEach((e,t)=>{e.object&&(e.object.visible=t===r)})}),typeof N_==`function`&&N_()}var gy=Sh(J);gy.on(`perfMaxLODTier`,()=>{hy()}),hy(),gy.on(`useMaterialSystem`,()=>{Yv()});var _y=new Set(`ground.groundShape.groundSize.groundColor.gridLines.gridColor.gridSpacing.gridThickness.background.backgroundRotation.useHdri.hdriIntensity.materialPreset.materialCustomColor.materialCustomMetalness.materialCustomRoughness.materialCustomEmissive.materialCustomOpacity.colorTheme.paintTheme.layoutMode.verticalAlign.shipFacing.maxRowWidth.gap.rowGap.circleSizeMode.circleDiameter.circleFacing.spiralSteepness.spiralFacing.galaxyArmCount.galaxyFacing.packMode.packDirection.packAspectRatio.packCustomAspect.uiScale`.split(`.`));gy.use((e,t)=>{if(e===`_batch`||e===`_reset`){M_();return}_y.has(e)&&M_()});function vy(){let e=J.get(`materialPreset`);for(let t of zg){let n=t.userData.isTextured;t.traverse(t=>{if(t.isMesh&&!(!t.material||t.material.type!==`MeshStandardMaterial`)&&!t.userData.isPaintZone){if(n&&e==="default"){t.userData.originalMaterial&&t.material!==t.userData.originalMaterial&&(t.material.dispose(),t.material=t.userData.originalMaterial);return}t.material!==t.userData.originalMaterial&&t.material.dispose(),t.material=xn(J)}})}}function yy(){({relayoutFleet:Wg}=lc({settings:J,fleet:Rg,shipGroups:zg,getCatalog:()=>Lg,fleetContainer:$,gizmo:nv,editMode:qg,selection:iv,history:Td,rebuildScene:Yv,confirmAction:Jn,onLayout:P_,shadowManager:k_}))}var by=!1;function xy(){gy.use((e,t)=>{!(e===`_batch`?`verticalAlign`in t||`ground`in t:e===`verticalAlign`||e===`ground`)||by||J.get(`verticalAlign`)!==`centered`||J.get(`ground`)===`off`||(by=!0,Qn(`Centered vertical alignment sinks ships halfway into the ground. Turn the ground off?`,[{label:`Turn ground off`,value:`off`},{label:`Ignore`,value:`ignore`}]).then(e=>{by=!1,e===`off`&&J.set(`ground`,`off`)}))})}function Sy(){gy.use((e,t)=>{if(e===`_batch`){let e=t,n=t=>t in e,r=(...e)=>e.some(n);if(n(`_reset`)&&(Yv(),delete document.body.dataset.theme,localStorage.removeItem(`colorTheme`),$.rotation.y=0),(n(`uiScale`)||n(`_reset`))&&document.documentElement.style.setProperty(`--ui-scale`,J.get(`uiScale`)),(n(`background`)||n(`useHdri`)||n(`hdriIntensity`)||n(`_reset`))&&(Zn(v_,J.get(`background`),Q,{useHdri:J.get(`useHdri`),hdriIntensity:J.get(`hdriIntensity`)}),Yn(v_,J.get(`backgroundRotation`))),n(`backgroundRotation`)&&Yn(v_,J.get(`backgroundRotation`)),r(`ground`,`groundColor`,`groundShape`,`groundSize`,`gridLines`,`gridColor`,`gridSpacing`,`gridThickness`,`_reset`)&&(T_(),A_()),n(`colorTheme`)){let e=J.get(`colorTheme`);e&&e!=="default"?(document.body.dataset.theme=e,localStorage.setItem(`colorTheme`,e)):(delete document.body.dataset.theme,localStorage.removeItem(`colorTheme`))}([`materialPreset`,`materialCustomColor`,`materialCustomMetalness`,`materialCustomRoughness`,`materialCustomEmissive`,`materialCustomOpacity`].some(n)||n(`_reset`))&&vy();return}if(e===`_reset`&&Yv(),(e===`uiScale`||e===`_reset`)&&document.documentElement.style.setProperty(`--ui-scale`,J.get(`uiScale`)),(e===`background`||e===`useHdri`||e===`hdriIntensity`||e===`_reset`)&&(Zn(v_,J.get(`background`),Q,{useHdri:J.get(`useHdri`),hdriIntensity:J.get(`hdriIntensity`)}),Yn(v_,J.get(`backgroundRotation`))),e===`backgroundRotation`&&Yn(v_,J.get(`backgroundRotation`)),[`ground`,`groundColor`,`groundShape`,`groundSize`,`gridLines`,`gridColor`,`gridSpacing`,`gridThickness`,`_reset`].includes(e)&&(T_(),A_()),e===`colorTheme`){let e=J.get(`colorTheme`);e&&e!=="default"?(document.body.dataset.theme=e,localStorage.setItem(`colorTheme`,e)):(delete document.body.dataset.theme,localStorage.removeItem(`colorTheme`))}e===`_reset`&&(delete document.body.dataset.theme,localStorage.removeItem(`colorTheme`),$.rotation.y=0),([`materialPreset`,`materialCustomColor`,`materialCustomMetalness`,`materialCustomRoughness`,`materialCustomEmissive`,`materialCustomOpacity`].includes(e)||e===`_reset`)&&vy()})}function Cy(e){return e.map(e=>{if(!e)return null;let t=e.position||e,n=e.rotation||{};return[t.x||0,t.y||0,t.z||0,n.x||0,n.y||0,n.z||0]})}function wy(){let e=zg.map(e=>e?yn(e):null);return e.some(e=>e!=null)?e:null}function Ty(e){if(e)for(let t=0;t<e.length;t++){let n=e[t],r=zg[t];if(!n||!r)continue;r.userData.pendingAnimOverrides=n;let i=r.userData.animStates;if(i)for(let[e,t]of Object.entries(n)){let n=i.get(e);n&&(n.target=t,n.current=t)}}}function Ey(){let e=lr()===`pz`?{mode:`pz`,pzPreset:dr()}:null;return An({ships:Rg.getShips(),sort:Bg,cam:null,opts:{settings:J.getAll(),defaults:J.getDefaults(),skipCamera:!0},titles:Rg.getTitles(),transforms:Cy(Rg.getTransforms()),camMode:e,animStates:wy(),annotations:Y.list(),annotationTheme:c(),uids:Rg.getUids(),treatAsLayout:Gg,shipOverrides:On(),cloudVolumes:Jg.list()})}function Dy(e){let t=En(e);J.batch(()=>{if(J.resetAll(),t.cfg)for(let[e,n]of Object.entries(t.cfg))J.set(e,n)});let n=t.ships||[],r=t.titles||[],i=t.transforms?t.transforms.map(e=>e?{position:{x:e[0],y:e[1],z:e[2]},rotation:{x:e[3],y:e[4],z:e[5]}}:null):[];if(t.sort){Bg=t.sort;let e=document.getElementById(`sort-select`);e&&(e.value=t.sort)}Rg.setShips(n,r,i,t.uids||null),t.sort&&Rg.sort(t.sort,Lg),Ty(t.animStates);let a=Oy(t.annotations||[],Rg);Y.deserialize({annotations:a}),Yg.clear(),Jg.deserialize({clouds:t.cloudVolumes||[]}),t.cfg&&Pf(t.cfg)&&If(t.cfg,Rg.getUids(),Y,J),p(t.annotationTheme,m),Z&&Z.restyleAll(),t.camMode&&t.camMode.mode===`pz`&&ur(t.camMode.pzPreset||`top`),typeof xv==`function`&&xv(t.treatAsLayout||!1),t.shipOverrides?Mn(t.shipOverrides,zg):Mn(null,zg),Zv()}function Oy(e,t){if(!Array.isArray(e)||e.length===0)return e||[];let n=t.getShips(),r=t.getUids(),i=new Set(r),a=!1;return e.map(e=>{if(!e||!e.anchor||e.anchor.mode!==`object`)return e;let t=e.anchor.shipId;if(!t||i.has(t))return e;let o=n.indexOf(t);return o===-1?e:(a||=(console.warn(`annotations: migrating legacy object anchor(s) from catalog id to first matching ship uid`),!0),{...e,anchor:{...e.anchor,shipId:r[o]}})})}Ud(()=>new Promise(e=>{let t=document.getElementById(`session-conflict`);t.hidden=!1;function n(n){t.hidden=!0,r.removeEventListener(`click`,o),i.removeEventListener(`click`,s),a.removeEventListener(`click`,c),e(n)}let r=document.getElementById(`session-conflict-continue`),i=document.getElementById(`session-conflict-restore`),a=document.getElementById(`session-conflict-cancel`);function o(){n(`continue`)}function s(){n(`restore`),window.history.replaceState(null,``,window.location.origin+window.location.pathname),Y_()}function c(){n(`cancel`)}r.addEventListener(`click`,o),i.addEventListener(`click`,s),a.addEventListener(`click`,c)}));function ky(){gy.use((e,t)=>{if(e===`_batch`){let e=[`uiScale`,`colorTheme`,`_reset`];Object.keys(t).some(t=>!e.includes(t))&&K();return}![`uiScale`,`colorTheme`].includes(e)&&e!==`_reset`&&K()})}var Ay=!1;function jy(e){Ay=!!e}function My(){if(Ay)return;let e=__.clientWidth,t=__.clientHeight;(__.width!==e||__.height!==t)&&(Q.setSize(e,t,!1),q_.onViewportResize(),M_())}document.addEventListener(`visibilitychange`,()=>{document.hidden||M_()});var Ny=document.getElementById(`perf-stats`),Py=document.getElementById(`perf-fps`),Fy=document.getElementById(`perf-triangles`),Iy=document.getElementById(`perf-draw-calls`),Ly=document.getElementById(`perf-geometries`),Ry=document.getElementById(`perf-textures`),zy=document.getElementById(`perf-frame-time`),By=document.getElementById(`perf-heap`),Vy=!!(performance&&performance.memory);Vy&&(By.style.display=``);var Hy=`svPerfOverlay`,Uy=(()=>{try{return localStorage.getItem(Hy)||``}catch{return``}})(),Wy=Uy===`p`||Uy===`pd`,Gy=Uy===`pd`;Ny&&(Ny.hidden=!Wy);{let e=document.getElementById(`dev-options`);e&&(e.hidden=!Gy)}function Ky(){try{localStorage.setItem(Hy,Gy?`pd`:Wy?`p`:``)}catch{}}var qy=!1,Jy=0,Yy=0,Xy=0,Zy=0,Qy=0,$y=performance.now(),eb=0,tb=0,nb=performance.now(),rb=0,ib=0;function ab(){let e=performance.now();tb=e-nb,nb=e,Qy++;let t=e-$y;t>=500&&(eb=(Qy/t*1e3).toFixed(0),Qy=0,$y=e);let n=Q.info;Py.textContent=`FPS: `+eb,Fy.textContent=`Triangles: `+ib.toLocaleString(),Iy.textContent=`Draw calls: `+rb,Ly.textContent=`Geometries: `+n.memory.geometries,Ry.textContent=`Textures: `+n.memory.textures,zy.textContent=`Frame: `+tb.toFixed(1)+` ms`,Vy&&(By.textContent=`Heap: `+(performance.memory.usedJSHeapSize/1048576).toFixed(0)+` MB`)}function ob(e,t){H_&&H_.active()&&t===y_?H_.render():Q.render(e,t);let n=Qg?.getOverlayScene?.();if(n){let e=Q.autoClear;Q.autoClear=!1,Q.render(n,t),Q.autoClear=e}let r=nv?.getOverlayScene?.(),i=nv?.getHelper?.();if(r&&i&&i.visible){let e=Q.autoClear;Q.autoClear=!1,typeof Q.clearDepth==`function`&&Q.clearDepth(),Q.render(r,t),Q.autoClear=e}}performance.now();var sb=[];function cb(){let e=[];if($)for(let t of $.children){let n=t?.userData;if(!n)continue;let r=!!n.mixer;if(!r&&n.animStates){let e=n.animStates instanceof Map?n.animStates.values():Object.values(n.animStates);for(let t of e)if(t&&t.current!==t.target){r=!0;break}}r&&e.push(t)}for(let t of sb)e.includes(t)||ub(t);for(let t of e)ub(t);let t=e.length>0||sb.length>0;return sb=e,t}var lb=200;function ub(e){let t=e?.userData?.animatedNodes;if(t&&t.size>0&&t.size<=lb)for(let e of t)e.updateWorldMatrix(!0,!0);else e.updateMatrixWorld(!0);kv.bumpGroup(e)}function db(){let e=performance.now(),t=e;K_.sample(t),K_.tick(t),H_&&H_.setCameraIdle(K_.isBoosted()||performance.now()-W_>500);let n=B_();if(n>0&&e-z_<n-.5)return;My(),q_.tick();let r=lr();if(r===`freefly`||r===`firstperson`){let e=performance.now();db._lastTime||=e;let t=Math.min((e-db._lastTime)/1e3,.1);db._lastTime=e,hr(t),M_()}else db._lastTime=null;if(q_.isCameraMoving()&&M_(),cb()&&M_(),K_.isBoosted()&&M_(),Qg&&Qg.frame(q_.getActive())&&M_(),J.get(`perfRenderOnDemand`)===!0&&!R_&&!j_){z_=t;return}$.updateMatrixWorld(),Pv(),Q.info&&Q.info.reset&&Q.info.reset();let i=q_.getActive();if(i.isOrthographicCamera&&v_.background&&!v_.background.isColor){y_.position.copy(i.position),y_.quaternion.copy(i.quaternion),y_.up.copy(i.up),y_.aspect=__.clientWidth/__.clientHeight,y_.updateProjectionMatrix(),Q.autoClear=!1,Q.clear(),v_.traverse(e=>{(e.isMesh||e.isLine||e.isPoints)&&(e.userData._wasVisible=e.visible,e.visible=!1)});let e=nv&&nv.getHelper?nv.getHelper():null,t=null;e&&(t=e.visible,e.visible=!1),Q.render(v_,y_),v_.traverse(e=>{(e.isMesh||e.isLine||e.isPoints)&&(e.visible=e.userData._wasVisible,delete e.userData._wasVisible)}),e&&t!==null&&(e.visible=t);let n=v_.background;v_.background=null,Q.clearDepth(),Q.render(v_,i),v_.background=n;let r=Qg?.getOverlayScene?.();r&&Q.render(r,i);let a=nv?.getOverlayScene?.(),o=nv?.getHelper?.();a&&o&&o.visible&&(Q.clearDepth(),Q.render(a,i)),Q.autoClear=!0}else ob(v_,i);rb=D_.isWebGPU?Q.info.render.drawCalls:Q.info.render.calls,ib=Q.info.render.triangles,$v&&$v.update(i),_n(g_.getDelta(),zg),av.updateAll();let a=iv.count()>0?new Set(iv.getIndices().map(e=>zg[e]).filter(Boolean)):null;if(fd(i,$,Wg,()=>{hy(),L_(),iv.count()>0&&av.rebuild(iv.getIndices().map(e=>zg[e]).filter(Boolean))},void 0,a?e=>a.has(e):void 0),Z&&(Z.update({camera:i,viewport:{width:__.clientWidth,height:__.clientHeight},getShipTransform:Kv,getShipSnapWorld:qv}),e_&&X&&X.count()>0)){let e=X.getIds(),t=Z.getBBox(e);t&&e_.setBBox(t)}Wy&&ab(),z_=e,j_=!1}Ig||Q.setAnimationLoop(db);function fb(e,t){let n=e.toLowerCase().replace(/[-_]/g,` `).trim(),r=t.filter(t=>t.id===e);if(r.length>0)return r;let i=t.filter(e=>e.name.toLowerCase()===n);if(i.length>0)return i;let a=t.filter(t=>t.id.includes(e.toLowerCase()));if(a.length>0)return a;let o=t.filter(e=>e.name.toLowerCase().includes(n));if(o.length>0)return o;let s=t.filter(t=>t.manufacturer.toLowerCase().startsWith(n)||t.id.startsWith(e.toLowerCase()+`-`));return s.length>0?s:[]}async function pb(){try{await Un()}catch(e){if(e.message===`rate-limited`){document.body.innerHTML=`<div style="padding:2em;color:#fff;text-align:center">Rate limited. Please try again later.</div>`;return}document.body.innerHTML=`<div style="padding:2em;color:#fff;text-align:center">Unable to load models, please try again.</div>`;return}let e=null,t=null;try{[e,t]=await Promise.all([Vn(Hn(`data/ships.json?v=0.50.0`)),Vn(Hn(`data/ship-codes.json?v=0.50.0`)).catch(()=>null),Xn()])}catch(e){console.error(`Ship catalog fetch failed:`,e)}try{Lg=e&&e.ok?await e.json():[]}catch(e){console.error(`Ship catalog parse failed:`,e),Lg=[]}if(Array.isArray(Lg)||(Lg=[]),Lg=Pg(Lg),Lg.length===0){let e=document.createElement(`div`);e.style.cssText=`position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,0.85);color:#fff;padding:10px 20px;border-radius:6px;z-index:10000;font-size:14px`,e.textContent=`Ship catalog unavailable — the viewer loaded without ship data.`,document.body.appendChild(e),setTimeout(()=>e.remove(),8e3)}let n={};if(t&&t.ok)try{n=await t.json()}catch{n={}}document.documentElement.style.setProperty(`--ui-scale`,J.get(`uiScale`)),Uf(J),document.body.classList.contains(`compact`)?gv(!1):mv&&(mv.hidden=!0);let r=[],i=[],a=null,o=null,c=null,l=null,u=null,d=null,f=null,g=null,_=null,v=null,y=!1,b=null,x=null;try{({ships:r,titles:i,sort:a,cam:o,cfg:c,transforms:l,slug:u,camMode:d,animStates:f,annotations:g,annotationTheme:_,uids:v,treatAsLayout:y,shipOverrides:b,cloudVolumes:x}=await Tn(window.location.href))}catch(e){console.error(`Failed to load shared fleet:`,e.message)}if(u&&r.length===0){let e=fb(u,Lg);if(e.length>0){r=e.map(e=>e.id),i=e.map(()=>null);let t=e.map(e=>e.name),n=e.length===1?s.shipTitle(e[0].name):s.shipTitlePlural(t.join(`, `));document.title=n;let a=document.querySelector(`meta[name="description"]`);if(a){let t=e.length===1?s.shipDesc(e[0].name,e[0].manufacturer):s.shipDescPlural(e.length,u);a.setAttribute(`content`,t)}let o=document.querySelector(`link[rel="canonical"]`);o&&o.setAttribute(`href`,`https://myfleet.gg/ships/${encodeURIComponent(u)}`)}}let S=r.length>0||u;if(Hd(Ey,Dy),tf(),S?Yd():Wd()&&Gd(),c&&S&&J.batch(()=>{for(let[e,t]of Object.entries(c))J.set(e,t)}),Kg||J.set(`useMaterialSystem`,!Ig),Zn(v_,J.get(`background`),Q,{useHdri:J.get(`useHdri`),hdriIntensity:J.get(`hdriIntensity`)}),Yn(v_,J.get(`backgroundRotation`)),T_(),A_(),Sy(),xy(),ky(),yy(),r.length>0){let e=new Set(Lg.map(e=>e.id)),t=[],n=[],s=[],u=[];for(let a=0;a<r.length;a++)if(e.has(r[a]))if(t.push(r[a]),n.push(i[a]||null),u.push(v&&v[a]?v[a]:null),l&&l[a]){let e=l[a];s.push({position:{x:e[0],y:e[1],z:e[2]},rotation:{x:e[3],y:e[4],z:e[5]}})}else s.push(null);if(Rg.setShips(t,n,s,u),Ty(f),g&&g.length>0){let e=Oy(g,Rg);Y.deserialize({annotations:e})}x&&x.length>0&&Jg.deserialize({clouds:x}),c&&Pf(c)&&If(c,Rg.getUids(),Y,J),_&&(p(_,m),Z&&Z.restyleAll()),y&&xv(!0);let C=b?{...b}:null;try{let e=localStorage.getItem(`undoHistory`);if(e){let t=JSON.parse(e),n=Array.isArray(t&&t.stack)?t.stack:[],r=n[Math.min(Math.max(t&&t.index||0,0),n.length-1)],i=r&&r.so;if(i&&typeof i==`object`){let e=new Set(Rg.getUids());C||={};for(let[t,n]of Object.entries(i))e.has(t)&&!C[t]&&(C[t]=n)}}}catch{}if(C&&Object.keys(C).length>0&&(Mn(C,zg),Zv()),a){Bg=a,Rg.sort(a,Lg);let e=document.getElementById(`sort-select`);e&&(e.value=a)}if(o?Q_(new j(o.position.x,o.position.y,o.position.z),new j(o.target.x,o.target.y,o.target.z)):!S&&tv(ev())||Y_(),d&&d.mode!==`orbit`&&o){let{setModeFromDeeplink:e,setFreeFlyOrientation:t,setFPOrientation:n}=await h(async()=>{let{setModeFromDeeplink:e,setFreeFlyOrientation:t,setFPOrientation:n}=await import(`./camera-modes-uIsKXSgv.js`);return{setModeFromDeeplink:e,setFreeFlyOrientation:t,setFPOrientation:n}},__vite__mapDeps([17,18,9,1]));if(d.mode===`freefly`)q_.getActive().position.set(o.position.x,o.position.y,o.position.z),e(`freefly`,new j(o.position.x,o.position.y,o.position.z),new j(o.target.x,o.target.y,o.target.z)),t(d.yaw,d.pitch);else if(d.mode===`firstperson`){let t=new j(o.position.x,o.position.y-1.7,o.position.z),r=w_.children.find(e=>e.isMesh);e(`firstperson`,new j(o.position.x,o.position.y,o.position.z),new j(o.target.x,o.target.y,o.target.z),{spawnPosition:t,sceneRoot:$,groundMesh:r}),n(d.yaw,d.pitch)}else d.mode===`pz`&&(d.pzPreset&&sr(d.pzPreset),e(`pz`,new j(o.position.x,o.position.y,o.position.z),new j(o.target.x,o.target.y,o.target.z)))}}!S&&r.length===0&&tv(ev()),nf(),qd(),Qd()||setTimeout(()=>Kd(),500);try{let{initUI:e}=await h(async()=>{let{initUI:e}=await import(`./ui-CdNtbOCn.js`);return{initUI:e}},__vite__mapDeps([19,13,14,9,1,15,16,20,12]));await e({fleet:Rg,catalog:Lg,shipCodes:n,zoomToFit:Y_,renderer:Q,camera:q_.getActive(),controls:J_,backend:D_,showWelcomeCard:!S&&Rg.getShips().length===0,captureWorldState:Ey,restoreWorldState:e=>{tf();try{Dy(e)}finally{nf()}},pushHistory:()=>K(),editMode:qg,scene:v_,fleetContainer:$,shipGroups:zg,animateCamera:Q_,focusShip:X_,settings:J,gizmo:nv,selection:iv,setShipLivery:(e,t)=>{let n=zg.findIndex(t=>t&&t.userData&&t.userData.uid===e),r=n>=0&&zg[n]?Xf(zg[n]):null,i=Xv(e,t);return i&&r&&i.userData.shipTransform&&r.min.every(Number.isFinite)&&r.max.every(Number.isFinite)&&(i.userData.shipTransform.boxMin=r.min,i.userData.shipTransform.boxMax=r.max),iv.count()>0&&av.rebuild(iv.getIndices().map(e=>zg[e]).filter(Boolean)),i},toggleProjection:$_,toggleFreeFly:er,getMode:lr,getFreeFlyOrientation:tr,getFPOrientation:ar,getPZPreset:dr,annotationStore:Y,annotationRenderer:Z,cloudStore:Jg,getCloudOverlayScene:()=>Qg?Qg.getOverlayScene():null,onAddCloud:Zg,onAddAnnotationText:n_,annotationThemeHook:d_,onAddAnnotationArrow:r_,onAddAnnotationLine:i_,onAddAnnotationRectangle:a_,onAddAnnotationCallout:o_,getTreatAsLayout:bv,onAddAnnotationShipLabel:s_,onAddAnnotationStatsCard:c_,onAddAnnotationDimension:l_,onAddAnnotationLogo:u_,annotationDataBoundHook:p_,getPostFX:()=>H_,setScreenshotInProgress:jy,setOnShipClick:e=>{Ug=(t,n,r)=>{if(Z&&Z.isPickMode()){let e=n&&n.userData&&n.userData.uid||Rg.getUid(r);Z.commitShipPick(e||t),__.style.cursor=``;return}e(t,n,r)}},setDetailPanelState:(e,t)=>{Vg=e,Hg=t}})}catch(e){console.warn(`UI module not loaded:`,e.message)}h(async()=>{let{initNews:e}=await import(`./news-BdTtaRgP.js`);return{initNews:e}},__vite__mapDeps([21,22,16])).then(({initNews:e})=>e({currentVersion:`0.50.0`,legacyReturning:Fg})).catch(()=>{}),xp({camera:q_.getActive(),renderer:Q,scene:v_,fleetContainer:$,groundGroup:w_},e=>{fr(e,$,w_.children.find(e=>e.isMesh))}),Ig&&Q.setAnimationLoop(db)}document.getElementById(`version-tag`).textContent=`v0.50.0`,window.addEventListener(`load`,()=>{`serviceWorker`in navigator&&navigator.serviceWorker.register(`/sw.js`).catch(()=>{})}),document.addEventListener(`reset-all-positions`,async()=>{await Jn(`Reset all ship positions?`)&&(Rg.clearAllTransforms(),iv.clear(),Yv())}),pb().catch(e=>{console.error(`init() failed:`,e)});export{md as C,Kd as S,Mg as _,qg as a,K as b,nv as c,v_ as d,iv as f,Y_ as g,$_ as h,Bg as i,Wg as l,J as m,Lg as n,Rg as o,xv as p,J_ as r,bv as s,q_ as t,Q as u,lp as v,Jd as x,Hf as y};