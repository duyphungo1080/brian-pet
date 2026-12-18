import * as THREE from 'three';
import { createBrianPet } from './brianModel.js';

const canvas = document.getElementById('stage');

const renderer = new THREE.WebGLRenderer({
  canvas,
  alpha: true,
  antialias: true,
  premultipliedAlpha: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 50);
camera.position.set(0, 1.15, 6.8);
camera.lookAt(0, 0.6, 0.1);

scene.add(new THREE.HemisphereLight(0xfff5e6, 0x7086a8, 1.4));

const keyLight = new THREE.DirectionalLight(0xfff1dd, 2.2);
keyLight.position.set(3, 5, 4);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xa8ccff, 1.4);
rimLight.position.set(-4, 2.5, -3.5);
scene.add(rimLight);

const fillLight = new THREE.PointLight(0xffc9a8, 0.9, 12);
fillLight.position.set(-2.5, 1.5, 3.5);
scene.add(fillLight);

const pet = createBrianPet();
const { head, leftArm, rightArm, tail, mouse } = pet.parts;
scene.add(pet.root);
scene.updateMatrixWorld(true);

const baseY = pet.root.position.y;
const mouseBase = mouse.position.clone();

const inputState = {
  lastKey: -Infinity,
  lastMouse: -Infinity,
  lastInput: performance.now() / 1000,
  look: { x: 0, y: 0 },
  direction: { x: 0, y: 0 },
  directionTarget: { x: 0, y: 0 },
  mouseDown: false,
  pressPulse: 0,
  leftPulse: 0,
  rightPulse: 0,
  nextHand: 0,
};

if (window.petAPI?.onInput) {
  window.petAPI.onInput((event) => {
    const now = performance.now() / 1000;

    if (event.kind === 'key') {
      inputState.lastKey = now;
      inputState.lastInput = now;

      if (now - inputState.lastMouse < 1) {
        inputState.leftPulse = 1;
      } else {
        if (inputState.nextHand === 0) inputState.leftPulse = 1;
        else inputState.rightPulse = 1;
        inputState.nextHand ^= 1;
      }
      return;
    }

    inputState.lastMouse = now;
    inputState.lastInput = now;
    inputState.look.x = THREE.MathUtils.clamp((event.x - 0.5) * 2, -1, 1);
    inputState.look.y = THREE.MathUtils.clamp((event.y - 0.5) * 2, -1, 1);
    inputState.directionTarget.x = THREE.MathUtils.clamp(event.dx / 40, -1, 1);
    inputState.directionTarget.y = THREE.MathUtils.clamp(event.dy / 30, -1, 1);
    inputState.mouseDown = event.down && event.button === 1;
    if (event.down && event.button === 1) inputState.pressPulse = 1;
  });
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {}
  window.petAPI?.startDrag();
});

canvas.addEventListener('pointerup', (event) => {
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  window.petAPI?.endDrag();
});

canvas.addEventListener('pointercancel', () => window.petAPI?.endDrag());

window.addEventListener('contextmenu', (event) => {
  event.preventDefault();
  window.petAPI?.openMenu();
});

window.addEventListener('resize', () => {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
});

let lastTime = 0;
let elapsed = 0;
let tailTime = 0;
let tailSpeed = 2.2;
let tailAmplitude = 0.08;

function animate(now) {
  requestAnimationFrame(animate);

  const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
  lastTime = now;
  elapsed += delta;

  const time = now / 1000;
  const keyboardActive = time - inputState.lastKey < 1;
  const mouseActive = time - inputState.lastMouse < 1;
  const idle = time - inputState.lastInput >= 5;
  const keyboardOnly = keyboardActive && !mouseActive;
  const mouseOnly = mouseActive && !keyboardActive;
  const both = keyboardActive && mouseActive;
  const typing = keyboardOnly || both;

  inputState.leftPulse *= Math.exp(-delta * 12);
  inputState.rightPulse *= Math.exp(-delta * 12);
  inputState.pressPulse *= Math.exp(-delta * 16);

  inputState.direction.x = THREE.MathUtils.damp(inputState.direction.x, inputState.directionTarget.x, 10, delta);
  inputState.direction.y = THREE.MathUtils.damp(inputState.direction.y, inputState.directionTarget.y, 10, delta);
  inputState.directionTarget.x = THREE.MathUtils.damp(inputState.directionTarget.x, 0, 3, delta);
  inputState.directionTarget.y = THREE.MathUtils.damp(inputState.directionTarget.y, 0, 3, delta);

  const press = Math.max(inputState.mouseDown ? 1 : 0, inputState.pressPulse);

  let leftTargetX = 0;
  let leftTargetY = 0;
  if (typing) {
    leftTargetX = -0.12 + inputState.leftPulse * 0.16;
  }

  let rightTargetX = 0;
  let rightTargetY = 0;
  const rightMouse = mouseOnly || both;

  if (keyboardOnly) {
    rightTargetX = -0.12 + inputState.rightPulse * 0.16;
    rightTargetY = 0.55;
  } else if (rightMouse) {
    rightTargetX = 0.02 + inputState.direction.y * 0.05 + press * 0.11;
    rightTargetY = inputState.direction.x * 0.1;
  }

  leftArm.rotation.x = THREE.MathUtils.damp(leftArm.rotation.x, leftTargetX, 14, delta);
  leftArm.rotation.y = THREE.MathUtils.damp(leftArm.rotation.y, leftTargetY, 12, delta);
  rightArm.rotation.x = THREE.MathUtils.damp(rightArm.rotation.x, rightTargetX, 14, delta);
  rightArm.rotation.y = THREE.MathUtils.damp(rightArm.rotation.y, rightTargetY, 12, delta);

  const mouseTargetX = mouseBase.x + (rightMouse ? inputState.direction.x * 0.03 : 0);
  const mouseTargetY = mouseBase.y - (rightMouse ? press * 0.02 : 0);
  const mouseTargetZ = mouseBase.z + (rightMouse ? inputState.direction.y * 0.025 : 0);
  mouse.position.x = THREE.MathUtils.damp(mouse.position.x, mouseTargetX, 10, delta);
  mouse.position.y = THREE.MathUtils.damp(mouse.position.y, mouseTargetY, 14, delta);
  mouse.position.z = THREE.MathUtils.damp(mouse.position.z, mouseTargetZ, 10, delta);

  let headYaw = 0;
  let headPitch = 0.08;

  if (rightMouse) {
    headYaw = inputState.look.x * 0.3;
    headPitch = inputState.look.y * 0.14;
  } else if (typing) {
    headPitch = 0.26;
  }

  if (idle) {
    headYaw = 0;
    headPitch = 0.12 + Math.sin(elapsed * 1.6) * 0.06;
  }

  head.rotation.y = THREE.MathUtils.damp(head.rotation.y, headYaw, 6, delta);
  head.rotation.x = THREE.MathUtils.damp(head.rotation.x, headPitch, 6, delta);

  tailSpeed = THREE.MathUtils.damp(tailSpeed, idle ? 1.2 : 2.4, 3, delta);
  tailAmplitude = THREE.MathUtils.damp(tailAmplitude, idle ? 0.18 : 0.08, 3, delta);
  tailTime += delta * tailSpeed;
  tail.rotation.y = Math.sin(tailTime) * tailAmplitude;
  tail.rotation.z = Math.sin(tailTime * 1.7) * tailAmplitude * 0.35;

  pet.root.position.y = baseY + Math.sin(elapsed * 1.7) * 0.018;

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
