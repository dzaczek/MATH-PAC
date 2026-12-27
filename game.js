import {victory} from './finale.js';
let ending=null;
import { createRig } from './camera.js';
import { showAtlas } from './atlas.js';
import { Jewel } from './jewels.js';
let rig, closeAtlas;
const pickups=[];
import {language,localize,t} from './i18n.js';
import { adventureMap, voiceLabel, setupVoice, lesson, announceExit, explain, pronounce, profile, win, quiet, friendIcon, save } from './lessons.js';
let inLesson=false, lastGuide='', guideTime=0;
import { createCourse } from './course.js';
let course, jump=false, collecting=false;
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';


// ==========================================================================
// ⚙️ GŁÓWNA KONFIGURACJA
// ==========================================================================

const ENABLE_BONUSES = false;
const BONUS_TIME_SECONDS = 65;
// Prędkość w jednostkach na sekundę (wcześniej było 0.05 na klatkę, przy 60fps ~3.0)
const PACMAN_SPEED = 7.5;
const IS_MOBILE = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 800;

// 📺 KONFIGURACJA FILMÓW
// ==========================================================================
const BONUS_PLAYLISTS = {
    'pl': [
        "wzb0uolNv5c", // Film 1
        "80KaHCW4E2I", // Film 2
        "Ul-o7mbzCGY", // Film 3
    ],
    'en': ["Xw3-3jQQMBk", "Xw3-3jQQMBk", "Xw3-3jQQMBk"],
    'de': ["JPJC9xKaCEk", "JPJC9xKaCEk", "JPJC9xKaCEk"],
    'fr': ["06m0AXuZcOU", "Iau0CbwSiKE", "K9jKEf3vO8c"]
};

// ==========================================================================
// 🧩 KONFIGURACJA POZIOMÓW (TWOJA NOWA LISTA)
// ==========================================================================
const STAGES = 500;
const saveKey = 'math-pac-stage';
const stageInput = document.getElementById('stage');
try { stageInput.value = localStorage.getItem(saveKey) || 1; } catch {}
function selectedStage() {
    return Math.max(1, Math.min(STAGES, Math.trunc(Number(stageInput.value)) || 1));
}
function previewStage() {
    const n = selectedStage();
    document.getElementById('range').textContent = ((n-1)*10+1)+'–'+n*10;
}
stageInput.addEventListener('input', previewStage);
previewStage();
localize(language,false);
const paintMap=adventureMap(stageInput,previewStage);
document.querySelectorAll('[data-lang]').forEach(button=>{
    button.onclick=()=>{
        localize(button.dataset.lang);
        paintMap();
        voiceLabel();
    };
});
document.getElementById('play').onclick=()=>window.startGame(language);
setupVoice();
document.getElementById('home').onclick=()=>{quiet();location.reload();};

const BASE_CAMERA_POS = { x: 0, y: 14, z: 14 }; // Pozycja wyjściowa

// ==========================================================================
// 🎮 ZMIENNE GLOBALNE
// ==========================================================================

let scene, camera, renderer, font;
let pacman;
let clock; // Zegar do Delta Time
let audioContext = null; // Kontekst audio dla mobile
const numbersOnBoard = [];
const keys = { w: false, a: false, s: false, d: false };

// YOUTUBE & TIMERY
let ytPlayer = null;
let isPlayerReady = false;

let timerRetry = null;
let timerCountdown = null;
let timerEnd = null;

const gameState = {
    active: false,
    bonusActive: false,
    levelIndex: 0,
    objectives: [],
    currentObjIndex: 0,
    lives: 5,
    lang: 'pl',
    hintsEnabled: true,
    currentVideoIndex: 0,
    currentVideoTime: 0,
    cameraZoom: 1.0 // 1.0 = standard, >1 = oddalenie, <1 = przybliżenie
};

const getCurrentTarget = () => gameState.objectives[gameState.currentObjIndex];

// Obsługa zoomowania z zewnątrz (np. pinch gesture)
window.updateGameZoom = (delta) => {
    gameState.cameraZoom = Math.max(0.5, Math.min(2.0, gameState.cameraZoom + delta));
};

// ==========================================================================
// 🛠️ INICJALIZACJA YOUTUBE
// ==========================================================================

