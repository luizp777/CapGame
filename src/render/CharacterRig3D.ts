import * as THREE from 'three';
import { RigTextureCache } from '../assets/RigTextures';
import { CaptainAmerica } from '../sim/entities/CaptainAmerica';
import { EnemyKind, HydraEnemy } from '../sim/entities/HydraEnemies';
import { RedSkullBoss } from '../sim/entities/RedSkullBoss';

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  stunRing: THREE.Group;
  shieldMesh?: THREE.Object3D;
  tesseractCube?: THREE.Mesh;
  lugerMesh?: THREE.Mesh;
  eyeMeshes?: THREE.Mesh[];
  materials: THREE.MeshStandardMaterial[];
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function makeStunRing(): THREE.Group {
  const ring = new THREE.Group();
  ring.position.set(0, 1.85, 0);
  ring.visible = false;
  const starGeo = new THREE.OctahedronGeometry(0.08, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28);
    ring.add(s);
  }
  return ring;
}

/**
 * Cria o disco 3D chanfrado do Escudo de Vibranium (usado no braço e em voo).
 */
export function createShieldDisk3D(
  textures: RigTextureCache,
  radius = 0.42
): THREE.Group {
  const group = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    metalness: 0.72,
    roughness: 0.25,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: textures.capShieldTex,
    metalness: 0.65,
    roughness: 0.28,
  });

  const diskGeo = new THREE.CylinderGeometry(radius, radius * 0.92, 0.08, 20);
  const disk = new THREE.Mesh(diskGeo, [rimMat, faceMat, rimMat]);
  disk.rotation.x = Math.PI / 2;
  disk.castShadow = true;
  group.add(disk);
  return group;
}

/**
 * Constrói o Rig 3D Low-Poly Articulado do Capitão América.
 */
export function createCaptainRig(textures: RigTextureCache): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const materials: THREE.MeshStandardMaterial[] = [];
  const matBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.85, metalness: 0.08 });
  const matTorso = new THREE.MeshStandardMaterial({ map: textures.capTorsoTex, roughness: 0.82, metalness: 0.08 });
  const matRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.72, metalness: 0.12 });
  const matSkin = new THREE.MeshStandardMaterial({ color: 0xf5cba7, roughness: 0.85, metalness: 0.02 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, metalness: 0.1 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
  materials.push(matBlue, matTorso, matRed, matSkin, matWhite, matDark);

  // Torso atlético (em V)
  const torso = new THREE.Group();
  torso.position.set(0, 0.92, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.6, 0.3), [
    matBlue, matBlue, matBlue, matBlue, matTorso, matBlue,
  ]);
  chest.position.y = 0.02;
  torso.add(chest);
  body.add(torso);

  // Cabeça + Capacete alado + 'A'
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), matSkin);
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.35), matBlue);
  helmet.position.y = 0.09;
  const letterA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), matWhite);
  letterA.position.set(0, 0.1, 0.18);
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.12), matWhite);
  wingL.position.set(-0.19, 0.11, -0.02);
  const wingR = wingL.clone();
  wingR.position.x = 0.19;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.02), matDark);
  eyeL.position.set(-0.07, 0.01, 0.165);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  head.add(face, helmet, letterA, wingL, wingR, eyeL, eyeR);
  body.add(head);

  // Braços
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.16, 0);
  const lUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), matBlue);
  lUpper.position.y = -0.15;
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), matRed);
  lGlove.position.y = -0.4;
  const shieldMesh = createShieldDisk3D(textures, 0.38);
  shieldMesh.position.set(-0.12, -0.3, 0.08);
  shieldMesh.rotation.y = -Math.PI / 2;
  leftArm.add(lUpper, lGlove, shieldMesh);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.16, 0);
  const rUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.18), matBlue);
  rUpper.position.y = -0.15;
  const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), matRed);
  rGlove.position.y = -0.4;
  rightArm.add(rUpper, rGlove);
  body.add(rightArm);

  // Pernas + Botas vermelhas
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.62, 0);
  const lThigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.2), matBlue);
  lThigh.position.y = -0.16;
  const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), matRed);
  lBoot.position.set(0, -0.44, 0.02);
  leftLeg.add(lThigh, lBoot);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.62, 0);
  const rThigh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.2), matBlue);
  rThigh.position.y = -0.16;
  const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), matRed);
  rBoot.position.set(0, -0.44, 0.02);
  rightLeg.add(rThigh, rBoot);
  body.add(rightLeg);

  const stunRing = makeStunRing();
  body.add(stunRing);

  enableShadows(root);
  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    stunRing,
    shieldMesh,
    materials,
  };
}

