import {Suspense, Component, useRef, useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {EffectComposer, Bloom} from '@react-three/postprocessing';
import {DoubleSide, MathUtils, Vector3, SRGBColorSpace} from 'three';

const mobile = matchMedia('(max-width: 760px), (pointer:coarse)');
const assets = new URL('./', import.meta.url);
const dracoPath = new URL('draco/', assets).href;
const economy = document.documentElement.classList.contains('economy');
const mouse = {x: 0, y: 0};

document.addEventListener('pointermove', e => {
  mouse.x = e.clientX / innerWidth * 2 - 1;
  mouse.y = e.clientY / innerHeight * 2 - 1;
}, {passive: true});

function useZxc() {
  const [zxc, setZxc] = useState(() => document.body.classList.contains('zxc'));
  useEffect(() => {
    const handler = e => setZxc(!!e.detail);
    addEventListener('zxcchange', handler);
    return () => removeEventListener('zxcchange', handler);
  }, []);
  return zxc;
}

class Guard extends Component {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch() { this.props.fail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Marker({x, site, host}) {
  const ring = useRef(), dot = useRef(), spot = useRef(), root = useRef();
  const pos = useMemo(() => new Vector3(), []);
  const label = host.parentElement.querySelector('[data-point="' + site + '"]');
  useFrame(({camera, clock}) => {
    if (!root.current || !label) return;
    root.current.getWorldPosition(pos).project(camera);
    label.style.left = (pos.x * 0.5 + 0.5) * 100 + '%';
    label.style.top = (0.5 - pos.y * 0.5) * 100 + '%';
    const on = host.dataset.site === site;
    const age = (performance.now() - Number(host.dataset.at || 0)) / 1000;
    const impact = on && host.dataset.event === 'blast';
    const pulse = on ? Math.max(0, 1 - age / 1.55) : 0;
    const color = impact ? '#ff3e1a' : on ? '#5be1ff' : '#ffe6b1';
    spot.current.color.set(color);
    spot.current.intensity = on ? 1.2 + pulse * 5.2 : 0;
    ring.current.scale.setScalar(1 + (0.5 + 0.5 * Math.sin(clock.elapsedTime * 3.2)) * 0.22 + pulse * 1.65);
    ring.current.material.color.set(color);
    dot.current.material.color.set(color);
    dot.current.scale.setScalar(1 + pulse * 2);
  });
  return (
    <group position={[x, 0.09, 0]} ref={root}>
      <pointLight ref={spot} position={[0, 0.42, 0]} distance={1.8}/>
      <mesh ref={dot}><sphereGeometry args={[0.092, 12, 10]}/><meshBasicMaterial/></mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.31, 0.355, 40]}/><meshBasicMaterial transparent opacity={0.9} side={DoubleSide}/></mesh>
    </group>
  );
}

function RadarSweep({zxc}) {
  const sweep = useRef();
  useFrame(({clock}) => {
    if (!sweep.current) return;
    const t = (clock.elapsedTime * 0.55) % 1;
    sweep.current.scale.setScalar(0.4 + t * 2.5);
    sweep.current.material.opacity = (1 - t) * 0.28;
  });
  return (
    <mesh ref={sweep} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.88, 0.92, 48]}/>
      <meshBasicMaterial color={zxc ? '#b77bff' : '#ff2a47'} transparent opacity={0.22} side={DoubleSide}/>
    </mesh>
  );
}

function Blast({host}) {
  const sparks = useRef();
  useFrame(() => {
    if (!sparks.current) return;
    const t = (performance.now() - Number(host.dataset.at || 0)) / 1200;
    sparks.current.visible = t < 1 && host.dataset.event === 'blast';
    if (!sparks.current.visible) return;
    sparks.current.position.x = host.dataset.site === 'A' ? -1.42 : 1.42;
    sparks.current.children.forEach((s, i) => {
      const height = 0.18 + (2 + i % 4) * t - 5 * t * t;
      s.position.set(Math.sin(i * 17) * t * 1.3, Math.max(0, height), Math.cos(i * 17) * t * 1.3);
      s.scale.setScalar((1 - t) * 0.058);
    });
  });
  return (
    <group ref={sparks}>
      {Array.from({length: mobile.matches ? 7 : 16}, (_, i) => (
        <mesh key={i}><octahedronGeometry/><meshBasicMaterial color="#ff9b37"/></mesh>
      ))}
    </group>
  );
}

function Plumes({zxc}) {
  const group = useRef();
  useFrame(({clock}) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((f, i) => {
      const angle = i * 2.39 + t * (0.16 + 0.02 * (i % 4));
      f.position.set((1.5 + 0.23 * Math.sin(t + i)) * Math.cos(angle), 1.42 * Math.sin(angle) + 0.08 * Math.sin(2 * t + i), 0.58 * Math.sin(i + angle));
      f.rotation.set(angle + t * 0.55, i + 0.35 * t, angle - 0.38);
    });
  });
  const col = zxc ? '#b77bff' : '#f60927';
  const emi = zxc ? '#6b21a8' : '#9e0315';
  return (
    <group ref={group}>
      {Array.from({length: mobile.matches ? 5 : 13}, (_, i) => (
        <mesh key={i} scale={[0.021, 0.067 + (i % 4) * 0.03, 0.024]}>
          <octahedronGeometry/>
          <meshStandardMaterial color={col} emissive={emi} roughness={0.28}/>
        </mesh>
      ))}
    </group>
  );
}

