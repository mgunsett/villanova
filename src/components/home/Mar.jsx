import { useEffect, useRef } from "react";
import { Box } from "@chakra-ui/react";
import ola from "../../assets/hero-ola.webp";

// Ola en movimiento: un shader ondula la foto. Sin WebGL queda la foto fija.
const VERT = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D f;uniform float t;uniform vec2 e,c;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
void main(){vec2 u=clamp((v-.5)*e+c,.002,.998);
float w=smoothstep(.78,.3,u.y)*.85+.15; // el agua se mueve, el cielo casi nada
vec2 d=vec2(n(u*vec2(5.,11.)+vec2(t*.22,t*.1)),n(u*vec2(7.,16.)+vec2(-t*.17,t*.26)))-.5;
d+=.5*(vec2(n(u*vec2(15.,34.)+t*.4),n(u*vec2(17.,38.)-t*.36))-.5);
vec3 o=texture2D(f,clamp(u+d*vec2(.017,.013)*w,0.,1.)).rgb;float l=dot(o,vec3(.3,.59,.11));
o+=smoothstep(.62,.8,n(u*vec2(26.,70.)+vec2(t*.5,-t*.3)))*w*.07*smoothstep(.1,.35,l)*(1.-smoothstep(.45,.62,l));
gl_FragColor=vec4(o,1.);}`;

const FOTO = 1.778; // proporción de la foto

// zoom: parte de la foto que se ve. x, y: centro del encuadre (y desde abajo).
const Mar = ({ activo = true, zoom = 0.9, x = 0.5, y = 0.5, xMobile = 0.46 }) => {
  const cajaRef = useRef(null);
  const marRef = useRef(null);

  useEffect(() => {
    const caja = cajaRef.current;
    const foto = new Image();
    let limpiar;
    let vivo = true;

    const iniciar = () => {
      if (!vivo) return;
      const lienzo = document.createElement("canvas");
      const gl = lienzo.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
      // Se copia a un canvas 2D porque Chrome puede recortar mal un canvas WebGL debajo de elementos fijos.
      const visible = document.createElement("canvas");
      const ctx = visible.getContext("2d", { alpha: false });
      if (!gl || !ctx) return;

      const programa = gl.createProgram();
      [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(([tipo, codigo]) => {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, codigo);
        gl.compileShader(s);
        gl.attachShader(programa, s);
      });
      gl.linkProgram(programa);
      if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return;
      gl.useProgram(programa);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const p = gl.getAttribLocation(programa, "p");
      gl.enableVertexAttribArray(p);
      gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
      const u = Object.fromEntries(["t", "e", "c"].map((k) => [k, gl.getUniformLocation(programa, k)]));

      const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
      let cuadro = 0;
      let ultimo = 0;
      let enPantalla = true;
      let encendido = false;

      const pintar = (ms) => {
        gl.uniform1f(u.t, ms / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.drawImage(lienzo, 0, 0);
      };
      const medir = () => {
        const { clientWidth: w, clientHeight: h } = caja;
        if (!w || !h) return;
        const escala = Math.min(window.devicePixelRatio || 1, 1.25) * (w > 1000 ? 0.85 : 1);
        lienzo.width = visible.width = Math.round(w * escala);
        lienzo.height = visible.height = Math.round(h * escala);
        gl.viewport(0, 0, lienzo.width, lienzo.height);
        const a = w / h;
        const ancha = a > 1;
        const z = ancha ? zoom : 0.9;
        gl.uniform2f(u.e, a > FOTO ? z : (z * a) / FOTO, a > FOTO ? (z * FOTO) / a : z);
        gl.uniform2f(u.c, ancha ? x : xMobile, ancha ? y : 0.53);
        pintar(performance.now() + 8000);
      };
      // 30 cuadros por segundo alcanzan. Se pausa si el slide o la pestaña no se ven.
      const ciclo = (ms) => {
        if (ms - ultimo > 31) { ultimo = ms; pintar(ms + 8000); }
        cuadro = requestAnimationFrame(ciclo);
      };
      const revisar = () => {
        cancelAnimationFrame(cuadro);
        if (encendido && enPantalla && !document.hidden && !quieto.matches) cuadro = requestAnimationFrame(ciclo);
      };

      visible.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      caja.append(visible);
      medir();
      const tam = new ResizeObserver(medir);
      const vista = new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; revisar(); });
      tam.observe(caja);
      vista.observe(caja);
      document.addEventListener("visibilitychange", revisar);
      quieto.addEventListener("change", revisar);
      const perdido = () => { visible.remove(); cancelAnimationFrame(cuadro); };
      lienzo.addEventListener("webglcontextlost", perdido);

      marRef.current = (on) => { encendido = on; revisar(); };
      marRef.current(caja.dataset.activo === "true");
      limpiar = () => {
        cancelAnimationFrame(cuadro);
        tam.disconnect();
        vista.disconnect();
        document.removeEventListener("visibilitychange", revisar);
        quieto.removeEventListener("change", revisar);
        lienzo.removeEventListener("webglcontextlost", perdido);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        visible.remove();
        marRef.current = null;
      };
    };

    foto.onload = iniciar;
    foto.src = ola;
    return () => { vivo = false; foto.onload = null; limpiar?.(); };
  }, [zoom, x, y, xMobile]);

  useEffect(() => { marRef.current?.(activo); }, [activo]);

  return <Box ref={cajaRef} data-activo={activo} aria-hidden position="absolute" inset={0} bgImage={`url(${ola})`} bgSize="cover" bgPosition="46% 50%" />;
};

export default Mar;