function loadYouTubeAPI() {
    window.onYouTubeIframeAPIReady = function() {
        console.log("✅ YouTube API loaded.");
        ytPlayer = new YT.Player('player', {
            height: '100%',
            width: '100%',
            videoId: 'wzb0uolNv5c',
            playerVars: {
                'autoplay': 0, 'controls': 0, 'rel': 0, 'origin': window.location.origin, 'start': 0
            },
            events: {
                'onReady': () => { isPlayerReady = true; },
                'onError': (e) => {
                    console.error("❌ Błąd playera YouTube: " + e.data);
                    if (gameState.bonusActive) endBonus(true);
                }
            }
        });
    };

    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
}

// ==========================================================================
// 🎮 INICJALIZACJA GRY
// ==========================================================================
function init() {
    if(ENABLE_BONUSES) loadYouTubeAPI();

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x202025);

    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    // Ustawiamy pozycję startową
    camera.position.set(BASE_CAMERA_POS.x, BASE_CAMERA_POS.y, BASE_CAMERA_POS.z);
    camera.lookAt(0, 0, 0);

    // Optymalizacja dla mobile: wyłączamy antyaliasing jeśli mobile
    renderer = new THREE.WebGLRenderer({ alpha:true,antialias: !IS_MOBILE });
    
    // Cienie są bardzo kosztowne na mobile - wyłączamy je lub upraszczamy
    renderer.shadowMap.enabled = !IS_MOBILE;
    if(!IS_MOBILE) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    renderer.setSize(window.innerWidth, window.innerHeight);
    // Limit PixelRatio dla wydajności (max 2.0 dla Retina, więcej nie trzeba)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    
    document.body.appendChild(renderer.domElement);

    clock = new THREE.Clock(); // Inicjalizacja zegara

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(8, 12, 8);
    dirLight.castShadow=true;
    const shadowSize=IS_MOBILE?512:1024;
    dirLight.shadow.mapSize.set(shadowSize,shadowSize);
    scene.add(dirLight,dirLight.target);
    Object.assign(dirLight.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.2,far:48});
    dirLight.shadow.camera.updateProjectionMatrix();
    dirLight.shadow.normalBias=.035;
    dirLight.shadow.bias=-.0002;
    dirLight.shadow.radius=3;
    dirLight.intensity=1.65;
    scene.add(new THREE.HemisphereLight(0xfff8ec,0x8097cd,1.08));
    closeAtlas=showAtlas(renderer);
    rig=createRig(renderer,camera,dirLight,window.updateGameZoom);

    window.addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        if (gameState.active) renderer.setSize(innerWidth, innerHeight);
    });
    window.addEventListener('blur', () => {
        for (const key of Object.keys(keys)) keys[key] = false;
        jump = false;
    });
    const loader = new FontLoader();
    
    // Funkcja pomocnicza do pokazania menu
    const showMenu = () => {
        const loadingMsg = document.getElementById('loading-msg');
        if(loadingMsg) loadingMsg.style.display = 'none';
        const langMenu = document.getElementById('lang-menu');
        if(langMenu) langMenu.style.display = 'block';
    };

    // Timeout - jeśli po 10 sekundach się nie załaduje, pokaż menu i tak
    const timeoutId = setTimeout(() => {
        console.warn("⚠️ Timeout ładowania czcionki - pokazuję menu mimo to");
        if (!font) {
            console.warn("⚠️ Gra będzie działać bez czcionki 3D (cyfry mogą nie wyświetlać się poprawnie)");
        }
        showMenu();
    }, 10000);

    loader.load(
        'https://threejs.org/examples/fonts/helvetiker_bold.typeface.json',
        (loadedFont) => {
            font = loadedFont;
            clearTimeout(timeoutId); // Anuluj timeout, bo się załadowało
            showMenu();
        },
        undefined, // onProgress (opcjonalne)
        (error) => {
            // Obsługa błędu ładowania
            console.error("❌ Błąd ładowania czcionki:", error);
            clearTimeout(timeoutId);
            // Pokaż menu mimo błędu - gra może działać bez czcionki (choć cyfry mogą nie wyświetlać się)
            showMenu();
        }
    );

    window.addEventListener('keydown', (e) => {
        if(ending || gameState.bonusActive || inLesson || !gameState.active) return;
        if(e.target instanceof HTMLButtonElement && (e.code==='Enter'||(e.code==='Space' && e.target.matches(':focus-visible')))) return;
        if (e.code === 'Space' && gameState.active) {
            e.preventDefault();
            if (!e.repeat) jump = true;
        }
        if(!e.repeat && ['KeyQ','KeyE'].includes(e.code))rig.turn(e.code==='KeyQ'?-1:1);
        handleInput(e.code, true);
        if (e.code === 'KeyH') {
            gameState.hintsEnabled = !gameState.hintsEnabled;
            highlightTarget();
            showFeedback(gameState.hintsEnabled ? t('hintsOn') : t('hintsOff'), gameState.hintsEnabled ? '#0f0' : '#aaa');
        }
    });

    window.addEventListener('keyup', (e) => {
        handleInput(e.code, false);
    });
}