function Artwork({host, name, zxc}) {
  const {scene} = useGLTF(new URL(name + '.glb?v=11', assets).href, dracoPath);
  const model = useRef(), time = useRef(0), wind = useRef({value: 0});
  const map = name === 'mirage-relief', fox = name === 'hero-character', heart = name === 'heart';
  const {size} = useThree();
  const scale = Math.min(1, size.width / Math.max(1, size.height) / (map ? 1.74 : fox ? 1.2 : heart ? 1 : 2.5));

  useLayoutEffect(() => {
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.material.side = DoubleSide;
      if (!fox) return;
      const eye = o.material.name === 'Core';
      o.material.customProgramCacheKey = () => eye ? 'blink' : 'mane';
      o.material.onBeforeCompile = shader => {
        shader.uniforms.seconds = wind.current;
        shader.vertexShader = 'uniform float seconds;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float x=abs(position.x);
          ${eye ? `
            float closeEye=1.-smoothstep(.026,.167,abs(mod(seconds,4.7)-2.4));
            transformed.y=mix(position.y,.33*x-.10,closeEye*.98);
          ` : `
            float weight=smoothstep(.86,1.64,x)*(1.-smoothstep(-.19,-.14,position.z));
            transformed.y+=weight*(.11*sin(seconds*2.7+x*3.+position.y*4.)+.03*sin(seconds*5.));
            transformed.z+=weight*.09*sin(seconds*1.9+position.y*3.);
          `}
        `);
      };
    });
    host.classList.add('loaded');
    return () => host.classList.remove('loaded');
  }, [host, scene, fox]);

  useFrame((_, dt) => {
    const m = model.current;
    if (!m) return;
    const t = time.current += Math.min(0.08, dt);
    if (fox) {
      wind.current.value = t;
      m.rotation.y = MathUtils.damp(m.rotation.y, Math.sin(t * 0.61) * 0.28 + mouse.x * 0.35, 4, dt);
      m.rotation.x = MathUtils.damp(m.rotation.x, 0.08 + 0.052 * Math.sin(t * 1.44) + mouse.y * 0.19, 5, dt);
      m.rotation.z = Math.sin(t * 0.82) * 0.055;
      m.position.y = 0.075 * Math.sin(t * 1.35);
      m.scale.setScalar(scale * 1.12);
    } else if (map) {
      m.rotation.set(0.85 + 0.04 * Math.sin(t * 0.45), 0.02, 0.16 * Math.sin(t * 0.48) + mouse.x * 0.05);
      m.scale.setScalar(scale * 0.81);
    } else if (heart) {
      m.rotation.y = Math.sin(t * 1.5) * 0.49;
      m.rotation.z = -0.16;
      const beat = t % 1.14;
      m.scale.setScalar(scale * (1.32 + 0.25 * Math.exp(-((beat - 0.13) ** 2) * 180) + 0.14 * Math.exp(-((beat - 0.36) ** 2) * 180)));
    }
  });

  return (
    <group ref={model}>
      <primitive object={scene}/>
      {fox && <Plumes zxc={zxc}/>}
      {map && <><RadarSweep zxc={zxc}/><Marker site="A" x={-1.42} host={host}/><Marker site="B" x={1.42} host={host}/><Blast host={host}/></>}
    </group>
  );
}

function SceneRoot({host, name, onFail}) {
  const zxc = useZxc();
  return (
    <>
      <Clock host={host} onFail={onFail}/>
      <hemisphereLight args={['#fff2e4', zxc ? '#7e48b8' : '#9664a1', 1.5]}/>
      <directionalLight position={[-3, 5, 4]} intensity={2.35}/>
      <directionalLight color={zxc ? '#b77bff' : '#ff244d'} position={[4, 1, -1]} intensity={4.1}/>
      <Suspense fallback={null}><Artwork host={host} name={name} zxc={zxc}/></Suspense>
    </>
  );
}

function Clock({host, onFail}) {
  const {invalidate, gl} = useThree();
  useEffect(() => {
    let timer;
    function run() {
      clearInterval(timer);
      invalidate();
      if (host.dataset.run === 'yes') timer = setInterval(invalidate, 1000 / (economy ? 18 : mobile.matches ? 26 : 42));
    }
    function lost() {
      host.classList.remove('loaded');
      clearInterval(timer);
      onFail?.();
    }
    gl.domElement.addEventListener('webglcontextlost', lost);
    host.addEventListener('run', run);
    run();
    return () => {
      clearInterval(timer);
      host.removeEventListener('run', run);
      gl.domElement.removeEventListener('webglcontextlost', lost);
    };
  }, [host, gl, invalidate, onFail]);
  return null;
}

export function mount(host, onFail) {
  const name = host.dataset.model;
  const mask = name === 'hero-character';
  const bloom = mask && !economy && !mobile.matches && (navigator.hardwareConcurrency || 4) >= 4;
  const root = createRoot(host);
  const fail = () => {
    host.classList.remove('loaded');
    onFail?.();
  };
  root.render(
    <Guard fail={fail}>
      <Canvas
        frameloop="demand"
        camera={{position: [0, 0, 5], fov: 39}}
        dpr={economy ? 0.9 : mobile.matches ? 1 : Math.min(devicePixelRatio || 1, 1.4)}
        gl={{antialias: true, alpha: true, powerPreference: 'low-power', outputColorSpace: SRGBColorSpace}}
      >
        <SceneRoot host={host} name={name} onFail={fail}/>
        {bloom && <EffectComposer multisampling={0}><Bloom intensity={0.46} mipmapBlur luminanceThreshold={0.91}/></EffectComposer>}
      </Canvas>
    </Guard>
  );
  return () => root.unmount();
}
