const BOARD_WIDTH = 440;
const BOARD_HEIGHT = 288;
const PAD_WIDTH = 10;
const PAD_HEIGHT = 8;
const PAD_COLOR = '#d1b771';
const PAD_HOVER_COLOR = '#fae6a4';
const LED_INPUT_X = 112;
const LED_TERMINAL_X = 120;
const LED_TERMINAL_WIDTH = 13;
const LED_TERMINAL_HEIGHT = 7;

/**
 * PCB 기판·부품과 기판 평면을 기준으로 한 배선 도구를 준비합니다.
 *
 * @param {GeOnDTExampleContext} context 공통 런타임 컨텍스트
 * @returns {Promise<function(): void>} 기판 레이어와 배선 도구 정리 함수
 */
export async function setup(context) {
    const app = context.app;
    const THREE = GeOnDT.THREE;
    const center = app.geographicToVector3({x: 126.9395, y: 37.52, z: 0});
    const surfaceZ = center.z + 3;
    const wireZ = surfaceZ + 1.8;
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -wireZ);
    const raycaster = new THREE.Raycaster();
    const cursor = new THREE.Vector2();
    const boardLayer = new GeOnDT.vector.U3dVectorLayer({name: 'flow-pcb-board'});
    const hoveredPads = new WeakSet();
    const leds = [];

    function addBox(layer, position, name, width, height, depth, color) {
        const box = new GeOnDT.geom.U3dBox({name, width, height, depth, color, opacity: 1, showLabel: false});
        // 월드 정점을 직접 주어 기판 치수와 클릭 평면이 같은 좌표계를 사용하게 합니다.
        box.setVertex([position]);
        layer.addGeometry(box);
        return box;
    }

    function placeBox(name, x, y, z, width, height, depth, color) {
        return addBox(boardLayer, new THREE.Vector3(center.x + x, center.y + y, surfaceZ + z),
            name, width, height, depth, color);
    }

    function addMountingMark(x, y) {
        for (const [name, radius, color, z] of [
            ['장착부 테두리', 7.5, '#657a58', 0.25],
            ['장착부 중심', 4.5, '#132921', 0.35]
        ]) {
            const mark = new GeOnDT.geom.U3dCircle({name, radius, color, opacity: 1, segments: 20, showLabel: false});
            mark.setVertex([new THREE.Vector3(center.x + x, center.y + y, surfaceZ + z)]);
            boardLayer.addGeometry(mark);
        }
    }

    function populateBoard() {
        placeBox('PCB 기판', 0, 0, -3, BOARD_WIDTH, BOARD_HEIGHT, 6, '#205c48');
        for (const y of [-BOARD_HEIGHT / 2 + 6, BOARD_HEIGHT / 2 - 6]) {
            placeBox('기판 가로 테두리', 0, y, 0.1, BOARD_WIDTH - 12, 1, 0.2, '#77a385');
        }
        for (const x of [-BOARD_WIDTH / 2 + 6, BOARD_WIDTH / 2 - 6]) {
            placeBox('기판 세로 테두리', x, 0, 0.1, 1, BOARD_HEIGHT - 12, 0.2, '#77a385');
        }
        for (let x = -160; x <= 160; x += 40) {
            placeBox('기판 세로 격자', x, 0, 0.05, 0.5, 224, 0.1, '#2a6853');
        }
        for (let y = -100; y <= 100; y += 40) {
            placeBox('기판 가로 격자', 0, y, 0.05, 360, 0.5, 0.1, '#2a6853');
        }
        for (const x of [-202, 202]) {
            for (const y of [-126, 126]) addMountingMark(x, y);
        }

        placeBox('전원 모듈', -156, 0, 5, 76, 68, 10, '#243335');
        placeBox('전원 모듈 덮개', -156, 0, 10.6, 66, 58, 1.2, '#35484a');
        placeBox('전원 단자', -117, 0, 1.2, 11, 9, 2.4, '#a88e52');
        placeBox('전원 표시', -176, 19, 11.35, 17, 3, 0.3, '#c7d3c9');

        for (let pin = -3; pin <= 3; pin++) {
            placeBox('칩 위쪽 핀', -20 + pin * 11, 57, 0.75, 4, 12, 1.5, '#aead8a');
            placeBox('칩 아래쪽 핀', -20 + pin * 11, -9, 0.75, 4, 12, 1.5, '#aead8a');
        }
        placeBox('중앙 칩', -20, 24, 3.8, 96, 58, 7.6, '#222c2e');
        placeBox('칩 윗면', -20, 24, 8, 87, 49, 0.8, '#394548');
        placeBox('칩 방향 표시', -54, 41, 8.6, 5, 5, 0.4, '#a9baa9');

        for (const [y, off, on] of [[68, '#37584a', '#83f17a'], [-68, '#605345', '#ffba55']]) {
            placeBox('LED 단자', LED_TERMINAL_X, y, 0.8, LED_TERMINAL_WIDTH, LED_TERMINAL_HEIGHT, 1.6, '#a88e52');
            placeBox('LED 바닥', 145, y, 2.5, 46, 28, 5, '#283638');
            const light = placeBox('LED 렌즈', 145, y, 7.5, 35, 19, 5, off);
            leds.push({y, light, off, on, active: false});
        }
    }

    const board = {
        point(x, y) {
            return new THREE.Vector3(center.x + x, center.y + y, wireZ);
        },
        contains(point) {
            return Math.abs(point.x - center.x) <= BOARD_WIDTH / 2
                && Math.abs(point.y - center.y) <= BOARD_HEIGHT / 2;
        },
        pick(event) {
            const camera = app.getCamera();
            if (!camera || !Number.isFinite(event?.normalizedX) || !Number.isFinite(event?.normalizedY)) return null;
            camera.updateMatrixWorld();
            cursor.set(event.normalizedX, event.normalizedY);
            raycaster.setFromCamera(cursor, camera);
            const point = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
            return point && this.contains(point) ? point : null;
        },
        addPad(layer, point, name) {
            const thickness = 1.2;
            const pad = new GeOnDT.geom.U3dAdaptedGeometry({
                name, radius: 5, buffer: 2, color: PAD_COLOR, opacity: 1, showLabel: false
            });
            const sphereGeometry = pad.getGeometry();
            pad.setGeometry(new THREE.BoxGeometry(PAD_WIDTH, PAD_HEIGHT, thickness));
            // 교체 전 구 형상은 호출자가 해제해야 합니다.
            sphereGeometry?.dispose();
            pad.setWorldPosition({x: point.x, y: point.y, z: surfaceZ + thickness / 2});
            layer.addGeometry(pad);
            pad.updateMatrixWorld(true);
            return pad;
        },
        setPadHovered(pad, hovered) {
            if (hoveredPads.has(pad) === hovered) return;
            if (hovered) hoveredPads.add(pad);
            else hoveredPads.delete(pad);
            pad.setColor(hovered ? PAD_HOVER_COLOR : PAD_COLOR);
            app.drawWork(20);
        },
        ledInputPoint(index) {
            return this.point(LED_INPUT_X, leds[index].y);
        },
        findLedInput(point, onPad) {
            // 패드에 스냅된 전선은 패드의 가장자리가 고정 단자에 닿아도 연결된 것으로 처리합니다.
            const maxXOffset = (LED_TERMINAL_WIDTH + (onPad ? PAD_WIDTH : 0)) / 2;
            const maxYOffset = (LED_TERMINAL_HEIGHT + (onPad ? PAD_HEIGHT : 0)) / 2;
            if (Math.abs(point.x - center.x - LED_TERMINAL_X) > maxXOffset) return -1;
            const y = point.y - center.y;
            return leds.findIndex(led => Math.abs(led.y - y) <= maxYOffset);
        },
        setLed(index, active) {
            const led = leds[index];
            if (!led || led.active === active) return;
            led.active = active;
            led.light.setColor(active ? led.on : led.off);
            app.drawWork(20);
        }
    };

    if (!app.addLayer(boardLayer)) throw new Error('PCB 기판 레이어를 등록할 수 없습니다.');
    try {
        await boardLayer.ready;
        populateBoard();
        boardLayer.show(true);
        app.flowObjectBoard = board;
        app.drawWork(20);
    } catch (error) {
        app.removeLayer(boardLayer);
        throw error;
    }
    return () => {
        if (app.flowObjectBoard === board) delete app.flowObjectBoard;
        app.removeLayer(boardLayer);
    };
}
