import React, { useEffect, useRef } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import file from "./Ghost.glb?url&inline";
import message from "./Message.glb?url&inline";
import success from "./Succes.glb?url&inline";
import hero from "./Ghost-Hero.png";

// View-space studio lights keep the violet rim on the silhouette as the model turns.
function glaze(type, cloth, clock) {
  return new T.ShaderMaterial({
    uniforms: { clock, kind: { value: type }, cloth: { value: cloth } },
    vertexShader: `
uniform float clock;uniform bool cloth;
varying vec3 N; varying vec3 V; varying float height;
void main(){
vec3 q=position;
if(cloth){
float edge=smoothstep(.22,1.3,-q.y);
float phase=4.*q.x+2.*q.z-clock*2.8;
q.y+=.061*edge*sin(phase);q.x+=.072*edge*cos(3.*q.z+clock*2.);
}
vec4 p=modelViewMatrix*vec4(q,1.);
height=q.y;N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;
}`,
    fragmentShader: `
uniform int kind; uniform bool cloth;
varying vec3 N; varying vec3 V; varying float height;
void main(){
vec3 n=normalize(N);vec3 eye=normalize(V);
float rim=pow(1.-abs(dot(n,eye)),2.);
float light=dot(n,normalize(vec3(.3,.85,.56)));
float k=smoothstep(-.9,1.06,light);
vec3 tint=vec3(.59,.26,1.);
vec3 color=mix(vec3(.48,.34,.66),vec3(.955,.91,.995),k);
if(cloth)color=mix(color,vec3(.69,.39,1.),smoothstep(.32,1.41,-height)*.64);
if(kind==1)color=mix(vec3(.047,.021,.093),vec3(.33,.09,.56),smoothstep(.28,.98,-n.y));
if(kind==2)color=mix(vec3(.28,.065,.59),vec3(.72,.36,.99),.25+.51*k+.19*n.x+.14*sin(7.*height));
if(kind==3)color=vec3(.96,.88,1.);
if(kind==4)color=vec3(.08,.65,.46)+.22*k;
vec3 R=reflect(-eye,n);
float spec=pow(max(0.,dot(R,normalize(vec3(.42,.69,.56)))),38.);
float soft=pow(max(0.,dot(R,normalize(vec3(-.76,.36,.34)))),8.);
float edge=kind==1?.16:1.;
color+=vec3(.22,.14,.33)*rim*edge+vec3(.13,.1,.21)*soft*edge+vec3(.7,.65,.75)*spec*(kind==1?.22:.45);
color+=rim*rim*vec3(.3,.38,.36)*edge;
if(kind==0)color-=vec3(.1,.075,.04)*smoothstep(.2,1.,-n.x)*max(n.y,0.);gl_FragColor=vec4(color,1.);
}`,
  });
}
export default function Ghost({ pose, busy, drag }) {
  const holder = useRef(),
    state = useRef({}),
    bounce = useRef(0);
  state.current = { pose, busy, drag };
  function hop() {
    bounce.current = performance.now();
  }
  useEffect(() => {
    const host = holder.current;
    let render;
    try {
      render = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    const canvas = render.domElement;
    host.appendChild(canvas);
    const stage = new T.Scene(),
      cam = new T.PerspectiveCamera(28, 1, 0.1, 50);
    cam.position.z = 7.22;
    const group = new T.Group();
    stage.add(group);
    const clock = { value: 0 },
      models = [],
      loader = new GLTFLoader(),
      mats = new Map();
    let dead = false;
    function dispose(o) {
      o.traverse((m) => m.geometry?.dispose());
    }
    async function load(url, i) {
      const { scene } = await loader.loadAsync(url);
      if (dead) {
        dispose(scene);
        return;
      }
      scene.traverse((m) => {
        if (!m.isMesh) return;
        const type =
          {
            Iris: 2,
            Prune: 2,
            Reflet: 3,
            Lavande: 3,
            Obsidienne: 1,
            Menthe: 4,
          }[m.material.name] || 0;
        const cloth = m.name === "Voile",
          key = type + "-" + cloth;
        if (!mats.has(key)) mats.set(key, glaze(type, cloth, clock));
        m.material = mats.get(key);
        m.userData.base = m.position.clone();
        m.userData.scale = m.scale.clone();
      });
      scene.visible = false;
      group.add(scene);
      models[i] = scene;
    }
    load(file, 0)
      .then(() => Promise.all([load(message, 1), load(success, 2)]))
      .catch(() => {});
    const resize = new ResizeObserver(() => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      render.setPixelRatio(Math.min(devicePixelRatio, 1.5, 850 / w));
      render.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    });
    resize.observe(host);
    let x = 0,
      y = 0,
      down = false,
      angle = 0,
      prev = 0,
      rot = 0,
      raf,
      frame = 0,
      old = -1;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    function follow(e) {
      const r = host.getBoundingClientRect();
      x = T.MathUtils.clamp(
        (e.clientX - r.left - r.width / 2) / r.width,
        -1,
        1,
      );
      y = T.MathUtils.clamp(
        (e.clientY - r.top - r.height / 2) / r.height,
        -1,
        1,
      );
      if (down) {
        angle += (e.clientX - prev) * 0.014;
        prev = e.clientX;
      }
    }
    window.addEventListener("pointermove", follow);
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      down = true;
      prev = e.clientX;
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      down = false;
      angle %= Math.PI * 2;
      if (angle > Math.PI) angle -= Math.PI * 2;
      if (angle < -Math.PI) angle += Math.PI * 2;
      rot -= Math.round((rot - angle) / (2 * Math.PI)) * Math.PI * 2;
    };
    function draw(now) {
      raf = requestAnimationFrame(draw);
      if (!models[0] || now - frame < (reduce.matches ? 65 : 30)) return;
      const dt = Math.min(0.06, (now - frame) / 1000);
      frame = now;
      const { pose, busy, drag } = state.current;
      const idx = models[pose] ? pose : 0;
      if (idx !== old) {
        if (old !== -1) hop();
        old = idx;
      }
      models.forEach((m, i) => (m.visible = i === idx));
      const t = reduce.matches ? 0 : now * 0.001,
        hopTime = (now - bounce.current) / 720;
      const pulse =
        reduce.matches || !bounce.current || hopTime >= 1
          ? 0
          : Math.sin(hopTime * Math.PI);
      const blink = reduce.matches
        ? 1
        : 1 - 0.94 * Math.pow(Math.max(0, Math.cos(t * 1.74)), 500);
      clock.value = t;
      if (!down) angle *= Math.exp(-dt * 4);
      rot += (angle + 0.38 + x * 0.27 - rot) * (1 - Math.exp(-dt * 10));
      group.rotation.set(
        0.08 + 0.13 * y + 0.04 * Math.sin(2 * t),
        rot,
        0.34 + 0.055 * Math.cos(1.55 * t) + pulse * 0.24,
      );
      group.position.set(
        -0.08,
        0.07 + 0.069 * Math.sin(2 * t) + pulse * 0.135,
        0,
      );
      group.scale.setScalar(Math.min(1, cam.aspect * 1.02) * (drag ? 1.04 : 1));
      models[idx].traverse((m) => {
        if (!m.isMesh) return;
        const { base, scale } = m.userData;
        if (/^(Oeil|Eclat)/.test(m.name)) {
          m.position.x = base.x + x * 0.046;
          m.position.y = 0.59 + (base.y - 0.59) * blink - y * 0.028;
          m.scale.y = scale.y * blink;
        }
        if (m.name.startsWith("Main")) {
          m.position.x = base.x * (1 + (drag ? 0.115 : busy ? -0.1 : 0));
          m.position.y = base.y + 0.018 * Math.sin(3 * t) + pulse * 0.065;
        }
      });
      render.render(stage, cam);
      host.classList.add("ready");
    }
    raf = requestAnimationFrame(draw);
    canvas.onwebglcontextlost = () => host.classList.remove("ready");
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      resize.disconnect();
      window.removeEventListener("pointermove", follow);
      dispose(stage);
      mats.forEach((m) => m.dispose());
      render.dispose();
      canvas.remove();
    };
  }, []);
  return (
    <div className="sky">
      <div className="orbit" />
      <div className="orbit second" />
      {Array.from({ length: 19 }, (_, i) => (
        <i
          key={i}
          style={{
            left: 50 + 44 * Math.cos(i * 2.39) + "%",
            top: 46 + 38 * Math.sin(i * 2.39) + "%",
            animationDelay: -i * 0.43 + "s",
            width: 3 + (i % 5),
          }}
        />
      ))}
      <button
        type="button"
        className="mascot"
        ref={holder}
        aria-label="Play with Ghost — click to bounce, drag to rotate"
        onClick={hop}
      >
        <img src={hero} alt="" />
      </button>
    </div>
  );
}
