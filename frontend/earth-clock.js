
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const canvas = document.getElementById("earth-globe");

if (canvas) {
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 3.35);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const earth = new THREE.Group();
    scene.add(earth);

    scene.add(new THREE.AmbientLight(0xffffff, 1.25));

    const sunlight = new THREE.DirectionalLight(0xffffff, 2.2);
    sunlight.position.set(-3, 2, 4);
    scene.add(sunlight);

    const loader = new THREE.TextureLoader();

    loader.loadAsync("assets/earth/earth-day.jpg").then((dayTexture) => {
        dayTexture.colorSpace = THREE.SRGBColorSpace;
        dayTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

        const geometry = new THREE.SphereGeometry(1, 96, 96);

        const material = new THREE.MeshPhongMaterial({
            map: dayTexture,
            color: 0xffffff,
            shininess: 12,
            specular: new THREE.Color(0x244b70)
        });

        const globe = new THREE.Mesh(geometry, material);
        earth.add(globe);

        // India marker: approximately 20.6° N, 78.9° E.
        const lat = 20.6 * Math.PI / 180;
        const lon = 78.9 * Math.PI / 180;
        const markerPosition = new THREE.Vector3(
            Math.cos(lat) * Math.sin(lon),
            Math.sin(lat),
            -Math.cos(lat) * Math.cos(lon)
        ).multiplyScalar(1.012);

        const marker = new THREE.Mesh(
            new THREE.SphereGeometry(0.018, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0x8fffd0 })
        );
        marker.position.copy(markerPosition);
        earth.add(marker);

        const atmosphere = new THREE.Mesh(
            new THREE.SphereGeometry(1.045, 64, 64),
            new THREE.MeshBasicMaterial({
                color: 0x55baff,
                transparent: true,
                opacity: 0.10,
                side: THREE.BackSide
            })
        );
        earth.add(atmosphere);

        // Start with India facing the camera.
        const indiaLongitude = 78.9 * Math.PI / 180;
        earth.rotation.y = -(Math.PI / 2 + indiaLongitude);

        // Continue rotating smoothly from the India starting position.


        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function animate() {
            requestAnimationFrame(animate);

            if (!reducedMotion) {
                earth.rotation.y -= 0.00018;
            }

            renderer.render(scene, camera);
        }

        animate();
    }).catch(error => {
        console.error("Earth globe could not load:", error);
        canvas.parentElement.classList.add("earth-load-error");
    });

    function resizeGlobe() {
        const width = canvas.clientWidth || 220;
        const height = canvas.clientHeight || 220;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }

    new ResizeObserver(resizeGlobe).observe(canvas.parentElement);
    resizeGlobe();
}