/**
 * Constrói o Rig 3D Low-Poly Articulado para todas as classes da Hydra.
 */
export function createHydraRig(
  kind: EnemyKind,
  textures: RigTextureCache
): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const scale = kind === 'subboss' ? 1.42 : kind === 'heavy' ? 1.32 : 1.0;
  body.scale.setScalar(scale);

  const materials: THREE.MeshStandardMaterial[] = [];

  const mainColor =
    kind === 'trooper'
      ? 0x3f6212
      : kind === 'gunner'
        ? 0x1e3a8a
        : kind === 'shock'
          ? 0x374151
          : kind === 'heavy'
            ? 0x365314
            : 0x7f1d1d;

  const visorColor =
    kind === 'trooper'
      ? 0xbef264
      : kind === 'gunner'
        ? 0x38bdf8
        : kind === 'shock'
          ? 0xfacc15
          : kind === 'heavy'
            ? 0xef4444
            : 0xfde047;

  const accentColor =
    kind === 'gunner'
      ? 0x38bdf8
      : kind === 'heavy'
        ? 0xf97316
        : kind === 'subboss'
          ? 0x38bdf8
          : 0xeab308;

  const matMain = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: kind === 'shock' || kind === 'subboss' ? 0.45 : 0.8,
    metalness: kind === 'shock' || kind === 'subboss' ? 0.55 : 0.15,
  });
  const matTorso =
    kind === 'trooper'
      ? new THREE.MeshStandardMaterial({ map: textures.hydraTorsoTex, roughness: 0.8 })
      : matMain;
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7, metalness: 0.3 });
  const matAccent = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: new THREE.Color(kind === 'gunner' || kind === 'subboss' ? accentColor : 0x000000),
    emissiveIntensity: kind === 'gunner' || kind === 'subboss' ? 1.6 : 0,
    roughness: 0.4,
    metalness: 0.4,
  });
  const matVisor = new THREE.MeshStandardMaterial({
    color: visorColor,
    emissive: new THREE.Color(visorColor),
    emissiveIntensity: 2.2,
  });
  materials.push(matMain, matDark, matAccent, matVisor);
  if (matTorso !== matMain) materials.push(matTorso);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.9, 0);
  const chestW = kind === 'heavy' || kind === 'subboss' ? 0.66 : 0.52;
  const chest = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.58, 0.32), [
    matMain, matMain, matMain, matMain, matTorso, matMain,
  ]);
  torso.add(chest);

  // Mochila / Tanques traseiros
  if (kind === 'trooper' || kind === 'gunner' || kind === 'subboss') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.38, 0.16),
      kind === 'gunner' ? matAccent : matDark
    );
    pack.position.set(0, 0.04, -0.22);
    torso.add(pack);
  }
  body.add(torso);

  // Cabeça + Capacete + Visor Emissivo
  const head = new THREE.Group();
  head.position.set(0, 1.36, 0);
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), matMain);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.04), matVisor);
  visor.position.set(0, 0.02, 0.17);
  head.add(helm, visor);
  if (kind === 'subboss') {
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.28), matAccent);
    crest.position.set(0, 0.22, 0);
    head.add(crest);
  }
  body.add(head);

  // Braços
  const armX = chestW * 0.5 + 0.11;
  const leftArm = new THREE.Group();
  leftArm.position.set(-armX, 1.14, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), matMain);
  lArmMesh.position.y = -0.22;
  leftArm.add(lArmMesh);

  let shieldMesh: THREE.Object3D | undefined;
  if (kind === 'shock' || kind === 'subboss') {
    const sMat = new THREE.MeshStandardMaterial({
      map: textures.hydraShieldTex,
      metalness: 0.65,
      roughness: 0.3,
    });
    materials.push(sMat);
    const shieldBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.52), sMat);
    shieldBox.position.set(-0.14, -0.2, 0.18);
    shieldMesh = shieldBox;
    leftArm.add(shieldBox);
  }
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(armX, 1.14, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.18), matMain);
  rArmMesh.position.y = -0.22;
  rightArm.add(rArmMesh);

  if (kind === 'gunner') {
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.62), matDark);
    rifle.position.set(0, -0.32, 0.28);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.14), matVisor);
    muzzle.position.set(0, -0.32, 0.6);
    rightArm.add(rifle, muzzle);
  }
  body.add(rightArm);

  // Pernas
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.6, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.22), matDark);
  lLeg.position.y = -0.29;
  leftLeg.add(lLeg);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.6, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.58, 0.22), matDark);
  rLeg.position.y = -0.29;
  rightLeg.add(rLeg);
  body.add(rightLeg);

  const stunRing = makeStunRing();
  body.add(stunRing);

  enableShadows(root);
  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    stunRing,
    shieldMesh,
    materials,
  };
}