function handleInput(code, isPressed) {
    if(code==='Space') keys.glide=isPressed;
    if (code === 'KeyW' || code === 'ArrowUp') keys.w = isPressed;
    if (code === 'KeyS' || code === 'ArrowDown') keys.s = isPressed;
    if (code === 'KeyA' || code === 'ArrowLeft') keys.a = isPressed;
    if (code === 'KeyD' || code === 'ArrowRight') keys.d = isPressed;
}

// --- PACMAN ---
class Pacman {
    constructor() {
        this.radius = 0.6;
        this.pivot = new THREE.Group();
        this.pivot.position.y = this.radius + 0.2;
        scene.add(this.pivot);
        this.body = new THREE.Group();
        this.pivot.add(this.body);

        const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcc00, roughness: 0.2, metalness: 0.1 });
        const insideMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
        const innerGeo = new THREE.SphereGeometry(this.radius * 0.95, 32, 32);
        this.innerMesh = new THREE.Mesh(innerGeo, insideMat);
        this.body.add(this.innerMesh);

        const hemisphereGeo = new THREE.SphereGeometry(this.radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2);
        this.topJaw = new THREE.Group();
        this.body.add(this.topJaw);
        const topMesh = new THREE.Mesh(hemisphereGeo, skinMat);
        this.topJaw.add(topMesh);

        this.bottomJaw = new THREE.Group();
        this.body.add(this.bottomJaw);
        const bottomMesh = new THREE.Mesh(hemisphereGeo, skinMat);
        bottomMesh.rotation.x = Math.PI;
        this.bottomJaw.add(bottomMesh);

        const eyeWhiteGeo = new THREE.SphereGeometry(0.12, 16, 16);
        const eyePupilGeo = new THREE.SphereGeometry(0.05, 16, 16);
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 });

        const createEye = (x, y, z) => {
            const eyeGroup = new THREE.Group();
            eyeGroup.position.set(x, y, z);
            const white = new THREE.Mesh(eyeWhiteGeo, whiteMat);
            eyeGroup.add(white);
            const pupil = new THREE.Mesh(eyePupilGeo, blackMat);
            pupil.position.z = 0.1;
            pupil.position.y = 0.02;
            eyeGroup.add(pupil);
            return eyeGroup;
        };

        this.leftEye = createEye(0.25, 0.35, 0.35);
        this.leftEye.lookAt(0, 0.35, 2);
        this.topJaw.add(this.leftEye);
        this.rightEye = createEye(-0.25, 0.35, 0.35);
        this.rightEye.lookAt(0, 0.35, 2);
        this.topJaw.add(this.rightEye);

        this.velocity = { x: 0, z: 0 };
        this.mouthTimer = 0;
        this.idle=0;
        this.reaction=0;
        this.body.traverse(m=>{if(m.isMesh)m.castShadow=true;});
    }

    update(dt) {
        this.velocity.x = 0;
        this.velocity.z = 0;
        
        // Prędkość zależna od Delta Time (dt)
        const moveSpeed = PACMAN_SPEED * dt;

        if (keys.w) this.velocity.z = -moveSpeed;
        if (keys.s) this.velocity.z = moveSpeed;
        if (keys.a) this.velocity.x = -moveSpeed;
        if (keys.d) this.velocity.x = moveSpeed;

        if (this.velocity.x && this.velocity.z) {
            this.velocity.x *= Math.SQRT1_2;
            this.velocity.z *= Math.SQRT1_2;
        }
        const {x,z}=this.velocity;
        const c=Math.round(Math.cos(rig.heading)),s=Math.round(Math.sin(rig.heading));
        this.velocity.x=c*x+s*z;
        this.velocity.z=-s*x+c*z;
        const wasAir=course.airborne;
        collecting = course.move(this.pivot.position, this.velocity, jump, dt, keys.glide);
        jump = false;
        this.squash=wasAir&&!course.airborne?.19:Math.max(0,(this.squash||0)-dt);
        const squash=Math.sin(this.squash/.19*Math.PI);
        this.idle=x||z?0:this.idle+dt;
        const blink=Math.abs(Math.sin(performance.now()*.0012))<.055;
        this.reaction=Math.sign(this.reaction)*Math.max(0,Math.abs(this.reaction)-dt);
        for(const eye of [this.leftEye,this.rightEye]){
            eye.scale.y=blink?.1:this.reaction<0?1.38:this.reaction>0?.68:1;
            eye.children[1].position.x=.04*Math.sin(this.idle*3);
        }
        this.body.scale.set(1+.15*squash,1-.28*squash,1+.15*squash);
        this.body.position.y=-.12*squash+.05*Math.sin(this.idle*3)+.21*Math.sin(Math.max(0,this.reaction)*Math.PI*2);
        this.body.rotation.z=this.reaction<0?.16*Math.sin(this.reaction*28):0;
        if(this.idle>1 && numbersOnBoard.length){
            const dest=numbersOnBoard[0].mesh.position,p=this.pivot.position;
            const face=Math.atan2(dest.x-p.x,dest.z-p.z)+.32*Math.sin(this.idle*2);
            const diff=face-this.body.rotation.y;
            this.body.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*3);
        }

        if (this.velocity.x !== 0 || this.velocity.z !== 0) {
            const angle = Math.atan2(this.velocity.x, this.velocity.z);
            this.body.rotation.y = angle;
            
            // Animacja buzi też powinna zależeć od czasu, nie klatek
            this.mouthTimer += dt * 15; 
            const openAmount = (Math.sin(this.mouthTimer) + 1) * 0.3;
            this.topJaw.rotation.x = -openAmount;
            this.bottomJaw.rotation.x = openAmount;
        } else {
            this.topJaw.rotation.x = this.reaction>0?-.44:-.1;
            this.bottomJaw.rotation.x = 0.1;
        }
    }
}

