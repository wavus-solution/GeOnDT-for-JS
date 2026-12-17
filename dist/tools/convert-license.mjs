#!/usr/bin/env node
import {readFile, writeFile} from 'node:fs/promises';
import {existsSync, realpathSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

/**
 * 기존 발급기가 출력한 문자열 리터럴만 읽는다. 고객 파일의 복호화 라이브러리나
 * 다른 자바스크립트는 Node에서 실행하지 않는다. 발급 당시의 권한과 만료일은 그대로다.
 * @param {string} source 기존 license.js의 내용
 */
export function convertLicense(source) {
    const fields = new Map();
    const assignments = /^\s*window\.(UNION_API_KEY|UNION_LICENSE|UNION_LICENSE_OFFLINE)\s*=\s*("(?:\\.|[^"\\])*"|true)\s*;?\s*$/gm;
    for (const [, name, literal] of source.matchAll(assignments)) {
        if (fields.has(name)) throw new Error('발급 정보가 중복되었습니다. 원본 license.js를 사용하세요.');
        try {
            fields.set(name, JSON.parse(literal));
        } catch {
            // JSON.parse 오류에는 원본 문자열 일부가 담길 수 있어 발급 값을 콘솔에 노출하지 않는다.
            throw new Error('발급 문자열의 표기 형식을 읽을 수 없습니다. 발급받은 원본 license.js를 사용하세요.');
        }
    }
    const license = fields.get('UNION_LICENSE');
    const key = fields.get('UNION_API_KEY');
    if (fields.get('UNION_LICENSE_OFFLINE') !== true || typeof license !== 'string' || !license || typeof key !== 'string' || !key) {
        throw new Error('오프라인 발급 정보를 읽을 수 없습니다. 기존 발급기의 원본 license.js를 지정하세요.');
    }
    return {version: 1, license, key};
}

if (process.argv[1] && existsSync(process.argv[1]) && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url) {
    try {
        const [source, destination = 'geondt.license.json', ...extra] = process.argv.slice(2);
        if (!source || extra.length) throw new Error('사용법: geondt-license <기존 license.js> [출력할 geondt.license.json]');
        const data = convertLicense(await readFile(source, 'utf8'));
        // 기존 입력이나 운영 중인 발급 파일을 실수로 덮어쓰지 않는다.
        await writeFile(destination, JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
        console.log('GeOnDT 라이선스 변환 완료:', destination);
    } catch (error) {
        console.error(error.code === 'EEXIST' ? '출력 파일이 이미 있습니다. 새 경로를 지정하세요.' : error.message);
        process.exitCode = 1;
    }
}
