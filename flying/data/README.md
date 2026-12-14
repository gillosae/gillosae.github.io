# my-flights.json 편집 가이드

## flights (탑승 기록)

```json
{
  "airline": "KE",            // 항공사 id (airlines.json의 id, 보통 IATA 코드; customAirlines면 그 id). 모르면 생략
  "date": "2024-03-01",       // YYYY-MM-DD
  "time": "11:25",            // 출발 시각, 현지 (선택)
  "arrival": "07:00+1",       // 도착 시각, 현지. 다음 날이면 +1 (선택)
  "from": "ICN",              // 출발 공항 IATA 코드
  "to": "NRT",                // 도착 공항 IATA 코드
  "flightNumber": "KE001",    // 편명 (선택)
  "aircraft": "B77W",         // aircraft.json의 code 값 (선택)
  "cabinClass": "economy",    // economy | premium_economy | business | first (선택)
  "fareClass": "Y",           // 탑승권의 클래스 글자나 상품명 (선택)
  "seat": "52J",              // 좌석 (선택)
  "terminal": "2",            // 터미널 (선택)
  "gate": "255",              // 게이트 (선택)
  "boarding": "Zone 2",       // 탑승 존/그룹, 탑승권에 적힌 그대로 (선택)
  "price": 117700,            // 낸 금액 합계, 1인 기준 (선택)
  "currency": "KRW",          // 통화 코드 KRW·USD·EUR·GBP·JPY… (price가 있으면, 기본 KRW)
  "issuedBy": "WHYPAYMOR",    // 발행 점소(항공권을 발권한 곳, 영수증의 구입처) (선택)
  "notes": ""                 // 메모 (선택)
}
```

같은 항공사를 여러 번 탔으면 flights 배열에 항목을 여러 개 추가하면 됩니다. 항공사 카드를 클릭하면 이 기록들이 최신순으로 모여서 보여요. 같은 날 여러 편이면 출발 시각 순, 시각이 없으면 파일에 적은 순서를 따릅니다.

## hiddenAirlines (목록에서 숨기기)

이미 없어졌거나 관심 없는 항공사를 체크리스트에서 숨기고 싶으면 IATA 코드를 추가하세요.

```json
"hiddenAirlines": ["XX", "YY"]
```

## customAirlines (목록에 없는 항공사 추가)

airlines.json에 없는 항공사를 탔다면 여기에 추가한 뒤 flights에서 참조하세요.

```json
{
  "id": "custom-my-airline",
  "name": "My Airline",
  "iata": "",
  "country": "Country Name",
  "flag": "🏳️"
}
```