// --- CYFERKI ---
// --- LOGIKA GRY ---

window.addEventListener('init-game', (e) => {
    if(!font) {
        // Jeśli font nie załadował się, pokaż komunikat błędu
        const overlay = document.getElementById('overlay');
        if(overlay) {
            overlay.innerHTML = `
                <h1 style="color: #f00;">⚠️ ${t('error')}</h1>
                <p style="font-size: 1.5rem; color: #fff;">${t('fontError')}</p>
                <p style="font-size: 1.2rem; color: #aaa;">${t('retryHelp')}</p>
                <button class="btn" onclick="location.reload()">🔄 ${t('retry')}</button>
            `;
            overlay.style.display = 'flex';
        }
        return;
    }
    
    // ODBLOKOWANIE AUDIO NA MOBILE
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume().then(() => {
            console.log("🔊 AudioContext wznowiony!");
        });
    }
    
    closeAtlas();
    gameState.lang = e.detail.lang;
    gameState.lives = 5;
    gameState.levelIndex = 0;
    gameState.currentVideoIndex = 0;
    gameState.currentVideoTime = 0;
    gameState.active = true;
    gameState.hintsEnabled = true;
    gameState.cameraZoom = 1.0; // Reset zoomu przy starcie
    document.getElementById('overlay').style.display = 'none';
    document.getElementById('hud').style.display = 'flex';
    document.querySelectorAll('#tools button,#view-buttons button').forEach(button=>button.addEventListener('pointerdown',e=>e.preventDefault()));
    updateHud();
    if (!pacman) {
        pacman = new Pacman();
        if(profile.hat){
            const color=[0,0x39487e,0xffab22,0xdd4945][profile.hat];
            const cap=new THREE.Mesh(new THREE.CylinderGeometry(.3,.34,.33,16),new THREE.MeshStandardMaterial({color}));
            cap.position.y=.66;
            pacman.body.add(cap);
            const brim=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.06,18),cap.material);
            brim.position.y=.52;
            pacman.body.add(brim);
        }
    }
    else {
        pacman.pivot.position.set(0, pacman.radius + 0.2, 0);
        pacman.pivot.rotation.set(0,0,0);
    }
    startLevel(selectedStage()-1);
    animate();
});

