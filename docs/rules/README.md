# Divination Rulebook Corpus

이 폴더는 CLI/RAG 단계에서 참조할 해석 규칙 문서 모음입니다.

핵심 원칙:

- 계산값은 엔진이 만든 재현 가능한 값으로 보관한다.
- 해석값은 전통 체계의 규칙 기반 추론으로 보관한다.
- 외모 cm/mm 수치는 실제 배우자 예측값이 아니라 이미지 생성용 파라미터로 보관한다.
- 리포트는 모든 최종 항목에 근거 엔진, 합의 수준, 입력 품질 한계를 함께 기록한다.

권장 검색 단위:

- `bazi-relationship-rules.md`: 사주/명리 관계, 배우자궁, 오행, 대운/세운.
- `ziwei-relationship-rules.md`: 자미두수 부부궁, 삼방사정, 사화, 대한/유년.
- `astrology-relationship-rules.md`: 서양/베다 점성술 관계 축, 금성/화성, 7하우스, 나밤샤, 다샤.
- `auxiliary-layer-rules.md`: Human Design, Nine Star Ki, 성명학, 수비학 보조 레이어.
- `human-design-layer-rules.md`: Human Design 입력 의존성, BodyGraph 정식 계산 전제, 관계 필드.
- `nine-star-ki-layer-rules.md`: 구성기학 본명성/월명성/방위/오행 보조 규칙.
- `nameology-numerology-rules.md`: 한자 성명학, 한글 fallback, 수비학 보조 규칙.
- `engine-consensus-and-weighting.md`: 엔진 가중치, 공유 기원 감점, 합의/충돌 행렬.
- `appearance-parameter-mapping.md`: 상징 신호를 얼굴/신체/스타일 파라미터로 변환하는 규칙.
- `pipeline-contract.md`: 결과 폴더, JSON 폴더, 리포트 폴더, 안전 문구 계약.
