
import * as THREE from 'three';
const $=id=>document.getElementById(id);
let scene,camera,renderer,clock,keys={},locked=false,started=false,paused=false,score=0,ammo=24,hp=300,lastShot=0,qReady=0,eReady=0,elapsed=0,soundOn=true,sens=1,hero='vanguard';
let yaw=0,pitch=0,velocity=new THREE.Vector3(),player=new THREE.Group(),targets=[],remotePlayers=new Map(),socket=null;
const configs={
 vanguard:{name:'VANGUARD',role:'TANK · FRONTLINER',hp:300,color:0x39cce0,q:'BARRIER',e:'NOVA'},
 pulse:{name:'PULSE',role:'DAMAGE · STRIKER',hp:200,color:0xffa64a,q:'BLINK',e:'OVERDRIVE'},
 medic:{name:'NOVA',role:'SUPPORT · MEDIC',hp:230,color:0x9d8aff,q:'REPAIR',e:'SANCTUARY'}
};
function mat(c,rough=.7,metal=0){return new THREE.MeshStandardMaterial({color:c,roughness:rough,metalness:metal})}
function addBox(x,y,z,sx,sy,sz,m){let o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);return o}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x9ac4d2);scene.fog=new THREE.Fog(0x9ac4d2,35,115);
 camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.1,180);camera.position.set(0,1.7,0);player.position.set(0,0,18);scene.add(player);
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,$('quality').checked?1.7:1));renderer.shadowMap.enabled=$('quality').checked;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;document.body.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xd8f5ff,0x40505a,2.1));
 const sun=new THREE.DirectionalLight(0xffedcf,2.5);sun.position.set(-20,35,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
 addBox(0,-.55,0,90,1,90,mat(0x536d70));
 // arena floor panels and markings
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(90,90),mat(0x617c7c,.9));floor.rotation.x=-Math.PI/2;floor.position.y=-.04;floor.receiveShadow=true;scene.add(floor);
 const lineMat=new THREE.MeshStandardMaterial({color:0x42d8e8,emissive:0x087d91,emissiveIntensity:.7});
 for(let i=-40;i<=40;i+=10){let a=addBox(i,.015,0,.07,.025,80,lineMat);let b=addBox(0,.016,i,80,.025,.07,lineMat)}
 // architecture, cover, towers
 const wall=mat(0x263e4d,.65,.25),accent=mat(0x1c8794,.45,.4),glass=new THREE.MeshStandardMaterial({color:0x5edbea,transparent:true,opacity:.22,metalness:.4,roughness:.15});
 for(let i=-1;i<=1;i++){addBox(i*25,4,-35,16,8,2,wall);addBox(i*25,8,-35,12,.35,2.3,accent);addBox(i*25,3.8,35,16,7.6,2,wall)}
 for(let z of [-20,0,20]){addBox(-42,5,z,2,10,14,wall);addBox(42,5,z,2,10,14,wall)}
 for(let x of [-18,18])for(let z of [-16,0,16]){addBox(x,1.4,z,5,2.8,5,wall);addBox(x,2.85,z,5.1,.15,5.1,accent)}
 for(let x of [-30,30]){addBox(x,9,-28,5,18,5,wall);addBox(x,18,-28,5.4,.4,5.4,accent)}
 // decorative luminous columns
 for(let x of [-10,10])for(let z of [-30,30]){let c=addBox(x,3,z,.35,6,.35,lineMat)}
 // trees / planters
 const trunk=mat(0x5b4636),leaf=mat(0x315e50);
 for(let i=0;i<18;i++){let x=(Math.random()-.5)*76,z=(Math.random()-.5)*76;if(Math.abs(x)<24&&Math.abs(z)<24)continue;let t=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,3,7),trunk);t.position.set(x,1.5,z);scene.add(t);let l=new THREE.Mesh(new THREE.SphereGeometry(1.7,8,7),leaf);l.position.set(x,3.8,z);l.scale.y=1.2;scene.add(l)}
 // targets
 for(let i=0;i<6;i++){let g=new THREE.Group();let core=new THREE.Mesh(new THREE.IcosahedronGeometry(.8,1),new THREE.MeshStandardMaterial({color:0xff8a4c,emissive:0x9b2b08,emissiveIntensity:1.2,metalness:.5,roughness:.25}));g.add(core);let ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.06,8,32),lineMat);g.add(ring);g.position.set((i%3-1)*13,2.5,-12-Math.floor(i/3)*17);g.userData={hp:3,alive:true,phase:i};scene.add(g);targets.push(g)}
 clock=new THREE.Clock();
}
function updateHUD(){const c=configs[hero];$('heroName').textContent=c.name;$('heroRole').textContent=c.role;$('portrait').textContent=c.name[0];$('health').textContent=`${hp} / ${c.hp}`;$('healthbar').style.width=(hp/c.hp*100)+'%';$('ammo').textContent=ammo;$('score').textContent='PUNKTE '+String(score).padStart(4,'0');$('qIcon').textContent=c.q;$('eIcon').textContent=c.e}
function toast(t){$('toast').textContent=t;$('toast').style.opacity=1;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('toast').style.opacity=0,1000)}
function audio(freq=440,dur=.08,type='sine'){if(!soundOn)return;try{let ctx=audio.ctx||(audio.ctx=new AudioContext()),o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.055,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+dur);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+dur)}catch(e){}}
function shoot(){let now=performance.now();if(now-lastShot<180||ammo<=0)return;lastShot=now;ammo--;updateHUD();audio(220,.07,'sawtooth');let ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);let hits=ray.intersectObjects(targets.filter(t=>t.userData.alive).flatMap(t=>t.children),false);if(hits.length){let t=hits[0].object.parent;t.userData.hp--;score+=50;if(t.userData.hp<=0){t.userData.alive=false;t.visible=false;score+=250;toast('ZIEL ELIMINIERT +250');audio(680,.18,'triangle')}else toast('TREFFER +50');updateHUD()}if(ammo===0){setTimeout(()=>{ammo=24;updateHUD();toast('ENERGIEZELLEN AUFGELADEN')},900)}}
function ability(which){let now=performance.now();if(which==='q'&&now>qReady){qReady=now+6500;if(hero==='pulse'){player.position.x+=Math.sin(yaw)*-7;player.position.z+=Math.cos(yaw)*-7}else if(hero==='vanguard'){toast('SCHUTZFELD AKTIV');hp=Math.min(configs[hero].hp,hp+25)}else{toast('NOVA-REPARATUR');hp=Math.min(configs[hero].hp,hp+55)}audio(520,.2,'triangle');updateHUD()}else if(which==='e'&&now>eReady){eReady=now+18000;score+=100;toast(hero==='medic'?'SANCTUARY AKTIV':'ULTIMATE AKTIV');audio(120,.5,'sawtooth');if(hero==='medic'||hero==='vanguard')hp=configs[hero].hp;else targets.forEach(t=>{if(t.userData.alive){t.userData.hp--;if(t.userData.hp<=0){t.visible=false;t.userData.alive=false;score+=250}}});updateHUD()}}
function animate(){requestAnimationFrame(animate);if(!renderer)return;let dt=Math.min(clock.getDelta(),.04);if(started&&!paused){elapsed+=dt;$('clock').textContent=new Date(elapsed*1000).toISOString().slice(14,19);let forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let dir=new THREE.Vector3();if(keys.KeyW)dir.add(forward);if(keys.KeyS)dir.sub(forward);if(keys.KeyD)dir.add(right);if(keys.KeyA)dir.sub(right);if(dir.length())dir.normalize();player.position.addScaledVector(dir,dt*(keys.ShiftLeft?12:7));player.position.x=THREE.MathUtils.clamp(player.position.x,-42,42);player.position.z=THREE.MathUtils.clamp(player.position.z,-42,42);camera.position.set(player.position.x,1.7,player.position.z);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;targets.forEach(t=>{if(t.userData.alive){t.rotation.y+=dt*.7;t.position.y=2.5+Math.sin(elapsed*1.5+t.userData.phase)*.35}});let now=performance.now();$('qCd').textContent=now<qReady?Math.ceil((qReady-now)/1000)+'s':'';$('eCd').textContent=now<eReady?Math.ceil((eReady-now)/1000)+'s':'';if(socket&&socket.connected&&Math.floor(elapsed*10)%3===0)socket.emit('player-state',{x:player.position.x,z:player.position.z,yaw});}
renderer.render(scene,camera)}
function start(){hero=$('hero').value;sens=+$('sens').value;soundOn=$('sound').checked;hp=configs[hero].hp;updateHUD();$('menu').style.display='none';started=true;paused=false;renderer.domElement.requestPointerLock?.();toast('WILLKOMMEN IN SECTOR 07');audio(550,.2);if(!socket&&window.io){socket=io();socket.on('player-state',p=>{let m=remotePlayers.get(p.id);if(!m){m=new THREE.Mesh(new THREE.CapsuleGeometry(.45,1.1,4,8),mat(0x9b8cff));scene.add(m);remotePlayers.set(p.id,m)}m.position.set(p.x,1,p.z)});socket.on('player-left',id=>{let m=remotePlayers.get(id);if(m){scene.remove(m);remotePlayers.delete(id)}})}}
$('sens').oninput=e=>$('sensOut').textContent=Number(e.target.value).toFixed(1)+'×';
$('start').onclick=()=>{if(!renderer)build();start()};
$('pause').onclick=()=>{paused=true;$('menu').style.display='grid'};
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&started){paused=true;$('menu').style.display='grid'}if(e.code==='KeyQ'&&started)ability('q');if(e.code==='KeyE'&&started)ability('e')});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&started&&!paused){yaw-=e.movementX*.002*sens;pitch-=e.movementY*.002*sens;pitch=THREE.MathUtils.clamp(pitch,-1.35,1.35)}});
document.addEventListener('mousedown',e=>{if(e.button===0&&started&&!paused){if(!document.pointerLockElement)renderer.domElement.requestPointerLock?.();else shoot()}});
document.addEventListener('pointerlockchange',()=>{});
window.addEventListener('resize',()=>{if(camera&&renderer){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}});
$('menu').style.display='grid';
animate();