function startLevel(idx) {
    clearBonusTimers();
    gameState.levelIndex = idx;
    if (idx >= STAGES) {
        alert(t('finish'));
        location.reload();
        return;
    }
    course?.dispose();
    pickups.splice(0).forEach(n=>n.dispose());
    rig.reset();
    course = createCourse(scene, idx,friendIcon(),()=>{
        if(!profile.gems.includes(idx))profile.gems.push(idx);
        save();
        showFeedback('💎 '+t('saved'),'#98ffda');
        explain(t('rescuedVoice'));
        guideTime=performance.now()+6200;
        updateHud();
    });
    inLesson=true;
    document.body.classList.add('in-lesson');
    for(const k of Object.keys(keys))keys[k]=false;
    jump=false;
    collecting=false;
    lastGuide='';
    guideTime=0;
    pacman.pivot.position.copy(course.spawn);
    updateCamera(1);
    numbersOnBoard.forEach(n => n.dispose());
    numbersOnBoard.length = 0;
    try { localStorage.setItem(saveKey, String(idx+1)); } catch {}
    gameState.objectives = Array.from({length:10},(_,i)=>idx*10+i+1);
    document.getElementById('world').textContent = course.name;
    gameState.currentObjIndex = 0;
    gameState.objectives.forEach(val => {
        const num = new Jewel(scene,font,val, course.slots[numbersOnBoard.length]);
        numbersOnBoard.push(num);
    });
    highlightTarget();
    updateHud();
    lesson(idx,()=>{
        inLesson=false;
        rig.fly();
        updateHud();
        document.body.classList.remove('in-lesson');
        document.activeElement?.blur();
        lastGuide=course.guide(pacman.pivot.position,true);
        guideTime=performance.now()+4000;
        explain(t('collect',gameState.objectives[0],gameState.objectives.at(-1))+' '+course.instructions);
    });
}

function highlightTarget() {
    const targetVal = getCurrentTarget();
    numbersOnBoard.forEach(n => {
        n.highlight(n.value === targetVal && gameState.hintsEnabled);
    });
    const targetDisp = document.getElementById('target-disp');
    if(targetDisp) targetDisp.style.color = gameState.hintsEnabled ? '#0f0' : '#fff';
}

function checkCollisions() {
    if (inLesson || !gameState.active || gameState.bonusActive) return;
    if (course.exitOpen) {
        if (!course.enterExit(pacman.pivot.position)) return;
        if (ENABLE_BONUSES) return triggerBonus();
        const next=gameState.levelIndex+1;
        if(next<STAGES){
            try {localStorage.setItem(saveKey,String(next+1));} catch {}
        }
        ending=victory(pacman,course.exitPoint,win(gameState.levelIndex),()=>{
            ending=null;
            startLevel(next);
        });
        return;
    }
    for (let i = 0; i < numbersOnBoard.length; i++) {
        const numObj = numbersOnBoard[i];
        // Keep the pickup test independent of the gem's bobbing animation.
        const p=pacman.pivot.position;
        const dist=Math.hypot(p.x-numObj.mesh.position.x,p.z-numObj.mesh.position.z,p.y-(numObj.base-.52));
        if (dist > 1.35) numObj.ignore = false;
        if (dist < 1.1 && !collecting) numObj.ignore = true;
        if (dist < 1.1 && collecting && (!numObj.ignore || numObj.value === getCurrentTarget())) {
            handleCollision(numObj, i);
            break;
        }
    }
}

