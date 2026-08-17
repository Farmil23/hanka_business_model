import { useState, useEffect } from 'react';
import { Joyride, STATUS } from 'react-joyride';
import { useTranslation } from 'react-i18next';

export default function ProductTour({ isDemo }) {
    const [run, setRun] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const { t, i18n } = useTranslation();

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        handleResize();
        window.addEventListener('resize', handleResize);
        
        const hasSeenTour = localStorage.getItem('rag_has_seen_tour');
        if (!hasSeenTour) {
            const timer = setTimeout(() => {
                setRun(true);
            }, 1000);
            return () => {
                clearTimeout(timer);
                window.removeEventListener('resize', handleResize);
            };
        }
        
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const handleJoyrideCallback = (data) => {
        const { status } = data;
        if ([STATUS.FINISHED, STATUS.SKIPPED].includes(status)) {
            setRun(false);
            localStorage.setItem('rag_has_seen_tour', 'true');
        }
    };

    const isId = i18n && i18n.language ? i18n.language.startsWith('id') : false;

    const steps = [
        {
            target: 'body', // Center of screen
            content: (
                <div>
                    <h2 style={{ marginBottom: '10px', color: '#18181b', fontSize: '1.25rem' }}>
                        {isDemo ? (isId ? 'Selamat Datang di Sesi Demo!' : 'Welcome to the Demo Session!') : (isId ? 'Selamat Datang di Hanka Enterprise' : 'Welcome to Hanka Enterprise')}
                    </h2>
                    <p style={{ color: '#52525b', fontSize: '0.95rem', lineHeight: 1.6 }}>
                        {isDemo 
                            ? (isId ? 'Mari kita mulai tur interaktif singkat untuk mengenalkan cara kerja fitur-fitur yang ada di sistem ini.' : 'Let\'s start a quick interactive tour to introduce how the features in this system work.')
                            : (isId ? 'Kami akan memandu Anda berkeliling secara singkat untuk memaksimalkan produktivitas Anda.' : 'We will give you a quick tour around to maximize your productivity.')
                        }
                    </p>
                </div>
            ),
            placement: 'center',
            disableBeacon: true,
        },
        {
            target: '.tour-new-chat',
            content: (
                <div>
                    <h3 style={{ marginBottom: '10px', color: '#18181b', fontSize: '1.1rem' }}>
                        {isId ? 'Buat Obrolan Baru' : 'Create New Chat'}
                    </h3>
                    <p style={{ color: '#52525b', fontSize: '0.95rem', lineHeight: 1.6 }}>
                        {isId ? 'Klik di sini untuk memulai sesi obrolan baru kapan saja. Semua riwayat percakapan Anda dengan AI akan tersimpan di panel ini.' : 'Click here to start a new chat session at any time. All your conversation history with AI will be saved in this panel.'}
                    </p>
                </div>
            ),
            placement: 'right',
        },
        {
            target: '.tour-kb-tab',
            content: (
                <div>
                    <h3 style={{ marginBottom: '10px', color: '#18181b', fontSize: '1.1rem' }}>
                        {isId ? 'Pusat Pengetahuan' : 'Knowledge Base'}
                    </h3>
                    <p style={{ color: '#52525b', fontSize: '0.95rem', lineHeight: 1.6 }}>
                        {isId ? 'Di sini Anda bisa melihat daftar dokumen yang telah dipelajari oleh AI. Jika Anda adalah Admin, Anda juga dapat mengunggah file baru di menu ini.' : 'Here you can see the list of documents the AI has learned. If you are an Admin, you can also upload new files in this menu.'}
                    </p>
                </div>
            ),
            placement: 'right',
        },
        {
            target: '.tour-input',
            content: (
                <div>
                    <h3 style={{ marginBottom: '10px', color: '#18181b', fontSize: '1.1rem' }}>
                        {isId ? 'Mulai Bertanya' : 'Start Asking'}
                    </h3>
                    <p style={{ color: '#52525b', fontSize: '0.95rem', lineHeight: 1.6 }}>
                        {isId ? 'Ketik pertanyaan Anda di sini. Cobalah bertanya sesuatu yang spesifik dari dokumen, atau minta AI untuk merangkum sebuah topik!' : 'Type your question here. Try asking something specific from the documents, or ask the AI to summarize a topic!'}
                    </p>
                </div>
            ),
            placement: 'top',
        }
    ];

    // Filter steps on mobile to prevent Joyride from targeting hidden sidebar elements
    const activeSteps = isMobile 
        ? steps.filter(step => step.target === 'body' || step.target === '.tour-input')
        : steps;

    return (
        <Joyride
            steps={activeSteps}
            run={run}
            continuous={true}
            scrollToFirstStep={true}
            showProgress={true}
            showSkipButton={true}
            callback={handleJoyrideCallback}
            styles={{
                options: {
                    primaryColor: '#3b82f6',
                    zIndex: 100000,
                    textColor: '#18181b',
                    backgroundColor: '#ffffff',
                    arrowColor: '#ffffff',
                },
                buttonNext: {
                    borderRadius: '6px',
                    fontWeight: 600,
                    padding: '8px 16px',
                },
                buttonBack: {
                    marginRight: 10,
                    color: '#71717a',
                },
                buttonSkip: {
                    color: '#a1a1aa',
                },
                tooltipContainer: {
                    textAlign: 'left'
                },
                tooltip: {
                    padding: isMobile ? '15px' : '20px',
                    width: isMobile ? 'calc(100vw - 40px)' : '400px',
                    maxWidth: '400px'
                }
            }}
            locale={{
                last: isId ? 'Selesai' : 'Finish',
                skip: isId ? 'Lewati' : 'Skip',
                next: isId ? 'Lanjut' : 'Next',
                back: isId ? 'Kembali' : 'Back'
            }}
        />
    );
}