/**
 * Constrói o Rig 3D Low-Poly Articulado do Caveira Vermelha.
 */
export function createRedSkullRig(textures: RigTextureCache): CharacterRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(1.24);
  root.add(body);

  const materials: THREE.MeshStandardMaterial[] = [];
  const matSkull = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65, metalness: 0.1 });
  const matCoat = new THREE.MeshStandardMaterial({ map: textures.redSkullCoatTex, roughness: 0.85, metalness: 0.1 });
  const matCoatPlain = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const matGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.25 });
  const matEye = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
  });
  const matTesseract = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 2.8,
  });
  materials.push(matSkull, matCoat, matCoatPlain, matGold, matEye, matTesseract);

  const torso = new THREE.Group();
  torso.position.set(0, 0.9, 0);
  const coatBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), [
    matCoatPlain, matCoatPlain, matCoatPlain, matCoatPlain, matCoat, matCoatPlain,
  ]);
  const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.34), matGold);
  pauldronL.position.set(-0.24, 0.32, 0);
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 0.24;
  torso.add(coatBody, pauldronL, pauldronR);
  body.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.32), matSkull);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.03), matEye);
  eyeL.position.set(-0.07, 0.02, 0.16);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.07;
  head.add(cranium, eyeL, eyeR);
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.16, 0);
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), matCoatPlain);
  lArm.position.y = -0.24;
  const tesseractCube = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), matTesseract);
  tesseractCube.position.set(0, -0.56, 0.08);
  tesseractCube.visible = false;
  leftArm.add(lArm, tesseractCube);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.16, 0);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), matCoatPlain);
  rArm.position.y = -0.24;
  const lugerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.32), matGold);
  lugerMesh.position.set(0, -0.45, 0.18);
  rightArm.add(rArm, lugerMesh);
  body.add(rightArm);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.14, 0.58, 0);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), matCoatPlain);
  lLeg.position.y = -0.28;
  leftLeg.add(lLeg);
  body.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.14, 0.58, 0);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), matCoatPlain);
  rLeg.position.y = -0.28;
  rightLeg.add(rLeg);
  body.add(rightLeg);

  const stunRing = makeStunRing();
  body.add(stunRing);

  enableShadows(root);
  return {
    root,
    body,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    stunRing,
    tesseractCube,
    lugerMesh,
    eyeMeshes: [eyeL, eyeR],
    materials,
  };
}

function resetRigPose(rig: CharacterRig): void {
  rig.body.position.set(0, 0, 0);
  rig.body.rotation.set(0, rig.body.rotation.y, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0);
  rig.rightArm.rotation.set(0, 0, 0);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);
}