function handleCollision(numObj, index) {
    if (gameState.bonusActive) return;
    const targetVal = getCurrentTarget();
    if (numObj.value === targetVal) {
        course.advance();
        course.burst(numObj.mesh.position);
        pacman.reaction=.5;
        numObj.life=.31;
        pickups.push(numObj);
        numbersOnBoard.splice(index, 1);
        gameState.currentObjIndex++;

        if (gameState.currentObjIndex >= gameState.objectives.length) {
            announceExit(numObj.value, gameState.lang, t('all')+' '+course.exitHint);
        } else {
            playSound(numObj.value);
            highlightTarget();
        }
    } else {
        pacman.reaction=-.47;
        numObj.ignore = true;
        if(!profile.challenge) {
            const advice=t('nextNum',targetVal);
            showFeedback(advice,'#ffe792');
            explain(advice);
            return;
        }
        playSound('wrong');
        gameState.lives--;
        let errorMsg = "ERROR";
        const isSmall = numObj.value < 10;
        if (gameState.lang === 'pl') errorMsg = isSmall ? "ZŁA CYFRA!" : "ZŁA LICZBA!";
        else if (gameState.lang === 'en') errorMsg = "WRONG NUMBER!";
        else if (gameState.lang === 'de') errorMsg = "FALSCHE ZAHL!";
        else if (gameState.lang === 'fr') errorMsg = isSmall ? "MAUVAIS CHIFFRE!" : "MAUVAIS NUMÉRO!";
        showFeedback(errorMsg, "#f00");
        if (gameState.lives <= 0) gameOver();
    }
    updateHud();
}

// ==========================================================================
// 🎥 DYNAMICZNA KAMERA
// ==========================================================================
function updateCamera(dt) {
    if (!pacman || !camera) return;

    const p = pacman.pivot.position;
    rig.move(p,course,gameState.cameraZoom,dt,keys.a||keys.w||keys.d||keys.s||course.airborne,gameState.hintsEnabled?(course.exitOpen?course.exitPoint:numbersOnBoard[0]?.mesh.position):null);
    const pointer = document.getElementById('direction');
    const guide = course.guide(p,gameState.hintsEnabled);
    const target = course.exitOpen ? course.exitPoint : numbersOnBoard[0]?.mesh.position;
    const hint = document.getElementById('hint');
    hint.textContent = guide;
    if(!inLesson && !window.speechSynthesis?.speaking && gameState.hintsEnabled && guide!==lastGuide && performance.now()>guideTime && numbersOnBoard.length){
        lastGuide=guide;
        guideTime=performance.now()+2300;
        explain(course.describe(guide));
    }
    hint.hidden = !gameState.hintsEnabled;
    pointer.style.color = course.exitOpen ? '#ffdf46' : '#63ff76';
    pointer.hidden = !target || !gameState.hintsEnabled || course.finished;
    if (!pointer.hidden) {
        const pos = target.clone().project(camera);
        if (course.exitOpen) pos.sub(p.clone().project(camera));
        pointer.hidden = course.exitOpen ? p.distanceTo(target)<2 : Math.abs(pos.x)<.88 && Math.abs(pos.y)<.78;
        const angle = Math.atan2(-pos.y*innerHeight,pos.x*innerWidth);
        pointer.style.transform = 'translate(-50%, -50%) rotate('+angle+'rad) translateX(29vmin)';
    }
}

// ==========================================================================
// 📺 LOGIKA BONUSU
// ==========================================================================

function clearBonusTimers() {
    if (timerRetry) clearTimeout(timerRetry);
    if (timerCountdown) clearInterval(timerCountdown);
    if (timerEnd) clearTimeout(timerEnd);
    timerRetry = null;
    timerCountdown = null;
    timerEnd = null;
}

