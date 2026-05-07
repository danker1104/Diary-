/**
 * 감정일기 앱 인터랙션 스크립트 (음성 인식 기능 포함)
 * 
 * 주요 기능:
 * 1. 글자 수 실시간 카운팅
 * 2. Web Speech API를 이용한 실시간 음성 인식
 * 3. AI 상담사 호출 및 답변 타이핑 효과
 */

document.addEventListener('DOMContentLoaded', () => {
    // 설정 파일 로드 확인
    if (typeof CONFIG === 'undefined') {
        console.error('config.js 파일을 찾을 수 없거나 로드되지 않았습니다.');
        alert('설정 파일(config.js)을 확인해주세요.');
        return;
    }

    const diaryInput = document.getElementById('diary-input');
    const charCount = document.querySelector('.char-count');
    const voiceBtn = document.getElementById('voice-input-btn');
    const aiBtn = document.getElementById('ai-counselor-btn');
    const aiResponseContent = document.getElementById('ai-response-content');

    // --- [기능 1: 글자 수 실시간 업데이트] ---
    const updateCharCount = () => {
        const length = diaryInput.value.length;
        charCount.textContent = `${length}자 작성됨`;
        
        const card = document.querySelector('.diary-card');
        if (length > 0) {
            card.style.borderColor = 'rgba(139, 92, 246, 0.4)';
            card.style.boxShadow = '0 8px 32px 0 rgba(139, 92, 246, 0.2)';
        } else {
            card.style.borderColor = 'rgba(255, 255, 255, 0.1)';
            card.style.boxShadow = '0 8px 32px 0 rgba(0, 0, 0, 0.37)';
        }
    };

    diaryInput.addEventListener('input', updateCharCount);


    // --- [기능 2: 음성 인식 (Web Speech API)] ---
    
    // 브라우저 지원 여부 확인
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isRecording = false;

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = 'ko-KR'; // 한국어 설정
        recognition.continuous = true; // 계속해서 인식하도록 설정
        recognition.interimResults = true; // 중간 결과도 보여줌

        // 음성 인식 결과 처리
        recognition.onresult = (event) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript;
                }
            }
            
            // 일기장에 텍스트 추가 (기존 내용 뒤에 공백과 함께 추가)
            if (finalTranscript) {
                const currentText = diaryInput.value;
                diaryInput.value = currentText + (currentText ? ' ' : '') + finalTranscript;
                updateCharCount(); // 글자 수 업데이트
                
                // 스크롤을 항상 아래로
                diaryInput.scrollTop = diaryInput.scrollHeight;
            }
        };

        // 에러 처리
        recognition.onerror = (event) => {
            console.error('음성 인식 에러:', event.error);
            stopRecording();
            if (event.error === 'not-allowed') {
                alert('마이크 권한이 필요합니다. 브라우저 설정에서 마이크를 허용해주세요.');
            }
        };

        // 인식 종료 시 처리
        recognition.onend = () => {
            if (isRecording) {
                recognition.start(); // 의도치 않게 종료된 경우 다시 시작
            }
        };
    } else {
        console.warn('이 브라우저는 음성 인식을 지원하지 않습니다.');
        voiceBtn.style.display = 'none'; // 지원하지 않으면 버튼 숨김
    }

    const startRecording = () => {
        isRecording = true;
        recognition.start();
        voiceBtn.classList.add('recording'); // 빨간색 불 들어오게 함
        voiceBtn.querySelector('span').textContent = '인식 중...';
        voiceBtn.querySelector('i').style.color = '#ef4444';
    };

    const stopRecording = () => {
        isRecording = false;
        recognition.stop();
        voiceBtn.classList.remove('recording');
        voiceBtn.querySelector('span').textContent = '음성 입력';
        voiceBtn.querySelector('i').style.color = '';
    };

    voiceBtn.addEventListener('click', () => {
        if (!recognition) {
            alert('이 브라우저는 음성 인식 기능을 지원하지 않습니다.');
            return;
        }

        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    });


    // --- [기능 3: Gemini API를 이용한 AI 상담사] ---
    aiBtn.addEventListener('click', async () => {
        const text = diaryInput.value.trim();
        
        if (text.length < 5) {
            alert('오늘의 이야기를 조금 더 자세히 들려주세요 (최소 5자 이상).');
            return;
        }

        // 버튼 로딩 상태 표시
        aiBtn.disabled = true;
        const originalBtnContent = aiBtn.innerHTML;
        aiBtn.innerHTML = '<i data-lucide="loader-2" class="spin"></i> <span>분석 중...</span>';
        lucide.createIcons();

        try {
            // Gemini API 호출 (최신 Gemini 2.0 Flash 모델 적용)
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${CONFIG.GEMINI_API_KEY}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: `${CONFIG.SYSTEM_PROMPT}\n\n사용자 일기: ${text}`
                        }]
                    }]
                })
            });

            if (!response.ok) {
                throw new Error('API 호출에 실패했습니다.');
            }

            const data = await response.json();
            const aiMessage = data.candidates[0].content.parts[0].text;
            
            // 답변 영역으로 스크롤 이동
            document.querySelector('.ai-response-section').scrollIntoView({ behavior: 'smooth' });
            
            // 타이핑 효과로 답변 출력 (타이핑이 끝날 때까지 대기)
            await typeWriter(aiMessage, aiResponseContent);
            
        } catch (error) {
            console.error('AI 상담 에러:', error);
            aiResponseContent.innerHTML = '<span style="color: #ef4444;">죄송합니다. 상담사의 답변을 가져오는 중에 문제가 발생했어요. 잠시 후 다시 시도해주세요.</span>';
        } finally {
            // 버튼 상태 복구
            aiBtn.disabled = false;
            aiBtn.innerHTML = originalBtnContent;
            lucide.createIcons();
        }
    });

    /**
     * 타이핑 효과 함수 (Promise 기반)
     */
    function typeWriter(text, element) {
        return new Promise((resolve) => {
            element.innerHTML = '';
            let i = 0;
            const speed = 30; // 타이핑 속도 (ms)

            function type() {
                if (i < text.length) {
                    const char = text.charAt(i);
                    
                    // 줄바꿈 처리
                    if (char === '\n') {
                        element.innerHTML += '<br>';
                    } else {
                        element.innerHTML += char;
                    }
                    
                    i++;
                    
                    // 텍스트가 추가될 때마다 부드럽게 스크롤 하단 유지
                    const container = document.getElementById('ai-response-container');
                    container.scrollTop = container.scrollHeight;
                    
                    setTimeout(type, speed);
                } else {
                    resolve(); // 타이핑 종료 시 Promise 완료
                }
            }
            type();
        });
    }
});

// 녹음 중 애니메이션을 위한 스타일 추가
const extraStyle = document.createElement('style');
extraStyle.textContent = `
    .spin { animation: rotate 2s linear infinite; }
    @keyframes rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    
    .recording {
        background: rgba(239, 68, 68, 0.15) !important;
        border: 1px solid rgba(239, 68, 68, 0.3) !important;
        animation: pulse-red 1.5s infinite;
    }
    
    @keyframes pulse-red {
        0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4); }
        70% { box-shadow: 0 0 0 10px rgba(239, 68, 68, 0); }
        100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
    }
`;
document.head.appendChild(extraStyle);

