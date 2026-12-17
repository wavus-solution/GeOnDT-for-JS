# GSunAmountShader 명세

> 상태: 구현 관찰 초안

## 1. 개요

### 1.1 목적과 의미

각 화면 픽셀의 표면과 분석 지점 사이의 거리·법선 조건으로 일조량을 가중 평균하고 사용자 색상표를 원본 화면에 합성한다.

### 1.2 책임 범위

표출 uniform·셰이더 문자열, 위치 표본의 유효성 판정과 카메라 상대 거리 계산, 분석 자료 순회, 색상 구간 보간과 최종 혼합을 담당한다.

### 1.3 주요 동작 방식

원본 색상·노멀·위치 텍스처를 읽고 유효 표면에만 분석 자료를 적용한다. 시간별 차폐 판정과 일조 시간 누적은 CPU 분석 결과를 사용한다.

### 1.4 주요 사용처와 연계 대상

SunAmountPass가 셰이더 정의와 복제한 uniform을 사용한다. UAnalySun이 지점별 high·low 좌표와 amount, 법선 및 사용자 스타일 텍스처를 공급한다.

## 2. 요구사항과 품질 기준

```spec
거리를 구하기 전에 카메라 상대 표면을 큰 절대 월드 좌표로 합치지 않는다. 분석 지점도 같은 카메라 기준으로 변환한 뒤 차이를 구하여 가까운 표면의 소수점 정밀도를 보존한다.
일조 시간·노멀 임계값·반경·가중치·색상표·최종 혼합 기준은 유지한다.
```

## 3. 정규 자연어 수도코드

```spec
GSunAmountShader 객체 정의
    name: string = GSunAmountShader
    defines.NORMAL_MATCH_RATE: string = 0.8
    uniforms.tDiffuse, uniforms.tNormal, uniforms.tPosition: object
        초기 value는 null이다.
    uniforms.minBounds, uniforms.maxBounds: object
        초기 value는 null이며 현재 거리·색상 계산에서는 사용하지 않는다.
    uniforms.positionOrigin, uniforms.positionOriginLow: object
        초기 value는 xyz가 0인 객체다. 패스가 카메라의 float32 high 위치와 잔여 low를 전달한다.
    uniforms.sunAmountData, uniforms.userStyleData: object
        초기 value는 null이다.
    uniforms.sunCount, uniforms.styleCount, uniforms.radius: object
        초기 value는 0이다.
    uniforms.softness: object
        초기 value는 0.12다.
    uniforms.fadePow: object
        초기 value는 1.6이다.

    vertexShader: string
        동작: uv를 varying vUv로 전달하고 projectionMatrix·modelViewMatrix를 적용한 위치를 gl_Position에 기록한다.

    fragmentShader: string
        동작:
            노멀 임계값이 외부에서 정의되지 않았으면 0.8을 사용한다.
            tDiffuse의 원본 RGBA와 tNormal의 RGB를 읽고 tPosition의 LOD 0 표본을 읽는다.
            위치 표본 alpha가 0.5 미만이면 원본 색상을 출력한 뒤 반환한다.
            표본 RGB는 카메라 상대 표면 좌표로 유지한다.
            styleCount와 16 중 작은 개수만큼 userStyleData의 (i, 0) texel을 vec4 styleCache[16]에 저장한다.
            가중 일조량 합과 가중치 합을 0으로 초기화하고 0부터 sunCount 미만을 순회한다.
                각 지점의 첫 층에서 high xyz·amount, 둘째 층에서 low xyz, 셋째 층에서 normal xyz를 texelFetch로 읽는다.
                지점 high에서 카메라 high를, 지점 low에서 카메라 low를 각각 빼고 두 차이를 더해 카메라 상대 분석 지점을 만든다.
                카메라 상대 표면 좌표에서 상대 분석 지점을 빼서 거리 벡터를 만든다.
                거리 벡터의 길이가 radius를 초과하면 건너뛴다.
                정규화한 지점·표면 노멀의 내적이 NORMAL_MATCH_RATE 이하이면 건너뛴다.
                1 - clamp(거리 / radius, 0, 1)에 fadePow를 적용한 가중치로 amount와 가중치를 누적한다.
            가중치 합이 양수이면 가중 평균 amount를, 그 밖에는 0을 색상표 값으로 사용한다.
            styleCount가 0 이하이면 자홍색을, 평균 amount가 0 이하이면 첫 스타일 색상을 사용한다.
            나머지는 첫 임계값 이하이면 첫 색상, 마지막 임계값 이상이면 마지막 색상을 사용한다.
                두 끝 사이이면 이진 탐색으로 두 인접 임계값을 찾고 softness를 0부터 0.49로 보정하여 혼합 경계를 구한다.
                경계가 증가하면 smoothstep, 그 밖에는 구간 중간의 step을 사용해 두 색상을 혼합한다. [확인 Q-002]
            clamp(가중치 합, 0, 1) × 0.9로 원본 RGB와 분석 색상을 혼합하고 원본 alpha를 보존해 출력한다.
```

## 4. 공통 처리 기준과 제약

```spec
지점 텍스처는 3개 층의 RGBA 자료이며 저장·표출 모두 지점 순서를 유지한다. 스타일 텍스처의 alpha는 일조량 임계값이다.
분석 지점과 카메라의 high는 원래 값의 float32 반올림값이며 low는 원래 값에서 high를 뺀 잔여값이다. high·low별 차이를 먼저 구한 뒤 상대 좌표로 합산한다.
색상표의 이진 탐색은 임계값 오름차순을 전제로 한다. 표면의 유효성·거리 반경·노멀 조건을 통과한 지점만 색상 합성에 참여한다.
```

> 공개 참조용 발췌본입니다. 비공개 구현 설명과 내부 관리 정보는 생략했습니다.
