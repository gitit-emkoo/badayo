# Error Catalog
| code | http | message            | when                      | client action |
|-----:|-----:|--------------------|---------------------------|---------------|
|1001|400|invalid_profile|입력 누락/형식 오류|입력 수정 후 재시도|
|1002|401|unauthorized|토큰 없음/만료|재로그인|
|2001|404|notice_not_found|잘못된 noticeId|목록 새로고침|
|3001|409|checklist_conflict|중복 생성|기존 읽기|
|9001|500|internal_error|예측 불가 서버 오류|재시도|
응답 포맷: `{ "code": 1001, "message": "invalid_profile", "details": { "field": "region" } }`