function triggerBonus() {
    if (gameState.bonusActive) {
        if(timerRetry) clearTimeout(timerRetry);
    }
    gameState.bonusActive = true;
    gameState.active = false;

    if (!ytPlayer || !isPlayerReady || typeof ytPlayer.loadVideoById !== 'function') {
        console.warn("⏳ Czekam na YouTube...");
        document.getElementById('bonus-layer').style.display = 'flex';
        document.getElementById('bonus-text').innerText = "ŁADOWANIE BAJKI...";
        timerRetry = setTimeout(triggerBonus, 500);
        return;
    }

    const langPlaylist = BONUS_PLAYLISTS[gameState.lang] || BONUS_PLAYLISTS['en'];
    const safeVideoIndex = gameState.currentVideoIndex % langPlaylist.length;
    const videoId = langPlaylist[safeVideoIndex];

    if (!videoId) {
        endBonus(true);
        return;
    }

    document.getElementById('bonus-layer').style.display = 'flex';
    console.log(`🎬 Film: ${videoId}, Start: ${gameState.currentVideoTime}s`);

    ytPlayer.loadVideoById({
        'videoId': videoId,
        'startSeconds': gameState.currentVideoTime
    });

    let timeLeft = BONUS_TIME_SECONDS;
    const bonusText = document.getElementById('bonus-text');
    bonusText.innerText = `BONUS! (${timeLeft}s)`;

    if (timerCountdown) clearInterval(timerCountdown);
    if (timerEnd) clearTimeout(timerEnd);

    timerCountdown = setInterval(() => {
        timeLeft--;
        bonusText.innerText = `BONUS! (${timeLeft}s)`;
        if(timeLeft <= 0) clearInterval(timerCountdown);
    }, 1000);

    timerEnd = setTimeout(() => {
        endBonus();
    }, BONUS_TIME_SECONDS * 1000);
}

function endBonus(forceNext = false) {
    clearBonusTimers();
    let duration = 0;
    if(ytPlayer && typeof ytPlayer.stopVideo === 'function') {
        try {
            duration = ytPlayer.getDuration();
            ytPlayer.stopVideo();
        } catch(e) { console.error(e); }
    }

    gameState.currentVideoTime += BONUS_TIME_SECONDS;

    if (forceNext || (duration > 0 && gameState.currentVideoTime >= duration)) {
        console.log("🎉 Film zakończony!");
        gameState.currentVideoIndex++;
        gameState.currentVideoTime = 0;
    }

    document.getElementById('bonus-layer').style.display = 'none';
    gameState.bonusActive = false;
    gameState.active = true;
    startLevel(gameState.levelIndex + 1);
}

// --- UTILITIES ---
function playSound(name) {
    pronounce(name,gameState.lang);
}

function showFeedback(text, color = '#fff') {
    const el = document.getElementById('message-area');
    el.innerText = text;
    el.style.color = color;
    el.style.textShadow = `0 0 10px ${color}`;
    el.style.opacity = 1;
    el.style.animation = 'none';
    el.offsetHeight;
    el.style.transition = "opacity 0.5s";
    setTimeout(() => { el.style.opacity = 0; }, 1200);
}

function updateHud() {
    document.getElementById('level-disp').innerText = (gameState.levelIndex + 1)+'/500';
    document.getElementById('progress').value = gameState.currentObjIndex;
    const currentTarget = getCurrentTarget();
    document.getElementById('target-disp').innerText = course?.exitOpen ? t('exit') : currentTarget ?? "-";
    let hearts = "";
    for(let i=0; i<gameState.lives; i++) hearts += "♥";
    document.getElementById('lives-disp').innerText = profile.challenge?hearts:'⭐ '+profile.stars.length+' 💎 '+profile.gems.length;
}

function gameOver() {
    gameState.active = false;
    clearBonusTimers();
    alert(t('over'));
    location.reload();
}

function animate() {
    requestAnimationFrame(animate);

    const raw=clock.getDelta();
    if(ending){ending(raw,renderer,scene,camera);return;}
    if(!inLesson)rig.adapt(raw);
    const dt = Math.max(.0001,Math.min(.04,raw)); // Pobieramy czas od ostatniej klatki w sekundach

    if(gameState.active && !gameState.bonusActive && !inLesson) {
        course.effects(dt);
        if (!course.finished) pacman.update(dt);
        course.follow(pacman.pivot,dt);
        // --- AKTUALIZACJA KAMERY ---
        updateCamera(dt);
    }

    const time = Date.now() * 0.002;
    numbersOnBoard.forEach(n=>n.update(time,camera));
    for(let i=pickups.length-1;i>=0;i--){
        const n=pickups[i];
        n.life-=dt;
        if(n.life<=0){n.dispose();pickups.splice(i,1);continue;}
        n.mesh.position.lerp(pacman.pivot.position,1-Math.exp(-11*dt));
        n.mesh.scale.setScalar(n.life/.31);
        n.mesh.rotation.y+=dt*6;
    }
    checkCollisions();
    renderer.render(scene, camera);
}

init();
