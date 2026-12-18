import * as THREE from 'three';
import { GLTF, BINARY_BASE64 } from './brianModelData.js';

const TYPE_SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const ATTRIBUTE_NAMES = {
    POSITION: 'position',
    NORMAL: 'normal',
    TEXCOORD_0: 'uv',
    TEXCOORD_1: 'uv1',
    COLOR_0: 'color',
};
const COMPONENT_ARRAYS = {
    5120: Int8Array,
    5121: Uint8Array,
    5122: Int16Array,
    5123: Uint16Array,
    5125: Uint32Array,
    5126: Float32Array,
};

const toonGradient = createToonGradient();
const materials = GLTF.materials.map(createMaterial);
const geometryCache = new Map();

let binary = null;

export function createBrianPet() {
    binary = decodeBase64(BINARY_BASE64);

    const sceneRoot = buildNode(GLTF.scenes[GLTF.scene ?? 0].nodes[0]);
    const root = sceneRoot.getObjectByName('petGroup') ?? sceneRoot;

    for (const armName of ['leftArm', 'rightArm']) {
        const arm = root.getObjectByName(armName);
        if (!arm) continue;
        const outlines = [];
        arm.traverse((child) => {
            if (child !== arm && child.name.endsWith('_outline')) outlines.push(child);
        });
        outlines.forEach((outline) => outline.removeFromParent());
    }

    return {
        root,
        parts: {
            head: root.getObjectByName('head'),
            leftArm: root.getObjectByName('leftArm'),
            rightArm: root.getObjectByName('rightArm'),
            tail: root.getObjectByName('tail'),
            mouse: root.getObjectByName('mouse'),
        },
    };
}

function createMaterial(definition) {
    const pbr = definition.pbrMetallicRoughness ?? {};
    const [r, g, b] = pbr.baseColorFactor ?? [1, 1, 1, 1];
    const color = new THREE.Color().setRGB(r, g, b);

    switch (definition.name) {
        case 'outlineMat':
            return new THREE.MeshBasicMaterial({ color, side: THREE.FrontSide });
        case 'eyeMat':
            return new THREE.MeshBasicMaterial({ color });
        case 'glassesFrameMat':
        case 'glassesBridgeMat':
            return new THREE.MeshStandardMaterial({
                color,
                metalness: pbr.metallicFactor ?? 0,
                roughness: pbr.roughnessFactor ?? 0.5,
            });
        default:
            return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient });
    }
}

function buildNode(index) {
    const definition = GLTF.nodes[index];
    let object = null;

    if (definition.mesh !== undefined) {
        const primitives = getPrimitives(definition.mesh);
        if (primitives.length === 1) {
            object = new THREE.Mesh(primitives[0].geometry, primitives[0].material);
        } else {
            object = new THREE.Group();
            for (const primitive of primitives) {
                object.add(new THREE.Mesh(primitive.geometry, primitive.material));
            }
        }
    } else {
        object = new THREE.Group();
    }

    object.name = definition.name ?? '';

    if (definition.matrix) {
        new THREE.Matrix4()
            .fromArray(definition.matrix)
            .decompose(object.position, object.quaternion, object.scale);
    }

    for (const child of definition.children ?? []) {
        object.add(buildNode(child));
    }

    return object;
}

function getPrimitives(meshIndex) {
    if (geometryCache.has(meshIndex)) return geometryCache.get(meshIndex);

    const primitives = GLTF.meshes[meshIndex].primitives.map((primitive) => ({
        geometry: buildGeometry(primitive),
        material: materials[primitive.material],
    }));

    geometryCache.set(meshIndex, primitives);
    return primitives;
}

function buildGeometry(primitive) {
    const geometry = new THREE.BufferGeometry();

    for (const [name, accessorIndex] of Object.entries(primitive.attributes)) {
        const { array, itemSize } = readAccessor(accessorIndex);
        const attributeName = ATTRIBUTE_NAMES[name] ?? name.toLowerCase();
        geometry.setAttribute(attributeName, new THREE.BufferAttribute(array, itemSize));
    }

    if (primitive.indices !== undefined) {
        const { array } = readAccessor(primitive.indices);
        geometry.setIndex(new THREE.BufferAttribute(array, 1));
    }

    geometry.computeBoundingSphere();
    return geometry;
}

function readAccessor(index) {
    const accessor = GLTF.accessors[index];
    const view = GLTF.bufferViews[accessor.bufferView];
    const ArrayType = COMPONENT_ARRAYS[accessor.componentType];
    const itemSize = TYPE_SIZES[accessor.type];
    const elementSize = itemSize * ArrayType.BYTES_PER_ELEMENT;
    const stride = view.byteStride || elementSize;
    const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const array = new ArrayType(accessor.count * itemSize);

    if (stride === elementSize) {
        const bytes = Uint8Array.from(binary.subarray(start, start + accessor.count * elementSize));
        return { array: new ArrayType(bytes.buffer), itemSize };
    }

    const dataView = new DataView(binary.buffer, binary.byteOffset + start);
    for (let i = 0; i < accessor.count; i += 1) {
        for (let j = 0; j < itemSize; j += 1) {
            const offset = i * stride + j * ArrayType.BYTES_PER_ELEMENT;
            array[i * itemSize + j] = readComponent(dataView, offset, accessor.componentType);
        }
    }

    return { array, itemSize };
}

function readComponent(dataView, offset, componentType) {
    switch (componentType) {
        case 5120: return dataView.getInt8(offset);
        case 5121: return dataView.getUint8(offset);
        case 5122: return dataView.getInt16(offset, true);
        case 5123: return dataView.getUint16(offset, true);
        case 5125: return dataView.getUint32(offset, true);
        case 5126: return dataView.getFloat32(offset, true);
        default: throw new Error(`Unsupported component type: ${componentType}`);
    }
}

function decodeBase64(base64) {
    const encoded = atob(base64);
    const bytes = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i += 1) {
        bytes[i] = encoded.charCodeAt(i);
    }
    return bytes;
}

function createToonGradient() {
    const colors = new Uint8Array([140, 210, 255]);
    const texture = new THREE.DataTexture(colors, 3, 1, THREE.RedFormat);
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
}
