import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three-stdlib';
import { RenderPass } from 'three-stdlib';
import { UnrealBloomPass } from 'three-stdlib';

class SolarSystem3D {
    constructor() {
        this.isRunning = true;
        this.speed = 1;
        this.zoom = 1;
        this.planets = [];
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.sunLight = null;
        this.composer = null;
        this.bloomPass = null;
        this.ambientLight = null;
        this.directionalLight = null;

        this.init();
        this.animate();
    }

    init() {
        // Scene setup
        this.setupScene();
        this.setupRenderer();
        this.setupCamera();
        this.setupLights();

        // Create celestial bodies
        this.createSun();
        this.createPlanets();

        // Setup controls and UI
        this.setupControls();
        this.createLegend();

        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize());
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x000011);
    }

    setupRenderer() {
        const container = document.getElementById('threeContainer');
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        container.appendChild(this.renderer.domElement);
    }

    setupCamera() {
        const aspect = window.innerWidth / window.innerHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.set(0, 200, 200);
        this.camera.lookAt(0, 0, 0);
        
        // Setup OrbitControls for interactive camera manipulation
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.screenSpacePanning = false;
        this.controls.minDistance = 50;
        this.controls.maxDistance = 500;
        this.controls.maxPolarAngle = Math.PI / 2;
        
        // Control settings
        this.controls.enableRotate = true;
        this.controls.enableZoom = true;
        this.controls.enablePan = true;
        this.controls.panSpeed = 1.0;
        this.controls.zoomSpeed = 1.2;
        this.controls.rotateSpeed = 1.0;
    }

    setupLights() {
        // Enhanced ambient light for better overall illumination
        this.ambientLight = new THREE.AmbientLight(0x404040, 0.15);
        this.scene.add(this.ambientLight);

        // Main sun light with enhanced shadows
        this.sunLight = new THREE.PointLight(0xffd700, 2.0, 800);
        this.sunLight.position.set(0, 0, 0);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 2048;
        this.sunLight.shadow.mapSize.height = 2048;
        this.sunLight.shadow.camera.near = 0.1;
        this.sunLight.shadow.camera.far = 500;
        this.sunLight.shadow.camera.fov = 90;
        this.scene.add(this.sunLight);

        // Directional light for sun rays effect
        this.directionalLight = new THREE.DirectionalLight(0xffeb3b, 0.8);
        this.directionalLight.position.set(50, 50, 50);
        this.directionalLight.castShadow = true;
        this.directionalLight.shadow.mapSize.width = 2048;
        this.directionalLight.shadow.mapSize.height = 2048;
        this.directionalLight.shadow.camera.left = -100;
        this.directionalLight.shadow.camera.right = 100;
        this.directionalLight.shadow.camera.top = 100;
        this.directionalLight.shadow.camera.bottom = -100;
        this.scene.add(this.directionalLight);

        // Add subtle rim lighting for planets
        this.rimLight = new THREE.DirectionalLight(0xffffff, 0.1);
        this.rimLight.position.set(-100, 0, -100);
        this.scene.add(this.rimLight);
    }

    createSun() {
        const sunGeometry = new THREE.SphereGeometry(25, 32, 32);
        
        // Enhanced sun material with better emissive properties
        const sunMaterial = new THREE.MeshPhongMaterial({
            emissive: 0xffff00,
            emissiveIntensity: 1.2,
            color: 0xffeb3b,
            shininess: 10
        });

        const sun = new THREE.Mesh(sunGeometry, sunMaterial);
        sun.position.set(0, 0, 0);
        this.scene.add(sun);

        // Add sun glow effect with multiple layers
        const glowGeometry = new THREE.SphereGeometry(30, 32, 32);
        const glowMaterial = new THREE.MeshBasicMaterial({
            color: 0xff9800,
            transparent: true,
            opacity: 0.4,
            side: THREE.BackSide
        });
        const glow = new THREE.Mesh(glowGeometry, glowMaterial);
        this.scene.add(glow);

        // Add outer glow halo
        const haloGeometry = new THREE.SphereGeometry(35, 32, 32);
        const haloMaterial = new THREE.MeshBasicMaterial({
            color: 0xff4500,
            transparent: true,
            opacity: 0.2,
            side: THREE.BackSide
        });
        const halo = new THREE.Mesh(haloGeometry, haloMaterial);
        this.scene.add(halo);

        // Mark sun as emissive for bloom effect
        sun.userData = { emissive: true };

        return { sun, glow, halo };
    }

    createPlanets() {
        const planetData = [
            { name: 'Mercúrio', class: 'mercury', distance: 60, period: 10, size: 4, color: '#8c7853' },
            { name: 'Vênus', class: 'venus', distance: 90, period: 20, size: 6, color: '#ffc649' },
            { name: 'Terra', class: 'earth', distance: 120, period: 30, size: 6.5, color: '#6b93d6' },
            { name: 'Marte', class: 'mars', distance: 150, period: 40, size: 5, color: '#c1440e' },
            { name: 'Júpiter', class: 'jupiter', distance: 220, period: 60, size: 14, color: '#d8ca9d' },
            { name: 'Saturno', class: 'saturn', distance: 280, period: 80, size: 12, color: '#fad5a5' },
            { name: 'Urano', class: 'uranus', distance: 340, period: 100, size: 9, color: '#4fd0e3' },
            { name: 'Netuno', class: 'neptune', distance: 380, period: 120, size: 8.5, color: '#4b70dd' }
        ];

        planetData.forEach((planetData) => {
            this.createPlanet(planetData);
        });
    }

    createPlanet(planetData) {
        // Create planet sphere geometry
        const geometry = new THREE.SphereGeometry(planetData.size, 16, 16);

        // Create material with planet color
        const material = new THREE.MeshPhongMaterial({
            color: new THREE.Color(planetData.color),
            shininess: 30
        });

        // Create planet mesh
        const planetMesh = new THREE.Mesh(geometry, material);
        planetMesh.castShadow = true;
        planetMesh.receiveShadow = true;

        // Add atomosphere for Earth-like planets
        if (planetData.class === 'earth') {
            const atmosphereGeometry = new THREE.SphereGeometry(planetData.size + 0.5, 16, 16);
            const atmosphereMaterial = new THREE.MeshBasicMaterial({
                color: 0x6b93d6,
                transparent: true,
                opacity: 0.1
            });
            const atmosphere = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial);
            this.scene.add(atmosphere);
            planetMesh.atmosphere = atmosphere;
        }

        // Add rings for Saturn
        if (planetData.class === 'saturn') {
            const ringGeometry = new THREE.RingGeometry(planetData.size * 1.5, planetData.size * 2, 32);
            const ringMaterial = new THREE.MeshBasicMaterial({
                color: 0xd4ae7e,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.6
            });
            const rings = new THREE.Mesh(ringGeometry, ringMaterial);
            rings.rotation.x = Math.PI / 2;
            this.scene.add(rings);
            planetMesh.rings = rings;
        }

        this.scene.add(planetMesh);

        // Create orbit visualization (optional)
        const orbitGeometry = new THREE.RingGeometry(planetData.distance - 0.5, planetData.distance + 0.5, 64);
        const orbitMaterial = new THREE.MeshBasicMaterial({
            color: 0x444444,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
        const orbitMesh = new THREE.Mesh(orbitGeometry, orbitMaterial);
        orbitMesh.rotation.x = Math.PI / 2;
        this.scene.add(orbitMesh);

        // Planet object with orbital data
        const planetObj = {
            mesh: planetMesh,
            orbit: orbitMesh,
            angle: Math.random() * Math.PI * 2,
            distance: planetData.distance,
            period: planetData.period,
            speed: (Math.PI * 2) / planetData.period,
            data: planetData
        };

        this.planets.push(planetObj);
    }

    updatePlanetPositions() {
        this.planets.forEach(planet => {
            if (this.isRunning) {
                // Update orbital angle
                planet.angle += planet.speed * this.speed * 0.01;
                if (planet.angle >= Math.PI * 2) planet.angle -= Math.PI * 2;
            }

            // Calculate new position
            const x = Math.cos(planet.angle) * planet.distance;
            const z = Math.sin(planet.angle) * planet.distance;

            planet.mesh.position.set(x, 0, z);

            // Update atmosphere if exists
            if (planet.mesh.atmosphere) {
                planet.mesh.atmosphere.position.copy(planet.mesh.position);
            }

            // Update rings if exist
            if (planet.mesh.rings) {
                planet.mesh.rings.position.copy(planet.mesh.position);
            }
        });
    }

    setupControls() {
        const playPauseBtn = document.getElementById('playPause');
        const resetBtn = document.getElementById('reset');
        const speedSlider = document.getElementById('speed');
        const speedValue = document.getElementById('speedValue');
        const zoomSlider = document.getElementById('zoom');
        const zoomValue = document.getElementById('zoomValue');

        // Camera view controls
        const topViewBtn = document.getElementById('topView');
        const sideViewBtn = document.getElementById('sideView');
        const freeViewBtn = document.getElementById('freeView');
        const resetViewBtn = document.getElementById('resetView');

        // Basic controls
        playPauseBtn.addEventListener('click', () => {
            this.isRunning = !this.isRunning;
            playPauseBtn.textContent = this.isRunning ? 'Pausar' : 'Play';
            playPauseBtn.className = this.isRunning ? 'pause' : '';
        });

        resetBtn.addEventListener('click', () => {
            this.planets.forEach(planet => {
                planet.angle = Math.random() * Math.PI * 2;
            });
        });

        speedSlider.addEventListener('input', (e) => {
            this.speed = parseFloat(e.target.value);
            speedValue.textContent = this.speed.toFixed(1) + 'x';
        });

        zoomSlider.addEventListener('input', (e) => {
            this.zoom = parseFloat(e.target.value);
            zoomValue.textContent = this.zoom.toFixed(1) + 'x';
            this.camera.zoom = this.zoom;
            this.camera.updateProjectionMatrix();
        });

        // Camera view controls with smooth transitions
        const setCameraPosition = (position, target = [0, 0, 0]) => {
            this.camera.position.set(...position);
            this.camera.lookAt(...target);
            if (this.controls) {
                this.controls.target.set(...target);
                this.controls.update();
            }
        };

        topViewBtn.addEventListener('click', () => {
            setCameraPosition([0, 400, 0], [0, 0, 0]);
        });

        sideViewBtn.addEventListener('click', () => {
            setCameraPosition([400, 0, 0], [0, 0, 0]);
        });

        freeViewBtn.addEventListener('click', () => {
            setCameraPosition([200, 150, 200], [0, 0, 0]);
        });

        resetViewBtn.addEventListener('click', () => {
            setCameraPosition([0, 200, 200], [0, 0, 0]);
        });
    }

    createLegend() {
        const planetInfo = document.getElementById('planetInfo');

        this.planets.forEach(planet => {
            const planetItem = document.createElement('div');
            planetItem.className = 'planet-item';
            planetItem.innerHTML = `
                <div class="planet-color" style="background: ${planet.data.color}"></div>
                <div class="planet-info">
                    <div class="planet-name">${planet.data.name}</div>
                    <div>Distância: ${planet.data.distance}px</div>
                    <div>Período: ${planet.data.period}s</div>
                </div>
            `;
            planetInfo.appendChild(planetItem);
        });
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        // Update planet positions
        this.updatePlanetPositions();

        // Update OrbitControls (damping requires update)
        if (this.controls) {
            this.controls.update();
        }

        // Rotate planets slowly on their own axis
        this.planets.forEach(planet => {
            planet.mesh.rotation.y += 0.01;
            if (planet.mesh.atmosphere) {
                planet.mesh.atmosphere.rotation.y += 0.01;
            }
        });

        // Rotate outer planets slightly slower than inner planets
        this.planets.forEach((planet, index) => {
            const speed = (8 - index) * 0.005;
            planet.mesh.rotation.y += speed;
        });

        // Render scene
        this.renderer.render(this.scene, this.camera);
    }
}

// Initialize the 3D solar system when the page loads
window.addEventListener('load', () => {
    new SolarSystem3D();
});