/**
 * Anima o Rig 3D do Capitão América baseado em sua FSM.
 */
export function animateCaptainRig(rig: CharacterRig, cap: CaptainAmerica): void {
  resetRigPose(rig);
  rig.body.rotation.y = cap.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  if (rig.shieldMesh) rig.shieldMesh.visible = cap.hasShield;

  const t = cap.animTime;

  switch (cap.fsmState) {
    case 'IDLE':
      rig.body.position.y = Math.sin(t * 3.5) * 0.025;
      rig.leftArm.rotation.x = -0.35;
      rig.rightArm.rotation.x = -0.2 + Math.sin(t * 3.5) * 0.05;
      break;
    case 'WALK': {
      const s = Math.sin(t * 13);
      rig.body.position.y = Math.abs(Math.cos(t * 13)) * 0.06;
      rig.torso.rotation.x = 0.14;
      rig.leftLeg.rotation.x = s * 0.75;
      rig.rightLeg.rotation.x = -s * 0.75;
      rig.leftArm.rotation.x = -s * 0.45 - 0.25;
      rig.rightArm.rotation.x = s * 0.65;
      break;
    }
    case 'JUMP':
      rig.leftLeg.rotation.x = -0.6;
      rig.rightLeg.rotation.x = 0.4;
      rig.leftArm.rotation.x = -0.9;
      rig.rightArm.rotation.x = -0.7;
      break;
    case 'AIR_ATTACK':
      rig.torso.rotation.x = -0.25;
      rig.rightLeg.rotation.x = -1.35; // voadora!
      rig.leftLeg.rotation.x = 0.4;
      break;
    case 'ATTACK_1':
      rig.torso.rotation.y = -0.35;
      rig.rightArm.rotation.x = -1.55; // jab direito
      break;
    case 'ATTACK_2':
      rig.torso.rotation.y = 0.45;
      rig.leftArm.rotation.x = -1.45; // cruzado
      break;
    case 'ATTACK_3':
      rig.torso.rotation.y = 0.55;
      rig.leftArm.rotation.x = -1.6; // golpe de escudo
      rig.leftArm.rotation.z = -0.3;
      break;
    case 'ATTACK_4':
      rig.torso.rotation.x = -0.2;
      rig.rightArm.rotation.x = -2.4; // uppercut!
      break;
    case 'THROW_SHIELD':
      rig.torso.rotation.y = 0.5;
      rig.leftArm.rotation.x = -1.4;
      break;
    case 'GUARD':
    case 'PARRY_FLASH':
      rig.leftArm.rotation.x = -1.25;
      rig.leftArm.rotation.y = 0.7;
      rig.torso.rotation.x = 0.1;
      break;
    case 'SHIELD_BASH':
    case 'CHARGING_STAR':
      rig.torso.rotation.x = 0.35;
      rig.leftArm.rotation.x = -1.5;
      rig.leftArm.rotation.y = 0.4;
      rig.leftLeg.rotation.x = 0.5;
      rig.rightLeg.rotation.x = -0.5;
      break;
    case 'GRAB':
      rig.leftArm.rotation.x = -1.1;
      rig.rightArm.rotation.x = -1.1;
      break;
    case 'HURT':
      rig.torso.rotation.x = -0.35;
      rig.head.rotation.x = -0.3;
      break;
  }
}

/**
 * Anima os Rigs 3D dos inimigos da Hydra baseado em suas FSMs.
 */
