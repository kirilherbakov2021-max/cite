import {Suspense,Component,useRef,useEffect,useLayoutEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {EffectComposer,Bloom} from '@react-three/postprocessing';
import {DoubleSide,MathUtils,Vector3,SRGBColorSpace} from 'three';

const mobile=matchMedia('(max-width: 760px), (pointer:coarse)');
const assets=new URL('./',import.meta.url);
const economy=document.documentElement.classList.contains('economy');
const mouse={x:0,y:0};
document.addEventListener('pointermove',e=>{
  mouse.x=e.clientX/innerWidth*2-1;
  mouse.y=e.clientY/innerHeight*2-1;
},{passive:true});
class Guard extends Component{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.fail();}
  render(){return this.state.failed?null:this.props.children;}
}
function Marker({x,site,host}){
  const ring=useRef(), dot=useRef(), spot=useRef(), root=useRef();
  const pos=new Vector3();
  const label=host.parentElement.querySelector('[data-point="'+site+'"]');
  useFrame(({camera,clock})=>{
    root.current.getWorldPosition(pos).project(camera);
    label.style.left=(pos.x*.5+.5)*100+'%';
    label.style.top=(.5-pos.y*.5)*100+'%';
    const on=host.dataset.site===site;
    const age=(performance.now()-Number(host.dataset.at||0))/1000;
    const impact=on&&host.dataset.event==='blast';
    const pulse=on?Math.max(0,1-age/1.55):0;
    const color=impact?'#ff3e1a':on?'#63dfff':'#ffe6b1';
    spot.current.color.set(color);
    spot.current.intensity=on?1.1+pulse*5:0;
    ring.current.scale.setScalar(1+(.5+.5*Math.sin(clock.elapsedTime*3))*.22+pulse*1.6);
    ring.current.material.color.set(color);
    dot.current.material.color.set(color);
    dot.current.scale.setScalar(1+pulse*2);
  });
  return <group position={[x,.09,0]} ref={root}>
    <pointLight ref={spot} position={[0,.42,0]} distance={1.7}/>
    <mesh ref={dot}><sphereGeometry args={[.092,12,10]}/><meshBasicMaterial/></mesh>
    <mesh ref={ring} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.31,.35,40]}/><meshBasicMaterial transparent opacity={.88} side={DoubleSide}/></mesh>
  </group>;
}
function Blast({host}){
  const sparks=useRef();
  useFrame(()=>{
    const t=(performance.now()-Number(host.dataset.at||0))/1200;
    sparks.current.visible=t<1&&host.dataset.event==='blast';
    if(!sparks.current.visible)return;
    sparks.current.position.x=host.dataset.site==='A'?-1.42:1.42;
    sparks.current.children.forEach((s,i)=>{
      const height=.18+(2+i%4)*t-5*t*t;
      s.position.set(Math.sin(i*17)*t*1.3,Math.max(0,height),Math.cos(i*17)*t*1.3);
      s.scale.setScalar((1-t)*.055);
    });
  });
  return <group ref={sparks}>{Array.from({length:mobile.matches?7:16},(_,i)=>
    <mesh key={i}><octahedronGeometry/><meshBasicMaterial color="#ff9b37"/></mesh>)}</group>;
}
function Plumes(){
  const group=useRef();
  useFrame(({clock})=>{
    const t=clock.elapsedTime;
    group.current.children.forEach((f,i)=>{
      const angle=i*2.39+t*(.16+.02*(i%4));
      f.position.set((1.5+.23*Math.sin(t+i))*Math.cos(angle),1.42*Math.sin(angle)+.08*Math.sin(2*t+i),.58*Math.sin(i+angle));
      f.rotation.set(angle+t*.55,i+.35*t,angle-.38);
    });
  });
  return <group ref={group}>{Array.from({length:mobile.matches?5:13},(_,i)=>
    <mesh key={i} scale={[.021,.067+(i%4)*.03,.024]}>
      <octahedronGeometry/><meshStandardMaterial color="#f60927" emissive="#9e0315" roughness={.3}/>
    </mesh>)}</group>;
}
function Artwork({host,name}){
  const {scene}=useGLTF(new URL(name+'.glb?v=6',assets).href,new URL('draco/',assets).href);
  const model=useRef(), time=useRef(0), wind=useRef({value:0});
  const map=name==='mirage-relief', fox=name==='hero-character', heart=name==='heart';
  const {size}=useThree();
  const scale=Math.min(1,size.width/size.height/(map?1.74:fox?1.2:heart?1:2.7));
  useLayoutEffect(()=>{
    scene.traverse(o=>{
      if(!o.isMesh)return;
      o.material.side=DoubleSide;
      if(!fox)return;
      const eye=o.material.name==='Core';
      o.material.customProgramCacheKey=()=>eye?'blink':'mane';
      o.material.onBeforeCompile=shader=>{
        shader.uniforms.seconds=wind.current;
        shader.vertexShader='uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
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
    return ()=>host.classList.remove('loaded');
  },[host,scene]);
  useFrame((_,dt)=>{
    const m=model.current;
    const t=time.current+=Math.min(.08,dt);
    const age=(performance.now()-Number(host.dataset.spin||0))/1000;
    if(fox){
      wind.current.value=t;
      m.rotation.y=MathUtils.damp(m.rotation.y,Math.sin(t*.61)*.28+mouse.x*.35,4,dt);
      m.rotation.x=MathUtils.damp(m.rotation.x,.08+.052*Math.sin(t*1.44)+mouse.y*.19,5,dt);
      m.rotation.z=Math.sin(t*.82)*.055;
      m.position.y=.075*Math.sin(t*1.35);
      m.scale.setScalar(scale*1.12);
    }else if(map){
      m.rotation.set(.85+.04*Math.sin(t*.45),.02,.16*Math.sin(t*.48)+mouse.x*.05);
      m.scale.setScalar(scale*.80);
    }else if(heart){
      m.rotation.y=Math.sin(t*1.5)*.49;
      m.rotation.z=-.16;
      const beat=t%1.14;
      m.scale.setScalar(scale*(1.32+.25*Math.exp(-((beat-.13)**2)*180)+.14*Math.exp(-((beat-.36)**2)*180)));
    }else{
      m.rotation.z=.29+.06*Math.sin(t);
      m.rotation.x=t*.85+(age<1.6?Math.PI*2*(1-(1-age/1.6)**3):0);
      m.scale.setScalar(scale*1.84);
    }
  });
  return <group ref={model}>
    <primitive object={scene}/>
    {fox&&<Plumes/>}
    {map&&<><Marker site="A" x={-1.42} host={host}/><Marker site="B" x={1.42} host={host}/><Blast host={host}/></>}
  </group>;
}
function Clock({host}){
  const {invalidate,gl}=useThree();
  useEffect(()=>{
    let timer;
    function run(){
      clearInterval(timer);
      if(host.dataset.run==='yes') timer=setInterval(invalidate,1000/(economy?15:mobile.matches?24:36));
    }
    function lost(){host.classList.remove('loaded');clearInterval(timer);}
    gl.domElement.addEventListener('webglcontextlost',lost);
    host.addEventListener('run',run);run();
    return ()=>{clearInterval(timer);host.removeEventListener('run',run);gl.domElement.removeEventListener('webglcontextlost',lost);};
  },[host,gl,invalidate]);
  return null;
}
export function mount(host){
  const name=host.dataset.model;
  const mask=name==='hero-character';
  const bloom=mask&&!economy&&!mobile.matches&&navigator.hardwareConcurrency>=4;
  const root=createRoot(host);
  const fail=()=>host.classList.remove('loaded');
  root.render(<Guard fail={fail}>
    <Canvas frameloop="demand" camera={{position:[0,0,5],fov:39}} dpr={economy?.85:mobile.matches?1:Math.min(devicePixelRatio,1.35)}
      gl={{antialias:true,alpha:true,powerPreference:'low-power',outputColorSpace:SRGBColorSpace}}>
      <Clock host={host}/>
      <hemisphereLight args={['#fff2e4','#9664a1',1.45]}/>
      <directionalLight position={[-3,5,4]} intensity={2.25}/>
      <directionalLight color="#ff244d" position={[4,1,-1]} intensity={4}/>
      <Suspense fallback={null}><Artwork host={host} name={name}/></Suspense>
      {bloom&&<EffectComposer multisampling={0}><Bloom intensity={.47} mipmapBlur luminanceThreshold={.91}/></EffectComposer>}
    </Canvas>
  </Guard>);
  return ()=>root.unmount();
}
