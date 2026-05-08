// Gemini API 설정 정보
// 주의: 클라이언트 사이드(브라우저)에 API 키를 노출하는 것은 보안상 위험할 수 있습니다.
// 실제 서비스 배포 시에는 서버 사이드(Node.js 등)에서 API를 호출하는 것이 권장됩니다.
const CONFIG = {
    GEMINI_API_KEY: "AIzaSyBUVaZ-EcaSHYTfhmUmFrDw-4c2tnqSZmw",
    SYSTEM_PROMPT: "너는 고등학생 전문 상담사야. 사용자의 일기를 읽고, 먼저 느껴지는 감정을 한 단어로 '오늘의 감정: [단어]' 형식으로 표현해줘. 그 다음, 공감과 따뜻한 위로가 담긴 메시지를 2 ~ 3문장으로 작성해줘."
};