export function animateEnemyRig(rig: CharacterRig, enemy: HydraEnemy): void {
  resetRigPose(rig);
  rig.body.rotation.y = enemy.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  rig.stunRing.visible = enemy.fsmState === 'STUNNED';
  if (rig.stunRing.visible) rig.stunRing.rotation.y = enemy.animTime * 6;

  if (rig.shieldMesh) {
    rig.shieldMesh.visible =
      enemy.guardBrokenFrames <= 0 &&
      enemy.fsmState !== 'STUNNED' &&
      enemy.fsmState !== 'DOWNED';
  }

  const t = enemy.animTime;
  switch (enemy.fsmState) {
    case 'APPROACH':
      if (Math.abs(enemy.vx) > 0.1 || Math.abs(enemy.vz) > 0.1) {
        const s = Math.sin(t * 10);
        rig.leftLeg.rotation.x = s * 0.65;
        rig.rightLeg.rotation.x = -s * 0.65;
        rig.leftArm.rotation.x = -s * 0.4;
        rig.rightArm.rotation.x = s * 0.4;
      } else {
        rig.body.position.y = Math.sin(t * 3) * 0.02;
      }
      break;
    case 'WINDUP':
      rig.rightArm.rotation.x = -2.1;
      rig.torso.rotation.x = -0.15;
      break;
    case 'ATTACK':
      rig.rightArm.rotation.x = -1.45;
      rig.torso.rotation.x = 0.2;
      break;
    case 'HURT':
    case 'STUNNED':
      rig.torso.rotation.x = -0.3;
      break;
    case 'AIRBORNE':
    case 'THROWN':
      rig.body.rotation.x = -0.8;
      break;
    case 'DOWNED':
      rig.body.rotation.x = -Math.PI / 2;
      rig.body.position.y = 0.22;
      break;
  }
}

/**
 * Anima o Rig 3D do Caveira Vermelha (Fase 1 Luger vs Fase 2 Tesseract).
 */
export function animateRedSkullRig(rig: CharacterRig, boss: RedSkullBoss): void {
  resetRigPose(rig);
  rig.body.rotation.y = boss.facing === 1 ? Math.PI / 2 : -Math.PI / 2;
  rig.stunRing.visible = boss.fsmState === 'STAGGER';
  if (rig.stunRing.visible) rig.stunRing.rotation.y = boss.animTime * 6;

  const isP2 = boss.phase === 2;
  if (rig.tesseractCube) {
    rig.tesseractCube.visible = isP2;
    rig.tesseractCube.rotation.y = boss.animTime * 3;
    rig.tesseractCube.rotation.x = boss.animTime * 2;
  }
  if (rig.lugerMesh) {
    rig.lugerMesh.visible = !isP2;
  }
  if (rig.eyeMeshes) {
    const eyeMat = rig.eyeMeshes[0].material as THREE.MeshStandardMaterial;
    eyeMat.emissive.setHex(isP2 ? 0x38bdf8 : 0x000000);
    eyeMat.emissiveIntensity = isP2 ? 2.5 : 0;
  }

  const t = boss.animTime;
  switch (boss.fsmState) {
    case 'APPROACH':
      if (Math.abs(boss.vx) > 0.1 || Math.abs(boss.vz) > 0.1) {
        const s = Math.sin(t * 11);
        rig.leftLeg.rotation.x = s * 0.6;
        rig.rightLeg.rotation.x = -s * 0.6;
        rig.leftArm.rotation.x = -s * 0.4;
        rig.rightArm.rotation.x = s * 0.4;
      } else {
        rig.body.position.y = Math.sin(t * 3.5) * 0.03;
      }
      break;
    case 'MELEE_WINDUP':
    case 'LUGER_WINDUP':
      rig.rightArm.rotation.x = -1.4;
      break;
    case 'MELEE_ATTACK':
    case 'LUGER_FIRE':
      rig.rightArm.rotation.x = -1.6;
      rig.torso.rotation.x = 0.15;
      break;
    case 'PHASE_TRANSITION':
    case 'BEAM_CAST':
    case 'ORB_CHARGE':
      rig.leftArm.rotation.x = -2.2;
      rig.rightArm.rotation.x = -1.8;
      rig.body.position.y = 0.15 + Math.sin(t * 12) * 0.05;
      break;
    case 'STAGGER':
    case 'HURT':
      rig.torso.rotation.x = -0.35;
      break;
    case 'AIRBORNE':
      rig.body.rotation.x = -0.8;
      break;
    case 'DOWNED':
      rig.body.rotation.x = -Math.PI / 2;
      rig.body.position.y = 0.25;
      break;
  }
}
