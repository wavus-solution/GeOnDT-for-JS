import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);

/**
 * 명령줄에서 지정한 경로를 읽습니다. 생략한 옵션은 호출자가 기본값을 결정합니다.
 *
 * @param {string} name 옵션 이름
 * @returns {string | undefined} 지정한 절대 경로 또는 옵션이 없을 때 undefined
 */
function option(name) {
    const index = args.indexOf(name);
    if (index < 0) return undefined;
    if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error(`${name} 뒤에 경로를 지정하십시오.`);
    return path.resolve(args[index + 1]);
}

try {
    for (let i = 0; i < args.length; i += 2) {
        if (!['--sdk', '--license'].includes(args[i])) throw new Error(`지원하지 않는 옵션입니다: ${args[i]}`);
    }
    const sdk = await fs.realpath(option('--sdk') ?? path.resolve(project, '../../dist'));
    const license = option('--license');
    // 빈 선택 폴더(예: wasm)는 아카이브에 없을 수 있으므로 필수 진입 파일과 타입만 검사합니다.
    for (const name of ['GeOnDT.modules.js', 'GeOnDT.modules.d.ts', 'GeOnDT.internal.js', 'GeOnDT.config.js', 'types']) {
        await fs.access(path.join(sdk, name));
    }
    const staticRoot = path.join(project, 'static');
    const destination = path.join(staticRoot, 'geondt');
    // 기존 고객 설정과 다른 버전의 파일을 섞지 않도록 준비된 제품은 덮어쓰지 않습니다.
    if (await fs.lstat(destination).catch(error => { if (error.code !== 'ENOENT') throw error; })) {
        throw new Error('static/geondt가 이미 있습니다. 설정을 백업하고 해당 폴더를 직접 제거한 뒤 다시 준비하십시오.');
    }
    const staticInfo = await fs.lstat(staticRoot).catch(error => { if (error.code !== 'ENOENT') throw error; });
    if (staticInfo?.isSymbolicLink()) throw new Error('static 폴더는 심볼릭 링크일 수 없습니다.');
    await fs.mkdir(staticRoot, {recursive: true});
    // 기존 --license 옵션으로 명시한 스크립트만 복사합니다. 기존 발급 파일은 덮어쓰지 않습니다.
    if (license) {
        const target = path.join(staticRoot, 'license.js');
        try {
            await fs.copyFile(license, target, fs.constants.COPYFILE_EXCL);
            console.log('라이선스 복사 완료: static/license.js');
        } catch (error) {
            if (error.code !== 'EEXIST' || !(await fs.lstat(target)).isFile()) throw error;
            console.log('기존 static/license.js를 유지했습니다.');
        }
        console.log('스크립트 방식은 index.html의 <head>에 <script src="/license.js"></script>를 넣어 사용하세요.');
    }
    // 배포본의 baseUrl과 licenseUrl을 그대로 유지합니다. 빈 값의 처리는 SDK가 담당합니다.
    await fs.cp(sdk, destination, {recursive: true, filter: async source => {
        if ((await fs.lstat(source)).isSymbolicLink()) throw new Error(`제품 배포본에 심볼릭 링크가 있습니다: ${source}`);
        return true;
    }});
    console.log('제품 준비 완료: static/geondt');
    console.log('localhost에서는 SDK에 내장된 개발용 라이선스로 실행할 수 있습니다.');
} catch (error) {
    console.error(`시작 예제 준비 실패: ${error.message}`);
    console.error('제품 경로: npm run setup -- --sdk <dist 경로> [--license <라이선스 경로>]');
    process.exitCode = 1;
}
